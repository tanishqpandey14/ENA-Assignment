import math
from datetime import datetime, timedelta, timezone
from typing import List, Tuple, Dict, Any
import requests
from .risk_engine import evaluate_checkpoint_risk, score_and_rank_routes

EARTH_RADIUS_MILES = 3958.8


def haversine_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * EARTH_RADIUS_MILES * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def geocode_place(query: str) -> Tuple[float, float, str]:
    try:
        resp = requests.get(
            "https://photon.komoot.io/api/",
            params={"q": query, "limit": 1},
            headers={"User-Agent": "SpotterTruckRouter/1.0"},
            timeout=8,
        )
        resp.raise_for_status()
        features = resp.json().get("features", [])
        if features:
            lon, lat = features[0]["geometry"]["coordinates"]
            props = features[0].get("properties", {})
            label = ", ".join(filter(None, [props.get("name"), props.get("city"), props.get("state")]))
            return lat, lon, label or query
    except Exception:
        pass

    # Fallback to Nominatim if Photon fails or returns empty
    resp = requests.get(
        "https://nominatim.openstreetmap.org/search",
        params={"q": query, "format": "json", "limit": 1},
        headers={"User-Agent": "SpotterTruckRouter/1.0"},
        timeout=10,
    )
    resp.raise_for_status()
    results = resp.json()
    if not results:
        raise ValueError(f"Could not geocode location: {query}")
    return float(results[0]["lat"]), float(results[0]["lon"]), results[0].get("display_name", query)


def _query_osrm(waypoints: List[Tuple[float, float]], alternatives: str = "3") -> List[Dict[str, Any]]:
    coord_str = ";".join(f"{lon},{lat}" for lat, lon in waypoints)
    url = f"https://router.project-osrm.org/route/v1/driving/{coord_str}"
    resp = requests.get(
        url,
        params={"alternatives": alternatives, "overview": "full", "geometries": "geojson"},
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    if data.get("code") != "Ok":
        return []
    return data.get("routes", [])


def fetch_osrm_routes(
    orig: Tuple[float, float], dest: Tuple[float, float]
) -> List[Dict[str, Any]]:
    routes = _query_osrm([orig, dest], alternatives="3")
    if not routes:
        raise ValueError("Routing API returned no valid routes.")

    if len(routes) < 3:
        mid_lat = (orig[0] + dest[0]) / 2.0
        mid_lon = (orig[1] + dest[1]) / 2.0
        d_lat = dest[0] - orig[0]
        d_lon = dest[1] - orig[1]
        norm = math.hypot(d_lat, d_lon) or 1.0
        offset = max(0.35, norm * 0.14)
        perp_lat = -d_lon / norm * offset
        perp_lon = d_lat / norm * offset

        for sign in (1, -1):
            if len(routes) >= 3:
                break
            via = (mid_lat + sign * perp_lat, mid_lon + sign * perp_lon)
            alt_routes = _query_osrm([orig, via, dest], alternatives="false")
            if alt_routes:
                candidate = alt_routes[0]
                is_duplicate = any(
                    abs(r["distance"] - candidate["distance"]) < 1500
                    and abs(r["duration"] - candidate["duration"]) < 120
                    for r in routes
                )
                if not is_duplicate:
                    routes.append(candidate)

    return routes[:3]


def sample_route_checkpoints(
    coords_lon_lat: List[List[float]],
    total_duration_sec: float,
    departure_dt: datetime,
    interval_miles: int,
) -> List[Dict[str, Any]]:
    if not coords_lon_lat:
        return []

    cum_miles = [0.0]
    for i in range(1, len(coords_lon_lat)):
        lon1, lat1 = coords_lon_lat[i - 1]
        lon2, lat2 = coords_lon_lat[i]
        cum_miles.append(cum_miles[-1] + haversine_miles(lat1, lon1, lat2, lon2))

    total_miles = cum_miles[-1]
    if total_miles == 0:
        return []

    target_miles = [0.0]
    m = float(interval_miles)
    while m < total_miles:
        target_miles.append(m)
        m += interval_miles
    if target_miles[-1] < total_miles:
        target_miles.append(total_miles)

    checkpoints = []
    seg_idx = 0
    num_pts = len(target_miles)

    for idx, target in enumerate(target_miles):
        while seg_idx < len(cum_miles) - 2 and cum_miles[seg_idx + 1] < target:
            seg_idx += 1

        d0, d1 = cum_miles[seg_idx], cum_miles[seg_idx + 1]
        ratio = 0.0 if d1 == d0 else (target - d0) / (d1 - d0)

        lon0, lat0 = coords_lon_lat[seg_idx]
        lon1, lat1 = coords_lon_lat[seg_idx + 1]
        lat = lat0 + ratio * (lat1 - lat0)
        lon = lon0 + ratio * (lon1 - lon0)

        elapsed_sec = (target / total_miles) * total_duration_sec
        eta = departure_dt + timedelta(seconds=elapsed_sec)

        left_bound = 0.0 if idx == 0 else (target_miles[idx - 1] + target) / 2.0
        right_bound = total_miles if idx == num_pts - 1 else (target + target_miles[idx + 1]) / 2.0
        segment_miles = max(0.0, right_bound - left_bound)

        checkpoints.append(
            {
                "index": idx,
                "lat": round(lat, 5),
                "lng": round(lon, 5),
                "mile_marker": round(target, 1),
                "segment_miles": round(segment_miles, 2),
                "eta_iso": eta.isoformat(),
                "eta_dt": eta,
            }
        )

    return checkpoints


def build_corridor_grid(all_coords: List[List[float]], grid_size: int = 6) -> List[Tuple[float, float]]:
    lons = [c[0] for c in all_coords]
    lats = [c[1] for c in all_coords]
    min_lat, max_lat = min(lats) - 0.5, max(lats) + 0.5
    min_lon, max_lon = min(lons) - 0.5, max(lons) + 0.5

    points = []
    for i in range(grid_size):
        for j in range(grid_size):
            lat = min_lat + (max_lat - min_lat) * (i / max(1, grid_size - 1))
            lon = min_lon + (max_lon - min_lon) * (j / max(1, grid_size - 1))
            points.append((round(lat, 4), round(lon, 4)))
    return points


def fetch_open_meteo_batch(coords: List[Tuple[float, float]]) -> List[Dict[str, Any]]:
    lats = ",".join(str(c[0]) for c in coords)
    lons = ",".join(str(c[1]) for c in coords)

    resp = requests.get(
        "https://api.open-meteo.com/v1/forecast",
        params={
            "latitude": lats,
            "longitude": lons,
            "hourly": "wind_speed_10m,rain,snowfall",
            "wind_speed_unit": "mph",
            "precipitation_unit": "inch",
            "forecast_days": 4,
            "timezone": "UTC",
        },
        timeout=20,
    )
    resp.raise_for_status()
    payload = resp.json()
    return payload if isinstance(payload, list) else [payload]


def _closest_hour_index(hourly_times: List[str], target_dt: datetime) -> int:
    target_utc = target_dt.astimezone(timezone.utc)
    best_idx = 0
    best_diff = float("inf")
    for idx, ts in enumerate(hourly_times):
        dt = datetime.fromisoformat(ts).replace(tzinfo=timezone.utc)
        diff = abs((dt - target_utc).total_seconds())
        if diff < best_diff:
            best_diff = diff
            best_idx = idx
    return best_idx


def analyze_truck_routes(
    origin_text: str,
    destination_text: str,
    departure_iso: str,
    load_weight_lbs: float,
    sample_interval_miles: int = 25,
) -> Dict[str, Any]:
    departure_dt = datetime.fromisoformat(departure_iso.replace("Z", "+00:00"))
    if departure_dt.tzinfo is None:
        departure_dt = departure_dt.replace(tzinfo=timezone.utc)

    orig_lat, orig_lon, orig_label = geocode_place(origin_text)
    dest_lat, dest_lon, dest_label = geocode_place(destination_text)

    osrm_routes = fetch_osrm_routes((orig_lat, orig_lon), (dest_lat, dest_lon))

    parsed_routes = []
    all_route_coords = []
    all_query_coords: List[Tuple[float, float]] = []

    for idx, r in enumerate(osrm_routes):
        coords = r["geometry"]["coordinates"]
        all_route_coords.extend(coords)
        checkpoints = sample_route_checkpoints(
            coords_lon_lat=coords,
            total_duration_sec=r["duration"],
            departure_dt=departure_dt,
            interval_miles=sample_interval_miles,
        )
        for cp in checkpoints:
            all_query_coords.append((cp["lat"], cp["lng"]))

        parsed_routes.append(
            {
                "id": f"route-{idx + 1}",
                "name": f"Route {idx + 1}",
                "distance_miles": r["distance"] * 0.000621371,
                "duration_seconds": r["duration"],
                "geometry": r["geometry"],
                "checkpoints": checkpoints,
            }
        )

    heatmap_grid = build_corridor_grid(all_route_coords, grid_size=6)
    cp_count = len(all_query_coords)
    all_query_coords.extend(heatmap_grid)

    weather_results = fetch_open_meteo_batch(all_query_coords)
    cp_weather = weather_results[:cp_count]
    grid_weather = weather_results[cp_count:]

    cursor = 0
    for route in parsed_routes:
        for cp in route["checkpoints"]:
            w = cp_weather[cursor]["hourly"]
            cursor += 1

            h_idx = _closest_hour_index(w["time"], cp["eta_dt"])
            wind = float(w["wind_speed_10m"][h_idx] or 0.0)
            rain = float(w["rain"][h_idx] or 0.0)
            snow = float(w["snowfall"][h_idx] or 0.0)

            risk_eval = evaluate_checkpoint_risk(wind, rain, snow, load_weight_lbs)
            cp.update(
                {
                    "wind_mph": round(wind, 1),
                    "rain_in_hr": round(rain, 2),
                    "snow_in_hr": round(snow, 2),
                    **risk_eval,
                }
            )
            del cp["eta_dt"]

    ranked_routes = score_and_rank_routes(parsed_routes)

    heatmap_frames = []
    if grid_weather:
        times = grid_weather[0]["hourly"]["time"]
        start_idx = _closest_hour_index(times, departure_dt)
        end_idx = min(len(times), start_idx + 49)

        for offset, h_idx in enumerate(range(start_idx, end_idx)):
            timestamp = times[h_idx]
            features = []
            for p_idx, (lat, lon) in enumerate(heatmap_grid):
                hw = grid_weather[p_idx]["hourly"]
                wind = float(hw["wind_speed_10m"][h_idx] or 0.0)
                rain = float(hw["rain"][h_idx] or 0.0)
                snow = float(hw["snowfall"][h_idx] or 0.0)
                risk = evaluate_checkpoint_risk(wind, rain, snow, load_weight_lbs)
                features.append(
                    {
                        "type": "Feature",
                        "geometry": {"type": "Point", "coordinates": [lon, lat]},
                        "properties": {
                            "risk_score": risk["risk_score"],
                            "wind_mph": wind,
                            "rain_in_hr": rain,
                            "snow_in_hr": snow,
                        },
                    }
                )
            heatmap_frames.append({"hour_offset": offset, "timestamp": timestamp, "features": features})

    return {
        "origin": {"label": orig_label, "lat": orig_lat, "lng": orig_lon},
        "destination": {"label": dest_label, "lat": dest_lat, "lng": dest_lon},
        "routes": ranked_routes,
        "heatmap_frames": heatmap_frames,
    }