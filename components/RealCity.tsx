import React, { useState } from 'react';
import { Grid } from '../types';
import { buildQuery, rasterize, CELL_METRES } from '../utils/realCity';

export default function RealCity({ size, onLoad }: { size: number; onLoad: (grid: Grid) => void }) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState('47.6006, -122.3326');
  const [status, setStatus] = useState('');

  const load = async () => {
    const [lat, lon] = place.split(',').map(Number);
    if (!(Math.abs(lat) < 80 && Math.abs(lon) <= 180)) return setStatus('Type it as: latitude, longitude');
    if (!window.confirm('This replaces your current city. Have you saved it?')) return;
    setStatus('Loading map…');
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST', body: new URLSearchParams({ data: buildQuery(lat, lon, size) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { elements } = await res.json();
      if (!elements.length) return setStatus('Nothing mapped there. Your city is unchanged.');
      onLoad(rasterize(elements, lat, lon, size));
      setStatus('City loaded.');
    } catch {
      setStatus('Map server unavailable. Try again in a minute.');
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}
        className="fixed left-2 top-[calc(30%+11rem)] z-10 rounded-full bg-sky-400 px-3 py-2 text-xs font-semibold text-slate-900">
        Real city
      </button>
      {open && (
        <div className="fixed left-2 top-20 z-[90] w-72 rounded-2xl bg-slate-900 p-3 text-xs text-white">
          <p className="mb-2">Centre point. Loads about {size * CELL_METRES} m across.</p>
          <input value={place} onChange={e => setPlace(e.target.value)} className="w-full rounded-lg bg-slate-800 px-2 py-2 text-base" />
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={load} className="rounded-lg bg-sky-500 px-3 py-2 font-semibold">Load</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-slate-700 px-3 py-2">Close</button>
          </div>
          <p role="status" className="mt-2">{status}</p>
          <p className="mt-1 text-slate-400">Map data © OpenStreetMap contributors (ODbL)</p>
        </div>
      )}
    </>
  );
}
