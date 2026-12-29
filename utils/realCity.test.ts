import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType as B } from '../types';
import { rasterize, buildQuery } from './realCity';

test('places roads and buildings on the grid', () => {
  const grid = rasterize([
    { tags: { highway: 'residential' }, geometry: [{ lat: 0, lon: -0.002 }, { lat: 0, lon: 0.002 }] },
    { tags: { building: 'retail' }, geometry: [{ lat: 0.0004, lon: 0 }, { lat: 0.0004, lon: 0.0001 }, { lat: 0.0005, lon: 0 }] },
  ], 0, 0, 11);
  assert.ok(grid.flat().some(t => t.buildingType === B.Road));
  assert.ok(grid.flat().some(t => t.buildingType === B.Commercial));
  assert.match(buildQuery(47.6, -122.33, 17), /way\["building"\]/);
});
