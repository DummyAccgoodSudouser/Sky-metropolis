/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  ActiveTool,
  AIGoal,
  BuildingType,
  CameraPreset,
  CityStats,
  DayPhase,
  MaterialType,
  MaterialsInventory,
  ModalView,
  NewsItem,
  OverlayMode,
  PlayMode,
  TimeSpeed,
  WeatherType,
} from '../types';
import { BUILDINGS } from '../constants';
import { OVERLAY_OPTIONS } from '../utils/cityCore';
import {
  SPEED_PRESETS,
  TIME_PRESETS,
  WEATHER_OPTIONS,
  formatClockTime,
  getDayPhaseLabel,
} from '../utils/atmosphere';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  MATERIAL_META,
  SimulationMetrics,
  canCraftRecipe,
} from '../utils/simulation';
import {
  MUSIC_MOOD_OPTIONS,
  MusicMood,
  MusicStateSnapshot,
} from '../utils/musicEngine';
import { soundEngine } from '../utils/proceduralAssets';
import SubGroupBuildDrawer from './SubGroupBuildDrawer';
import {
  ENCYCLOPEDIA_ASSETS,
  EncyclopediaAsset,
  getAssetById,
} from '../utils/infrastructureEncyclopedia';
import { LandExpansionTier } from '../utils/landExpansion';

interface UIOverlayProps {
  stats: CityStats;
  simulation: SimulationMetrics;
  materials: MaterialsInventory;
  taxRate: number;
  onTaxRateChange: (rate: number) => void;
  onCraftRecipe: (recipe: CraftingRecipe) => void;
  overlayMode: OverlayMode;
  onClearOverlay: () => void;
  alertCount: number;
  incidentCount?: number;
  seasonLabel?: string;
  temperatureC?: number;
  showDashboard: boolean;
  onToggleDashboard: () => void;
  onOpenModal?: (modal: ModalView) => void;
  playMode?: PlayMode;
  activeFestivalName?: string | null;
  claimableMissions?: number;
  cityRank?: string;
  planMode?: boolean;
  blueprintCount?: number;
  blueprintCost?: number;
  blueprintAffordable?: boolean;
  onTogglePlanMode?: () => void;
  onCommitBlueprints?: () => void;
  onUndoBlueprint?: () => void;
  onClearBlueprints?: () => void;
  activeTool: ActiveTool;
  activeAssetId?: string | null;
  onSelectTool: (tool: ActiveTool) => void;
  onSelectAsset?: (asset: EncyclopediaAsset) => void;
  currentGoal: AIGoal | null;
  newsFeed: NewsItem[];
  onClaimReward: () => void;
  isGeneratingGoal: boolean;
  aiEnabled: boolean;
  displayHour: number;
  dayPhase: DayPhase;
  speed: TimeSpeed;
  onSpeedChange: (speed: TimeSpeed) => void;
  onScrubTime: (hour: number) => void;
  weather: WeatherType;
  onWeatherChange: (weather: WeatherType) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  autoOrbit: boolean;
  onToggleAutoOrbit: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  hudHidden: boolean;
  onToggleHudHidden: () => void;
  musicState: MusicStateSnapshot;
  onToggleMusic: () => void;
  onSelectMusicMood: (mood: MusicMood) => void;
  onMusicVolume: (volume: number) => void;
  onToggleVinyl: () => void;
  onSkipMusic: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  gridSize?: number;
  nextExpansion?: LandExpansionTier | null;
  maxGridSize?: number;
  onExpandLand?: () => void;
}

type BuildCategory = 'all' | 'zone' | 'civic' | 'utility' | 'nature';

const BUILD_CATEGORIES: { id: BuildCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'zone', label: 'Zones' },
  { id: 'civic', label: 'Civic' },
  { id: 'utility', label: 'Infra' },
  { id: 'nature', label: 'Eco' },
];

const buildTools: BuildingType[] = [
  BuildingType.None,
  BuildingType.Road,
  BuildingType.Residential,
  BuildingType.Commercial,
  BuildingType.Cafe,
  BuildingType.Industrial,
  BuildingType.Farm,
  BuildingType.School,
  BuildingType.Hospital,
  BuildingType.FireStation,
  BuildingType.PoliceStation,
  BuildingType.BusHub,
  BuildingType.Warehouse,
  BuildingType.WaterPlant,
  BuildingType.Park,
  BuildingType.Sakura,
  BuildingType.Windmill,
  BuildingType.Plaza,
  BuildingType.Tower,
];

function toolMatchesCategory(type: BuildingType, cat: BuildCategory): boolean {
  if (cat === 'all' || type === BuildingType.None) return true;
  if (cat === 'zone') {
    return [
      BuildingType.Road,
      BuildingType.Residential,
      BuildingType.Commercial,
      BuildingType.Cafe,
      BuildingType.Industrial,
      BuildingType.Warehouse,
    ].includes(type);
  }
  if (cat === 'civic') {
    return [
      BuildingType.School,
      BuildingType.Hospital,
      BuildingType.FireStation,
      BuildingType.PoliceStation,
      BuildingType.Tower,
    ].includes(type);
  }
  if (cat === 'utility') {
    return [
      BuildingType.Road,
      BuildingType.BusHub,
      BuildingType.Windmill,
      BuildingType.WaterPlant,
      BuildingType.Warehouse,
    ].includes(type);
  }
  return [
    BuildingType.Park,
    BuildingType.Sakura,
    BuildingType.Plaza,
    BuildingType.Farm,
  ].includes(type);
}

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'iso', label: 'Iso' },
  { id: 'close', label: 'Close' },
  { id: 'top', label: 'Top' },
  { id: 'side', label: 'Side' },
];

const MinBtn: React.FC<{
  label: string;
  onClick: () => void;
}> = ({ label, onClick }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={(e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      soundEngine.playClick();
      onClick();
    }}
    className="w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-white/15 transition-colors text-xs font-bold leading-none cursor-pointer shrink-0"
  >
    −
  </button>
);

const PhaseIcon: React.FC<{ phase: DayPhase }> = ({ phase }) => {
  if (phase === 'night' || phase === 'dusk') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-sky-300 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
      </svg>
    );
  }
  if (phase === 'dawn' || phase === 'sunset') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-amber-300 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 10V5" />
        <path d="M5.6 11.6 4.2 10.2" />
        <path d="M18.4 11.6 19.8 10.2" />
        <path d="M7 16a5 5 0 0 1 10 0" fill="currentColor" stroke="none" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 text-yellow-300 shrink-0" fill="currentColor" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" />
      <line x1="12" y1="2.5" x2="12" y2="5" />
      <line x1="12" y1="19" x2="12" y2="21.5" />
      <line x1="2.5" y1="12" x2="5" y2="12" />
      <line x1="19" y1="12" x2="21.5" y2="12" />
    </svg>
  );
};

const WeatherIcon: React.FC<{ weather: WeatherType }> = ({ weather }) => {
  if (weather === 'clear') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <line x1="12" y1="3" x2="12" y2="5" />
        <line x1="12" y1="19" x2="12" y2="21" />
        <line x1="3" y1="12" x2="5" y2="12" />
        <line x1="19" y1="12" x2="21" y2="12" />
      </svg>
    );
  }
  if (weather === 'cloudy') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.2 8.7 3.7 3.7 0 0 0 6.5 18z" />
      </svg>
    );
  }
  if (weather === 'snow') {
    return (
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="12" y1="3" x2="12" y2="21" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
        <line x1="18.4" y1="5.6" x2="5.6" y2="18.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M6.5 14h10.8a3.6 3.6 0 0 0 .4-7.18A5 5 0 0 0 7.8 5.9 3.3 3.3 0 0 0 6.5 14z" fill="currentColor" stroke="none" />
      <line x1="8" y1="17" x2="7" y2="20" />
      <line x1="12.5" y1="17" x2="11.5" y2="20" />
      <line x1="17" y1="17" x2="16" y2="20" />
    </svg>
  );
};

// Bespoke crisp SVG architectural icons for every build tool
const BuildingIcon: React.FC<{ type: BuildingType }> = ({ type }) => {
  switch (type) {
    case BuildingType.None:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-rose-400" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      );
    case BuildingType.Road:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-slate-300" fill="none" aria-hidden="true">
          <path d="M7 21 10 3h4l3 18H7z" fill="#475569" />
          <line x1="12" y1="5" x2="12" y2="8" stroke="#fbbf24" strokeWidth="1.8" />
          <line x1="12" y1="11" x2="12" y2="14" stroke="#fbbf24" strokeWidth="1.8" />
          <line x1="12" y1="17" x2="12" y2="20" stroke="#fbbf24" strokeWidth="1.8" />
        </svg>
      );
    case BuildingType.Residential:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9z" fill="#f87171" />
          <path d="M3 11 12 4l9 7" stroke="#fee2e2" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="10" y="14" width="4" height="7" fill="#7f1d1d" />
          <rect x="6" y="12" width="2.8" height="2.8" fill="#fef08a" />
          <rect x="15.2" y="12" width="2.8" height="2.8" fill="#fef08a" />
        </svg>
      );
    case BuildingType.Commercial:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="6" y="3" width="12" height="18" rx="1" fill="#60a5fa" />
          <rect x="8.5" y="6" width="3" height="2.5" fill="#e0f2fe" />
          <rect x="12.5" y="6" width="3" height="2.5" fill="#e0f2fe" />
          <rect x="8.5" y="10.5" width="3" height="2.5" fill="#fef08a" />
          <rect x="12.5" y="10.5" width="3" height="2.5" fill="#e0f2fe" />
          <rect x="9.5" y="16" width="5" height="5" fill="#1e3a8a" />
        </svg>
      );
    case BuildingType.Cafe:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="4" y="10" width="16" height="11" rx="1" fill="#fef3c7" />
          <path d="M3 10h18l-1.5-4h-15L3 10z" fill="#ea580c" />
          <rect x="7" y="13" width="5" height="4" fill="#fbbf24" />
          <rect x="14" y="14" width="3.5" height="7" fill="#9a3412" />
          <line x1="9" y1="3" x2="9" y2="5" stroke="#fde68a" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="13" y1="2.5" x2="13" y2="4.5" stroke="#fde68a" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case BuildingType.Industrial:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="3" y="12" width="18" height="9" fill="#f59e0b" />
          <polygon points="3,12 9,7 9,12 15,7 15,12" fill="#b45309" />
          <rect x="16" y="4" width="3.5" height="8" fill="#64748b" />
          <rect x="6" y="15" width="3" height="2.5" fill="#fef08a" />
          <rect x="11" y="15" width="3" height="2.5" fill="#fef08a" />
        </svg>
      );
    case BuildingType.Park:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="10.8" y="15" width="2.4" height="6" fill="#78350f" />
          <polygon points="12,3 5.5,12 18.5,12" fill="#4ade80" />
          <polygon points="12,8 4.5,16.5 19.5,16.5" fill="#16a34a" />
        </svg>
      );
    case BuildingType.Sakura:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="10.8" y="14" width="2.4" height="7" fill="#78350f" />
          <circle cx="12" cy="10" r="5" fill="#fbcfe8" />
          <circle cx="8" cy="12" r="3.4" fill="#f472b6" />
          <circle cx="16" cy="11.5" r="3.5" fill="#f9a8d4" />
        </svg>
      );
    case BuildingType.Windmill:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-slate-100" fill="currentColor" aria-hidden="true">
          <rect x="11.1" y="9" width="1.8" height="12" />
          <circle cx="12" cy="9" r="1.8" fill="#38bdf8" />
          <line x1="12" y1="9" x2="12" y2="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="9" x2="18.5" y2="12.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="12" y1="9" x2="5.5" y2="12.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case BuildingType.Plaza:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <ellipse cx="12" cy="13.5" rx="8.5" ry="5.5" fill="#38bdf8" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M5 13c2.5-3 11.5-3 14 0" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16.5" cy="15.2" r="1.5" fill="#16a34a" />
        </svg>
      );
    case BuildingType.Tower:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <polygon points="12,2 8.5,8 15.5,8" fill="#fbbf24" />
          <rect x="8.5" y="8" width="7" height="13" fill="#c084fc" />
          <circle cx="12" cy="11.5" r="2.2" fill="#fef08a" />
          <line x1="12" y1="11.5" x2="12" y2="10.2" stroke="#78350f" strokeWidth="1" />
          <line x1="12" y1="11.5" x2="13.2" y2="11.5" stroke="#78350f" strokeWidth="1" />
          <rect x="10.8" y="16" width="2.4" height="5" fill="#581c87" />
        </svg>
      );
    case BuildingType.Farm:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="3" y="16" width="18" height="4" rx="1" fill="#65a30d" />
          <rect x="11" y="9" width="8" height="8" fill="#dc2626" />
          <polygon points="10,9 15,5 20,9" fill="#7c2d12" />
          <rect x="4" y="8" width="5" height="9" rx="2" fill="#cbd5e1" />
          <rect x="13.5" y="12.5" width="3" height="4.5" fill="#fef3c7" />
        </svg>
      );
    case BuildingType.School:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="4" y="10" width="16" height="11" fill="#fef08a" />
          <polygon points="3,10 12,6 21,10" fill="#d97706" />
          <rect x="10" y="3" width="4" height="4" fill="#facc15" />
          <rect x="10.5" y="15" width="3" height="6" fill="#92400e" />
          <rect x="6" y="12" width="2.6" height="2.6" fill="#38bdf8" />
          <rect x="15.4" y="12" width="2.6" height="2.6" fill="#38bdf8" />
        </svg>
      );
    case BuildingType.Hospital:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="5" y="4" width="14" height="17" rx="1.5" fill="#f8fafc" />
          <rect x="10.5" y="7" width="3" height="7" fill="#ef4444" />
          <rect x="8.5" y="9" width="7" height="3" fill="#ef4444" />
          <rect x="9.5" y="16" width="5" height="5" fill="#38bdf8" />
        </svg>
      );
    case BuildingType.FireStation:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="4" y="9" width="16" height="12" fill="#dc2626" />
          <rect x="16" y="4" width="3.5" height="6" fill="#b91c1c" />
          <rect x="6.5" y="14" width="4.5" height="7" fill="#f1f5f9" />
          <rect x="12.5" y="14" width="4.5" height="7" fill="#f1f5f9" />
          <circle cx="17.7" cy="3.5" r="1.4" fill="#fde047" />
        </svg>
      );
    case BuildingType.PoliceStation:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" fill="#1d4ed8" stroke="#bfdbfe" strokeWidth="1.2" />
          <polygon points="12,7 13.4,10 16.7,10.4 14.3,12.6 14.9,15.8 12,14.2 9.1,15.8 9.7,12.6 7.3,10.4 10.6,10" fill="#fde047" />
        </svg>
      );
    case BuildingType.BusHub:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" rx="2.5" fill="#14b8a6" />
          <rect x="6" y="8.5" width="12" height="5" rx="1" fill="#fef9c3" />
          <circle cx="8" cy="18.5" r="2" fill="#1e293b" />
          <circle cx="16" cy="18.5" r="2" fill="#1e293b" />
        </svg>
      );
    case BuildingType.Warehouse:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <polygon points="3,10 12,5 21,10 21,20 3,20" fill="#64748b" />
          <rect x="6" y="13" width="4.5" height="4.5" fill="#f59e0b" />
          <rect x="11.5" y="13" width="4.5" height="4.5" fill="#3b82f6" />
          <rect x="8.8" y="9" width="4.5" height="4" fill="#ef4444" />
        </svg>
      );
    case BuildingType.WaterPlant:
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" aria-hidden="true">
          <path d="M12 3c4 5 6.5 8.2 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 11.2 8 8 12 3z" fill="#06b6d4" />
          <path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5" stroke="#cffafe" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};

const ToolButton: React.FC<{
  type: BuildingType;
  isSelected: boolean;
  onClick: () => void;
  money: number;
}> = ({ type, isSelected, onClick, money }) => {
  const config = BUILDINGS[type];
  const canAfford = money >= config.cost;
  const isBulldoze = type === BuildingType.None;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        soundEngine.playClick();
        onClick();
      }}
      disabled={!isBulldoze && !canAfford}
      aria-pressed={isSelected}
      aria-label={`${config.name}${config.cost > 0 ? `, $${config.cost}` : ''}`}
      className={`
        relative flex flex-col items-center justify-center rounded-xl border transition-colors flex-shrink-0
        w-[52px] h-[56px]
        ${
          isSelected
            ? isBulldoze
              ? 'border-rose-400 bg-rose-500/20 shadow-md'
              : 'border-sky-400 bg-sky-500/20 shadow-md'
            : 'border-white/10 bg-slate-900/90 hover:bg-slate-800/95'
        }
        ${!isBulldoze && !canAfford ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
      `}
      title={isSelected ? `${config.name} active (click again to deselect)` : config.description}
    >
      <div className="mb-0.5 flex items-center justify-center h-6">
        <BuildingIcon type={type} />
      </div>
      <span className="text-[9.5px] font-semibold text-white leading-none whitespace-nowrap">
        {config.name}
      </span>
      {config.cost > 0 && (
        <span className={`text-[8.5px] font-mono tabular-nums leading-tight mt-0.5 ${canAfford ? 'text-emerald-300' : 'text-red-400'}`}>
          ${config.cost}
        </span>
      )}
    </button>
  );
};

// Static-smooth 4-bar equalizer reacting to jazz beat ticks (no animate-pulse)
const EqualizerBars: React.FC<{ active: boolean; beatIndex: number }> = ({ active, beatIndex }) => {
  const heights = active
    ? [
        [55, 85, 45, 70],
        [90, 50, 80, 45],
        [60, 95, 65, 85],
        [45, 70, 90, 55],
      ][beatIndex % 4]
    : [25, 35, 20, 30];

  return (
    <div className="flex items-end gap-[2px] h-3.5 w-4 shrink-0" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-t transition-all duration-300 ${active ? 'bg-amber-300' : 'bg-slate-600'}`}
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
};

// Classic SimCity-inspired RCI vertical demand valves (-100..+100)
const RCIMeters: React.FC<{ r: number; c: number; i: number }> = ({ r, c, i }) => {
  const bars = [
    { key: 'R', value: r, posColor: 'bg-emerald-400', label: 'Residential' },
    { key: 'C', value: c, posColor: 'bg-sky-400', label: 'Commercial' },
    { key: 'I', value: i, posColor: 'bg-amber-400', label: 'Industrial' },
  ];
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`RCI demand: Residential ${r}, Commercial ${c}, Industrial ${i}`}
      title={`Demand — R: ${r > 0 ? '+' : ''}${r} · C: ${c > 0 ? '+' : ''}${c} · I: ${i > 0 ? '+' : ''}${i}`}
      data-testid="rci-meters"
    >
      {bars.map((b) => {
        const pct = Math.min(100, Math.abs(b.value));
        const pos = b.value >= 0;
        return (
          <div key={b.key} className="flex flex-col items-center gap-0.5">
            <div className="relative w-2 h-6 bg-slate-800 rounded-sm overflow-hidden border border-white/10">
              <div className="absolute left-0 right-0 top-1/2 h-px bg-white/25" />
              {pos ? (
                <div
                  className={`absolute left-0 right-0 bottom-1/2 ${b.posColor} transition-all duration-300`}
                  style={{ height: `${pct * 0.5}%` }}
                />
              ) : (
                <div
                  className="absolute left-0 right-0 top-1/2 bg-rose-400 transition-all duration-300"
                  style={{ height: `${pct * 0.5}%` }}
                />
              )}
            </div>
            <span className="text-[8px] font-mono font-bold text-slate-400 leading-none">{b.key}</span>
          </div>
        );
      })}
    </div>
  );
};

const MATERIAL_KEYS: MaterialType[] = ['food', 'wood', 'stone', 'steel', 'glass', 'goods', 'coffee'];

const UIOverlay: React.FC<UIOverlayProps> = ({
  stats,
  simulation,
  materials,
  taxRate,
  onTaxRateChange,
  onCraftRecipe,
  overlayMode,
  onClearOverlay,
  alertCount,
  incidentCount = 0,
  seasonLabel,
  temperatureC,
  showDashboard,
  onToggleDashboard,
  onOpenModal,
  playMode,
  activeFestivalName,
  claimableMissions = 0,
  cityRank,
  planMode = false,
  blueprintCount = 0,
  blueprintCost = 0,
  blueprintAffordable = true,
  onTogglePlanMode,
  onCommitBlueprints,
  onUndoBlueprint,
  onClearBlueprints,
  activeTool,
  activeAssetId = null,
  onSelectTool,
  onSelectAsset,
  currentGoal,
  newsFeed,
  onClaimReward,
  isGeneratingGoal,
  aiEnabled,
  displayHour,
  dayPhase,
  speed,
  onSpeedChange,
  onScrubTime,
  weather,
  onWeatherChange,
  onCameraPreset,
  autoOrbit,
  onToggleAutoOrbit,
  soundEnabled,
  onToggleSound,
  hudHidden,
  onToggleHudHidden,
  musicState,
  onToggleMusic,
  onSelectMusicMood,
  onMusicVolume,
  onToggleVinyl,
  onSkipMusic,
  onPrevTrack,
  onNextTrack,
  gridSize = 15,
  nextExpansion = null,
  maxGridSize = 25,
  onExpandLand,
}) => {
  const newsRef = useRef<HTMLDivElement>(null);

  // Individual panel minimize states
  const [minStats, setMinStats] = useState(false);
  const [minAtmosphere, setMinAtmosphere] = useState(false);
  const [minAdvisor, setMinAdvisor] = useState(false);
  const [minToolbar, setMinToolbar] = useState(false);
  const [minCamera, setMinCamera] = useState(false);
  const [minMusic, setMinMusic] = useState(true); // Start sleek & compact, expand on click
  const [minStudios, setMinStudios] = useState(false);
  const [minUtilities, setMinUtilities] = useState(false);
  const [buildCategory, setBuildCategory] = useState<BuildCategory>('all');
  const [showWorkshop, setShowWorkshop] = useState(false);
  const [showFeed, setShowFeed] = useState(false);

  useEffect(() => {
    if (newsRef.current) {
      newsRef.current.scrollTop = newsRef.current.scrollHeight;
    }
  }, [newsFeed, showFeed]);

  const [showSubGroups, setShowSubGroups] = useState(false);
  const activeAsset = activeAssetId ? getAssetById(activeAssetId) : undefined;

  // Master Zen / Cinema Mode — single unobtrusive button to restore HUD
  if (hudHidden) {
    return (
      <div className="absolute inset-0 pointer-events-none p-3 flex justify-end items-start z-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onToggleHudHidden();
          }}
          className="pointer-events-auto bg-slate-950/90 hover:bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded-lg border border-white/15 shadow-xl cursor-pointer"
        >
          Show HUD (H)
        </button>
      </div>
    );
  }

  const activeToolHint =
    activeTool === 'inspect'
      ? 'Click building to enter · Drag to orbit'
      : activeTool === BuildingType.None
      ? 'Bulldoze ($5/tile) · Click active tool or press Esc to cancel'
      : activeAsset
      ? `Placing ${activeAsset.name} ($${activeAsset.cost}) · ${activeAsset.subGroup} ▸ ${activeAsset.subSubGroup}`
      : `Placing ${BUILDINGS[activeTool].name} ($${BUILDINGS[activeTool].cost}) · ${BUILDINGS[activeTool].description} · Esc to cancel`;

  return (
    <div
      className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2.5 md:p-3.5 font-sans z-10"
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget) e.stopPropagation();
      }}
    >
      {/* Top Row: Stats | Atmosphere Dock | Camera & Advisor */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-2 w-full">
        {/* City Stats (Minimizable) */}
        {minStats ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              setMinStats(false);
            }}
            aria-label="Expand city stats"
            className="pointer-events-auto bg-slate-950/90 hover:bg-slate-900 text-white px-3 py-1.5 rounded-xl border border-white/15 shadow-xl flex items-center gap-2 text-xs font-mono cursor-pointer w-fit"
          >
            <span className="text-emerald-400 font-bold">${stats.money.toLocaleString()}</span>
            <span className="text-slate-500">·</span>
            <span className="text-sky-300">{stats.population}</span>
            <span className="text-slate-500 text-[10px] ml-0.5">▾</span>
          </button>
        ) : (
          <div className="pointer-events-auto bg-slate-950/90 text-white px-3 py-2 rounded-2xl border border-white/15 shadow-2xl flex flex-col gap-1.5 w-fit max-w-full">
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400 font-medium leading-none mb-1">Treasury</span>
                <div className="flex items-baseline gap-1 leading-none">
                  <span className="text-sm md:text-base font-bold text-emerald-400 font-mono tabular-nums">
                    ${stats.money.toLocaleString()}
                  </span>
                  {simulation.incomePerDay > 0 && (
                    <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                      +${simulation.incomePerDay}
                    </span>
                  )}
                </div>
              </div>
              <div className="w-px h-6 bg-white/10" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400 font-medium leading-none mb-1">Pop</span>
                <span className="text-sm md:text-base font-bold text-sky-300 font-mono tabular-nums leading-none">
                  {stats.population.toLocaleString()}
                </span>
              </div>
              <div className="w-px h-6 bg-white/10" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400 font-medium leading-none mb-1">Happy</span>
                <span
                  className={`text-sm md:text-base font-bold font-mono tabular-nums leading-none ${
                    simulation.happiness >= 70
                      ? 'text-emerald-300'
                      : simulation.happiness >= 45
                      ? 'text-amber-300'
                      : 'text-rose-400'
                  }`}
                  data-testid="happiness-stat"
                >
                  {simulation.happiness}%
                </span>
              </div>
              <div className="w-px h-6 bg-white/10" aria-hidden="true" />
              <RCIMeters
                r={simulation.rci.residential}
                c={simulation.rci.commercial}
                i={simulation.rci.industrial}
              />
              <MinBtn label="Minimize city stats" onClick={() => setMinStats(true)} />
            </div>

            {/* Compact Utility & Day Strip */}
            <div className="flex items-center gap-3 text-[10px] font-mono tabular-nums pt-1 border-t border-white/10 text-slate-300">
              <span
                className={simulation.powerSupply >= simulation.powerDemand ? 'text-amber-300' : 'text-rose-400'}
                title="Power supply / demand"
              >
                ⚡ {simulation.powerSupply}/{simulation.powerDemand}
              </span>
              <span
                className={simulation.waterSupply >= simulation.waterDemand ? 'text-sky-300' : 'text-rose-400'}
                title="Water supply / demand"
              >
                💧 {simulation.waterSupply}/{simulation.waterDemand}
              </span>
              <span className={simulation.ecoScore >= 0 ? 'text-emerald-300' : 'text-amber-300'} title="Eco balance">
                Eco {simulation.ecoScore >= 0 ? `+${simulation.ecoScore}` : simulation.ecoScore}
              </span>
              <span className="text-slate-400 ml-auto">
                {cityRank ? `${cityRank} · ` : ''}Day {stats.day}
              </span>
            </div>
          </div>
        )}

        {/* Collapsible & Scrollable World Studio Bar (Atlas, Tech Map, Ledger, Events, Causal, Missions, Micro-Sim, Encyclopedia, Expand Land) */}
        {onOpenModal && (
          <div
            className="pointer-events-auto flex items-center gap-1 lg:absolute lg:left-3.5 lg:top-[102px] z-20 max-w-[min(92vw,860px)] bg-slate-950/90 border border-white/15 rounded-xl p-1 shadow-xl"
            role="navigation"
            aria-label="City studios and modals"
            data-testid="studios-nav-bar"
          >
            <button
              type="button"
              data-testid="toggle-studios-bar"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                soundEngine.playClick();
                setMinStudios((v) => !v);
              }}
              aria-expanded={!minStudios}
              title={minStudios ? 'Expand studios menu bar' : 'Minimize studios menu bar'}
              className="shrink-0 bg-white/10 hover:bg-white/20 text-slate-100 px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              <span>{minStudios ? 'Menu ▸' : 'Menu'}</span>
              {minStudios && claimableMissions > 0 && (
                <span className="font-mono text-[9px] bg-emerald-400 text-slate-950 px-1 rounded">
                  {claimableMissions}
                </span>
              )}
              {!minStudios && <span className="text-slate-400">−</span>}
            </button>

            {!minStudios && (
              <div
                className="flex flex-nowrap items-center gap-1 overflow-x-auto pb-0.5 min-w-0"
                style={{ scrollbarWidth: 'thin' }}
              >
                {onExpandLand && (
                  <button
                    type="button"
                    data-testid="expand-land-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onExpandLand();
                    }}
                    disabled={!nextExpansion}
                    title={
                      nextExpansion
                        ? `Expand island from ${gridSize}×${gridSize} to ${nextExpansion.size}×${nextExpansion.size} (+${nextExpansion.addedTiles} tiles)`
                        : `Max island size ${maxGridSize}×${maxGridSize}`
                    }
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border shadow-sm transition-colors whitespace-nowrap flex items-center gap-1 ${
                      !nextExpansion
                        ? 'bg-slate-900 border-white/10 text-slate-500 cursor-default'
                        : playMode === 'sandbox' || stats.money >= nextExpansion.cost
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <span>
                      {nextExpansion
                        ? `+Land ${nextExpansion.size}×${nextExpansion.size}`
                        : `Land Max`}
                    </span>
                    {nextExpansion && (
                      <span className="font-mono text-[9.5px] text-emerald-300">
                        {playMode === 'sandbox' ? 'FREE' : `$${nextExpansion.cost.toLocaleString()}`}
                      </span>
                    )}
                  </button>
                )}

                {([
                  ['atlas', 'Atlas', 'border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/20'],
                  ['techTree', 'Tech Map', 'border-sky-400/35 text-sky-200 hover:bg-sky-500/20'],
                  ['ledger', 'Ledger', 'border-amber-400/35 text-amber-200 hover:bg-amber-500/20'],
                  ['events', 'Events', 'border-pink-400/35 text-pink-200 hover:bg-pink-500/20'],
                  ['causal', 'Causal', 'border-violet-400/35 text-violet-200 hover:bg-violet-500/20'],
                  ['missions', 'Missions', 'border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/20'],
                  ['citybound', 'Micro-Sim', 'border-cyan-300/50 text-cyan-100 hover:bg-cyan-500/25'],
                  ['encyclopedia', 'Encyclopedia', 'border-amber-300/50 text-amber-100 hover:bg-amber-500/25'],
                ] as [Exclude<ModalView, null>, string, string][]).map(([view, label, cls]) => (
                  <button
                    key={view}
                    type="button"
                    data-testid={`open-modal-${view}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      soundEngine.playClick();
                      onOpenModal(view);
                    }}
                    className={`shrink-0 bg-slate-900 border px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${cls}`}
                  >
                    <span>{label}</span>
                    {view === 'missions' && claimableMissions > 0 && (
                      <span className="font-mono text-[9.5px] font-bold bg-emerald-400 text-slate-950 px-1 rounded">
                        {claimableMissions}
                      </span>
                    )}
                  </button>
                ))}

                {playMode === 'sandbox' && (
                  <span className="shrink-0 bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 px-2 py-1 rounded-lg text-[10px] font-mono font-semibold whitespace-nowrap">
                    Sandbox
                  </span>
                )}

                {activeFestivalName && (
                  <button
                    type="button"
                    onClick={() => onOpenModal('events')}
                    className="shrink-0 bg-pink-500/20 border border-pink-400/45 text-pink-100 px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Live: {activeFestivalName}
                  </button>
                )}

                {incidentCount > 0 && (
                  <button
                    type="button"
                    data-testid="open-modal-incident"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      soundEngine.playClick();
                      onOpenModal('incident');
                    }}
                    className="shrink-0 bg-rose-500 hover:bg-rose-400 text-white px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    Alert ({incidentCount})
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Atmosphere Dock (Minimizable) */}
        {minAtmosphere ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              setMinAtmosphere(false);
            }}
            aria-label="Expand time and weather controls"
            className="pointer-events-auto bg-slate-950/90 hover:bg-slate-900 text-white px-3 py-1.5 rounded-xl border border-white/15 shadow-xl flex items-center gap-2 text-xs cursor-pointer w-fit"
          >
            <PhaseIcon phase={dayPhase} />
            <span className="font-mono font-bold tabular-nums">{formatClockTime(displayHour)}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-200 capitalize">{weather}</span>
            <span className="text-slate-500 text-[10px] ml-0.5">▾</span>
          </button>
        ) : (
          <div
            className="pointer-events-auto bg-slate-950/90 text-white px-3 py-2 rounded-2xl border border-white/15 shadow-2xl flex flex-col gap-1.5 w-full lg:w-auto lg:min-w-[460px]"
            role="region"
            aria-label="Time and weather controls"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 shrink-0">
                <PhaseIcon phase={dayPhase} />
                <span className="font-mono font-bold text-sm tabular-nums text-white" data-testid="clock-time">
                  {formatClockTime(displayHour)}
                </span>
                <span className="text-xs text-slate-500" aria-hidden="true">·</span>
                <span className="text-xs font-medium text-slate-200 whitespace-nowrap" data-testid="day-phase">
                  {getDayPhaseLabel(dayPhase)}
                </span>
              </div>

              <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-white/10" role="group" aria-label="Cycle speed">
                {SPEED_PRESETS.map((preset) => {
                  const active = speed === preset;
                  const label = preset === 0 ? 'Pause' : `${preset}×`;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={active}
                      aria-label={preset === 0 ? 'Pause day-night cycle' : `Set speed ${preset}x`}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        soundEngine.playClick();
                        onSpeedChange(preset);
                      }}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-lg border border-white/10" role="group" aria-label="Weather">
                  {WEATHER_OPTIONS.map((opt) => {
                    const active = weather === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        aria-label={`Weather: ${opt.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          soundEngine.playClick();
                          onWeatherChange(opt.id);
                        }}
                        className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <WeatherIcon weather={opt.id} />
                        <span className="hidden sm:inline">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <MinBtn label="Minimize time and weather controls" onClick={() => setMinAtmosphere(true)} />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <input
                type="range"
                min={0}
                max={23.95}
                step={0.05}
                value={displayHour}
                aria-label="Time of day"
                onChange={(e) => onScrubTime(parseFloat(e.target.value))}
                className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <div className="hidden sm:flex items-center gap-1 shrink-0">
                {TIME_PRESETS.map((preset) => {
                  const isActive =
                    dayPhase === preset.phase ||
                    (preset.phase === 'night' && dayPhase === 'dusk');
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-pressed={isActive}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        soundEngine.playClick();
                        onScrubTime(preset.hour);
                      }}
                      className={`px-1.5 py-0.5 text-[10px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'text-amber-300 bg-white/15'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Right Column: Camera/Audio/Zen Strip + AI Advisor */}
        <div className="flex flex-col items-end gap-1.5 w-full lg:w-auto">
          {minCamera ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                setMinCamera(false);
              }}
              aria-label="Expand camera and utility controls"
              className="pointer-events-auto bg-slate-950/90 hover:bg-slate-900 text-slate-200 px-2.5 py-1 rounded-xl border border-white/15 shadow-lg text-[11px] font-medium cursor-pointer"
            >
              View ▾
            </button>
          ) : (
            <div
              className="pointer-events-auto bg-slate-950/90 text-white px-2 py-1.5 rounded-2xl border border-white/15 shadow-2xl flex items-center gap-1 flex-wrap justify-end"
              role="group"
              aria-label="Camera and display controls"
            >
              {CAMERA_OPTIONS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                    soundEngine.playClick();
                    onCameraPreset(cam.id);
                  }}
                  className="px-2 py-1 text-[10px] font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {cam.label}
                </button>
              ))}
              <div className="w-px h-4 bg-white/10 mx-0.5" aria-hidden="true" />
              <button
                type="button"
                aria-pressed={autoOrbit}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  soundEngine.playClick();
                  onToggleAutoOrbit();
                }}
                className={`px-2 py-1 text-[10px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  autoOrbit ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                Orbit
              </button>
              <button
                type="button"
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onToggleSound();
                }}
                className={`px-2 py-1 text-[10px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  soundEnabled ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {soundEnabled ? 'SFX On' : 'SFX Off'}
              </button>
              <button
                type="button"
                aria-label="Hide all UI panels"
                title="Hide HUD (H)"
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onToggleHudHidden();
                }}
                className="px-2 py-1 text-[10px] font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Zen
              </button>
              <MinBtn label="Minimize camera controls" onClick={() => setMinCamera(true)} />
            </div>
          )}

          {/* AI Goal / Advisor Card */}
          {aiEnabled &&
            (minAdvisor ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  setMinAdvisor(false);
                }}
                aria-label="Expand city advisor"
                className="pointer-events-auto bg-slate-950/90 hover:bg-slate-900 text-indigo-200 px-3 py-1 rounded-xl border border-indigo-400/35 shadow-lg text-[11px] font-medium cursor-pointer"
              >
                Advisor ▾
              </button>
            ) : (
              <div className="pointer-events-auto w-full lg:w-64 bg-slate-950/90 text-white rounded-2xl border border-indigo-400/35 shadow-2xl overflow-hidden">
                <div className="bg-indigo-950/90 px-3 py-1.5 flex justify-between items-center border-b border-white/10">
                  <span className="font-semibold text-xs text-indigo-100">City Advisor</span>
                  <div className="flex items-center gap-1.5">
                    {isGeneratingGoal && <span className="text-[10px] text-amber-300">Updating</span>}
                    <MinBtn label="Minimize city advisor" onClick={() => setMinAdvisor(true)} />
                  </div>
                </div>

                <div className="p-2.5">
                  {currentGoal ? (
                    <>
                      <p className="text-xs text-slate-100 mb-2 leading-snug">{currentGoal.description}</p>
                      <div className="flex justify-between items-center text-[11px] text-slate-300">
                        <span className="tabular-nums">
                          Target:{' '}
                          <strong className="text-white font-mono">
                            {currentGoal.targetType === 'building_count'
                              ? BUILDINGS[currentGoal.buildingType!].name
                              : currentGoal.targetType === 'money'
                              ? '$'
                              : 'Pop.'}{' '}
                            {currentGoal.targetValue}
                          </strong>
                        </span>
                        <span className="font-mono font-semibold text-amber-300 tabular-nums">
                          +${currentGoal.reward}
                        </span>
                      </div>
                      {currentGoal.completed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.currentTarget.blur();
                            onClaimReward();
                          }}
                          className="mt-2 w-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold py-1.5 px-3 rounded-lg transition-colors text-xs cursor-pointer"
                        >
                          Collect Reward
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-slate-400 py-1">Reviewing city growth...</p>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Bottom Row: Build Toolbar (Left) | Jazz Lounge & City Feed (Right) */}
      <div className="flex flex-col-reverse md:flex-row md:justify-between md:items-end gap-2 w-full">
        {minToolbar ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              setMinToolbar(false);
            }}
            aria-label="Expand build toolbar"
            className="pointer-events-auto bg-slate-950/90 hover:bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-white/15 shadow-xl text-xs font-semibold cursor-pointer w-fit"
          >
            Build Tools ▴
          </button>
        ) : (
          <div className="flex flex-col gap-1.5 items-start max-w-full">
            {showSubGroups && onSelectAsset && (
              <SubGroupBuildDrawer
                activeAssetId={activeAssetId}
                money={stats.money}
                sandbox={playMode === 'sandbox'}
                onSelectAsset={(asset) => {
                  onSelectAsset(asset);
                  setShowSubGroups(false);
                }}
                onClose={() => setShowSubGroups(false)}
              />
            )}
            <div
              className="pointer-events-auto bg-slate-950/90 p-2 rounded-2xl border border-white/15 shadow-2xl flex flex-col gap-1.5 max-w-full"
              role="toolbar"
              aria-label="Build tools"
            >
              <div className="flex items-center justify-between px-1 gap-2 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  {onSelectAsset && (
                    <button
                      type="button"
                      data-testid="toggle-subgroup-builder"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        soundEngine.playClick();
                        setShowSubGroups((v) => !v);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition-colors ${
                        showSubGroups
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-amber-500/15 text-amber-200 border-amber-400/40 hover:bg-amber-500/25'
                      }`}
                    >
                      Sub-Groups ({ENCYCLOPEDIA_ASSETS.length}) {showSubGroups ? '▾' : '▴'}
                    </button>
                  )}
                  {BUILD_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`build-cat-${cat.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        soundEngine.playClick();
                        setBuildCategory(cat.id);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                        buildCategory === cat.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              <div className="flex items-center gap-2 min-w-0">
                {onTogglePlanMode && (
                  <button
                    type="button"
                    data-testid="toggle-plan-mode"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      soundEngine.playClick();
                      onTogglePlanMode();
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      planMode
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                        : 'bg-slate-900 text-cyan-200 border-cyan-500/40 hover:bg-cyan-500/20'
                    }`}
                  >
                    {planMode ? 'Plan ON' : 'Plan'}
                    {blueprintCount > 0 ? ` (${blueprintCount})` : ''}
                  </button>
                )}
                <span className="text-[10px] font-medium text-slate-300 truncate max-w-[180px] hidden sm:inline">
                  {planMode ? 'Sketching $0 blueprints · Click Commit when ready' : activeToolHint}
                </span>
                <MinBtn label="Minimize build toolbar" onClick={() => setMinToolbar(true)} />
              </div>
            </div>

            {(planMode || blueprintCount > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-400/40 bg-cyan-950/85 px-2.5 py-1 text-[10.5px]">
                <div className="font-mono text-cyan-200">
                  PLAN MODE · {blueprintCount} staged · ${blueprintCost.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5">
                  {onUndoBlueprint && blueprintCount > 0 && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onUndoBlueprint(); }}
                      className="rounded border border-slate-600 bg-slate-900 px-2 py-0.5 font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                    >
                      Undo
                    </button>
                  )}
                  {onClearBlueprints && blueprintCount > 0 && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onClearBlueprints(); }}
                      className="rounded border border-rose-500/50 bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  {onCommitBlueprints && blueprintCount > 0 && (
                    <button
                      type="button"
                      disabled={!blueprintAffordable}
                      onClick={(e) => { e.stopPropagation(); onCommitBlueprints(); }}
                      className={`rounded px-2.5 py-0.5 font-bold cursor-pointer ${
                        blueprintAffordable
                          ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                          : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Commit
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 max-w-[min(640px,48vw)]">
              {/* Explicit View / Orbit tool */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  soundEngine.playClick();
                  onSelectTool('inspect');
                }}
                aria-pressed={activeTool === 'inspect'}
                aria-label="View and orbit camera"
                title="View / Orbit freely (Esc)"
                className={`relative flex flex-col items-center justify-center rounded-xl border transition-colors flex-shrink-0 w-[52px] h-[56px] cursor-pointer ${
                  activeTool === 'inspect'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-slate-900/90 hover:bg-slate-800/95 text-slate-200'
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 mb-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <polygon points="10,14 12,8 14,14" fill="currentColor" />
                </svg>
                <span className="text-[9.5px] font-semibold leading-none">View</span>
              </button>

              <div className="w-px h-10 bg-white/10 shrink-0 mx-0.5" aria-hidden="true" />

              {buildTools
                .filter((type) => toolMatchesCategory(type, buildCategory))
                .map((type) => (
                  <ToolButton
                    key={type}
                    type={type}
                    isSelected={activeTool === type}
                    onClick={() => onSelectTool(activeTool === type ? 'inspect' : type)}
                    money={stats.money}
                  />
                ))}
            </div>
          </div>
          </div>
        )}

        {/* Right Bottom Stack: Adaptive Jazz Lounge + City Feed */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 w-full md:w-auto">
          {/* Collapsible Jazz Lounge Music Player */}
          {!minMusic && (
            <div
              className="w-full md:w-[292px] bg-slate-950/95 text-white rounded-2xl border border-amber-400/30 shadow-2xl overflow-hidden"
              role="region"
              aria-label="Sky Jazz Radio"
            >
              <div className="bg-slate-900/95 px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <EqualizerBars active={musicState.isPlaying} beatIndex={musicState.beatIndex} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-amber-200 truncate leading-tight">
                      {musicState.trackTitle}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate leading-tight">
                      {musicState.subtitle}
                    </div>
                  </div>
                </div>
                <MinBtn label="Minimize music player" onClick={() => setMinMusic(true)} />
              </div>

              <div className="p-2.5 flex flex-col gap-2">
                {/* Transport & Live Chord */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        soundEngine.playClick();
                        onPrevTrack?.();
                      }}
                      title="Previous song"
                      aria-label="Previous song"
                      data-testid="music-prev-track"
                      className="px-1.5 py-1 rounded-lg text-[11px] font-bold bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        onToggleMusic();
                      }}
                      aria-pressed={musicState.isPlaying}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        musicState.isPlaying
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {musicState.isPlaying ? 'Pause' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        soundEngine.playClick();
                        onNextTrack?.();
                      }}
                      title="Next song"
                      aria-label="Next song"
                      data-testid="music-next-track"
                      className="px-1.5 py-1 rounded-lg text-[11px] font-bold bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
                    >
                      ▶
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        onSkipMusic();
                      }}
                      title="Next chord progression"
                      aria-label="Next chord progression"
                      className="px-1.5 py-1 rounded-lg text-[10px] font-medium bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                    >
                      ↻
                    </button>
                  </div>
                  <span
                    className="font-mono text-[11px] font-semibold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-400/20 tabular-nums"
                    data-testid="jazz-chord"
                  >
                    {musicState.currentChord}
                  </span>
                </div>

                {/* Scrollable 16-Song Playlist (+ Auto Day-Cycle Mode) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-0.5 text-[9.5px] font-mono uppercase tracking-wider text-slate-400">
                    <span>Stations ({MUSIC_MOOD_OPTIONS.length - 1} Songs)</span>
                    <span className="text-amber-300/90">Scroll list</span>
                  </div>
                  <div
                    className="max-h-[168px] overflow-y-auto bg-slate-900/90 rounded-lg border border-white/10 p-1 flex flex-col gap-0.5"
                    role="group"
                    aria-label="Music playlist"
                    data-testid="music-playlist"
                    style={{ scrollbarWidth: 'thin' }}
                  >
                    {MUSIC_MOOD_OPTIONS.map((opt) => {
                      const active = musicState.mood === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          data-testid={`music-track-${opt.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.currentTarget.blur();
                            soundEngine.playClick();
                            onSelectMusicMood(opt.id);
                          }}
                          className={`px-2 py-1 text-left rounded-md cursor-pointer flex items-center justify-between gap-2 border ${
                            active
                              ? 'bg-amber-400/25 border-amber-400/70 text-amber-100 font-bold'
                              : 'border-transparent text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[10.5px] truncate">{active ? `▶ ${opt.label}` : opt.label}</div>
                            {opt.vibe && (
                              <div className={`text-[9px] truncate ${active ? 'text-amber-200/85' : 'text-slate-400'}`}>
                                {opt.vibe}
                              </div>
                            )}
                          </div>
                          {opt.bpm && (
                            <span className={`text-[9px] font-mono shrink-0 ${active ? 'text-amber-300 font-bold' : 'text-slate-500'}`}>
                              {opt.bpm} BPM
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Volume & Vinyl Crackle */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5 flex-1">
                    <span className="text-[10px] text-slate-400">Vol</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={musicState.volume}
                      aria-label="Music volume"
                      onChange={(e) => onMusicVolume(parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    aria-pressed={musicState.vinylCrackle}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onToggleVinyl();
                    }}
                    className={`px-2 py-0.5 text-[9.5px] font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      musicState.vinylCrackle
                        ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    Vinyl
                  </button>
                </div>

                <div className="flex justify-between items-center text-[9px] text-slate-500 pt-0.5 border-t border-white/10">
                  <span>{MUSIC_MOOD_OPTIONS.length - 1} Procedural Web Audio Tracks</span>
                  <span className="font-mono tabular-nums">{musicState.bpm} BPM</span>
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Workshop: Materials, Tax Rate & Crafting */}
          {showWorkshop && (
            <div
              className="w-full md:w-[308px] bg-slate-950/95 text-white rounded-2xl border border-sky-400/35 shadow-2xl overflow-hidden"
              role="region"
              aria-label="Workshop materials and taxes"
              data-testid="workshop-drawer"
            >
              <div className="bg-slate-900/95 px-3 py-2 border-b border-white/10 flex justify-between items-center">
                <div>
                  <div className="text-xs font-semibold text-sky-200 leading-tight">Materials & Economy</div>
                  <div className="text-[10px] text-slate-400 leading-tight">Craft supplies for Lv.2 & Lv.3 upgrades</div>
                </div>
                <MinBtn label="Minimize workshop" onClick={() => setShowWorkshop(false)} />
              </div>

              <div className="p-2.5 flex flex-col gap-2.5">
                {/* 6 Materials Stock & Daily Rate */}
                <div className="grid grid-cols-3 gap-1.5">
                  {MATERIAL_KEYS.map((key) => {
                    const meta = MATERIAL_META[key];
                    const rate = simulation.materialRate[key];
                    return (
                      <div
                        key={key}
                        className="bg-slate-900/90 rounded-lg border border-white/10 px-2 py-1.5 flex flex-col"
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: meta.color }}
                            aria-hidden="true"
                          />
                          <span className="text-[9.5px] font-medium text-slate-300 truncate">{meta.label}</span>
                        </div>
                        <div className="flex items-baseline justify-between mt-0.5 font-mono tabular-nums">
                          <span className="text-xs font-bold text-white" data-testid={`mat-${key}`}>
                            {materials[key]}
                          </span>
                          {rate > 0 && (
                            <span className="text-[9px] text-emerald-300">+{rate}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Tax Rate Slider (Laffer Curve) */}
                <div className="bg-slate-900/90 rounded-xl border border-white/10 px-2.5 py-2 flex flex-col gap-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-semibold text-slate-200">
                      Tax Rate: <span className="font-mono text-amber-300 tabular-nums">{taxRate}%</span>
                    </span>
                    <span className="font-mono text-emerald-300 tabular-nums">
                      +${simulation.taxIncome}/d
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={18}
                    step={1}
                    value={taxRate}
                    aria-label="City tax rate"
                    data-testid="tax-slider"
                    onChange={(e) => onTaxRateChange(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>3% Boom</span>
                    <span>8% Balanced</span>
                    <span>18% Steep</span>
                  </div>
                </div>

                {/* One-Click Crafting Recipes */}
                <div className="grid grid-cols-2 gap-1.5">
                  {CRAFTING_RECIPES.map((recipe) => {
                    const affordable = canCraftRecipe(recipe, stats.money, materials);
                    const meta = MATERIAL_META[recipe.output];
                    const inputsText = (Object.entries(recipe.inputs) as [MaterialType, number][])
                      .map(([m, q]) => `${q}${MATERIAL_META[m].short}`)
                      .join(' ');
                    return (
                      <button
                        key={recipe.id}
                        type="button"
                        disabled={!affordable}
                        data-testid={`craft-${recipe.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          onCraftRecipe(recipe);
                        }}
                        className={`text-left px-2 py-1.5 rounded-lg border transition-colors ${
                          affordable
                            ? 'bg-slate-900 hover:bg-slate-800 border-white/15 cursor-pointer'
                            : 'bg-slate-900/50 border-white/10 opacity-45 cursor-not-allowed'
                        }`}
                        title={recipe.description}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-semibold text-white truncate">{recipe.label}</span>
                          <span className="text-[9.5px] font-mono font-bold text-emerald-300 shrink-0 tabular-nums">
                            +{recipe.outputQty}{meta.short}
                          </span>
                        </div>
                        <div className="text-[9px] font-mono text-slate-400 mt-0.5 truncate tabular-nums">
                          ${recipe.moneyCost}{inputsText ? ` · ${inputsText}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Collapsible City Feed Drawer */}
          {showFeed && (
            <div className="w-full md:w-[278px] h-36 bg-slate-950/95 text-white rounded-2xl border border-white/15 shadow-2xl flex flex-col overflow-hidden">
              <div className="bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-200 border-b border-white/10 flex justify-between items-center">
                <span>City Feed</span>
                <MinBtn label="Minimize city feed" onClick={() => setShowFeed(false)} />
              </div>
              <div ref={newsRef} className="flex-1 overflow-y-auto p-2.5 space-y-2 text-[11px] leading-snug">
                {newsFeed.length === 0 && <p className="text-slate-500 text-center mt-6">No updates yet.</p>}
                {newsFeed.map((news) => (
                  <div
                    key={news.id}
                    className={`pb-1.5 border-b border-white/10 last:border-b-0 ${
                      news.type === 'positive'
                        ? 'text-emerald-300'
                        : news.type === 'negative'
                        ? 'text-rose-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {news.text}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom-right Compact Action Bar: City OS + Workshop + Jazz Player + City Feed */}
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {overlayMode !== 'none' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  soundEngine.playClick();
                  onClearOverlay();
                }}
                className="bg-amber-400/95 hover:bg-amber-300 text-slate-950 text-[11px] font-bold px-2.5 py-1.5 rounded-xl shadow-xl cursor-pointer whitespace-nowrap"
                title="Click to return to Normal map view"
                data-testid="overlay-active-pill"
              >
                {OVERLAY_OPTIONS.find((o) => o.id === overlayMode)?.label} ×
              </button>
            )}

            {!minUtilities && (
              <div
                className="flex flex-nowrap items-center gap-1.5 overflow-x-auto max-w-[min(90vw,560px)]"
                style={{ scrollbarWidth: 'thin' }}
              >
                {seasonLabel && (
                  <span
                    className="shrink-0 bg-slate-950/90 text-slate-200 border border-white/15 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-semibold shadow-xl whitespace-nowrap"
                    title="Current season & temperature"
                    data-testid="season-badge"
                  >
                    {seasonLabel} · {temperatureC ?? 18}°C
                  </span>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                    soundEngine.playClick();
                    onToggleDashboard();
                  }}
                  aria-expanded={showDashboard}
                  data-testid="city-os-toggle"
                  className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl border shadow-xl transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    showDashboard
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-slate-950/90 hover:bg-slate-900 text-sky-200 border-sky-400/35'
                  }`}
                >
                  <span>City OS</span>
                  {(alertCount + incidentCount) > 0 && !showDashboard && (
                    <span className={`text-[9.5px] font-mono font-bold px-1.5 rounded-full leading-tight ${incidentCount > 0 ? 'bg-rose-400 text-slate-950' : 'bg-amber-400 text-slate-950'}`}>
                      {alertCount + incidentCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                    soundEngine.playClick();
                    setShowWorkshop((v) => !v);
                  }}
                  aria-expanded={showWorkshop}
                  data-testid="workshop-toggle"
                  className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl border shadow-xl transition-colors whitespace-nowrap cursor-pointer ${
                    showWorkshop
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-slate-950/90 hover:bg-slate-900 text-sky-200 border-sky-400/35'
                  }`}
                >
                  Workshop
                </button>

                <div className="shrink-0 flex items-center bg-slate-950/90 rounded-xl border border-amber-400/30 shadow-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      onToggleMusic();
                    }}
                    aria-label={musicState.isPlaying ? 'Pause jazz music' : 'Play relaxing jazz music'}
                    title="Play / Pause adaptive jazz (M)"
                    className={`px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      musicState.isPlaying
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'text-amber-300 hover:bg-white/10'
                    }`}
                  >
                    {musicState.isPlaying ? '❚❚' : '♪'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      soundEngine.playClick();
                      setMinMusic((v) => !v);
                    }}
                    aria-expanded={!minMusic}
                    aria-label={minMusic ? 'Expand jazz radio controls' : 'Collapse jazz radio controls'}
                    data-testid="toggle-music-panel"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-100 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <EqualizerBars active={musicState.isPlaying} beatIndex={musicState.beatIndex} />
                    <span>{musicState.trackTitle}</span>
                    <span className="text-[10px] text-slate-400">{minMusic ? '▴' : '▾'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.currentTarget.blur();
                    soundEngine.playClick();
                    setShowFeed((v) => !v);
                  }}
                  aria-expanded={showFeed}
                  className="shrink-0 bg-slate-950/90 hover:bg-slate-900 text-slate-100 text-xs font-medium px-3 py-1.5 rounded-xl border border-white/15 shadow-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  {showFeed ? 'Hide Feed' : `Feed${newsFeed.length > 0 ? ` (${newsFeed.length})` : ''}`}
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="toggle-utilities-bar"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                soundEngine.playClick();
                setMinUtilities((v) => !v);
              }}
              aria-expanded={!minUtilities}
              title={minUtilities ? 'Expand utility bar' : 'Minimize utility bar'}
              className="shrink-0 bg-slate-950/90 hover:bg-slate-900 text-slate-200 border border-white/15 text-[11px] font-bold px-2.5 py-1.5 rounded-xl shadow-xl cursor-pointer whitespace-nowrap"
            >
              {minUtilities ? 'Tools ◂' : '−'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UIOverlay;