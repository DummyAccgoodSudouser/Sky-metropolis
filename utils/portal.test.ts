import { test } from 'node:test';
import assert from 'node:assert';
import { BuildingType as B, Grid } from '../types';
import { migration, paveToPortal } from './portal';

test('newcomers need a portal road and a happy town', () => {
  const g: Grid = Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => ({ x, y, buildingType: B.None })));
  g[1][2].buildingType = B.Residential;
  assert.equal(migration(g, 10, 60, 0, 50), 0);
  const linked = paveToPortal(g);
  assert.equal(migration(linked, 10, 60, 0, 50), 10);
  assert.ok(migration(linked, 10, 20, 100, 150) < 0);
});

test('an imported map gets a road from the portal', async () => {
  const { connectPortal, homePaths } = await import('./portal');
  const { BuildingType } = await import('../types');
  const grid = Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => ({
    x, y, buildingType: y === 0 && x > 1 ? BuildingType.Road : x === 0 && y === 2 ? BuildingType.Commercial
      : x === 3 && y === 1 ? BuildingType.Residential : BuildingType.None })));
  assert.equal(homePaths(connectPortal(grid)).length, 1);
});
