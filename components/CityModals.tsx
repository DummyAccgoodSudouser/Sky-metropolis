/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useMemo, useState } from 'react';
import {
  ActiveFestivalState,
  CityIncident,
  CityIntelligenceReport,
  CityMission,
  FestivalConfig,
  GrandSystemsReport,
  MaterialsInventory,
  ModalView,
  PlayMode,
  ScenarioId,
  TechBranch,
  TechNodeConfig,
  WorldSystemsReport,
} from '../types';
import {
  FESTIVAL_CATALOG,
  REGIONAL_CITIES,
  SCENARIO_PRESETS,
  TECH_GRAPH,
  canUnlockTechNode,
} from '../utils/grandSystems';
import { MATERIAL_META } from '../utils/simulation';
import { soundEngine } from '../utils/proceduralAssets';

interface CityModalsProps {
  modalView: ModalView;
  onClose: () => void;
  intelligence: CityIntelligenceReport;
  worldSystems: WorldSystemsReport;
  grandSystems: GrandSystemsReport;
  money: number;
  materials: MaterialsInventory;
  playMode: PlayMode;
  onChangePlayMode: (mode: PlayMode) => void;
  rentControlFactor: number;
  onChangeRentControl: (value: number) => void;
  unlockedTechNodes: string[];
  onUnlockTechNode: (node: TechNodeConfig) => void;
  activeTradePacts: string[];
  onToggleTradePact: (cityId: string) => void;
  activeFestival: ActiveFestivalState | null;
  onLaunchFestival: (festival: FestivalConfig) => void;
  onClaimMission: (mission: CityMission) => void;
  onLoadScenario: (id: ScenarioId) => void;
  activeScenario: ScenarioId;
  activeIncident: CityIncident | null;
  onDispatchIncident: () => void;
  onDismissIncident: () => void;
}

const GROUP_COLORS: Record<string, { bg: string; border: string; text: string; line: string }> = {
  Infra: { bg: '#0c2744', border: '#38bdf8', text: '#bae6fd', line: '#38bdf8' },
  Economy: { bg: '#2f2008', border: '#fbbf24', text: '#fde68a', line: '#fbbf24' },
  Society: { bg: '#1e163b', border: '#a78bfa', text: '#ddd6fe', line: '#a78bfa' },
  Environment: { bg: '#0b2b20', border: '#34d399', text: '#a7f3d0', line: '#34d399' },
};

const ALL_TECH_BRANCHES: ('All' | TechBranch)[] = [
  'All',
  'Energy',
  'Transport',
  'Construction',
  'Manufacturing',
  'Agriculture',
  'Healthcare',
  'Education',
  'Environment',
  'Comms',
  'Automation',
  'Logistics',
  'Planning',
];

const CityModals: React.FC<CityModalsProps> = ({
  modalView,
  onClose,
  intelligence,
  worldSystems,
  grandSystems,
  money,
  materials,
  playMode,
  onChangePlayMode,
  rentControlFactor,
  onChangeRentControl,
  unlockedTechNodes,
  onUnlockTechNode,
  activeTradePacts,
  onToggleTradePact,
  activeFestival,
  onLaunchFestival,
  onClaimMission,
  onLoadScenario,
  activeScenario,
  activeIncident,
  onDispatchIncident,
  onDismissIncident,
}) => {
  const [techBranch, setTechBranch] = useState<'All' | TechBranch>('All');
  const [selectedTechId, setSelectedTechId] = useState<string>(TECH_GRAPH[0].id);
  const [selectedCityId, setSelectedCityId] = useState<string>(REGIONAL_CITIES[0].id);
  const [selectedCausalId, setSelectedCausalId] = useState<string>('happiness');
  const [eventsSubTab, setEventsSubTab] = useState<'festivals' | 'scenarios'>('festivals');
  const [ledgerSubTab, setLedgerSubTab] = useState<'housing' | 'corps'>('housing');
  const [corpFilter, setCorpFilter] = useState<string>('All');
  const [missionFilter, setMissionFilter] = useState<string>('All');

  // Hooks unconditionally above early return
  const techPositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const tiers: TechNodeConfig[][] = [[], [], []];
    for (const node of TECH_GRAPH) {
      tiers[node.tier].push(node);
    }
    const tierX = [125, 395, 665];
    tiers.forEach((nodes, tIdx) => {
      const gap = Math.max(82, Math.min(108, 860 / Math.max(1, nodes.length)));
      nodes.forEach((n, i) => {
        map.set(n.id, { x: tierX[tIdx], y: 58 + i * gap });
      });
    });
    return map;
  }, []);

  if (!modalView) return null;

  const closeWithSound = () => {
    soundEngine.playClick();
    onClose();
  };

  const renderBackdrop = (children: React.ReactNode, ariaLabel: string) => (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) closeWithSound();
      }}
    >
      {children}
    </div>
  );

  // =========================================================================
  // 1. BLUEPRINT TECH TREE NODE-GRAPH MODAL
  // =========================================================================
  if (modalView === 'techTree') {
    const selectedNode = TECH_GRAPH.find((t) => t.id === selectedTechId) ?? TECH_GRAPH[0];
    const isUnlocked = unlockedTechNodes.includes(selectedNode.id);
    const canBuy = playMode === 'sandbox' ? !isUnlocked : canUnlockTechNode(selectedNode, unlockedTechNodes, money, materials);
    const visibleNodes = TECH_GRAPH.filter((t) => techBranch === 'All' || t.branch === techBranch);
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const maxY = Math.max(560, ...Array.from(techPositions.values()).map((p) => p.y + 80));

    return renderBackdrop(
      <div
        className="modal-enter blueprint-grid w-full max-w-[1160px] h-[min(86vh,760px)] rounded-2xl border border-sky-400/40 shadow-2xl flex flex-col overflow-hidden text-white"
        data-testid="modal-tech-tree"
      >
        <div className="px-5 py-3.5 bg-slate-950/90 border-b border-sky-400/20 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-base font-bold tracking-tight text-sky-100 whitespace-nowrap">
              Blueprint Research Tree
            </h2>
            <span className="text-xs text-sky-300/80 font-mono tabular-nums whitespace-nowrap">
              {unlockedTechNodes.length} / {TECH_GRAPH.length} unlocked · 12 branches
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-mono text-amber-300 tabular-nums">${money.toLocaleString()}</span>
            <button
              type="button"
              onClick={closeWithSound}
              aria-label="Close tech tree modal"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-100 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Branch Filter Tabs */}
        <div className="px-4 py-2 bg-slate-950/70 border-b border-white/10 flex gap-1.5 overflow-x-auto shrink-0">
          {ALL_TECH_BRANCHES.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTechBranch(b);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                techBranch === b ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Interactive Bezier Graph Canvas */}
          <div className="flex-1 overflow-auto p-3 relative">
            <div className="relative min-w-[820px]" style={{ height: maxY }}>
              {/* Tier headers */}
              <div className="flex absolute top-0 left-0 w-full text-[11px] font-mono text-sky-300/80 pointer-events-none">
                <span className="absolute left-[40px]">Tier I · Foundations</span>
                <span className="absolute left-[310px]">Tier II · Integration</span>
                <span className="absolute left-[580px]">Tier III · Sky-Era</span>
              </div>

              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox={`0 0 820 ${maxY}`}
                aria-hidden="true"
              >
                {TECH_GRAPH.map((node) =>
                  node.requires.map((reqId) => {
                    const a = techPositions.get(reqId);
                    const b = techPositions.get(node.id);
                    if (!a || !b) return null;
                    const active = unlockedTechNodes.includes(reqId) && unlockedTechNodes.includes(node.id);
                    const ready = unlockedTechNodes.includes(reqId) && !unlockedTechNodes.includes(node.id);
                    const faded = !(visibleIds.has(node.id) || visibleIds.has(reqId));
                    const midX = (a.x + b.x) / 2;
                    return (
                      <path
                        key={`${reqId}->${node.id}`}
                        d={`M ${a.x + 102} ${a.y + 28} C ${midX + 26} ${a.y + 28}, ${midX - 26} ${b.y + 28}, ${b.x - 90} ${b.y + 28}`}
                        fill="none"
                        stroke={active ? '#34d399' : ready ? '#38bdf8' : 'rgba(148,163,184,0.32)'}
                        strokeWidth={active ? 2.5 : ready ? 2 : 1.3}
                        strokeDasharray={ready ? '5 4' : undefined}
                        opacity={faded ? 0.16 : 1}
                      />
                    );
                  })
                )}
              </svg>

              {TECH_GRAPH.map((node) => {
                const pos = techPositions.get(node.id);
                if (!pos) return null;
                const unlocked = unlockedTechNodes.includes(node.id);
                const reqsMet = node.requires.every((r) => unlockedTechNodes.includes(r));
                const isSelected = node.id === selectedNode.id;
                const dimmed = !visibleIds.has(node.id);

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-testid={`tech-node-${node.id}`}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedTechId(node.id);
                    }}
                    style={{ left: pos.x - 90, top: pos.y, opacity: dimmed ? 0.25 : 1 }}
                    className={`absolute w-[192px] text-left rounded-xl px-3 py-2 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-900/95 border-sky-300 ring-2 ring-sky-400/40'
                        : unlocked
                        ? 'bg-emerald-950/90 border-emerald-400/60 hover:border-emerald-300'
                        : reqsMet
                        ? 'bg-slate-900/95 border-sky-400/45 hover:border-sky-300'
                        : 'bg-slate-950/90 border-white/15 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-slate-400">{node.branch}</span>
                      <span
                        className={
                          unlocked ? 'text-emerald-300' : reqsMet ? 'text-sky-300' : 'text-slate-500'
                        }
                      >
                        {unlocked ? 'Done' : reqsMet ? 'Ready' : 'Locked'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white truncate mt-0.5">{node.name}</div>
                    <div className="text-[10.5px] text-slate-300 truncate">{node.effectSummary}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Node Detail Rail */}
          <aside className="w-full lg:w-[290px] bg-slate-950/95 border-t lg:border-t-0 lg:border-l border-sky-400/20 p-4 flex flex-col justify-between gap-4 shrink-0">
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-mono text-sky-300">
                  {selectedNode.branch} · Tier {selectedNode.tier + 1}
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">{selectedNode.name}</h3>
                <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                  {selectedNode.description}
                </p>
              </div>

              <div className="py-2.5 border-y border-white/10">
                <div className="text-[10.5px] text-slate-400">Impact</div>
                <div className="text-sm font-semibold text-emerald-300 mt-0.5">
                  {selectedNode.effectSummary}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] text-slate-400 mb-1.5">Prerequisites</div>
                {selectedNode.requires.length === 0 ? (
                  <div className="text-xs text-slate-400">Available immediately</div>
                ) : (
                  <div className="space-y-1">
                    {selectedNode.requires.map((reqId) => {
                      const req = TECH_GRAPH.find((t) => t.id === reqId);
                      const met = unlockedTechNodes.includes(reqId);
                      return (
                        <button
                          key={reqId}
                          type="button"
                          onClick={() => setSelectedTechId(reqId)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs border flex items-center justify-between cursor-pointer ${
                            met
                              ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                              : 'bg-white/5 border-white/10 text-slate-300'
                          }`}
                        >
                          <span className="truncate">{req?.name ?? reqId}</span>
                          <span className="text-[10px] font-mono">{met ? 'Met' : 'Needed'}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="text-[10.5px] text-slate-400 mb-1">Research Cost</div>
                <div className="flex flex-wrap gap-2 text-xs font-mono tabular-nums text-amber-200">
                  <span>${selectedNode.moneyCost}</span>
                  {Object.entries(selectedNode.materials).map(([mat, qty]) => {
                    const owned = materials[mat as keyof MaterialsInventory] ?? 0;
                    const ok = playMode === 'sandbox' || owned >= (qty ?? 0);
                    return (
                      <span key={mat} className={ok ? 'text-slate-200' : 'text-rose-300'}>
                        {MATERIAL_META[mat as keyof MaterialsInventory]?.label ?? mat} {owned}/{qty}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="tech-unlock-btn"
              disabled={!canBuy}
              onClick={() => {
                soundEngine.playBuild();
                onUnlockTechNode(selectedNode);
              }}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-colors ${
                isUnlocked
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 cursor-default'
                  : canBuy
                  ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isUnlocked
                ? 'Research Complete'
                : canBuy
                ? playMode === 'sandbox'
                  ? 'Unlock (Sandbox)'
                  : `Research for $${selectedNode.moneyCost}`
                : 'Requirements Not Met'}
            </button>
          </aside>
        </div>
      </div>,
      'Blueprint Research Tree'
    );
  }

  // =========================================================================
  // 2. REGIONAL SKY-ATLAS MODAL (Cartographic Map + Trade Pacts)
  // =========================================================================
  if (modalView === 'atlas') {
    const city = REGIONAL_CITIES.find((c) => c.id === selectedCityId) ?? REGIONAL_CITIES[0];
    const hasPact = activeTradePacts.includes(city.id);
    const totalPactIncome = REGIONAL_CITIES.filter((c) => activeTradePacts.includes(c.id)).reduce(
      (s, c) => s + (c.dailyTradeIncome - c.dailyTradeCost),
      0
    );

    return renderBackdrop(
      <div
        className="modal-enter atlas-canvas w-full max-w-[1060px] h-[min(84vh,690px)] rounded-2xl border border-cyan-400/35 shadow-2xl flex flex-col overflow-hidden text-white"
        data-testid="modal-atlas"
      >
        <div className="px-5 py-3.5 bg-slate-950/85 border-b border-cyan-400/20 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-bold text-cyan-100">Regional Sky-Atlas</h2>
            <div className="text-xs text-slate-300 font-mono tabular-nums">
              {activeTradePacts.length} active pacts · Net trade {totalPactIncome >= 0 ? `+$${totalPactIncome}` : `-$${Math.abs(totalPactIncome)}`}/d · {grandSystems.tourism.dailyVisitors} visitors/d
            </div>
          </div>
          <button
            type="button"
            onClick={closeWithSound}
            aria-label="Close regional sky-atlas modal"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Interactive Archipelago Map */}
          <div className="flex-1 relative min-h-[320px] p-4">
            <svg viewBox="0 0 100 100" className="w-full h-full max-h-[540px]" preserveAspectRatio="xMidYMid meet">
              {/* Airship lanes */}
              {REGIONAL_CITIES.map((rc) => {
                const active = activeTradePacts.includes(rc.id);
                return (
                  <g key={`lane-${rc.id}`}>
                    <line
                      x1="50"
                      y1="50"
                      x2={rc.xPct}
                      y2={rc.yPct}
                      stroke={active ? rc.accent : 'rgba(148,163,184,0.28)'}
                      strokeWidth={active ? '0.9' : '0.45'}
                      strokeDasharray={active ? '2.2 1.4' : '1.4 1.8'}
                    />
                    <text
                      x={50 * 0.56 + rc.xPct * 0.44}
                      y={50 * 0.56 + rc.yPct * 0.44 - 2.6}
                      fill={active ? '#e2e8f0' : '#94a3b8'}
                      fontSize="2.35"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {rc.distanceKm} km
                    </text>
                  </g>
                );
              })}

              {/* Compass ring */}
              <circle cx="50" cy="50" r="10.5" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" strokeWidth="0.6" />
              <circle cx="50" cy="50" r="6" fill="#0ea5e9" />
              <text x="50" y="65.5" fill="#f8fafc" fontSize="3.2" fontWeight="700" textAnchor="middle">
                SkyMetropolis
              </text>
              <text x="50" y="69" fill="#bae6fd" fontSize="2.3" textAnchor="middle">
                Capital · {intelligence.buildings.length} structures
              </text>

              {/* Neighboring cities */}
              {REGIONAL_CITIES.map((rc) => {
                const active = activeTradePacts.includes(rc.id);
                const selected = rc.id === city.id;
                return (
                  <g
                    key={rc.id}
                    className="cursor-pointer"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedCityId(rc.id);
                    }}
                  >
                    <circle
                      cx={rc.xPct}
                      cy={rc.yPct}
                      r={selected ? 8.2 : 6.4}
                      fill={active ? `${rc.accent}33` : 'rgba(15,23,42,0.85)'}
                      stroke={selected ? '#ffffff' : rc.accent}
                      strokeWidth={selected ? '0.9' : '0.55'}
                    />
                    <circle cx={rc.xPct} cy={rc.yPct} r="3.2" fill={rc.accent} />
                    <text
                      x={rc.xPct}
                      y={rc.yPct + 11.5}
                      fill="#f8fafc"
                      fontSize="3.1"
                      fontWeight="700"
                      textAnchor="middle"
                    >
                      {rc.name}
                    </text>
                    <text
                      x={rc.xPct}
                      y={rc.yPct + 14.8}
                      fill="#cbd5e1"
                      fontSize="2.2"
                      textAnchor="middle"
                    >
                      {rc.specialty}{active ? ' · Pact Active' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Partner City Panel */}
          <aside className="w-full lg:w-[320px] bg-slate-950/95 border-t lg:border-t-0 lg:border-l border-cyan-400/20 p-5 flex flex-col justify-between gap-4 shrink-0">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono" style={{ color: city.accent }}>
                  {city.specialty} Hub · {city.distanceKm} km away
                </div>
                <h3 className="text-xl font-bold text-white mt-0.5">{city.name}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{city.tagline}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
                <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">Population</div>
                  <div className="text-sm font-bold text-white mt-0.5">{city.population.toLocaleString()}</div>
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">Relation</div>
                  <div className="text-sm font-bold text-emerald-300 mt-0.5">{city.relation}%</div>
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">Sends Daily</div>
                  <div className="text-xs font-bold text-sky-200 mt-0.5">
                    +{city.exportQtyPerDay} {MATERIAL_META[city.exportMaterial].label}
                  </div>
                </div>
                <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">Net Cash / Day</div>
                  <div className="text-xs font-bold text-amber-300 mt-0.5">
                    +${city.dailyTradeIncome - city.dailyTradeCost}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Airship freight revenue</span>
                  <span className="font-mono text-emerald-300 tabular-nums">+${city.dailyTradeIncome}/d</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tariff & fuel fee</span>
                  <span className="font-mono text-rose-300 tabular-nums">-${city.dailyTradeCost}/d</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tourism exchange bonus</span>
                  <span className="font-mono text-cyan-200 tabular-nums">+{city.tourismLink} vis/d</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid={`trade-pact-toggle-${city.id}`}
              onClick={() => {
                soundEngine.playBuild();
                onToggleTradePact(city.id);
              }}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                hasPact
                  ? 'bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100'
                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              {hasPact ? 'Cancel Trade Pact' : 'Sign Trade Pact'}
            </button>
          </aside>
        </div>
      </div>,
      'Regional Sky-Atlas'
    );
  }

  // =========================================================================
  // 3. INTERACTIVE CAUSAL DEPENDENCY GRAPH MODAL
  // =========================================================================
  if (modalView === 'causal') {
    const { causalNodes, causalEdges } = grandSystems;
    const focus = causalNodes.find((n) => n.id === selectedCausalId) ?? causalNodes[0];
    const incoming = causalEdges.filter((e) => e.to === focus.id);
    const outgoing = causalEdges.filter((e) => e.from === focus.id);

    return renderBackdrop(
      <div
        className="modal-enter w-full max-w-[1120px] h-[min(85vh,710px)] rounded-2xl bg-slate-950 border border-violet-400/35 shadow-2xl flex flex-col overflow-hidden text-white"
        data-testid="modal-causal"
      >
        <div className="px-5 py-3.5 bg-slate-900/95 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-bold text-violet-100">Causal Systems Graph</h2>
            <div className="text-xs text-slate-300">
              Select any node to trace live upstream causes and downstream city ripples
            </div>
          </div>
          <button
            type="button"
            onClick={closeWithSound}
            aria-label="Close causal systems graph modal"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <div className="flex-1 p-3 overflow-auto flex items-center justify-center bg-slate-950">
            <svg viewBox="0 0 980 540" className="w-full h-full max-h-[540px] min-w-[680px]">
              {/* Directed edges */}
              {causalEdges.map((e, i) => {
                const a = causalNodes.find((n) => n.id === e.from);
                const b = causalNodes.find((n) => n.id === e.to);
                if (!a || !b) return null;
                const related = e.from === focus.id || e.to === focus.id;
                const color = e.from === focus.id ? '#34d399' : e.to === focus.id ? '#38bdf8' : '#475569';
                const sameCol = Math.abs(a.x - b.x) < 12;
                const mx = (a.x + b.x) / 2;
                const dPath = sameCol
                  ? `M ${a.x} ${a.y + 30} L ${b.x} ${b.y - 30}`
                  : `M ${a.x + 76} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x - 76} ${b.y}`;
                return (
                  <path
                    key={`${e.from}-${e.to}-${i}`}
                    d={dPath}
                    fill="none"
                    stroke={color}
                    strokeWidth={related ? 2.8 : 1.1}
                    opacity={related ? 0.95 : 0.28}
                  />
                );
              })}

              {/* Nodes */}
              {causalNodes.map((n) => {
                const palette = GROUP_COLORS[n.group];
                const isFocus = n.id === focus.id;
                const isNeighbor =
                  incoming.some((e) => e.from === n.id) || outgoing.some((e) => e.to === n.id);
                return (
                  <g
                    key={n.id}
                    className="cursor-pointer"
                    opacity={isFocus || isNeighbor ? 1 : 0.48}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedCausalId(n.id);
                    }}
                  >
                    <rect
                      x={n.x - 76}
                      y={n.y - 30}
                      width="152"
                      height="60"
                      rx="12"
                      fill={palette.bg}
                      stroke={isFocus ? '#ffffff' : palette.border}
                      strokeWidth={isFocus ? 2.5 : 1.3}
                    />
                    <text
                      x={n.x - 62}
                      y={n.y - 10}
                      fill={palette.text}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {n.group}
                    </text>
                    <text
                      x={n.x + 62}
                      y={n.y - 9}
                      fill="#ffffff"
                      fontSize="12"
                      fontWeight="700"
                      textAnchor="end"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {n.score}
                    </text>
                    <text
                      x={n.x - 62}
                      y={n.y + 14}
                      fill="#f8fafc"
                      fontSize="13"
                      fontWeight="700"
                    >
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Focused Node Inspector Rail */}
          <aside className="w-full lg:w-[295px] bg-slate-900/95 border-t lg:border-t-0 lg:border-l border-white/10 p-4 overflow-y-auto space-y-4 shrink-0">
            <div>
              <div className="text-[11px] font-mono text-violet-300">{focus.group} System</div>
              <div className="flex items-baseline justify-between mt-0.5">
                <h3 className="text-lg font-bold text-white">{focus.label}</h3>
                <span className="text-xl font-mono font-bold tabular-nums text-white">{focus.score}/100</span>
              </div>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{focus.summary}</p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-sky-300">Driven By ({incoming.length})</div>
              {incoming.length === 0 ? (
                <div className="text-xs text-slate-400">Primary root infrastructure input.</div>
              ) : (
                incoming.map((e) => {
                  const src = causalNodes.find((n) => n.id === e.from);
                  return (
                    <button
                      key={`in-${e.from}`}
                      type="button"
                      onClick={() => setSelectedCausalId(e.from)}
                      className="w-full text-left px-2.5 py-2 rounded-lg bg-slate-950/70 border border-white/10 hover:border-sky-400/50 cursor-pointer"
                    >
                      <div className="flex justify-between text-xs font-semibold text-white">
                        <span>{src?.label}</span>
                        <span className="font-mono text-sky-300">{src?.score}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">{e.label}</div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-emerald-300">Drives ({outgoing.length})</div>
              {outgoing.length === 0 ? (
                <div className="text-xs text-slate-400">Final city outcome indicator.</div>
              ) : (
                outgoing.map((e) => {
                  const dst = causalNodes.find((n) => n.id === e.to);
                  return (
                    <button
                      key={`out-${e.to}`}
                      type="button"
                      onClick={() => setSelectedCausalId(e.to)}
                      className="w-full text-left px-2.5 py-2 rounded-lg bg-slate-950/70 border border-white/10 hover:border-emerald-400/50 cursor-pointer"
                    >
                      <div className="flex justify-between text-xs font-semibold text-white">
                        <span>{dst?.label}</span>
                        <span className="font-mono text-emerald-300">{dst?.score}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">{e.label}</div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      </div>,
      'Causal Systems Graph'
    );
  }

  // =========================================================================
  // 4. REAL ESTATE & CORPORATE BROADSHEET LEDGER MODAL
  // =========================================================================
  if (modalView === 'ledger') {
    const filteredCorps = grandSystems.corporations.filter(
      (c) => corpFilter === 'All' || c.sector === corpFilter
    );

    return renderBackdrop(
      <div
        className="modal-enter broadsheet-bg w-full max-w-[1080px] h-[min(85vh,720px)] rounded-2xl border border-amber-400/35 shadow-2xl flex flex-col overflow-hidden text-white"
        data-testid="modal-ledger"
      >
        <div className="px-5 py-3.5 bg-slate-950/90 border-b border-amber-400/20 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <h2 className="text-base font-bold text-amber-100 whitespace-nowrap">
              Real Estate & Corporate Ledger
            </h2>
            <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setLedgerSubTab('housing')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  ledgerSubTab === 'housing' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Housing Market
              </button>
              <button
                type="button"
                onClick={() => setLedgerSubTab('corps')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  ledgerSubTab === 'corps' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Corporations ({grandSystems.corporations.length})
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={closeWithSound}
            aria-label="Close real estate and corporate ledger modal"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {ledgerSubTab === 'housing' ? (
            <>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex flex-wrap gap-6 text-xs font-mono tabular-nums">
                  <div>
                    <div className="text-slate-400 font-sans">Avg Home Price</div>
                    <div className="text-lg font-bold text-white">${Math.round(intelligence.households.avgHomePrice / 1000).toLocaleString()}k</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-sans">Avg Monthly Rent</div>
                    <div className="text-lg font-bold text-amber-300">${Math.round(intelligence.households.avgRent * rentControlFactor).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-sans">Affordability</div>
                    <div className="text-lg font-bold text-emerald-300">{intelligence.households.affordabilityIndex}/100</div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-sans">Vacancy Rate</div>
                    <div className="text-lg font-bold text-sky-300">{intelligence.households.vacancyRate}%</div>
                  </div>
                </div>

                {/* Rent Control Policy Slider */}
                <label className="flex flex-col gap-1 min-w-[230px]">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-semibold">Rent Cap Policy</span>
                    <span className="font-mono text-amber-300 tabular-nums">{Math.round(rentControlFactor * 100)}% of market</span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.3}
                    step={0.05}
                    value={rentControlFactor}
                    onChange={(e) => onChangeRentControl(Number(e.target.value))}
                    className="accent-amber-400 cursor-pointer"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {grandSystems.housingSegments.map((seg) => (
                  <div
                    key={seg.id}
                    className="bg-slate-900/80 border border-white/10 rounded-xl p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">{seg.type}</h3>
                        <div className="text-[11px] font-mono text-slate-400 tabular-nums">{seg.units} units active</div>
                      </div>
                      <span
                        className={`text-[10.5px] font-mono font-semibold ${
                          seg.gentrificationRisk === 'High'
                            ? 'text-rose-300'
                            : seg.gentrificationRisk === 'Moderate'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {seg.gentrificationRisk} risk
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-2 border-t border-white/10">
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">Median Price</div>
                        <div className="text-white font-semibold">${Math.round(seg.avgPrice / 1000).toLocaleString()}k</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">Rent / mo</div>
                        <div className="text-amber-200 font-semibold">${seg.monthlyRent.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">Vacancy</div>
                        <div className="text-slate-200">{seg.vacancyRate}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-sans">Gross Yield</div>
                        <div className="text-emerald-300">{seg.yieldPct}%</div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10.5px] text-slate-400 mb-1">
                        <span>Demand Index</span>
                        <span className="font-mono text-white tabular-nums">{seg.demandScore}/100</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${seg.demandScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Retail', 'Hospitality', 'Manufacturing', 'Agriculture', 'Landmark'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCorpFilter(s)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      corpFilter === s ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto border border-white/10 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900/95 text-slate-400 border-b border-white/10">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Company</th>
                      <th className="px-3 py-2.5 font-semibold">Sector</th>
                      <th className="px-3 py-2.5 font-semibold">District</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Staff</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Revenue/d</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Margin</th>
                      <th className="px-3 py-2.5 font-semibold text-center">Rating</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                    {filteredCorps.map((c) => (
                      <tr key={c.id} className="hover:bg-white/5">
                        <td className="px-3.5 py-2.5 font-sans">
                          <div className="font-semibold text-white">{c.name}</div>
                          <div className="text-[10.5px] text-slate-400">Owner: {c.owner}</div>
                        </td>
                        <td className="px-3 py-2.5 font-sans text-slate-300">{c.sector}</td>
                        <td className="px-3 py-2.5 font-sans text-slate-300">{c.district}</td>
                        <td className="px-3 py-2.5 text-right text-slate-200">{c.employees}</td>
                        <td className="px-3 py-2.5 text-right text-emerald-300">${c.dailyRevenue}</td>
                        <td className={`px-3 py-2.5 text-right ${c.marginPct >= 0 ? 'text-white' : 'text-rose-300'}`}>
                          {c.marginPct}%
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-amber-300">{c.creditRating}</td>
                        <td
                          className={`px-3.5 py-2.5 text-right font-sans font-semibold ${
                            c.status === 'Thriving'
                              ? 'text-emerald-300'
                              : c.status === 'Watchlist'
                              ? 'text-rose-300'
                              : 'text-sky-200'
                          }`}
                        >
                          {c.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>,
      'Real Estate and Corporate Ledger'
    );
  }

  // =========================================================================
  // 5. EVENTS, TOURISM & SCENARIO STUDIO MODAL
  // =========================================================================
  if (modalView === 'events') {
    const { tourism } = grandSystems;
    return renderBackdrop(
      <div
        className="modal-enter w-full max-w-[1040px] h-[min(85vh,700px)] rounded-2xl bg-slate-950 border border-pink-400/35 shadow-2xl flex flex-col overflow-hidden text-white"
        data-testid="modal-events"
      >
        <div className="px-5 py-3.5 bg-slate-900 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-base font-bold text-pink-100 whitespace-nowrap">
              Festivals & Scenarios
            </h2>
            <div className="flex gap-1 bg-slate-950 p-1 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setEventsSubTab('festivals')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  eventsSubTab === 'festivals' ? 'bg-pink-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Host Event
              </button>
              <button
                type="button"
                onClick={() => setEventsSubTab('scenarios')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  eventsSubTab === 'scenarios' ? 'bg-pink-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Scenarios & Mode
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={closeWithSound}
            aria-label="Close festivals and scenarios modal"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {eventsSubTab === 'festivals' ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pb-4 border-b border-white/10 font-mono tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-400 font-sans">Daily Visitors</div>
                  <div className="text-xl font-bold text-white">{tourism.dailyVisitors}</div>
                  <div className="text-[10.5px] text-slate-400 font-sans">
                    {tourism.tourists} leisure · {tourism.businessVisitors} business
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-sans">Attraction Score</div>
                  <div className="text-xl font-bold text-pink-300">{tourism.attractionScore}/100</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-sans">Hotel Demand</div>
                  <div className="text-xl font-bold text-sky-300">{tourism.hotelDemand}%</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-sans">Visitor Revenue</div>
                  <div className="text-xl font-bold text-emerald-300">+${tourism.dailyTourismRevenue}/d</div>
                </div>
              </div>

              {activeFestival && (
                <div className="bg-pink-500/15 border border-pink-400/40 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-pink-100">Now Live: {activeFestival.name}</div>
                    <div className="text-xs text-slate-300">
                      +{activeFestival.visitorBoost} visitors · +${activeFestival.dailyRevenue}/d · +{activeFestival.happinessBoost} happiness
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-pink-200 whitespace-nowrap">
                    {activeFestival.daysRemaining}d left
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {FESTIVAL_CATALOG.map((fest) => {
                  const canAfford = playMode === 'sandbox' || money >= fest.cost;
                  const isRunning = activeFestival?.id === fest.id;
                  return (
                    <div
                      key={fest.id}
                      className="bg-slate-900/90 border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="text-[10.5px] font-mono" style={{ color: fest.accent }}>
                          {fest.category} · {fest.durationDays} days
                        </div>
                        <h3 className="text-sm font-bold text-white">{fest.name}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{fest.description}</p>
                      </div>

                      <div className="space-y-2.5 pt-2.5 border-t border-white/10">
                        <div className="grid grid-cols-2 gap-1 text-[11px] font-mono tabular-nums text-slate-300">
                          <span>+{fest.visitorBoost} visitors</span>
                          <span className="text-right text-emerald-300">+${fest.dailyRevenue}/d</span>
                          <span>+{fest.happinessBoost} joy</span>
                          <span className="text-right text-amber-300">+{fest.trafficImpact}% traffic</span>
                        </div>
                        <button
                          type="button"
                          data-testid={`launch-festival-${fest.id}`}
                          disabled={!canAfford || isRunning}
                          onClick={() => {
                            soundEngine.playBuild();
                            onLaunchFestival(fest);
                          }}
                          className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                            isRunning
                              ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                              : canAfford
                              ? 'bg-pink-400 hover:bg-pink-300 text-slate-950 cursor-pointer'
                              : 'bg-white/10 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isRunning ? 'Currently Hosting' : `Host Event · $${fest.cost}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-5">
              {/* Sandbox vs Progression mode switch */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-bold text-white">Simulation Ruleset</h3>
                  <p className="text-xs text-slate-300">
                    Progression enforces treasury, materials, and prerequisites. Sandbox unlocks everything freely.
                  </p>
                </div>
                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-white/10 shrink-0">
                  <button
                    type="button"
                    data-testid="mode-progression"
                    onClick={() => onChangePlayMode('progression')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      playMode === 'progression' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Progression
                  </button>
                  <button
                    type="button"
                    data-testid="mode-sandbox"
                    onClick={() => onChangePlayMode('sandbox')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      playMode === 'sandbox' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Sandbox
                  </button>
                </div>
              </div>

              {/* Scenarios Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {SCENARIO_PRESETS.map((sc) => {
                  const isCurrent = activeScenario === sc.id;
                  return (
                    <div
                      key={sc.id}
                      className={`bg-slate-900/90 border rounded-xl p-4 flex flex-col justify-between gap-3 ${
                        isCurrent ? 'border-sky-400/70' : 'border-white/10'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="text-[10.5px] font-mono" style={{ color: sc.accent }}>
                          {sc.difficulty} · Day {sc.startingDay} · {sc.startingWeather}
                        </div>
                        <h3 className="text-sm font-bold text-white">{sc.name}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{sc.description}</p>
                      </div>
                      <div className="space-y-2.5 pt-2.5 border-t border-white/10">
                        <div className="flex justify-between text-xs font-mono tabular-nums">
                          <span className="text-emerald-300">${sc.startingMoney} start</span>
                          <span className={sc.startingDebt > 0 ? 'text-rose-300' : 'text-slate-400'}>
                            ${sc.startingDebt} debt
                          </span>
                        </div>
                        <button
                          type="button"
                          data-testid={`load-scenario-${sc.id}`}
                          onClick={() => {
                            soundEngine.playBuild();
                            onLoadScenario(sc.id);
                          }}
                          className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                            isCurrent
                              ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
                              : 'bg-white/10 hover:bg-white/20 text-white'
                          }`}
                        >
                          {isCurrent ? 'Restart Scenario' : 'Launch Scenario'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>,
      'Festivals and Scenarios Studio'
    );
  }

  // =========================================================================
  // 6. MISSIONS & PROGRESSION CHARTER MODAL
  // =========================================================================
  if (modalView === 'missions') {
    const categories = ['All', 'Growth', 'Economy', 'Civic', 'Utilities', 'Sustainability', 'Research'];
    const filtered = grandSystems.missions.filter(
      (m) => missionFilter === 'All' || m.category === missionFilter
    );
    const doneCount = grandSystems.missions.filter((m) => m.completed).length;

    return renderBackdrop(
      <div
        className="modal-enter w-full max-w-[960px] h-[min(84vh,690px)] rounded-2xl bg-slate-950 border border-emerald-400/35 shadow-2xl flex flex-col overflow-hidden text-white"
        data-testid="modal-missions"
      >
        <div className="px-5 py-4 bg-slate-900 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base font-bold text-emerald-100">City Charter & Milestones</h2>
            <div className="text-xs text-slate-300 font-mono tabular-nums">
              Rank: <span className="text-emerald-300 font-semibold">{grandSystems.cityRank}</span> · {doneCount}/{grandSystems.missions.length} complete
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-36">
              <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
                <span>Next Tier</span>
                <span>{grandSystems.cityRankProgress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 rounded-full"
                  style={{ width: `${grandSystems.cityRankProgress}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={closeWithSound}
              aria-label="Close missions charter modal"
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <div className="px-4 py-2 bg-slate-900/60 border-b border-white/10 flex gap-1.5 overflow-x-auto shrink-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setMissionFilter(cat)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                missionFilter === cat ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((m) => {
            const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
            return (
              <div
                key={m.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                  m.claimed
                    ? 'bg-slate-900/50 border-white/10 opacity-70'
                    : m.completed
                    ? 'bg-emerald-950/50 border-emerald-400/50'
                    : 'bg-slate-900/85 border-white/10'
                }`}
              >
                <div>
                  <div className="flex justify-between text-[10.5px] font-mono text-slate-400">
                    <span>{m.category}</span>
                    <span className="tabular-nums text-white">
                      {m.current}/{m.target} {m.unit}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white mt-0.5">{m.title}</h3>
                  <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.completed ? 'bg-emerald-400' : 'bg-sky-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-amber-300">
                      +${m.rewardMoney}{' '}
                      {Object.entries(m.rewardMaterials)
                        .map(([k, q]) => `+${q} ${MATERIAL_META[k as keyof MaterialsInventory]?.label ?? k}`)
                        .join(' · ')}
                    </span>
                    {m.claimed ? (
                      <span className="text-emerald-300 font-semibold">Claimed</span>
                    ) : m.completed ? (
                      <button
                        type="button"
                        data-testid={`claim-mission-${m.id}`}
                        onClick={() => {
                          soundEngine.playBuild();
                          onClaimMission(m);
                        }}
                        className="px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-sans font-bold cursor-pointer"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="text-slate-400">{pct}%</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>,
      'City Charter and Milestones'
    );
  }

  // =========================================================================
  // 7. URGENT INCIDENT DISPATCH BRIEFING MODAL
  // =========================================================================
  if (modalView === 'incident' && activeIncident) {
    return renderBackdrop(
      <div
        className="modal-enter w-full max-w-[460px] rounded-2xl bg-slate-950 border border-rose-400/60 shadow-2xl overflow-hidden text-white"
        data-testid="modal-incident"
      >
        <div className="px-5 py-4 bg-rose-950/70 border-b border-rose-400/30 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono text-rose-300">
              {activeIncident.severity === 'high' ? 'High Priority' : 'Advisory'} · {activeIncident.district}
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">{activeIncident.title}</h2>
          </div>
          <span className="font-mono text-xs text-rose-200 tabular-nums">
            {activeIncident.daysLeft}d left
          </span>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-200 leading-relaxed">{activeIncident.detail}</p>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
            <div className="bg-slate-900 rounded-xl border border-white/10 p-3">
              <div className="text-[10.5px] font-sans text-slate-400">Location</div>
              <div className="text-white font-bold mt-0.5">Tile ({activeIncident.x}, {activeIncident.y})</div>
            </div>
            <div className="bg-slate-900 rounded-xl border border-white/10 p-3">
              <div className="text-[10.5px] font-sans text-slate-400">Dispatch Cost</div>
              <div className="text-amber-300 font-bold mt-0.5">${activeIncident.responseCost}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              data-testid="incident-dispatch-btn"
              disabled={playMode !== 'sandbox' && money < activeIncident.responseCost}
              onClick={() => {
                soundEngine.playBuild();
                onDispatchIncident();
                onClose();
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:bg-white/10 disabled:text-slate-400 text-white text-xs font-bold cursor-pointer"
            >
              Dispatch Crew · ${activeIncident.responseCost}
            </button>
            <button
              type="button"
              onClick={() => {
                onDismissIncident();
                closeWithSound();
              }}
              className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Defer
            </button>
          </div>
        </div>
      </div>,
      'City Emergency Briefing'
    );
  }

  // Fallback if incident modal was open and cleared
  return null;
};

export default CityModals;
