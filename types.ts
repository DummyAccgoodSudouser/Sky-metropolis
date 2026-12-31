/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
export enum BuildingType {
  None = 'None',
  Road = 'Road',
  Residential = 'Residential',
  Commercial = 'Commercial',
  Cafe = 'Cafe',
  Industrial = 'Industrial',
  Farm = 'Farm',
  School = 'School',
  Hospital = 'Hospital',
  FireStation = 'FireStation',
  PoliceStation = 'PoliceStation',
  BusHub = 'BusHub',
  Warehouse = 'Warehouse',
  WaterPlant = 'WaterPlant',
  Park = 'Park',
  Sakura = 'Sakura',
  Windmill = 'Windmill',
  Plaza = 'Plaza',
  Tower = 'Tower',
}

export type ActiveTool = BuildingType | 'inspect';

export interface BuildingConfig {
  type: BuildingType;
  cost: number;
  name: string;
  description: string;
  color: string; // Main color for 3D material
  popGen: number; // Population generation per tick
  incomeGen: number; // Money generation per tick
  ecoScore?: number;
}

export type MaterialType = 'wood' | 'stone' | 'steel' | 'glass' | 'goods' | 'coffee' | 'food';

export type MaterialsInventory = Record<MaterialType, number>;

export interface TileData {
  x: number;
  y: number;
  buildingType: BuildingType;
  variant?: number;
  level?: number; // 1 to 3
  builtDay?: number;
  condition?: number; // 0..100
  lastMaintainedDay?: number;
  ownerName?: string;
  skin?: string; // Architectural skin ID (independent of capacity)
  visualQuality?: 'plain' | 'improved' | 'premium' | 'iconic' | 'futuristic';
  infraTier?: 1 | 2 | 3 | 4 | 5 | 6;
  assetId?: string; // Exact encyclopedia asset ID (e.g. 'en_nuclear', 'cu_stadium', 'tr_boulevard')
}

export type Grid = TileData[][];

export interface CityStats {
  money: number;
  population: number;
  day: number;
}

export interface SelectedBuildingInfo {
  x: number;
  y: number;
  buildingType: BuildingType;
  level: number;
}

export interface AIGoal {
  description: string;
  targetType: 'population' | 'money' | 'building_count';
  targetValue: number;
  buildingType?: BuildingType;
  reward: number;
  completed: boolean;
}

export interface NewsItem {
  id: string;
  text: string;
  type: 'positive' | 'negative' | 'neutral';
}

export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'snow';

export type DayPhase = 'night' | 'dawn' | 'day' | 'sunset' | 'dusk';

export type TimeSpeed = 0 | 1 | 4 | 12 | 30;

export type CameraPreset = 'iso' | 'close' | 'top' | 'side';

// --- Expansion Pack: Advanced Interconnected City Simulation Types ---

export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';

export type OverlayMode =
  | 'none'
  | 'landValue'
  | 'pollution'
  | 'road'
  | 'power'
  | 'water'
  | 'condition'
  | 'fireRisk'
  | 'traffic'
  | 'education'
  | 'health'
  | 'safety'
  | 'floodRisk'
  | 'noise'
  | 'trips';

export type PolicyId =
  | 'free_transit'
  | 'eco_standards'
  | 'recycling_mandate'
  | 'smart_grid'
  | 'affordable_housing'
  | 'safety_lighting';

export type TechId =
  | 'solar_roofs'
  | 'drip_water'
  | 'lean_mfg'
  | 'fire_proofing'
  | 'smart_traffic'
  | 'green_architecture';

export type EconomicCycle = 'expansion' | 'boom' | 'slowdown' | 'recession' | 'recovery';

export type BuildingStatus =
  | 'operational'
  | 'partially_operational'
  | 'temporarily_closed'
  | 'under_maintenance'
  | 'financially_distressed'
  | 'abandoned';

export type BuildingCategory =
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'civic'
  | 'utility'
  | 'eco'
  | 'road'
  | 'empty';

export interface TaxRates {
  residential: number; // 3..18
  commercial: number; // 3..18
  industrial: number; // 3..18
}

export interface BuildingAccounting {
  revenue: number;
  expenses: number;
  electricityCost: number;
  waterCost: number;
  maintenanceCost: number;
  taxes: number;
  profit: number;
}

export interface BuildingEntity {
  id: string;
  x: number;
  y: number;
  buildingType: BuildingType;
  name: string;
  category: BuildingCategory;
  district: string;
  ownerName: string;
  builtDay: number;
  age: number;
  level: number;
  condition: number; // 0..100
  status: BuildingStatus;
  statusReason: string;
  efficiency: number; // 0..1
  capacity: number;
  occupancy: number;
  landValue: number; // 0..100
  pollution: number; // 0..100
  fireRisk: number; // 0..100
  crimeRisk: number; // 0..100
  roadConnected: boolean;
  hasPower: boolean;
  hasWater: boolean;
  marketValue: number;
  repairCostMoney: number;
  repairCostStone: number;
  accounting: BuildingAccounting;
}

export interface TileMetrics {
  x: number;
  y: number;
  landValue: number; // 0..100
  pollution: number; // 0..100
  fireRisk: number; // 0..100
  crimeRisk: number; // 0..100
  roadConnected: boolean;
  condition: number; // 0..100
  powerScore: number; // 0..100
  waterScore: number; // 0..100
  traffic?: number; // 0..100
  education?: number; // 0..100
  health?: number; // 0..100
  safety?: number; // 0..100
  floodRisk?: number; // 0..100
  noise?: number; // 0..100
}

export interface DistrictSummary {
  id: string;
  name: string;
  specialty: string;
  buildings: number;
  population: number;
  jobs: number;
  avgLandValue: number;
  avgPollution: number;
  avgCondition: number;
  happiness: number;
  taxContribution: number;
  status: 'thriving' | 'stable' | 'stressed';
}

export interface HouseholdCohortSummary {
  lowIncomeShare: number; // %
  middleIncomeShare: number; // %
  highIncomeShare: number; // %
  avgSalary: number;
  avgRent: number;
  avgHomePrice: number;
  affordabilityIndex: number; // 0..100
  unemploymentRate: number; // 0..100
  vacancyRate: number; // 0..100
  educationScore: number; // 0..100
  healthScore: number; // 0..100
  safetyScore: number; // 0..100
  commuteScore: number; // 0..100
  floodRisk: number; // 0..100
  congestionScore: number; // 0..100
  housingStatus: 'shortage' | 'balanced' | 'oversupply';
}

export interface BudgetBreakdown {
  totalIncome: number;
  residentialTax: number;
  commercialTax: number;
  industrialTax: number;
  goodsRevenue: number;
  tourismRevenue: number;
  totalExpenses: number;
  roadMaintenance: number;
  buildingMaintenance: number;
  policyUpkeep: number;
  debtInterest: number;
  netBalance: number;
  debt: number;
}

export interface CausalFactor {
  label: string;
  delta: number; // positive or negative contribution
  reason: string;
}

export interface CityAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
  system: string;
  fixHint: string;
}

export interface HistoryPoint {
  day: number;
  money: number;
  population: number;
  happiness: number;
  income: number;
  expenses: number;
  landValue: number;
  pollution: number;
  powerRatio: number;
  waterRatio: number;
}

export interface WorldEventState {
  id: string;
  title: string;
  effectLabel: string;
  daysRemaining: number;
  incomeMod: number;
  demandMod: number;
  happinessMod: number;
  pollutionMod: number;
}

export interface PolicyConfig {
  id: PolicyId;
  name: string;
  description: string;
  dailyCost: number;
  benefit: string;
  tradeoff: string;
}

export interface TechConfig {
  id: TechId;
  branch: string;
  name: string;
  description: string;
  moneyCost: number;
  materials: Partial<MaterialsInventory>;
  requires?: TechId[];
  effectSummary: string;
}

export interface CityIntelligenceReport {
  cycle: EconomicCycle;
  cycleLabel: string;
  tileMetrics: TileMetrics[][];
  buildings: BuildingEntity[];
  districts: DistrictSummary[];
  households: HouseholdCohortSummary;
  budget: BudgetBreakdown;
  alerts: CityAlert[];
  happinessFactors: CausalFactor[];
  avgLandValue: number;
  avgPollution: number;
  avgCondition: number;
  connectedRatio: number; // 0..1
  disconnectedCount: number;
  distressedCount: number;
}

export interface CitySaveData {
  version: number;
  savedAt: string;
  name: string;
  grid: Grid;
  stats: CityStats;
  materials: MaterialsInventory;
  taxRates: TaxRates;
  policies: PolicyId[];
  unlockedTechs: TechId[];
  debt: number;
  history: HistoryPoint[];
  displayHour: number;
  weather: WeatherType;
  grandState?: SavedGrandState;
}

export interface SaveSlotMeta {
  slot: number;
  empty: boolean;
  name?: string;
  savedAt?: string;
  day?: number;
  population?: number;
  money?: number;
}

// --- Deep World Systems: Agents, Market, Transit, Sewage, Seasons, Incidents ---

export type CitizenActivity =
  | 'sleeping'
  | 'morning_prep'
  | 'commuting_work'
  | 'working'
  | 'lunch_break'
  | 'shopping'
  | 'leisure'
  | 'returning_home'
  | 'school';

export interface CitizenCohortAgent {
  id: string;
  name: string;
  group: 'Working Families' | 'Students & Youth' | 'Cafe & Retail Staff' | 'Foundry Engineers' | 'Seniors & Artists';
  count: number;
  homeDistrict: string;
  workDistrict: string;
  activity: CitizenActivity;
  scheduleNote: string;
  satisfaction: number; // 0..100
  commuteMode: 'walk' | 'bus' | 'car' | 'bike';
  avgWage: number;
  savingsRatio: number; // 0..1
  color: string;
}

export interface MarketCommodity {
  material: MaterialType;
  label: string;
  price: number;
  basePrice: number;
  trend: 'up' | 'down' | 'flat';
  supplyRate: number;
  demandRate: number;
  stock: number;
  scarcity: 'surplus' | 'balanced' | 'tight' | 'scarce';
}

export interface ServiceCoverageSummary {
  education: number; // 0..100
  health: number; // 0..100
  fire: number; // 0..100
  police: number; // 0..100
  transit: number; // 0..100
  sewageSupply: number;
  sewageDemand: number;
  garbageSupply: number;
  garbageDemand: number;
  stormwaterRisk: number; // 0..100
  foodSecurity: number; // 0..100
  storageUsed: number;
  storageCapacity: number;
  freightThroughput: number;
  avgTraffic: number; // 0..100
  busFleetCount: number;
  parkingRatio: number; // 0..150%
  epidemicRisk: number; // 0..100
  publicOpinion: number; // 0..100
}

export interface CityIncident {
  id: string;
  type: 'fire' | 'traffic_jam' | 'water_main' | 'power_surge' | 'flu_wave' | 'storm_drain';
  title: string;
  detail: string;
  district: string;
  x: number;
  y: number;
  severity: 'moderate' | 'high';
  responseCost: number;
  daysLeft: number;
}

export interface RoadNodeCoord {
  x: number;
  y: number;
}

export interface WorldSystemsReport {
  season: SeasonType;
  seasonLabel: string;
  seasonDay: number; // 1..15
  temperatureC: number;
  seasonIncomeMod: number;
  seasonPowerMod: number;
  seasonWaterMod: number;
  seasonFarmMod: number;
  trafficGrid: number[][]; // 0..100 per tile
  educationGrid: number[][]; // 0..100
  healthGrid: number[][]; // 0..100
  safetyGrid: number[][]; // 0..100 (fire + police combined)
  floodGrid: number[][]; // 0..100
  noiseGrid: number[][]; // 0..100
  busRoute: RoadNodeCoord[];
  serviceSummary: ServiceCoverageSummary;
  cohorts: CitizenCohortAgent[];
  market: MarketCommodity[];
  tradeLimitPerAction: number;
}

// --- Grand Systems: Real Estate, Corporate, Ordinances, Tourism, Atlas, Tech Graph, Causal Graph, Missions, Scenarios ---

export type PlayMode = 'progression' | 'sandbox';

export type ModalView =
  | null
  | 'techTree'
  | 'atlas'
  | 'causal'
  | 'events'
  | 'ledger'
  | 'missions'
  | 'incident'
  | 'citybound'
  | 'encyclopedia';

export type DistrictOrdinanceId =
  | 'eco_ward'
  | 'night_market'
  | 'low_emissions'
  | 'freight_ban'
  | 'historic_charter'
  | 'tech_grant';

export interface DistrictOrdinanceConfig {
  id: DistrictOrdinanceId;
  name: string;
  effect: string;
  dailyCost: number;
  incomeDelta: number;
  happinessDelta: number;
  pollutionDelta: number;
  landValueDelta: number;
  trafficDelta: number;
}

export interface HousingSegment {
  id: string;
  type:
    | 'Detached Homes'
    | 'Townhouses'
    | 'Rental Apartments'
    | 'Owned Condos'
    | 'Affordable Units'
    | 'Luxury Sky Lofts';
  units: number;
  avgPrice: number;
  monthlyRent: number;
  vacancyRate: number; // %
  yieldPct: number;
  demandScore: number; // 0..100
  gentrificationRisk: 'Low' | 'Moderate' | 'High';
}

export interface CorporateEntity {
  id: string;
  name: string;
  sector: 'Retail' | 'Hospitality' | 'Manufacturing' | 'Agriculture' | 'Landmark';
  district: string;
  owner: string;
  x: number;
  y: number;
  level: number;
  employees: number;
  dailyRevenue: number;
  marginPct: number;
  creditRating: 'AAA' | 'AA' | 'A' | 'BBB' | 'CCC';
  status: 'Thriving' | 'Stable' | 'Watchlist';
}

export interface FestivalConfig {
  id: string;
  name: string;
  category: 'Cultural' | 'Music' | 'Trade' | 'Harvest' | 'Sports';
  durationDays: number;
  cost: number;
  visitorBoost: number;
  dailyRevenue: number;
  happinessBoost: number;
  trafficImpact: number;
  accent: string;
  description: string;
}

export interface ActiveFestivalState {
  id: string;
  name: string;
  category: FestivalConfig['category'];
  daysRemaining: number;
  visitorBoost: number;
  dailyRevenue: number;
  happinessBoost: number;
  trafficImpact: number;
}

export interface TourismSummary {
  dailyVisitors: number;
  businessVisitors: number;
  tourists: number;
  dayVisitors: number;
  eventVisitors: number;
  hotelDemand: number; // 0..100
  attractionScore: number; // 0..100
  dailyTourismRevenue: number;
}

export type TechBranch =
  | 'Energy'
  | 'Transport'
  | 'Construction'
  | 'Manufacturing'
  | 'Agriculture'
  | 'Healthcare'
  | 'Education'
  | 'Environment'
  | 'Comms'
  | 'Automation'
  | 'Logistics'
  | 'Planning';

export interface TechNodeConfig {
  id: string;
  branch: TechBranch;
  tier: 0 | 1 | 2;
  name: string;
  description: string;
  effectSummary: string;
  moneyCost: number;
  materials: Partial<MaterialsInventory>;
  requires: string[];
  linkedCoreTech?: TechId;
}

export interface RegionalCity {
  id: string;
  name: string;
  specialty: 'Logistics' | 'Agriculture' | 'Metallurgy' | 'Tourism';
  distanceKm: number;
  xPct: number; // SVG 0..100
  yPct: number; // SVG 0..100
  population: number;
  relation: number; // 0..100
  exportMaterial: MaterialType;
  exportQtyPerDay: number;
  importMaterial: MaterialType;
  importPricePerUnit: number;
  dailyTradeIncome: number;
  dailyTradeCost: number;
  tourismLink: number;
  accent: string;
  tagline: string;
}

export interface CityMission {
  id: string;
  title: string;
  category: 'Growth' | 'Utilities' | 'Civic' | 'Economy' | 'Sustainability' | 'Research';
  description: string;
  current: number;
  target: number;
  unit: string;
  completed: boolean;
  claimed: boolean;
  rewardMoney: number;
  rewardMaterials: Partial<MaterialsInventory>;
}

export type ScenarioId = 'meadow' | 'port' | 'foundry' | 'delta' | 'recovery';

export interface ScenarioConfig {
  id: ScenarioId;
  name: string;
  difficulty: 'Relaxed' | 'Balanced' | 'Challenging';
  tagline: string;
  description: string;
  startingMoney: number;
  startingDebt: number;
  startingWeather: WeatherType;
  startingDay: number;
  accent: string;
}

export interface CausalNode {
  id: string;
  label: string;
  group: 'Infra' | 'Economy' | 'Society' | 'Environment';
  score: number; // 0..100
  x: number; // SVG 0..1000
  y: number; // SVG 0..560
  summary: string;
}

export interface CausalEdge {
  from: string;
  to: string;
  polarity: 'positive' | 'negative';
  strength: number; // 0..1
  label: string;
}

export interface OrdinanceEffects {
  incomeDelta: number;
  happinessDelta: number;
  pollutionDelta: number;
  landValueDelta: number;
  trafficDelta: number;
  dailyCost: number;
}

export interface GrandSystemsReport {
  housingSegments: HousingSegment[];
  corporations: CorporateEntity[];
  tourism: TourismSummary;
  missions: CityMission[];
  causalNodes: CausalNode[];
  causalEdges: CausalEdge[];
  cityRank: string;
  cityRankProgress: number; // 0..100
  ordinanceEffects: OrdinanceEffects;
}

// --- Citybound-Inspired Microscopic Simulation & Planning Types ---

export type MicroResource =
  | 'money'
  | 'groceries'
  | 'goods'
  | 'materials'
  | 'workforce'
  | 'recreation'
  | 'health'
  | 'services';

export type ActorKind = 'Family' | 'Business' | 'Service' | 'RoadSegment';

export type ActorMessageType =
  | 'DEMAND_QUOTE'
  | 'TRADE_OFFER'
  | 'TRADE_ACCEPT'
  | 'TRIP_DEPART'
  | 'TRIP_ARRIVE'
  | 'STOCK_DELIVER'
  | 'PAY_WAGE'
  | 'RENT_DUE'
  | 'LANE_CONGEST';

export interface ActorMessage {
  id: string;
  day: number;
  hour: number;
  fromId: string;
  fromLabel: string;
  toId: string;
  toLabel: string;
  type: ActorMessageType;
  resource?: MicroResource;
  qty?: number;
  price?: number;
  summary: string;
}

export interface FamilyActor {
  id: string;
  label: string;
  homeKey: string;
  homeX: number;
  homeY: number;
  workKey: string | null;
  shopKey: string | null;
  members: number;
  wealthTier: 'Low' | 'Middle' | 'High';
  activity: 'Sleep' | 'Breakfast' | 'Commute' | 'Work' | 'Lunch' | 'Shop' | 'Leisure';
  inventory: {
    money: number;
    groceries: number;
    goods: number;
    sleep: number;      // 0..100
    health: number;     // 0..100
    recreation: number; // 0..100
  };
  satisfaction: number; // 0..100
}

export interface BusinessActor {
  id: string;
  label: string;
  kind: BuildingType;
  tileKey: string;
  x: number;
  y: number;
  staff: number;
  maxStaff: number;
  wageRate: number;
  priceMult: number;
  cash: number;
  stock: number;
  maxStock: number;
  outputResource: MicroResource;
  inputResource: MicroResource | null;
  profitMargin: number; // -1..1
  recipeId: string;
}

export interface MarketContract {
  id: string;
  resource: MicroResource;
  supplierId: string;
  supplierLabel: string;
  supplierX: number;
  supplierY: number;
  buyerId: string;
  buyerLabel: string;
  buyerX: number;
  buyerY: number;
  unitPrice: number;
  qty: number;
  routeSteps: number;
  routeTimeMin: number;
  utilityScore: number;
}

export type LaneDir = 'N' | 'E' | 'S' | 'W';
export type LaneSignalState = 'NS_GREEN' | 'EW_GREEN' | 'FREE';

export interface LaneSegment {
  id: string;
  x: number;
  y: number;
  dir: LaneDir;
  toX: number;
  toY: number;
  speedLimitKph: number;
  currentSpeedKph: number;
  idmAccel: number;        // m/s^2 from Intelligent Driver Model
  gapMeters: number;       // bumper-to-bumper spacing
  vehicleCount: number;
  congestion: number;      // 0..1
  signalState: LaneSignalState;
  isIntersection: boolean;
}

export interface PlannedTrip {
  id: string;
  kind: 'Commute' | 'Shop' | 'Freight' | 'Leisure';
  actorLabel: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  path: { x: number; y: number }[];
  travelTimeMin: number;
  avgSpeedKph: number;
  congestionLevel: number; // 0..1
}

export interface MarketClearing {
  resource: MicroResource;
  label: string;
  basePrice: number;
  clearingPrice: number;
  supply: number;
  demand: number;
  balancePct: number; // -100..+100
}

export interface BlueprintItem {
  id: string;
  x: number;
  y: number;
  buildingType: BuildingType;
  costMoney: number;
  costMaterials: Partial<MaterialsInventory>;
  createdAt: number;
  assetId?: string;
  infraTier?: TileData['infraTier'];
}

export interface BlueprintImpact {
  count: number;
  totalMoney: number;
  totalMaterials: MaterialsInventory;
  populationDelta: number;
  jobsDelta: number;
  powerDelta: number;
  waterDelta: number;
  roadConnectedCount: number;
  affordableMoney: boolean;
  affordableMaterials: boolean;
}

export interface ArchitecturalRecipe {
  id: string;
  name: string;
  styleTag: string;
  accent: string;
  summary: string;
  rules: string[];
  preferredTypes: BuildingType[];
  setbackPct: number;
  podiumStories: number;
  roofType: 'Gable' | 'Crown' | 'Terrace' | 'Sawtooth' | 'Atrium';
}

export interface CityboundReport {
  families: FamilyActor[];
  businesses: BusinessActor[];
  contracts: MarketContract[];
  markets: MarketClearing[];
  lanes: LaneSegment[];
  trips: PlannedTrip[];
  messages: ActorMessage[];
  recipeCounts: Record<string, number>;
  summary: {
    actorCount: number;
    familyCount: number;
    businessCount: number;
    laneCount: number;
    intersectionCount: number;
    activeTrips: number;
    contractCount: number;
    avgSpeedKph: number;
    avgGapMeters: number;
    avgCongestion: number;
    avgFamilySatisfaction: number;
    avgRouteMin: number;
    totalHouseholdCash: number;
  };
}

export interface SavedGrandState {
  playMode: PlayMode;
  activeScenario: ScenarioId;
  unlockedTechNodes: string[];
  signedTradePacts: string[];
  activeFestival: ActiveFestivalState | null;
  claimedMissions: string[];
  districtOrdinances: Record<string, DistrictOrdinanceId[]>;
  rentCapMultiplier: number;
  blueprints: BlueprintItem[];
}