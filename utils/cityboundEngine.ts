/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Citybound-inspired microscopic simulation & planning engine:
 *  - Actor-model message-passing trace (inspired by `citybound/kay`)
 *  - Family & Business households with tangible & intangible resource inventories
 *  - Dynamic trade-partner market matching (price, stock, quality & A* route time)
 *  - Directed road lane graph with traffic signal phases & IDM car-following physics
 *  - A* shortest-path routing weighted by live lane travel time
 *  - Blueprint project planning (`cb_planning`) cost & impact preview
 *  - Procedural architectural recipes DSL
 */
import {
  ActorMessage,
  ArchitecturalRecipe,
  BlueprintImpact,
  BlueprintItem,
  BuildingType,
  BusinessActor,
  CityboundReport,
  FamilyActor,
  Grid,
  LaneDir,
  LaneSegment,
  LaneSignalState,
  MarketClearing,
  MarketContract,
  MaterialsInventory,
  MicroResource,
  PlannedTrip,
  TileData,
} from '../types';
import { BUILDINGS } from '../constants';

const DIRS: { dir: LaneDir; dx: number; dy: number }[] = [
  { dir: 'N', dx: 0, dy: -1 },
  { dir: 'E', dx: 1, dy: 0 },
  { dir: 'S', dx: 0, dy: 1 },
  { dir: 'W', dx: -1, dy: 0 },
];

const FAMILY_SURNAMES = [
  'Vance', 'Solis', 'Keller', 'Okafor', 'Takahashi', 'Moreau',
  'Patel', 'Lindqvist', 'Navarro', 'Chen', 'Bramwell', 'Haddad',
  'Kowalski', 'Reyes', 'Sato', 'Bennett', 'Ibrahim', 'Novak',
];

const BUSINESS_PREFIXES: Partial<Record<BuildingType, string[]>> = {
  [BuildingType.Commercial]: ['Cornerstone', 'Beacon', 'Harbor', 'Lumen', 'Skyway'],
  [BuildingType.Cafe]: ['Cloudbrew', 'Morning Mist', 'Aero Bean', 'Terrace Cup', 'Velvet Roast'],
  [BuildingType.Industrial]: ['Nimbus Works', 'Ironspire', 'Flux Fab', 'Apex Foundry', 'Aether Mill'],
  [BuildingType.Farm]: ['Suncrest Hydro', 'Verdant Plot', 'Windrow Farm', 'Greenlift'],
  [BuildingType.School]: ['Skybridge Academy', 'Horizon School', 'Meridian Hall'],
  [BuildingType.Hospital]: ['Halo Clinic', 'Stratos Medical', 'Mercy Atrium'],
  [BuildingType.FireStation]: ['Station Alpha', 'Skyward Fire'],
  [BuildingType.PoliceStation]: ['Civic Watch', 'Precinct One'],
  [BuildingType.BusHub]: ['Central Transit', 'Skyline Loop Hub'],
  [BuildingType.Warehouse]: ['Cirrus Depot', 'Cargo Spire'],
  [BuildingType.WaterPlant]: ['Mistworks Plant', 'Aquifer Core'],
};

// --- 1. Procedural Architectural Recipes DSL (Citybound aeplay.org inspired) ---

export const ARCHITECTURAL_RECIPES: ArchitecturalRecipe[] = [
  {
    id: 'nordic_timber',
    name: 'Nordic Timber',
    styleTag: 'Warm Modular',
    accent: '#f59e0b',
    summary: 'Cross-laminated wood bays with deep gable overhangs and solar clerestories.',
    rules: [
      'lot.subdivide(streetFront, width: 6m..9m)',
      'podium.extrude(stories: 1, facade: timber_slats)',
      'upper.setback(10%) -> roof.gable(pitch: 28deg)',
      'balconies.scatter(southFacing, planter: evergreen)',
    ],
    preferredTypes: [BuildingType.Residential, BuildingType.Farm, BuildingType.Park, BuildingType.Sakura],
    setbackPct: 10,
    podiumStories: 1,
    roofType: 'Gable',
  },
  {
    id: 'sky_deco',
    name: 'Sky-Deco Stepped',
    styleTag: 'Civic Heritage',
    accent: '#a78bfa',
    summary: 'Symmetrical stepped limestone massing topped with illuminated lantern crowns.',
    rules: [
      'footprint.inset(1.2m) -> arcade(ground: arches)',
      'shaft.repeat(stories: 2..4, mullions: vertical_brass)',
      'crown.step(ratio: 0.72, finial: lantern_spire)',
      'cornice.glow(mode: night_warm)',
    ],
    preferredTypes: [BuildingType.Tower, BuildingType.School, BuildingType.PoliceStation, BuildingType.FireStation],
    setbackPct: 18,
    podiumStories: 2,
    roofType: 'Crown',
  },
  {
    id: 'glass_atrium',
    name: 'Glass Atrium',
    styleTag: 'Daylight Commercial',
    accent: '#38bdf8',
    summary: 'Curtain-wall retail podiums wrapped around skylit public concourses.',
    rules: [
      'base.glaze(transparency: 0.85, awning: cantilevered)',
      'atrium.carve(center: 30%, skylight: diagrid)',
      'fins.array(orientation: solar_normal, spacing: 1.5m)',
      'rooftop.terrace(seating: modular, canopy: sail)',
    ],
    preferredTypes: [BuildingType.Commercial, BuildingType.Cafe, BuildingType.Hospital, BuildingType.BusHub],
    setbackPct: 12,
    podiumStories: 2,
    roofType: 'Atrium',
  },
  {
    id: 'terraced_courtyard',
    name: 'Terraced Courtyard',
    styleTag: 'Eco-Civic',
    accent: '#34d399',
    summary: 'Stepped green rooftops with rainwater cisterns and shaded perimeter arcades.',
    rules: [
      'block.hollow(courtyard: 40%, garden: rainwater_basin)',
      'wings.stepDown(dir: south, delta: 1_story)',
      'roof.green(substrate: sedum, solar_tilt: 18deg)',
      'walls.cladding(lime_plaster, accent: moss_trim)',
    ],
    preferredTypes: [BuildingType.WaterPlant, BuildingType.Windmill, BuildingType.Plaza],
    setbackPct: 22,
    podiumStories: 1,
    roofType: 'Terrace',
  },
  {
    id: 'industrial_sawtooth',
    name: 'Industrial Sawtooth',
    styleTag: 'Freight & Fab',
    accent: '#fb923c',
    summary: 'North-lit sawtooth factory bays with overhead gantry trusses and loading docks.',
    rules: [
      'bay.grid(span: 8m, truss: steel_exposed)',
      'roof.sawtooth(glazing: north, angle: 60deg)',
      'dock.attach(roadSide, apron: truck_bay)',
      'stack.vent(scrubber: cyclone, beacon: amber)',
    ],
    preferredTypes: [BuildingType.Industrial, BuildingType.Warehouse],
    setbackPct: 6,
    podiumStories: 1,
    roofType: 'Sawtooth',
  },
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function assignBuildingRecipe(type: BuildingType, x: number, y: number): ArchitecturalRecipe {
  const matches = ARCHITECTURAL_RECIPES.filter((r) => r.preferredTypes.includes(type));
  if (matches.length > 0) {
    return matches[deterministicHash(`${type}:${x},${y}`) % matches.length];
  }
  return ARCHITECTURAL_RECIPES[deterministicHash(`${type}:${x},${y}`) % ARCHITECTURAL_RECIPES.length];
}

// --- 2. Intelligent Driver Model (IDM) Car-Following Physics ---

export interface IdmParams {
  currentSpeedMs: number;    // v (m/s)
  desiredSpeedMs: number;    // v0 (m/s)
  gapMeters: number;         // s bumper-to-bumper (m)
  approachingSpeedMs: number;// dv = v - v_lead (m/s)
  maxAccel?: number;         // a (m/s^2)
  comfortDecel?: number;     // b (m/s^2)
  minGap?: number;           // s0 (m)
  timeHeadway?: number;      // T (s)
}

/**
 * Standard Treiber-Hennecke-Helbing Intelligent Driver Model acceleration.
 */
export function stepIdmAcceleration(p: IdmParams): number {
  const aMax = p.maxAccel ?? 1.6;
  const b = p.comfortDecel ?? 2.0;
  const s0 = p.minGap ?? 2.2;
  const T = p.timeHeadway ?? 1.4;
  const v = Math.max(0, p.currentSpeedMs);
  const v0 = Math.max(1, p.desiredSpeedMs);
  const s = Math.max(0.5, p.gapMeters);
  const dv = p.approachingSpeedMs;

  const sStar = s0 + Math.max(0, v * T + (v * dv) / (2 * Math.sqrt(aMax * b)));
  const freeTerm = 1 - Math.pow(v / v0, 4);
  const interactionTerm = Math.pow(sStar / s, 2);
  const rawAccel = aMax * (freeTerm - interactionTerm);
  return Math.max(-4.5, Math.min(aMax, Number(rawAccel.toFixed(2))));
}

/**
 * Equilibrium/relaxed IDM speed (kph) given vehicle count on a ~40m tile segment.
 */
export function solveIdmSegmentMetrics(
  speedLimitKph: number,
  vehicleCount: number,
  signalBlocked: boolean
): { speedKph: number; accel: number; gapMeters: number; congestion: number } {
  const segmentLengthM = 40;
  const vehicleLenM = 4.6;
  const v0 = speedLimitKph / 3.6;

  if (vehicleCount <= 0) {
    return {
      speedKph: signalBlocked ? Math.round(speedLimitKph * 0.55) : speedLimitKph,
      accel: signalBlocked ? -0.4 : 0.0,
      gapMeters: 36,
      congestion: 0,
    };
  }

  const gapMeters = Math.max(
    1.2,
    (segmentLengthM - vehicleCount * vehicleLenM) / Math.max(1, vehicleCount)
  );
  const capacity = Math.max(1, Math.floor(segmentLengthM / (vehicleLenM + 3.2)));
  const congestion = Math.min(1, vehicleCount / capacity);
  const baseSpeedMs = signalBlocked
    ? v0 * Math.max(0.14, 0.42 - congestion * 0.28)
    : v0 * Math.max(0.18, 1 - Math.pow(congestion, 1.35) * 0.82);

  const approachingMs = signalBlocked ? baseSpeedMs * 0.5 : congestion * baseSpeedMs * 0.25;
  const accel = stepIdmAcceleration({
    currentSpeedMs: baseSpeedMs,
    desiredSpeedMs: v0,
    gapMeters,
    approachingSpeedMs: approachingMs,
  });

  return {
    speedKph: Math.max(4, Math.min(speedLimitKph, Math.round(baseSpeedMs * 3.6))),
    accel,
    gapMeters: Number(gapMeters.toFixed(1)),
    congestion: Number(congestion.toFixed(2)),
  };
}

// --- 3. Directed Road Lane Graph & Traffic Signals ---

export function buildLaneGraph(
  grid: Grid,
  trafficGrid?: number[][],
  displayHour = 9
): {
  lanes: LaneSegment[];
  byCoord: Map<string, LaneSegment[]>;
  intersectionCount: number;
} {
  const size = grid.length;
  const lanes: LaneSegment[] = [];
  const byCoord = new Map<string, LaneSegment[]>();
  const signalCycle = Math.floor(displayHour * 60) % 2; // alternates N/S vs E/W green
  let intersectionCount = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x].buildingType !== BuildingType.Road) continue;
      const neighbors = DIRS.filter(({ dx, dy }) => {
        const nx = x + dx;
        const ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < size && ny < size && grid[ny][nx].buildingType === BuildingType.Road;
      });
      const isIntersection = neighbors.length >= 3;
      if (isIntersection) intersectionCount++;

      const signalState: LaneSignalState = isIntersection
        ? signalCycle === 0 ? 'NS_GREEN' : 'EW_GREEN'
        : 'FREE';

      const load = trafficGrid?.[y]?.[x] ?? 0;
      // Map normalized trafficGrid load (0..1) into discrete vehicles per 40m lane
      const rushFactor = (displayHour >= 7 && displayHour <= 9.5) || (displayHour >= 16.5 && displayHour <= 19) ? 1.25 : 0.85;
      const vehicleCount = Math.round(Math.max(0, Math.min(6, load * 5.2 * rushFactor)));
      const speedLimitKph = isIntersection ? 34 : 46;

      const tileLanes: LaneSegment[] = [];
      for (const n of neighbors) {
        const isNS = n.dir === 'N' || n.dir === 'S';
        const signalBlocked =
          (signalState === 'NS_GREEN' && !isNS) ||
          (signalState === 'EW_GREEN' && isNS);
        const dirLoad = Math.max(0, Math.min(6, vehicleCount + (signalBlocked ? 1 : 0)));
        const idm = solveIdmSegmentMetrics(speedLimitKph, dirLoad, signalBlocked);
        const lane: LaneSegment = {
          id: `${x},${y}:${n.dir}`,
          x,
          y,
          dir: n.dir,
          toX: x + n.dx,
          toY: y + n.dy,
          speedLimitKph,
          currentSpeedKph: idm.speedKph,
          idmAccel: idm.accel,
          gapMeters: idm.gapMeters,
          vehicleCount: dirLoad,
          congestion: idm.congestion,
          signalState,
          isIntersection,
        };
        lanes.push(lane);
        tileLanes.push(lane);
      }
      byCoord.set(`${x},${y}`, tileLanes);
    }
  }

  return { lanes, byCoord, intersectionCount };
}

// --- 4. A* Shortest-Path Router Weighted by Live Lane Travel Time ---

function nearestRoadTile(grid: Grid, x: number, y: number): { x: number; y: number } | null {
  if (grid[y]?.[x]?.buildingType === BuildingType.Road) return { x, y };
  for (const { dx, dy } of DIRS) {
    const nx = x + dx;
    const ny = y + dy;
    if (grid[ny]?.[nx]?.buildingType === BuildingType.Road) return { x: nx, y: ny };
  }
  // fallback: radius 2
  let best: { x: number; y: number; dist: number } | null = null;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (grid[ny]?.[nx]?.buildingType === BuildingType.Road) {
        const dist = Math.abs(dx) + Math.abs(dy);
        if (!best || dist < best.dist) best = { x: nx, y: ny, dist };
      }
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

export function findLaneRouteAStar(
  grid: Grid,
  byCoord: Map<string, LaneSegment[]>,
  from: { x: number; y: number },
  to: { x: number; y: number }
): { path: { x: number; y: number }[]; travelTimeMin: number; avgSpeedKph: number; congestionLevel: number } {
  const startRoad = nearestRoadTile(grid, from.x, from.y);
  const endRoad = nearestRoadTile(grid, to.x, to.y);
  if (!startRoad || !endRoad) {
    const manhattan = Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
    return {
      path: [from, to],
      travelTimeMin: Number((manhattan * 2.4 + 2).toFixed(1)),
      avgSpeedKph: 14,
      congestionLevel: 0.25,
    };
  }

  const startKey = `${startRoad.x},${startRoad.y}`;
  const endKey = `${endRoad.x},${endRoad.y}`;
  if (startKey === endKey) {
    return { path: [from, startRoad, to], travelTimeMin: 1.0, avgSpeedKph: 40, congestionLevel: 0.05 };
  }

  const gScore = new Map<string, number>([[startKey, 0]]);
  const fScore = new Map<string, number>([
    [startKey, (Math.abs(startRoad.x - endRoad.x) + Math.abs(startRoad.y - endRoad.y)) * 0.45],
  ]);
  const cameFrom = new Map<string, string>();
  const edgeMeta = new Map<string, { speedKph: number; congestion: number }>();
  const open = new Set<string>([startKey]);
  const closed = new Set<string>();

  let guard = 0;
  while (open.size > 0 && guard++ < 400) {
    let current = '';
    let bestF = Infinity;
    for (const k of open) {
      const f = fScore.get(k) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = k;
      }
    }
    if (!current) break;
    if (current === endKey) {
      const roadPath: { x: number; y: number }[] = [];
      let cur: string | undefined = current;
      let totalSpeed = 0;
      let totalCong = 0;
      let hops = 0;
      while (cur) {
        const [cx, cy] = cur.split(',').map(Number);
        roadPath.push({ x: cx, y: cy });
        const meta = edgeMeta.get(cur);
        if (meta) {
          totalSpeed += meta.speedKph;
          totalCong += meta.congestion;
          hops++;
        }
        cur = cameFrom.get(cur);
      }
      roadPath.reverse();
      const fullPath = [from, ...roadPath, to];
      const travelTimeMin = Number(((gScore.get(endKey) ?? 1) * 1.15 + 0.6).toFixed(1));
      return {
        path: fullPath,
        travelTimeMin,
        avgSpeedKph: hops > 0 ? Math.round(totalSpeed / hops) : 38,
        congestionLevel: hops > 0 ? Number((totalCong / hops).toFixed(2)) : 0,
      };
    }

    open.delete(current);
    closed.add(current);

    const outgoing = byCoord.get(current) ?? [];
    for (const lane of outgoing) {
      const nk = `${lane.toX},${lane.toY}`;
      if (closed.has(nk)) continue;
      // edge weight = travel time in minutes for ~0.25 km equivalent block at live IDM speed
      const stepCost = 15 / Math.max(6, lane.currentSpeedKph);
      const tentativeG = (gScore.get(current) ?? Infinity) + stepCost;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current);
        edgeMeta.set(nk, { speedKph: lane.currentSpeedKph, congestion: lane.congestion });
        gScore.set(nk, tentativeG);
        const h = (Math.abs(lane.toX - endRoad.x) + Math.abs(lane.toY - endRoad.y)) * (15 / 46);
        fScore.set(nk, tentativeG + h);
        open.add(nk);
      }
    }
  }

  const manhattan = Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  return {
    path: [from, to],
    travelTimeMin: Number((manhattan * 2.1 + 1.5).toFixed(1)),
    avgSpeedKph: 18,
    congestionLevel: 0.35,
  };
}

// --- 5. Micro-Economy: Families, Businesses, Market Matching & Actor Messages ---

function getActivityForHour(hour: number): FamilyActor['activity'] {
  if (hour < 6.5 || hour >= 22.5) return 'Sleep';
  if (hour < 7.5) return 'Breakfast';
  if (hour < 9) return 'Commute';
  if (hour < 12) return 'Work';
  if (hour < 13.5) return 'Lunch';
  if (hour < 17) return 'Work';
  if (hour < 19.5) return 'Shop';
  return 'Leisure';
}

function businessRole(type: BuildingType): { out: MicroResource; input: MicroResource | null; staff: number; baseWage: number } | null {
  switch (type) {
    case BuildingType.Farm:
      return { out: 'groceries', input: null, staff: 6, baseWage: 28 };
    case BuildingType.Industrial:
      return { out: 'materials', input: null, staff: 10, baseWage: 36 };
    case BuildingType.Warehouse:
      return { out: 'goods', input: 'materials', staff: 6, baseWage: 32 };
    case BuildingType.Commercial:
      return { out: 'goods', input: 'materials', staff: 8, baseWage: 38 };
    case BuildingType.Cafe:
      return { out: 'recreation', input: 'groceries', staff: 5, baseWage: 30 };
    case BuildingType.Hospital:
      return { out: 'health', input: 'goods', staff: 10, baseWage: 54 };
    case BuildingType.School:
      return { out: 'services', input: null, staff: 8, baseWage: 44 };
    default:
      return null;
  }
}

export function buildMicroActors(
  grid: Grid,
  day: number,
  displayHour: number,
  happiness: number
): { families: FamilyActor[]; businesses: BusinessActor[] } {
  const families: FamilyActor[] = [];
  const businesses: BusinessActor[] = [];
  const size = grid.length;
  const activity = getActivityForHour(displayHour);

  const tiles: TileData[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = grid[y][x];
      if (t.buildingType !== BuildingType.None && t.buildingType !== BuildingType.Road) {
        tiles.push(t);
      }
    }
  }

  for (const t of tiles) {
    const lvl = t.level ?? 1;
    const role = businessRole(t.buildingType);
    if (role && businesses.length < 24) {
      const prefixes = BUSINESS_PREFIXES[t.buildingType] ?? ['SkyCorp'];
      const h = deterministicHash(`${t.x},${t.y},${t.buildingType}`);
      const maxStaff = role.staff * lvl;
      const fillRatio = Math.min(1, 0.72 + (happiness / 100) * 0.28);
      const staff = Math.max(1, Math.round(maxStaff * fillRatio));
      const recipe = assignBuildingRecipe(t.buildingType, t.x, t.y);
      const maxStock = 24 * lvl;
      const cyclePulse = 0.45 + 0.45 * Math.sin((day * 1.3 + h % 7) * 0.7);
      const stock = Math.max(2, Math.round(maxStock * Math.min(0.96, cyclePulse + 0.12)));
      const priceMult = Number((0.88 + ((h % 19) / 100) * 1.5).toFixed(2));
      const cash = Math.round((420 + lvl * 280) * (0.75 + (happiness / 100) * 0.5) + (h % 160));
      businesses.push({
        id: `biz-${t.x}-${t.y}`,
        label: `${prefixes[h % prefixes.length]} (${t.x},${t.y})`,
        kind: t.buildingType,
        tileKey: `${t.x},${t.y}`,
        x: t.x,
        y: t.y,
        staff,
        maxStaff,
        wageRate: Math.round(role.baseWage * (1 + (lvl - 1) * 0.18)),
        priceMult,
        cash,
        stock,
        maxStock,
        outputResource: role.out,
        inputResource: role.input,
        profitMargin: Number((0.08 + (happiness / 100) * 0.22 - (priceMult - 1) * 0.15).toFixed(2)),
        recipeId: recipe.id,
      });
    }
  }

  for (const t of tiles) {
    if (t.buildingType !== BuildingType.Residential || families.length >= 18) continue;
    const lvl = t.level ?? 1;
    const h = deterministicHash(`fam:${t.x},${t.y}`);
    const surname = FAMILY_SURNAMES[(h + families.length * 5) % FAMILY_SURNAMES.length];
    const wealthTier: FamilyActor['wealthTier'] =
      lvl >= 3 ? 'High' : lvl === 2 ? 'Middle' : h % 3 === 0 ? 'Middle' : 'Low';
    const workBiz = businesses.length > 0 ? businesses[h % businesses.length] : null;
    const shopCandidates = businesses.filter((b) => b.outputResource === 'goods' || b.outputResource === 'groceries' || b.outputResource === 'recreation');
    const shopBiz = shopCandidates.length > 0 ? shopCandidates[(h + 3) % shopCandidates.length] : null;

    const money = (wealthTier === 'High' ? 980 : wealthTier === 'Middle' ? 490 : 210) + (h % 140) + Math.min(220, day * 6);
    const sleep = activity === 'Sleep' ? Math.min(100, 62 + (displayHour < 6.5 ? displayHour * 5 : 22)) : Math.max(32, 92 - Math.abs(displayHour - 7) * 3.8);
    const groceries = Math.max(1, 5 - Math.floor((displayHour % 12) / 3) + lvl);
    const goods = Math.max(1, 2 + (lvl - 1) * 2 + (h % 3));
    const health = Math.min(100, Math.round(62 + happiness * 0.36));
    const recreation = Math.min(100, Math.round(activity === 'Leisure' || activity === 'Shop' ? 82 : 52 + happiness * 0.25));
    const satisfaction = Math.round((sleep * 0.2 + health * 0.3 + recreation * 0.2 + Math.min(100, groceries * 18) * 0.15 + Math.min(100, money / 6) * 0.15));

    families.push({
      id: `fam-${t.x}-${t.y}`,
      label: `${surname} Household`,
      homeKey: `${t.x},${t.y}`,
      homeX: t.x,
      homeY: t.y,
      workKey: workBiz ? workBiz.tileKey : null,
      shopKey: shopBiz ? shopBiz.tileKey : null,
      members: 2 + (lvl - 1) + (h % 2),
      wealthTier,
      activity,
      inventory: {
        money,
        groceries,
        goods,
        sleep: Math.round(sleep),
        health,
        recreation,
      },
      satisfaction: Math.max(20, Math.min(100, satisfaction)),
    });
  }

  return { families, businesses };
}

export interface TradePartnerCandidate {
  supplier: BusinessActor;
  routeTimeMin: number;
  routeSteps: number;
}

/**
 * Citybound utility formula: quality * stockFactor / (unitPrice * (1 + alpha * routeTimeMin))
 */
export function scoreTradePartner(
  basePrice: number,
  candidate: TradePartnerCandidate
): { unitPrice: number; utilityScore: number } {
  const unitPrice = Math.max(1, Math.round(basePrice * candidate.supplier.priceMult));
  const stockFactor = 0.5 + 0.5 * Math.min(1, candidate.supplier.stock / Math.max(1, candidate.supplier.maxStock));
  const quality = 0.9 + Math.min(0.4, candidate.supplier.profitMargin * 0.5 + 0.12);
  const utility = (quality * stockFactor * 100) / (unitPrice * (1 + 0.08 * Math.max(0.5, candidate.routeTimeMin)));
  return { unitPrice, utilityScore: Number(utility.toFixed(2)) };
}

const RESOURCE_BASE_PRICES: Record<MicroResource, { label: string; price: number }> = {
  money: { label: 'Currency', price: 1 },
  groceries: { label: 'Groceries', price: 18 },
  goods: { label: 'Retail Goods', price: 42 },
  materials: { label: 'Raw Materials', price: 28 },
  workforce: { label: 'Labor Hours', price: 34 },
  recreation: { label: 'Leisure', price: 22 },
  health: { label: 'Healthcare', price: 65 },
  services: { label: 'Education/Svc', price: 48 },
};

export function computeCityboundReport(params: {
  grid: Grid;
  trafficGrid?: number[][];
  day: number;
  displayHour: number;
  happiness: number;
}): CityboundReport {
  const { grid, trafficGrid, day, displayHour, happiness } = params;
  const { lanes, byCoord, intersectionCount } = buildLaneGraph(grid, trafficGrid, displayHour);
  const { families, businesses } = buildMicroActors(grid, day, displayHour, happiness);

  const contracts: MarketContract[] = [];
  const trips: PlannedTrip[] = [];
  const messages: ActorMessage[] = [];
  const recipeCounts: Record<string, number> = {};

  // Recipe counts across entire grid
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid.length; x++) {
      const t = grid[y][x];
      if (t.buildingType === BuildingType.None || t.buildingType === BuildingType.Road) continue;
      const r = assignBuildingRecipe(t.buildingType, x, y);
      recipeCounts[r.id] = (recipeCounts[r.id] ?? 0) + 1;
    }
  }

  let msgIdx = 0;
  const pushMsg = (
    fromId: string,
    fromLabel: string,
    toId: string,
    toLabel: string,
    type: ActorMessage['type'],
    summary: string,
    resource?: MicroResource,
    qty?: number,
    price?: number
  ) => {
    if (messages.length >= 28) return;
    messages.push({
      id: `m-${day}-${msgIdx++}`,
      day,
      hour: Number(displayHour.toFixed(1)),
      fromId,
      fromLabel,
      toId,
      toLabel,
      type,
      resource,
      qty,
      price,
      summary,
    });
  };

  // Supply & Demand accumulators for market clearing
  const supplyByRes: Record<MicroResource, number> = {
    money: 0, groceries: 0, goods: 0, materials: 0, workforce: 0, recreation: 0, health: 0, services: 0,
  };
  const demandByRes: Record<MicroResource, number> = {
    money: 0, groceries: 0, goods: 0, materials: 0, workforce: 0, recreation: 0, health: 0, services: 0,
  };

  for (const b of businesses) {
    supplyByRes[b.outputResource] += b.stock;
    if (b.inputResource) demandByRes[b.inputResource] += Math.ceil(b.maxStock * 0.45);
    demandByRes.workforce += b.maxStaff;
  }
  for (const f of families) {
    supplyByRes.workforce += Math.max(1, f.members - 1);
    demandByRes.groceries += f.members * 2;
    demandByRes.goods += Math.ceil(f.members * 0.9);
    demandByRes.recreation += Math.ceil(f.members * 0.8);
    demandByRes.health += 1;
  }

  // Match Businesses to upstream suppliers via utility score + A* route
  for (const buyer of businesses) {
    if (!buyer.inputResource) continue;
    const suppliers = businesses.filter((s) => s.id !== buyer.id && s.outputResource === buyer.inputResource);
    if (suppliers.length === 0) continue;

    let best: { sup: BusinessActor; unitPrice: number; score: number; route: ReturnType<typeof findLaneRouteAStar> } | null = null;
    for (const sup of suppliers) {
      const route = findLaneRouteAStar(grid, byCoord, { x: sup.x, y: sup.y }, { x: buyer.x, y: buyer.y });
      const scored = scoreTradePartner(RESOURCE_BASE_PRICES[buyer.inputResource].price, {
        supplier: sup,
        routeTimeMin: route.travelTimeMin,
        routeSteps: Math.max(1, route.path.length - 1),
      });
      if (!best || scored.utilityScore > best.score) {
        best = { sup, unitPrice: scored.unitPrice, score: scored.utilityScore, route };
      }
    }

    if (best) {
      const qty = Math.max(1, Math.min(best.sup.stock, 4));
      contracts.push({
        id: `c-${best.sup.id}-${buyer.id}`,
        resource: buyer.inputResource,
        supplierId: best.sup.id,
        supplierLabel: best.sup.label,
        supplierX: best.sup.x,
        supplierY: best.sup.y,
        buyerId: buyer.id,
        buyerLabel: buyer.label,
        buyerX: buyer.x,
        buyerY: buyer.y,
        unitPrice: best.unitPrice,
        qty,
        routeSteps: Math.max(1, best.route.path.length - 1),
        routeTimeMin: best.route.travelTimeMin,
        utilityScore: best.score,
      });
      if (trips.length < 18) {
        trips.push({
          id: `t-fr-${buyer.id}`,
          kind: 'Freight',
          actorLabel: `${best.sup.label} → ${buyer.label}`,
          from: { x: best.sup.x, y: best.sup.y },
          to: { x: buyer.x, y: buyer.y },
          path: best.route.path,
          travelTimeMin: best.route.travelTimeMin,
          avgSpeedKph: best.route.avgSpeedKph,
          congestionLevel: best.route.congestionLevel,
        });
      }
      pushMsg(
        buyer.id,
        buyer.label,
        best.sup.id,
        best.sup.label,
        'TRADE_ACCEPT',
        `Contracted ${qty} ${buyer.inputResource} @ $${best.unitPrice} (${best.route.travelTimeMin}m)`,
        buyer.inputResource,
        qty,
        best.unitPrice
      );
      pushMsg(
        best.sup.id,
        best.sup.label,
        buyer.id,
        buyer.label,
        'STOCK_DELIVER',
        `Dispatched freight (${qty} ${buyer.inputResource}) via ${best.route.path.length} lane nodes`,
        buyer.inputResource,
        qty,
        best.unitPrice
      );
    }
  }

  // Match Families to best grocery/goods shop + commute trip
  for (const fam of families) {
    const targetRes: MicroResource = fam.activity === 'Leisure' ? 'recreation' : fam.activity === 'Shop' ? 'goods' : 'groceries';
    const shops = businesses.filter((b) => b.outputResource === targetRes || b.outputResource === 'goods');
    if (shops.length > 0 && contracts.length < 28) {
      let best: { sup: BusinessActor; unitPrice: number; score: number; route: ReturnType<typeof findLaneRouteAStar> } | null = null;
      for (const sup of shops.slice(0, 6)) {
        const route = findLaneRouteAStar(grid, byCoord, { x: fam.homeX, y: fam.homeY }, { x: sup.x, y: sup.y });
        const scored = scoreTradePartner(RESOURCE_BASE_PRICES[sup.outputResource].price, {
          supplier: sup,
          routeTimeMin: route.travelTimeMin,
          routeSteps: Math.max(1, route.path.length - 1),
        });
        if (!best || scored.utilityScore > best.score) {
          best = { sup, unitPrice: scored.unitPrice, score: scored.utilityScore, route };
        }
      }
      if (best) {
        const qty = Math.min(3, Math.max(1, Math.floor(fam.members * 0.7)));
        contracts.push({
          id: `cf-${fam.id}-${best.sup.id}`,
          resource: best.sup.outputResource,
          supplierId: best.sup.id,
          supplierLabel: best.sup.label,
          supplierX: best.sup.x,
          supplierY: best.sup.y,
          buyerId: fam.id,
          buyerLabel: fam.label,
          buyerX: fam.homeX,
          buyerY: fam.homeY,
          unitPrice: best.unitPrice,
          qty,
          routeSteps: Math.max(1, best.route.path.length - 1),
          routeTimeMin: best.route.travelTimeMin,
          utilityScore: best.score,
        });
        if (trips.length < 22) {
          trips.push({
            id: `t-fam-${fam.id}`,
            kind: fam.activity === 'Leisure' ? 'Leisure' : fam.activity === 'Shop' ? 'Shop' : 'Commute',
            actorLabel: fam.label,
            from: { x: fam.homeX, y: fam.homeY },
            to: { x: best.sup.x, y: best.sup.y },
            path: best.route.path,
            travelTimeMin: best.route.travelTimeMin,
            avgSpeedKph: best.route.avgSpeedKph,
            congestionLevel: best.route.congestionLevel,
          });
        }
        pushMsg(
          fam.id,
          fam.label,
          best.sup.id,
          best.sup.label,
          'TRADE_OFFER',
          `BUY ${qty} ${best.sup.outputResource} @ $${best.unitPrice} (score ${best.score})`,
          best.sup.outputResource,
          qty,
          best.unitPrice
        );
      }
    }

    if (fam.workKey) {
      const biz = businesses.find((b) => b.tileKey === fam.workKey);
      if (biz) {
        pushMsg(
          biz.id,
          biz.label,
          fam.id,
          fam.label,
          'PAY_WAGE',
          `Paid shift wage $${biz.wageRate} to ${fam.label}`,
          'money',
          1,
          biz.wageRate
        );
      }
    }
  }

  // Flag congested lanes as actor messages
  const congestedLanes = [...lanes].sort((a, b) => b.congestion - a.congestion).slice(0, 3);
  for (const l of congestedLanes) {
    if (l.congestion < 0.35) continue;
    pushMsg(
      l.id,
      `Lane (${l.x},${l.y}:${l.dir})`,
      'traffic-ctl',
      'Signal Controller',
      'LANE_CONGEST',
      `IDM gap ${l.gapMeters}m · ${l.currentSpeedKph}/${l.speedLimitKph} km/h (${Math.round(l.congestion * 100)}% load)`
    );
  }

  // Market clearing price solver
  const marketKeys: MicroResource[] = ['groceries', 'goods', 'materials', 'workforce', 'recreation', 'health', 'services'];
  const markets: MarketClearing[] = marketKeys.map((res) => {
    const meta = RESOURCE_BASE_PRICES[res];
    const sup = Math.max(0, supplyByRes[res]);
    const dem = Math.max(0, demandByRes[res]);
    const ratio = sup === 0 ? (dem > 0 ? 1.65 : 1) : Math.max(0.62, Math.min(1.85, dem / sup));
    const clearingPrice = Math.max(1, Math.round(meta.price * (0.45 + 0.55 * ratio)));
    const denom = Math.max(1, sup + dem);
    const balancePct = Math.round(((sup - dem) / denom) * 100);
    return {
      resource: res,
      label: meta.label,
      basePrice: meta.price,
      clearingPrice,
      supply: sup,
      demand: dem,
      balancePct,
    };
  });

  const avgSpeedKph = lanes.length > 0
    ? Math.round(lanes.reduce((a, l) => a + l.currentSpeedKph, 0) / lanes.length)
    : 0;
  const avgGapMeters = lanes.length > 0
    ? Number((lanes.reduce((a, l) => a + l.gapMeters, 0) / lanes.length).toFixed(1))
    : 0;
  const avgCongestion = lanes.length > 0
    ? Number((lanes.reduce((a, l) => a + l.congestion, 0) / lanes.length).toFixed(2))
    : 0;
  const avgFamilySatisfaction = families.length > 0
    ? Math.round(families.reduce((a, f) => a + f.satisfaction, 0) / families.length)
    : 0;
  const avgRouteMin = trips.length > 0
    ? Number((trips.reduce((a, t) => a + t.travelTimeMin, 0) / trips.length).toFixed(1))
    : 0;
  const totalHouseholdCash = families.reduce((a, f) => a + f.inventory.money, 0);

  return {
    families,
    businesses,
    contracts: contracts.sort((a, b) => b.utilityScore - a.utilityScore),
    markets,
    lanes,
    trips,
    messages,
    recipeCounts,
    summary: {
      actorCount: families.length + businesses.length + lanes.length,
      familyCount: families.length,
      businessCount: businesses.length,
      laneCount: lanes.length,
      intersectionCount,
      activeTrips: trips.length,
      contractCount: contracts.length,
      avgSpeedKph,
      avgGapMeters,
      avgCongestion,
      avgFamilySatisfaction,
      avgRouteMin,
      totalHouseholdCash,
    },
  };
}

// --- 6. Blueprint Project Planning (`cb_planning`) ---

export function computeBlueprintImpact(
  blueprints: BlueprintItem[],
  grid: Grid,
  money: number,
  materials: MaterialsInventory
): BlueprintImpact {
  const totalMaterials: MaterialsInventory = {
    wood: 0, stone: 0, steel: 0, glass: 0, goods: 0, coffee: 0, food: 0,
  };
  let totalMoney = 0;
  let populationDelta = 0;
  let jobsDelta = 0;
  let powerDelta = 0;
  let waterDelta = 0;
  let roadConnectedCount = 0;

  const stagedRoads = new Set<string>(
    blueprints.filter((b) => b.buildingType === BuildingType.Road).map((b) => `${b.x},${b.y}`)
  );

  for (const bp of blueprints) {
    const cfg = BUILDINGS[bp.buildingType];
    totalMoney += bp.costMoney || cfg?.cost || 0;
    for (const [k, v] of Object.entries(bp.costMaterials ?? {})) {
      const key = k as keyof MaterialsInventory;
      totalMaterials[key] = (totalMaterials[key] ?? 0) + (v ?? 0);
    }

    switch (bp.buildingType) {
      case BuildingType.Residential:
        populationDelta += 14;
        powerDelta -= 4;
        waterDelta -= 4;
        break;
      case BuildingType.Commercial:
        jobsDelta += 12;
        powerDelta -= 5;
        waterDelta -= 3;
        break;
      case BuildingType.Cafe:
        jobsDelta += 6;
        powerDelta -= 3;
        waterDelta -= 2;
        break;
      case BuildingType.Industrial:
        jobsDelta += 16;
        powerDelta -= 8;
        waterDelta -= 5;
        break;
      case BuildingType.Farm:
        jobsDelta += 6;
        powerDelta -= 2;
        waterDelta -= 6;
        break;
      case BuildingType.Windmill:
        powerDelta += 26;
        break;
      case BuildingType.WaterPlant:
        waterDelta += 28;
        powerDelta -= 6;
        break;
      case BuildingType.Plaza:
        waterDelta += 14;
        break;
      case BuildingType.School:
      case BuildingType.Hospital:
      case BuildingType.FireStation:
      case BuildingType.PoliceStation:
      case BuildingType.BusHub:
      case BuildingType.Warehouse:
        jobsDelta += 8;
        powerDelta -= 5;
        waterDelta -= 4;
        break;
      default:
        break;
    }

    if (bp.buildingType === BuildingType.Road) {
      roadConnectedCount++;
    } else {
      const adjacentRoad = DIRS.some(({ dx, dy }) => {
        const nx = bp.x + dx;
        const ny = bp.y + dy;
        return (
          grid[ny]?.[nx]?.buildingType === BuildingType.Road ||
          stagedRoads.has(`${nx},${ny}`)
        );
      });
      if (adjacentRoad) roadConnectedCount++;
    }
  }

  const affordableMoney = money >= totalMoney;
  const affordableMaterials = (Object.keys(totalMaterials) as (keyof MaterialsInventory)[]).every(
    (k) => (materials[k] ?? 0) >= (totalMaterials[k] ?? 0)
  );

  return {
    count: blueprints.length,
    totalMoney,
    totalMaterials,
    populationDelta,
    jobsDelta,
    powerDelta,
    waterDelta,
    roadConnectedCount,
    affordableMoney,
    affordableMaterials,
  };
}
