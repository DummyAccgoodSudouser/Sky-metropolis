/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS } from '../constants';
import { INITIAL_MATERIALS } from './simulation';
import { DEFAULT_TAX_RATES, computeCityIntelligence } from './cityCore';
import { computeWorldSystems } from './worldSystems';
import {
  FESTIVAL_CATALOG,
  REGIONAL_CITIES,
  SCENARIO_PRESETS,
  TECH_GRAPH,
  buildScenarioGrid,
  canUnlockTechNode,
  computeCityRank,
  computeGrandSystems,
  computeOrdinanceEffects,
} from './grandSystems';

test('buildScenarioGrid creates distinct populated layouts for all 5 scenarios', () => {
  assert.equal(SCENARIO_PRESETS.length, 5);
  const meadow = buildScenarioGrid('meadow');
  const recovery = buildScenarioGrid('recovery');
  const count = (g: typeof meadow) =>
    g.flat().filter((t) => t.buildingType !== 'None').length;
  assert.ok(count(meadow) >= 20);
  assert.ok(count(recovery) >= 18);
  const damaged = recovery.flat().filter((t) => (t.condition ?? 100) < 70).length;
  assert.ok(damaged >= 4, 'Recovery scenario should include aging buildings');
});

test('TECH_GRAPH enforces prerequisites across 12 branches', () => {
  const branches = new Set(TECH_GRAPH.map((t) => t.branch));
  assert.equal(branches.size, 12);
  const fusion = TECH_GRAPH.find((t) => t.id === 'fusion_micro')!;
  const solar = TECH_GRAPH.find((t) => t.id === 'solar_roofs')!;
  assert.equal(canUnlockTechNode(fusion, [], 9999, INITIAL_MATERIALS), false);
  assert.equal(canUnlockTechNode(solar, [], 9999, INITIAL_MATERIALS), true);
  assert.equal(canUnlockTechNode(solar, ['solar_roofs'], 9999, INITIAL_MATERIALS), false);
});

test('computeOrdinanceEffects aggregates localized district policy modifiers', () => {
  const fx = computeOrdinanceEffects({
    northgate: ['eco_ward', 'night_market'],
    foundry: ['low_emissions'],
  });
  assert.ok(fx.incomeDelta > 0);
  assert.ok(fx.pollutionDelta < 0);
  assert.ok(fx.dailyCost > 0);
});

test('computeGrandSystems produces housing, corps, tourism, missions, and causal graph', () => {
  const grid = buildScenarioGrid('port');
  const intel = computeCityIntelligence({
    grid,
    configs: BUILDINGS,
    day: 8,
    population: 180,
    money: 1500,
    materials: INITIAL_MATERIALS,
    taxRates: DEFAULT_TAX_RATES,
    policies: [],
    unlockedTechs: [],
    debt: 0,
    weather: 'clear',
    worldEvent: null,
  });
  const world = computeWorldSystems({
    grid,
    day: 8,
    displayHour: 14,
    population: 180,
    materials: INITIAL_MATERIALS,
    policies: [],
    unlockedTechs: [],
    weather: 'clear',
    avgPollution: intel.avgPollution,
  });
  const grand = computeGrandSystems({
    intelligence: intel,
    worldSystems: world,
    population: 180,
    money: 1500,
    happiness: 80,
    rentControlFactor: 1.0,
    districtOrdinances: { northgate: ['eco_ward'] },
    activeFestival: {
      id: FESTIVAL_CATALOG[0].id,
      name: FESTIVAL_CATALOG[0].name,
      category: FESTIVAL_CATALOG[0].category,
      daysRemaining: 4,
      visitorBoost: FESTIVAL_CATALOG[0].visitorBoost,
      dailyRevenue: FESTIVAL_CATALOG[0].dailyRevenue,
      happinessBoost: FESTIVAL_CATALOG[0].happinessBoost,
      trafficImpact: FESTIVAL_CATALOG[0].trafficImpact,
    },
    activeTradePacts: [REGIONAL_CITIES[0].id, REGIONAL_CITIES[1].id],
    unlockedTechNodes: ['solar_roofs'],
    claimedMissionIds: [],
  });

  assert.equal(grand.housingSegments.length, 6);
  assert.ok(grand.corporations.length >= 4);
  assert.ok(grand.tourism.eventVisitors > 0);
  assert.ok(grand.missions.length >= 8);
  assert.ok(grand.causalNodes.length >= 10);
  assert.ok(grand.causalEdges.length >= 15);
  assert.ok(computeCityRank(500, 85, 5).rank.length > 0);
});
