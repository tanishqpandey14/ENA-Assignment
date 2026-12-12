import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { ShieldAlert, Layers, CheckCircle2 } from 'lucide-react';

const RISK_COLORS = {
  1: '#22c55e',
  2: '#eab308',
  3: '#f97316',
  4: '#ef4444',
  5: '#9333ea',
};

export default function RouteMap({
  data,
  selectedRouteId,
  onSelectRoute,
  forecastHour,
  setForecastHour,
  showHeatmap,
  setShowHeatmap,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    if (mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
      },
      center: [-96.5, 39.5],
      zoom: 4,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !data) return;

    const renderRoutes = () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      ['route-0', 'route-1', 'route-2'].forEach((id) => {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      });

      const ordered = [...data.routes].sort((a, b) =>
        a.id === selectedRouteId ? 1 : b.id === selectedRouteId ? -1 : 0
      );

      ordered.forEach((route) => {
        const idx = data.routes.findIndex((r) => r.id === route.id);
        const sourceId = `route-${idx}`;
        const isSelected = route.id === selectedRouteId;

        map.addSource(sourceId, {
          type: 'geojson',
          data: { type: 'Feature', geometry: route.geometry },
        });

        map.addLayer({
          id: sourceId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isSelected ? '#0284c7' : '#475569',
            'line-width': isSelected ? 6 : 4,
            'line-opacity': isSelected ? 0.95 : 0.65,
          },
        });

        map.on('click', sourceId, () => {
          if (onSelectRoute) onSelectRoute(route.id);
        });
        map.on('mouseenter', sourceId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', sourceId, () => {
          map.getCanvas().style.cursor = '';
        });
      });

      const activeRoute = data.routes.find((r) => r.id === selectedRouteId) || data.routes[0];
      if (activeRoute) {
        activeRoute.checkpoints.forEach((cp) => {
          const el = document.createElement('div');
          el.style.width = '14px';
          el.style.height = '14px';
          el.style.borderRadius = '9999px';
          el.style.backgroundColor = RISK_COLORS[cp.risk_score] || '#22c55e';
          el.style.border = '2px solid #0f172a';
          el.style.cursor = 'pointer';
          el.style.boxShadow = '0 0 6px rgba(0,0,0,0.6)';

          const etaFormatted = new Date(cp.eta_iso).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });

          const popupHtml = `
            <div style="color:#0f172a;font-family:sans-serif;font-size:12px;min-width:190px;">
              <div style="font-weight:700;margin-bottom:4px;">
                Mile ${cp.mile_marker} — <span style="color:${RISK_COLORS[cp.risk_score]}">${cp.risk_label}</span>
              </div>
              <div><b>ETA:</b> ${etaFormatted}</div>
              <div><b>Wind:</b> ${cp.wind_mph} mph</div>
              <div><b>Rain:</b> ${cp.rain_in_hr} in/hr | <b>Snow:</b> ${cp.snow_in_hr} in/hr</div>
              ${
                cp.override_reason
                  ? `<div style="margin-top:4px;color:#b91c1c;font-weight:600;">⚠ ${cp.override_reason}</div>`
                  : ''
              }
            </div>
          `;

          const marker = new maplibregl.Marker({ element: el })
            .setLngLat([cp.lng, cp.lat])
            .setPopup(new maplibregl.Popup({ offset: 12 }).setHTML(popupHtml))
            .addTo(map);

          markersRef.current.push(marker);
        });

        const coords = activeRoute.geometry.coordinates;
        const bounds = coords.reduce(
          (b, c) => b.extend(c),
          new maplibregl.LngLatBounds(coords[0], coords[0])
        );
        map.fitBounds(bounds, { padding: 80, duration: 700 });
      }

      const origMarker = new maplibregl.Marker({ color: '#10b981' })
        .setLngLat([data.origin.lng, data.origin.lat])
        .setPopup(new maplibregl.Popup().setText(`Origin: ${data.origin.label}`))
        .addTo(map);
      const destMarker = new maplibregl.Marker({ color: '#f43f5e' })
        .setLngLat([data.destination.lng, data.destination.lat])
        .setPopup(new maplibregl.Popup().setText(`Destination: ${data.destination.label}`))
        .addTo(map);
      markersRef.current.push(origMarker, destMarker);
    };

    if (map.isStyleLoaded()) renderRoutes();
    else map.once('load', renderRoutes);
  }, [data, selectedRouteId, onSelectRoute]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !data || !data.heatmap_frames?.length) return;

    const frame = data.heatmap_frames[forecastHour] || data.heatmap_frames[0];
    const geojson = { type: 'FeatureCollection', features: frame.features };

    const updateHeatmap = () => {
      if (!map.getSource('weather-heat')) {
        map.addSource('weather-heat', { type: 'geojson', data: geojson });
        map.addLayer({
          id: 'weather-heat-layer',
          type: 'heatmap',
          source: 'weather-heat',
          paint: {
            'heatmap-weight': ['interpolate', ['linear'], ['get', 'risk_score'], 1, 0.15, 5, 1],
            'heatmap-intensity': 1.2,
            'heatmap-radius': 65,
            'heatmap-opacity': showHeatmap ? 0.55 : 0,
            'heatmap-color': [
              'interpolate',
              ['linear'],
              ['heatmap-density'],
              0, 'rgba(34,197,94,0)',
              0.2, 'rgba(34,197,94,0.45)',
              0.4, 'rgba(234,179,8,0.65)',
              0.6, 'rgba(249,115,22,0.75)',
              0.8, 'rgba(239,68,68,0.85)',
              1.0, 'rgba(147,51,234,0.9)',
            ],
          },
        });
      } else {
        map.getSource('weather-heat').setData(geojson);
        map.setPaintProperty('weather-heat-layer', 'heatmap-opacity', showHeatmap ? 0.55 : 0);
      }
    };

    if (map.isStyleLoaded()) updateHeatmap();
    else map.once('load', updateHeatmap);
  }, [data, forecastHour, showHeatmap]);

  const recommended = data?.routes?.find((r) => r.is_recommended);

  return (
    <div className="relative flex-1 h-full">
      <div ref={mapContainerRef} className="w-full h-full" />

      <div className="absolute top-4 left-4 space-y-2 max-w-md">
        <div className="bg-slate-900/90 backdrop-blur border border-slate-800 rounded-xl p-3 text-xs space-y-1.5 shadow-xl">
          <div className="font-semibold text-slate-300 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-sky-400" /> Checkpoint Risk Legend
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {[
              ['Low', '#22c55e'],
              ['Moderate', '#eab308'],
              ['High', '#f97316'],
              ['Severe', '#ef4444'],
              ['No Travel', '#9333ea'],
            ].map(([label, color]) => (
              <span key={label} className="flex items-center gap-1 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </span>
            ))}
          </div>
        </div>

        {recommended?.recommendation_reason && (
          <div className="bg-emerald-950/90 backdrop-blur border border-emerald-500/40 rounded-xl p-3 text-xs text-emerald-200 shadow-xl flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-300">{recommended.name}: </span>
              {recommended.recommendation_reason}
            </div>
          </div>
        )}
      </div>

      {data?.heatmap_frames?.length > 0 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[540px] max-w-[90%] bg-slate-900/95 backdrop-blur border border-slate-700 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Layers className="w-4 h-4 text-sky-400" />
              <span>Corridor Weather Heatmap: +{forecastHour}h</span>
              <span className="text-slate-400 font-normal">
                ({new Date(data.heatmap_frames[forecastHour].timestamp + 'Z').toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowHeatmap((v) => !v)}
              className="px-2.5 py-1 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
            >
              {showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={data.heatmap_frames.length - 1}
            value={forecastHour}
            onChange={(e) => setForecastHour(Number(e.target.value))}
            className="w-full accent-sky-500 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>Departure (0h)</span>
            <span>+12h</span>
            <span>+24h</span>
            <span>+36h</span>
            <span>+48h</span>
          </div>
        </div>
      )}
    </div>
  );
}