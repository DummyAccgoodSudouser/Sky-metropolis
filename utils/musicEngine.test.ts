/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSIC_MOODS,
  midiToFrequency,
  resolveMusicMood,
} from './musicEngine';

test('resolveMusicMood maps day phases automatically when in auto mode', () => {
  assert.equal(resolveMusicMood('auto', 'dawn'), 'dawn');
  assert.equal(resolveMusicMood('auto', 'day'), 'day');
  assert.equal(resolveMusicMood('auto', 'sunset'), 'sunset');
  assert.equal(resolveMusicMood('auto', 'dusk'), 'night');
  assert.equal(resolveMusicMood('auto', 'night'), 'night');
});

test('resolveMusicMood respects explicit user station selection', () => {
  assert.equal(resolveMusicMood('night', 'day'), 'night');
  assert.equal(resolveMusicMood('dawn', 'sunset'), 'dawn');
  assert.equal(resolveMusicMood('day', 'night'), 'day');
});

test('midiToFrequency produces accurate concert pitch A4 and octave doubling', () => {
  assert.equal(Math.round(midiToFrequency(69) * 100) / 100, 440);
  assert.equal(Math.round(midiToFrequency(81) * 100) / 100, 880);
  assert.ok(Math.abs(midiToFrequency(60) - 261.625565) < 0.01);
});

test('every music mood across all 16 songs defines valid chord progressions and tempos', () => {
  const ids = Object.keys(MUSIC_MOODS) as (keyof typeof MUSIC_MOODS)[];
  assert.ok(ids.length >= 16, `Expected >= 16 tracks, got ${ids.length}`);
  const titles = new Set<string>();
  for (const moodId of ids) {
    const mood = MUSIC_MOODS[moodId];
    assert.ok(mood.title.length > 0);
    assert.ok(!titles.has(mood.title), `Duplicate title: ${mood.title}`);
    titles.add(mood.title);
    assert.ok(mood.bpm >= 50 && mood.bpm <= 115);
    assert.ok(mood.progressions.length >= 2);
    for (const prog of mood.progressions) {
      assert.ok(prog.length >= 4);
      for (const chord of prog) {
        assert.ok(chord.symbol.length > 0);
        assert.ok(chord.intervals.length >= 3);
      }
    }
  }
});
