/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Citybound Micro-Simulation & Planning Studio Modal
 * Inspired by github.com/citybound/citybound (`cb_simulation`, `cb_planning`, `kay` actors).
 */
import React, { useMemo, useState } from 'react';
import {
  BlueprintImpact,
  BlueprintItem,
  CityboundReport,
  Grid,
  MaterialsInventory,
  OverlayMode,
} from '../types';
import { BUILDINGS } from '../constants';
import { ARCHITECTURAL_RECIPES } from '../utils/cityboundEngine';
import { MATERIAL_META } from '../utils/simulation';

type CityboundTab = 'actors' | 'lanes' | 'market' | 'planning' | 'recipes';

interface CityboundModalProps {
  onClose: () => void;
  report: CityboundReport;
  grid: Grid;
  blueprints: BlueprintItem[];
  blueprintImpact: BlueprintImpact;
  planMode: boolean;
  onTogglePlanMode: () => void;
  onCommitBlueprints: () => void;
  onUndoBlueprint: () => void;
  onClearBlueprints: () => void;
  overlay: OverlayMode;
  onSetOverlay: (mode: OverlayMode) => void;
  sandbox: boolean;
}

const MSG_BADGE: Record<string, string> = {
  TRADE_ACCEPT: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
  TRADE_OFFER: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
  STOCK_DELIVER: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
  PAY_WAGE: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
  LANE_CONGEST: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
};

const TRIP_COLOR: Record<string, string> = {
  Commute: '#38bdf8',
  Shop: '#34d399',
  Freight: '#f59e0b',
  Leisure: '#c084fc',
};

export const CityboundModal: React.FC<CityboundModalProps> = ({
  onClose,
  report,
  grid,
  blueprints,
  blueprintImpact,
  planMode,
  onTogglePlanMode,
  onCommitBlueprints,
  onUndoBlueprint,
  onClearBlueprints,
  overlay,
  onSetOverlay,
  sandbox,
}) => {
  const [tab, setTab] = useState<CityboundTab>('actors');
  const [actorFilter, setActorFilter] = useState<'all' | 'family' | 'business'>('all');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(ARCHITECTURAL_RECIPES[0].id);

  const selectedRecipe = useMemo(
    () => ARCHITECTURAL_RECIPES.find((r) => r.id === selectedRecipeId) ?? ARCHITECTURAL_RECIPES[0],
    [selectedRecipeId]
  );

  const gridSize = grid.length;
  const svgSize = 420;
  const pad = 24;
  const cellPx = (svgSize - pad * 2) / Math.max(1, gridSize);

  const toSvg = (x: number, y: number) => ({
    sx: pad + (x + 0.5) * cellPx,
    sy: pad + (y + 0.5) * cellPx,
  });

  const canCommit =
    blueprints.length > 0 &&
    (sandbox || (blueprintImpact.affordableMoney && blueprintImpact.affordableMaterials));

  const tabs: { id: CityboundTab; label: string; count?: number }[] = [
    { id: 'actors', label: 'Actors & Inbox', count: report.summary.familyCount + report.summary.businessCount },
    { id: 'lanes', label: 'Lanes & IDM', count: report.summary.laneCount },
    { id: 'market', label: 'Market Match', count: report.summary.contractCount },
    { id: 'planning', label: 'Plan Mode', count: blueprints.length },
    { id: 'recipes', label: 'Recipes DSL', count: ARCHITECTURAL_RECIPES.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 md:p-6 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Citybound Micro-Simulation Studio"
      onClick={onClose}
    >
      <div
        className="modal-enter relative flex h-[min(86vh,760px)] w-[min(1160px,96vw)] flex-col overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-950 shadow-2xl shadow-cyan-950/40"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
              <h2 className="text-lg font-extrabold tracking-tight text-white">
                Citybound Micro-Sim Studio
              </h2>
              <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Actor · IDM · A* · cb_planning
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Bottom-up families, businesses, utility-scored trade contracts, directed lanes with IDM physics & zero-cost blueprint planning.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSetOverlay(overlay === 'trips' ? 'none' : 'trips')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                overlay === 'trips'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-cyan-500/60'
              }`}
            >
              {overlay === 'trips' ? 'Hide 3D Trip Arcs' : 'Show 3D Trip Arcs'}
            </button>
            <button
              onClick={onClose}
              aria-label="Close Micro-Sim Studio"
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              Esc ✕
            </button>
          </div>
        </div>

        {/* KPI Ribbon */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-800 bg-slate-950 px-5 py-2.5 sm:grid-cols-6 font-mono tabular-nums">
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="text-[10px] uppercase text-slate-400">Total Actors</div>
            <div className="text-sm font-bold text-white">{report.summary.actorCount}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="text-[10px] uppercase text-slate-400">Avg IDM Speed</div>
            <div className="text-sm font-bold text-cyan-300">{report.summary.avgSpeedKph} km/h</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="text-[10px] uppercase text-slate-400">Mean Gap</div>
            <div className="text-sm font-bold text-emerald-300">{report.summary.avgGapMeters} m</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="text-[10px] uppercase text-slate-400">Avg Route</div>
            <div className="text-sm font-bold text-amber-300">{report.summary.avgRouteMin} min</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="text-[10px] uppercase text-slate-400">Contracts</div>
            <div className="text-sm font-bold text-violet-300">{report.summary.contractCount}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="text-[10px] uppercase text-slate-400">Household Cash</div>
            <div className="text-sm font-bold text-emerald-300">${report.summary.totalHouseholdCash.toLocaleString()}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800 bg-slate-900/60 px-5 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                tab === t.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <span>{t.label}</span>
              {typeof t.count === 'number' && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: ACTORS & MESSAGE PASSING INBOX */}
          {tab === 'actors' && (
            <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Micro-Household & Business Actors
                  </h3>
                  <div className="flex gap-1">
                    {(['all', 'family', 'business'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setActorFilter(f)}
                        className={`rounded border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          actorFilter === f
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(actorFilter === 'all' || actorFilter === 'family') &&
                    report.families.map((fam) => (
                      <div key={fam.id} className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-white">{fam.label}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              ({fam.homeX},{fam.homeY}) · {fam.members} ppl · {fam.wealthTier}
                            </div>
                          </div>
                          <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                            {fam.activity}
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                          <div className="rounded bg-slate-950 px-1.5 py-1 text-emerald-300">${fam.inventory.money}</div>
                          <div className="rounded bg-slate-950 px-1.5 py-1 text-amber-300">Food {fam.inventory.groceries}</div>
                          <div className="rounded bg-slate-950 px-1.5 py-1 text-cyan-300">Goods {fam.inventory.goods}</div>
                        </div>
                        <div className="mt-2 space-y-1 text-[10px]">
                          {[
                            ['Sleep', fam.inventory.sleep, 'bg-indigo-400'],
                            ['Health', fam.inventory.health, 'bg-emerald-400'],
                            ['Leisure', fam.inventory.recreation, 'bg-fuchsia-400'],
                          ].map(([lbl, val, cls]) => (
                            <div key={String(lbl)} className="flex items-center gap-2">
                              <span className="w-11 text-slate-400">{lbl}</span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                                <div className={`h-full ${cls}`} style={{ width: `${val}%` }} />
                              </div>
                              <span className="w-7 text-right font-mono text-slate-300">{val}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                  {(actorFilter === 'all' || actorFilter === 'business') &&
                    report.businesses.map((biz) => (
                      <div key={biz.id} className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-white">{biz.label}</div>
                            <div className="font-mono text-[10px] text-slate-400">
                              Out: {biz.outputResource}{biz.inputResource ? ` · In: ${biz.inputResource}` : ''}
                            </div>
                          </div>
                          <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                            ×{biz.priceMult}
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                          <div className="rounded bg-slate-950 px-1.5 py-1 text-emerald-300">${biz.cash}</div>
                          <div className="rounded bg-slate-950 px-1.5 py-1 text-cyan-300">
                            Stk {biz.stock}/{biz.maxStock}
                          </div>
                          <div className="rounded bg-slate-950 px-1.5 py-1 text-violet-300">
                            Staff {biz.staff}/{biz.maxStaff}
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
                          <span>Wage ${biz.wageRate}/shift</span>
                          <span className={biz.profitMargin >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                            Margin {Math.round(biz.profitMargin * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Kay-style Actor Message-Passing Log */}
              <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Actor Message Trace (kay-style)
                  </h3>
                  <span className="font-mono text-[10px] text-slate-400">{report.messages.length} msgs</span>
                </div>
                <div className="max-h-[470px] space-y-2 overflow-y-auto pr-1">
                  {report.messages.map((m) => (
                    <div key={m.id} className="rounded-lg border border-slate-800 bg-slate-950 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${MSG_BADGE[m.type] ?? 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                          {m.type}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          D{m.day} {String(Math.floor(m.hour)).padStart(2, '0')}:00
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-slate-200">
                        {m.fromLabel} <span className="text-slate-500">→</span> {m.toLabel}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-400">{m.summary}</div>
                    </div>
                  ))}
                  {report.messages.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Place houses, farms, shops, and factories connected by roads to see actor messages.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DIRECTED LANE GRAPH & IDM */}
          {tab === 'lanes' && (
            <div className="grid gap-4 lg:grid-cols-[440px_1fr]">
              <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="mb-2 flex w-full items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">Directed Lane & A* Trip Map</span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {report.summary.intersectionCount} signals · {report.summary.activeTrips} trips
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${svgSize} ${svgSize}`}
                  className="w-full max-w-[420px] rounded-lg border border-slate-800 bg-slate-900"
                >
                  {/* Grid dots */}
                  {Array.from({ length: gridSize }).map((_, y) =>
                    Array.from({ length: gridSize }).map((__, x) => {
                      const { sx, sy } = toSvg(x, y);
                      return <circle key={`${x}-${y}`} cx={sx} cy={sy} r={1.2} fill="#334155" />;
                    })
                  )}
                  {/* Directed road lanes colored by congestion */}
                  {report.lanes.map((lane) => {
                    const a = toSvg(lane.x, lane.y);
                    const b = toSvg(lane.toX, lane.toY);
                    const color =
                      lane.congestion > 0.7 ? '#f43f5e' : lane.congestion > 0.4 ? '#f59e0b' : '#38bdf8';
                    return (
                      <line
                        key={lane.id}
                        x1={a.sx}
                        y1={a.sy}
                        x2={b.sx}
                        y2={b.sy}
                        stroke={color}
                        strokeWidth={Math.max(2, lane.congestion * 5 + 1.5)}
                        strokeOpacity={0.75}
                      />
                    );
                  })}
                  {/* Intersection signal markers */}
                  {report.lanes
                    .filter((l, idx, arr) => l.isIntersection && arr.findIndex((o) => o.x === l.x && o.y === l.y) === idx)
                    .map((l) => {
                      const p = toSvg(l.x, l.y);
                      return (
                        <circle
                          key={`sig-${l.x}-${l.y}`}
                          cx={p.sx}
                          cy={p.sy}
                          r={4.2}
                          fill={l.signalState === 'NS_GREEN' ? '#34d399' : '#fbbf24'}
                          stroke="#0f172a"
                          strokeWidth={1.5}
                        />
                      );
                    })}
                  {/* Active A* Trip paths */}
                  {report.trips.slice(0, 10).map((tr) => {
                    const pts = tr.path.map((pt) => {
                      const { sx, sy } = toSvg(pt.x, pt.y);
                      return `${sx},${sy}`;
                    });
                    return (
                      <polyline
                        key={tr.id}
                        points={pts.join(' ')}
                        fill="none"
                        stroke={TRIP_COLOR[tr.kind] ?? '#38bdf8'}
                        strokeWidth={1.8}
                        strokeDasharray="4 3"
                        strokeOpacity={0.9}
                      />
                    );
                  })}
                </svg>
                <div className="mt-2 flex flex-wrap justify-center gap-3 font-mono text-[10px] text-slate-400">
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-sky-400" />Commute</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-400" />Shop / N-S Green</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" />Freight / E-W Green</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rose-400" />Jam</span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    Active A* Routed Trips ({report.trips.length})
                  </h3>
                  <div className="max-h-[210px] overflow-y-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-900 text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="px-3 py-2">Type</th>
                          <th className="px-3 py-2">Actor</th>
                          <th className="px-3 py-2 text-right">Hops</th>
                          <th className="px-3 py-2 text-right">Time</th>
                          <th className="px-3 py-2 text-right">Avg Speed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 bg-slate-950 font-mono text-[11px] tabular-nums">
                        {report.trips.map((tr) => (
                          <tr key={tr.id}>
                            <td className="px-3 py-1.5 font-sans font-semibold" style={{ color: TRIP_COLOR[tr.kind] }}>
                              {tr.kind}
                            </td>
                            <td className="px-3 py-1.5 font-sans text-slate-200">{tr.actorLabel}</td>
                            <td className="px-3 py-1.5 text-right text-slate-400">{tr.path.length}</td>
                            <td className="px-3 py-1.5 text-right text-amber-300">{tr.travelTimeMin}m</td>
                            <td className="px-3 py-1.5 text-right text-cyan-300">{tr.avgSpeedKph} km/h</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    IDM Car-Following Lane Telemetry (Top Congested)
                  </h3>
                  <div className="max-h-[210px] overflow-y-auto rounded-xl border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-900 text-[10px] uppercase text-slate-400">
                        <tr>
                          <th className="px-3 py-2">Lane</th>
                          <th className="px-3 py-2">Signal</th>
                          <th className="px-3 py-2 text-right">Speed</th>
                          <th className="px-3 py-2 text-right">Gap</th>
                          <th className="px-3 py-2 text-right">IDM a</th>
                          <th className="px-3 py-2 text-right">Load</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 bg-slate-950 font-mono text-[11px] tabular-nums">
                        {[...report.lanes]
                          .sort((a, b) => b.congestion - a.congestion)
                          .slice(0, 14)
                          .map((l) => (
                            <tr key={l.id}>
                              <td className="px-3 py-1.5 text-slate-200">
                                ({l.x},{l.y}) → {l.dir}
                              </td>
                              <td className="px-3 py-1.5 text-[10px] text-slate-400">{l.signalState}</td>
                              <td className="px-3 py-1.5 text-right text-cyan-300">
                                {l.currentSpeedKph}/{l.speedLimitKph}
                              </td>
                              <td className="px-3 py-1.5 text-right text-emerald-300">{l.gapMeters}m</td>
                              <td className={`px-3 py-1.5 text-right ${l.idmAccel < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
                                {l.idmAccel > 0 ? `+${l.idmAccel}` : l.idmAccel}
                              </td>
                              <td className="px-3 py-1.5 text-right text-amber-300">
                                {Math.round(l.congestion * 100)}%
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MARKET CLEARING & TRADE PARTNERS */}
          {tab === 'market' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  Live Market Clearing Prices
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {report.markets.map((m) => (
                    <div key={m.resource} className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{m.label}</span>
                        <span className={`font-mono text-[10px] font-bold ${m.balancePct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {m.balancePct >= 0 ? `+${m.balancePct}%` : `${m.balancePct}%`}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                        <span className="text-lg font-bold text-cyan-300">${m.clearingPrice}</span>
                        <span className="text-[10px] text-slate-400">base ${m.basePrice}</span>
                      </div>
                      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                        <span>Sup {m.supply}</span>
                        <span>Dem {m.demand}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  Active Utility-Scored Trade Contracts (Quality × Stock ÷ Price × Travel Time)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Resource</th>
                        <th className="px-3 py-2">Supplier</th>
                        <th className="px-3 py-2">Buyer</th>
                        <th className="px-3 py-2 text-right">Qty</th>
                        <th className="px-3 py-2 text-right">Price</th>
                        <th className="px-3 py-2 text-right">A* Time</th>
                        <th className="px-3 py-2 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 bg-slate-950 font-mono text-[11px] tabular-nums">
                      {report.contracts.map((c) => (
                        <tr key={c.id}>
                          <td className="px-3 py-2 font-sans font-semibold capitalize text-cyan-300">{c.resource}</td>
                          <td className="px-3 py-2 font-sans text-slate-200">{c.supplierLabel}</td>
                          <td className="px-3 py-2 font-sans text-slate-300">{c.buyerLabel}</td>
                          <td className="px-3 py-2 text-right text-slate-200">{c.qty}</td>
                          <td className="px-3 py-2 text-right text-emerald-300">${c.unitPrice}</td>
                          <td className="px-3 py-2 text-right text-amber-300">{c.routeTimeMin}m</td>
                          <td className="px-3 py-2 text-right font-bold text-white">{c.utilityScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BLUEPRINT PROJECT PLANNING (cb_planning) */}
          {tab === 'planning' && (
            <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4">
                  <div>
                    <h3 className="text-sm font-bold text-white">Blueprint Planning Mode (cb_planning)</h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Sketch roads and buildings on the 3D island at $0 upfront cost, inspect total impact, then commit the entire neighborhood in one click.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      onTogglePlanMode();
                      if (!planMode) onClose();
                    }}
                    className={`rounded-lg border px-4 py-2 text-xs font-bold transition-colors ${
                      planMode
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                        : 'border-cyan-400 bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    }`}
                  >
                    {planMode ? 'Exit Plan Mode' : 'Enter Plan Mode & Sketch'}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Staged Blueprints ({blueprints.length})
                    </h4>
                    <div className="flex gap-2">
                      <button
                        disabled={blueprints.length === 0}
                        onClick={onUndoBlueprint}
                        className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 disabled:opacity-40"
                      >
                        Undo Last
                      </button>
                      <button
                        disabled={blueprints.length === 0}
                        onClick={onClearBlueprints}
                        className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 disabled:opacity-40"
                      >
                        Discard All
                      </button>
                    </div>
                  </div>
                  {blueprints.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No blueprints staged yet. Toggle <strong>Plan Mode</strong> above (or from the Build Dock) and click tiles on the floating island to sketch.
                    </div>
                  ) : (
                    <div className="grid max-h-[320px] gap-2 overflow-y-auto sm:grid-cols-2">
                      {blueprints.map((bp) => {
                        const cfg = BUILDINGS[bp.buildingType];
                        return (
                          <div
                            key={bp.id}
                            className="flex items-center justify-between rounded-lg border border-cyan-500/25 bg-slate-950 px-3 py-2"
                          >
                            <div>
                              <div className="text-xs font-bold text-cyan-200">{cfg?.name ?? bp.buildingType}</div>
                              <div className="font-mono text-[10px] text-slate-400">Tile ({bp.x}, {bp.y})</div>
                            </div>
                            <span className="font-mono text-xs font-bold text-amber-300">${bp.costMoney}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Project Impact Summary */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/90 p-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Projected Plan Impact
                  </h4>
                  <div className="mt-3 space-y-2 font-mono text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Cash Cost</span>
                      <span className={blueprintImpact.affordableMoney || sandbox ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                        ${blueprintImpact.totalMoney.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Population Delta</span>
                      <span className="text-sky-300">+{blueprintImpact.populationDelta}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Jobs Delta</span>
                      <span className="text-amber-300">+{blueprintImpact.jobsDelta}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Power Net Delta</span>
                      <span className={blueprintImpact.powerDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        {blueprintImpact.powerDelta >= 0 ? `+${blueprintImpact.powerDelta}` : blueprintImpact.powerDelta}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Water Net Delta</span>
                      <span className={blueprintImpact.waterDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        {blueprintImpact.waterDelta >= 0 ? `+${blueprintImpact.waterDelta}` : blueprintImpact.waterDelta}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Road Connected</span>
                      <span className="text-cyan-300">
                        {blueprintImpact.roadConnectedCount}/{blueprintImpact.count}
                      </span>
                    </div>
                  </div>

                  {/* Material Breakdown */}
                  <div className="mt-4 border-t border-slate-800 pt-3">
                    <div className="mb-1.5 text-[10px] font-bold uppercase text-slate-400">
                      Materials Required
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                      {(Object.entries(blueprintImpact.totalMaterials) as [keyof MaterialsInventory, number][])
                        .filter(([, v]) => v > 0)
                        .map(([k, v]) => (
                          <span key={k} className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-200">
                            {MATERIAL_META[k].label}: {v}
                          </span>
                        ))}
                      {Object.values(blueprintImpact.totalMaterials).every((v) => v === 0) && (
                        <span className="text-slate-500">None</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  disabled={!canCommit}
                  onClick={onCommitBlueprints}
                  className={`mt-5 w-full rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider transition-colors ${
                    canCommit
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'cursor-not-allowed bg-slate-800 text-slate-500'
                  }`}
                >
                  {blueprints.length === 0
                    ? 'Stage Blueprints First'
                    : canCommit
                    ? `Commit ${blueprints.length} Blueprints ($${blueprintImpact.totalMoney})`
                    : 'Insufficient Funds / Materials'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: PROCEDURAL ARCHITECTURAL RECIPES DSL */}
          {tab === 'recipes' && (
            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="grid gap-3 sm:grid-cols-2">
                {ARCHITECTURAL_RECIPES.map((r) => {
                  const count = report.recipeCounts[r.id] ?? 0;
                  const active = r.id === selectedRecipe.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedRecipeId(r.id)}
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-cyan-400 bg-slate-900'
                          : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{r.name}</span>
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950"
                          style={{ backgroundColor: r.accent }}
                        >
                          {count} built
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        {r.styleTag} · {r.roofType} roof
                      </div>
                      <p className="mt-2 text-xs text-slate-300">{r.summary}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{selectedRecipe.name} Grammar</h3>
                  <span className="font-mono text-[10px] text-cyan-300">
                    setback {selectedRecipe.setbackPct}% · podium {selectedRecipe.podiumStories}F
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{selectedRecipe.summary}</p>
                <div className="mt-4 space-y-2 rounded-lg border border-slate-800 bg-slate-900 p-3 font-mono text-xs text-emerald-300">
                  {selectedRecipe.rules.map((rule, i) => (
                    <div key={i}>
                      <span className="mr-2 text-slate-500">{String(i + 1).padStart(2, '0')}</span>
                      {rule}
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 text-[10px] font-bold uppercase text-slate-400">
                    Preferred Building Archetypes
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRecipe.preferredTypes.map((bt) => (
                      <span
                        key={bt}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-200"
                      >
                        {BUILDINGS[bt]?.name ?? bt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
