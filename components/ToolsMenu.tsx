import React, { useState } from 'react';

/** Keeps the extra tool buttons behind one toggle. */
export default function ToolsMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="fixed left-2 top-[calc(30%-3rem)] z-10 rounded-full bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white">
        {open ? '– Hide tools' : '☰ Tools'}
      </button>
      {open && children}
    </>
  );
}
