/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Floating Island Land Expansion & Asset Bible Condition/Maintenance Helpers.
 * Expands the playable island symmetrically (+2 tiles per tier, keeping the city centered)
 * and classifies 0..100 asset condition per the Complete City-Builder Asset Bible.
 */
import { BuildingType, Grid, TileData } from '../types';

export interface LandExpansionTier {
  size: number;
  tiles: number;
  addedTiles: number;
  cost: number;
  label: string;
}

export const LAND_EXPANSION_TIERS: LandExpansionTier[] = [
  { size: 15, tiles: 225, addedTiles: 0, cost: 0, label: 'Starter Isle' },
  { size: 17, tiles: 289, addedTiles: 64, cost: 1200, label: 'Outer Meadow' },
  { size: 19, tiles: 361, addedTiles: 72, cost: 2200, label: 'Sky Terrace' },
  { size: 21, tiles: 441, addedTiles: 80, cost: 3600, label: 'Grand Plateau' },
  { size: 23, tiles: 529, addedTiles: 88, cost: 5400, label: 'Cloud Expanse' },
  { size: 25, tiles: 625, addedTiles: 96, cost: 7800, label: 'Metro Continent' },
];

export const MAX_GRID_SIZE = LAND_EXPANSION_TIERS[LAND_EXPANSION_TIERS.length - 1].size;

export function getNextExpansionTier(currentSize: number): LandExpansionTier | null {
  return LAND_EXPANSION_TIERS.find((t) => t.size > currentSize) ?? null;
}

/**
 * Expands a square grid symmetrically by +2 rows and +2 columns (1-tile ring on every edge).
 * All existing buildings stay centered at (x + 1, y + 1).
 */
export function expandGridCentered(grid: Grid): Grid {
  const oldSize = grid.length;
  if (oldSize >= MAX_GRID_SIZE) return grid;
  const newSize = oldSize + 2;

  const next: Grid = Array.from({ length: newSize }, (_, y) =>
    Array.from({ length: newSize }, (_, x): TileData => ({
      x,
      y,
      buildingType: BuildingType.None,
      level: 1,
      condition: 100,
    }))
  );

  for (let y = 0; y < oldSize; y++) {
    for (let x = 0; x < oldSize; x++) {
      const tile = grid[y]?.[x];
      if (!tile) continue;
      next[y + 1][x + 1] = {
        ...tile,
        x: x + 1,
        y: y + 1,
      };
    }
  }

  return next;
}

export type ConditionBand =
  | 'Excellent'
  | 'Good'
  | 'Fair'
  | 'Worn'
  | 'Poor'
  | 'Critical'
  | 'Failed';

export interface ConditionEvaluation {
  band: ConditionBand;
  efficiencyPct: number;
  color: string;
  advice: string;
}

/**
 * Standard condition and maintenance table from the Complete City-Builder Asset Bible.
 */
export function evaluateAssetCondition(condition: number): ConditionEvaluation {
  const c = Math.max(0, Math.min(100, Math.round(condition)));
  if (c >= 90) {
    return { band: 'Excellent', efficiencyPct: 100, color: '#34d399', advice: '100% normal operation' };
  }
  if (c >= 75) {
    return { band: 'Good', efficiencyPct: 99, color: '#a3e635', advice: '98–100% operation' };
  }
  if (c >= 60) {
    return { band: 'Fair', efficiencyPct: 93, color: '#facc15', advice: 'Minor efficiency loss' };
  }
  if (c >= 40) {
    return { band: 'Worn', efficiencyPct: 84, color: '#fb923c', advice: 'Repairs advisable' };
  }
  if (c >= 20) {
    return { band: 'Poor', efficiencyPct: 68, color: '#f97316', advice: 'Breakdown risk rising' };
  }
  if (c >= 1) {
    return { band: 'Critical', efficiencyPct: 35, color: '#f43f5e', advice: 'Severe loss · failure likely' };
  }
  return { band: 'Failed', efficiencyPct: 0, color: '#ef4444', advice: 'Shut down until repaired' };
}
