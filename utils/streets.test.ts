import { test } from 'node:test';
import assert from 'node:assert';
import { BuildingType as B, Grid } from '../types';
import { streetLife } from './streets';

test('streets get busier as the city grows, up to a limit', () => {
  const city = (homes: number, level = 1): Grid => [Array.from({ length: homes }, (_, x) => ({ x, y: 0, buildingType: B.Residential, level }))];
  assert.deepEqual(streetLife(city(10), 100), { walkers: 5, cars: 2 });
  assert.deepEqual(streetLife(city(10, 3), 100), { walkers: 10, cars: 4 });
  assert.deepEqual(streetLife(city(200), 100), { walkers: 30, cars: 14 });
  assert.deepEqual(streetLife(city(10), 0), { walkers: 0, cars: 0 });
});
