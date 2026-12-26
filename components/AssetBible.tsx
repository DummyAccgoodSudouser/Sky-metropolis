import React, { useState } from 'react';

type Entry = { id: number; n?: number; title: string; text: string };

export default function AssetBible() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const show = async () => {
    setOpen(true);
    if (!entries) setEntries((await import('../utils/assetBible.json')).default);
  };
  const q = query.trim().toLowerCase();
  const found = (entries ?? []).filter(e => `${e.n ?? ''} ${e.title}`.toLowerCase().includes(q));

  return (
    <>
      <button type="button" onClick={show}
        className="fixed left-2 top-[calc(30%+5.5rem)] z-10 rounded-full bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-900">
        Asset bible
      </button>
      {open && (
        <div className="fixed inset-3 z-[100] flex flex-col rounded-2xl bg-slate-900 p-3 text-white shadow-2xl">
          <div className="flex gap-2">
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name or number"
              className="min-w-0 flex-1 rounded-lg bg-slate-800 px-3 py-2 text-base" />
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-slate-700 px-4">Close</button>
          </div>
          <div className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {!entries && <p>Loading…</p>}
            {found.map(e => (
              <details key={e.id} className="border-b border-slate-700 py-2">
                <summary className="cursor-pointer text-sm font-semibold">{e.n ? `${e.n}. ` : ''}{e.title}</summary>
                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-300">{e.text}</p>
              </details>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
