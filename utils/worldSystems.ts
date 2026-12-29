/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  BuildingType,
  CitizenActivity,
  CitizenCohortAgent,
  CityIncident,
  Grid,
  MarketCommodity,
  MaterialType,
  MaterialsInventory,
  PolicyId,
  RoadNodeCoord,
  SeasonType,
  TechId,
  WeatherType,
  WorldSystemsReport,
} from '../types';
import { getDistrictInfo } from './cityCore';
import { getLevelMultiplier } from './simulation';

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function makeGrid(w: number, h: number, fill = 0): number[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

// --- 1. Seasonal Climate Cycle (Sec. 77) ---

export interface SeasonState {
  season: SeasonType;
  label: string;
  seasonDay: number; // 1..15
  temperatureC: number;
  incomeMod: number;
  powerMod: number;
  waterMod: number;
  farmMod: number;
}

export function getSeasonState(day: number, weather: WeatherType): SeasonState {
  const safeDay = Math.max(1, Math.floor(day));
  const cycleDay = (safeDay - 1) % 60;
  const idx = Math.floor(cycleDay / 15);
  const seasonDay = (cycleDay % 15) + 1;

  const weatherTempShift =
    weather === 'snow' ? -7 : weather === 'rain' ? -3 : weather === 'cloudy' ? -1.5 : 1.5;

  switch (idx) {
    case 0:
      return {
        season: 'spring',
        label: 'Spring',
        seasonDay,
        temperatureC: Math.round(17 + weatherTempShift),
        incomeMod: 1.03,
        powerMod: 0.96,
        waterMod: 0.98,
        farmMod: 1.22,
      };
    case 1:
      return {
        season: 'summer',
        label: 'Summer',
        seasonDay,
        temperatureC: Math.round(28 + weatherTempShift),
        incomeMod: 1.08, // peak tourism & cafes
        powerMod: 1.18, // cooling demand
        waterMod: 1.2, // irrigation & heat
        farmMod: 1.1,
      };
    case 2:
      return {
        season: 'autumn',
        label: 'Autumn',
        seasonDay,
        temperatureC: Math.round(15 + weatherTempShift),
        incomeMod: 1.02,
        powerMod: 1.0,
        waterMod: 0.95,
        farmMod: 1.28, // harvest season
      };
    default:
      return {
        season: 'winter',
        label: 'Winter',
        seasonDay,
        temperatureC: Math.round(2 + weatherTempShift),
        incomeMod: 0.94,
        powerMod: 1.24, // heating demand
        waterMod: 0.92,
        farmMod: 0.62,
      };
  }
}

// --- 2. MicropolisJ-Inspired Road-Network BFS Service Coverage (Sec. 72.3 & 73) ---

/**
 * Propagates public service coverage outward along connected road tiles using BFS,
 * then bleeds 1-2 tiles laterally to adjacent buildings. Disconnected regions drop off.
 */
export function computeRoadServiceField(
  grid: Grid,
  serviceTypes: BuildingType[],
  maxRoadHops = 9
): number[][] {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const coverage = makeGrid(w, h, 0);
  const bestDist = makeGrid(w, h, 999);
  const queue: { x: number; y: number; dist: number; strength: number }[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tile = grid[y][x];
      if (!serviceTypes.includes(tile.buildingType)) continue;
      const lvl = tile.level ?? 1;
      const condFactor = clamp((tile.condition ?? 100) / 100, 0.35, 1);
      const strength = Math.min(100, Math.round((82 + (lvl - 1) * 14) * condFactor));
      coverage[y][x] = Math.max(coverage[y][x], strength);
      bestDist[y][x] = 0;

      // Seed direct neighborhood and adjacent roads
      for (const [dx, dy] of DIRS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nt = grid[ny][nx].buildingType;
        if (nt === BuildingType.Road) {
          if (bestDist[ny][nx] > 1) {
            bestDist[ny][nx] = 1;
            queue.push({ x: nx, y: ny, dist: 1, strength });
          }
        } else {
          coverage[ny][nx] = Math.max(coverage[ny][nx], Math.round(strength * 0.85));
        }
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.dist >= maxRoadHops) continue;
    const roadScore = Math.max(0, Math.round(cur.strength * (1 - cur.dist / (maxRoadHops + 2))));
    coverage[cur.y][cur.x] = Math.max(coverage[cur.y][cur.x], roadScore);

    // Bleed coverage onto adjacent buildings (radius 1-2 around active road)
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const md = Math.abs(dx) + Math.abs(dy);
        if (md === 0 || md > 2) continue;
        const bx = cur.x + dx;
        const by = cur.y + dy;
        if (bx < 0 || by < 0 || bx >= w || by >= h) continue;
        const bleed = Math.round(roadScore * (md === 1 ? 0.94 : 0.68));
        if (bleed > coverage[by][bx]) coverage[by][bx] = bleed;
      }
    }

    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx].buildingType !== BuildingType.Road) continue;
      const nextDist = cur.dist + 1;
      if (nextDist < bestDist[ny][nx]) {
        bestDist[ny][nx] = nextDist;
        queue.push({ x: nx, y: ny, dist: nextDist, strength: cur.strength });
      }
    }
  }

  return coverage;
}

// --- 3. Micropolis-Style Diffusion Kernel for Noise & Flood (Sec. 65 & 10) ---

export function diffuseGrid(source: number[][], passes = 1): number[][] {
  const h = source.length;
  const w = source[0]?.length ?? 0;
  let cur = source.map((r) => [...r]);

  for (let p = 0; p < passes; p++) {
    const next = makeGrid(w, h, 0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = cur[y][x] * 2;
        let weight = 2;
        for (const [dx, dy] of DIRS) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          sum += cur[ny][nx];
          weight += 1;
        }
        next[y][x] = Math.round(clamp(sum / weight, 0, 100));
      }
    }
    cur = next;
  }
  return cur;
}

// --- 4. Statistical Trip-Generation Traffic Field & Bus Route Loop (Sec. 16 & 60) ---

function findAdjacentRoad(grid: Grid, x: number, y: number): RoadNodeCoord | null {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  for (const [dx, dy] of DIRS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < w && ny < h && grid[ny][nx].buildingType === BuildingType.Road) {
      return { x: nx, y: ny };
    }
  }
  return null;
}

function bfsRoadPath(
  grid: Grid,
  start: RoadNodeCoord,
  goal: RoadNodeCoord,
  maxSteps = 40
): RoadNodeCoord[] {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const key = (x: number, y: number) => `${x},${y}`;
  const visited = new Set<string>([key(start.x, start.y)]);
  const parent = new Map<string, RoadNodeCoord>();
  const queue: RoadNodeCoord[] = [start];

  let steps = 0;
  while (queue.length > 0 && steps < maxSteps * 6) {
    steps++;
    const cur = queue.shift()!;
    if (cur.x === goal.x && cur.y === goal.y) {
      const path: RoadNodeCoord[] = [cur];
      let k = key(cur.x, cur.y);
      while (parent.has(k)) {
        const p = parent.get(k)!;
        path.push(p);
        k = key(p.x, p.y);
      }
      path.reverse();
      return path;
    }
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx].buildingType !== BuildingType.Road) continue;
      const nk = key(nx, ny);
      if (visited.has(nk)) continue;
      visited.add(nk);
      parent.set(nk, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return [];
}

export function computeTrafficField(
  grid: Grid,
  transitCoverage: number[][],
  policies: PolicyId[],
  unlockedTechs: TechId[]
): { trafficGrid: number[][]; busRoute: RoadNodeCoord[]; avgTraffic: number } {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const traffic = makeGrid(w, h, 0);

  const homes: RoadNodeCoord[] = [];
  const destinations: { coord: RoadNodeCoord; weight: number }[] = [];
  const roads: RoadNodeCoord[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = grid[y][x].buildingType;
      if (t === BuildingType.Road) roads.push({ x, y });
      if (t === BuildingType.Residential) {
        const r = findAdjacentRoad(grid, x, y);
        if (r) homes.push(r);
      } else if (
        t === BuildingType.Commercial ||
        t === BuildingType.Cafe ||
        t === BuildingType.Industrial ||
        t === BuildingType.School ||
        t === BuildingType.Hospital ||
        t === BuildingType.Warehouse ||
        t === BuildingType.Farm
      ) {
        const r = findAdjacentRoad(grid, x, y);
        if (r) {
          const weight =
            t === BuildingType.Commercial
              ? 18
              : t === BuildingType.Industrial || t === BuildingType.Warehouse
              ? 22
              : 13;
          destinations.push({ coord: r, weight });
        }
      }
    }
  }

  const freeTransitMod = policies.includes('free_transit') ? 0.78 : 1.0;
  const smartSignalsMod = unlockedTechs.includes('smart_traffic') ? 0.75 : 1.0;

  // Sample realistic commute trips (bounded for O(fast) execution every tick)
  for (let i = 0; i < homes.length; i++) {
    const origin = homes[i];
    if (destinations.length === 0) break;
    for (let j = 0; j < Math.min(2, destinations.length); j++) {
      const dest = destinations[(i + j) % destinations.length];
      const path = bfsRoadPath(grid, origin, dest.coord);
      for (const node of path) {
        const localTransitCut = 1 - (transitCoverage[node.y][node.x] / 100) * 0.35;
        const load = dest.weight * freeTransitMod * smartSignalsMod * localTransitCut;
        traffic[node.y][node.x] = Math.min(100, Math.round(traffic[node.y][node.x] + load));
      }
    }
  }

  let roadSum = 0;
  for (const r of roads) roadSum += traffic[r.y][r.x];
  const avgTraffic = roads.length > 0 ? Math.round(roadSum / roads.length) : 0;

  // Extract a clean looping bus route across main connected road spine
  const busRoute = extractBusLoop(grid, roads);

  return { trafficGrid: traffic, busRoute, avgTraffic };
}

export function extractBusLoop(grid: Grid, roads?: RoadNodeCoord[]): RoadNodeCoord[] {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const allRoads =
    roads ??
    (() => {
      const list: RoadNodeCoord[] = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (grid[y][x].buildingType === BuildingType.Road) list.push({ x, y });
        }
      }
      return list;
    })();

  if (allRoads.length < 3) return allRoads;

  // Start near a BusHub if present, otherwise first road tile
  let start = allRoads[0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x].buildingType === BuildingType.BusHub) {
        const adj = findAdjacentRoad(grid, x, y);
        if (adj) {
          start = adj;
          break;
        }
      }
    }
  }

  // Build ordered walk along road graph (DFS ping-pong back to start for smooth closed motion)
  const visited = new Set<string>();
  const walk: RoadNodeCoord[] = [];
  const stack: RoadNodeCoord[] = [start];
  while (stack.length > 0 && walk.length < 36) {
    const cur = stack.pop()!;
    const k = `${cur.x},${cur.y}`;
    if (visited.has(k)) continue;
    visited.add(k);
    walk.push(cur);
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx].buildingType === BuildingType.Road && !visited.has(`${nx},${ny}`)) {
        stack.push({ x: nx, y: ny });
      }
    }
  }

  return walk;
}

// --- 5. Household & Citizen Daily Schedule State Machine (Sec. 57.3) ---

export function resolveActivityForHour(
  hour: number,
  group: CitizenCohortAgent['group']
): { activity: CitizenActivity; note: string } {
  const h = ((hour % 24) + 24) % 24;
  if (h < 6 || h >= 22.5) return { activity: 'sleeping', note: 'Resting at home' };
  if (h < 7.5) return { activity: 'morning_prep', note: 'Breakfast & getting ready' };
  if (h < 9) {
    if (group === 'Seniors & Artists') return { activity: 'leisure', note: 'Morning walk in Sakura Ward' };
    return { activity: 'commuting_work', note: 'Heading along avenues & buses' };
  }
  if (h < 12) {
    if (group === 'Students & Youth') return { activity: 'school', note: 'Morning classes' };
    if (group === 'Seniors & Artists') return { activity: 'shopping', note: 'Visiting local cafes & market' };
    return { activity: 'working', note: 'On shift / productive hours' };
  }
  if (h < 13.5) return { activity: 'lunch_break', note: 'Lunch at Sky Cafe & Plaza' };
  if (h < 17) {
    if (group === 'Students & Youth') return { activity: 'school', note: 'Afternoon labs & sports' };
    if (group === 'Seniors & Artists') return { activity: 'leisure', note: 'Pondside reading & tea' };
    return { activity: 'working', note: 'Afternoon operations' };
  }
  if (h < 19) return { activity: 'shopping', note: 'Shopping for food & goods' };
  if (h < 21) return { activity: 'leisure', note: 'Evening dining & lantern stroll' };
  return { activity: 'returning_home', note: 'Returning to neighborhood' };
}

// --- 6. Dynamic Market Clearing Prices & Trade (Sec. 14) ---

const BASE_PRICES: Record<MaterialType, { label: string; base: number }> = {
  food: { label: 'Food', base: 14 },
  wood: { label: 'Wood', base: 16 },
  stone: { label: 'Stone', base: 18 },
  steel: { label: 'Steel', base: 28 },
  glass: { label: 'Glass', base: 26 },
  goods: { label: 'Goods', base: 34 },
  coffee: { label: 'Coffee', base: 24 },
};

export function computeMarketCommodities(
  materials: MaterialsInventory,
  population: number,
  farmCount: number,
  indCount: number,
  parkCount: number,
  commCount: number,
  cafeCount: number,
  warehouseCount: number,
  seasonFarmMod: number,
  cycleMod = 1.0
): MarketCommodity[] {
  const popScale = Math.max(1, population / 80);
  const items: MaterialType[] = ['food', 'wood', 'stone', 'steel', 'glass', 'goods', 'coffee'];

  return items.map((mat) => {
    const meta = BASE_PRICES[mat];
    const stock = materials[mat] ?? 0;

    let supplyRate = 0;
    let demandRate = 0;
    if (mat === 'food') {
      supplyRate = Number((farmCount * 3 * seasonFarmMod + 1).toFixed(1));
      demandRate = Number((popScale * 2.1).toFixed(1));
    } else if (mat === 'wood') {
      supplyRate = Number((parkCount * 1.1 + farmCount * 0.6).toFixed(1));
      demandRate = Number((1 + commCount * 0.4).toFixed(1));
    } else if (mat === 'stone') {
      supplyRate = Number((indCount * 1.4 + 0.8).toFixed(1));
      demandRate = Number((1.2 + warehouseCount * 0.4).toFixed(1));
    } else if (mat === 'steel') {
      supplyRate = Number((indCount * 1.6 + 0.5).toFixed(1));
      demandRate = Number((1 + commCount * 0.45 + indCount * 0.3).toFixed(1));
    } else if (mat === 'glass') {
      supplyRate = Number((indCount * 1.1 + 0.4).toFixed(1));
      demandRate = Number((0.8 + commCount * 0.5).toFixed(1));
    } else if (mat === 'goods') {
      supplyRate = Number((commCount * 1.2 + indCount * 0.5).toFixed(1));
      demandRate = Number((popScale * 1.5).toFixed(1));
    } else {
      supplyRate = Number((cafeCount * 1.8 + 0.4).toFixed(1));
      demandRate = Number((popScale * 1.1).toFixed(1));
    }

    const ratio = (demandRate + 0.6) / (supplyRate + 0.8);
    const stockPressure = stock < 4 ? 1.25 : stock > 28 ? 0.84 : 1.0;
    const price = Math.max(
      6,
      Math.round(meta.base * clamp(0.75 + ratio * 0.35, 0.72, 1.55) * stockPressure * cycleMod)
    );

    const trend: MarketCommodity['trend'] =
      price >= meta.base * 1.08 ? 'up' : price <= meta.base * 0.92 ? 'down' : 'flat';
    const scarcity: MarketCommodity['scarcity'] =
      stock <= 2 ? 'scarce' : stock <= 7 ? 'tight' : stock >= 22 ? 'surplus' : 'balanced';

    return {
      material: mat,
      label: meta.label,
      price,
      basePrice: meta.base,
      trend,
      supplyRate,
      demandRate,
      stock,
      scarcity,
    };
  });
}

// --- 7. Emergency Incidents (Sec. 60.6, 63.4, 74, 75.2) ---

export function maybeSpawnIncident(
  day: number,
  grid: Grid,
  summary: { fire: number; avgTraffic: number; epidemicRisk: number; stormwaterRisk: number },
  current: CityIncident | null
): CityIncident | null {
  if (current) {
    return current.daysLeft > 1 ? { ...current, daysLeft: current.daysLeft - 1 } : null;
  }
  if (day < 6 || day % 9 !== 0) return null;

  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  let target = { x: Math.floor(w / 2), y: Math.floor(h / 2) };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x].buildingType === BuildingType.Industrial || grid[y][x].buildingType === BuildingType.Commercial) {
        target = { x, y };
        break;
      }
    }
  }
  const dist = getDistrictInfo(target.x, target.y, w).name;

  if (summary.stormwaterRisk >= 50) {
    return {
      id: `inc-${day}`,
      type: 'storm_drain',
      title: 'Storm Drain Overflow',
      detail: `Standing water building near ${dist}. Dispatch crew to pump runoff.`,
      district: dist,
      x: target.x,
      y: target.y,
      severity: summary.stormwaterRisk > 72 ? 'high' : 'moderate',
      responseCost: 90,
      daysLeft: 5,
    };
  }
  if (summary.fire < 45) {
    return {
      id: `inc-${day}`,
      type: 'fire',
      title: 'Electrical Spark Alert',
      detail: `Elevated fire risk in ${dist}. Dispatch fire unit or build a Fire Dept.`,
      district: dist,
      x: target.x,
      y: target.y,
      severity: 'high',
      responseCost: 110,
      daysLeft: 4,
    };
  }
  if (summary.epidemicRisk >= 45) {
    return {
      id: `inc-${day}`,
      type: 'flu_wave',
      title: 'Seasonal Flu Spike',
      detail: `Clinics in ${dist} report rising visits. Dispatch medical aid.`,
      district: dist,
      x: target.x,
      y: target.y,
      severity: 'moderate',
      responseCost: 95,
      daysLeft: 5,
    };
  }
  if (summary.avgTraffic >= 40) {
    return {
      id: `inc-${day}`,
      type: 'traffic_jam',
      title: 'Avenue Bottleneck',
      detail: `Heavy freight & commute backup near ${dist}. Deploy signal crew.`,
      district: dist,
      x: target.x,
      y: target.y,
      severity: 'moderate',
      responseCost: 70,
      daysLeft: 4,
    };
  }

  return {
    id: `inc-${day}`,
    type: 'water_main',
    title: 'Pressure Drop Check',
    detail: `Routine pipe inspection requested in ${dist}.`,
    district: dist,
    x: target.x,
    y: target.y,
    severity: 'moderate',
    responseCost: 65,
    daysLeft: 4,
  };
}

// --- 8. Master World Systems Compute ---

export function computeWorldSystems(params: {
  grid: Grid;
  day: number;
  displayHour: number;
  population: number;
  materials: MaterialsInventory;
  policies: PolicyId[];
  unlockedTechs: TechId[];
  weather: WeatherType;
  avgPollution: number;
  cycleMod?: number;
}): WorldSystemsReport {
  const {
    grid,
    day,
    displayHour,
    population,
    materials,
    policies,
    unlockedTechs,
    weather,
    avgPollution,
    cycleMod = 1.0,
  } = params;

  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const seasonState = getSeasonState(day, weather);

  const educationGrid = computeRoadServiceField(grid, [BuildingType.School], 9);
  const healthGrid = computeRoadServiceField(grid, [BuildingType.Hospital], 10);
  const fireGrid = computeRoadServiceField(grid, [BuildingType.FireStation], 9);
  const policeGrid = computeRoadServiceField(grid, [BuildingType.PoliceStation], 9);
  const transitGrid = computeRoadServiceField(grid, [BuildingType.BusHub], 10);

  const safetyGrid = makeGrid(w, h, 0);
  const rawNoise = makeGrid(w, h, 0);
  const rawFlood = makeGrid(w, h, 0);

  let farmCount = 0;
  let indCount = 0;
  let commCount = 0;
  let cafeCount = 0;
  let parkCount = 0;
  let warehouseCount = 0;
  let waterPlantCount = 0;
  let busHubCount = 0;
  let plazaCount = 0;
  let resCount = 0;
  let builtCount = 0;

  let sewageSupply = 18;
  let sewageDemand = 0;
  let garbageSupply = 20;
  let garbageDemand = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tile = grid[y][x];
      const t = tile.buildingType;
      const lvl = tile.level ?? 1;
      const mult = getLevelMultiplier(lvl);

      safetyGrid[y][x] = Math.round(fireGrid[y][x] * 0.5 + policeGrid[y][x] * 0.5);

      if (t === BuildingType.None) continue;
      if (t === BuildingType.Road) {
        rawNoise[y][x] = 28;
        rawFlood[y][x] = weather === 'rain' ? 42 : 16;
        continue;
      }

      builtCount++;
      if (t === BuildingType.Residential) {
        resCount++;
        sewageDemand += 3 * lvl;
        garbageDemand += 3 * lvl;
        rawNoise[y][x] = 14;
        rawFlood[y][x] = weather === 'rain' ? 34 : 12;
      } else if (t === BuildingType.Commercial) {
        commCount++;
        sewageDemand += 3 * lvl;
        garbageDemand += 4 * lvl;
        rawNoise[y][x] = 46;
        rawFlood[y][x] = weather === 'rain' ? 38 : 14;
      } else if (t === BuildingType.Cafe) {
        cafeCount++;
        sewageDemand += 2 * lvl;
        garbageDemand += 2 * lvl;
        rawNoise[y][x] = 26;
      } else if (t === BuildingType.Industrial) {
        indCount++;
        sewageDemand += 5 * lvl;
        garbageDemand += 6 * lvl;
        rawNoise[y][x] = 82;
        rawFlood[y][x] = weather === 'rain' ? 46 : 18;
      } else if (t === BuildingType.Farm) {
        farmCount++;
        rawFlood[y][x] = 8;
        rawNoise[y][x] = 10;
      } else if (t === BuildingType.Park || t === BuildingType.Sakura) {
        parkCount++;
        rawFlood[y][x] = 0;
        rawNoise[y][x] = 0;
      } else if (t === BuildingType.Plaza) {
        plazaCount++;
        sewageSupply += Math.round(8 * mult);
        rawFlood[y][x] = 2;
      } else if (t === BuildingType.Warehouse) {
        warehouseCount++;
        garbageSupply += Math.round(12 * mult);
        rawNoise[y][x] = 52;
      } else if (t === BuildingType.WaterPlant) {
        waterPlantCount++;
        sewageSupply += Math.round(32 * mult);
        garbageSupply += Math.round(10 * mult);
        rawNoise[y][x] = 35;
      } else if (t === BuildingType.BusHub) {
        busHubCount++;
        rawNoise[y][x] = 44;
      } else if (t === BuildingType.Hospital) {
        sewageDemand += 4 * lvl;
        garbageDemand += 4 * lvl;
      } else if (t === BuildingType.School) {
        sewageDemand += 3 * lvl;
        garbageDemand += 2 * lvl;
      }
    }
  }

  // Recycling policy helps waste handling
  if (policies.includes('recycling_mandate')) garbageSupply = Math.round(garbageSupply * 1.35);

  const noiseGrid = diffuseGrid(rawNoise, 1);
  const floodMitigation = Math.min(34, (parkCount + plazaCount) * 4 + waterPlantCount * 10);
  const rawFloodAdjusted = rawFlood.map((row) =>
    row.map((v) => clamp(v - floodMitigation + (weather === 'rain' ? 18 : 0), 0, 100))
  );
  const floodGrid = diffuseGrid(rawFloodAdjusted, 1);

  const { trafficGrid, busRoute, avgTraffic } = computeTrafficField(
    grid,
    transitGrid,
    policies,
    unlockedTechs
  );

  // Average service coverages across built non-road tiles
  let eduSum = 0;
  let healthSum = 0;
  let fireSum = 0;
  let policeSum = 0;
  let transitSum = 0;
  let floodSum = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = grid[y][x].buildingType;
      if (t === BuildingType.None || t === BuildingType.Road) continue;
      eduSum += educationGrid[y][x];
      healthSum += healthGrid[y][x];
      fireSum += fireGrid[y][x];
      policeSum += policeGrid[y][x];
      transitSum += transitGrid[y][x];
      floodSum += floodGrid[y][x];
    }
  }

  const denom = Math.max(1, builtCount);
  const education = Math.round(eduSum / denom);
  const health = Math.round(healthSum / denom);
  const fire = Math.round(fireSum / denom);
  const police = Math.round(policeSum / denom);
  const transit = Math.round(transitSum / denom);
  const stormwaterRisk = Math.round(floodSum / denom);

  const storageCapacity = 160 + warehouseCount * 140;
  const storageUsed = Math.round(
    Object.values(materials).reduce((sum, v) => sum + (v || 0), 0)
  );
  const freightThroughput = 20 + warehouseCount * 24 + busHubCount * 10;

  const foodRate = farmCount * 3 * seasonState.farmMod + 1;
  const foodDemand = Math.max(1, (population / 80) * 2.1);
  const foodSecurity = Math.round(
    clamp(((materials.food ?? 0) * 3.5 + (foodRate / foodDemand) * 45), 10, 100)
  );

  const epidemicRisk = Math.round(
    clamp(
      26 +
        avgPollution * 0.45 -
        health * 0.45 -
        (sewageSupply >= sewageDemand ? 10 : -22) +
        (seasonState.season === 'winter' ? 12 : 0),
      4,
      95
    )
  );

  const parkingRatio = Math.round(
    clamp(108 - avgTraffic * 0.55 + busHubCount * 18 + warehouseCount * 8, 25, 140)
  );

  const publicOpinion = Math.round(
    clamp(
      52 +
        education * 0.12 +
        health * 0.12 +
        police * 0.08 +
        transit * 0.1 +
        foodSecurity * 0.12 -
        avgTraffic * 0.18 -
        epidemicRisk * 0.15,
      15,
      100
    )
  );

  // Build 5 live Citizen Cohort Agents synced to the day-night hour
  const cohortSpecs: {
    id: string;
    name: string;
    group: CitizenCohortAgent['group'];
    share: number;
    homeDistrict: string;
    workDistrict: string;
    baseWage: number;
    color: string;
  }[] = [
    { id: 'ag-fam', name: 'Oak & Maple Families', group: 'Working Families', share: 0.3, homeDistrict: 'Northgate', workDistrict: 'Eastspire', baseWage: 62, color: '#38bdf8' },
    { id: 'ag-stu', name: 'Sky Academy Youth', group: 'Students & Youth', share: 0.2, homeDistrict: 'Northgate', workDistrict: 'Sakura Ward', baseWage: 18, color: '#facc15' },
    { id: 'ag-ret', name: 'Lantern Retail Crew', group: 'Cafe & Retail Staff', share: 0.22, homeDistrict: 'Sakura Ward', workDistrict: 'Foundry Quarter', baseWage: 44, color: '#fb923c' },
    { id: 'ag-eng', name: 'Foundry Engineers', group: 'Foundry Engineers', share: 0.16, homeDistrict: 'Eastspire', workDistrict: 'Foundry Quarter', baseWage: 78, color: '#34d399' },
    { id: 'ag-sen', name: 'Sakura Guild Seniors', group: 'Seniors & Artists', share: 0.12, homeDistrict: 'Sakura Ward', workDistrict: 'Sakura Ward', baseWage: 36, color: '#f472b6' },
  ];

  const transitStrong = busHubCount > 0 || policies.includes('free_transit');
  const cohorts: CitizenCohortAgent[] = cohortSpecs.map((spec) => {
    const act = resolveActivityForHour(displayHour, spec.group);
    const mode: CitizenCohortAgent['commuteMode'] =
      spec.group === 'Seniors & Artists'
        ? 'walk'
        : transitStrong && spec.group !== 'Foundry Engineers'
        ? 'bus'
        : spec.group === 'Students & Youth'
        ? 'bike'
        : 'car';
    const sat = Math.round(
      clamp(
        60 +
          (spec.group === 'Students & Youth' ? education * 0.22 : health * 0.12) +
          (transitStrong ? 8 : 0) +
          (foodSecurity > 60 ? 6 : -10) -
          avgTraffic * 0.14 -
          avgPollution * 0.12,
        20,
        100
      )
    );
    return {
      id: spec.id,
      name: spec.name,
      group: spec.group,
      count: Math.max(4, Math.round(population * spec.share)),
      homeDistrict: spec.homeDistrict,
      workDistrict: spec.workDistrict,
      activity: act.activity,
      scheduleNote: act.note,
      satisfaction: sat,
      commuteMode: mode,
      avgWage: Math.round(spec.baseWage * (1 + education / 260)),
      savingsRatio: Number(clamp(0.08 + sat / 420 - avgTraffic / 800, 0.04, 0.36).toFixed(2)),
      color: spec.color,
    };
  });

  const market = computeMarketCommodities(
    materials,
    population,
    farmCount,
    indCount,
    parkCount,
    commCount,
    cafeCount,
    warehouseCount,
    seasonState.farmMod,
    cycleMod
  );

  return {
    season: seasonState.season,
    seasonLabel: seasonState.label,
    seasonDay: seasonState.seasonDay,
    temperatureC: seasonState.temperatureC,
    seasonIncomeMod: seasonState.incomeMod,
    seasonPowerMod: seasonState.powerMod,
    seasonWaterMod: seasonState.waterMod,
    seasonFarmMod: seasonState.farmMod,
    trafficGrid,
    educationGrid,
    healthGrid,
    safetyGrid,
    floodGrid,
    noiseGrid,
    busRoute,
    serviceSummary: {
      education,
      health,
      fire,
      police,
      transit,
      sewageSupply,
      sewageDemand,
      garbageSupply,
      garbageDemand,
      stormwaterRisk,
      foodSecurity,
      storageUsed,
      storageCapacity,
      freightThroughput,
      avgTraffic,
      busFleetCount: busHubCount * 2 + (resCount >= 4 ? 1 : 0),
      parkingRatio,
      epidemicRisk,
      publicOpinion,
    },
    cohorts,
    market,
    tradeLimitPerAction: Math.max(5, 8 + warehouseCount * 6),
  };
}
