/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import { BUILDINGS } from '../constants';
import {
  CRAFTING_RECIPES,
  INITIAL_MATERIALS,
  applyCraftingRecipe,
  canAffordUpgrade,
  computeCitySimulation,
  getLevelMultiplier,
  getUpgradeCost,
} from './simulation';

function makeGrid(types: BuildingType[]): Grid {
  return [
    types.map((t, x) => ({ x, y: 0, buildingType: t, level: 1 })),
  ];
}

test('getLevelMultiplier scales output smoothly across levels 1 to 3', () => {
  assert.equal(getLevelMultiplier(1), 1);
  assert.ok(getLevelMultiplier(2) > getLevelMultiplier(1));
  assert.ok(getLevelMultiplier(3) > getLevelMultiplier(2));
  assert.equal(getLevelMultiplier(99), getLevelMultiplier(3));
});

test('getUpgradeCost returns materials + money and caps at level 3', () => {
  const c1 = getUpgradeCost(BuildingType.Commercial, 1);
  const c2 = getUpgradeCost(BuildingType.Commercial, 2);
  const c3 = getUpgradeCost(BuildingType.Commercial, 3);
  assert.ok(c1 && c1.money > 0 && Object.keys(c1.materials).length > 0);
  assert.ok(c2 && c2.money > c1.money);
  assert.equal(c3, null);
  assert.equal(getUpgradeCost(BuildingType.Road, 1), null);
});

test('applyCraftingRecipe deducts inputs and awards crafted material output', () => {
  const steelRecipe = CRAFTING_RECIPES.find((r) => r.id === 'smelt_steel')!;
  const res = applyCraftingRecipe(steelRecipe, 200, INITIAL_MATERIALS);
  assert.ok(res !== null);
  assert.equal(res.money, 200 - steelRecipe.moneyCost);
  assert.equal(res.materials.steel, INITIAL_MATERIALS.steel + steelRecipe.outputQty);
  assert.equal(res.materials.wood, INITIAL_MATERIALS.wood - (steelRecipe.inputs.wood || 0));

  const broke = applyCraftingRecipe(steelRecipe, 0, INITIAL_MATERIALS);
  assert.equal(broke, null);
});

test('canAffordUpgrade rejects when treasury or required materials are missing', () => {
  const cost = getUpgradeCost(BuildingType.Tower, 1)!;
  assert.equal(canAffordUpgrade(cost, 1000, INITIAL_MATERIALS), true);
  assert.equal(canAffordUpgrade(cost, 10, INITIAL_MATERIALS), false);
  const emptyMats = { wood: 0, stone: 0, steel: 0, glass: 0, goods: 0, coffee: 0, food: 0 };
  assert.equal(canAffordUpgrade(cost, 10000, emptyMats), false);
});

test('computeCitySimulation couples taxes, power, water, RCI valves, and happiness', () => {
  const grid = makeGrid([
    BuildingType.Residential,
    BuildingType.Commercial,
    BuildingType.Industrial,
    BuildingType.Park,
    BuildingType.Cafe,
    BuildingType.Windmill,
    BuildingType.Plaza,
  ]);
  const lowTax = computeCitySimulation(grid, BUILDINGS, 120, 5, INITIAL_MATERIALS);
  const highTax = computeCitySimulation(grid, BUILDINGS, 120, 17, INITIAL_MATERIALS);

  assert.ok(lowTax.happiness > highTax.happiness);
  assert.ok(lowTax.rci.residential > highTax.rci.residential);
  assert.ok(lowTax.powerSupply > lowTax.powerDemand);
  assert.ok(lowTax.waterSupply > lowTax.waterDemand);
  assert.ok(lowTax.materialRate.steel > 0);
  assert.ok(lowTax.materialRate.wood > 0);
  assert.ok(lowTax.materialRate.coffee > 0);
});
