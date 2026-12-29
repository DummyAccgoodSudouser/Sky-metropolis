/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import {
  LAND_EXPANSION_TIERS,
  MAX_GRID_SIZE,
  evaluateAssetCondition,
  expandGridCentered,
  getNextExpansionTier,
} from './landExpansion';

function makeGrid(size: number): Grid {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ({ x, y, buildingType: BuildingType.None, level: 1 }))
  );
}

test('expandGridCentered expands symmetrically by +2 and shifts existing buildings by (+1, +1)', () => {
  const g = makeGrid(15);
  g[7][7] = { x: 7, y: 7, buildingType: BuildingType.Tower, level: 3, assetId: 'rg_spaceport' };
  const expanded = expandGridCentered(g);
  assert.equal(expanded.length, 17);
  assert.equal(expanded[0].length, 17);
  assert.equal(expanded[8][8].buildingType, BuildingType.Tower);
  assert.equal(expanded[8][8].x, 8);
  assert.equal(expanded[8][8].y, 8);
  assert.equal(expanded[8][8].assetId, 'rg_spaceport');
  assert.equal(expanded[0][0].buildingType, BuildingType.None);
  assert.equal(expanded[16][16].buildingType, BuildingType.None);
});

test('expansion tiers increase monotonically and respect MAX_GRID_SIZE', () => {
  for (let i = 1; i < LAND_EXPANSION_TIERS.length; i++) {
    assert.ok(LAND_EXPANSION_TIERS[i].size > LAND_EXPANSION_TIERS[i - 1].size);
    assert.ok(LAND_EXPANSION_TIERS[i].cost > LAND_EXPANSION_TIERS[i - 1].cost);
  }
  assert.equal(getNextExpansionTier(15)?.size, 17);
  assert.equal(getNextExpansionTier(MAX_GRID_SIZE), null);
  const capped = expandGridCentered(makeGrid(MAX_GRID_SIZE));
  assert.equal(capped.length, MAX_GRID_SIZE);
});

test('evaluateAssetCondition matches Asset Bible bands', () => {
  assert.equal(evaluateAssetCondition(95).band, 'Excellent');
  assert.equal(evaluateAssetCondition(80).band, 'Good');
  assert.equal(evaluateAssetCondition(65).band, 'Fair');
  assert.equal(evaluateAssetCondition(50).band, 'Worn');
  assert.equal(evaluateAssetCondition(30).band, 'Poor');
  assert.equal(evaluateAssetCondition(10).band, 'Critical');
  assert.equal(evaluateAssetCondition(0).band, 'Failed');
  assert.equal(evaluateAssetCondition(0).efficiencyPct, 0);
});
