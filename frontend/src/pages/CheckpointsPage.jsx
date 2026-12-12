import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

const BADGE_STYLES = {
  Low: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  Moderate: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
  High: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  Severe: 'bg-red-500/20 text-red-300 border-red-500/40',
  'No Travel': 'bg-purple-500/20 text-purple-300 border-purple-500/40',
};

export default function CheckpointsPage({ data, selectedRouteId, setSelectedRouteId }) {
  if (!data) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <p className="text-slate-400 text-sm mb-4">No route analysis loaded yet.</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 text-slate-950 font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Go to Route Planner
        </Link>
      </div>
    );
  }

  const activeRoute = data.routes.find((r) => r.id === selectedRouteId) || data.routes[0];

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Checkpoint Weather & Risk Telemetry</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {data.origin.label} &rarr; {data.destination.label}
          </p>
        </div>

        <div className="flex gap-2">
          {data.routes.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedRouteId(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition ${
                r.id === activeRoute.id
                  ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {r.name} {r.is_recommended ? '(Recommended)' : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/80 text-slate-300 uppercase text-[11px]">
            <tr>
              <th className="px-4 py-3">Mile Marker</th>
              <th className="px-4 py-3">Estimated Arrival</th>
              <th className="px-4 py-3">Coordinates</th>
              <th className="px-4 py-3">Wind</th>
              <th className="px-4 py-3">Rain</th>
              <th className="px-4 py-3">Snow</th>
              <th className="px-4 py-3">Risk Level</th>
              <th className="px-4 py-3">Load Override Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {activeRoute.checkpoints.map((cp) => (
              <tr key={cp.index} className="hover:bg-slate-800/40">
                <td className="px-4 py-3 font-mono font-semibold text-slate-200">{cp.mile_marker} mi</td>
                <td className="px-4 py-3 text-slate-300">
                  {new Date(cp.eta_iso).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td className="px-4 py-3 font-mono text-slate-400">
                  {cp.lat}, {cp.lng}
                </td>
                <td className="px-4 py-3 text-slate-200">{cp.wind_mph} mph</td>
                <td className="px-4 py-3 text-slate-200">{cp.rain_in_hr} in/hr</td>
                <td className="px-4 py-3 text-slate-200">{cp.snow_in_hr} in/hr</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${BADGE_STYLES[cp.risk_label]}`}>
                    {cp.risk_label}
                  </span>
                </td>
                <td className="px-4 py-3 text-amber-300">
                  {cp.override_reason ? (
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> {cp.override_reason}
                    </span>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
