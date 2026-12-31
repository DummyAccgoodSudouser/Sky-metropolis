import React, { useState } from 'react';
import { Grid } from '../types';
import { society } from '../utils/society';

export default function CityReport({ grid, population }: { grid: Grid; population: number }) {
  const [open, setOpen] = useState(false);
  const report = open ? society(grid, population) : null;
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}
        className="fixed left-2 top-[calc(30%+13.75rem)] z-10 rounded-full bg-sky-400 px-3 py-2 text-xs font-semibold text-slate-900">
        City report
      </button>
      {report && (
        <div className="fixed inset-x-3 top-[calc(30%+2.75rem)] z-[100] max-h-[55vh] overflow-auto rounded-2xl bg-slate-900 p-3 text-sm text-white shadow-2xl">
          <p>Workers {report.workers} · Jobs {report.jobs} · Visitor income ${report.tourism * 12}/day</p>
          {Object.entries(report.coverage).map(([need, share]) => (
            <div key={need} className="mt-2">
              <div className="flex justify-between capitalize"><span>{need}</span><span>{Math.round(share * 100)}% of homes</span></div>
              <div className="h-1.5 rounded bg-slate-700"><div className="h-1.5 rounded bg-sky-400" style={{ width: `${share * 100}%` }} /></div>
            </div>
          ))}
          {report.advice && <p className="mt-3 text-amber-300">{report.advice}</p>}
        </div>
      )}
    </>
  );
}
