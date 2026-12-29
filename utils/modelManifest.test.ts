import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, FOLDERS } from './modelManifest';

test('every model entry has a folder and a low-poly file', () => {
  assert.ok(Object.values(MODELS).every(m => FOLDERS.includes(m.folder) && m.low.length > 0));
});
