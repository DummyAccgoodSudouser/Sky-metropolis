/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Nested 3-level Category → Sub-Group → Sub-Sub-Group → Buildable Asset drawer
 * docked cleanly above the Build Bar with full scroll + minimize support so players
 * can browse all 132 distinct assets while keeping the 3D floating island unobstructed.
 */
import React, { useMemo, useState } from 'react';
import {
  ENCYCLOPEDIA_ASSETS,
  EncyclopediaAsset,
  INFRA_CATEGORIES,
  InfraCategoryId,
  getCategoryHierarchy,
} from '../utils/infrastructureEncyclopedia';
import { evaluateAssetCondition } from '../utils/landExpansion';
import { soundEngine } from '../utils/proceduralAssets';

interface Props {
  activeAssetId?: string | null;
  money: number;
  sandbox?: boolean;
  onSelectAsset: (asset: EncyclopediaAsset) => void;
  onClose: () => void;
}

const SubGroupBuildDrawer: React.FC<Props> = ({
  activeAssetId,
  money,
  sandbox = false,
  onSelectAsset,
  onClose,
}) => {
  const [catId, setCatId] = useState<InfraCategoryId>('transport');
  const [minimized, setMinimized] = useState(false);
  const hierarchy = useMemo(() => getCategoryHierarchy(catId), [catId]);
  const [selectedSub, setSelectedSub] = useState<string>('');
  const activeSub =
    hierarchy.find((s) => s.name === selectedSub) ?? hierarchy[0] ?? null;
  const activeCat = INFRA_CATEGORIES.find((c) => c.id === catId);
  const defaultCondition = evaluateAssetCondition(100);

  if (minimized) {
    return (
      <div
        className="pointer-events-auto bg-slate-950/95 border border-amber-400/35 rounded-xl shadow-2xl px-2.5 py-1.5 w-fit max-w-[min(780px,92vw)] text-white flex items-center gap-2"
        data-testid="subgroup-build-drawer-minimized"
      >
        <span className="text-[10.5px] font-bold text-amber-200 whitespace-nowrap">
          Sub-Groups ({ENCYCLOPEDIA_ASSETS.length}) · {activeCat?.short ?? catId} ▸ {activeSub?.name ?? ''}
        </span>
        <button
          type="button"
          data-testid="expand-subgroup-drawer"
          onClick={() => {
            soundEngine.playClick();
            setMinimized(false);
          }}
          className="px-2 py-0.5 rounded-md bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-100 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
        >
          Expand ▴
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onClose();
          }}
          className="px-1.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold cursor-pointer"
          aria-label="Close sub-groups drawer"
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto bg-slate-950/95 border border-amber-400/35 rounded-2xl shadow-2xl p-2.5 w-full max-w-[min(780px,92vw)] text-white flex flex-col gap-2"
      data-testid="subgroup-build-drawer"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
        <div className="min-w-0">
          <div className="text-[11.5px] font-bold text-amber-200 truncate">
            Sub-Group & Sub-Sub-Group Builder · {ENCYCLOPEDIA_ASSETS.length} Distinct 3D Assets
          </div>
          <div className="text-[9.5px] text-slate-400 truncate">
            Scroll tabs & pick Category → Sub-Group → Sub-Sub-Group → Asset · New build condition:{' '}
            <span style={{ color: defaultCondition.color }}>{defaultCondition.band} (100%)</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="minimize-subgroup-drawer"
            onClick={() => {
              soundEngine.playClick();
              setMinimized(true);
            }}
            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold cursor-pointer"
            title="Minimize drawer"
            aria-label="Minimize sub-groups drawer"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            data-testid="close-subgroup-drawer"
            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold cursor-pointer"
          >
            Close ×
          </button>
        </div>
      </div>

      {/* Level 1: Horizontally scrollable 14 Categories strip */}
      <div className="flex flex-nowrap overflow-x-auto gap-1 pb-1" style={{ scrollbarWidth: 'thin' }}>
        {INFRA_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            data-testid={`sg-cat-${c.id}`}
            onClick={() => {
              soundEngine.playClick();
              setCatId(c.id);
              setSelectedSub('');
            }}
            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap ${
              catId === c.id
                ? 'bg-sky-400 text-slate-950 border-sky-300'
                : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: catId === c.id ? '#0f172a' : c.color }} />
            {c.short}
          </button>
        ))}
      </div>

      {/* Level 2: Scrollable Sub-Groups + Level 3: Scrollable Sub-Sub-Groups & Assets */}
      <div className="grid grid-cols-1 md:grid-cols-[165px_1fr] gap-2 h-[260px] max-h-[40dvh] grid-rows-[auto_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] overflow-hidden">
        <div
          className="flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto min-h-0 overscroll-contain pr-1 pb-1 md:pb-0"
          style={{ scrollbarWidth: 'thin' }}
        >
          <div className="text-[9.5px] font-mono uppercase tracking-wider text-slate-500 hidden md:block px-1">
            Sub-Groups ({hierarchy.length})
          </div>
          {hierarchy.map((sub) => (
            <button
              key={sub.name}
              type="button"
              data-testid={`sg-sub-${sub.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
              onClick={() => {
                soundEngine.playClick();
                setSelectedSub(sub.name);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-left text-[10.5px] font-semibold border shrink-0 cursor-pointer flex items-center justify-between gap-2 ${
                activeSub?.name === sub.name
                  ? 'bg-amber-400/20 border-amber-400/60 text-amber-100'
                  : 'bg-slate-900/90 border-white/10 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span className="truncate">{sub.name}</span>
              <span className="text-[9px] font-mono text-slate-400">
                {sub.subSubGroups.reduce((s, g) => s + g.assets.length, 0)}
              </span>
            </button>
          ))}
        </div>

        {/* Level 3: Scrollable Sub-Sub-Groups & Assets */}
        <div className="overflow-y-auto min-h-0 overscroll-contain space-y-2 pr-1" style={{ scrollbarWidth: 'thin' }}>
          {activeSub?.subSubGroups.map((ssg) => (
            <div key={ssg.name} className="bg-slate-900/75 border border-white/10 rounded-xl p-2 space-y-1.5">
              <div className="text-[10px] font-bold text-cyan-300 flex items-center justify-between">
                <span>↳ {ssg.name}</span>
                <span className="font-mono text-[9px] text-slate-400">{ssg.assets.length} designs</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {ssg.assets.map((asset) => {
                  const canAfford = sandbox || money >= asset.cost;
                  const isActive = activeAssetId === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      data-testid={`sg-asset-${asset.id}`}
                      onClick={() => {
                        soundEngine.playBuild();
                        onSelectAsset(asset);
                      }}
                      className={`text-left rounded-lg p-2 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : canAfford
                          ? 'bg-slate-950 border-white/10 hover:border-sky-400/60 text-slate-200'
                          : 'bg-slate-950/60 border-white/5 text-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10.5px] font-bold truncate">{asset.name}</span>
                        <span className="text-[9.5px] font-mono text-emerald-300 shrink-0">${asset.cost}</span>
                      </div>
                      <div className="text-[9px] font-mono text-slate-400 truncate mt-0.5">
                        L{asset.tier} · {asset.outputLabel} · {asset.footprint} · {asset.reliability}% rel
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SubGroupBuildDrawer;
