import { test } from 'node:test';
import assert from 'node:assert';
import { BuildingType as B } from '../types';
import { ENCYCLOPEDIA_ASSETS as A } from './infrastructureEncyclopedia';
import { roleOf } from './roles';

test('every catalog item has a job to do', () => {
  const idle = A.filter(a => {
    const r = roleOf({ buildingType: a.mappedBuildingType, assetId: a.id });
    return a.mappedBuildingType !== B.Road && !r.needs.length && !r.jobs && !r.tourism;
  });
  assert.deepEqual(idle.map(a => `${a.category}|${a.subGroup}|${a.name}`), []);
});
