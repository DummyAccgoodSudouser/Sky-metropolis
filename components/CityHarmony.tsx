import React, { useMemo, useState } from 'react';
import { Grid } from '../types';
import { COMBOS, harmony } from '../utils/synergy';

export default function CityHarmony({ grid }: { grid: Grid }) {
  const [open, setOpen] = useState(false);
  const h = useMemo(() => harmony(grid), [grid]);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}
        className="fixed left-2 top-[calc(30%+8.25rem)] z-10 rounded-full bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-900">
        Harmony {h.score}
      </button>
      {open && (
        <div className="fixed left-2 top-16 bottom-16 z-[90] w-72 overflow-y-auto overscroll-contain rounded-2xl bg-slate-900/95 p-3 text-xs text-white">
          <div className="flex justify-between">
            <b className="text-sm">{h.rank}</b>
            <button type="button" onClick={() => setOpen(false)}>Close</button>
          </div>
          <p className="my-2 text-slate-300">{h.found} combos found · {h.lively} buildings in lively districts</p>
          {COMBOS.map(c => (
            <div key={c.name} className={`flex justify-between border-b border-slate-700 py-1 ${h.active[c.name] ? '' : 'opacity-60'}`}>
              <span>{c.name}: {c.on} by {c.near}</span>
              <span>{c.bonus > 0 ? '+' : ''}{Math.round(c.bonus * 100)}% × {h.active[c.name] ?? 0}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
