/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import {
  computeMarketCommodities,
  computeRoadServiceField,
  computeTrafficField,
  computeWorldSystems,
  diffuseGrid,
  getSeasonState,
  maybeSpawnIncident,
  resolveActivityForHour,
} from './worldSystems';

function createBlankGrid(size = 8): Grid {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ({ x, y, buildingType: BuildingType.None }))
  );
}

test('getSeasonState cycles cleanly through spring, summer, autumn, winter', () => {
  assert.equal(getSeasonState(1, 'clear').season, 'spring');
  assert.equal(getSeasonState(16, 'clear').season, 'summer');
  assert.equal(getSeasonState(31, 'clear').season, 'autumn');
  assert.equal(getSeasonState(46, 'snow').season, 'winter');
  assert.ok(getSeasonState(35, 'clear').farmMod > getSeasonState(50, 'snow').farmMod);
  assert.ok(getSeasonState(50, 'snow').powerMod > getSeasonState(5, 'clear').powerMod);
});

test('computeRoadServiceField propagates along roads and stops at disconnected areas', () => {
  const g = createBlankGrid(8);
  g[2][1].buildingType = BuildingType.FireStation;
  g[2][2].buildingType = BuildingType.Road;
  g[2][3].buildingType = BuildingType.Road;
  g[2][4].buildingType = BuildingType.Road;
  g[1][4].buildingType = BuildingType.Residential; // connected via road
  g[7][7].buildingType = BuildingType.Residential; // completely isolated

  const field = computeRoadServiceField(g, [BuildingType.FireStation], 8);
  assert.ok(field[1][4] > 35, `Expected connected house coverage > 35, got ${field[1][4]}`);
  assert.equal(field[7][7], 0, 'Isolated house should have zero road-network service coverage');
});

test('computeTrafficField loads active road commutes and transit policy lowers congestion', () => {
  const g = createBlankGrid(8);
  g[3][1].buildingType = BuildingType.Residential;
  g[3][2].buildingType = BuildingType.Road;
  g[3][3].buildingType = BuildingType.Road;
  g[3][4].buildingType = BuildingType.Road;
  g[3][5].buildingType = BuildingType.Commercial;
  g[2][3].buildingType = BuildingType.BusHub;

  const transit = computeRoadServiceField(g, [BuildingType.BusHub], 8);
  const base = computeTrafficField(g, transit, [], []);
  const policyBoost = computeTrafficField(g, transit, ['free_transit'], ['smart_traffic']);

  assert.ok(base.trafficGrid[3][3] > 0, 'Road connecting house & shop should show traffic');
  assert.ok(policyBoost.avgTraffic < base.avgTraffic, 'Free transit + smart signals must reduce traffic');
  assert.ok(base.busRoute.length >= 3, 'Bus route should trace connected road nodes');
});

test('diffuseGrid smooths point sources cleanly across neighbors', () => {
  const src = [
    [0, 0, 0],
    [0, 100, 0],
    [0, 0, 0],
  ];
  const out = diffuseGrid(src, 1);
  assert.ok(out[1][1] < 100 && out[1][1] > 20);
  assert.ok(out[0][1] > 0);
});

test('resolveActivityForHour advances citizens cleanly through daily schedule', () => {
  assert.equal(resolveActivityForHour(2, 'Working Families').activity, 'sleeping');
  assert.equal(resolveActivityForHour(8, 'Working Families').activity, 'commuting_work');
  assert.equal(resolveActivityForHour(10.5, 'Students & Youth').activity, 'school');
  assert.equal(resolveActivityForHour(12.5, 'Foundry Engineers').activity, 'lunch_break');
  assert.equal(resolveActivityForHour(18, 'Cafe & Retail Staff').activity, 'shopping');
  assert.equal(resolveActivityForHour(20, 'Seniors & Artists').activity, 'leisure');
});

test('computeMarketCommodities reflects scarcity and warehouse capacity scales', () => {
  const scarceMats = { wood: 0, stone: 0, steel: 0, glass: 0, goods: 0, coffee: 0, food: 0 };
  const surplusMats = { wood: 40, stone: 40, steel: 40, glass: 40, goods: 40, coffee: 40, food: 40 };

  const scarceMarket = computeMarketCommodities(scarceMats, 200, 0, 0, 0, 1, 1, 0, 1.0);
  const surplusMarket = computeMarketCommodities(surplusMats, 200, 5, 3, 4, 2, 2, 2, 1.2);

  const foodScarce = scarceMarket.find((m) => m.material === 'food')!;
  const foodSurplus = surplusMarket.find((m) => m.material === 'food')!;
  assert.ok(foodScarce.price > foodSurplus.price, 'Scarce food should cost more than surplus food');
  assert.equal(foodScarce.scarcity, 'scarce');
  assert.equal(foodSurplus.scarcity, 'surplus');
});

test('computeWorldSystems integrates cohorts, sewage, food security, and incidents', () => {
  const g = createBlankGrid(8);
  g[2][2].buildingType = BuildingType.Road;
  g[2][3].buildingType = BuildingType.Road;
  g[2][4].buildingType = BuildingType.Road;
  g[1][2].buildingType = BuildingType.Residential;
  g[1][3].buildingType = BuildingType.School;
  g[1][4].buildingType = BuildingType.Hospital;
  g[3][2].buildingType = BuildingType.Farm;
  g[3][3].buildingType = BuildingType.WaterPlant;
  g[3][4].buildingType = BuildingType.Warehouse;

  const mats = { wood: 10, stone: 10, steel: 10, glass: 10, goods: 10, coffee: 10, food: 12 };
  const report = computeWorldSystems({
    grid: g,
    day: 10,
    displayHour: 10.5,
    population: 120,
    materials: mats,
    policies: [],
    unlockedTechs: [],
    weather: 'rain',
    avgPollution: 18,
  });

  assert.equal(report.cohorts.length, 5);
  assert.ok(report.serviceSummary.education > 40);
  assert.ok(report.serviceSummary.health > 40);
  assert.ok(report.serviceSummary.sewageSupply > report.serviceSummary.sewageDemand);
  assert.ok(report.serviceSummary.storageCapacity > 200);

  const inc = maybeSpawnIncident(9, g, { fire: 20, avgTraffic: 20, epidemicRisk: 10, stormwaterRisk: 20 }, null);
  assert.ok(inc && inc.type === 'fire');
});
