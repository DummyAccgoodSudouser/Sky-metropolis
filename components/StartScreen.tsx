/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';

interface StartScreenProps {
  onStart: (aiEnabled: boolean) => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'BUTTON') return;
        e.preventDefault();
        onStart(aiEnabled);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [aiEnabled, onStart]);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-end md:justify-center z-50 text-white font-sans p-6 bg-slate-950/35 transition-opacity duration-500">
      <div className="max-w-md w-full bg-slate-950/90 p-7 rounded-2xl border border-white/15 shadow-2xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <svg
              viewBox="0 0 36 36"
              className="w-9 h-9 shrink-0"
              aria-hidden="true"
            >
              <circle cx="18" cy="14" r="6" fill="#fbbf24" />
              <polygon points="4,24 18,16 32,24 18,32" fill="#10b981" />
              <polygon points="10,20 18,15.5 26,20 18,24.5" fill="#e2e8f0" />
              <rect x="13" y="13" width="4" height="8" rx="0.5" fill="#38bdf8" />
              <rect x="19" y="10" width="4.5" height="11" rx="0.5" fill="#f8fafc" />
              <rect x="14" y="15" width="2" height="2" fill="#fde68a" />
              <rect x="20.2" y="12.5" width="2" height="2" fill="#fde68a" />
            </svg>
            <h1 className="text-4xl font-bold tracking-tight text-white">
              SkyMetropolis
            </h1>
          </div>

          <p className="text-slate-300 mb-6 text-sm leading-relaxed">
            Craft a floating island sanctuary with adaptive sunrise-to-night jazz, cherry blossom groves, cozy cafes, glowing clock towers, and dynamic weather.
          </p>

          <div className="bg-slate-900/90 p-4 rounded-xl border border-white/10 mb-6">
            <label className="flex items-center justify-between cursor-pointer gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-sm text-white">
                  AI City Advisor
                </span>
                <span className="text-xs text-slate-400">
                  Enable dynamic goals and news events
                </span>
              </div>

              <div className="relative flex-shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={aiEnabled}
                  onChange={(e) => setAiEnabled(e.target.checked)}
                />
                <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-200 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-sky-500 peer-checked:after:bg-white" />
              </div>
            </label>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(aiEnabled);
            }}
            className="w-full py-3.5 px-6 bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-semibold rounded-xl shadow-lg transition-colors text-base cursor-pointer"
          >
            Start Building
          </button>

          <p className="mt-4 text-center text-xs text-slate-400">
            Drag to orbit · Scroll to zoom · M for jazz · H for Zen
          </p>
        </div>
      </div>
    </div>
  );
};

export default StartScreen;