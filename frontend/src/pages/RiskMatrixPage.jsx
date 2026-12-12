import React from 'react';
import { ShieldAlert, Scale, Trophy } from 'lucide-react';

export default function RiskMatrixPage() {
  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-5xl mx-auto w-full space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-100">Weather Risk & Load Classification Matrix</h1>
        <p className="text-xs text-slate-400 mt-1">
          Deterministic rules evaluated at every sampled checkpoint along each candidate route.
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2 font-semibold text-sm">
          <ShieldAlert className="w-4 h-4 text-sky-400" /> Base Weather Thresholds
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-800/70 text-slate-300 uppercase text-[11px]">
            <tr>
              <th className="px-4 py-3">Condition</th>
              <th className="px-4 py-3 text-emerald-400">Low</th>
              <th className="px-4 py-3 text-yellow-400">Moderate</th>
              <th className="px-4 py-3 text-orange-400">High</th>
              <th className="px-4 py-3 text-red-400">Severe</th>
              <th className="px-4 py-3 text-purple-400">No Travel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            <tr>
              <td className="px-4 py-3 font-semibold">Wind Speed</td>
              <td className="px-4 py-3">&lt; 25 mph</td>
              <td className="px-4 py-3">25 – 34 mph</td>
              <td className="px-4 py-3">35 – 44 mph</td>
              <td className="px-4 py-3">45 – 54 mph</td>
              <td className="px-4 py-3">&ge; 55 mph</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">Rain Rate</td>
              <td className="px-4 py-3">&lt; 0.10 in/hr</td>
              <td className="px-4 py-3">0.10 – 0.25 in/hr</td>
              <td className="px-4 py-3">0.25 – 0.50 in/hr</td>
              <td className="px-4 py-3">0.50 – 1.00 in/hr</td>
              <td className="px-4 py-3">&gt; 1.00 in/hr</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">Snow Rate</td>
              <td className="px-4 py-3">&lt; 0.5 in/hr</td>
              <td className="px-4 py-3">0.5 – 1.0 in/hr</td>
              <td className="px-4 py-3">1.0 – 2.0 in/hr</td>
              <td className="px-4 py-3">2.0 – 3.0 in/hr</td>
              <td className="px-4 py-3">&gt; 3.0 in/hr</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Scale className="w-4 h-4 text-amber-400" /> Load Weight Override Rules
          </div>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-800">
              <strong className="text-purple-400">&ge; 55 mph wind:</strong> Classified as <strong>No Travel</strong> regardless of cargo weight.
            </li>
            <li className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-800">
              <strong className="text-purple-400">45 – 54 mph wind + &gt; 30,000 lb load:</strong> Upgraded from Severe to <strong>No Travel</strong> due to high rollover risk.
            </li>
            <li className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-800">
              <strong className="text-red-400">35 – 44 mph wind + &gt; 40,000 lb load:</strong> Upgraded from High to <strong>Severe</strong>.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Trophy className="w-4 h-4 text-emerald-400" /> Route Selection Priority Hierarchy
          </div>
          <ol className="list-decimal list-inside space-y-2 text-xs text-slate-300">
            <li className="p-2 rounded-lg bg-slate-800/60">Avoid routes containing <strong>No Travel</strong> segments</li>
            <li className="p-2 rounded-lg bg-slate-800/60"><strong>Fewest Severe miles</strong> along the corridor</li>
            <li className="p-2 rounded-lg bg-slate-800/60"><strong>Fewest High miles</strong> along the corridor</li>
            <li className="p-2 rounded-lg bg-slate-800/60"><strong>Lowest distance-weighted average risk</strong></li>
            <li className="p-2 rounded-lg bg-slate-800/60"><strong>Shortest total travel time</strong></li>
          </ol>
        </div>
      </div>
    </div>
  );
}
