/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  ActiveFestivalState,
  BuildingEntity,
  BuildingType,
  CausalEdge,
  CausalNode,
  CityIntelligenceReport,
  CityMission,
  CorporateEntity,
  DistrictOrdinanceConfig,
  DistrictOrdinanceId,
  FestivalConfig,
  Grid,
  HousingSegment,
  MaterialsInventory,
  RegionalCity,
  ScenarioConfig,
  ScenarioId,
  TechNodeConfig,
  TourismSummary,
  WorldSystemsReport,
  GrandSystemsReport,
  OrdinanceEffects,
  TileData,
} from '../types';
import { GRID_SIZE } from '../constants';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// --- 1. District Ordinances (Sec. 71) ---

export const DISTRICT_ORDINANCES: DistrictOrdinanceConfig[] = [
  {
    id: 'eco_ward',
    name: 'Green Canopy Charter',
    effect: '+10 land value, +6 happiness, -8% pollution',
    dailyCost: 14,
    incomeDelta: 0,
    happinessDelta: 6,
    pollutionDelta: -8,
    landValueDelta: 10,
    trafficDelta: 0,
  },
  {
    id: 'night_market',
    name: 'Night Market Permit',
    effect: '+$28/d commercial revenue, +5 happiness, +4 traffic',
    dailyCost: 10,
    incomeDelta: 28,
    happinessDelta: 5,
    pollutionDelta: 1,
    landValueDelta: 4,
    trafficDelta: 4,
  },
  {
    id: 'low_emissions',
    name: 'Clean Foundry Mandate',
    effect: '-16% pollution, +4 happiness, -$16/d output',
    dailyCost: 18,
    incomeDelta: -16,
    happinessDelta: 4,
    pollutionDelta: -16,
    landValueDelta: 6,
    trafficDelta: -2,
  },
  {
    id: 'freight_ban',
    name: 'Heavy Freight Curfew',
    effect: '-12% traffic load, +6 land value, -$12/d freight',
    dailyCost: 8,
    incomeDelta: -12,
    happinessDelta: 3,
    pollutionDelta: -4,
    landValueDelta: 6,
    trafficDelta: -12,
  },
  {
    id: 'historic_charter',
    name: 'Historic Preservation',
    effect: '+12 land value, +$18/d tourism appeal',
    dailyCost: 12,
    incomeDelta: 18,
    happinessDelta: 4,
    pollutionDelta: -2,
    landValueDelta: 12,
    trafficDelta: 0,
  },
  {
    id: 'tech_grant',
    name: 'Innovation Hub Grant',
    effect: '+$34/d high-tech tax, +6 land value',
    dailyCost: 22,
    incomeDelta: 34,
    happinessDelta: 2,
    pollutionDelta: -1,
    landValueDelta: 6,
    trafficDelta: 2,
  },
];

export function computeOrdinanceEffects(
  districtOrdinances: Record<string, DistrictOrdinanceId[]>
): OrdinanceEffects {
  const acc: OrdinanceEffects = {
    incomeDelta: 0,
    happinessDelta: 0,
    pollutionDelta: 0,
    landValueDelta: 0,
    trafficDelta: 0,
    dailyCost: 0,
  };
  for (const list of Object.values(districtOrdinances)) {
    for (const id of list) {
      const cfg = DISTRICT_ORDINANCES.find((o) => o.id === id);
      if (!cfg) continue;
      acc.incomeDelta += cfg.incomeDelta;
      acc.happinessDelta += cfg.happinessDelta;
      acc.pollutionDelta += cfg.pollutionDelta;
      acc.landValueDelta += cfg.landValueDelta;
      acc.trafficDelta += cfg.trafficDelta;
      acc.dailyCost += cfg.dailyCost;
    }
  }
  return acc;
}

// --- 2. Tourism & Launchable City Events (Sec. 76) ---

export const FESTIVAL_CATALOG: FestivalConfig[] = [
  {
    id: 'sky_lantern',
    name: 'Sky Lantern Festival',
    category: 'Cultural',
    durationDays: 5,
    cost: 160,
    visitorBoost: 140,
    dailyRevenue: 58,
    happinessBoost: 12,
    trafficImpact: 12,
    accent: '#fbbf24',
    description: 'Thousands of paper lanterns float over the Sakura Ward canals each dusk.',
  },
  {
    id: 'harbor_jazz',
    name: 'Cloudport Jazz Week',
    category: 'Music',
    durationDays: 6,
    cost: 210,
    visitorBoost: 185,
    dailyRevenue: 74,
    happinessBoost: 10,
    trafficImpact: 15,
    accent: '#38bdf8',
    description: 'Open-air rooftop quartets pack every Sky Cafe and plaza fountain.',
  },
  {
    id: 'sky_expo',
    name: 'Aero-Tech Trade Expo',
    category: 'Trade',
    durationDays: 7,
    cost: 290,
    visitorBoost: 220,
    dailyRevenue: 98,
    happinessBoost: 5,
    trafficImpact: 18,
    accent: '#a78bfa',
    description: 'Founders and engineers from across the sky archipelago sign freight deals.',
  },
  {
    id: 'harvest_market',
    name: 'Autumn Harvest Market',
    category: 'Harvest',
    durationDays: 4,
    cost: 110,
    visitorBoost: 95,
    dailyRevenue: 44,
    happinessBoost: 9,
    trafficImpact: 7,
    accent: '#34d399',
    description: 'Fresh orchard produce and artisan coffee stalls boost local satisfaction.',
  },
  {
    id: 'sky_marathon',
    name: 'Floating Island Marathon',
    category: 'Sports',
    durationDays: 4,
    cost: 140,
    visitorBoost: 125,
    dailyRevenue: 52,
    happinessBoost: 11,
    trafficImpact: 14,
    accent: '#fb7185',
    description: 'Runners loop the outer avenues, drawing spectators and regional press.',
  },
];

// --- 3. Extended 12-Branch Node-Graph Technology Tree (Sec. 84) ---

export const TECH_GRAPH: TechNodeConfig[] = [
  // Energy
  { id: 'solar_roofs', branch: 'Energy', tier: 0, name: 'Solar Roof Tiles', description: 'Photovoltaic shingles cut grid demand across neighborhoods.', effectSummary: '+25% power supply', moneyCost: 220, materials: { glass: 3, steel: 2 }, requires: [], linkedCoreTech: 'solar_roofs' },
  { id: 'wind_arrays', branch: 'Energy', tier: 1, name: 'Offshore Wind Vanes', description: 'High-altitude carbon turbines stabilize seasonal peaks.', effectSummary: '+35% wind efficiency', moneyCost: 340, materials: { steel: 4, glass: 2 }, requires: ['solar_roofs'] },
  { id: 'fusion_micro', branch: 'Energy', tier: 2, name: 'Aether Microgrid', description: 'Zero-loss superconducting distribution rings.', effectSummary: 'Eliminates blackout risk', moneyCost: 560, materials: { steel: 6, glass: 6, goods: 3 }, requires: ['wind_arrays', 'smart_grid_nodes'] },

  // Transport
  { id: 'smart_traffic', branch: 'Transport', tier: 0, name: 'Adaptive Signals', description: 'Real-time wave timing clears avenue bottlenecks.', effectSummary: '-25% road congestion', moneyCost: 210, materials: { steel: 3 }, requires: [], linkedCoreTech: 'smart_traffic' },
  { id: 'express_brt', branch: 'Transport', tier: 1, name: 'Express Sky-BRT', description: 'Dedicated bus lanes double transit reach.', effectSummary: '+30% bus capacity', moneyCost: 320, materials: { steel: 4, stone: 3 }, requires: ['smart_traffic'] },
  { id: 'maglev_ring', branch: 'Transport', tier: 2, name: 'Maglev Loop Rail', description: 'Elevated silent pods link every district.', effectSummary: '+40% commute speed', moneyCost: 520, materials: { steel: 7, glass: 5 }, requires: ['express_brt', 'fiber_backbone'] },

  // Construction
  { id: 'modular_steel', branch: 'Construction', tier: 0, name: 'Modular Framing', description: 'Prefab beams slash upgrade times and waste.', effectSummary: '-15% repair costs', moneyCost: 190, materials: { steel: 3, wood: 3 }, requires: [] },
  { id: 'seismic_cores', branch: 'Construction', tier: 1, name: 'Damped Core Slabs', description: 'Weather-sealed foundations protect high-rises.', effectSummary: '-35% storm wear', moneyCost: 310, materials: { stone: 5, steel: 3 }, requires: ['modular_steel'] },

  // Manufacturing
  { id: 'lean_mfg', branch: 'Manufacturing', tier: 1, name: 'Lean Assembly', description: 'Precision tooling multiplies foundry output per shift.', effectSummary: '+30% material output', moneyCost: 290, materials: { steel: 4, wood: 2 }, requires: ['solar_roofs'], linkedCoreTech: 'lean_mfg' },
  { id: 'robotics_bay', branch: 'Manufacturing', tier: 2, name: 'Robotics Bays', description: 'Automated arms eliminate factory downtime.', effectSummary: '+25% corporate margins', moneyCost: 490, materials: { steel: 6, goods: 5 }, requires: ['lean_mfg', 'fiber_backbone'] },

  // Agriculture
  { id: 'drip_water', branch: 'Agriculture', tier: 0, name: 'Hydro Drip Loops', description: 'Sensor-guided irrigation lowers water stress.', effectSummary: '-25% water demand', moneyCost: 180, materials: { wood: 3, stone: 2 }, requires: [], linkedCoreTech: 'drip_water' },
  { id: 'vertical_farms', branch: 'Agriculture', tier: 1, name: 'Sky Glasshouses', description: 'Multi-tier LED beds harvest food even in winter.', effectSummary: '+45% winter crop yield', moneyCost: 310, materials: { glass: 5, wood: 2 }, requires: ['drip_water'] },

  // Healthcare
  { id: 'tele_clinics', branch: 'Healthcare', tier: 0, name: 'Mobile Triage Pods', description: 'Rapid response clinics curb seasonal flu spikes.', effectSummary: '-20% epidemic risk', moneyCost: 200, materials: { glass: 2, goods: 2 }, requires: [] },
  { id: 'bio_labs', branch: 'Healthcare', tier: 1, name: 'Aero Bio-Labs', description: 'Preventive diagnostics raise district life quality.', effectSummary: '+15 health coverage', moneyCost: 340, materials: { glass: 5, steel: 3 }, requires: ['tele_clinics'] },

  // Education
  { id: 'stem_studios', branch: 'Education', tier: 0, name: 'Civic STEM Studios', description: 'Hands-on workshops prepare local engineers.', effectSummary: '+12% average wages', moneyCost: 195, materials: { wood: 3, glass: 2 }, requires: [] },
  { id: 'sky_university', branch: 'Education', tier: 1, name: 'Sky University', description: 'Research fellowships accelerate tech discovery.', effectSummary: '+18 education reach', moneyCost: 360, materials: { stone: 5, glass: 4 }, requires: ['stem_studios'] },

  // Environment
  { id: 'fire_proofing', branch: 'Environment', tier: 0, name: 'Retardant Alloys', description: 'Coated facades halve structural wear & fire risk.', effectSummary: '-40% decay & fire risk', moneyCost: 240, materials: { stone: 4, steel: 2 }, requires: [], linkedCoreTech: 'fire_proofing' },
  { id: 'green_architecture', branch: 'Environment', tier: 1, name: 'Biophilic Terraces', description: 'Hanging sky-gardens scrub soot from avenues.', effectSummary: '-30% city pollution', moneyCost: 350, materials: { wood: 4, glass: 4 }, requires: ['fire_proofing', 'drip_water'], linkedCoreTech: 'green_architecture' },

  // Comms
  { id: 'fiber_backbone', branch: 'Comms', tier: 1, name: 'Sky Fiber Mesh', description: 'Optical conduits link civic hubs and businesses.', effectSummary: '+15% commercial tax', moneyCost: 270, materials: { glass: 4, steel: 2 }, requires: ['smart_traffic'] },

  // Automation
  { id: 'smart_grid_nodes', branch: 'Automation', tier: 1, name: 'Predictive Load AI', description: 'Automated valves balance water & power hourly.', effectSummary: '+10% utility buffer', moneyCost: 300, materials: { steel: 3, glass: 3 }, requires: ['solar_roofs'] },

  // Logistics
  { id: 'drone_freight', branch: 'Logistics', tier: 1, name: 'Cargo Drone Pads', description: 'Lightweight rooftop drops bypass jammed roads.', effectSummary: '+35% freight speed', moneyCost: 280, materials: { steel: 4, goods: 2 }, requires: ['modular_steel'] },

  // Planning
  { id: 'mixed_zoning', branch: 'Planning', tier: 0, name: '15-Minute Charter', description: 'Walkable mixed blocks reduce commute strain.', effectSummary: '+8 citizen happiness', moneyCost: 175, materials: { wood: 2, stone: 2 }, requires: [] },
  { id: 'zoning_digital', branch: 'Planning', tier: 2, name: 'Digital Twin Atlas', description: 'Citywide modeling lifts land value & revenue.', effectSummary: '+12 land value globally', moneyCost: 480, materials: { glass: 6, goods: 4 }, requires: ['sky_university', 'fiber_backbone'] },
];

export function canUnlockTechNode(
  node: TechNodeConfig,
  unlocked: string[],
  money: number,
  materials: MaterialsInventory
): boolean {
  if (unlocked.includes(node.id)) return false;
  if (money < node.moneyCost) return false;
  for (const req of node.requires) {
    if (!unlocked.includes(req)) return false;
  }
  for (const [k, qty] of Object.entries(node.materials)) {
    if ((materials[k as keyof MaterialsInventory] ?? 0) < (qty ?? 0)) return false;
  }
  return true;
}

// --- 4. Regional Sky-Atlas & Trade Agreements (Sec. 32) ---

export const REGIONAL_CITIES: RegionalCity[] = [
  {
    id: 'cloudport',
    name: 'Cloudport',
    specialty: 'Logistics',
    distanceKm: 18,
    xPct: 20,
    yPct: 26,
    population: 48200,
    relation: 78,
    exportMaterial: 'steel',
    exportQtyPerDay: 2,
    importMaterial: 'food',
    importPricePerUnit: 20,
    dailyTradeIncome: 46,
    dailyTradeCost: 18,
    tourismLink: 42,
    accent: '#38bdf8',
    tagline: 'Deep-sky container hub connecting outer archipelagos.',
  },
  {
    id: 'verdant',
    name: 'Verdant Vale',
    specialty: 'Agriculture',
    distanceKm: 12,
    xPct: 80,
    yPct: 24,
    population: 21400,
    relation: 86,
    exportMaterial: 'food',
    exportQtyPerDay: 3,
    importMaterial: 'goods',
    importPricePerUnit: 38,
    dailyTradeIncome: 34,
    dailyTradeCost: 14,
    tourismLink: 28,
    accent: '#34d399',
    tagline: 'Terraced orchards supplying crisp grain and coffee beans.',
  },
  {
    id: 'ironforge',
    name: 'Ironforge Mesa',
    specialty: 'Metallurgy',
    distanceKm: 26,
    xPct: 19,
    yPct: 74,
    population: 34900,
    relation: 64,
    exportMaterial: 'stone',
    exportQtyPerDay: 3,
    importMaterial: 'coffee',
    importPricePerUnit: 29,
    dailyTradeIncome: 52,
    dailyTradeCost: 22,
    tourismLink: 16,
    accent: '#f59e0b',
    tagline: 'Quarry spires smelting high-grade girder steel and glass.',
  },
  {
    id: 'aetherbay',
    name: 'Aether Bay',
    specialty: 'Tourism',
    distanceKm: 21,
    xPct: 81,
    yPct: 74,
    population: 39100,
    relation: 82,
    exportMaterial: 'glass',
    exportQtyPerDay: 2,
    importMaterial: 'goods',
    importPricePerUnit: 40,
    dailyTradeIncome: 62,
    dailyTradeCost: 24,
    tourismLink: 78,
    accent: '#f472b6',
    tagline: 'Floating resort lagoons famed for twilight concerts.',
  },
];

// --- 5. Scenario Presets (Sec. 50 & 85) ---

export const SCENARIO_PRESETS: ScenarioConfig[] = [
  {
    id: 'meadow',
    name: 'Sunlit Meadow',
    difficulty: 'Relaxed',
    tagline: 'Balanced flagship sky-island',
    description: 'Start with a healthy avenue spine, civic services, farms, and blooming Sakura Ward.',
    startingMoney: 1650,
    startingDebt: 0,
    startingWeather: 'clear',
    startingDay: 1,
    accent: '#34d399',
  },
  {
    id: 'port',
    name: 'Booming Skyport',
    difficulty: 'Balanced',
    tagline: 'Trade & commercial hub',
    description: 'Dense retail corridors, twin warehouses, and a busy bus depot ready for regional trade.',
    startingMoney: 2200,
    startingDebt: 300,
    startingWeather: 'clear',
    startingDay: 4,
    accent: '#38bdf8',
  },
  {
    id: 'foundry',
    name: 'Heavy Foundry',
    difficulty: 'Challenging',
    tagline: 'Industrial output vs. clean air',
    description: 'High steel & stone revenue tempered by heavy soot, noise, and urgent eco-cleanup targets.',
    startingMoney: 1950,
    startingDebt: 0,
    startingWeather: 'cloudy',
    startingDay: 8,
    accent: '#f59e0b',
  },
  {
    id: 'delta',
    name: 'Stormy Delta',
    difficulty: 'Challenging',
    tagline: 'Rain, runoff & drainage test',
    description: 'Frequent showers push stormwater drains and water plants to their limit. Expand parks fast.',
    startingMoney: 1500,
    startingDebt: 200,
    startingWeather: 'rain',
    startingDay: 12,
    accent: '#818cf8',
  },
  {
    id: 'recovery',
    name: 'Recession Recovery',
    difficulty: 'Challenging',
    tagline: 'Turn around a strapped city',
    description: 'High municipal debt and aging roofs test your taxation, bond strategy, and festival timing.',
    startingMoney: 980,
    startingDebt: 1400,
    startingWeather: 'cloudy',
    startingDay: 42,
    accent: '#fb7185',
  },
];

export function buildScenarioGrid(scenario: ScenarioId): Grid {
  const g: Grid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({ x, y, buildingType: BuildingType.None, level: 1, condition: scenario === 'recovery' ? 68 : 96 });
    }
    g.push(row);
  }
  const c = Math.floor(GRID_SIZE / 2);
  const put = (x: number, y: number, type: BuildingType, level = 1, condition = 98) => {
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return;
    g[y][x] = { x, y, buildingType: type, level, condition, builtDay: 1 };
  };

  // Base avenue spine
  for (let i = -4; i <= 4; i++) {
    put(c + i, c, BuildingType.Road, 1, 100);
    put(c, c + i, BuildingType.Road, 1, 100);
  }

  // Core shared civic services
  put(c - 1, c - 1, BuildingType.Cafe, 1);
  put(c + 1, c - 1, BuildingType.Commercial, scenario === 'port' ? 2 : 1);
  put(c - 1, c + 1, BuildingType.Park, 1);
  put(c + 1, c + 1, BuildingType.Plaza, 1);
  put(c - 3, c - 1, BuildingType.School, 1);
  put(c + 3, c - 1, BuildingType.Hospital, 1);
  put(c - 1, c + 3, BuildingType.BusHub, 1);
  put(c + 1, c + 3, BuildingType.FireStation, 1);
  put(c - 3, c + 1, BuildingType.PoliceStation, 1);
  put(c + 3, c + 1, BuildingType.WaterPlant, 1);
  put(c - 4, c - 1, BuildingType.Windmill, 1);
  put(c + 4, c + 1, BuildingType.Sakura, 1);

  if (scenario === 'meadow') {
    put(c - 2, c - 1, BuildingType.Residential, 1);
    put(c - 2, c - 2, BuildingType.Residential, 1);
    put(c + 2, c - 1, BuildingType.Residential, 1);
    put(c - 2, c + 1, BuildingType.Sakura, 1);
    put(c + 2, c + 1, BuildingType.Farm, 1);
    put(c + 2, c + 2, BuildingType.Farm, 1);
    put(c + 2, c + 3, BuildingType.Warehouse, 1);
    put(c - 1, c - 3, BuildingType.Industrial, 1);
    put(c + 1, c - 3, BuildingType.Tower, 1);
  } else if (scenario === 'port') {
    put(c - 2, c - 1, BuildingType.Commercial, 2);
    put(c + 2, c - 1, BuildingType.Commercial, 2);
    put(c - 1, c - 2, BuildingType.Tower, 2);
    put(c + 1, c - 2, BuildingType.Cafe, 2);
    put(c + 2, c + 1, BuildingType.Warehouse, 2);
    put(c - 2, c + 2, BuildingType.Warehouse, 1);
    put(c - 2, c + 1, BuildingType.Residential, 2);
    put(c + 2, c + 2, BuildingType.Residential, 1);
    put(c + 3, c + 2, BuildingType.Farm, 1);
    put(c + 1, c - 3, BuildingType.Industrial, 1);
  } else if (scenario === 'foundry') {
    put(c - 2, c - 1, BuildingType.Industrial, 2);
    put(c - 2, c - 2, BuildingType.Industrial, 2);
    put(c - 1, c - 3, BuildingType.Industrial, 2);
    put(c + 2, c - 1, BuildingType.Warehouse, 2);
    put(c + 2, c + 1, BuildingType.Residential, 1);
    put(c - 2, c + 1, BuildingType.Residential, 1);
    put(c + 1, c - 3, BuildingType.Windmill, 1);
    put(c + 2, c + 2, BuildingType.Farm, 1);
    put(c - 1, c - 2, BuildingType.Tower, 1);
  } else if (scenario === 'delta') {
    put(c - 2, c - 1, BuildingType.Residential, 1);
    put(c + 2, c - 1, BuildingType.Residential, 1);
    put(c - 2, c + 1, BuildingType.WaterPlant, 1);
    put(c + 2, c + 1, BuildingType.Farm, 1);
    put(c + 2, c + 2, BuildingType.Farm, 2);
    put(c - 1, c - 2, BuildingType.Park, 1);
    put(c + 1, c - 2, BuildingType.Sakura, 1);
    put(c - 2, c + 2, BuildingType.Industrial, 1);
    put(c + 2, c + 3, BuildingType.Warehouse, 1);
  } else {
    // recession recovery: older condition
    put(c - 2, c - 1, BuildingType.Residential, 1, 62);
    put(c + 2, c - 1, BuildingType.Residential, 1, 58);
    put(c - 1, c - 2, BuildingType.Commercial, 1, 54);
    put(c + 1, c - 2, BuildingType.Industrial, 1, 52);
    put(c + 2, c + 1, BuildingType.Farm, 1, 66);
    put(c + 2, c + 2, BuildingType.Warehouse, 1, 60);
    put(c - 2, c + 1, BuildingType.Sakura, 1, 80);
  }

  return g;
}

// --- 6. Real Estate Sub-Markets (Sec. 58) ---

export function computeHousingSegments(
  intelligence: CityIntelligenceReport,
  rentControlFactor: number
): HousingSegment[] {
  const { households, avgLandValue, avgPollution } = intelligence;
  const basePrice = Math.max(95, households.avgHomePrice);
  const baseRent = Math.max(24, households.avgRent);
  const resCount = Math.max(
    1,
    intelligence.buildings.filter((b) => b.category === 'residential').length
  );
  const gentrificationBase = avgLandValue - avgPollution * 0.4;
  const risk = (offset: number): HousingSegment['gentrificationRisk'] =>
    gentrificationBase + offset > 78 ? 'High' : gentrificationBase + offset > 58 ? 'Moderate' : 'Low';

  const specs: {
    id: string;
    type: HousingSegment['type'];
    share: number;
    priceMult: number;
    rentMult: number;
    yieldAdj: number;
    demandAdj: number;
    gOff: number;
  }[] = [
    { id: 'seg-det', type: 'Detached Homes', share: 0.22, priceMult: 1.25, rentMult: 1.12, yieldAdj: 4.1, demandAdj: 6, gOff: 4 },
    { id: 'seg-twn', type: 'Townhouses', share: 0.2, priceMult: 1.0, rentMult: 0.96, yieldAdj: 4.8, demandAdj: 4, gOff: 0 },
    { id: 'seg-rnt', type: 'Rental Apartments', share: 0.24, priceMult: 0.78, rentMult: 0.85, yieldAdj: 6.2, demandAdj: 10, gOff: 10 },
    { id: 'seg-cnd', type: 'Owned Condos', share: 0.14, priceMult: 1.15, rentMult: 1.08, yieldAdj: 4.6, demandAdj: 2, gOff: 6 },
    { id: 'seg-aff', type: 'Affordable Units', share: 0.12, priceMult: 0.56, rentMult: 0.6, yieldAdj: 3.8, demandAdj: 18, gOff: -12 },
    { id: 'seg-lux', type: 'Luxury Sky Lofts', share: 0.08, priceMult: 1.85, rentMult: 1.65, yieldAdj: 5.4, demandAdj: avgLandValue > 65 ? 12 : -8, gOff: 18 },
  ];

  return specs.map((s) => ({
    id: s.id,
    type: s.type,
    units: Math.max(4, Math.round(resCount * 16 * s.share)),
    avgPrice: Math.round(basePrice * s.priceMult),
    monthlyRent: Math.round(baseRent * s.rentMult * rentControlFactor),
    vacancyRate: Number(clamp(households.vacancyRate + (rentControlFactor - 1) * 18 - s.demandAdj * 0.15, 1.5, 22).toFixed(1)),
    yieldPct: Number(clamp(s.yieldAdj * (0.75 + rentControlFactor * 0.25), 2.1, 11.4).toFixed(1)),
    demandScore: Math.round(clamp(households.affordabilityIndex * 0.5 + 32 + s.demandAdj - (rentControlFactor - 1) * 35, 18, 100)),
    gentrificationRisk: risk(s.gOff),
  }));
}

// --- 7. Corporate Registry (Sec. 68) ---

const CORP_SUFFIXES: Record<CorporateEntity['sector'], string[]> = {
  Retail: ['SkyMart', 'CloudTrade', 'Avenue Goods', 'Beacon Supply'],
  Hospitality: ['Lantern Roasters', 'Aero Brew', 'Drift Cafe', 'Terrace Tea'],
  Manufacturing: ['Foundry Works', 'Ironspire Alloy', 'Skyline Forge', 'Metric Fab'],
  Agriculture: ['Verdant Growers', 'Sunbeam Orchards', 'Canopy Greens'],
  Landmark: ['SkyMetropolis Spire', 'Apex Civic Trust', 'Horizon Tower'],
};

export function computeCorporations(buildings: BuildingEntity[]): CorporateEntity[] {
  const out: CorporateEntity[] = [];
  for (const b of buildings) {
    let sector: CorporateEntity['sector'] | null = null;
    if (b.buildingType === BuildingType.Commercial) sector = 'Retail';
    else if (b.buildingType === BuildingType.Cafe) sector = 'Hospitality';
    else if (b.buildingType === BuildingType.Industrial || b.buildingType === BuildingType.Warehouse) sector = 'Manufacturing';
    else if (b.buildingType === BuildingType.Farm) sector = 'Agriculture';
    else if (b.buildingType === BuildingType.Tower) sector = 'Landmark';
    if (!sector) continue;

    const names = CORP_SUFFIXES[sector];
    const hash = (b.x * 7 + b.y * 13) % names.length;
    const rev = Math.max(12, Math.round(b.accounting.revenue * 3.4));
    const margin = b.accounting.revenue > 0
      ? Math.round(clamp((b.accounting.profit / b.accounting.revenue) * 100, -35, 68))
      : 0;
    const rating: CorporateEntity['creditRating'] =
      margin >= 38 ? 'AAA' : margin >= 24 ? 'AA' : margin >= 10 ? 'A' : margin >= 0 ? 'BBB' : 'CCC';

    out.push({
      id: `corp-${b.x}-${b.y}`,
      name: `${names[hash]} #${b.x + b.y + 1}`,
      sector,
      district: b.district,
      owner: b.ownerName,
      x: b.x,
      y: b.y,
      level: b.level,
      employees: Math.max(4, Math.round(b.occupancy * 0.45 + b.level * 6)),
      dailyRevenue: rev,
      marginPct: margin,
      creditRating: rating,
      status: b.status === 'operational' && margin >= 18 ? 'Thriving' : margin < 0 || b.status !== 'operational' ? 'Watchlist' : 'Stable',
    });
  }
  return out.sort((a, b) => b.dailyRevenue - a.dailyRevenue).slice(0, 14);
}

// --- 8. Tourism Calculation (Sec. 76) ---

export function computeTourismSummary(
  buildings: BuildingEntity[],
  happiness: number,
  activeFestival: ActiveFestivalState | null,
  regionalCities: RegionalCity[],
  activeTradePacts: string[],
  seasonIncomeMod: number
): TourismSummary {
  let parks = 0;
  let cafes = 0;
  let towers = 0;
  let comm = 0;
  for (const b of buildings) {
    if (b.buildingType === BuildingType.Park || b.buildingType === BuildingType.Sakura || b.buildingType === BuildingType.Plaza) parks++;
    else if (b.buildingType === BuildingType.Cafe) cafes++;
    else if (b.buildingType === BuildingType.Tower) towers++;
    else if (b.buildingType === BuildingType.Commercial) comm++;
  }

  const regionalBonus = regionalCities
    .filter((c) => activeTradePacts.includes(c.id))
    .reduce((sum, c) => sum + c.tourismLink, 0);

  const attractionScore = Math.round(clamp(18 + parks * 7 + cafes * 9 + towers * 16 + comm * 4 + happiness * 0.25, 10, 100));
  const tourists = Math.round((attractionScore * 1.4 + regionalBonus * 0.6) * seasonIncomeMod);
  const businessVisitors = Math.round((comm * 14 + towers * 22 + 12) * seasonIncomeMod);
  const dayVisitors = Math.round((parks * 12 + cafes * 18 + 10));
  const eventVisitors = activeFestival ? activeFestival.visitorBoost : 0;
  const dailyVisitors = tourists + businessVisitors + dayVisitors + eventVisitors;
  const hotelDemand = Math.round(clamp(dailyVisitors / 4.2, 12, 100));
  const dailyTourismRevenue = Math.round(dailyVisitors * 0.22 + (activeFestival?.dailyRevenue ?? 0));

  return {
    dailyVisitors,
    businessVisitors,
    tourists,
    dayVisitors,
    eventVisitors,
    hotelDemand,
    attractionScore,
    dailyTourismRevenue,
  };
}

// --- 9. Missions & Progression Rank (Sec. 34 & 35) ---

export function computeCityRank(population: number, happiness: number, techCount: number): { rank: string; progress: number } {
  const score = population + happiness * 1.2 + techCount * 65;
  if (score < 220) return { rank: 'Cloud Hamlet', progress: Math.round((score / 220) * 100) };
  if (score < 420) return { rank: 'Sky Village', progress: Math.round(((score - 220) / 200) * 100) };
  if (score < 700) return { rank: 'Terrace Town', progress: Math.round(((score - 420) / 280) * 100) };
  if (score < 1100) return { rank: 'Sky City', progress: Math.round(((score - 700) / 400) * 100) };
  return { rank: 'Grand Sky Capital', progress: 100 };
}

export function computeMissions(params: {
  population: number;
  money: number;
  netBalance: number;
  happiness: number;
  avgPollution: number;
  education: number;
  health: number;
  foodSecurity: number;
  busFleet: number;
  unlockedTechCount: number;
  tradePactCount: number;
  tourismVisitors: number;
  claimedIds: string[];
}): CityMission[] {
  const {
    population,
    netBalance,
    happiness,
    avgPollution,
    education,
    health,
    foodSecurity,
    busFleet,
    unlockedTechCount,
    tradePactCount,
    tourismVisitors,
    claimedIds,
  } = params;

  const list: Omit<CityMission, 'completed' | 'claimed'>[] = [
    {
      id: 'm_pop_160',
      title: 'Growing Skyline',
      category: 'Growth',
      description: 'Reach 160 citizens across your neighborhoods.',
      current: population,
      target: 160,
      unit: 'pop',
      rewardMoney: 260,
      rewardMaterials: { wood: 5, stone: 5 },
    },
    {
      id: 'm_budget_pos',
      title: 'Surplus Treasury',
      category: 'Economy',
      description: 'Achieve a daily net balance of +$90/day.',
      current: Math.max(0, netBalance),
      target: 90,
      unit: '$/d',
      rewardMoney: 300,
      rewardMaterials: { goods: 4 },
    },
    {
      id: 'm_clean_air',
      title: 'Breathable Sky',
      category: 'Sustainability',
      description: 'Keep average pollution at 16% or below.',
      current: Math.max(0, Math.round(40 - avgPollution)),
      target: 24,
      unit: 'clean',
      rewardMoney: 240,
      rewardMaterials: { wood: 6, glass: 3 },
    },
    {
      id: 'm_food_sec',
      title: 'Full Granaries',
      category: 'Utilities',
      description: 'Lift food security above 80% with farms or trade.',
      current: foodSecurity,
      target: 80,
      unit: '%',
      rewardMoney: 220,
      rewardMaterials: { food: 10 },
    },
    {
      id: 'm_civic_care',
      title: 'Scholarly & Healthy',
      category: 'Civic',
      description: 'Average 65% across Education & Healthcare coverage.',
      current: Math.round((education + health) / 2),
      target: 65,
      unit: '%',
      rewardMoney: 340,
      rewardMaterials: { steel: 4, glass: 4 },
    },
    {
      id: 'm_transit',
      title: 'Connected Transit',
      category: 'Utilities',
      description: 'Operate at least 3 electric Sky Buses.',
      current: busFleet,
      target: 3,
      unit: 'buses',
      rewardMoney: 210,
      rewardMaterials: { steel: 5 },
    },
    {
      id: 'm_tech_3',
      title: 'Frontier Research',
      category: 'Research',
      description: 'Unlock 3 technologies in the Blueprint Tree.',
      current: unlockedTechCount,
      target: 3,
      unit: 'techs',
      rewardMoney: 360,
      rewardMaterials: { glass: 5, goods: 3 },
    },
    {
      id: 'm_trade_2',
      title: 'Regional Envoy',
      category: 'Economy',
      description: 'Sign 2 active trade pacts in the Sky-Atlas.',
      current: tradePactCount,
      target: 2,
      unit: 'pacts',
      rewardMoney: 320,
      rewardMaterials: { coffee: 6, steel: 4 },
    },
    {
      id: 'm_tourism',
      title: 'Destination Capital',
      category: 'Civic',
      description: 'Host 300+ daily visitors via cafes, parks, or festivals.',
      current: tourismVisitors,
      target: 300,
      unit: 'vis',
      rewardMoney: 420,
      rewardMaterials: { coffee: 8, goods: 6 },
    },
    {
      id: 'm_happy_82',
      title: 'Radiant Metropolis',
      category: 'Civic',
      description: 'Maintain 82% citizen happiness citywide.',
      current: happiness,
      target: 82,
      unit: '%',
      rewardMoney: 380,
      rewardMaterials: { goods: 6, glass: 4 },
    },
  ];

  return list.map((m) => ({
    ...m,
    completed: m.current >= m.target,
    claimed: claimedIds.includes(m.id),
  }));
}

// --- 10. Live Causal Dependency Graph (Sec. 88) ---

export function buildCausalGraph(
  intelligence: CityIntelligenceReport,
  worldSystems: WorldSystemsReport,
  tourism: TourismSummary,
  happiness: number
): { nodes: CausalNode[]; edges: CausalEdge[] } {
  const s = worldSystems.serviceSummary;
  const nodes: CausalNode[] = [
    { id: 'utilities', label: 'Power & Water', group: 'Infra', score: Math.round((intelligence.connectedRatio * 60) + (s.sewageSupply >= s.sewageDemand ? 40 : 12)), x: 110, y: 120, summary: 'Grid uptime & sewage processing sustain every building.' },
    { id: 'traffic', label: 'Traffic Flow', group: 'Infra', score: clamp(100 - s.avgTraffic, 5, 100), x: 110, y: 280, summary: 'Clear avenues speed freight, commuters, and buses.' },
    { id: 'food', label: 'Food Supply', group: 'Infra', score: s.foodSecurity, x: 110, y: 440, summary: 'Farms & regional imports feed households and keep prices fair.' },
    { id: 'pollution', label: 'Air Quality', group: 'Environment', score: clamp(100 - intelligence.avgPollution, 5, 100), x: 360, y: 110, summary: 'Lower soot improves health, land value, and housing demand.' },
    { id: 'freight', label: 'Freight & Market', group: 'Economy', score: clamp(Math.round(s.freightThroughput * 1.4), 10, 100), x: 360, y: 280, summary: 'Warehouses and low congestion lower commodity volatility.' },
    { id: 'health', label: 'Public Health', group: 'Society', score: s.health, x: 360, y: 440, summary: 'Hospitals & clean air suppress epidemic waves.' },
    { id: 'education', label: 'Education', group: 'Society', score: s.education, x: 610, y: 110, summary: 'Schools lift wages, research velocity, and tech startups.' },
    { id: 'housing', label: 'Land & Housing', group: 'Economy', score: intelligence.avgLandValue, x: 610, y: 280, summary: 'Parks, safety, and transit lift neighborhood land value.' },
    { id: 'tourism', label: 'Tourism', group: 'Economy', score: tourism.attractionScore, x: 610, y: 440, summary: 'Cafes, festivals & atlas links attract daily visitors.' },
    { id: 'happiness', label: 'Happiness', group: 'Society', score: happiness, x: 860, y: 190, summary: 'Net quality of life drives growth and public opinion.' },
    { id: 'treasury', label: 'Treasury Health', group: 'Economy', score: clamp(Math.round(50 + intelligence.budget.netBalance * 0.25), 5, 100), x: 860, y: 370, summary: 'Tax income, trade & tourism fund civic expansion.' },
  ];

  const edges: CausalEdge[] = [
    { from: 'utilities', to: 'pollution', polarity: 'positive', strength: 0.72, label: 'Clean grid reduces soot' },
    { from: 'utilities', to: 'housing', polarity: 'positive', strength: 0.8, label: 'Reliable pipes lift value' },
    { from: 'traffic', to: 'freight', polarity: 'positive', strength: 0.88, label: 'Smooth roads speed cargo' },
    { from: 'traffic', to: 'happiness', polarity: 'positive', strength: 0.65, label: 'Short commutes' },
    { from: 'food', to: 'health', polarity: 'positive', strength: 0.74, label: 'Nutrition reduces illness' },
    { from: 'food', to: 'happiness', polarity: 'positive', strength: 0.7, label: 'Food security' },
    { from: 'pollution', to: 'health', polarity: 'positive', strength: 0.85, label: 'Clean air boosts health' },
    { from: 'pollution', to: 'housing', polarity: 'positive', strength: 0.76, label: 'Attracts residents' },
    { from: 'freight', to: 'treasury', polarity: 'positive', strength: 0.82, label: 'Cargo drives tax revenue' },
    { from: 'health', to: 'happiness', polarity: 'positive', strength: 0.8, label: 'Healthy citizens' },
    { from: 'education', to: 'housing', polarity: 'positive', strength: 0.68, label: 'Top schools boost value' },
    { from: 'education', to: 'happiness', polarity: 'positive', strength: 0.6, label: 'Higher wages' },
    { from: 'education', to: 'treasury', polarity: 'positive', strength: 0.72, label: 'Skilled workforce taxes' },
    { from: 'housing', to: 'treasury', polarity: 'positive', strength: 0.84, label: 'Property tax yield' },
    { from: 'housing', to: 'happiness', polarity: 'positive', strength: 0.64, label: 'Neighborhood pride' },
    { from: 'tourism', to: 'treasury', polarity: 'positive', strength: 0.86, label: 'Visitor spending' },
    { from: 'tourism', to: 'happiness', polarity: 'positive', strength: 0.58, label: 'Vibrant culture' },
    { from: 'happiness', to: 'treasury', polarity: 'positive', strength: 0.75, label: 'Growth & retention' },
  ];

  return { nodes, edges };
}

// --- 11. Master Grand Systems Compute ---

export function computeGrandSystems(params: {
  intelligence: CityIntelligenceReport;
  worldSystems: WorldSystemsReport;
  population: number;
  money: number;
  happiness: number;
  rentControlFactor: number;
  districtOrdinances: Record<string, DistrictOrdinanceId[]>;
  activeFestival: ActiveFestivalState | null;
  activeTradePacts: string[];
  unlockedTechNodes: string[];
  claimedMissionIds: string[];
}): GrandSystemsReport {
  const {
    intelligence,
    worldSystems,
    population,
    money,
    happiness,
    rentControlFactor,
    districtOrdinances,
    activeFestival,
    activeTradePacts,
    unlockedTechNodes,
    claimedMissionIds,
  } = params;

  const ordinanceEffects = computeOrdinanceEffects(districtOrdinances);
  const housingSegments = computeHousingSegments(intelligence, rentControlFactor);
  const corporations = computeCorporations(intelligence.buildings);
  const tourism = computeTourismSummary(
    intelligence.buildings,
    happiness,
    activeFestival,
    REGIONAL_CITIES,
    activeTradePacts,
    worldSystems.seasonIncomeMod
  );
  const { rank, progress } = computeCityRank(population, happiness, unlockedTechNodes.length);
  const missions = computeMissions({
    population,
    money,
    netBalance: intelligence.budget.netBalance,
    happiness,
    avgPollution: intelligence.avgPollution,
    education: worldSystems.serviceSummary.education,
    health: worldSystems.serviceSummary.health,
    foodSecurity: worldSystems.serviceSummary.foodSecurity,
    busFleet: worldSystems.serviceSummary.busFleetCount,
    unlockedTechCount: unlockedTechNodes.length,
    tradePactCount: activeTradePacts.length,
    tourismVisitors: tourism.dailyVisitors,
    claimedIds: claimedMissionIds,
  });
  const { nodes: causalNodes, edges: causalEdges } = buildCausalGraph(
    intelligence,
    worldSystems,
    tourism,
    happiness
  );

  return {
    housingSegments,
    corporations,
    tourism,
    missions,
    causalNodes,
    causalEdges,
    cityRank: rank,
    cityRankProgress: progress,
    ordinanceEffects,
  };
}
