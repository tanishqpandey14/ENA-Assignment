import React, { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import PlannerPage from './pages/PlannerPage';
import CheckpointsPage from './pages/CheckpointsPage';
import RiskMatrixPage from './pages/RiskMatrixPage';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

function getDefaultDeparture() {
  const d = new Date(Date.now() + 3600 * 1000);
  d.setMinutes(0, 0, 0);
  return d.toISOString().slice(0, 16);
}

export default function App() {
  const [formState, setFormState] = useState({
    origin: 'Chicago, IL',
    destination: 'Denver, CO',
    departureTime: getDefaultDeparture(),
    loadWeight: 35000,
    sampleInterval: 25,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE}/api/routes/analyze/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: formState.origin,
          destination: formState.destination,
          departure_time: new Date(formState.departureTime).toISOString(),
          load_weight: Number(formState.loadWeight),
          sample_interval: Number(formState.sampleInterval),
        }),
      });

      const rawText = await response.text();
      let result;
      try {
        result = JSON.parse(rawText);
      } catch {
        throw new Error(`Backend returned non-JSON (${response.status}). Check backend URL/logs.`);
      }

      if (!response.ok) throw new Error(result.error || 'Failed to analyze routes.');

      setData(result);
      if (result.routes?.length) {
        setSelectedRouteId(result.routes[0].id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BrowserRouter>
      <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
        <Navbar hasData={Boolean(data)} />
        <Routes>
          <Route
            path="/"
            element={
              <PlannerPage
                formState={formState}
                setFormState={setFormState}
                onAnalyze={handleAnalyze}
                loading={loading}
                error={error}
                data={data}
                selectedRouteId={selectedRouteId}
                setSelectedRouteId={setSelectedRouteId}
              />
            }
          />
          <Route
            path="/checkpoints"
            element={
              <CheckpointsPage
                data={data}
                selectedRouteId={selectedRouteId}
                setSelectedRouteId={setSelectedRouteId}
              />
            }
          />
          <Route path="/rules" element={<RiskMatrixPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}