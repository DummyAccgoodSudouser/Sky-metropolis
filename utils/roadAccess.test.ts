import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType as B, Grid } from '../types';
import { analyzeNetwork } from './roadAccess';

const row = (...types: B[]): Grid => [types.map((buildingType, x) => ({ x, y: 0, buildingType }))];

test('counts buildings with no road', () => {
  const n = analyzeNetwork(row(B.Residential, B.None, B.Park));
  assert.equal(n.cutOff, 1);
});

test('a separate network needs its own sources', () => {
  const n = analyzeNetwork(row(B.Road, B.Road, B.None, B.Road, B.Residential));
  assert.equal(n.offGrid, 1);
});

test('sources serve their network', () => {
  const n = analyzeNetwork(row(B.Road, B.Road, B.Road, B.None, B.Windmill, B.Road, B.Residential, B.Road, B.WaterPlant));
  assert.equal(n.factor(6, 0), 1);
});

test('an overloaded road slows its buildings', () => {
  const r = (t: B) => Array.from({ length: 5 }, () => t);
  const grid: Grid = [r(B.Commercial), [B.Road, B.None, B.None, B.None, B.None], r(B.None)]
    .map((line, y) => line.map((buildingType, x) => ({ x, y, buildingType })));
  grid[1] = grid[1].map((t, x) => ({ ...t, buildingType: x === 2 ? B.Road : B.Commercial }));
  assert.ok(analyzeNetwork(grid).traffic(2, 0) < 1);
});
