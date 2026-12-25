/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BuildingType, DayPhase, Grid, TimeSpeed, WeatherType } from '../types';

export const SPEED_PRESETS: TimeSpeed[] = [0, 1, 4, 12, 30];

export const WEATHER_OPTIONS: { id: WeatherType; label: string }[] = [
  { id: 'clear', label: 'Clear' },
  { id: 'cloudy', label: 'Cloudy' },
  { id: 'rain', label: 'Rain' },
  { id: 'snow', label: 'Snow' },
];

export const BASE_HOURS_PER_SECOND = 0.25;
export const INITIAL_TIME_OF_DAY = 7.0;

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface SkyKeyframe {
  hour: number;
  zenith: string;
  horizon: string;
  fog: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  windowGlow: number;
  lampGlow: number;
  starOpacity: number;
  cloudTint: string;
  cloudOpacity: number;
  exposure: number;
}

const KEYFRAMES: SkyKeyframe[] = [
  {
    hour: 0.0,
    zenith: '#040a1d',
    horizon: '#101f44',
    fog: '#0f1c3a',
    keyColor: '#91b5f9',
    keyIntensity: 0.68,
    hemiSky: '#24386b',
    hemiGround: '#0e1626',
    hemiIntensity: 0.44,
    ambientIntensity: 0.17,
    windowGlow: 1.0,
    lampGlow: 1.0,
    starOpacity: 1.0,
    cloudTint: '#36476f',
    cloudOpacity: 0.44,
    exposure: 0.94,
  },
  {
    hour: 4.8,
    zenith: '#0b1433',
    horizon: '#313264',
    fog: '#262b54',
    keyColor: '#9aa8ee',
    keyIntensity: 0.6,
    hemiSky: '#313d75',
    hemiGround: '#1a1d2e',
    hemiIntensity: 0.45,
    ambientIntensity: 0.19,
    windowGlow: 0.96,
    lampGlow: 0.98,
    starOpacity: 0.82,
    cloudTint: '#5d5882',
    cloudOpacity: 0.52,
    exposure: 0.95,
  },
  {
    hour: 6.1,
    zenith: '#2c4f8f',
    horizon: '#f7a16d',
    fog: '#e2a384',
    keyColor: '#ffa260',
    keyIntensity: 1.6,
    hemiSky: '#b7c7eb',
    hemiGround: '#593f3b',
    hemiIntensity: 0.7,
    ambientIntensity: 0.22,
    windowGlow: 0.64,
    lampGlow: 0.74,
    starOpacity: 0.15,
    cloudTint: '#ffd6be',
    cloudOpacity: 0.8,
    exposure: 1.06,
  },
  {
    hour: 7.8,
    zenith: '#2777ce',
    horizon: '#d8ebfc',
    fog: '#cde2f7',
    keyColor: '#ffefd3',
    keyIntensity: 2.08,
    hemiSky: '#b7dcff',
    hemiGround: '#58785f',
    hemiIntensity: 0.86,
    ambientIntensity: 0.26,
    windowGlow: 0.14,
    lampGlow: 0.12,
    starOpacity: 0.0,
    cloudTint: '#fffaf2',
    cloudOpacity: 0.88,
    exposure: 1.08,
  },
  {
    hour: 12.5,
    zenith: '#1a68d1',
    horizon: '#c2e3ff',
    fog: '#bcdcf9',
    keyColor: '#fffdf2',
    keyIntensity: 2.38,
    hemiSky: '#c7e5ff',
    hemiGround: '#5e8466',
    hemiIntensity: 0.92,
    ambientIntensity: 0.28,
    windowGlow: 0.0,
    lampGlow: 0.0,
    starOpacity: 0.0,
    cloudTint: '#ffffff',
    cloudOpacity: 0.9,
    exposure: 1.1,
  },
  {
    hour: 16.4,
    zenith: '#2d6ec2',
    horizon: '#f7deba',
    fog: '#e9d9c1',
    keyColor: '#ffe4b0',
    keyIntensity: 2.0,
    hemiSky: '#c2d8f2',
    hemiGround: '#666b52',
    hemiIntensity: 0.82,
    ambientIntensity: 0.25,
    windowGlow: 0.12,
    lampGlow: 0.08,
    starOpacity: 0.0,
    cloudTint: '#fff1dc',
    cloudOpacity: 0.86,
    exposure: 1.08,
  },
  {
    hour: 18.2,
    zenith: '#383d7b',
    horizon: '#ff8750',
    fog: '#db8463',
    keyColor: '#ff8a47',
    keyIntensity: 1.65,
    hemiSky: '#e8a48c',
    hemiGround: '#4a3235',
    hemiIntensity: 0.65,
    ambientIntensity: 0.22,
    windowGlow: 0.66,
    lampGlow: 0.76,
    starOpacity: 0.14,
    cloudTint: '#ffb696',
    cloudOpacity: 0.84,
    exposure: 1.05,
  },
  {
    hour: 19.8,
    zenith: '#16214a',
    horizon: '#57467a',
    fog: '#353159',
    keyColor: '#98a6f0',
    keyIntensity: 0.74,
    hemiSky: '#43528c',
    hemiGround: '#1a2033',
    hemiIntensity: 0.48,
    ambientIntensity: 0.18,
    windowGlow: 0.95,
    lampGlow: 0.98,
    starOpacity: 0.68,
    cloudTint: '#605c82',
    cloudOpacity: 0.56,
    exposure: 0.96,
  },
  {
    hour: 21.4,
    zenith: '#060d26',
    horizon: '#142248',
    fog: '#111e3d',
    keyColor: '#91b5f9',
    keyIntensity: 0.68,
    hemiSky: '#24386b',
    hemiGround: '#0e1626',
    hemiIntensity: 0.44,
    ambientIntensity: 0.17,
    windowGlow: 1.0,
    lampGlow: 1.0,
    starOpacity: 1.0,
    cloudTint: '#36476f',
    cloudOpacity: 0.44,
    exposure: 0.94,
  },
  {
    hour: 24.0,
    zenith: '#040a1d',
    horizon: '#101f44',
    fog: '#0f1c3a',
    keyColor: '#91b5f9',
    keyIntensity: 0.68,
    hemiSky: '#24386b',
    hemiGround: '#0e1626',
    hemiIntensity: 0.44,
    ambientIntensity: 0.17,
    windowGlow: 1.0,
    lampGlow: 1.0,
    starOpacity: 1.0,
    cloudTint: '#36476f',
    cloudOpacity: 0.44,
    exposure: 0.94,
  },
];

export const TIME_PRESETS: { label: string; hour: number; phase: DayPhase }[] = [
  { label: 'Sunrise', hour: 6.2, phase: 'dawn' },
  { label: 'Noon', hour: 12.5, phase: 'day' },
  { label: 'Sunset', hour: 18.2, phase: 'sunset' },
  { label: 'Night', hour: 22.5, phase: 'night' },
];

export interface AtmosphereState {
  hour: number;
  phase: DayPhase;
  zenith: RgbColor;
  horizon: RgbColor;
  fog: RgbColor;
  fogDensity: number;
  keyColor: RgbColor;
  keyIntensity: number;
  keyPosition: [number, number, number];
  sunPosition: [number, number, number];
  moonPosition: [number, number, number];
  sunVisibility: number;
  moonVisibility: number;
  isNightKey: boolean;
  hemiSky: RgbColor;
  hemiGround: RgbColor;
  hemiIntensity: number;
  ambientIntensity: number;
  windowGlow: number;
  lampGlow: number;
  starOpacity: number;
  auroraOpacity: number;
  fireflyOpacity: number;
  cloudTint: RgbColor;
  cloudOpacity: number;
  cloudCoverage: number;
  rainIntensity: number;
  snowIntensity: number;
  windSpeed: number;
  roadRoughness: number;
  exposure: number;
  shadowBiasFactor: number;
}

export function normalizeHour(hour: number): number {
  const mod = hour % 24;
  return mod < 0 ? mod + 24 : mod;
}

export function advanceTimeOfDay(
  currentHour: number,
  deltaSeconds: number,
  speedMultiplier: number
): number {
  if (speedMultiplier <= 0 || deltaSeconds <= 0) return normalizeHour(currentHour);
  const clampedDt = Math.min(deltaSeconds, 0.25);
  return normalizeHour(currentHour + clampedDt * BASE_HOURS_PER_SECOND * speedMultiplier);
}

export function formatClockTime(hour: number): string {
  const norm = normalizeHour(hour);
  const wholeHours = Math.floor(norm);
  const minutes = Math.floor((norm - wholeHours) * 60);
  return `${String(wholeHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getDayPhase(hour: number): DayPhase {
  const h = normalizeHour(hour);
  if (h >= 5.2 && h < 7.6) return 'dawn';
  if (h >= 7.6 && h < 17.0) return 'day';
  if (h >= 17.0 && h < 19.1) return 'sunset';
  if (h >= 19.1 && h < 20.8) return 'dusk';
  return 'night';
}

export function getDayPhaseLabel(phase: DayPhase): string {
  switch (phase) {
    case 'dawn':
      return 'Sunrise';
    case 'day':
      return 'Day';
    case 'sunset':
      return 'Sunset';
    case 'dusk':
      return 'Dusk';
    case 'night':
      return 'Night';
  }
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '');
  const intVal = parseInt(clean, 16);
  return {
    r: ((intVal >> 16) & 255) / 255,
    g: ((intVal >> 8) & 255) / 255,
    b: (intVal & 255) / 255,
  };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerpColor(a: RgbColor, b: RgbColor, t: number): RgbColor {
  return {
    r: lerp(a.r, b.r, t),
    g: lerp(a.g, b.g, t),
    b: lerp(a.b, b.b, t),
  };
}

export function getWeatherTargets(weather: WeatherType): {
  cloudBlend: number;
  rainBlend: number;
  snowBlend: number;
} {
  switch (weather) {
    case 'clear':
      return { cloudBlend: 0, rainBlend: 0, snowBlend: 0 };
    case 'cloudy':
      return { cloudBlend: 1, rainBlend: 0, snowBlend: 0 };
    case 'rain':
      return { cloudBlend: 1, rainBlend: 1, snowBlend: 0 };
    case 'snow':
      return { cloudBlend: 0.85, rainBlend: 0, snowBlend: 1 };
  }
}

const OVERCAST_DAY_ZENITH = hexToRgb('#596c82');
const OVERCAST_DAY_HORIZON = hexToRgb('#9aa9b8');
const STORM_DAY_ZENITH = hexToRgb('#2f3d4f');
const STORM_DAY_HORIZON = hexToRgb('#556578');
const STORM_NIGHT_ZENITH = hexToRgb('#090e1a');
const STORM_NIGHT_HORIZON = hexToRgb('#1a2436');
const SNOW_DAY_ZENITH = hexToRgb('#7b95b5');
const SNOW_DAY_HORIZON = hexToRgb('#dce6f0');
const SNOW_NIGHT_ZENITH = hexToRgb('#101d38');
const SNOW_NIGHT_HORIZON = hexToRgb('#304363');
const CLOUD_OVERCAST_COLOR = hexToRgb('#8e9baa');
const CLOUD_STORM_COLOR = hexToRgb('#475569');
const CLOUD_SNOW_COLOR = hexToRgb('#e2ebf5');

export function computeAtmosphereState(
  rawHour: number,
  cloudBlend: number,
  rainBlend: number,
  lightningFlash = 0,
  snowBlend = 0
): AtmosphereState {
  const hour = normalizeHour(rawHour);
  const clouds = clamp01(cloudBlend);
  const rain = clamp01(rainBlend);
  const snow = clamp01(snowBlend);

  let prev = KEYFRAMES[0];
  let next = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (hour >= KEYFRAMES[i].hour && hour <= KEYFRAMES[i + 1].hour) {
      prev = KEYFRAMES[i];
      next = KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.hour - prev.hour);
  const rawT = clamp01((hour - prev.hour) / span);
  const t = rawT * rawT * (3 - 2 * rawT);

  let zenith = lerpColor(hexToRgb(prev.zenith), hexToRgb(next.zenith), t);
  let horizon = lerpColor(hexToRgb(prev.horizon), hexToRgb(next.horizon), t);
  let fog = lerpColor(hexToRgb(prev.fog), hexToRgb(next.fog), t);
  let keyColor = lerpColor(hexToRgb(prev.keyColor), hexToRgb(next.keyColor), t);
  let hemiSky = lerpColor(hexToRgb(prev.hemiSky), hexToRgb(next.hemiSky), t);
  const hemiGround = lerpColor(hexToRgb(prev.hemiGround), hexToRgb(next.hemiGround), t);
  let cloudTint = lerpColor(hexToRgb(prev.cloudTint), hexToRgb(next.cloudTint), t);

  let keyIntensity = lerp(prev.keyIntensity, next.keyIntensity, t);
  let hemiIntensity = lerp(prev.hemiIntensity, next.hemiIntensity, t);
  let ambientIntensity = lerp(prev.ambientIntensity, next.ambientIntensity, t);
  let windowGlow = lerp(prev.windowGlow, next.windowGlow, t);
  let lampGlow = lerp(prev.lampGlow, next.lampGlow, t);
  let starOpacity = lerp(prev.starOpacity, next.starOpacity, t);
  let cloudOpacity = lerp(prev.cloudOpacity, next.cloudOpacity, t);
  let exposure = lerp(prev.exposure, next.exposure, t);

  const sunAngle = ((hour - 6.0) / 24.0) * Math.PI * 2;
  const orbitRadius = 32;
  const sunX = Math.cos(sunAngle) * orbitRadius;
  const sunY = Math.sin(sunAngle) * orbitRadius;
  const sunZ = Math.sin(sunAngle * 0.5) * 10 + 12;

  const moonX = -sunX;
  const moonY = -sunY;
  const moonZ = -Math.sin(sunAngle * 0.5) * 10 + 12;

  const sunVisibility = smoothstep(-0.18, 0.14, Math.sin(sunAngle));
  const moonVisibility = smoothstep(-0.12, 0.2, -Math.sin(sunAngle));
  const isNightKey = Math.sin(sunAngle) < -0.05;

  let keyPosition: [number, number, number];
  if (isNightKey) {
    const moonElev = Math.max(10, Math.abs(moonY) * 0.85 + 7);
    keyPosition = [moonX * 0.65, moonElev, moonZ * 0.8];
  } else {
    const sunElev = Math.max(7.5, sunY * 0.85 + 5.5);
    keyPosition = [sunX * 0.72, sunElev, sunZ * 0.85];
  }

  const dayAmount = sunVisibility;

  // Cloudy overcast blending
  if (clouds > 0.001) {
    const targetZenith = lerpColor(STORM_NIGHT_ZENITH, OVERCAST_DAY_ZENITH, dayAmount);
    const targetHorizon = lerpColor(STORM_NIGHT_HORIZON, OVERCAST_DAY_HORIZON, dayAmount);
    zenith = lerpColor(zenith, targetZenith, clouds * 0.62);
    horizon = lerpColor(horizon, targetHorizon, clouds * 0.62);
    fog = lerpColor(fog, targetHorizon, clouds * 0.55);
    cloudTint = lerpColor(
      cloudTint,
      lerpColor(CLOUD_STORM_COLOR, CLOUD_OVERCAST_COLOR, dayAmount),
      clouds * 0.55
    );
    keyIntensity *= lerp(1, 0.58, clouds);
    hemiIntensity *= lerp(1, 1.06, clouds * dayAmount);
    starOpacity *= lerp(1, 0.25, clouds);
    cloudOpacity = lerp(cloudOpacity, 0.92, clouds * 0.6);
    windowGlow = clamp01(windowGlow + clouds * 0.18);
    lampGlow = clamp01(lampGlow + clouds * 0.14);
  }

  // Rainstorm blending
  if (rain > 0.001) {
    const targetZenith = lerpColor(STORM_NIGHT_ZENITH, STORM_DAY_ZENITH, dayAmount);
    const targetHorizon = lerpColor(STORM_NIGHT_HORIZON, STORM_DAY_HORIZON, dayAmount);
    zenith = lerpColor(zenith, targetZenith, rain * 0.72);
    horizon = lerpColor(horizon, targetHorizon, rain * 0.72);
    fog = lerpColor(fog, targetHorizon, rain * 0.75);
    hemiSky = lerpColor(hemiSky, targetHorizon, rain * 0.55);
    cloudTint = lerpColor(cloudTint, CLOUD_STORM_COLOR, rain * 0.78);
    keyIntensity *= lerp(1, 0.42, rain);
    ambientIntensity = lerp(ambientIntensity, 0.22, rain * 0.5);
    starOpacity *= lerp(1, 0.05, rain);
    cloudOpacity = lerp(cloudOpacity, 0.96, rain * 0.75);
    exposure *= lerp(1, 0.93, rain);
    windowGlow = clamp01(windowGlow + rain * 0.38);
    lampGlow = clamp01(lampGlow + rain * 0.42);
  }

  // Gentle crisp winter snowfall blending
  if (snow > 0.001) {
    const targetZenith = lerpColor(SNOW_NIGHT_ZENITH, SNOW_DAY_ZENITH, dayAmount);
    const targetHorizon = lerpColor(SNOW_NIGHT_HORIZON, SNOW_DAY_HORIZON, dayAmount);
    zenith = lerpColor(zenith, targetZenith, snow * 0.7);
    horizon = lerpColor(horizon, targetHorizon, snow * 0.75);
    fog = lerpColor(fog, targetHorizon, snow * 0.72);
    cloudTint = lerpColor(cloudTint, CLOUD_SNOW_COLOR, snow * 0.7);
    ambientIntensity = lerp(ambientIntensity, lerp(0.26, 0.38, dayAmount), snow * 0.55);
    starOpacity *= lerp(1, 0.2, snow);
    windowGlow = clamp01(windowGlow + snow * 0.35);
    lampGlow = clamp01(lampGlow + snow * 0.38);
  }

  // Subtle distant lightning during storms
  if (lightningFlash > 0.001 && rain > 0.25) {
    const flash = clamp01(lightningFlash) * rain;
    const flashColor: RgbColor = { r: 0.85, g: 0.92, b: 1.0 };
    zenith = lerpColor(zenith, flashColor, flash * 0.32);
    horizon = lerpColor(horizon, flashColor, flash * 0.28);
    keyIntensity += flash * 1.4;
    keyColor = lerpColor(keyColor, flashColor, flash * 0.5);
    ambientIntensity += flash * 0.25;
  }

  const auroraOpacity = clamp01(starOpacity * (1 - clouds * 0.8) * (1 - rain * 0.95));
  const fireflyOpacity = clamp01(
    smoothstep(0.35, 0.95, windowGlow) * (1 - rain) * (1 - snow)
  );
  const windSpeed = 1 + clouds * 0.75 + rain * 1.45 + snow * 0.4;
  const fogDensity = lerp(0.008, 0.0155, Math.max(clouds * 0.5 + rain * 0.5, snow * 0.7));
  const cloudCoverage = clamp01(0.32 + clouds * 0.42 + rain * 0.26);
  const roadRoughness = lerp(0.88, 0.24, rain);

  return {
    hour,
    phase: getDayPhase(hour),
    zenith,
    horizon,
    fog,
    fogDensity,
    keyColor,
    keyIntensity,
    keyPosition,
    sunPosition: [sunX, sunY, sunZ],
    moonPosition: [moonX, moonY, moonZ],
    sunVisibility,
    moonVisibility,
    isNightKey,
    hemiSky,
    hemiGround,
    hemiIntensity,
    ambientIntensity,
    windowGlow,
    lampGlow,
    starOpacity,
    auroraOpacity,
    fireflyOpacity,
    cloudTint,
    cloudOpacity,
    cloudCoverage,
    rainIntensity: rain,
    snowIntensity: snow,
    windSpeed,
    roadRoughness,
    exposure,
    shadowBiasFactor: lerp(1, 0.4, rain),
  };
}

export interface LampPlacement {
  key: string;
  tileX: number;
  tileY: number;
  offsetX: number;
  offsetZ: number;
  rotY: number;
}

export function computeStreetlampPositions(grid: Grid): LampPlacement[] {
  const size = grid.length;
  const lamps: LampPlacement[] = [];
  const used = new Set<string>();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x].buildingType !== BuildingType.Road) continue;

      const hasUp = y > 0 && grid[y - 1][x].buildingType === BuildingType.Road;
      const hasDown = y < size - 1 && grid[y + 1][x].buildingType === BuildingType.Road;
      const hasLeft = x > 0 && grid[y][x - 1].buildingType === BuildingType.Road;
      const hasRight = x < size - 1 && grid[y][x + 1].buildingType === BuildingType.Road;
      const deg = (hasUp ? 1 : 0) + (hasDown ? 1 : 0) + (hasLeft ? 1 : 0) + (hasRight ? 1 : 0);

      const isStraightNS = hasUp && hasDown && !hasLeft && !hasRight;
      const isStraightEW = hasLeft && hasRight && !hasUp && !hasDown;
      const shouldPlace =
        deg >= 3 ||
        deg === 0 ||
        deg === 1 ||
        ((isStraightNS || isStraightEW) && (x + y) % 2 === 0) ||
        (deg === 2 && !isStraightNS && !isStraightEW);

      if (!shouldPlace) continue;

      let offsetX = 0.4;
      let offsetZ = 0.4;
      let rotY = -Math.PI * 0.75;

      if (isStraightNS) {
        offsetX = y % 2 === 0 ? 0.42 : -0.42;
        offsetZ = 0;
        rotY = y % 2 === 0 ? Math.PI : 0;
      } else if (isStraightEW) {
        offsetX = 0;
        offsetZ = x % 2 === 0 ? 0.42 : -0.42;
        rotY = x % 2 === 0 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        if (!hasUp && !hasLeft) {
          offsetX = -0.39;
          offsetZ = -0.39;
          rotY = -Math.PI / 4;
        } else if (!hasUp && !hasRight) {
          offsetX = 0.39;
          offsetZ = -0.39;
          rotY = -Math.PI * 0.75;
        } else if (!hasDown && !hasLeft) {
          offsetX = -0.39;
          offsetZ = 0.39;
          rotY = Math.PI / 4;
        } else {
          offsetX = 0.39;
          offsetZ = 0.39;
          rotY = Math.PI * 0.75;
        }
      }

      const key = `${x}-${y}`;
      if (!used.has(key)) {
        used.add(key);
        lamps.push({ key, tileX: x, tileY: y, offsetX, offsetZ, rotY });
      }
    }
  }

  return lamps;
}

export interface CityMetrics {
  incomePerDay: number;
  popPerDay: number;
  ecoScore: number;
  buildingCount: number;
  turbineCount: number;
}

export function computeCityMetrics(grid: Grid, configs: Record<BuildingType, { incomeGen: number; popGen: number; ecoScore?: number }>): CityMetrics {
  let incomePerDay = 0;
  let popPerDay = 0;
  let ecoScore = 0;
  let buildingCount = 0;
  let turbineCount = 0;

  for (const row of grid) {
    for (const tile of row) {
      if (tile.buildingType === BuildingType.None) continue;
      const cfg = configs[tile.buildingType];
      incomePerDay += cfg.incomeGen;
      popPerDay += cfg.popGen;
      ecoScore += cfg.ecoScore ?? 0;
      if (tile.buildingType !== BuildingType.Road) buildingCount += 1;
      if (tile.buildingType === BuildingType.Windmill) turbineCount += 1;
    }
  }

  return { incomePerDay, popPerDay, ecoScore, buildingCount, turbineCount };
}
