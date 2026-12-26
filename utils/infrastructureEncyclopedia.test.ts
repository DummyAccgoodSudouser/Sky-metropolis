/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import {
  ARCHITECTURAL_SKINS,
  ENCYCLOPEDIA_ASSETS,
  INFRA_CATEGORIES,
  INFRA_TIERS,
  QUALITY_TIERS,
  compareEncyclopediaAssets,
  computeEncyclopediaReport,
  evaluateBuildingDependencies,
  getAssetById,
  getCategoryHierarchy,
  resolveTileQuality,
  resolveTileSkin,
} from './infrastructureEncyclopedia';

function makeEmptyGrid(size = 8): Grid {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ({ x, y, buildingType: BuildingType.None, level: 1 }))
  );
}

test('encyclopedia covers all 14 categories, 6 tiers, 19 skins, 5 quality tiers, and 130+ assets', () => {
  assert.equal(INFRA_CATEGORIES.length, 14);
  assert.equal(INFRA_TIERS.length, 6);
  assert.equal(ARCHITECTURAL_SKINS.length, 19);
  assert.equal(QUALITY_TIERS.length, 5);
  assert.ok(ENCYCLOPEDIA_ASSETS.length >= 130, `Expected >= 130 assets, got ${ENCYCLOPEDIA_ASSETS.length}`);
  const covered = new Set(ENCYCLOPEDIA_ASSETS.map((a) => a.category));
  assert.equal(covered.size, 14, 'Every category must have at least one asset');
});

test('every asset has nested subGroup, subSubGroup, designArchetype and resolves via getAssetById', () => {
  const archetypes = new Set<string>();
  for (const a of ENCYCLOPEDIA_ASSETS) {
    assert.ok(a.subGroup.trim().length > 0, `Missing subGroup on ${a.id}`);
    assert.ok(a.subSubGroup.trim().length > 0, `Missing subSubGroup on ${a.id}`);
    assert.ok(a.designArchetype.trim().length > 0, `Missing designArchetype on ${a.id}`);
    assert.equal(getAssetById(a.id)?.name, a.name);
    archetypes.add(a.designArchetype);
  }
  assert.ok(archetypes.size >= 30, `Expected >= 30 distinct 3D archetypes, got ${archetypes.size}`);
  const energyTree = getCategoryHierarchy('energy');
  assert.ok(energyTree.length >= 4, 'Energy must have multiple sub-groups');
  assert.ok(energyTree.every((sg) => sg.subSubGroups.length >= 1));
  const transportTree = getCategoryHierarchy('transport');
  assert.ok(transportTree.length >= 3, 'Transport must have multiple sub-groups');
});

test('visual skin and quality are independent of operational capacity', () => {
  const grid = makeEmptyGrid(6);
  grid[2][2].buildingType = BuildingType.Hospital;
  grid[2][3].buildingType = BuildingType.Road;

  const plainRep = evaluateBuildingDependencies(
    { ...grid[2][2], skin: 'traditional', visualQuality: 'plain', infraTier: 2 },
    grid,
    1,
    1
  );
  const luxRep = evaluateBuildingDependencies(
    { ...grid[2][2], skin: 'cyberpunk', visualQuality: 'futuristic', infraTier: 2 },
    grid,
    1,
    1
  );
  assert.equal(plainRep.operationalPct, luxRep.operationalPct);
  assert.equal(plainRep.tier, luxRep.tier);
  assert.ok(luxRep.quality.prestigeScore > plainRep.quality.prestigeScore);
  assert.equal(resolveTileSkin({ ...grid[2][2], skin: 'japanese' }).id, 'japanese');
  assert.equal(resolveTileQuality({ level: 1, visualQuality: 'iconic' }).id, 'iconic');
});

test('dependency evaluator diagnoses isolated roads, power shortages, and wear', () => {
  const grid = makeEmptyGrid(6);
  grid[2][2] = { x: 2, y: 2, buildingType: BuildingType.Hospital, level: 1, condition: 40 };
  const isolated = evaluateBuildingDependencies(grid[2][2], grid, 0.5, 0.9);
  assert.equal(isolated.failureRisk, 'High');
  assert.equal(isolated.underConstructionLook, true);
  assert.ok(isolated.bottleneckReason.toLowerCase().includes('road'));
  assert.ok(isolated.operationalPct < 50);
});

test('comparison helper and empty-grid report behave safely', () => {
  const cmp = compareEncyclopediaAssets(ENCYCLOPEDIA_ASSETS[0], ENCYCLOPEDIA_ASSETS[6]);
  assert.ok(cmp.costDelta > 0);
  assert.ok(cmp.capacityDelta > 0);

  const emptyReport = computeEncyclopediaReport(makeEmptyGrid(6), 1, 1);
  assert.equal(emptyReport.bottlenecks.length, 0);
  assert.equal(emptyReport.avgOperationalPct, 100);
  assert.equal(emptyReport.categories.length, 14);
});
