/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import { BUILDINGS } from '../constants';
import { countAllSubtypes, getBuildingSubtype } from './subtypes';
import { computeCitySimulation, INITIAL_MATERIALS } from './simulation';
import { computeCityIntelligence, DEFAULT_TAX_RATES } from './cityCore';
import { computeWorldSystems } from './worldSystems';
import { computeGrandSystems } from './grandSystems';
import { computeCityboundReport } from './cityboundEngine';

function makeEmptyGrid(size = 12): Grid {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ({
      x,
      y,
      buildingType: BuildingType.None,
      level: 1,
      variant: 0,
    }))
  );
}

test('subtypes pack provides 50+ distinct deterministic building subtypes', () => {
  const total = countAllSubtypes();
  assert.ok(total >= 50, `Expected >= 50 subtypes, got ${total}`);
  const s1 = getBuildingSubtype(BuildingType.Cafe, 4, 6);
  const s2 = getBuildingSubtype(BuildingType.Cafe, 4, 6);
  assert.equal(s1.id, s2.id);
  assert.ok(s1.name.length > 0);
  assert.ok(s1.signatureFeature.length > 0);
});

test('all simulation engines handle a completely cleared empty island without throwing', () => {
  const grid = makeEmptyGrid(12);
  const sim = computeCitySimulation(grid, BUILDINGS, 0, 9, INITIAL_MATERIALS, {
    taxRates: DEFAULT_TAX_RATES,
    policies: [],
    unlockedTechs: [],
  });
  assert.ok(Number.isFinite(sim.happiness));

  const intel = computeCityIntelligence({
    grid,
    configs: BUILDINGS,
    day: 5,
    population: 0,
    money: 1000,
    weather: 'clear',
    materials: INITIAL_MATERIALS,
    taxRates: DEFAULT_TAX_RATES,
    policies: [],
    unlockedTechs: [],
    debt: 0,
    worldEvent: null,
  });
  assert.equal(intel.buildings.length, 0);

  const world = computeWorldSystems({
    grid,
    day: 5,
    displayHour: 9,
    population: 0,
    materials: INITIAL_MATERIALS,
    policies: [],
    unlockedTechs: [],
    weather: 'clear',
    avgPollution: 0,
  });
  assert.equal(world.busRoute.length, 0);
  assert.ok(Array.isArray(world.cohorts));

  const grand = computeGrandSystems({
    intelligence: intel,
    worldSystems: world,
    population: 0,
    money: 1000,
    happiness: sim.happiness,
    rentControlFactor: 1,
    districtOrdinances: {},
    activeFestival: null,
    activeTradePacts: [],
    unlockedTechNodes: [],
    claimedMissionIds: [],
  });
  assert.ok(Array.isArray(grand.missions));

  const cb = computeCityboundReport({
    grid,
    trafficGrid: world.trafficGrid,
    day: 5,
    displayHour: 9,
    happiness: sim.happiness,
  });
  assert.equal(cb.families.length, 0);
  assert.equal(cb.businesses.length, 0);
  assert.equal(cb.lanes.length, 0);
  assert.equal(cb.trips.length, 0);
});
