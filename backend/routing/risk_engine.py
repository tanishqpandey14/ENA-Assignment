from enum import IntEnum
from typing import List, Dict, Any


class RiskLevel(IntEnum):
    LOW = 1
    MODERATE = 2
    HIGH = 3
    SEVERE = 4
    NO_TRAVEL = 5

    @property
    def label(self) -> str:
        return {
            1: "Low",
            2: "Moderate",
            3: "High",
            4: "Severe",
            5: "No Travel",
        }[self.value]


def classify_wind(wind_mph: float) -> RiskLevel:
    if wind_mph >= 55:
        return RiskLevel.NO_TRAVEL
    if wind_mph >= 45:
        return RiskLevel.SEVERE
    if wind_mph >= 35:
        return RiskLevel.HIGH
    if wind_mph >= 25:
        return RiskLevel.MODERATE
    return RiskLevel.LOW


def classify_rain(rain_in_hr: float) -> RiskLevel:
    if rain_in_hr > 1.00:
        return RiskLevel.NO_TRAVEL
    if rain_in_hr >= 0.50:
        return RiskLevel.SEVERE
    if rain_in_hr >= 0.25:
        return RiskLevel.HIGH
    if rain_in_hr >= 0.10:
        return RiskLevel.MODERATE
    return RiskLevel.LOW


def classify_snow(snow_in_hr: float) -> RiskLevel:
    if snow_in_hr > 3.0:
        return RiskLevel.NO_TRAVEL
    if snow_in_hr >= 2.0:
        return RiskLevel.SEVERE
    if snow_in_hr >= 1.0:
        return RiskLevel.HIGH
    if snow_in_hr >= 0.5:
        return RiskLevel.MODERATE
    return RiskLevel.LOW


def evaluate_checkpoint_risk(
    wind_mph: float,
    rain_in_hr: float,
    snow_in_hr: float,
    load_weight_lbs: float,
) -> Dict[str, Any]:
    wind_risk = classify_wind(wind_mph)
    rain_risk = classify_rain(rain_in_hr)
    snow_risk = classify_snow(snow_in_hr)

    base_risk = max(wind_risk, rain_risk, snow_risk)
    final_risk = base_risk
    override_reason = None

    if 45 <= wind_mph < 55 and load_weight_lbs > 30000:
        if final_risk < RiskLevel.NO_TRAVEL:
            final_risk = RiskLevel.NO_TRAVEL
            override_reason = "Wind 45-54 mph + load > 30,000 lb upgraded to No Travel"
    elif 35 <= wind_mph < 45 and load_weight_lbs > 40000:
        if final_risk < RiskLevel.SEVERE:
            final_risk = RiskLevel.SEVERE
            override_reason = "Wind 35-44 mph + load > 40,000 lb upgraded to Severe"

    return {
        "risk_score": int(final_risk),
        "risk_label": final_risk.label,
        "override_reason": override_reason,
    }


def score_and_rank_routes(routes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    for route in routes:
        checkpoints = route["checkpoints"]
        no_travel_miles = 0.0
        severe_miles = 0.0
        high_miles = 0.0
        moderate_miles = 0.0
        low_miles = 0.0
        weighted_risk_sum = 0.0
        total_measured_miles = 0.0

        for cp in checkpoints:
            seg_miles = cp["segment_miles"]
            score = cp["risk_score"]
            total_measured_miles += seg_miles
            weighted_risk_sum += score * seg_miles

            if score == RiskLevel.NO_TRAVEL:
                no_travel_miles += seg_miles
            elif score == RiskLevel.SEVERE:
                severe_miles += seg_miles
            elif score == RiskLevel.HIGH:
                high_miles += seg_miles
            elif score == RiskLevel.MODERATE:
                moderate_miles += seg_miles
            else:
                low_miles += seg_miles

        avg_risk = round(weighted_risk_sum / total_measured_miles, 2) if total_measured_miles > 0 else 1.0

        route["summary"] = {
            "total_miles": round(route["distance_miles"], 1),
            "duration_minutes": round(route["duration_seconds"] / 60, 1),
            "no_travel_miles": round(no_travel_miles, 1),
            "severe_miles": round(severe_miles, 1),
            "high_miles": round(high_miles, 1),
            "moderate_miles": round(moderate_miles, 1),
            "low_miles": round(low_miles, 1),
            "average_risk": avg_risk,
            "is_safe_to_travel": no_travel_miles == 0,
        }

    ranked = sorted(
        routes,
        key=lambda r: (
            r["summary"]["no_travel_miles"],
            r["summary"]["severe_miles"],
            r["summary"]["high_miles"],
            r["summary"]["average_risk"],
            r["duration_seconds"],
        ),
    )

    for idx, route in enumerate(ranked):
        route["rank"] = idx + 1
        route["is_recommended"] = idx == 0
        s = route["summary"]
        if idx == 0:
            if not s["is_safe_to_travel"]:
                route["recommendation_reason"] = (
                    f"Best available option, but contains {s['no_travel_miles']} No Travel miles — delay departure recommended."
                )
            else:
                route["recommendation_reason"] = (
                    f"Safest corridor: {s['severe_miles']} Severe mi, {s['high_miles']} High mi, "
                    f"avg risk {s['average_risk']}/5 in {round(s['duration_minutes'] / 60, 1)} hrs."
                )
        else:
            route["recommendation_reason"] = None

    return ranked
