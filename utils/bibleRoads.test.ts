import test from 'node:test';
import assert from 'node:assert/strict';
import { BIBLE_ROADS } from './bibleRoads';

test('all 30 roads are defined with cost and capacity', () => {
  assert.equal(BIBLE_ROADS.length, 30);
  assert.ok(BIBLE_ROADS.every(r => r.cost > 0 && r.roadCapacity! > 0));
});
