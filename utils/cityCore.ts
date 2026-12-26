/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  BudgetBreakdown,
  BuildingCategory,
  BuildingConfig,
  BuildingEntity,
  BuildingStatus,
  BuildingType,
  CausalFactor,
  CityAlert,
  CityIntelligenceReport,
  CitySaveData,
  DistrictSummary,
  EconomicCycle,
  Grid,
  HistoryPoint,
  HouseholdCohortSummary,
  MaterialType,
  MaterialsInventory,
  OverlayMode,
  PolicyConfig,
  PolicyId,
  SaveSlotMeta,
  TaxRates,
  TechConfig,
  TechId,
  TileData,
  TileMetrics,
  WeatherType,
  WorldEventState,
} from '../types';
import { getLevelMultiplier } from './simulation';

export const SAVE_VERSION = 3;
export const SAVE_KEY_PREFIX = 'skymetropolis_save_slot_';
export const DEFAULT_TAX_RATES: TaxRates = {
  residential: 8,
  commercial: 8,
  industrial: 8,
};
export const BOND_CHUNK = 1000;
export const BOND_DAILY_RATE = 0.015; // 1.5% per day interest on municipal debt
export const MAX_DEBT = 5000;

export const OVERLAY_OPTIONS: {
  id: OverlayMode;
  label: string;
  description: string;
  lowLabel: string;
  highLabel: string;
  lowColor: string;
  highColor: string;
}[] = [
  { id: 'none', label: 'Normal', description: 'Standard scenic city view', lowLabel: '', highLabel: '', lowColor: '#475569', highColor: '#475569' },
  { id: 'landValue', label: 'Land Value', description: 'Property desirability with distance decay from parks, water & shops', lowLabel: 'Low', highLabel: 'Prime', lowColor: '#475569', highColor: '#fbbf24' },
  { id: 'pollution', label: 'Pollution', description: 'Industrial air emissions offset by parks & sakura groves', lowLabel: 'Clean', highLabel: 'Heavy', lowColor: '#10b981', highColor: '#ef4444' },
  { id: 'road', label: 'Road Access', description: 'BFS road-network connectivity from every building to town avenues', lowLabel: 'Isolated', highLabel: 'Linked', lowColor: '#f43f5e', highColor: '#38bdf8' },
  { id: 'power', label: 'Power Grid', description: 'Local electricity delivery score based on generation & turbine proximity', lowLabel: 'Brownout', highLabel: 'Optimal', lowColor: '#f43f5e', highColor: '#fde047' },
  { id: 'water', label: 'Water Flow', description: 'Sky-spring pressure & water tower/pond distribution', lowLabel: 'Dry', highLabel: 'Full', lowColor: '#f97316', highColor: '#38bdf8' },
  { id: 'condition', label: 'Condition', description: 'Structural health affected by age, weather & maintenance', lowLabel: 'Worn', highLabel: 'Mint', lowColor: '#ef4444', highColor: '#34d399' },
  { id: 'fireRisk', label: 'Fire Risk', description: 'Ignition risk from age, industrial hazard, density & water access', lowLabel: 'Safe', highLabel: 'High', lowColor: '#22c55e', highColor: '#f97316' },
  { id: 'traffic', label: 'Traffic Flow', description: 'Road congestion from commute & freight trips minus transit hubs', lowLabel: 'Free', highLabel: 'Jammed', lowColor: '#22c55e', highColor: '#ef4444' },
  { id: 'education', label: 'Education', description: 'Road-network BFS school coverage & workforce skill reach', lowLabel: 'None', highLabel: 'Full', lowColor: '#475569', highColor: '#facc15' },
  { id: 'health', label: 'Healthcare', description: 'Road-network BFS hospital coverage & clinic response reach', lowLabel: 'Low', highLabel: 'Strong', lowColor: '#f43f5e', highColor: '#34d399' },
  { id: 'safety', label: 'Fire & Police', description: 'Combined road-connected emergency patrol & fire station reach', lowLabel: 'Weak', highLabel: 'Guarded', lowColor: '#f97316', highColor: '#3b82f6' },
  { id: 'floodRisk', label: 'Stormwater', description: 'Runoff & flood exposure offset by parks, ponds & treatment plants', lowLabel: 'Dry', highLabel: 'Flood', lowColor: '#10b981', highColor: '#0ea5e9' },
  { id: 'noise', label: 'Noise', description: 'Diffused sound levels from roads, factories, depots & hubs', lowLabel: 'Quiet', highLabel: 'Loud', lowColor: '#334155', highColor: '#a855f7' },
  { id: 'trips', label: 'Trips & Lanes', description: 'Citybound A* commute, shopping & freight corridors over IDM lane segments', lowLabel: 'Free', highLabel: 'Dense', lowColor: '#22d3ee', highColor: '#f59e0b' },
];

export const POLICIES: PolicyConfig[] = [
  {
    id: 'free_transit',
    name: 'Free Transit',
    description: 'Zero-fare shuttles reduce congestion and commute time.',
    dailyCost: 24,
    benefit: '+8 Happiness · -25% Congestion',
    tradeoff: '-$24/d municipal upkeep',
  },
  {
    id: 'eco_standards',
    name: 'Eco Standards',
    description: 'Strict emission scrubbers on all industrial smelters.',
    dailyCost: 14,
    benefit: '-45% Pollution · +6 Health',
    tradeoff: '-12% Factory output & -$14/d',
  },
  {
    id: 'recycling_mandate',
    name: 'Recycling Mandate',
    description: 'Curbside sorting reclaims timber, stone & scrap steel.',
    dailyCost: 18,
    benefit: '+1 Wood, Stone & Steel/day',
    tradeoff: '-$18/d collection cost',
  },
  {
    id: 'smart_grid',
    name: 'Smart Grid',
    description: 'Automated load balancing cuts power & water transmission loss.',
    dailyCost: 22,
    benefit: '+14% Power & Water efficiency',
    tradeoff: '-$22/d network monitoring',
  },
  {
    id: 'affordable_housing',
    name: 'Affordable Housing',
    description: 'Rent caps & vouchers ease household financial stress.',
    dailyCost: 16,
    benefit: '+16 Affordability · +14 R Demand',
    tradeoff: '-15% Residential tax revenue',
  },
  {
    id: 'safety_lighting',
    name: 'Safety Lighting',
    description: 'High-efficiency LED streetlamps & fire inspections.',
    dailyCost: 15,
    benefit: '-30% Crime & Fire Risk',
    tradeoff: '-$15/d municipal upkeep',
  },
];

export const TECH_TREE: TechConfig[] = [
  {
    id: 'solar_roofs',
    branch: 'Energy',
    name: 'Solar Roofs',
    description: 'Distributed rooftop photovoltaic tiles on every building.',
    moneyCost: 350,
    materials: { glass: 6, steel: 4 },
    effectSummary: '+25% Power supply capacity',
  },
  {
    id: 'drip_water',
    branch: 'Water',
    name: 'Closed-Loop Water',
    description: 'Smart leak detection and greywater recycling pipes.',
    moneyCost: 320,
    materials: { stone: 6, steel: 3 },
    effectSummary: '-20% City water demand',
  },
  {
    id: 'lean_mfg',
    branch: 'Manufacturing',
    name: 'Lean Assembly',
    description: 'Precision tooling and automated logistics routing.',
    moneyCost: 420,
    materials: { steel: 8, wood: 5 },
    requires: ['solar_roofs'],
    effectSummary: '+30% Daily material output',
  },
  {
    id: 'fire_proofing',
    branch: 'Safety',
    name: 'Fireproofing',
    description: 'Flame-retardant composites and automated sprinklers.',
    moneyCost: 300,
    materials: { stone: 6, glass: 4 },
    effectSummary: '-40% Fire risk & 35% slower decay',
  },
  {
    id: 'smart_traffic',
    branch: 'Transport',
    name: 'Smart Signals',
    description: 'Adaptive intersection timing optimizes freight & retail trips.',
    moneyCost: 450,
    materials: { steel: 5, glass: 6, goods: 4 },
    requires: ['drip_water'],
    effectSummary: '+15% Commercial revenue · -25% Congestion',
  },
  {
    id: 'green_architecture',
    branch: 'Urban Planning',
    name: 'Green Architecture',
    description: 'Biophilic facades, sky gardens and passive insulation.',
    moneyCost: 520,
    materials: { wood: 8, glass: 8, steel: 4 },
    requires: ['lean_mfg', 'fire_proofing'],
    effectSummary: '+15% Land value · -30% Pollution',
  },
];

export const SYSTEM_DEPENDENCIES: {
  system: string;
  inputs: string;
  outputs: string;
  affects: string;
}[] = [
  {
    system: 'Residential',
    inputs: 'Road, Power, Water, Housing Supply, Land Value',
    outputs: 'Workforce, Taxes, Retail Demand, Waste',
    affects: 'Economy, Utilities, Transport, Safety',
  },
  {
    system: 'Commercial / Cafe',
    inputs: 'Customers, Goods/Coffee, Road Access, Staff',
    outputs: 'Sales Tax, Retail Revenue, Morale, Jobs',
    affects: 'Treasury, Happiness, Freight Demand',
  },
  {
    system: 'Industrial / Foundry',
    inputs: 'Power, Water, Workers, Road Access, Materials',
    outputs: 'Steel, Stone, Glass, Taxes, Pollution',
    affects: 'Upgrades, Health, Land Value, Environment',
  },
  {
    system: 'Power & Water',
    inputs: 'Turbines, Pond Springs, Tech, Policies',
    outputs: 'Grid Capacity, Delivery Pressure, Safety',
    affects: 'Building Status, Efficiency, Growth',
  },
  {
    system: 'Parks & Sakura',
    inputs: 'Land, Water, Maintenance Budget',
    outputs: 'Land Value, Eco Score, Timber, Flood Control',
    affects: 'Happiness, Health, Property Prices',
  },
  {
    system: 'Government & Finance',
    inputs: 'R/C/I Taxes, Bonds, Economic Cycle',
    outputs: 'Policies, Maintenance, Research Funding',
    affects: 'Condition, Affordability, Demand Valves',
  },
];

const OWNER_NAMES = [
  'Skyward Co-op',
  'Cloudline Holdings',
  'Aurora Guild',
  'Harborview Trust',
  'Kanso Builders',
  'Horizon Collective',
  'Breeze Market Ltd.',
  'Civic Commons',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getDistrictInfo(x: number, y: number, gridSize: number): {
  id: string;
  name: string;
  specialty: string;
} {
  const half = gridSize / 2;
  if (y < half && x < half) return { id: 'northgate', name: 'Northgate', specialty: 'Residential & Gardens' };
  if (y < half && x >= half) return { id: 'eastspire', name: 'Eastspire', specialty: 'Skyline & Clean Energy' };
  if (y >= half && x < half) return { id: 'sakura_ward', name: 'Sakura Ward', specialty: 'Culture & Cafes' };
  return { id: 'foundry_qtr', name: 'Foundry Quarter', specialty: 'Commerce & Industry' };
}

export function getBuildingCategory(type: BuildingType): BuildingCategory {
  switch (type) {
    case BuildingType.Residential:
      return 'residential';
    case BuildingType.Commercial:
    case BuildingType.Cafe:
      return 'commercial';
    case BuildingType.Industrial:
    case BuildingType.Warehouse:
      return 'industrial';
    case BuildingType.Farm:
      return 'eco';
    case BuildingType.Tower:
    case BuildingType.Plaza:
    case BuildingType.School:
    case BuildingType.Hospital:
    case BuildingType.FireStation:
    case BuildingType.PoliceStation:
      return 'civic';
    case BuildingType.Windmill:
    case BuildingType.BusHub:
    case BuildingType.WaterPlant:
      return 'utility';
    case BuildingType.Park:
    case BuildingType.Sakura:
      return 'eco';
    case BuildingType.Road:
      return 'road';
    default:
      return 'empty';
  }
}

export function getDeterministicOwner(x: number, y: number, tile: TileData): string {
  if (tile.ownerName) return tile.ownerName;
  return OWNER_NAMES[(x * 7 + y * 13) % OWNER_NAMES.length];
}

export function getEconomicCycle(day: number): { cycle: EconomicCycle; label: string; incomeMult: number; demandDelta: number } {
  const phase = Math.floor((Math.max(1, day) - 1) / 14) % 5;
  switch (phase) {
    case 0:
      return { cycle: 'expansion', label: 'Expansion', incomeMult: 1.0, demandDelta: 6 };
    case 1:
      return { cycle: 'boom', label: 'Boom', incomeMult: 1.18, demandDelta: 18 };
    case 2:
      return { cycle: 'slowdown', label: 'Slowdown', incomeMult: 0.94, demandDelta: -4 };
    case 3:
      return { cycle: 'recession', label: 'Recession', incomeMult: 0.82, demandDelta: -18 };
    default:
      return { cycle: 'recovery', label: 'Recovery', incomeMult: 1.06, demandDelta: 10 };
  }
}

/**
 * BFS Road Network Connectivity Graph (Sec. 16.2):
 * Finds the largest connected component of road tiles; any non-road building
 * orthogonally adjacent (or within 1 diagonal corner for parks/windmills) to
 * that main road network is marked roadConnected = true.
 */
export function computeRoadConnectivity(grid: Grid): {
  mainRoadSet: Set<string>;
  tileConnected: boolean[][];
} {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const visited = new Set<string>();
  let largestComp: Set<string> = new Set();

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x].buildingType !== BuildingType.Road) continue;
      const key = `${x},${y}`;
      if (visited.has(key)) continue;

      const comp = new Set<string>();
      const queue: [number, number][] = [[x, y]];
      visited.add(key);
      comp.add(key);

      while (queue.length > 0) {
        const [cx, cy] = queue.shift()!;
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const nkey = `${nx},${ny}`;
          if (visited.has(nkey)) continue;
          if (grid[ny][nx].buildingType === BuildingType.Road) {
            visited.add(nkey);
            comp.add(nkey);
            queue.push([nx, ny]);
          }
        }
      }

      if (comp.size > largestComp.size) {
        largestComp = comp;
      }
    }
  }

  const tileConnected: boolean[][] = [];
  for (let y = 0; y < h; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < w; x++) {
      const t = grid[y][x].buildingType;
      if (t === BuildingType.Road) {
        row.push(largestComp.has(`${x},${y}`));
        continue;
      }
      if (t === BuildingType.None) {
        row.push(false);
        continue;
      }
      // Windmills & eco parks tolerate a 2-tile radius to road
      const reach = t === BuildingType.Windmill || t === BuildingType.Park || t === BuildingType.Sakura ? 2 : 1;
      let linked = largestComp.size === 0; // Empty road map doesn't falsely fail
      for (let dy = -reach; dy <= reach && !linked; dy++) {
        for (let dx = -reach; dx <= reach && !linked; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (Math.abs(dx) + Math.abs(dy) > reach) continue;
          if (largestComp.has(`${x + dx},${y + dy}`)) {
            linked = true;
          }
        }
      }
      row.push(linked);
    }
    tileConnected.push(row);
  }

  return { mainRoadSet: largestComp, tileConnected };
}

export function getRepairCost(tile: TileData): { money: number; stone: number } {
  const cond = tile.condition ?? 100;
  const deficit = Math.max(0, 100 - cond);
  if (deficit <= 1 || tile.buildingType === BuildingType.None) return { money: 0, stone: 0 };
  const lvl = tile.level ?? 1;
  return {
    money: Math.max(10, Math.round(deficit * (0.9 + lvl * 0.45))),
    stone: deficit >= 15 ? Math.max(1, Math.floor(deficit / 22)) : 0,
  };
}

export function computeDecayPerDay(
  tile: TileData,
  weather: WeatherType,
  pollution: number,
  unlockedTechs: TechId[]
): number {
  if (tile.buildingType === BuildingType.None) return 0;
  const base = tile.buildingType === BuildingType.Road ? 0.5 : tile.buildingType === BuildingType.Industrial ? 0.9 : 0.45;
  const weatherFactor = weather === 'rain' ? 1.35 : weather === 'snow' ? 1.45 : 1.0;
  const pollutionFactor = 1 + pollution / 140;
  const techFactor = unlockedTechs.includes('fire_proofing') ? 0.65 : 1.0;
  return Number((base * weatherFactor * pollutionFactor * techFactor).toFixed(3));
}

export function canUnlockTech(
  tech: TechConfig,
  unlocked: TechId[],
  money: number,
  materials: MaterialsInventory
): boolean {
  if (unlocked.includes(tech.id)) return false;
  if (tech.requires && tech.requires.some((req) => !unlocked.includes(req))) return false;
  if (money < tech.moneyCost) return false;
  for (const [mat, qty] of Object.entries(tech.materials) as [MaterialType, number][]) {
    if ((materials[mat] || 0) < qty) return false;
  }
  return true;
}

export function maybeRollWorldEvent(day: number, current: WorldEventState | null): WorldEventState | null {
  if (current) {
    if (current.daysRemaining > 1) {
      return { ...current, daysRemaining: current.daysRemaining - 1 };
    }
    return null;
  }
  if (day > 4 && day % 11 === 0) {
    const events: Omit<WorldEventState, 'daysRemaining'>[] = [
      {
        id: 'sky_festival',
        title: 'Sky Lantern Festival',
        effectLabel: '+20% Tourism & Commercial · +5 Happiness',
        incomeMod: 1.16,
        demandMod: 12,
        happinessMod: 5,
        pollutionMod: 0.95,
      },
      {
        id: 'material_boom',
        title: 'Regional Trade Boom',
        effectLabel: '+15% Business Revenue · +10 I Demand',
        incomeMod: 1.14,
        demandMod: 10,
        happinessMod: 2,
        pollutionMod: 1.05,
      },
      {
        id: 'clean_air_award',
        title: 'Green Horizon Grant',
        effectLabel: '-20% Pollution · +6 Happiness',
        incomeMod: 1.06,
        demandMod: 6,
        happinessMod: 6,
        pollutionMod: 0.8,
      },
      {
        id: 'market_chill',
        title: 'Supply Chain Chill',
        effectLabel: '-10% Revenue · -8 Demand',
        incomeMod: 0.9,
        demandMod: -8,
        happinessMod: -3,
        pollutionMod: 1.0,
      },
    ];
    const pick = events[(Math.floor(day / 11) - 1) % events.length];
    return { ...pick, daysRemaining: 6 };
  }
  return null;
}

/**
 * Computes full spatial maps (land value, pollution, connectivity, fire risk, crime risk),
 * per-building intelligence & accounting, districts, household cohorts, budget breakdown,
 * causal happiness breakdown, and actionable alerts.
 */
export function computeCityIntelligence(params: {
  grid: Grid;
  configs: Record<BuildingType, BuildingConfig>;
  day: number;
  population: number;
  money: number;
  materials: MaterialsInventory;
  taxRates: TaxRates;
  policies: PolicyId[];
  unlockedTechs: TechId[];
  debt: number;
  weather: WeatherType;
  worldEvent: WorldEventState | null;
}): CityIntelligenceReport {
  const {
    grid,
    configs,
    day,
    population,
    materials,
    taxRates,
    policies,
    unlockedTechs,
    debt,
    weather,
    worldEvent,
  } = params;

  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const { tileConnected } = computeRoadConnectivity(grid);

  const hasEcoPolicy = policies.includes('eco_standards');
  const hasFreeTransit = policies.includes('free_transit');
  const hasSmartGrid = policies.includes('smart_grid');
  const hasAffordable = policies.includes('affordable_housing');
  const hasSafetyLight = policies.includes('safety_lighting');
  const hasSolar = unlockedTechs.includes('solar_roofs');
  const hasDripWater = unlockedTechs.includes('drip_water');
  const hasFireProof = unlockedTechs.includes('fire_proofing');
  const hasSmartTraffic = unlockedTechs.includes('smart_traffic');
  const hasGreenArch = unlockedTechs.includes('green_architecture');

  const cycleInfo = getEconomicCycle(day);

  // Pre-collect key emitter & utility positions for fast distance decay
  const emitters: { x: number; y: number; type: BuildingType; level: number }[] = [];
  let powerSupply = 14;
  let powerDemand = 0;
  let waterSupply = 18;
  let waterDemand = 0;
  let roadTiles = 0;
  let imperviousTiles = 0;
  let greenTiles = 0;
  let totalResCapacity = 0;
  let totalJobs = 0;
  let commCount = 0;
  let cafeCount = 0;
  let indCount = 0;
  let towerCount = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tile = grid[y][x];
      const t = tile.buildingType;
      if (t === BuildingType.None) continue;
      const lvl = tile.level ?? 1;
      const mult = getLevelMultiplier(lvl);

      emitters.push({ x, y, type: t, level: lvl });

      if (t === BuildingType.Road) {
        roadTiles++;
        imperviousTiles++;
      } else if (t === BuildingType.Park || t === BuildingType.Sakura) {
        greenTiles++;
        waterDemand += 1;
      } else if (t === BuildingType.Plaza) {
        greenTiles++;
        waterSupply += Math.round(16 * mult);
      } else if (t === BuildingType.Windmill) {
        powerSupply += Math.round(14 * mult);
      } else if (t === BuildingType.Residential) {
        imperviousTiles++;
        powerDemand += 2 * lvl;
        waterDemand += 2 * lvl;
        totalResCapacity += Math.round(50 * mult);
      } else if (t === BuildingType.Commercial) {
        imperviousTiles++;
        commCount++;
        powerDemand += 4 * lvl;
        waterDemand += 2 * lvl;
        totalJobs += Math.round(28 * mult);
      } else if (t === BuildingType.Cafe) {
        imperviousTiles++;
        cafeCount++;
        powerDemand += 2 * lvl;
        waterDemand += 2 * lvl;
        totalJobs += Math.round(14 * mult);
      } else if (t === BuildingType.Industrial) {
        imperviousTiles++;
        indCount++;
        powerDemand += 6 * lvl;
        waterDemand += 4 * lvl;
        totalJobs += Math.round(36 * mult);
      } else if (t === BuildingType.Tower) {
        towerCount++;
        powerDemand += 3;
        waterDemand += 1;
        totalJobs += Math.round(16 * mult);
      }
    }
  }

  if (hasSmartGrid) {
    powerSupply = Math.round(powerSupply * 1.14);
    waterSupply = Math.round(waterSupply * 1.14);
  }
  if (hasSolar) powerSupply = Math.round(powerSupply * 1.25);
  if (hasDripWater) waterDemand = Math.max(1, Math.round(waterDemand * 0.8));

  const powerRatio = powerDemand === 0 ? 1 : clamp(powerSupply / powerDemand, 0, 1);
  const waterRatio = waterDemand === 0 ? 1 : clamp(waterSupply / waterDemand, 0, 1);

  const pollutionMod =
    (hasEcoPolicy ? 0.55 : 1.0) *
    (hasGreenArch ? 0.7 : 1.0) *
    (worldEvent?.pollutionMod ?? 1.0);

  // Build spatial tileMetrics with distance decay & diminishing returns
  const tileMetrics: TileMetrics[][] = [];
  let sumLandValue = 0;
  let sumPollution = 0;
  let sumCondition = 0;
  let builtCount = 0;
  let connectedCount = 0;

  for (let y = 0; y < h; y++) {
    const row: TileMetrics[] = [];
    for (let x = 0; x < w; x++) {
      const tile = grid[y][x];
      const cond = clamp(tile.condition ?? 100, 0, 100);

      let positiveLv = 0;
      let negativeLv = 0;
      let rawPollution = 0;
      let parkCountNear = 0;
      let powerProximity = 0;
      let waterProximity = 0;
      let indHazardNear = 0;

      for (const em of emitters) {
        const dist = Math.hypot(em.x - x, em.y - y);
        if (dist > 6.5) continue;
        const decay = 1 / (1 + dist * 0.55);

        switch (em.type) {
          case BuildingType.Sakura:
            parkCountNear++;
            positiveLv += 18 * decay * (parkCountNear > 2 ? 0.45 : 1);
            rawPollution -= 9 * decay;
            break;
          case BuildingType.Park:
            parkCountNear++;
            positiveLv += 13 * decay * (parkCountNear > 2 ? 0.45 : 1);
            rawPollution -= 7 * decay;
            break;
          case BuildingType.Plaza:
            positiveLv += 16 * decay;
            waterProximity += 26 * decay;
            break;
          case BuildingType.Tower:
            positiveLv += 20 * decay * (1 + (em.level - 1) * 0.2);
            break;
          case BuildingType.Cafe:
            positiveLv += 10 * decay;
            break;
          case BuildingType.Commercial:
            positiveLv += 7 * decay;
            break;
          case BuildingType.Windmill:
            powerProximity += 28 * decay;
            positiveLv += 4 * decay;
            break;
          case BuildingType.Industrial:
            rawPollution += 32 * decay * (1 + (em.level - 1) * 0.15) * pollutionMod;
            negativeLv += 16 * decay;
            indHazardNear += 24 * decay;
            break;
          case BuildingType.Road:
            positiveLv += 2.2 * decay;
            break;
          default:
            break;
        }
      }

      if (hasGreenArch) positiveLv *= 1.15;
      const landValue = Math.round(clamp(42 + positiveLv - negativeLv, 12, 100));
      const pollution = Math.round(clamp(rawPollution, 0, 100));

      const age = Math.max(0, day - (tile.builtDay ?? 1));
      const fireBase =
        tile.buildingType === BuildingType.Industrial
          ? 34
          : tile.buildingType === BuildingType.Residential
          ? 16
          : tile.buildingType === BuildingType.Commercial || tile.buildingType === BuildingType.Cafe
          ? 18
          : 6;
      const fireRaw =
        fireBase +
        indHazardNear +
        (100 - cond) * 0.45 +
        Math.min(18, age * 0.3) +
        (1 - waterRatio) * 28 -
        (hasFireProof ? 18 : 0) -
        (hasSafetyLight ? 8 : 0) +
        (weather === 'clear' ? 4 : -6);
      const fireRisk = Math.round(clamp(fireRaw, 2, 100));

      const crimeRaw =
        20 +
        pollution * 0.22 +
        (100 - landValue) * 0.25 +
        Math.max(0, (taxRates.residential - 10) * 1.8) -
        (hasSafetyLight ? 14 : 0) -
        towerCount * 2;
      const crimeRisk = Math.round(clamp(crimeRaw, 4, 100));

      const powerScore = Math.round(clamp(powerRatio * 82 + powerProximity, 0, 100));
      const waterScore = Math.round(clamp(waterRatio * 82 + waterProximity, 0, 100));
      const roadConnected = tileConnected[y][x];

      if (tile.buildingType !== BuildingType.None && tile.buildingType !== BuildingType.Road) {
        builtCount++;
        if (roadConnected) connectedCount++;
        sumLandValue += landValue;
        sumPollution += pollution;
        sumCondition += cond;
      }

      row.push({
        x,
        y,
        landValue,
        pollution,
        fireRisk,
        crimeRisk,
        roadConnected,
        condition: Math.round(cond),
        powerScore,
        waterScore,
      });
    }
    tileMetrics.push(row);
  }

  const avgLandValue = builtCount > 0 ? Math.round(sumLandValue / builtCount) : 50;
  const avgPollution = builtCount > 0 ? Math.round(sumPollution / builtCount) : 0;
  const avgCondition = builtCount > 0 ? Math.round(sumCondition / builtCount) : 100;
  const connectedRatio = builtCount > 0 ? connectedCount / builtCount : 1;

  // Flood & Congestion models
  const imperviousShare = clamp(imperviousTiles / Math.max(1, h * w * 0.45), 0, 1);
  const rainLoad = weather === 'rain' ? 38 : weather === 'cloudy' ? 14 : weather === 'snow' ? 18 : 4;
  const floodRisk = Math.round(clamp(rainLoad + imperviousShare * 36 - greenTiles * 4.5, 0, 100));

  const rawCongestion = (population / Math.max(1, roadTiles * 22)) * 48 + indCount * 4;
  const congestionScore = Math.round(
    clamp(
      rawCongestion * (hasFreeTransit ? 0.75 : 1) * (hasSmartTraffic ? 0.75 : 1),
      0,
      100
    )
  );
  const commuteScore = Math.round(clamp(100 - congestionScore * 0.75 - (1 - connectedRatio) * 35, 10, 100));

  // Build individual BuildingEntities with operational state machine & internal accounting
  const buildings: BuildingEntity[] = [];
  const districtMap = new Map<
    string,
    { id: string; name: string; specialty: string; buildings: number; pop: number; jobs: number; lvSum: number; polSum: number; condSum: number; taxSum: number }
  >();

  let resTaxTotal = 0;
  let commTaxTotal = 0;
  let indTaxTotal = 0;
  let goodsRevenue = 0;
  let tourismRevenue = 0;
  let buildingMaintTotal = 0;
  let disconnectedCount = 0;
  let distressedCount = 0;

  const eventIncomeMod = worldEvent?.incomeMod ?? 1.0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tile = grid[y][x];
      const t = tile.buildingType;
      if (t === BuildingType.None || t === BuildingType.Road) continue;

      const cfg = configs[t];
      const tm = tileMetrics[y][x];
      const lvl = tile.level ?? 1;
      const mult = getLevelMultiplier(lvl);
      const age = Math.max(0, day - (tile.builtDay ?? 1));
      const cond = clamp(tile.condition ?? 100, 0, 100);
      const category = getBuildingCategory(t);
      const district = getDistrictInfo(x, y, h);

      if (!tm.roadConnected) disconnectedCount++;

      // Efficiency factor from utilities, road connectivity, condition, and policies
      const condEff = 0.45 + 0.55 * (cond / 100);
      const roadEff = tm.roadConnected ? 1.0 : 0.55;
      const utilEff =
        t === BuildingType.Windmill || t === BuildingType.Plaza || t === BuildingType.Park || t === BuildingType.Sakura
          ? 1.0
          : 0.4 + 0.6 * (powerRatio * 0.55 + waterRatio * 0.45);
      const policyEff =
        t === BuildingType.Industrial && hasEcoPolicy
          ? 0.88
          : (t === BuildingType.Commercial || t === BuildingType.Cafe) && hasSmartTraffic
          ? 1.15
          : 1.0;

      const efficiency = clamp(condEff * roadEff * utilEff * policyEff, 0.15, 1.3);

      // Operational state machine (Sec. 56.2)
      let status: BuildingStatus = 'operational';
      let statusReason = 'Running normally';
      if (cond < 20) {
        status = 'abandoned';
        statusReason = 'Critical structural decay — repair immediately';
        distressedCount++;
      } else if (cond < 45) {
        status = 'under_maintenance';
        statusReason = 'Aging structure losing efficiency';
        distressedCount++;
      } else if (t === BuildingType.Industrial && materials.stone < 1 && materials.wood < 1) {
        status = 'temporarily_closed';
        statusReason = 'Awaiting raw wood or stone supply';
        distressedCount++;
      } else if (!tm.roadConnected) {
        status = 'partially_operational';
        statusReason = 'Disconnected from main road network';
        distressedCount++;
      } else if (powerRatio < 0.85 || waterRatio < 0.85) {
        status = 'partially_operational';
        statusReason = powerRatio < waterRatio ? 'Electricity brownout throttling output' : 'Low water pressure throttling output';
      }

      // Internal accounting per building (Sec. 56.3)
      const capacity =
        t === BuildingType.Residential
          ? Math.round(50 * mult)
          : t === BuildingType.Commercial
          ? Math.round(28 * mult)
          : t === BuildingType.Cafe
          ? Math.round(14 * mult)
          : t === BuildingType.Industrial
          ? Math.round(36 * mult)
          : t === BuildingType.Tower
          ? Math.round(16 * mult)
          : 10;

      const occupancy =
        t === BuildingType.Residential
          ? Math.min(capacity, Math.round((population / Math.max(1, totalResCapacity)) * capacity))
          : Math.round(capacity * clamp(efficiency, 0.2, 1));

      const electricityCost = Math.round(
        (t === BuildingType.Industrial ? 10 : t === BuildingType.Commercial ? 6 : t === BuildingType.Residential ? 3 : 2) * lvl
      );
      const waterCost = Math.round(
        (t === BuildingType.Industrial ? 6 : t === BuildingType.Park || t === BuildingType.Sakura ? 2 : 3) * lvl
      );
      const maintenanceCost = Math.round(cfg.cost * 0.015 + (100 - cond) * 0.06);

      let revenue = 0;
      let taxes = 0;
      if (t === BuildingType.Residential) {
        const rentPerPop = 0.85 + tm.landValue / 140;
        revenue = Math.round(occupancy * rentPerPop);
        const effTaxRate = taxRates.residential * (hasAffordable ? 0.85 : 1.0);
        taxes = Math.round((revenue * effTaxRate) / 100);
        resTaxTotal += taxes;
      } else if (t === BuildingType.Commercial) {
        revenue = Math.round((cfg.incomeGen * mult + (materials.goods > 0 ? 12 : 0)) * efficiency * cycleInfo.incomeMult * eventIncomeMod);
        taxes = Math.round((revenue * taxRates.commercial) / 100);
        commTaxTotal += taxes;
        if (materials.goods > 0) goodsRevenue += Math.round(5 * mult * efficiency);
      } else if (t === BuildingType.Cafe) {
        revenue = Math.round((cfg.incomeGen * mult + (materials.coffee > 0 ? 8 : 0)) * efficiency * cycleInfo.incomeMult * eventIncomeMod);
        taxes = Math.round((revenue * taxRates.commercial) / 100);
        commTaxTotal += taxes;
        tourismRevenue += Math.round(4 * mult);
      } else if (t === BuildingType.Industrial) {
        revenue = Math.round(cfg.incomeGen * mult * efficiency * cycleInfo.incomeMult * eventIncomeMod);
        taxes = Math.round((revenue * taxRates.industrial) / 100);
        indTaxTotal += taxes;
      } else if (t === BuildingType.Tower) {
        revenue = Math.round(cfg.incomeGen * mult * efficiency * eventIncomeMod);
        tourismRevenue += Math.round(14 * mult * efficiency);
      } else if (t === BuildingType.Windmill) {
        revenue = Math.round(cfg.incomeGen * mult * efficiency);
      } else if (t === BuildingType.Sakura || t === BuildingType.Plaza) {
        tourismRevenue += Math.round(3 * mult);
      }

      const expenses = electricityCost + waterCost + maintenanceCost + taxes;
      const profit = revenue - expenses;
      if (status === 'operational' && profit < -4 && (category === 'commercial' || category === 'industrial')) {
        status = 'financially_distressed';
        statusReason = 'Expenses exceed local revenue';
        distressedCount++;
      }

      buildingMaintTotal += Math.round(maintenanceCost * 0.45);
      const marketValue = Math.round(
        cfg.cost * mult * (0.65 + tm.landValue / 120) * (0.55 + cond / 220)
      );
      const repair = getRepairCost(tile);

      buildings.push({
        id: `BLD-${String(x).padStart(2, '0')}-${String(y).padStart(2, '0')}`,
        x,
        y,
        buildingType: t,
        name: cfg.name,
        category,
        district: district.name,
        ownerName: getDeterministicOwner(x, y, tile),
        builtDay: tile.builtDay ?? 1,
        age,
        level: lvl,
        condition: Math.round(cond),
        status,
        statusReason,
        efficiency: Number(efficiency.toFixed(2)),
        capacity,
        occupancy,
        landValue: tm.landValue,
        pollution: tm.pollution,
        fireRisk: tm.fireRisk,
        crimeRisk: tm.crimeRisk,
        roadConnected: tm.roadConnected,
        hasPower: powerRatio >= 0.85,
        hasWater: waterRatio >= 0.85,
        marketValue,
        repairCostMoney: repair.money,
        repairCostStone: repair.stone,
        accounting: {
          revenue,
          expenses,
          electricityCost,
          waterCost,
          maintenanceCost,
          taxes,
          profit,
        },
      });

      const cur = districtMap.get(district.id) ?? {
        id: district.id,
        name: district.name,
        specialty: district.specialty,
        buildings: 0,
        pop: 0,
        jobs: 0,
        lvSum: 0,
        polSum: 0,
        condSum: 0,
        taxSum: 0,
      };
      cur.buildings++;
      if (t === BuildingType.Residential) cur.pop += occupancy;
      else cur.jobs += occupancy;
      cur.lvSum += tm.landValue;
      cur.polSum += tm.pollution;
      cur.condSum += cond;
      cur.taxSum += taxes;
      districtMap.set(district.id, cur);
    }
  }

  // District summaries
  const districts: DistrictSummary[] = Array.from(districtMap.values()).map((d) => {
    const lv = Math.round(d.lvSum / Math.max(1, d.buildings));
    const pol = Math.round(d.polSum / Math.max(1, d.buildings));
    const cnd = Math.round(d.condSum / Math.max(1, d.buildings));
    const distHappy = Math.round(clamp(55 + (lv - 45) * 0.6 - pol * 0.45 + (cnd - 70) * 0.3, 15, 100));
    const status = distHappy >= 72 && pol < 25 ? 'thriving' : distHappy < 50 || pol >= 40 ? 'stressed' : 'stable';
    return {
      id: d.id,
      name: d.name,
      specialty: d.specialty,
      buildings: d.buildings,
      population: d.pop,
      jobs: d.jobs,
      avgLandValue: lv,
      avgPollution: pol,
      avgCondition: cnd,
      happiness: distHappy,
      taxContribution: d.taxSum,
      status,
    };
  });

  // Household & Real Estate summary
  const educationScore = Math.round(clamp(46 + towerCount * 14 + cafeCount * 6 + commCount * 4, 20, 100));
  const healthScore = Math.round(clamp(78 - avgPollution * 0.7 - (1 - waterRatio) * 30 + greenTiles * 3 + (hasEcoPolicy ? 6 : 0), 15, 100));
  const safetyScore = Math.round(clamp(76 - floodRisk * 0.25 + (hasSafetyLight ? 12 : 0) + (hasFireProof ? 8 : 0) - Math.max(0, indCount - 2) * 3, 20, 100));
  const vacancyRate = Math.round(clamp(((totalResCapacity - population) / Math.max(1, totalResCapacity)) * 100, 0, 100));
  const housingStatus: HouseholdCohortSummary['housingStatus'] =
    vacancyRate < 10 ? 'shortage' : vacancyRate > 45 ? 'oversupply' : 'balanced';

  const highIncomeShare = Math.round(clamp(12 + (avgLandValue - 45) * 0.45 + (educationScore - 50) * 0.2, 8, 50));
  const lowIncomeShare = Math.round(clamp(34 - (avgLandValue - 45) * 0.3 - (educationScore - 50) * 0.15, 10, 55));
  const middleIncomeShare = Math.max(10, 100 - highIncomeShare - lowIncomeShare);

  const avgSalary = Math.round(3200 + educationScore * 22 + (cycleInfo.incomeMult - 1) * 1800);
  const avgRent = Math.round(
    (680 + avgLandValue * 9 + (housingStatus === 'shortage' ? 180 : housingStatus === 'oversupply' ? -110 : 0)) *
      (hasAffordable ? 0.8 : 1.0)
  );
  const avgHomePrice = Math.round(avgRent * 195);
  const affordabilityIndex = Math.round(clamp(115 - (avgRent / Math.max(1, avgSalary / 2.2)) * 100 + (hasAffordable ? 14 : 0), 15, 100));
  const unemploymentRate = Math.round(clamp(((population * 0.62 - totalJobs) / Math.max(1, population * 0.62)) * 100, 2, 45));

  const households: HouseholdCohortSummary = {
    lowIncomeShare,
    middleIncomeShare,
    highIncomeShare,
    avgSalary,
    avgRent,
    avgHomePrice,
    affordabilityIndex,
    unemploymentRate,
    vacancyRate,
    educationScore,
    healthScore,
    safetyScore,
    commuteScore,
    floodRisk,
    congestionScore,
    housingStatus,
  };

  // Budget Breakdown
  const roadMaintenance = Math.round(roadTiles * 0.85);
  const policyUpkeep = POLICIES.reduce(
    (sum, p) => sum + (policies.includes(p.id) ? p.dailyCost : 0),
    0
  );
  const debtInterest = Math.round(debt * BOND_DAILY_RATE);
  const totalIncome = resTaxTotal + commTaxTotal + indTaxTotal + goodsRevenue + tourismRevenue;
  const totalExpenses = roadMaintenance + buildingMaintTotal + policyUpkeep + debtInterest;

  const budget: BudgetBreakdown = {
    totalIncome,
    residentialTax: resTaxTotal,
    commercialTax: commTaxTotal,
    industrialTax: indTaxTotal,
    goodsRevenue,
    tourismRevenue,
    totalExpenses,
    roadMaintenance,
    buildingMaintenance: buildingMaintTotal,
    policyUpkeep,
    debtInterest,
    netBalance: totalIncome - totalExpenses,
    debt,
  };

  // Causal Happiness Breakdown (Sec. 86.3 & 88.5)
  const avgTax = (taxRates.residential + taxRates.commercial + taxRates.industrial) / 3;
  const happinessFactors: CausalFactor[] = [
    {
      label: 'Parks & Eco',
      delta: Math.round(Math.min(18, greenTiles * 3.2)),
      reason: `${greenTiles} green & water tiles enrich neighborhood air`,
    },
    {
      label: 'Tax Burden',
      delta: Math.round((8 - avgTax) * 2.6),
      reason: `Avg tax rate is ${avgTax.toFixed(1)}% (balanced at 8%)`,
    },
    {
      label: 'Power & Water',
      delta: Math.round((powerRatio * 0.55 + waterRatio * 0.45) * 28 - 28),
      reason: `Power ${powerSupply}/${powerDemand} · Water ${waterSupply}/${waterDemand}`,
    },
    {
      label: 'Pollution',
      delta: -Math.round(avgPollution * 0.25),
      reason: `Avg emissions ${avgPollution}/100${hasEcoPolicy ? ' (Eco policy active)' : ''}`,
    },
    {
      label: 'Transit & Access',
      delta: Math.round((hasFreeTransit ? 8 : 0) - Math.max(0, congestionScore - 35) * 0.25 - disconnectedCount * 2),
      reason: `${disconnectedCount} isolated building(s) · Congestion ${congestionScore}%`,
    },
    {
      label: 'Housing & Coffee',
      delta: Math.round((materials.coffee > 0 ? 5 : -2) + (affordabilityIndex >= 60 ? 4 : -5)),
      reason: `Affordability ${affordabilityIndex}/100 · Coffee stock ${materials.coffee}`,
    },
  ];

  // Dynamic Actionable Alerts (Sec. 38.5)
  const alerts: CityAlert[] = [];
  if (powerRatio < 1) {
    alerts.push({
      id: 'power_shortage',
      severity: powerRatio < 0.8 ? 'critical' : 'warning',
      title: 'Electricity Shortage',
      detail: `Grid supply ${powerSupply} is below demand ${powerDemand}.`,
      system: 'Power Grid',
      fixHint: 'Build a Turbine, enable Smart Grid, or research Solar Roofs.',
    });
  }
  if (waterRatio < 1) {
    alerts.push({
      id: 'water_shortage',
      severity: waterRatio < 0.8 ? 'critical' : 'warning',
      title: 'Low Water Pressure',
      detail: `Water supply ${waterSupply} is below demand ${waterDemand}.`,
      system: 'Water Network',
      fixHint: 'Place a Pond Plaza or research Closed-Loop Water.',
    });
  }
  if (disconnectedCount > 0) {
    alerts.push({
      id: 'road_isolated',
      severity: 'warning',
      title: `${disconnectedCount} Isolated Building${disconnectedCount > 1 ? 's' : ''}`,
      detail: 'Buildings without road access lose 45% efficiency.',
      system: 'Transport',
      fixHint: 'Toggle Road Access overlay and connect roads.',
    });
  }
  const lowCondBuildings = buildings.filter((b) => b.condition < 55);
  if (lowCondBuildings.length > 0) {
    alerts.push({
      id: 'decay_alert',
      severity: lowCondBuildings.some((b) => b.condition < 25) ? 'critical' : 'warning',
      title: `${lowCondBuildings.length} Building${lowCondBuildings.length > 1 ? 's' : ''} Need Repair`,
      detail: 'Aging & weather wear are reducing building efficiency.',
      system: 'Maintenance',
      fixHint: 'Click a building in View mode to open Accounting & Repair.',
    });
  }
  if (floodRisk >= 55) {
    alerts.push({
      id: 'flood_alert',
      severity: 'warning',
      title: 'Stormwater Flood Risk',
      detail: `Drainage stress is at ${floodRisk}% during ${weather} weather.`,
      system: 'Drainage',
      fixHint: 'Add Parks, Sakura Groves, or Pond Plazas to absorb runoff.',
    });
  }
  if (housingStatus === 'shortage') {
    alerts.push({
      id: 'housing_shortage',
      severity: 'warning',
      title: 'Housing Shortage',
      detail: `Vacancy dropped to ${vacancyRate}%, pushing rents to $${avgRent}.`,
      system: 'Real Estate',
      fixHint: 'Build Houses, upgrade homes, or enable Affordable Housing.',
    });
  }
  if (budget.netBalance < 0) {
    alerts.push({
      id: 'budget_deficit',
      severity: 'warning',
      title: 'Operating Deficit',
      detail: `Expenses exceed tax/service income by $${Math.abs(budget.netBalance)}/d.`,
      system: 'Finance',
      fixHint: 'Check Budget tab to trim policy costs or balance tax rates.',
    });
  }

  return {
    cycle: cycleInfo.cycle,
    cycleLabel: cycleInfo.label,
    tileMetrics,
    buildings,
    districts,
    households,
    budget,
    alerts,
    happinessFactors,
    avgLandValue,
    avgPollution,
    avgCondition,
    connectedRatio,
    disconnectedCount,
    distressedCount,
  };
}

// --- Robust Multi-Slot Save/Load Persistence (Sec. 44) ---

export function listSaveSlots(): SaveSlotMeta[] {
  const slots: SaveSlotMeta[] = [];
  for (let slot = 1; slot <= 3; slot++) {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`) : null;
      if (!raw) {
        slots.push({ slot, empty: true });
        continue;
      }
      const parsed = JSON.parse(raw) as Partial<CitySaveData>;
      if (!parsed || (parsed.version !== SAVE_VERSION && parsed.version !== 2) || !Array.isArray(parsed.grid)) {
        slots.push({ slot, empty: true });
        continue;
      }
      slots.push({
        slot,
        empty: false,
        name: parsed.name ?? `Sky City ${slot}`,
        savedAt: parsed.savedAt,
        day: parsed.stats?.day ?? 1,
        population: parsed.stats?.population ?? 0,
        money: parsed.stats?.money ?? 0,
      });
    } catch {
      slots.push({ slot, empty: true });
    }
  }
  return slots;
}

export function validateSaveData(raw: unknown): raw is CitySaveData {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<CitySaveData>;
  if (obj.version !== SAVE_VERSION && obj.version !== 2) return false;
  if (!Array.isArray(obj.grid) || obj.grid.length === 0) return false;
  const types = new Set<string>(Object.values(BuildingType));
  const width = obj.grid[0]?.length;
  if (!width || !obj.grid.every(row => Array.isArray(row) && row.length === width &&
      row.every(t => !!t && types.has(t.buildingType)))) return false;
  if (!obj.stats || typeof obj.stats.money !== 'number' || typeof obj.stats.day !== 'number') return false;
  if (!obj.materials || typeof obj.materials.wood !== 'number') return false;
  if (!obj.taxRates || typeof obj.taxRates.residential !== 'number') return false;
  if (!Array.isArray(obj.policies) || !Array.isArray(obj.unlockedTechs)) return false;
  return true;
}

export function saveCityToSlot(slot: number, data: Omit<CitySaveData, 'version' | 'savedAt'>): boolean {
  try {
    const payload: CitySaveData = {
      ...data,
      version: SAVE_VERSION,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadCityFromSlot(slot: number): CitySaveData | null {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateSaveData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slot: number): void {
  try {
    localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
  } catch {
    // ignore storage errors
  }
}

export function appendHistoryPoint(
  history: HistoryPoint[],
  point: HistoryPoint,
  maxPoints = 40
): HistoryPoint[] {
  const next = history.length > 0 && history[history.length - 1].day === point.day
    ? [...history.slice(0, -1), point]
    : [...history, point];
  return next.slice(-maxPoints);
}

/** All save slots as one JSON string, for a backup file. */
export function exportSaves(): string {
  const saves: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (key.startsWith(SAVE_KEY_PREFIX)) saves[key.slice(SAVE_KEY_PREFIX.length)] = localStorage.getItem(key)!;
  }
  return JSON.stringify(saves);
}

/** Restores valid slots from a backup and returns how many were written. */
export function importSaves(text: string): number {
  let count = 0;
  try {
    for (const [slot, raw] of Object.entries(JSON.parse(text) as Record<string, string>)) {
      try {
        if (!/^\d+$/.test(slot) || !validateSaveData(JSON.parse(raw))) continue;
        localStorage.setItem(SAVE_KEY_PREFIX + slot, raw);
        count++;
      } catch { /* skip a damaged slot */ }
    }
  } catch { /* not a backup file */ }
  return count;
}
