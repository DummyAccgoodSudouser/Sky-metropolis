import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSaveData } from './cityCore';
import { isSmoggy } from './roadAccess';
import { BuildingType as B } from '../types';

test('rejects a damaged grid', () => {
  const base = { version: 2, stats: { money: 1, day: 1 }, materials: { wood: 0 },
    taxRates: { residential: 8 }, policies: [], unlockedTechs: [] };
  assert.equal(validateSaveData({ ...base, grid: [[{ buildingType: B.Road }]] }), true);
  assert.equal(validateSaveData({ ...base, grid: [[{ buildingType: 'Nope' }]] }), false);
});

test('industry makes nearby homes smoggy', () => {
  const grid = [[B.Residential, B.None, B.Industrial].map((buildingType, x) => ({ x, y: 0, buildingType }))];
  assert.equal(isSmoggy(grid, 0, 0), true);
});
