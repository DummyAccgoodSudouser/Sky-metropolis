import { test } from 'node:test';
import assert from 'node:assert';
import { BuildingType as B, Grid } from '../types';
import { responsePath, society } from './society';

test('jobs and crews need a road', () => {
  const g: Grid = Array.from({ length: 3 }, (_, y) => Array.from({ length: 4 }, (_, x) => ({ x, y, buildingType: y === 1 ? B.Road : B.None })));
  g[0][0].buildingType = B.Residential;
  g[0][3].buildingType = B.Industrial;
  g[2][1].buildingType = B.FireStation;
  assert.equal(society(g, 80).commutes.length, 1);
  assert.equal(society(g, 40).staffing, 0.5);
  assert.ok(responsePath(g, { type: 'fire', x: 0, y: 0 } as any));
  g[1][2].buildingType = B.None;
  assert.equal(society(g, 80).commutes.length, 0);
});
