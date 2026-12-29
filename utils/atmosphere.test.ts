import test from 'node:test';
import assert from 'node:assert/strict';
import { BuildingType, Grid } from '../types';
import { BUILDINGS } from '../constants';
import {
  advanceTimeOfDay,
  computeAtmosphereState,
  computeCityMetrics,
  computeStreetlampPositions,
  formatClockTime,
  getDayPhase,
  getWeatherTargets,
  normalizeHour,
} from './atmosphere';

test('normalizeHour wraps negative and overflowing hours into [0, 24)', () => {
  assert.equal(normalizeHour(0), 0);
  assert.equal(normalizeHour(24), 0);
  assert.equal(normalizeHour(26.5), 2.5);
  assert.equal(normalizeHour(-1.5), 22.5);
});

test('advanceTimeOfDay respects speed multiplier and pause', () => {
  assert.equal(advanceTimeOfDay(10, 1.0, 0), 10);
  assert.ok(Math.abs(advanceTimeOfDay(10, 0.2, 1) - 10.05) < 1e-9);
  assert.ok(Math.abs(advanceTimeOfDay(23.9, 0.2, 4) - 0.1) < 1e-9);
  assert.ok(advanceTimeOfDay(6, 0.1, 30) > 6.7);
});

test('formatClockTime produces zero-padded 24-hour clock strings', () => {
  assert.equal(formatClockTime(6.5), '06:30');
  assert.equal(formatClockTime(0), '00:00');
  assert.equal(formatClockTime(23.75), '23:45');
  assert.equal(formatClockTime(24.25), '00:15');
});

test('getDayPhase maps hours accurately across full cycle', () => {
  assert.equal(getDayPhase(2.0), 'night');
  assert.equal(getDayPhase(6.0), 'dawn');
  assert.equal(getDayPhase(12.0), 'day');
  assert.equal(getDayPhase(18.0), 'sunset');
  assert.equal(getDayPhase(19.8), 'dusk');
  assert.equal(getDayPhase(22.5), 'night');
});

test('computeAtmosphereState transitions lighting, aurora, and fireflies cleanly', () => {
  const noon = computeAtmosphereState(12.5, 0, 0);
  const midnight = computeAtmosphereState(0.0, 0, 0);

  assert.ok(noon.keyIntensity > 2.0);
  assert.equal(noon.windowGlow, 0);
  assert.equal(noon.lampGlow, 0);
  assert.equal(noon.auroraOpacity, 0);
  assert.equal(noon.fireflyOpacity, 0);

  assert.equal(midnight.windowGlow, 1);
  assert.equal(midnight.lampGlow, 1);
  assert.ok(midnight.auroraOpacity > 0.8);
  assert.ok(midnight.fireflyOpacity > 0.8);
});

test('weather blends rain, snow, wind speed, and glow correctly', () => {
  const clear = getWeatherTargets('clear');
  const rain = getWeatherTargets('rain');
  const snow = getWeatherTargets('snow');

  const dryNoon = computeAtmosphereState(12.5, clear.cloudBlend, clear.rainBlend, 0, clear.snowBlend);
  const rainyNoon = computeAtmosphereState(12.5, rain.cloudBlend, rain.rainBlend, 0, rain.snowBlend);
  const snowyNight = computeAtmosphereState(22.5, snow.cloudBlend, snow.rainBlend, 0, snow.snowBlend);

  assert.equal(rainyNoon.rainIntensity, 1);
  assert.ok(rainyNoon.windSpeed > dryNoon.windSpeed);
  assert.ok(rainyNoon.roadRoughness < dryNoon.roadRoughness);
  assert.ok(rainyNoon.windowGlow > dryNoon.windowGlow);

  assert.equal(snowyNight.snowIntensity, 1);
  assert.equal(snowyNight.fireflyOpacity, 0); // fireflies hide in snow
  assert.equal(snowyNight.windowGlow, 1);
});

test('computeStreetlampPositions places lamps only on road tiles with no duplicates', () => {
  const grid: Grid = Array.from({ length: 5 }, (_, y) =>
    Array.from({ length: 5 }, (_, x) => ({
      x,
      y,
      buildingType: x === 2 || y === 2 ? BuildingType.Road : BuildingType.None,
    }))
  );
  const lamps = computeStreetlampPositions(grid);
  assert.ok(lamps.length >= 4);
  const seen = new Set<string>();
  for (const lamp of lamps) {
    assert.equal(grid[lamp.tileY][lamp.tileX].buildingType, BuildingType.Road);
    assert.ok(!seen.has(lamp.key));
    seen.add(lamp.key);
  }
});

test('computeCityMetrics computes income, ecoScore, and turbine count', () => {
  const grid: Grid = [
    [
      { x: 0, y: 0, buildingType: BuildingType.Windmill },
      { x: 1, y: 0, buildingType: BuildingType.Industrial },
    ],
    [
      { x: 0, y: 1, buildingType: BuildingType.Park },
      { x: 1, y: 1, buildingType: BuildingType.Road },
    ],
  ];
  const m = computeCityMetrics(grid, BUILDINGS);
  assert.equal(m.incomePerDay, 60);
  assert.equal(m.popPerDay, 1);
  assert.equal(m.ecoScore, 1); // +4 -5 +3 -1
  assert.equal(m.buildingCount, 3);
  assert.equal(m.turbineCount, 1);
});
