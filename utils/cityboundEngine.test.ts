/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import {
  ARCHITECTURAL_RECIPES,
  assignBuildingRecipe,
  buildLaneGraph,
  computeBlueprintImpact,
  computeCityboundReport,
  findLaneRouteAStar,
  scoreTradePartner,
  solveIdmSegmentMetrics,
  stepIdmAcceleration,
} from './cityboundEngine';
import { SAVE_VERSION, validateSaveData } from './cityCore';

function makeGrid(size: number): Grid {
  const g: Grid = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      row.push({ x, y, buildingType: BuildingType.None, level: 1, variant: 0 });
    }
    g.push(row);
  }
  return g;
}

test('IDM acceleration accelerates in free flow and brakes sharply when gap is tight', () => {
  const freeAccel = stepIdmAcceleration({
    currentSpeedMs: 4,
    desiredSpeedMs: 14,
    gapMeters: 40,
    approachingSpeedMs: 0,
  });
  assert.ok(freeAccel > 0.5, `Expected positive free-flow accel, got ${freeAccel}`);

  const brakeAccel = stepIdmAcceleration({
    currentSpeedMs: 12,
    desiredSpeedMs: 14,
    gapMeters: 3.5,
    approachingSpeedMs: 6,
  });
  assert.ok(brakeAccel < -1.5, `Expected strong braking accel, got ${brakeAccel}`);

  const calm = solveIdmSegmentMetrics(46, 0, false);
  const jammed = solveIdmSegmentMetrics(46, 5, true);
  assert.ok(calm.speedKph > jammed.speedKph);
  assert.ok(jammed.congestion > calm.congestion);
});

test('Lane graph detects intersections and A* routes around heavily congested detours', () => {
  const grid = makeGrid(6);
  // Top direct road y=1, x=0..5 (creates true 3-way intersections at x=1 and x=4)
  for (let x = 0; x <= 5; x++) grid[1][x].buildingType = BuildingType.Road;
  // Alternative southern detour y=3, x=1..4 connected at x=1 and x=4
  grid[2][1].buildingType = BuildingType.Road;
  grid[2][4].buildingType = BuildingType.Road;
  for (let x = 1; x <= 4; x++) grid[3][x].buildingType = BuildingType.Road;

  const traffic = Array.from({ length: 6 }, () => Array(6).fill(0));
  // Heavy jam on top middle tiles
  traffic[1][2] = 1.0;
  traffic[1][3] = 1.0;

  const { lanes, byCoord, intersectionCount } = buildLaneGraph(grid, traffic, 8.5);
  assert.ok(lanes.length >= 16);
  assert.ok(intersectionCount >= 2, 'Junctions at (1,1) and (4,1) should be intersections');

  const route = findLaneRouteAStar(grid, byCoord, { x: 1, y: 1 }, { x: 4, y: 1 });
  assert.ok(route.path.length >= 4);
  assert.ok(route.travelTimeMin > 0);
  // Router should prefer the uncongested southern loop (y=3)
  const usedDetour = route.path.some((p) => p.y === 3);
  assert.ok(usedDetour, `Expected A* to dodge jam via y=3, got ${JSON.stringify(route.path)}`);
});

test('Trade partner scoring rewards lower price and shorter route time', () => {
  const baseSupplier = {
    id: 'b1',
    label: 'Shop A',
    kind: BuildingType.Commercial,
    tileKey: '1,1',
    x: 1,
    y: 1,
    staff: 4,
    maxStaff: 6,
    wageRate: 30,
    priceMult: 1.0,
    cash: 500,
    stock: 18,
    maxStock: 20,
    outputResource: 'goods' as const,
    inputResource: 'materials' as const,
    profitMargin: 0.2,
    recipeId: 'glass_atrium',
  };
  const nearCheap = scoreTradePartner(40, { supplier: baseSupplier, routeTimeMin: 2, routeSteps: 2 });
  const farPricey = scoreTradePartner(40, {
    supplier: { ...baseSupplier, priceMult: 1.45, stock: 3 },
    routeTimeMin: 14,
    routeSteps: 10,
  });
  assert.ok(nearCheap.utilityScore > farPricey.utilityScore);
});

test('Architectural recipes are deterministic and blueprint impact checks affordability', () => {
  const r1 = assignBuildingRecipe(BuildingType.Residential, 4, 5);
  const r2 = assignBuildingRecipe(BuildingType.Residential, 4, 5);
  assert.equal(r1.id, r2.id);
  assert.ok(ARCHITECTURAL_RECIPES.length >= 5);

  const grid = makeGrid(6);
  grid[2][2].buildingType = BuildingType.Road;
  const impact = computeBlueprintImpact(
    [
      { id: 'bp1', x: 2, y: 1, buildingType: BuildingType.Residential, costMoney: 100, costMaterials: { wood: 10 }, createdAt: 1 },
      { id: 'bp2', x: 3, y: 2, buildingType: BuildingType.Windmill, costMoney: 250, costMaterials: { steel: 5 }, createdAt: 2 },
    ],
    grid,
    500,
    { wood: 20, stone: 0, steel: 2, glass: 0, goods: 0, coffee: 0, food: 0 }
  );
  assert.equal(impact.count, 2);
  assert.equal(impact.totalMoney, 350);
  assert.equal(impact.roadConnectedCount, 2);
  assert.equal(impact.affordableMoney, true);
  assert.equal(impact.affordableMaterials, false); // only 2 steel < 5
  assert.ok(impact.populationDelta > 0);
  assert.ok(impact.powerDelta > 0);
});

test('computeCityboundReport emits actors, contracts, markets, trips, and messages', () => {
  const grid = makeGrid(7);
  for (let x = 1; x <= 5; x++) grid[3][x].buildingType = BuildingType.Road;
  grid[2][1].buildingType = BuildingType.Residential;
  grid[2][2].buildingType = BuildingType.Residential;
  grid[2][3].buildingType = BuildingType.Commercial;
  grid[4][2].buildingType = BuildingType.Farm;
  grid[4][4].buildingType = BuildingType.Industrial;
  grid[2][4].buildingType = BuildingType.Cafe;

  const report = computeCityboundReport({
    grid,
    day: 4,
    displayHour: 9,
    happiness: 84,
  });

  assert.equal(report.families.length, 2);
  assert.ok(report.businesses.length >= 4);
  assert.ok(report.contracts.length >= 2);
  assert.ok(report.trips.length >= 2);
  assert.ok(report.messages.length >= 2);
  assert.equal(report.markets.length, 7);
  assert.ok(report.summary.laneCount >= 8);
});

test('Save validator accepts both v2 legacy saves and v3 saves with grandState', () => {
  assert.equal(SAVE_VERSION, 3);
  const baseSave = {
    savedAt: new Date().toISOString(),
    name: 'Test City',
    grid: makeGrid(4),
    stats: { money: 1000, population: 120, day: 5, happiness: 80 },
    materials: { wood: 10, stone: 10, steel: 5, glass: 2, goods: 5, coffee: 0, food: 8 },
    taxRates: { residential: 9, commercial: 9, industrial: 9 },
    policies: [],
    unlockedTechs: [],
    debt: 0,
    history: [],
    displayHour: 9,
    weather: 'sunny',
  };
  assert.equal(validateSaveData({ ...baseSave, version: 2 }), true);
  assert.equal(
    validateSaveData({
      ...baseSave,
      version: 3,
      grandState: {
        playMode: 'sandbox',
        activeScenario: 'meadow',
        unlockedTechNodes: ['energy_solar'],
        signedTradePacts: ['cloudport'],
        activeFestival: null,
        claimedMissions: [],
        districtOrdinances: {},
        rentCapMultiplier: 1.0,
        blueprints: [],
      },
    }),
    true
  );
  assert.equal(validateSaveData({ ...baseSave, version: 99 }), false);
});
