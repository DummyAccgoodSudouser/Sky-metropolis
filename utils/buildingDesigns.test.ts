import test from 'node:test';
import assert from 'node:assert/strict';
import { design, hasSkyline, variantCount } from './buildingDesigns';

test('every design has solid parts', () => {
  for (const type of ['Residential', 'Commercial', 'Tower', 'Cafe', 'Industrial', 'Warehouse', 'School', 'Hospital', 'FireStation', 'PoliceStation']) {
    assert.ok(hasSkyline(type));
    for (let v = 0; v < variantCount(type); v++)
      assert.ok(design(type, v, 3).every(p => p[4] > 0 && p[5] > 0 && p[6] > 0 && typeof p[7] === 'string'), type);
  }
});

test('each structure has several designs and some movement', () => {
  assert.ok(variantCount('Residential') >= 7 && variantCount('Commercial') >= 7);
  assert.ok(design('Hospital', 1).some(p => p[9] === 'spin'));
});
