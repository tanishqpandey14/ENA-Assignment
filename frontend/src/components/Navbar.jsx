import React from 'react';
import { NavLink } from 'react-router-dom';
import { Truck, Map, TableProperties, ShieldCheck } from 'lucide-react';

export default function Navbar({ hasData }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
      isActive
        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
    }`;

  return (
    <header className="h-14 px-5 border-b border-slate-800 bg-slate-900 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-2.5">
        <div className="p-1.5 rounded-lg bg-sky-500/20 text-sky-400">
          <Truck className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-sm tracking-tight text-slate-100">Spotter AI</span>
          <span className="ml-2 text-xs text-slate-400 hidden sm:inline">Weather-Aware Truck Routing</span>
        </div>
      </div>

      <nav className="flex items-center gap-2">
        <NavLink to="/" className={linkClass}>
          <Map className="w-3.5 h-3.5" />
          Route Planner & Map
        </NavLink>
        <NavLink to="/checkpoints" className={linkClass}>
          <TableProperties className="w-3.5 h-3.5" />
          Checkpoint Log {hasData && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
        </NavLink>
        <NavLink to="/rules" className={linkClass}>
          <ShieldCheck className="w-3.5 h-3.5" />
          Risk & Load Rules
        </NavLink>
      </nav>
    </header>
  );
}
