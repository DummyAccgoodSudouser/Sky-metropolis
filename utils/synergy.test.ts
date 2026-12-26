import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType as B, Grid } from '../types';
import { synergyAt, harmony } from './synergy';

const row = (...t: B[]): Grid => [t.map((buildingType, x) => ({ x, y: 0, buildingType }))];

test('a park beside a home adds a bonus', () => {
  assert.equal(synergyAt(row(B.Residential, B.Park), 0, 0).multiplier, 1.15);
  assert.equal(harmony(row(B.Residential, B.Park)).found, 1);
});
