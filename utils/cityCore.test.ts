/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, GRID_SIZE } from '../constants';
import { BuildingType, Grid, TileData } from '../types';
import { INITIAL_MATERIALS } from './simulation';
import {
  DEFAULT_TAX_RATES,
  SAVE_VERSION,
  TECH_TREE,
  appendHistoryPoint,
  canUnlockTech,
  computeCityIntelligence,
  computeDecayPerDay,
  computeRoadConnectivity,
  getEconomicCycle,
  getRepairCost,
  validateSaveData,
} from './cityCore';

function makeEmptyGrid(): Grid {
  const g: Grid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({ x, y, buildingType: BuildingType.None });
    }
    g.push(row);
  }
  return g;
}

test('computeRoadConnectivity links adjacent buildings and flags isolated ones', () => {
  const g = makeEmptyGrid();
  g[5][5].buildingType = BuildingType.Road;
  g[5][6].buildingType = BuildingType.Road;
  g[5][7].buildingType = BuildingType.Road;
  // Adjacent house -> connected
  g[4][6].buildingType = BuildingType.Residential;
  // Far isolated shop -> disconnected
  g[12][12].buildingType = BuildingType.Commercial;

  const { mainRoadSet, tileConnected } = computeRoadConnectivity(g);
  assert.equal(mainRoadSet.size, 3);
  assert.equal(tileConnected[4][6], true);
  assert.equal(tileConnected[12][12], false);
});

test('computeCityIntelligence calculates spatial land value, pollution, and diminishing returns', () => {
  const g = makeEmptyGrid();
  g[5][5].buildingType = BuildingType.Road;
  g[5][6].buildingType = BuildingType.Road;
  g[4][5].buildingType = BuildingType.Residential;
  g[4][6].buildingType = BuildingType.Sakura;
  g[10][10].buildingType = BuildingType.Industrial;
  g[10][11].buildingType = BuildingType.Road;

  const base = computeCityIntelligence({
    grid: g,
    configs: BUILDINGS,
    day: 5,
    population: 40,
    money: 1200,
    materials: INITIAL_MATERIALS,
    taxRates: DEFAULT_TAX_RATES,
    policies: [],
    unlockedTechs: [],
    debt: 0,
    weather: 'clear',
    worldEvent: null,
  });

  // House near sakura has higher land value & lower pollution than industrial tile
  const houseLv = base.tileMetrics[4][5].landValue;
  const indLv = base.tileMetrics[10][10].landValue;
  assert.ok(houseLv > indLv, `Expected house land value (${houseLv}) > industrial (${indLv})`);
  assert.ok(base.tileMetrics[10][10].pollution > base.tileMetrics[4][5].pollution);

  // Eco Standards policy significantly cuts pollution
  const eco = computeCityIntelligence({
    grid: g,
    configs: BUILDINGS,
    day: 5,
    population: 40,
    money: 1200,
    materials: INITIAL_MATERIALS,
    taxRates: DEFAULT_TAX_RATES,
    policies: ['eco_standards'],
    unlockedTechs: [],
    debt: 0,
    weather: 'clear',
    worldEvent: null,
  });
  assert.ok(eco.tileMetrics[10][10].pollution < base.tileMetrics[10][10].pollution);
});

test('building operational state machine flags decay, isolation, and missing materials', () => {
  const g = makeEmptyGrid();
  g[5][5].buildingType = BuildingType.Road;
  g[4][5] = { x: 5, y: 4, buildingType: BuildingType.Residential, condition: 15, builtDay: 1 };
  g[6][5] = { x: 5, y: 6, buildingType: BuildingType.Industrial, condition: 95, builtDay: 1 };
  g[12][12] = { x: 12, y: 12, buildingType: BuildingType.Commercial, condition: 95, builtDay: 1 };

  const report = computeCityIntelligence({
    grid: g,
    configs: BUILDINGS,
    day: 20,
    population: 30,
    money: 800,
    materials: { wood: 0, stone: 0, steel: 0, glass: 0, goods: 0, coffee: 0, food: 0 },
    taxRates: DEFAULT_TAX_RATES,
    policies: [],
    unlockedTechs: [],
    debt: 1000,
    weather: 'rain',
    worldEvent: null,
  });

  const house = report.buildings.find((b) => b.x === 5 && b.y === 4)!;
  const factory = report.buildings.find((b) => b.x === 5 && b.y === 6)!;
  const shop = report.buildings.find((b) => b.x === 12 && b.y === 12)!;

  assert.equal(house.status, 'abandoned');
  assert.equal(factory.status, 'temporarily_closed');
  assert.equal(shop.status, 'partially_operational');
  assert.ok(report.budget.debtInterest > 0);
  assert.ok(report.alerts.length >= 2);
});

test('decay and repair costs respond to weather, tech, and deficit', () => {
  const tile: TileData = { x: 2, y: 2, buildingType: BuildingType.Industrial, condition: 60, level: 2 };
  const clearDecay = computeDecayPerDay(tile, 'clear', 20, []);
  const rainDecay = computeDecayPerDay(tile, 'rain', 20, []);
  const protectedDecay = computeDecayPerDay(tile, 'rain', 20, ['fire_proofing']);
  assert.ok(rainDecay > clearDecay);
  assert.ok(protectedDecay < rainDecay);

  const repair = getRepairCost(tile);
  assert.ok(repair.money > 0);
  assert.ok(repair.stone >= 1);
  assert.equal(getRepairCost({ ...tile, condition: 100 }).money, 0);
});

test('tech tree enforces prerequisites and affordability', () => {
  const solar = TECH_TREE.find((t) => t.id === 'solar_roofs')!;
  const leanMfg = TECH_TREE.find((t) => t.id === 'lean_mfg')!;

  assert.equal(canUnlockTech(leanMfg, [], 1000, INITIAL_MATERIALS), false);
  assert.equal(canUnlockTech(solar, [], 100, INITIAL_MATERIALS), false);
  assert.equal(canUnlockTech(solar, [], 1000, INITIAL_MATERIALS), true);
  assert.equal(canUnlockTech(leanMfg, ['solar_roofs'], 1000, INITIAL_MATERIALS), true);
});

test('economic cycle transitions cleanly and save validator rejects corrupt payloads', () => {
  assert.equal(getEconomicCycle(1).cycle, 'expansion');
  assert.equal(getEconomicCycle(16).cycle, 'boom');
  assert.equal(getEconomicCycle(45).cycle, 'recession');

  assert.equal(validateSaveData(null), false);
  assert.equal(validateSaveData({ version: 1 }), false);
  const valid = {
    version: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    name: 'Test',
    grid: makeEmptyGrid(),
    stats: { money: 1000, population: 50, day: 5 },
    materials: INITIAL_MATERIALS,
    taxRates: DEFAULT_TAX_RATES,
    policies: [],
    unlockedTechs: [],
    debt: 0,
    history: [],
    displayHour: 8,
    weather: 'clear',
  };
  assert.equal(validateSaveData(valid), true);

  let hist = appendHistoryPoint([], { day: 1, money: 1000, population: 10, happiness: 90, income: 100, expenses: 20, landValue: 50, pollution: 5, powerRatio: 1, waterRatio: 1 });
  hist = appendHistoryPoint(hist, { day: 1, money: 1050, population: 12, happiness: 91, income: 110, expenses: 20, landValue: 51, pollution: 5, powerRatio: 1, waterRatio: 1 });
  assert.equal(hist.length, 1);
  assert.equal(hist[0].money, 1050);
});
