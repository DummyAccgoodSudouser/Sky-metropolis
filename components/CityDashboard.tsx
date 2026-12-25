/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useMemo, useState } from 'react';
import {
  CityIncident,
  CityIntelligenceReport,
  DistrictOrdinanceId,
  HistoryPoint,
  MaterialType,
  MaterialsInventory,
  ModalView,
  OverlayMode,
  PolicyId,
  SaveSlotMeta,
  TaxRates,
  TechId,
  WorldEventState,
  WorldSystemsReport,
} from '../types';
import {
  BOND_CHUNK,
  MAX_DEBT,
  OVERLAY_OPTIONS,
  POLICIES,
  SYSTEM_DEPENDENCIES,
  TECH_TREE,
  canUnlockTech,
} from '../utils/cityCore';
import { DISTRICT_ORDINANCES } from '../utils/grandSystems';
import { MATERIAL_META } from '../utils/simulation';
import { soundEngine } from '../utils/proceduralAssets';

type DashboardTab =
  | 'overview'
  | 'services'
  | 'citizens'
  | 'market'
  | 'overlays'
  | 'budget'
  | 'policies'
  | 'tech'
  | 'society'
  | 'save';

interface CityDashboardProps {
  intelligence: CityIntelligenceReport;
  worldSystems?: WorldSystemsReport;
  activeIncident?: CityIncident | null;
  history: HistoryPoint[];
  money: number;
  materials: MaterialsInventory;
  taxRates: TaxRates;
  policies: PolicyId[];
  unlockedTechs: TechId[];
  overlayMode: OverlayMode;
  worldEvent: WorldEventState | null;
  saveSlots: SaveSlotMeta[];
  onClose: () => void;
  onSelectOverlay: (mode: OverlayMode) => void;
  onTaxRatesChange: (next: TaxRates) => void;
  onTogglePolicy: (id: PolicyId) => void;
  onUnlockTech: (id: TechId) => void;
  onBorrowBond: () => void;
  onRepayBond: () => void;
  onRepairAll: () => void;
  onTrade?: (material: MaterialType, side: 'buy' | 'sell', qty: number, unitPrice: number) => void;
  onDispatchIncident?: () => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onDeleteSlot: (slot: number) => void;
  onClearIsland?: () => void;
  onRestoreStarter?: () => void;
  onOpenModal?: (modal: ModalView) => void;
  districtOrdinances?: Record<string, DistrictOrdinanceId[]>;
  onToggleDistrictOrdinance?: (districtId: string, ordId: DistrictOrdinanceId) => void;
  cityRank?: string;
}

const Sparkline: React.FC<{
  label: string;
  values: number[];
  color: string;
  format?: (v: number) => string;
}> = ({ label, values, color, format = (v) => String(Math.round(v)) }) => {
  const safe = values.length >= 2 ? values : [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = Math.max(1, max - min);
  const pts = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * 100;
      const y = 26 - ((v - min) / span) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const latest = safe[safe.length - 1];

  return (
    <div className="bg-slate-900/90 rounded-xl border border-white/10 p-2.5">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] text-slate-400 font-medium">{label}</span>
        <span className="text-xs font-mono font-bold text-white tabular-nums">{format(latest)}</span>
      </div>
      <svg viewBox="0 0 100 30" className="w-full h-8 overflow-visible" preserveAspectRatio="none" aria-hidden="true">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={pts}
        />
      </svg>
    </div>
  );
};

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'services', label: 'Services' },
  { id: 'citizens', label: 'Citizens' },
  { id: 'market', label: 'Market' },
  { id: 'overlays', label: 'Overlays' },
  { id: 'budget', label: 'Budget' },
  { id: 'policies', label: 'Policies' },
  { id: 'tech', label: 'Tech' },
  { id: 'society', label: 'Districts' },
  { id: 'save', label: 'Save' },
];

const CityDashboard: React.FC<CityDashboardProps> = ({
  intelligence,
  worldSystems,
  activeIncident,
  history,
  money,
  materials,
  taxRates,
  policies,
  unlockedTechs,
  overlayMode,
  worldEvent,
  saveSlots,
  onClose,
  onSelectOverlay,
  onTaxRatesChange,
  onTogglePolicy,
  onUnlockTech,
  onBorrowBond,
  onRepayBond,
  onRepairAll,
  onTrade,
  onDispatchIncident,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onClearIsland,
  onRestoreStarter,
  onOpenModal,
  districtOrdinances = {},
  onToggleDistrictOrdinance,
  cityRank,
}) => {
  const [tab, setTab] = useState<DashboardTab>('overview');
  const [selectedOrdDistrict, setSelectedOrdDistrict] = useState<string>('northgate');
  const [confirmClear, setConfirmClear] = useState(false);

  const repairAllCost = useMemo(() => {
    let totalMoney = 0;
    let totalStone = 0;
    let count = 0;
    for (const b of intelligence.buildings) {
      if (b.condition < 99 && b.repairCostMoney > 0) {
        totalMoney += b.repairCostMoney;
        totalStone += b.repairCostStone;
        count++;
      }
    }
    return { totalMoney, totalStone, count };
  }, [intelligence.buildings]);

  const { budget, households, alerts, happinessFactors, districts } = intelligence;

  return (
    <div
      className="pointer-events-auto fixed inset-x-3 bottom-16 top-20 md:inset-x-auto md:right-4 md:top-20 md:bottom-16 md:w-[460px] z-30 bg-slate-950/95 border border-sky-400/35 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white font-sans"
      data-testid="city-dashboard"
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-label="City Intelligence Command Center"
    >
      {/* Header */}
      <div className="bg-slate-900 px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold text-sky-200 leading-none truncate">City Intelligence</h2>
          <span
            className={`text-[9.5px] font-mono font-semibold px-2 py-0.5 rounded-md border shrink-0 ${
              intelligence.cycle === 'boom'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                : intelligence.cycle === 'recession'
                ? 'bg-rose-500/20 text-rose-300 border-rose-400/30'
                : 'bg-sky-500/15 text-sky-200 border-sky-400/25'
            }`}
          >
            {intelligence.cycleLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onClose();
          }}
          aria-label="Close city intelligence dashboard"
          className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          Close
        </button>
      </div>

      {/* Tab Bar */}
      <div className="bg-slate-900/80 px-2 py-1.5 border-b border-white/10 flex gap-1 overflow-x-auto shrink-0" role="tablist">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`dash-tab-${t.id}`}
              onClick={() => {
                soundEngine.playClick();
                setTab(t.id);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {t.label}
              {t.id === 'overview' && alerts.length > 0 && (
                <span className="ml-1 text-[9px] font-mono bg-amber-400/25 text-amber-200 px-1 rounded">
                  {alerts.length}
                </span>
              )}
              {t.id === 'services' && activeIncident && (
                <span className="ml-1 text-[9px] font-mono bg-rose-400/30 text-rose-200 px-1 rounded">!</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {tab === 'overview' && (
          <>
            {worldEvent && (
              <div className="bg-amber-500/15 border border-amber-400/35 rounded-xl px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-200">{worldEvent.title}</span>
                  <span className="text-[10px] font-mono text-amber-300">{worldEvent.daysRemaining}d left</span>
                </div>
                <div className="text-[11px] text-amber-100/90 mt-0.5">{worldEvent.effectLabel}</div>
              </div>
            )}

            {/* Core Spatial KPIs */}
            <div className="grid grid-cols-4 gap-1.5">
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9.5px] text-slate-400">Land Val</div>
                <div className="text-sm font-mono font-bold text-amber-300 tabular-nums">{intelligence.avgLandValue}</div>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9.5px] text-slate-400">Emissions</div>
                <div className={`text-sm font-mono font-bold tabular-nums ${intelligence.avgPollution > 30 ? 'text-rose-400' : 'text-emerald-300'}`}>
                  {intelligence.avgPollution}
                </div>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9.5px] text-slate-400">Condition</div>
                <div className={`text-sm font-mono font-bold tabular-nums ${intelligence.avgCondition < 60 ? 'text-amber-300' : 'text-emerald-300'}`}>
                  {intelligence.avgCondition}%
                </div>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9.5px] text-slate-400">Road Link</div>
                <div className={`text-sm font-mono font-bold tabular-nums ${intelligence.disconnectedCount > 0 ? 'text-amber-300' : 'text-sky-300'}`}>
                  {Math.round(intelligence.connectedRatio * 100)}%
                </div>
              </div>
            </div>

            {/* Historical Sparklines */}
            <div className="grid grid-cols-2 gap-1.5">
              <Sparkline
                label="Population Trend"
                values={history.map((h) => h.population)}
                color="#38bdf8"
              />
              <Sparkline
                label="Treasury Trend"
                values={history.map((h) => h.money)}
                color="#34d399"
                format={(v) => `$${Math.round(v).toLocaleString()}`}
              />
              <Sparkline
                label="Happiness %"
                values={history.map((h) => h.happiness)}
                color="#fbbf24"
                format={(v) => `${Math.round(v)}%`}
              />
              <Sparkline
                label="Net Land Value"
                values={history.map((h) => h.landValue)}
                color="#c084fc"
              />
            </div>

            {/* Causal Happiness Breakdown */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-sky-200">Happiness Causal Breakdown</div>
              {happinessFactors.map((f) => (
                <div key={f.label} className="flex items-start justify-between gap-2 text-[10.5px] border-t border-white/10 pt-1.5 first:border-t-0 first:pt-0">
                  <div className="min-w-0">
                    <span className="font-medium text-white">{f.label}</span>
                    <span className="text-slate-400 ml-1.5">{f.reason}</span>
                  </div>
                  <span
                    className={`font-mono font-bold shrink-0 tabular-nums ${
                      f.delta > 0 ? 'text-emerald-300' : f.delta < 0 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    {f.delta > 0 ? `+${f.delta}` : f.delta}
                  </span>
                </div>
              ))}
            </div>

            {/* Active Alerts */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-2">
              <div className="text-[11px] font-semibold text-amber-200">
                Active System Alerts ({alerts.length})
              </div>
              {alerts.length === 0 ? (
                <p className="text-[11px] text-emerald-300">All infrastructure, roads, and budgets are running smoothly.</p>
              ) : (
                alerts.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-lg border px-2.5 py-1.5 text-[10.5px] ${
                      a.severity === 'critical'
                        ? 'bg-rose-500/15 border-rose-400/35 text-rose-100'
                        : 'bg-amber-500/15 border-amber-400/30 text-amber-100'
                    }`}
                  >
                    <div className="flex justify-between items-center font-semibold">
                      <span>{a.title}</span>
                      <span className="text-[9.5px] font-mono opacity-80">{a.system}</span>
                    </div>
                    <p className="opacity-90 mt-0.5">{a.detail}</p>
                    <p className="text-[10px] text-slate-300 mt-0.5">Fix: {a.fixHint}</p>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {tab === 'overlays' && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-300">
              Select a live data overlay to visualize spatial metrics directly on the 3D floating island tiles.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {OVERLAY_OPTIONS.map((opt) => {
                const active = overlayMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`overlay-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectOverlay(opt.id);
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-900/90 border-white/10 hover:bg-slate-800/95 text-slate-200'
                    }`}
                  >
                    <div className="font-semibold text-xs mb-0.5">{opt.label}</div>
                    <p className="text-[10px] text-slate-400 leading-snug mb-1.5">{opt.description}</p>
                    {opt.id !== 'none' && (
                      <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-400">
                        <span>{opt.lowLabel}</span>
                        <span
                          className="flex-1 h-1.5 rounded-full"
                          style={{
                            background: `linear-gradient(90deg, ${opt.lowColor}, ${opt.highColor})`,
                          }}
                        />
                        <span>{opt.highLabel}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'budget' && (
          <div className="space-y-3">
            {/* Separate R/C/I Tax Sliders */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-3 space-y-2.5">
              <div className="text-[11px] font-semibold text-sky-200">Sector Tax Rates (3% – 18%)</div>
              {(
                [
                  { key: 'residential', label: 'Residential Tax', val: budget.residentialTax, accent: 'accent-emerald-400' },
                  { key: 'commercial', label: 'Commercial Tax', val: budget.commercialTax, accent: 'accent-sky-400' },
                  { key: 'industrial', label: 'Industrial Tax', val: budget.industrialTax, accent: 'accent-amber-400' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-200 font-medium">
                      {item.label}: <span className="font-mono text-amber-300">{taxRates[item.key]}%</span>
                    </span>
                    <span className="font-mono text-emerald-300 tabular-nums">+${item.val}/d</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={18}
                    step={1}
                    value={taxRates[item.key]}
                    data-testid={`tax-slider-${item.key}`}
                    onChange={(e) =>
                      onTaxRatesChange({
                        ...taxRates,
                        [item.key]: parseInt(e.target.value, 10),
                      })
                    }
                    className={`w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer ${item.accent}`}
                  />
                </div>
              ))}
            </div>

            {/* Income vs Expenses Breakdown */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="font-sans text-[11px] font-semibold text-emerald-300 mb-1">Revenue / Day</div>
                <div className="flex justify-between"><span className="text-slate-400">Res Tax</span><span>+${budget.residentialTax}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Comm Tax</span><span>+${budget.commercialTax}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Ind Tax</span><span>+${budget.industrialTax}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Goods</span><span>+${budget.goodsRevenue}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Tourism</span><span>+${budget.tourismRevenue}</span></div>
                <div className="flex justify-between border-t border-white/10 pt-1 font-bold text-emerald-300">
                  <span>Total</span><span>+${budget.totalIncome}</span>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="font-sans text-[11px] font-semibold text-rose-300 mb-1">Expenses / Day</div>
                <div className="flex justify-between"><span className="text-slate-400">Roads</span><span>-${budget.roadMaintenance}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Buildings</span><span>-${budget.buildingMaintenance}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Policies</span><span>-${budget.policyUpkeep}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Bond Int.</span><span>-${budget.debtInterest}</span></div>
                <div className="flex justify-between border-t border-white/10 pt-1 font-bold text-rose-300">
                  <span>Total</span><span>-${budget.totalExpenses}</span>
                </div>
                <div className={`flex justify-between font-bold pt-0.5 ${budget.netBalance >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  <span>Net</span><span>{budget.netBalance >= 0 ? `+$${budget.netBalance}` : `-$${Math.abs(budget.netBalance)}`}</span>
                </div>
              </div>
            </div>

            {/* Municipal Bond Desk */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-200">Municipal Bonds</span>
                <span className="font-mono text-xs text-slate-300 tabular-nums">
                  Debt: <strong className={budget.debt > 0 ? 'text-amber-300' : 'text-emerald-300'}>${budget.debt.toLocaleString()}</strong> / ${MAX_DEBT.toLocaleString()}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={budget.debt >= MAX_DEBT}
                  onClick={() => {
                    soundEngine.playBuild();
                    onBorrowBond();
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                    budget.debt < MAX_DEBT
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Borrow +${BOND_CHUNK}
                </button>
                <button
                  type="button"
                  disabled={budget.debt < BOND_CHUNK || money < BOND_CHUNK}
                  onClick={() => {
                    soundEngine.playClick();
                    onRepayBond();
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                    budget.debt >= BOND_CHUNK && money >= BOND_CHUNK
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Repay ${BOND_CHUNK}
                </button>
              </div>
              <p className="text-[10px] text-slate-400">Interest is 1.5% per day (${budget.debtInterest}/d currently).</p>
            </div>
          </div>
        )}

        {tab === 'policies' && (
          <div className="space-y-2">
            {POLICIES.map((p) => {
              const active = policies.includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-400/40'
                      : 'bg-slate-900/90 border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{p.name}</div>
                      <p className="text-[10.5px] text-slate-300 mt-0.5">{p.description}</p>
                      <div className="flex flex-wrap gap-2 mt-1.5 text-[10px]">
                        <span className="text-emerald-300 font-medium">{p.benefit}</span>
                        <span className="text-amber-300/90">{p.tradeoff}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`policy-${p.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        soundEngine.playClick();
                        onTogglePolicy(p.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold shrink-0 cursor-pointer ${
                        active
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/10 hover:bg-white/20 text-slate-200'
                      }`}
                    >
                      {active ? 'Active' : 'Enable'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'tech' && (
          <div className="space-y-2">
            {TECH_TREE.map((tech) => {
              const unlocked = unlockedTechs.includes(tech.id);
              const affordable = canUnlockTech(tech, unlockedTechs, money, materials);
              const reqNames = tech.requires?.map((rid) => TECH_TREE.find((t) => t.id === rid)?.name ?? rid) ?? [];

              return (
                <div
                  key={tech.id}
                  className={`rounded-xl border p-2.5 ${
                    unlocked
                      ? 'bg-sky-500/15 border-sky-400/40'
                      : 'bg-slate-900/90 border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9.5px] font-mono text-sky-300 bg-sky-500/15 px-1.5 py-0.5 rounded">
                          {tech.branch}
                        </span>
                        <span className="text-xs font-bold text-white">{tech.name}</span>
                      </div>
                      <p className="text-[10.5px] text-slate-300 mt-1">{tech.description}</p>
                      <div className="text-[10px] text-emerald-300 font-medium mt-1">{tech.effectSummary}</div>
                      {!unlocked && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5 text-[9.5px] font-mono text-slate-300">
                          <span className={money >= tech.moneyCost ? 'text-emerald-300' : 'text-rose-400'}>
                            ${tech.moneyCost}
                          </span>
                          {(Object.entries(tech.materials) as [MaterialType, number][]).map(([m, q]) => (
                            <span key={m} className={(materials[m] || 0) >= q ? 'text-slate-200' : 'text-rose-400'}>
                              {MATERIAL_META[m].short} {materials[m] || 0}/{q}
                            </span>
                          ))}
                          {reqNames.length > 0 && (
                            <span className="text-amber-300">Req: {reqNames.join(', ')}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={unlocked || !affordable}
                      data-testid={`tech-${tech.id}`}
                      onClick={() => {
                        soundEngine.playBuild();
                        onUnlockTech(tech.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold shrink-0 ${
                        unlocked
                          ? 'bg-sky-400/25 text-sky-200 cursor-default'
                          : affordable
                          ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {unlocked ? 'Researched' : 'Research'}
                    </button>
                  </div>
                </div>
              );
            })}
            {onOpenModal && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenModal('techTree');
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 text-xs font-bold cursor-pointer"
              >
                Open Full 12-Branch Blueprint Tech Graph →
              </button>
            )}
          </div>
        )}

        {tab === 'society' && (
          <div className="space-y-3">
            {/* 4 Named Districts */}
            <div className="grid grid-cols-2 gap-1.5">
              {districts.map((d) => (
                <div key={d.id} className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-white text-[11px] truncate">{d.name}</span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded capitalize ${
                        d.status === 'thriving'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : d.status === 'stressed'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-sky-500/15 text-sky-200'
                      }`}
                    >
                      {d.status}
                    </span>
                  </div>
                  <div className="text-[9.5px] text-slate-400 mb-1.5">{d.specialty}</div>
                  <div className="grid grid-cols-2 gap-y-0.5 text-[10px] font-mono text-slate-200">
                    <span className="text-slate-400">Pop {d.population}</span>
                    <span className="text-slate-400">Jobs {d.jobs}</span>
                    <span>LV {d.avgLandValue}</span>
                    <span>Happy {d.happiness}%</span>
                    <span>Pol {d.avgPollution}</span>
                    <span>Cond {d.avgCondition}%</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Real Estate & Household Cohorts */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-sky-200">Households & Real Estate</span>
                <span className="text-[10px] font-mono capitalize text-amber-300">{households.housingStatus}</span>
              </div>
              {/* Wealth Bar */}
              <div className="h-2.5 rounded-full overflow-hidden flex border border-white/10">
                <div style={{ width: `${households.lowIncomeShare}%` }} className="bg-amber-400" title="Low income" />
                <div style={{ width: `${households.middleIncomeShare}%` }} className="bg-sky-400" title="Middle income" />
                <div style={{ width: `${households.highIncomeShare}%` }} className="bg-emerald-400" title="High income" />
              </div>
              <div className="flex justify-between text-[9.5px] font-mono text-slate-300">
                <span className="text-amber-300">Low {households.lowIncomeShare}%</span>
                <span className="text-sky-300">Mid {households.middleIncomeShare}%</span>
                <span className="text-emerald-300">High {households.highIncomeShare}%</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono pt-1 border-t border-white/10">
                <div><span className="text-slate-400 block">Avg Rent</span>${households.avgRent}</div>
                <div><span className="text-slate-400 block">Home Price</span>${Math.round(households.avgHomePrice / 1000)}k</div>
                <div><span className="text-slate-400 block">Affordability</span>{households.affordabilityIndex}/100</div>
                <div><span className="text-slate-400 block">Education</span>{households.educationScore}%</div>
                <div><span className="text-slate-400 block">Health</span>{households.healthScore}%</div>
                <div><span className="text-slate-400 block">Safety</span>{households.safetyScore}%</div>
                <div><span className="text-slate-400 block">Unemp.</span>{households.unemploymentRate}%</div>
                <div><span className="text-slate-400 block">Congestion</span>{households.congestionScore}%</div>
                <div><span className="text-slate-400 block">Flood Risk</span>{households.floodRisk}%</div>
              </div>
            </div>

            {/* Localized District Ordinances */}
            {onToggleDistrictOrdinance && (
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-amber-200">District Ordinances</span>
                  {cityRank && <span className="text-[9.5px] font-mono text-slate-400">{cityRank}</span>}
                </div>
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {districts.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedOrdDistrict(d.id)}
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                        selectedOrdDistrict === d.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {DISTRICT_ORDINANCES.map((ord) => {
                    const active = (districtOrdinances[selectedOrdDistrict] ?? []).includes(ord.id);
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onToggleDistrictOrdinance(selectedOrdDistrict, ord.id);
                        }}
                        className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
                            : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-semibold">
                          <span>{ord.name}</span>
                          <span className="font-mono text-[9.5px]">
                            {active ? 'Active' : `$${ord.dailyCost}/d`}
                          </span>
                        </div>
                        <div className="text-[9.5px] text-slate-400 mt-0.5">{ord.effect}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Modal Launchers */}
            {onOpenModal && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenModal('ledger')}
                  className="py-2 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[10.5px] font-semibold text-amber-100 cursor-pointer"
                >
                  Real Estate Ledger
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('causal')}
                  className="py-2 px-2 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/35 text-[10.5px] font-semibold text-violet-100 cursor-pointer"
                >
                  Causal Graph
                </button>
              </div>
            )}

            {/* Causal System Dependency Map */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-indigo-200">System Dependency Registry</div>
              {SYSTEM_DEPENDENCIES.map((dep) => (
                <div key={dep.system} className="text-[10px] border-t border-white/10 pt-1.5 first:border-t-0 first:pt-0">
                  <div className="font-semibold text-white">{dep.system}</div>
                  <div className="text-slate-400">In: <span className="text-slate-200">{dep.inputs}</span></div>
                  <div className="text-slate-400">Out: <span className="text-emerald-300">{dep.outputs}</span></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'save' && (
          <div className="space-y-3">
            {/* City-wide Maintenance Action */}
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white">Public Works Maintenance</div>
                <div className="text-[10px] text-slate-400">
                  {repairAllCost.count === 0
                    ? 'Every building is in mint condition (100%).'
                    : `${repairAllCost.count} building(s) worn · Cost: $${repairAllCost.totalMoney} & ${repairAllCost.totalStone} St`}
                </div>
              </div>
              <button
                type="button"
                disabled={repairAllCost.count === 0 || money < repairAllCost.totalMoney || materials.stone < repairAllCost.totalStone}
                onClick={() => {
                  soundEngine.playBuild();
                  onRepairAll();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                  repairAllCost.count > 0 && money >= repairAllCost.totalMoney && materials.stone >= repairAllCost.totalStone
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Repair All
              </button>
            </div>

            {/* 3 Local Save Slots */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-sky-200">Local Save Slots (v3 validated · Single-Player)</div>
              {saveSlots.map((slot) => (
                <div key={slot.slot} className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">
                      Slot {slot.slot} {slot.empty ? '· Empty' : `· Day ${slot.day}`}
                    </div>
                    {!slot.empty && (
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        Pop {slot.population} · ${slot.money?.toLocaleString()}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid={`save-slot-${slot.slot}`}
                      onClick={() => {
                        soundEngine.playBuild();
                        onSaveSlot(slot.slot);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer"
                    >
                      Save
                    </button>
                    {!slot.empty && (
                      <>
                        <button
                          type="button"
                          data-testid={`load-slot-${slot.slot}`}
                          onClick={() => {
                            soundEngine.playClick();
                            onLoadSlot(slot.slot);
                          }}
                          className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete slot ${slot.slot}`}
                          onClick={() => {
                            soundEngine.playClick();
                            onDeleteSlot(slot.slot);
                          }}
                          className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-white/10 hover:bg-rose-500/30 text-slate-300 hover:text-rose-200 cursor-pointer"
                        >
                          ×
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Island Reset & Sandbox Tools (inline confirmation, never window.confirm) */}
            {(onClearIsland || onRestoreStarter) && (
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-2">
                <div className="text-[11px] font-semibold text-amber-200">Island Canvas Tools</div>
                <p className="text-[10px] text-slate-400">
                  Start fresh on a blank floating meadow or restore the starter town.
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onRestoreStarter && (
                    <button
                      type="button"
                      data-testid="restore-starter-btn"
                      onClick={() => {
                        setConfirmClear(false);
                        soundEngine.playBuild();
                        onRestoreStarter();
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer"
                    >
                      Restore Starter City
                    </button>
                  )}
                  {onClearIsland && !confirmClear && (
                    <button
                      type="button"
                      data-testid="clear-island-btn"
                      onClick={() => {
                        soundEngine.playClick();
                        setConfirmClear(true);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 cursor-pointer"
                    >
                      Clear Island
                    </button>
                  )}
                  {onClearIsland && confirmClear && (
                    <>
                      <button
                        type="button"
                        data-testid="confirm-clear-island-btn"
                        onClick={() => {
                          setConfirmClear(false);
                          soundEngine.playDemolish();
                          onClearIsland();
                        }}
                        className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-rose-500 hover:bg-rose-400 text-white cursor-pointer"
                      >
                        Confirm Wipe
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'services' && worldSystems && (
          <div className="space-y-3" data-testid="dash-services-panel">
            {activeIncident && (
              <div className="bg-rose-500/15 border border-rose-400/40 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-rose-200">{activeIncident.title}</span>
                  <span className="text-[9.5px] font-mono text-rose-300">{activeIncident.daysLeft}d left</span>
                </div>
                <p className="text-[10.5px] text-rose-100/90">{activeIncident.detail}</p>
                {onDispatchIncident && (
                  <button
                    type="button"
                    disabled={money < activeIncident.responseCost}
                    onClick={() => {
                      soundEngine.playBuild();
                      onDispatchIncident();
                    }}
                    className={`px-3 py-1 rounded-lg text-[10.5px] font-bold ${
                      money >= activeIncident.responseCost
                        ? 'bg-rose-400 hover:bg-rose-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Dispatch Response (${activeIncident.responseCost})
                  </button>
                )}
              </div>
            )}

            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-2">
              <div className="font-semibold text-sky-200 flex justify-between">
                <span>Road-Network Service Reach</span>
                <span className="font-mono text-[10px] text-slate-400">{worldSystems.seasonLabel} · {worldSystems.temperatureC}°C</span>
              </div>
              {([
                ['Education', worldSystems.serviceSummary.education, 'bg-yellow-400'],
                ['Healthcare', worldSystems.serviceSummary.health, 'bg-emerald-400'],
                ['Fire Protection', worldSystems.serviceSummary.fire, 'bg-rose-400'],
                ['Police Coverage', worldSystems.serviceSummary.police, 'bg-blue-400'],
                ['Transit Reach', worldSystems.serviceSummary.transit, 'bg-teal-400'],
                ['Food Security', worldSystems.serviceSummary.foodSecurity, 'bg-lime-400'],
                ['Public Opinion', worldSystems.serviceSummary.publicOpinion, 'bg-sky-400'],
              ] as [string, number, string][]).map(([label, val, barColor]) => (
                <div key={label} className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">{label}</span>
                    <span className="font-mono font-bold text-white tabular-nums">{val}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, val)}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Sewage System</span>
                <span className={worldSystems.serviceSummary.sewageSupply >= worldSystems.serviceSummary.sewageDemand ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                  {worldSystems.serviceSummary.sewageSupply} / {worldSystems.serviceSummary.sewageDemand}
                </span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Waste Handling</span>
                <span className={worldSystems.serviceSummary.garbageSupply >= worldSystems.serviceSummary.garbageDemand ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                  {worldSystems.serviceSummary.garbageSupply} / {worldSystems.serviceSummary.garbageDemand}
                </span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Stormwater Risk</span>
                <span className={worldSystems.serviceSummary.stormwaterRisk > 50 ? 'text-rose-400 font-bold' : 'text-sky-300 font-bold'}>
                  {worldSystems.serviceSummary.stormwaterRisk}%
                </span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Epidemic Risk</span>
                <span className={worldSystems.serviceSummary.epidemicRisk > 45 ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
                  {worldSystems.serviceSummary.epidemicRisk}%
                </span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Storage Used</span>
                <span className="text-amber-300 font-bold">
                  {worldSystems.serviceSummary.storageUsed} / {worldSystems.serviceSummary.storageCapacity}
                </span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Parking Ratio</span>
                <span className="text-teal-300 font-bold">
                  {worldSystems.serviceSummary.parkingRatio}%
                </span>
              </div>
            </div>
          </div>
        )}

        {tab === 'citizens' && worldSystems && (
          <div className="space-y-3" data-testid="dash-citizens-panel">
            <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10px]">
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Avg Traffic</span>
                <span className={worldSystems.serviceSummary.avgTraffic > 55 ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
                  {worldSystems.serviceSummary.avgTraffic}%
                </span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Bus Fleet</span>
                <span className="text-teal-300 font-bold">{worldSystems.serviceSummary.busFleetCount} active</span>
              </div>
              <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2">
                <span className="text-slate-400 font-sans block">Throughput</span>
                <span className="text-sky-300 font-bold">{worldSystems.serviceSummary.freightThroughput}/d</span>
              </div>
            </div>

            <div className="space-y-2">
              {worldSystems.cohorts.map((ag) => (
                <div key={ag.id} className="bg-slate-900/90 border border-white/10 rounded-xl p-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ag.color }} />
                      <span className="font-semibold text-white truncate">{ag.name}</span>
                    </div>
                    <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 capitalize shrink-0">
                      {ag.activity.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300">{ag.scheduleNote}</div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[9.5px] font-mono text-slate-400 pt-1 border-t border-white/10">
                    <span>{ag.count} residents</span>
                    <span>{ag.homeDistrict} → {ag.workDistrict}</span>
                    <span className="capitalize text-teal-300">{ag.commuteMode}</span>
                    <span className="text-emerald-300">${ag.avgWage}/d</span>
                    <span>Sat {ag.satisfaction}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'market' && worldSystems && (
          <div className="space-y-2.5" data-testid="dash-market-panel">
            <div className="bg-slate-900/90 border border-white/10 rounded-xl px-3 py-2 flex items-center justify-between text-[10.5px]">
              <span className="text-slate-300">Max trade batch: <strong className="text-amber-300 font-mono">{worldSystems.tradeLimitPerAction} units</strong></span>
              <span className="font-mono text-slate-400">Stock {worldSystems.serviceSummary.storageUsed}/{worldSystems.serviceSummary.storageCapacity}</span>
            </div>
            <div className="space-y-1.5">
              {worldSystems.market.map((item) => {
                const tradeQty = 3;
                const buyCost = item.price * tradeQty;
                const sellGain = Math.max(4, Math.round(item.price * 0.85)) * tradeQty;
                const canBuy =
                  money >= buyCost &&
                  worldSystems.serviceSummary.storageUsed + tradeQty <= worldSystems.serviceSummary.storageCapacity;
                const canSell = item.stock >= tradeQty;

                return (
                  <div key={item.material} className="bg-slate-900/90 border border-white/10 rounded-xl p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-white">{item.label}</span>
                        <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded capitalize ${
                          item.scarcity === 'scarce'
                            ? 'bg-rose-500/25 text-rose-200'
                            : item.scarcity === 'surplus'
                            ? 'bg-emerald-500/25 text-emerald-200'
                            : 'bg-slate-800 text-slate-300'
                        }`}>
                          {item.scarcity}
                        </span>
                      </div>
                      <div className="text-[9.5px] font-mono text-slate-400">
                        Stock {item.stock} · S:{item.supplyRate} / D:{item.demandRate} · ${item.price}
                      </div>
                    </div>
                    {onTrade && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!canBuy}
                          data-testid={`trade-buy-${item.material}`}
                          onClick={() => {
                            soundEngine.playClick();
                            onTrade(item.material, 'buy', tradeQty, item.price);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold ${
                            canBuy
                              ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          +{tradeQty} (${buyCost})
                        </button>
                        <button
                          type="button"
                          disabled={!canSell}
                          data-testid={`trade-sell-${item.material}`}
                          onClick={() => {
                            soundEngine.playClick();
                            onTrade(item.material, 'sell', tradeQty, Math.max(4, Math.round(item.price * 0.85)));
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold ${
                            canSell
                              ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          -{tradeQty} (+${sellGain})
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CityDashboard;
