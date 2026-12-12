import React from 'react';
import { Navigation, Clock } from 'lucide-react';

function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return `${h}h ${m}m`;
}

export default function RouteCard({ route, isSelected, onSelect }) {
  const s = route.summary;

  return (
    <div
      onClick={() => onSelect(route.id)}
      className={`p-3.5 rounded-xl border transition cursor-pointer ${
        isSelected
          ? 'bg-slate-800/90 border-sky-500 shadow-lg shadow-sky-500/10'
          : 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm">{route.name}</span>
          {route.is_recommended && (
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              Recommended
            </span>
          )}
          {!s.is_safe_to_travel && (
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
              No Travel Alert
            </span>
          )}
        </div>
        <span className="text-xs font-mono text-slate-400">Avg: {s.average_risk}/5</span>
      </div>

      <div className="flex items-center gap-4 text-xs text-slate-300 mb-3">
        <span className="flex items-center gap-1">
          <Navigation className="w-3.5 h-3.5 text-sky-400" />
          {s.total_miles} mi
        </span>
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-sky-400" />
          {formatDuration(s.duration_minutes)}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
        <div className="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-emerald-400 font-bold">{s.low_miles}m</div>
          <div className="text-slate-400">Low</div>
        </div>
        <div className="p-1.5 rounded bg-yellow-500/10 border border-yellow-500/20">
          <div className="text-yellow-400 font-bold">{s.moderate_miles}m</div>
          <div className="text-slate-400">Mod</div>
        </div>
        <div className="p-1.5 rounded bg-orange-500/10 border border-orange-500/20">
          <div className="text-orange-400 font-bold">{s.high_miles}m</div>
          <div className="text-slate-400">High</div>
        </div>
        <div className="p-1.5 rounded bg-red-500/10 border border-red-500/20">
          <div className="text-red-400 font-bold">{s.severe_miles}m</div>
          <div className="text-slate-400">Severe</div>
        </div>
        <div className="p-1.5 rounded bg-purple-500/10 border border-purple-500/20">
          <div className="text-purple-400 font-bold">{s.no_travel_miles}m</div>
          <div className="text-slate-400">Stop</div>
        </div>
      </div>
    </div>
  );
}
