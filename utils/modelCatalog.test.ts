import test from 'node:test';
import assert from 'node:assert/strict';
import { modelsFor, roomsFor } from './modelCatalog';

const files = ['commercial/ice-cream-shop-low-poly.glb', 'civic/large-city-hospital.glb', 'interiors/restaurant-interior.glb',
  'interiors/restaurant-interior-low-poly.glb', 'energy/nuclear-power-station-low-poly.glb'];

test('files are matched to buildings by name', () => {
  assert.equal(modelsFor(files, 'Hospital').length, 1);
  assert.equal(modelsFor(files, 'Road').length, 0);
  assert.equal(modelsFor(files, '', 'Nuclear Power Station').length, 1);
  assert.equal(roomsFor(files, 'Cafe')[0].split('|')[0], 'interiors/restaurant-interior.glb');
});
