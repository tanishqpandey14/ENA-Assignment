import React, { useState } from 'react';
import RouteCard from '../components/RouteCard';
import RouteMap from '../components/RouteMap';

export default function PlannerPage({
  formState,
  setFormState,
  onAnalyze,
  loading,
  error,
  data,
  selectedRouteId,
  setSelectedRouteId,
}) {
  const [forecastHour, setForecastHour] = useState(0);
  const [showHeatmap, setShowHeatmap] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    setForecastHour(0);
    onAnalyze();
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      <aside className="w-[410px] flex-shrink-0 flex flex-col border-r border-slate-800 bg-slate-900/95 overflow-y-auto">
        <form onSubmit={handleSubmit} className="p-4 space-y-3 border-b border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Origin</label>
            <input
              type="text"
              value={formState.origin}
              onChange={(e) => setFormState({ ...formState, origin: e.target.value })}
              required
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 text-sm focus:outline-none focus:border-sky-500"
              placeholder="e.g. Chicago, IL"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Destination</label>
            <input
              type="text"
              value={formState.destination}
              onChange={(e) => setFormState({ ...formState, destination: e.target.value })}
              required
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 text-sm focus:outline-none focus:border-sky-500"
              placeholder="e.g. Denver, CO"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Departure</label>
              <input
                type="datetime-local"
                value={formState.departureTime}
                onChange={(e) => setFormState({ ...formState, departureTime: e.target.value })}
                required
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Load Weight (lbs)</label>
              <input
                type="number"
                min="0"
                max="100000"
                step="500"
                value={formState.loadWeight}
                onChange={(e) => setFormState({ ...formState, loadWeight: e.target.value })}
                required
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-1.5 text-sm focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Checkpoint Sampling Interval
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[10, 25, 50].map((miles) => (
                <button
                  key={miles}
                  type="button"
                  onClick={() => setFormState({ ...formState, sampleInterval: miles })}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    formState.sampleInterval === miles
                      ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Every {miles} mi
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition cursor-pointer"
          >
            {loading ? 'Analyzing Corridor Weather...' : 'Evaluate Safest Route'}
          </button>

          {error && (
            <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
              {error}
            </div>
          )}
        </form>

        <div className="p-4 space-y-3 flex-1">
          {!data && !loading && (
            <div className="text-center text-slate-500 text-xs py-10">
              Enter trip parameters above to evaluate 3 route alternatives with hourly checkpoint risk.
            </div>
          )}

          {data?.routes?.map((route) => (
            <RouteCard
              key={route.id}
              route={route}
              isSelected={route.id === selectedRouteId}
              onSelect={setSelectedRouteId}
            />
          ))}
        </div>
      </aside>

      <RouteMap
        data={data}
        selectedRouteId={selectedRouteId}
        onSelectRoute={setSelectedRouteId}
        forecastHour={forecastHour}
        setForecastHour={setForecastHour}
        showHeatmap={showHeatmap}
        setShowHeatmap={setShowHeatmap}
      />
    </div>
  );
}
