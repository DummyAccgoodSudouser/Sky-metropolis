/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Infrastructure Encyclopedia Studio Modal
 * Covers 14 categories, 84 assets, side-by-side comparison, 19 architectural visual skins
 * (with one-click city-wide repaint), 6 universal levels, 5 prestige quality tiers,
 * live dependency bottleneck analyzer, and CC0 open-source prop blueprint guide.
 */
import React, { useMemo, useState } from 'react';
import {
  ARCHITECTURAL_SKINS,
  ENCYCLOPEDIA_ASSETS,
  EncyclopediaAsset,
  EncyclopediaReport,
  INFRA_CATEGORIES,
  INFRA_TIERS,
  InfraCategoryId,
  OPEN_SOURCE_PROP_BLUEPRINTS,
  QUALITY_TIERS,
  QualityTier,
  SkinId,
  compareEncyclopediaAssets,
} from '../utils/infrastructureEncyclopedia';
import { soundEngine } from '../utils/proceduralAssets';

type EncTab = 'catalog' | 'skins' | 'tiers' | 'dependencies' | 'props';

interface EncyclopediaModalProps {
  report: EncyclopediaReport;
  onClose: () => void;
  onApplyCitySkin: (skin: SkinId) => void;
  onApplyCityQuality?: (quality: QualityTier) => void;
  onBuildAsset?: (asset: EncyclopediaAsset) => void;
}

const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({
  report,
  onClose,
  onApplyCitySkin,
  onApplyCityQuality,
  onBuildAsset,
}) => {
  const [tab, setTab] = useState<EncTab>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<InfraCategoryId | 'all'>('all');
  const [tierFilter, setTierFilter] = useState<number>(0);
  const [query, setQuery] = useState('');
  const [compareIds, setCompareIds] = useState<[string, string]>(['en_wind_turbine', 'en_nuclear']);
  const [skinAppliedToast, setSkinAppliedToast] = useState<string | null>(null);

  const filteredAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENCYCLOPEDIA_ASSETS.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (tierFilter > 0 && a.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.subGroup.toLowerCase().includes(q) ||
        a.publicImpact.toLowerCase().includes(q) ||
        a.failureMode.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, tierFilter, query]);

  const assetA = ENCYCLOPEDIA_ASSETS.find((a) => a.id === compareIds[0]) ?? ENCYCLOPEDIA_ASSETS[0];
  const assetB = ENCYCLOPEDIA_ASSETS.find((a) => a.id === compareIds[1]) ?? ENCYCLOPEDIA_ASSETS[1];
  const comparison = useMemo(() => compareEncyclopediaAssets(assetA, assetB), [assetA, assetB]);

  const setCompareSlot = (slot: 0 | 1, asset: EncyclopediaAsset) => {
    soundEngine.playClick();
    setCompareIds((prev) => (slot === 0 ? [asset.id, prev[1]] : [prev[0], asset.id]));
  };

  const handleCitySkin = (skinId: SkinId, skinName: string) => {
    soundEngine.playBuild();
    onApplyCitySkin(skinId);
    setSkinAppliedToast(`Applied "${skinName}" skin to every building`);
    window.setTimeout(() => setSkinAppliedToast(null), 2600);
  };

  const handleCityQuality = (q: QualityTier, name: string) => {
    if (!onApplyCityQuality) return;
    soundEngine.playBuild();
    onApplyCityQuality(q);
    setSkinAppliedToast(`Set all buildings to "${name}" visual prestige`);
    window.setTimeout(() => setSkinAppliedToast(null), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 font-sans text-white"
      data-testid="encyclopedia-modal"
    >
      <div className="w-full max-w-6xl max-h-[88vh] flex flex-col bg-slate-950 border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-slate-900/90">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold tracking-tight text-white">
                Infrastructure Encyclopedia
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/35">
                {report.totalCategories} Categories · {report.totalAssets} Assets · {report.totalSkins} Skins
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Single-player urban systems database · Prestige {report.prestigeScore} · Avg Operational {report.avgOperationalPct}%
            </p>
          </div>
          <div className="flex items-center gap-2">
            {skinAppliedToast && (
              <span className="text-[11px] font-semibold px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                {skinAppliedToast}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              data-testid="close-encyclopedia"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              Close (Esc)
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 px-5 py-2.5 border-b border-white/10 bg-slate-950">
          {(
            [
              ['catalog', `Catalog (${report.totalAssets})`],
              ['skins', `Visual Skins (${report.totalSkins})`],
              ['tiers', 'Levels 1–6 & Prestige'],
              ['dependencies', `Dependencies & Risks (${report.bottlenecks.length})`],
              ['props', 'Open-Source Props'],
            ] as [EncTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-testid={`enc-tab-${id}`}
              onClick={() => {
                soundEngine.playClick();
                setTab(id);
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-sky-400 text-slate-950 border-sky-300'
                  : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'catalog' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search roads, fusion, desalination, hospitals, failure modes..."
                  className="flex-1 min-w-[220px] bg-slate-900 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-sky-400"
                />
                <div className="flex items-center gap-1">
                  {[0, 1, 2, 3, 4, 5, 6].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTierFilter(t)}
                      className={`px-2 py-1 rounded text-[10.5px] font-mono font-bold border cursor-pointer ${
                        tierFilter === t
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
                      }`}
                    >
                      {t === 0 ? 'All Lv' : `L${t}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* 14 Category Filter Strip */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                    categoryFilter === 'all'
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
                  }`}
                >
                  All ({ENCYCLOPEDIA_ASSETS.length})
                </button>
                {INFRA_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border cursor-pointer flex items-center gap-1.5 ${
                      categoryFilter === cat.id
                        ? 'bg-slate-800 text-white border-sky-400'
                        : 'bg-slate-900/90 text-slate-300 border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.short}
                  </button>
                ))}
              </div>

              {/* Side-by-Side Comparison Card */}
              <div className="bg-slate-900/90 border border-sky-400/30 rounded-xl p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">
                    Side-by-Side Facility Comparison
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Greener: <span className="text-emerald-300">{comparison.greener}</span> · Best Cap/$:{' '}
                    <span className="text-amber-300">{comparison.betterValue}</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                  {[assetA, assetB].map((a, i) => (
                    <div key={i} className="bg-slate-950 border border-white/10 rounded-lg p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">
                          {i === 0 ? 'A:' : 'B:'} {a.name}
                        </span>
                        <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-white/10">L{a.tier}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[10px] text-slate-300">
                        <span>Cost: ${a.cost}</span>
                        <span>Upkeep: ${a.upkeep}/d</span>
                        <span>Cap: {a.capacity}</span>
                        <span>Rel: {a.reliability}%</span>
                        <span>Eff: {Math.round(a.efficiency)}%</span>
                        <span className={a.pollution <= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                          Poll: {a.pollution > 0 ? `+${a.pollution}` : a.pollution}
                        </span>
                      </div>
                      <div className="text-[9.5px] text-slate-400">Risk: {a.failureMode}</div>
                    </div>
                  ))}
                  <div className="bg-slate-950 border border-white/10 rounded-lg p-2.5 font-mono text-[10px] space-y-1 flex flex-col justify-center">
                    <div className="text-slate-400 font-sans text-[10px] font-semibold">Delta (B − A)</div>
                    <div className="flex justify-between">
                      <span>Cost Δ</span>
                      <span className={comparison.costDelta > 0 ? 'text-rose-300' : 'text-emerald-300'}>
                        {comparison.costDelta >= 0 ? `+$${comparison.costDelta}` : `-$${Math.abs(comparison.costDelta)}`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Capacity Δ</span>
                      <span className={comparison.capacityDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        {comparison.capacityDelta >= 0 ? `+${comparison.capacityDelta}` : comparison.capacityDelta}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Efficiency Δ</span>
                      <span className="text-sky-300">
                        {comparison.efficiencyDelta >= 0 ? `+${comparison.efficiencyDelta}` : comparison.efficiencyDelta}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pollution Δ</span>
                      <span className={comparison.pollutionDelta <= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                        {comparison.pollutionDelta > 0 ? `+${comparison.pollutionDelta}` : comparison.pollutionDelta}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Asset Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredAssets.map((a) => {
                  const cat = INFRA_CATEGORIES.find((c) => c.id === a.category);
                  return (
                    <div
                      key={a.id}
                      className="bg-slate-900/90 border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-2 hover:border-white/25 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-white leading-tight">{a.name}</div>
                            <div className="text-[10px] text-slate-400">
                              <span style={{ color: cat?.color }}>{cat?.short}</span> · {a.subGroup} · {a.footprint}
                            </div>
                          </div>
                          <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/30 shrink-0">
                            L{a.tier}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 font-mono text-[9.5px] bg-slate-950/70 rounded-lg p-1.5 text-center">
                          <div><span className="text-slate-500 block">Cost</span>${a.cost}</div>
                          <div><span className="text-slate-500 block">Upkeep</span>${a.upkeep}/d</div>
                          <div><span className="text-slate-500 block">Output</span><span className="text-sky-300">{a.outputLabel}</span></div>
                        </div>
                        <div className="text-[10px] text-slate-300">
                          <span className="text-slate-500">Needs:</span> {a.dependencies.join(', ')}
                        </div>
                        <div className="text-[9.5px] text-rose-300/90">
                          <span className="text-slate-500">Failure:</span> {a.failureMode}
                        </div>
                        <div className="text-[9.5px] text-emerald-300/90">
                          <span className="text-slate-500">Impact:</span> {a.publicImpact}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
                        <span className="text-[9.5px] font-mono text-slate-400 truncate">
                          {a.subSubGroup} · Rel {a.reliability}%
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {onBuildAsset && (
                            <button
                              type="button"
                              data-testid={`enc-build-${a.id}`}
                              onClick={() => {
                                soundEngine.playBuild();
                                onBuildAsset(a);
                              }}
                              className="px-2 py-0.5 rounded text-[9.5px] font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer"
                            >
                              Build
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setCompareSlot(0, a)}
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer ${
                              compareIds[0] === a.id
                                ? 'bg-sky-400 text-slate-950 border-sky-300 font-bold'
                                : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15'
                            }`}
                          >
                            Cmp A
                          </button>
                          <button
                            type="button"
                            onClick={() => setCompareSlot(1, a)}
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono border cursor-pointer ${
                              compareIds[1] === a.id
                                ? 'bg-emerald-400 text-slate-950 border-emerald-300 font-bold'
                                : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15'
                            }`}
                          >
                            Cmp B
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'skins' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300 bg-slate-900/90 border border-white/10 rounded-xl p-3">
                Architectural skins change <strong className="text-white">3D silhouettes, rooftop trim, and interior palettes</strong> independently of functional capacity. Click <span className="text-sky-300 font-semibold">Apply to City</span> to restyle your whole island instantly, or click any building to style it individually.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {ARCHITECTURAL_SKINS.map((skin) => {
                  const used = report.skinUsage[skin.id] ?? 0;
                  return (
                    <div
                      key={skin.id}
                      className="bg-slate-900/90 border border-white/10 rounded-xl p-3 space-y-2 hover:border-white/25 transition-colors"
                    >
                      <div className="flex h-6 rounded-lg overflow-hidden border border-white/15">
                        <div className="flex-1" style={{ backgroundColor: skin.wallColor }} title="Wall" />
                        <div className="flex-1" style={{ backgroundColor: skin.roofColor }} title="Roof" />
                        <div className="flex-1" style={{ backgroundColor: skin.accentColor }} title="Accent" />
                        <div className="w-8" style={{ backgroundColor: skin.glowColor }} title="Glow" />
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white">{skin.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {skin.era} · {skin.silhouette.replace('_', ' ')}
                          </div>
                        </div>
                        <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-200 shrink-0">
                          {used} used
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-300 leading-snug">{skin.summary}</p>
                      <button
                        type="button"
                        data-testid={`apply-city-skin-${skin.id}`}
                        onClick={() => handleCitySkin(skin.id, skin.name)}
                        className="w-full py-1.5 rounded-lg text-[10.5px] font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer transition-colors"
                      >
                        Apply to City
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'tiers' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Universal Functional Levels (1 → 6)
                </h3>
                {INFRA_TIERS.map((t) => (
                  <div key={t.tier} className="bg-slate-900/90 border border-white/10 rounded-xl p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{t.name}</span>
                      <span className="text-[10px] font-mono text-emerald-300">
                        Cap ×{t.capacityMult.toFixed(2)} · Upkeep ×{t.upkeepMult.toFixed(2)} · Rel +{t.reliabilityBonus}%
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-400">{t.description}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-pink-300">
                  Visual Quality & Prestige (Independent of Capacity)
                </h3>
                {QUALITY_TIERS.map((q) => (
                  <div key={q.id} className="bg-slate-900/90 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: q.badgeColor }} />
                        {q.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300">
                        {report.qualityUsage[q.id]} built · Prestige +{q.prestigeScore} · Tour +{q.tourismBonusPct}%
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-400">{q.description}</p>
                    {onApplyCityQuality && (
                      <button
                        type="button"
                        onClick={() => handleCityQuality(q.id, q.name)}
                        className="px-2.5 py-1 rounded text-[10px] font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      >
                        Set City Prestige: {q.name}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'dependencies' && (
            <div className="space-y-4">
              {/* System Dependency SVG */}
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-3">
                <div className="text-[11px] font-bold text-sky-200 mb-2">
                  Citywide Infrastructure Dependency Network
                </div>
                <svg viewBox="0 0 760 155" className="w-full h-36" aria-label="Infrastructure Dependency Graph">
                  <defs>
                    <marker id="depArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                      <path d="M0,0 L6,3 L0,6 Z" fill="#64748b" />
                    </marker>
                  </defs>
                  {[
                    [110, 40, 260, 40],
                    [110, 115, 260, 40],
                    [110, 115, 260, 115],
                    [260, 40, 430, 40],
                    [260, 115, 430, 115],
                    [430, 40, 620, 75],
                    [430, 115, 620, 75],
                  ].map(([x1, y1, x2, y2], idx) => (
                    <line key={idx} x1={x1 + 52} y1={y1} x2={x2 - 52} y2={y2} stroke="#475569" strokeWidth="2" markerEnd="url(#depArrow)" />
                  ))}
                  {[
                    { x: 110, y: 40, label: 'Energy Grid', color: '#facc15' },
                    { x: 110, y: 115, label: 'Water & Sewer', color: '#22d3ee' },
                    { x: 260, y: 40, label: 'Transport', color: '#38bdf8' },
                    { x: 260, y: 115, label: 'Waste & Eco', color: '#4ade80' },
                    { x: 430, y: 40, label: 'Health & Safety', color: '#fb7185' },
                    { x: 430, y: 115, label: 'Edu & Telecom', color: '#818cf8' },
                    { x: 620, y: 75, label: 'City Growth', color: '#e879f9' },
                  ].map((n) => (
                    <g key={n.label}>
                      <rect x={n.x - 52} y={n.y - 16} width="104" height="32" rx="8" fill="#0f172a" stroke={n.color} strokeWidth="1.8" />
                      <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">
                        {n.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* 14-Category Live Health Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {report.categories.map((cat) => (
                  <div key={cat.id} className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-white truncate">{cat.name}</span>
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                          cat.status === 'Strong'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : cat.status === 'Partial'
                            ? 'bg-amber-500/20 text-amber-300'
                            : cat.status === 'Stressed'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {cat.status}
                      </span>
                    </div>
                    <div className="text-[9.5px] font-mono text-slate-400">
                      {cat.builtCount} built · {cat.assetCount} types · Op {cat.avgOperationalPct}%
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${cat.avgOperationalPct}%`, backgroundColor: cat.color }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Active Bottlenecks */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  Live Bottlenecks & Maintenance Alerts
                </h3>
                {report.bottlenecks.length === 0 ? (
                  <div className="bg-emerald-500/10 border border-emerald-400/30 rounded-xl p-3 text-xs text-emerald-200">
                    All placed infrastructure is connected, powered, and operating smoothly.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {report.bottlenecks.map((b) => (
                      <div key={`${b.x}-${b.y}`} className="bg-slate-900/90 border border-rose-400/30 rounded-xl p-2.5 text-[10.5px] space-y-1">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-white">
                            {b.buildingType} ({b.x},{b.y}) · {b.skin.name}
                          </span>
                          <span className="font-mono text-rose-300">Op {b.operationalPct}% · {b.failureRisk} Risk</span>
                        </div>
                        <p className="text-slate-300">{b.bottleneckReason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'props' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300 bg-slate-900/90 border border-white/10 rounded-xl p-3">
                SkyMetropolis models its modular 3D exterior silhouettes, streetscape props, and low-poly architectural proportions after CC0 public-domain urban asset kits and open-source city simulation grammars — rendered procedurally at zero external asset load risk.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {OPEN_SOURCE_PROP_BLUEPRINTS.map((p) => (
                  <div key={p.name} className="bg-slate-900/90 border border-white/10 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{p.name}</span>
                      <span className="text-[9.5px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        {p.license}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{p.focus}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EncyclopediaModal;
