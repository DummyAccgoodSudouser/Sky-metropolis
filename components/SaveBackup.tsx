import React from 'react';
import { exportSaves, importSaves } from '../utils/cityCore';

export default function SaveBackup() {
  const download = () => {
    const url = URL.createObjectURL(new Blob([exportSaves()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sky-metropolis-saves.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const restore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file && window.confirm('Replace matching save slots with this backup?')) {
      window.alert(`Restored ${importSaves(await file.text())} save slot(s).`);
    }
    input.value = '';
  };
  const style = 'rounded-full bg-slate-900/80 px-3 py-2 text-xs font-semibold text-white cursor-pointer';
  return (
    <div className="fixed left-2 top-[30%] z-10 flex flex-col gap-2">
      <button type="button" className={style} onClick={download}>Back up saves</button>
      <label className={style}>
        Restore saves
        <input type="file" accept=".json,application/json" className="hidden" onChange={restore} />
      </label>
    </div>
  );
}
