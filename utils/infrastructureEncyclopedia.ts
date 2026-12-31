/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Complete City-Builder Infrastructure Encyclopedia Engine
 * Covers all 14 infrastructure categories, 6 universal levels (Basic -> Futuristic),
 * 19 architectural visual skins (independent of capacity), 5 visual quality/prestige tiers,
 * 80+ simulation-backed assets, live dependency diagnostics, comparison helpers,
 * and open-source modular prop style metadata (Kenney City Kit / low-poly CC0 proportions).
 */
import { BIBLE_ROADS } from './bibleRoads';
import { BuildingType, Grid, TileData } from '../types';

export type InfraCategoryId =
  | 'transport'
  | 'energy'
  | 'water'
  | 'sewage'
  | 'waste'
  | 'emergency'
  | 'healthcare'
  | 'education'
  | 'government'
  | 'industrial'
  | 'environmental'
  | 'culture'
  | 'telecom'
  | 'regional';

export type InfraTier = 1 | 2 | 3 | 4 | 5 | 6;

export type QualityTier = 'plain' | 'improved' | 'premium' | 'iconic' | 'futuristic';

export type SkinId =
  | 'traditional'
  | 'medieval'
  | 'european_classic'
  | 'colonial'
  | 'art_deco'
  | 'industrial'
  | 'brutalist'
  | 'modern'
  | 'scandinavian'
  | 'japanese'
  | 'chinese_modern'
  | 'tropical'
  | 'mediterranean'
  | 'desert'
  | 'alpine'
  | 'futuristic'
  | 'eco_futuristic'
  | 'cyberpunk'
  | 'luxury';

export type SkinSilhouette =
  | 'pitched'
  | 'turret'
  | 'cornice'
  | 'columned'
  | 'stepped'
  | 'smokestack'
  | 'monolith'
  | 'curtain'
  | 'timber'
  | 'pagoda'
  | 'sym_tower'
  | 'pergola'
  | 'terracotta'
  | 'sandstone'
  | 'chalet'
  | 'aero_dome'
  | 'green_canopy'
  | 'neon_fin'
  | 'crown_arch';

export interface ArchitecturalSkin {
  id: SkinId;
  name: string;
  era: string;
  silhouette: SkinSilhouette;
  wallColor: string;
  floorColor: string;
  accentColor: string;
  roofColor: string;
  glowColor: string;
  summary: string;
}

export interface QualityTierDef {
  id: QualityTier;
  name: string;
  badgeColor: string;
  prestigeScore: number;
  tourismBonusPct: number;
  landValueDelta: number;
  visualCostMult: number;
  description: string;
}

export interface InfraTierDef {
  tier: InfraTier;
  name: string;
  short: string;
  capacityMult: number;
  upkeepMult: number;
  reliabilityBonus: number;
  description: string;
}

export interface InfraCategoryDef {
  id: InfraCategoryId;
  name: string;
  short: string;
  color: string;
  icon: string;
  description: string;
  linkedBuildingTypes: BuildingType[];
}

export interface EncyclopediaAsset {
  roadCapacity?: number; // traffic units
  surface?: string; // road colour
  id: string;
  name: string;
  category: InfraCategoryId;
  subGroup: string;
  subSubGroup: string;
  designArchetype: string;
  tier: InfraTier;
  mappedBuildingType: BuildingType;
  cost: number;
  upkeep: number;
  constructionDays: number;
  footprint: string;
  capacity: number;
  outputLabel: string;
  inputs: string[];
  coverageRadius: number;
  reliability: number; // 0..100
  efficiency: number; // 0..100
  pollution: number; // -20..40 (negative = purifies)
  noise: number; // 0..100
  safety: number; // 0..100
  techReq: string;
  dependencies: string[];
  failureMode: string;
  publicImpact: string;
}

export interface DependencyCheck {
  label: string;
  status: 'ok' | 'warn' | 'critical';
  detail: string;
}

export interface BuildingDependencyReport {
  x: number;
  y: number;
  buildingType: BuildingType;
  tier: InfraTier;
  skin: ArchitecturalSkin;
  quality: QualityTierDef;
  operationalPct: number;
  checks: DependencyCheck[];
  bottleneckReason: string;
  failureRisk: 'Low' | 'Moderate' | 'High';
  underConstructionLook: boolean;
}

export interface CategoryHealthSummary {
  id: InfraCategoryId;
  name: string;
  color: string;
  assetCount: number;
  builtCount: number;
  avgCondition: number;
  avgOperationalPct: number;
  status: 'Strong' | 'Partial' | 'Missing' | 'Stressed';
}

export interface EncyclopediaReport {
  totalAssets: number;
  totalCategories: number;
  totalSkins: number;
  categories: CategoryHealthSummary[];
  skinUsage: Record<string, number>;
  qualityUsage: Record<QualityTier, number>;
  prestigeScore: number;
  avgOperationalPct: number;
  bottlenecks: BuildingDependencyReport[];
}

export const INFRA_CATEGORIES: InfraCategoryDef[] = [
  { id: 'transport', name: 'Transport & Transit', short: 'Transport', color: '#38bdf8', icon: 'R', description: 'Roads, boulevards, interchanges, bus/tram/metro/rail, aviation, and maritime links.', linkedBuildingTypes: [BuildingType.Road, BuildingType.BusHub] },
  { id: 'energy', name: 'Energy & Smart Grids', short: 'Energy', color: '#facc15', icon: 'E', description: 'Wind, solar, fossil, hydro, geothermal, nuclear, fusion, storage, and substations.', linkedBuildingTypes: [BuildingType.Windmill] },
  { id: 'water', name: 'Water Supply & Network', short: 'Water', color: '#22d3ee', icon: 'W', description: 'Wells, intakes, pumping stations, towers, treatment, desalination, and recycling.', linkedBuildingTypes: [BuildingType.WaterPlant] },
  { id: 'sewage', name: 'Sewage & Drainage', short: 'Sewage', color: '#2dd4bf', icon: 'S', description: 'Local/main sewers, biological treatment, industrial wastewater, and stormwater.', linkedBuildingTypes: [BuildingType.WaterPlant] },
  { id: 'waste', name: 'Waste Management', short: 'Waste', color: '#a3e635', icon: 'G', description: 'Collection, depots, recycling, composting, waste-to-energy, and hazmat plants.', linkedBuildingTypes: [BuildingType.Warehouse, BuildingType.Industrial] },
  { id: 'emergency', name: 'Emergency & Safety', short: 'Safety', color: '#f87171', icon: 'F', description: 'Fire, police, ambulance, rescue, academies, courts, and civil defence.', linkedBuildingTypes: [BuildingType.FireStation, BuildingType.PoliceStation] },
  { id: 'healthcare', name: 'Healthcare Network', short: 'Health', color: '#fb7185', icon: 'H', description: 'Clinics, general/specialist hospitals, trauma centres, blood banks, and labs.', linkedBuildingTypes: [BuildingType.Hospital] },
  { id: 'education', name: 'Education & Research', short: 'Education', color: '#818cf8', icon: 'U', description: 'Kindergartens, schools, vocational institutes, universities, and libraries.', linkedBuildingTypes: [BuildingType.School] },
  { id: 'government', name: 'Government & Civic', short: 'Civic', color: '#c084fc', icon: 'C', description: 'Village councils, city halls, planning, tax offices, courts, and permits.', linkedBuildingTypes: [BuildingType.Tower, BuildingType.Plaza] },
  { id: 'industrial', name: 'Industrial & Economic', short: 'Industry', color: '#fb923c', icon: 'I', description: 'Mines, agriculture, factories, cold storage, logistics hubs, and offices.', linkedBuildingTypes: [BuildingType.Industrial, BuildingType.Farm, BuildingType.Warehouse, BuildingType.Commercial, BuildingType.Cafe, BuildingType.Residential] },
  { id: 'environmental', name: 'Environmental & Climate', short: 'Eco', color: '#4ade80', icon: 'N', description: 'Parks, green belts, wetlands, flood barriers, rain gardens, and air monitors.', linkedBuildingTypes: [BuildingType.Park, BuildingType.Sakura] },
  { id: 'culture', name: 'Sports, Culture & Tourism', short: 'Culture', color: '#f472b6', icon: 'T', description: 'Stadiums, museums, cinemas, theme parks, marinas, lighthouses, and resorts.', linkedBuildingTypes: [BuildingType.Plaza, BuildingType.Tower, BuildingType.Sakura] },
  { id: 'telecom', name: 'Telecom & Smart-City', short: 'Telecom', color: '#60a5fa', icon: 'D', description: 'Fibre, mobile towers, data centres, smart traffic, and drone operations.', linkedBuildingTypes: [BuildingType.Tower, BuildingType.Commercial] },
  { id: 'regional', name: 'Regional & Megaprojects', short: 'Regional', color: '#e879f9', icon: 'M', description: 'Intercity highways, HSR, international airports, deep seaports, and grid ties.', linkedBuildingTypes: [BuildingType.BusHub, BuildingType.Tower, BuildingType.Warehouse] },
];

export const INFRA_TIERS: InfraTierDef[] = [
  { tier: 1, name: 'Level 1 · Basic', short: 'Basic', capacityMult: 1.0, upkeepMult: 1.0, reliabilityBonus: 0, description: 'Compact, affordable facilities for villages and starter districts.' },
  { tier: 2, name: 'Level 2 · Standard', short: 'Standard', capacityMult: 1.45, upkeepMult: 1.25, reliabilityBonus: 5, description: 'Reliable municipal assets built for growing neighbourhoods.' },
  { tier: 3, name: 'Level 3 · Advanced', short: 'Advanced', capacityMult: 2.0, upkeepMult: 1.55, reliabilityBonus: 10, description: 'High-throughput district hubs with improved automation.' },
  { tier: 4, name: 'Level 4 · Metropolitan', short: 'Metro', capacityMult: 2.8, upkeepMult: 2.0, reliabilityBonus: 15, description: 'Multi-unit complexes engineered for dense metropolitan cores.' },
  { tier: 5, name: 'Level 5 · Regional', short: 'Regional', capacityMult: 3.8, upkeepMult: 2.6, reliabilityBonus: 18, description: 'Major intercity landmarks serving wide regional corridors.' },
  { tier: 6, name: 'Level 6 · Futuristic', short: 'Future', capacityMult: 5.2, upkeepMult: 3.1, reliabilityBonus: 24, description: 'Experimental autonomous, zero-carbon megastructure engineering.' },
];

export const QUALITY_TIERS: QualityTierDef[] = [
  { id: 'plain', name: 'Plain', badgeColor: '#94a3b8', prestigeScore: 0, tourismBonusPct: 0, landValueDelta: 0, visualCostMult: 1.0, description: 'Utilitarian construction with minimal ornamentation.' },
  { id: 'improved', name: 'Improved', badgeColor: '#38bdf8', prestigeScore: 10, tourismBonusPct: 6, landValueDelta: 4, visualCostMult: 1.15, description: 'Cleaner cladding, street trees, and coordinated lighting.' },
  { id: 'premium', name: 'Premium', badgeColor: '#fbbf24', prestigeScore: 22, tourismBonusPct: 16, landValueDelta: 10, visualCostMult: 1.35, description: 'High-grade stone, landscaping, and bespoke façade lighting.' },
  { id: 'iconic', name: 'Iconic', badgeColor: '#f472b6', prestigeScore: 40, tourismBonusPct: 30, landValueDelta: 18, visualCostMult: 1.65, description: 'Signature architectural landmark elevating district identity.' },
  { id: 'futuristic', name: 'Futuristic', badgeColor: '#22d3ee', prestigeScore: 55, tourismBonusPct: 42, landValueDelta: 24, visualCostMult: 1.9, description: 'Dynamic illumination, sculptural shells, and kinetic trim.' },
];

export const ARCHITECTURAL_SKINS: ArchitecturalSkin[] = [
  { id: 'traditional', name: 'Traditional Village', era: 'Heritage', silhouette: 'pitched', wallColor: '#f3e8d2', floorColor: '#8c6239', accentColor: '#b45309', roofColor: '#7c2d12', glowColor: '#fde68a', summary: 'Warm timber framing, pitched clay roofs, and human-scale porches.' },
  { id: 'medieval', name: 'Medieval Stone', era: '12th–15th c.', silhouette: 'turret', wallColor: '#cbd5e1', floorColor: '#57534e', accentColor: '#64748b', roofColor: '#334155', glowColor: '#fdba74', summary: 'Cut stone masonry, arched bays, and corner crenelated turrets.' },
  { id: 'european_classic', name: 'European Classic', era: '18th–19th c.', silhouette: 'cornice', wallColor: '#f5e1d5', floorColor: '#7c5338', accentColor: '#9f1239', roofColor: '#475569', glowColor: '#fef08a', summary: 'Symmetrical brick-and-stone façades with ornate roof cornices.' },
  { id: 'colonial', name: 'Colonial Veranda', era: '19th c.', silhouette: 'columned', wallColor: '#fefce8', floorColor: '#92623a', accentColor: '#166534', roofColor: '#3f6212', glowColor: '#fef9c3', summary: 'Grand fluted columns, shaded wrap verandas, and louvered shutters.' },
  { id: 'art_deco', name: 'Art Deco', era: '1920s–1930s', silhouette: 'stepped', wallColor: '#e2e8f0', floorColor: '#334155', accentColor: '#f59e0b', roofColor: '#1e293b', glowColor: '#fcd34d', summary: 'Stepped geometric crowns, brass fins, and chevron lobby motifs.' },
  { id: 'industrial', name: 'Industrial Brick', era: '20th c.', silhouette: 'smokestack', wallColor: '#b45309', floorColor: '#3f3f46', accentColor: '#ea580c', roofColor: '#27272a', glowColor: '#fb923c', summary: 'Exposed steel trusses, weathered brick, ducts, and service gantries.' },
  { id: 'brutalist', name: 'Brutalist Concrete', era: '1960s–1970s', silhouette: 'monolith', wallColor: '#94a3b8', floorColor: '#475569', accentColor: '#f97316', roofColor: '#334155', glowColor: '#e2e8f0', summary: 'Monumental board-formed concrete planes and bold cantilevered fins.' },
  { id: 'modern', name: 'Modern Glass', era: 'Contemporary', silhouette: 'curtain', wallColor: '#dbeafe', floorColor: '#cbd5e1', accentColor: '#0284c7', roofColor: '#0f172a', glowColor: '#7dd3fc', summary: 'Floor-to-ceiling curtain glazing, crisp steel mullions, clean lines.' },
  { id: 'scandinavian', name: 'Scandinavian Nordic', era: 'Contemporary', silhouette: 'timber', wallColor: '#f8fafc', floorColor: '#d6bfa0', accentColor: '#0f766e', roofColor: '#475569', glowColor: '#fef3c7', summary: 'Pale birch timber, airy daylight palettes, and natural calm.' },
  { id: 'japanese', name: 'Japanese Timber', era: 'Timeless', silhouette: 'pagoda', wallColor: '#fef3c7', floorColor: '#a16207', accentColor: '#dc2626', roofColor: '#1e293b', glowColor: '#fda4af', summary: 'Tiered eaves, cedar screens, warm lanterns, and gravel courtyards.' },
  { id: 'chinese_modern', name: 'Chinese Modern', era: 'Contemporary', silhouette: 'sym_tower', wallColor: '#e2e8f0', floorColor: '#64748b', accentColor: '#e11d48', roofColor: '#1e1b4b', glowColor: '#fb7185', summary: 'Monumental civic axes, glazed ribbons, and crimson ceremonial accents.' },
  { id: 'tropical', name: 'Tropical Pavilion', era: 'Resort', silhouette: 'pergola', wallColor: '#ecfdf5', floorColor: '#78716c', accentColor: '#10b981', roofColor: '#047857', glowColor: '#6ee7b7', summary: 'Open-air shade pergolas, lush fronds, and breezy coastal timber.' },
  { id: 'mediterranean', name: 'Mediterranean', era: 'Coastal', silhouette: 'terracotta', wallColor: '#ffedd5', floorColor: '#c29b70', accentColor: '#0ea5e9', roofColor: '#c2410c', glowColor: '#fde68a', summary: 'Whitewashed stucco, cobalt shutters, and warm terracotta barrel tiles.' },
  { id: 'desert', name: 'Desert Sandstone', era: 'Arid', silhouette: 'sandstone', wallColor: '#fde68a', floorColor: '#b45309', accentColor: '#d97706', roofColor: '#92400e', glowColor: '#fef08a', summary: 'Sun-baked sandstone walls, shaded courtyards, and wind-catcher towers.' },
  { id: 'alpine', name: 'Alpine Chalet', era: 'Mountain', silhouette: 'chalet', wallColor: '#fef3c7', floorColor: '#78350f', accentColor: '#15803d', roofColor: '#451a03', glowColor: '#fed7aa', summary: 'Deep snow-shedding gables, carved timber balconies, and stone bases.' },
  { id: 'futuristic', name: 'Futuristic Aero', era: '2050+', silhouette: 'aero_dome', wallColor: '#e0f2fe', floorColor: '#1e293b', accentColor: '#06b6d4', roofColor: '#0c4a6e', glowColor: '#67e8f9', summary: 'Aerodynamic white composite shells with integrated cyan light strips.' },
  { id: 'eco_futuristic', name: 'Eco-Futuristic', era: 'Biophilic', silhouette: 'green_canopy', wallColor: '#dcfce7', floorColor: '#4d7c0f', accentColor: '#22c55e', roofColor: '#14532d', glowColor: '#86efac', summary: 'Vertical living forests, solar skin canopies, and rainwater cascades.' },
  { id: 'cyberpunk', name: 'Cyberpunk Neon', era: 'Alt-Future', silhouette: 'neon_fin', wallColor: '#1e1b4b', floorColor: '#0f172a', accentColor: '#e879f9', roofColor: '#020617', glowColor: '#22d3ee', summary: 'Dark alloy towers slashed by magenta/cyan holographic fins and signs.' },
  { id: 'luxury', name: 'Luxury Marble', era: 'Prestige', silhouette: 'crown_arch', wallColor: '#fafaf9', floorColor: '#1c1917', accentColor: '#eab308', roofColor: '#292524', glowColor: '#fef08a', summary: 'Calacatta marble cladding, gilt arches, reflection pools, and uplights.' },
];

export const OPEN_SOURCE_PROP_BLUEPRINTS = [
  { name: 'Kenney City Kit · Suburban', license: 'CC0 1.0 Public Domain', focus: '1–2 story cottage proportions, driveways, fences, shrubs, and mailboxes.' },
  { name: 'Kenney City Kit · Commercial', license: 'CC0 1.0 Public Domain', focus: 'Modular storefront bays, rooftop HVACs, awnings, skylights, and neon signs.' },
  { name: 'Kenney City Kit · Roads', license: 'CC0 1.0 Public Domain', focus: 'Uniform-grid intersections, streetlights, traffic signals, bollards, and cones.' },
  { name: 'Citybound Actor Grammar', license: 'MIT / Open Concept', focus: 'Lane-based IDM traffic, deterministic building recipes, and household budgets.' },
];

type RawAsset = [
  id: string,
  name: string,
  category: InfraCategoryId,
  subGroup: string,
  tier: InfraTier,
  mappedBuildingType: BuildingType,
  cost: number,
  upkeep: number,
  capacity: number,
  outputLabel: string,
  inputs: string[],
  coverageRadius: number,
  pollution: number,
  noise: number,
  techReq: string,
  dependencies: string[],
  failureMode: string,
  publicImpact: string
];

const RAW_ASSETS: RawAsset[] = [
  // 1. TRANSPORT (14)
  ['tr_dirt_road', 'Dirt Road', 'transport', 'Roads', 1, BuildingType.Road, 5, 1, 20, '20 veh/hr', ['Drainage'], 1, 2, 18, 'None', ['Terrain'], 'Mud & washouts in rain', 'Rural access'],
  ['tr_gravel_road', 'Gravel Road', 'transport', 'Roads', 1, BuildingType.Road, 8, 1, 35, '35 veh/hr', ['Stone'], 1, 3, 24, 'None', ['Drainage'], 'Dry-season dust & ruts', 'Farm logistics'],
  ['tr_res_street', 'Residential Street', 'transport', 'Roads', 2, BuildingType.Road, 14, 2, 60, '60 veh/hr', ['Stone', 'Lighting'], 1, 2, 22, 'None', ['Drainage'], 'Potholes & faded striping', 'Neighborhood access'],
  ['tr_collector', 'Collector Road', 'transport', 'Roads', 2, BuildingType.Road, 24, 3, 110, '110 veh/hr', ['Stone', 'Signals'], 2, 4, 36, 'Civic Roads', ['Drainage', 'Power'], 'Intersection backup', 'District connector'],
  ['tr_arterial', 'Arterial Road', 'transport', 'Roads', 3, BuildingType.Road, 42, 5, 220, '220 veh/hr', ['Steel', 'Signals'], 3, 8, 52, 'Urban Transit', ['Power', 'Drainage'], 'Signal controller fault', 'High-volume corridor'],
  ['tr_boulevard', 'Grand Boulevard', 'transport', 'Roads', 3, BuildingType.Road, 65, 7, 190, '190 veh/hr + LV', ['Trees', 'Lighting'], 3, -2, 28, 'Urban Design', ['Water', 'Power'], 'Median tree blight', '+Land value & beauty'],
  ['tr_expressway', 'Expressway / Highway', 'transport', 'Roads', 4, BuildingType.Road, 110, 12, 480, '480 veh/hr', ['Steel', 'Tolls'], 4, 14, 72, 'Highway Eng.', ['Interchanges', 'Maintenance'], 'Ramp bottleneck', 'Fast district travel'],
  ['tr_elevated', 'Elevated Viaduct', 'transport', 'Bridges', 4, BuildingType.Road, 160, 16, 360, '360 veh/hr', ['Steel', 'Concrete'], 4, 10, 66, 'Structural Eng.', ['Inspection'], 'Deck joint fatigue', 'Bypasses gridlock'],
  ['tr_tunnel', 'Underground Tunnel', 'transport', 'Tunnels', 4, BuildingType.Road, 220, 22, 340, '340 veh/hr', ['Power', 'Ventilation'], 4, 4, 18, 'Excavation', ['Power', 'Drainage', 'Fire'], 'Vent fan / pump failure', 'Frees surface space'],
  ['tr_bus_stop', 'Smart Bus Stop', 'transport', 'Public Transit', 1, BuildingType.BusHub, 45, 4, 60, '60 pax/hr', ['Power'], 2, -1, 16, 'None', ['Road'], 'Digital display outage', 'Boosts transit ridership'],
  ['tr_bus_terminal', 'Central Bus Terminal', 'transport', 'Public Transit', 3, BuildingType.BusHub, 220, 18, 420, '420 pax/hr', ['Power', 'Staff'], 4, 2, 38, 'Transit Hub', ['Road', 'Power'], 'Bay congestion', 'Multi-route transfers'],
  ['tr_tram_metro', 'Metro & Tram Interchange', 'transport', 'Public Transit', 4, BuildingType.BusHub, 480, 38, 1200, '1200 pax/hr', ['Power', 'Signals'], 6, -4, 32, 'Mass Transit', ['Power', 'Ventilation'], 'Signal / traction trip', 'Spurs high density'],
  ['tr_heliport', 'Urban Heliport', 'transport', 'Aviation', 3, BuildingType.Tower, 340, 28, 80, '80 flt/day', ['Fuel', 'Power'], 5, 8, 76, 'Aviation I', ['Power', 'Fire', 'Road'], 'Weather grounding', 'Rapid exec/med evac'],
  ['tr_seaport', 'Container Seaport', 'transport', 'Maritime', 5, BuildingType.Warehouse, 680, 52, 950, '950 TEU/day', ['Power', 'Steel', 'Cranes'], 7, 16, 68, 'Maritime Trade', ['Road', 'Power', 'Customs'], 'Crane / berth backlog', 'Global trade boost'],

  // 2. ENERGY (9)
  ['en_wind_turbine', 'Wind Turbine', 'energy', 'Renewables', 1, BuildingType.Windmill, 140, 8, 16, '16 MW clean', ['Wind'], 4, -4, 24, 'None', ['Grid Tie'], 'Blade icing in snow', 'Zero-carbon power'],
  ['en_wind_farm', 'Offshore Wind Array', 'energy', 'Renewables', 4, BuildingType.Windmill, 420, 22, 65, '65 MW clean', ['Wind', 'Cables'], 6, -6, 18, 'Clean Grid II', ['Substation'], 'Subsea cable fault', 'High coastal yield'],
  ['en_solar_farm', 'Solar Canopy Farm', 'energy', 'Renewables', 2, BuildingType.Windmill, 180, 9, 24, '24 MW day', ['Sunlight'], 4, -3, 6, 'Solar Optics', ['Battery'], 'Cloud/rain output dip', 'Clean daytime power'],
  ['en_coal_plant', 'Coal Power Station', 'energy', 'Thermal', 2, BuildingType.Industrial, 260, 24, 55, '55 MW base', ['Coal', 'Water'], 5, 34, 62, 'None', ['Water', 'Road'], 'Boiler ash fouling', 'Cheap high output'],
  ['en_gas_peaker', 'Gas Peaker Plant', 'energy', 'Thermal', 3, BuildingType.Industrial, 320, 28, 60, '60 MW flex', ['Gas', 'Water'], 5, 16, 48, 'Gas Turbines', ['Water', 'Pipe'], 'Fuel price spike', 'Balances demand surges'],
  ['en_hydro_dam', 'Hydroelectric Dam', 'energy', 'Renewables', 4, BuildingType.WaterPlant, 520, 24, 90, '90 MW steady', ['Flowing Water'], 7, -2, 30, 'Hydrology', ['Reservoir'], 'Drought reservoir drop', 'Flood buffer + power'],
  ['en_nuclear', 'Nuclear Reactor', 'energy', 'High-Density', 5, BuildingType.Industrial, 980, 72, 240, '240 MW base', ['Water', 'Trained Staff'], 8, 2, 42, 'Atomic Safety', ['Water', 'Fire', 'Staff'], 'Cooling pump trip', 'Massive clean baseload'],
  ['en_fusion', 'Tokamak Fusion Plant', 'energy', 'Experimental', 6, BuildingType.Tower, 1800, 110, 600, '600 MW pure', ['Tritium', 'Smart Grid'], 10, -8, 28, 'Fusion Core', ['Grid', 'Data Ctr'], 'Plasma containment reset', 'Endgame unlimited power'],
  ['en_battery_grid', 'Grid Battery & Smart Hub', 'energy', 'Storage', 3, BuildingType.Warehouse, 240, 14, 48, '48 MWh reserve', ['Smart Grid'], 5, -1, 16, 'Smart Grid', ['Substation'], 'Thermal derating', 'Stops blackout cascades'],

  // 3. WATER (7)
  ['wa_well', 'Groundwater Well', 'water', 'Source', 1, BuildingType.WaterPlant, 90, 5, 14, '14 kL/day', ['Power'], 2, 0, 14, 'None', ['Power'], 'Aquifer drawdown', 'Starter clean water'],
  ['wa_intake', 'River Intake Station', 'water', 'Source', 2, BuildingType.WaterPlant, 150, 9, 32, '32 kL/day', ['Power', 'River'], 4, 0, 24, 'None', ['Power', 'Quality'], 'River pollution spike', 'Scalable raw supply'],
  ['wa_pump', 'Pressure Pumping Station', 'water', 'Network', 2, BuildingType.WaterPlant, 130, 11, 45, '45 kL pressure', ['Power'], 4, 0, 32, 'Hydraulics', ['Power', 'Pipe'], 'Low-pressure outage', 'Prevents dry uphill zones'],
  ['wa_tower', 'Municipal Water Tower', 'water', 'Storage', 2, BuildingType.WaterPlant, 175, 8, 38, '38 kL reserve', ['Pumps'], 4, 0, 8, 'None', ['Intake'], 'Valve leak / freeze', 'Peak-hour stability'],
  ['wa_treatment', 'Advanced Treatment Plant', 'water', 'Treatment', 3, BuildingType.WaterPlant, 290, 20, 75, '75 kL potable', ['Power', 'Filters'], 6, -2, 26, 'Hydro Purity', ['Power', 'Staff'], 'Filter clog contamination', 'High public health'],
  ['wa_desal', 'Coastal Desalination Plant', 'water', 'Treatment', 4, BuildingType.WaterPlant, 490, 42, 110, '110 kL fresh', ['Power', 'Seawater'], 7, 6, 44, 'Membranes', ['Power', 'Brine Out'], 'Membrane fouling', 'Drought-proof water'],
  ['wa_recycle', 'Closed-Loop Water Recycler', 'water', 'Recycling', 6, BuildingType.WaterPlant, 620, 32, 130, '130 kL reused', ['Power', 'Bio-Filters'], 8, -6, 18, 'Eco-Loops', ['Sewer', 'Power'], 'Bio-reactor imbalance', 'Cuts freshwater demand 55%'],

  // 4. SEWAGE & DRAINAGE (6)
  ['sw_local_pipe', 'Local Sewer Line', 'sewage', 'Collection', 1, BuildingType.Road, 12, 1, 25, '25 kL waste', ['Gravity'], 1, 0, 4, 'None', ['Road'], 'Root blockage', 'Prevents street runoff'],
  ['sw_main_trunk', 'Main Interceptor Sewer', 'sewage', 'Collection', 3, BuildingType.Road, 36, 3, 120, '120 kL trunk', ['Pumps'], 3, 0, 8, 'Sanitation', ['Pump'], 'Overflow in heavy rain', 'Core district drainage'],
  ['sw_primary', 'Primary Settling Plant', 'sewage', 'Treatment', 2, BuildingType.WaterPlant, 190, 14, 48, '48 kL settled', ['Power'], 4, 6, 32, 'None', ['Sewer'], 'Odour plume downwind', 'Removes coarse solids'],
  ['sw_secondary', 'Bio-Treatment Facility', 'sewage', 'Treatment', 3, BuildingType.WaterPlant, 310, 22, 85, '85 kL treated', ['Power', 'Bacteria'], 5, 1, 26, 'Bio-Sanitation', ['Power', 'Staff'], 'Aeration blower fault', 'Cuts river pollution 75%'],
  ['sw_ind_ww', 'Industrial Wastewater Plant', 'sewage', 'Specialized', 4, BuildingType.WaterPlant, 430, 34, 95, '95 kL detox', ['Power', 'Reagents'], 6, -3, 34, 'Chem Safety', ['Power', 'Hazmat'], 'Sludge tank breach', 'Contains factory toxins'],
  ['sw_stormwater', 'Stormwater Retention Vault', 'sewage', 'Drainage', 3, BuildingType.Plaza, 210, 10, 150, '150 kL buffer', ['Culverts'], 5, -2, 6, 'Flood Shield', ['Drainage'], 'Gate jam in monsoon', 'Prevents flash flooding'],

  // 5. WASTE MANAGEMENT (6)
  ['wm_collect', 'Neighborhood Bin Point', 'waste', 'Collection', 1, BuildingType.Road, 25, 2, 18, '18 t/wk', ['Trucks'], 2, 2, 14, 'None', ['Road'], 'Overflow pest alert', 'Clean residential curbs'],
  ['wm_depot', 'Sanitation Fleet Depot', 'waste', 'Logistics', 2, BuildingType.Warehouse, 180, 16, 80, '80 t/wk haul', ['Road', 'Fuel'], 5, 4, 42, 'None', ['Road', 'Staff'], 'Truck breakdown delay', 'Citywide trash pickup'],
  ['wm_landfill', 'Controlled Landfill', 'waste', 'Disposal', 2, BuildingType.Industrial, 160, 12, 140, '140 t/wk cap', ['Liners'], 5, 24, 34, 'None', ['Road'], 'Methane seep / full cap', 'Low-cost residual sink'],
  ['wm_recycle', 'Materials Recycling Centre', 'waste', 'Recovery', 3, BuildingType.Warehouse, 280, 18, 95, '95 t -> Materials', ['Power', 'Staff'], 5, -3, 32, 'Recycling', ['Road', 'Power'], 'Sorting jam', 'Feeds Stone/Steel/Glass'],
  ['wm_compost', 'Organic Composting Plant', 'waste', 'Recovery', 2, BuildingType.Farm, 140, 9, 55, '55 t -> Fertilizer', ['Organics'], 4, -2, 20, 'Eco Farming', ['Road'], 'Odour inversion', 'Boosts Farm output +20%'],
  ['wm_wte', 'Waste-to-Energy Complex', 'waste', 'Energy', 4, BuildingType.Industrial, 520, 38, 180, '180 t -> 36 MW', ['Power', 'Scrubbers'], 7, 6, 46, 'Clean Thermal', ['Road', 'Water', 'Staff'], 'Scrubber filter wear', 'Turns trash into grid power'],

  // 6. EMERGENCY & SAFETY (7)
  ['em_fire_small', 'Volunteer Fire Station', 'emergency', 'Fire', 1, BuildingType.FireStation, 160, 12, 2, '2 engines', ['Road', 'Water'], 4, 0, 26, 'None', ['Road', 'Water'], 'Slow multi-fire response', 'Basic fire suppression'],
  ['em_fire_hq', 'Metropolitan Fire HQ', 'emergency', 'Fire', 4, BuildingType.FireStation, 460, 34, 8, '8 units + drones', ['Road', 'Water', 'Power'], 8, 0, 38, 'Rescue Command', ['Road', 'Power', 'Comms'], 'Dispatch queue overload', 'Handles major disasters'],
  ['em_fire_ind', 'Hazmat & Industrial Fire Base', 'emergency', 'Fire', 3, BuildingType.FireStation, 310, 24, 4, '4 foam trucks', ['Road', 'Foam'], 6, 0, 34, 'Chem Safety', ['Road', 'Water'], 'Foam stock depletion', 'Protects factories/ports'],
  ['em_police_post', 'Neighborhood Police Post', 'emergency', 'Police', 1, BuildingType.PoliceStation, 150, 12, 4, '4 officers', ['Road'], 4, 0, 14, 'None', ['Road'], 'Understaffed patrol gaps', 'Lowers petty crime'],
  ['em_police_hq', 'Metro Police Headquarters', 'emergency', 'Police', 4, BuildingType.PoliceStation, 480, 36, 24, '24 units + cyber', ['Power', 'Comms'], 8, 0, 26, 'Civic Security', ['Road', 'Power', 'Courts'], 'Radio blackout', 'Strong citywide safety'],
  ['em_forensics', 'Forensic & Cyber Lab', 'emergency', 'Investigation', 4, BuildingType.PoliceStation, 360, 26, 60, '60 cases/wk', ['Power', 'Fibre'], 7, 0, 10, 'Digital Grid', ['Power', 'Data Ctr'], 'Server outage', 'Reduces crime rate 30%'],
  ['em_civil_def', 'Civil Defence Bunker', 'emergency', 'Disaster', 5, BuildingType.Tower, 540, 28, 600, '600 shelter cap', ['Power', 'Water'], 9, 0, 12, 'Resilience', ['Power', 'Water', 'Comms'], 'Generator depletion', 'Protects citizens in storms'],

  // 7. HEALTHCARE (6)
  ['hc_first_aid', 'First-Aid Post', 'healthcare', 'Primary', 1, BuildingType.Hospital, 120, 9, 25, '25 visits/day', ['Staff'], 3, 0, 8, 'None', ['Road'], 'Supply shortage', 'Immediate triage care'],
  ['hc_clinic', 'Community Health Clinic', 'healthcare', 'Primary', 2, BuildingType.Hospital, 210, 16, 80, '80 patients/day', ['Power', 'Water'], 4, 0, 14, 'None', ['Road', 'Water', 'Power'], 'Doctor fatigue', 'Boosts wellness & morale'],
  ['hc_general', 'General Hospital', 'healthcare', 'Acute', 3, BuildingType.Hospital, 390, 32, 240, '240 beds', ['Power', 'Water', 'Staff'], 6, 1, 26, 'Med Systems', ['Road', 'Power', 'Water', 'Waste'], 'Outage / bed crunch', 'Strong survival & health'],
  ['hc_trauma', 'Regional Trauma Centre', 'healthcare', 'Specialist', 4, BuildingType.Hospital, 590, 48, 400, '400 beds + pad', ['Power', 'Helipad'], 8, 1, 36, 'Bio-Medicine', ['Road', 'Power', 'Water', 'Ambulance'], 'Helipad closure', 'Peak emergency survival'],
  ['hc_research', 'Medical Research Institute', 'healthcare', 'R&D', 5, BuildingType.Hospital, 720, 56, 180, '180 labs', ['Power', 'Fibre', 'Staff'], 8, 0, 12, 'Genomics', ['Power', 'Data Ctr', 'Water'], 'Containment alert', 'Unlocks health tech'],
  ['hc_blood_bank', 'Blood Bank & Lab Hub', 'healthcare', 'Support', 2, BuildingType.Hospital, 180, 13, 100, '100 units/day', ['Cold Power'], 5, 0, 8, 'Med Systems', ['Power', 'Road'], 'Refrigeration fault', 'Amplifies hospital output'],

  // 8. EDUCATION & RESEARCH (6)
  ['ed_kinder', 'Kindergarten & Nursery', 'education', 'Early', 1, BuildingType.School, 110, 8, 60, '60 pupils', ['Water', 'Staff'], 3, 0, 22, 'None', ['Road', 'Water'], 'Staff shortfall', 'Supports working parents'],
  ['ed_primary', 'Primary School', 'education', 'Core', 2, BuildingType.School, 190, 14, 180, '180 pupils', ['Power', 'Water'], 4, 0, 28, 'None', ['Road', 'Power', 'Water'], 'Overcrowded rooms', 'Raises literacy rate'],
  ['ed_high', 'High School & Tech Wing', 'education', 'Secondary', 3, BuildingType.School, 290, 22, 320, '320 students', ['Power', 'Labs'], 5, 0, 30, 'Civic Edu.', ['Road', 'Power', 'Water'], 'Lab equipment age', 'Boosts skilled workforce'],
  ['ed_vocational', 'Vocational Trade Institute', 'education', 'Technical', 3, BuildingType.School, 260, 18, 220, '220 trainees', ['Power', 'Steel'], 5, 1, 26, 'Apprentices', ['Road', 'Power'], 'Workshop wear', 'Factory efficiency +18%'],
  ['ed_university', 'Skyline University Campus', 'education', 'Higher', 4, BuildingType.School, 580, 44, 800, '800 scholars', ['Power', 'Fibre', 'Housing'], 8, -2, 24, 'Higher Ed.', ['Road', 'Power', 'Water', 'Transit'], 'Tuition/budget deficit', 'Drives offices & innovation'],
  ['ed_library', 'Grand Civic Library', 'education', 'Public', 2, BuildingType.Plaza, 170, 9, 140, '140 readers', ['Power'], 4, 0, 4, 'None', ['Road', 'Power'], 'Roof damp', '+Happiness & literacy'],

  // 9. GOVERNMENT & CIVIC (5)
  ['gv_council', 'Village Council Hall', 'government', 'Local', 1, BuildingType.Plaza, 140, 8, 50, 'Permit desk', ['Staff'], 4, 0, 8, 'None', ['Road'], 'Backlog delays', 'Basic town governance'],
  ['gv_city_hall', 'Grand City Hall', 'government', 'Municipal', 3, BuildingType.Tower, 420, 28, 300, 'Budget & Zoning', ['Power', 'Staff'], 8, 0, 16, 'Civic Charter', ['Road', 'Power', 'Water'], 'Admin slowdown', '+Tax efficiency & morale'],
  ['gv_planning', 'Urban Planning Bureau', 'government', 'Planning', 3, BuildingType.Commercial, 260, 18, 120, 'Master plans', ['Fibre', 'Staff'], 6, 0, 10, 'Urban Design', ['Power', 'Data Ctr'], 'GIS outage', 'Cuts build cost 10%'],
  ['gv_court', 'Municipal Courthouse', 'government', 'Justice', 3, BuildingType.Tower, 340, 22, 160, 'Legal rulings', ['Power', 'Staff'], 7, 0, 14, 'Civic Charter', ['Road', 'Police'], 'Case backlog', 'Lowers corruption & crime'],
  ['gv_command', 'Smart-City Command Centre', 'government', 'Executive', 6, BuildingType.Tower, 860, 58, 999, 'AI Telemetry', ['Power', 'Fibre'], 10, -2, 12, 'Smart Grid', ['Power', 'Data Ctr', 'Comms'], 'Network breach risk', 'Optimizes all city grids'],

  // 10. INDUSTRIAL & ECONOMIC (7)
  ['in_farm', 'Crop & Vegetable Farm', 'industrial', 'Agriculture', 1, BuildingType.Farm, 95, 5, 45, '+Food & Wood', ['Water', 'Soil'], 3, -1, 14, 'None', ['Water', 'Road'], 'Drought / pest blight', 'Feeds households'],
  ['in_hydroponic', 'Vertical Hydroponic Farm', 'industrial', 'Agriculture', 6, BuildingType.Farm, 440, 24, 180, '+4× Food clean', ['Power', 'Water'], 4, -4, 12, 'Eco-Loops', ['Power', 'Water'], 'LED driver fault', 'Zero-soil dense food'],
  ['in_workshop', 'Artisan Workshop', 'industrial', 'Craft', 1, BuildingType.Cafe, 130, 8, 30, '+Goods & Coffee', ['Power', 'Input'], 3, 2, 20, 'None', ['Road', 'Power'], 'Supply shortage', 'Neighborhood charm + jobs'],
  ['in_factory', 'Manufacturing Factory', 'industrial', 'Industry', 3, BuildingType.Industrial, 310, 22, 120, '+Steel & Goods', ['Power', 'Water', 'Raw'], 5, 22, 58, 'Industry I', ['Road', 'Power', 'Water', 'Waste'], 'Machine breakdown', 'High GDP & exports'],
  ['in_adv_mfg', 'Precision Tech Fab', 'industrial', 'Advanced', 5, BuildingType.Industrial, 680, 48, 220, '+Tech Goods', ['Power', 'Water', 'Fibre'], 7, 8, 36, 'Automation', ['Power', 'Water', 'Edu', 'Data Ctr'], 'Cleanroom particle fault', 'Top corporate revenue'],
  ['in_warehouse', 'Cold-Storage Logistics Hub', 'industrial', 'Logistics', 3, BuildingType.Warehouse, 260, 16, 400, '400t storage', ['Power', 'Road'], 6, 4, 34, 'Logistics', ['Road', 'Power'], 'Chiller failure spoilage', 'Stabilizes food prices'],
  ['in_office', 'Commercial Financial Tower', 'industrial', 'Commercial', 4, BuildingType.Commercial, 490, 30, 360, 'High tax yield', ['Power', 'Fibre'], 6, 2, 28, 'Commerce II', ['Road', 'Power', 'Transit'], 'Vacancy in recession', 'Major treasury engine'],

  // 11. ENVIRONMENTAL & CLIMATE (5)
  ['ev_pocket_park', 'Pocket Park & Playground', 'environmental', 'Parks', 1, BuildingType.Park, 60, 3, 40, '+Eco & Joy', ['Water'], 2, -6, 6, 'None', ['Water'], 'Dry turf / litter', '+Land value nearby'],
  ['ev_sakura', 'Sakura Botanical Garden', 'environmental', 'Botanical', 3, BuildingType.Sakura, 190, 9, 140, '+Tourism & Eco', ['Water', 'Care'], 4, -12, 4, 'Urban Design', ['Water', 'Road'], 'Seasonal bloom drop', 'Iconic spring landmark'],
  ['ev_wetland', 'Constructed Wetland', 'environmental', 'Climate', 3, BuildingType.Park, 175, 6, 180, 'Water & Flood', ['Rainfall'], 5, -14, 2, 'Flood Shield', ['Drainage'], 'Algal bloom', 'Buffers storm surges'],
  ['ev_flood_wall', 'Flood Barrier & Rain Garden', 'environmental', 'Climate', 4, BuildingType.Plaza, 320, 14, 260, 'Surge defense', ['Concrete'], 6, -4, 8, 'Flood Shield', ['Maintenance'], 'Gate seal wear', 'Cuts flood risk 65%'],
  ['ev_air_monitor', 'Air & Soil Monitor Array', 'environmental', 'Sensors', 2, BuildingType.Windmill, 95, 5, 100, 'Live AQI data', ['Power'], 5, -2, 2, 'Smart Grid', ['Power'], 'Sensor drift', 'Improves eco policy yield'],

  // 12. CULTURE, SPORTS & TOURISM (5)
  ['cu_stadium', 'Metropolitan Stadium', 'culture', 'Sports', 4, BuildingType.Plaza, 620, 42, 4000, '4000 fans', ['Power', 'Transit'], 8, 4, 74, 'Entertainment', ['Road', 'Transit', 'Safety'], 'Event gridlock', 'Huge tourism & pride'],
  ['cu_museum', 'National Museum & Gallery', 'culture', 'Culture', 3, BuildingType.Tower, 390, 22, 600, '+Culture & Tour', ['Power', 'Staff'], 7, 0, 10, 'Civic Charter', ['Road', 'Power'], 'HVAC humidity fault', 'Educates & attracts VIPs'],
  ['cu_theme_park', 'Sky-Island Theme Park', 'culture', 'Tourism', 5, BuildingType.Sakura, 780, 56, 2500, 'Major attraction', ['Power', 'Water'], 9, 4, 68, 'Entertainment', ['Transit', 'Power', 'Safety'], 'Ride inspection halt', 'Massive visitor spend'],
  ['cu_lighthouse', 'Harbor Beacon Lighthouse', 'culture', 'Tourism', 2, BuildingType.Tower, 220, 8, 120, 'Navigation + View', ['Power'], 6, 0, 4, 'None', ['Power'], 'Beacon lamp outage', 'Historic coastal icon'],
  ['cu_cafe_plaza', 'Artisan Café & Market Square', 'culture', 'Civic Life', 2, BuildingType.Cafe, 165, 9, 110, '+Coffee & Joy', ['Coffee', 'Food'], 3, -1, 18, 'None', ['Road', 'Water'], 'Bean supply dip', 'Vibrant street life'],

  // 13. TELECOM & SMART-CITY (4)
  ['tc_mobile', '5G / Wireless Relay Tower', 'telecom', 'Wireless', 2, BuildingType.Tower, 140, 8, 300, 'City signal', ['Power'], 6, 0, 4, 'Digital Grid', ['Power'], 'Storm wind sway', '+Commercial speed +12%'],
  ['tc_datacenter', 'Hyperscale Data Centre', 'telecom', 'Compute', 4, BuildingType.Commercial, 540, 44, 500, 'Cloud backbone', ['Power', 'Cooling'], 8, 6, 40, 'Digital Grid', ['Power', 'Water', 'Fibre'], 'Cooling failure throttle', 'Enables smart systems'],
  ['tc_smart_traffic', 'AI Traffic Signal Grid', 'telecom', 'Mobility', 4, BuildingType.Road, 180, 12, 400, 'Adaptive greens', ['Power', 'Fibre'], 6, -4, 4, 'Smart Grid', ['Power', 'Data Ctr'], 'Desync fallback mode', 'Cuts congestion 28%'],
  ['tc_drone_hub', 'Civic Drone Ops Hub', 'telecom', 'Autonomous', 6, BuildingType.BusHub, 620, 42, 200, 'Aerial delivery', ['Power', 'Fibre'], 9, -2, 34, 'Automation', ['Power', 'Data Ctr', 'Aviation'], 'High-wind grounding', 'Rapid parcel & med ops'],

  // 14. REGIONAL & MEGAPROJECTS (4)
  ['rg_hsr', 'High-Speed Rail Terminal', 'regional', 'Rail', 5, BuildingType.BusHub, 880, 62, 2200, '320 km/h links', ['Power', 'Tracks'], 10, -6, 44, 'Mass Transit', ['Power', 'Transit', 'Road'], 'Overhead wire fault', 'Regional population boom'],
  ['rg_intl_airport', 'International Sky Airport', 'regional', 'Aviation', 5, BuildingType.Tower, 1250, 96, 5000, 'Global flights', ['Power', 'Fuel', 'Runway'], 12, 22, 86, 'Aviation II', ['Road', 'Rail', 'Fire', 'Power'], 'Runway fog closure', 'Peak trade & tourism'],
  ['rg_power_tie', 'Regional HV Grid Intertie', 'regional', 'Energy', 5, BuildingType.Windmill, 560, 28, 300, '300 MW export', ['Substations'], 10, 0, 18, 'Clean Grid II', ['Power', 'Towers'], 'Frequency cascade', 'Buys/sells surplus power'],
  ['rg_waste_hub', 'Regional Circular Waste Hub', 'regional', 'Waste', 5, BuildingType.Warehouse, 640, 38, 600, 'Zero-landfill', ['Power', 'Rail'], 10, -8, 32, 'Eco-Loops', ['Road', 'Power', 'Water'], 'Processing surge', 'Serves entire region'],

  // 15. MASTER CATALOGUE EXPANSION (Heritage, Coastal, Space, Extraction, Furniture, Maintenance)
  ['tr_pedestrian', 'Pedestrian-Only Promenade', 'transport', 'Roads', 2, BuildingType.Plaza, 55, 3, 5000, '5000 pax/hr', ['Lighting'], 2, -4, 10, 'None', ['Lighting'], 'Paving wear', '+Retail & land value'],
  ['tr_roundabout', 'Landscaped Roundabout', 'transport', 'Intersections', 2, BuildingType.Road, 90, 4, 2400, 'Smooth flow', ['Landscaping'], 2, -2, 22, 'None', ['Road'], 'Peak weaving queue', 'Cuts signal delays'],
  ['tr_bus_only', 'BRT Bus-Only Corridor', 'transport', 'Public Transit', 3, BuildingType.Road, 110, 6, 120, '120 bus/hr', ['Signals'], 3, -3, 30, 'Transit Hub', ['Road'], 'Gate sensor fault', 'Fast rapid transit'],
  ['tr_ferry', 'Passenger Ferry Terminal', 'transport', 'Maritime', 3, BuildingType.BusHub, 280, 18, 900, '900 pax/hr', ['Waterfront'], 5, 2, 28, 'Maritime Trade', ['Road', 'Power'], 'Tide berth pause', 'Waterfront links'],
  ['tr_cable_car', 'Scenic Cable Car Station', 'transport', 'Special Transit', 3, BuildingType.Tower, 260, 16, 650, '650 pax/hr', ['Power'], 5, -2, 18, 'Tourism', ['Power'], 'High-wind hold', '+Hill & tourism access'],
  ['tr_monorail', 'Elevated Monorail Station', 'transport', 'Special Transit', 4, BuildingType.BusHub, 410, 28, 3200, '3200 pax/hr', ['Power'], 6, -4, 26, 'Mass Transit', ['Power'], 'Switch beam fault', 'Sleek urban transit'],
  ['tr_maglev', 'Maglev Terminal', 'transport', 'Special Transit', 6, BuildingType.BusHub, 920, 68, 8000, '8000 pax/hr', ['Power', 'Superconduct'], 9, -8, 20, 'Fusion Core', ['Power', 'Data Ctr'], 'Magnet quench check', 'Ultrafast corridor'],
  ['en_geothermal', 'Geothermal Steam Plant', 'energy', 'Renewables', 3, BuildingType.Industrial, 360, 18, 85, '85 MW steady', ['Drilling'], 6, -2, 28, 'Hydrology', ['Grid Tie'], 'Well pressure drop', '24/7 clean baseload'],
  ['en_tidal', 'Tidal Current Array', 'energy', 'Renewables', 4, BuildingType.WaterPlant, 440, 22, 95, '95 MW tidal', ['Coast'], 6, -4, 14, 'Clean Grid II', ['Coast'], 'Turbine silt wear', 'Predictable marine power'],
  ['en_biomass', 'Biomass Power Station', 'energy', 'Renewables', 3, BuildingType.Industrial, 280, 20, 50, '50 MW bio', ['Organics'], 5, 6, 36, 'Eco Farming', ['Road', 'Farm'], 'Feedstock dip', 'Recycles farm waste'],
  ['en_substation', 'Major HV Substation', 'energy', 'Distribution', 3, BuildingType.Warehouse, 210, 12, 300, '300 MW relay', ['HV Lines'], 6, 0, 26, 'Smart Grid', ['Power'], 'Transformer trip', 'Stops local brownouts'],
  ['in_quarry', 'Stone & Gravel Quarry', 'industrial', 'Extraction', 1, BuildingType.Industrial, 110, 8, 90, '+Stone & Gravel', ['Road'], 3, 18, 62, 'None', ['Road'], 'Pit slope slide', 'Feeds construction'],
  ['in_iron_mine', 'Iron Ore Mine', 'industrial', 'Extraction', 2, BuildingType.Industrial, 220, 16, 110, '+Steel Ore', ['Power', 'Road'], 4, 24, 68, 'Industry I', ['Power', 'Road'], 'Conveyor jam', 'Feeds steel mills'],
  ['in_oil_field', 'Oil Field Extraction Rig', 'industrial', 'Extraction', 3, BuildingType.Industrial, 340, 26, 140, '+Fuel & Cash', ['Road'], 5, 32, 64, 'Industry I', ['Road', 'Safety'], 'Pump leak hazard', 'High export income'],
  ['in_steel_mill', 'Integrated Steel Mill', 'industrial', 'Manufacturing', 3, BuildingType.Industrial, 380, 28, 160, '+Steel Bulk', ['Ore', 'Power'], 5, 30, 72, 'Industry I', ['Power', 'Water', 'Road'], 'Furnace lining wear', 'Core build material'],
  ['in_semicon', 'Semiconductor Fab Plant', 'industrial', 'Manufacturing', 5, BuildingType.Industrial, 780, 56, 280, '+Tech Chips', ['Power', 'Water', 'Edu'], 7, 6, 28, 'Automation', ['Power', 'Water', 'Data Ctr'], 'Yield dip alert', 'Top export profits'],
  ['in_dairy', 'Dairy & Cold Farm', 'industrial', 'Agriculture', 2, BuildingType.Farm, 145, 9, 80, '+Food & Dairy', ['Water'], 3, 1, 20, 'None', ['Water', 'Road'], 'Cooler fault', 'Steady food supply'],
  ['in_aquaculture', 'Coastal Fish Farm', 'industrial', 'Agriculture', 2, BuildingType.Farm, 160, 10, 95, '+Seafood', ['Water'], 4, 0, 12, 'None', ['Water'], 'Algae bloom', 'Sustainable protein'],
  ['ev_carbon_cap', 'Carbon Capture Plant', 'environmental', 'Climate', 5, BuildingType.Industrial, 620, 38, 300, '-28 Pollution', ['Power'], 8, -28, 34, 'Eco-Loops', ['Power', 'Road'], 'Sorbent saturation', 'Scrubs heavy industry'],
  ['ev_seawall', 'Storm Surge Sea Wall', 'environmental', 'Coastal', 4, BuildingType.Plaza, 390, 18, 400, 'Coast defense', ['Stone', 'Steel'], 7, 0, 10, 'Flood Shield', ['Coast'], 'Wave undercut', 'Blocks storm surges'],
  ['ev_mangrove', 'Mangrove Restoration Zone', 'environmental', 'Coastal', 2, BuildingType.Sakura, 125, 4, 150, 'Bio-buffer', ['Coast'], 5, -16, 2, 'None', ['Coast'], 'Tide salinity shift', 'Natural flood wall'],
  ['cu_cathedral', 'Historic Stone Cathedral', 'culture', 'Heritage', 4, BuildingType.Tower, 540, 26, 1200, '+Culture & Prestige', ['Stone', 'Care'], 8, 0, 12, 'Civic Charter', ['Road'], 'Spire masonry wear', 'Iconic skyline anchor'],
  ['cu_mosque', 'Grand Courtyard Mosque', 'culture', 'Heritage', 4, BuildingType.Tower, 510, 24, 1400, '+Community & Joy', ['Care'], 8, 0, 12, 'Civic Charter', ['Road'], 'Tile mosaic wear', 'Cultural identity icon'],
  ['cu_ferris', 'Skyline Ferris Wheel', 'culture', 'Tourism', 3, BuildingType.Sakura, 340, 18, 950, '+Tourism Joy', ['Power'], 6, 0, 28, 'Entertainment', ['Power', 'Road'], 'Drive gear check', 'Illuminated night icon'],
  ['cu_aquarium', 'Grand Glass Aquarium', 'culture', 'Tourism', 4, BuildingType.Plaza, 480, 30, 1600, '+Edu & Tour', ['Power', 'Water'], 7, -1, 18, 'Entertainment', ['Power', 'Water'], 'Chiller balance', 'Family magnet'],
  ['cu_observatory', 'Hilltop Observatory Dome', 'education', 'Research', 4, BuildingType.Tower, 430, 24, 300, '+Science & Tour', ['Power'], 7, 0, 6, 'Higher Ed.', ['Power'], 'Lens calibration', 'Boosts tech speed'],
  ['gv_maint_yard', 'Municipal Maintenance Yard', 'government', 'Maintenance', 2, BuildingType.Warehouse, 190, 14, 180, 'Auto-repairs', ['Road', 'Steel'], 6, 3, 36, 'None', ['Road'], 'Fleet downtime', 'Slows city decay 30%'],
  ['gv_snow_depot', 'Snow & Storm Response Depot', 'government', 'Maintenance', 2, BuildingType.Warehouse, 185, 13, 140, 'Storm clearing', ['Road'], 6, 2, 32, 'None', ['Road'], 'Salt reserve low', 'Cuts weather delays'],
  ['rg_spaceport', 'Orbital Sky Spaceport', 'regional', 'Aerospace', 6, BuildingType.Tower, 1950, 140, 12000, 'Global launches', ['Power', 'Fuel', 'Data'], 14, 18, 92, 'Fusion Core', ['Power', 'Data Ctr', 'Fire'], 'Launch pad scrub', 'Peak prestige & trade'],
  // Asset Bible Edition Expansion (Parts 1–9)
  ['tr_mega_blvd', '12-Lane Mega Boulevard', 'transport', 'Roads', 5, BuildingType.Road, 165, 16, 1200, '10,000 veh/hr', ['Power', 'Drainage'], 2, 8, 72, 'Metro Roads', ['Power', 'Drainage'], 'Downstream bottleneck', 'Monumental CBD corridor'],
  ['tr_one_way', 'One-Way Urban Street', 'transport', 'Roads', 2, BuildingType.Road, 22, 2, 160, '1,800 veh/hr', ['Drainage'], 1, 2, 34, 'None', ['Road'], 'Wrong-way routing', 'Cuts junction conflicts'],
  ['tr_shared_street', 'Shared-Space Plaza Street', 'transport', 'Roads', 3, BuildingType.Road, 48, 4, 80, 'Walk + bike priority', ['Water'], 2, -2, 18, 'Pedestrian', ['Water', 'Road'], 'Paving wear', 'Boosts retail & walkability'],
  ['tr_cycle_track', 'Dedicated Cycle Superhighway', 'transport', 'Roads', 3, BuildingType.Road, 28, 2, 240, '2,400 cyclists/hr', ['Drainage'], 2, -3, 12, 'None', ['Road'], 'Gap in bike network', 'Cuts short car trips'],
  ['tr_emergency_lane', 'Emergency Vehicle Corridor', 'transport', 'Roads', 4, BuildingType.Road, 85, 7, 100, 'Pre-emption priority', ['Power', 'Data'], 4, 0, 26, 'Smart Grid', ['Power', 'Road'], 'Blocked access gate', 'Faster fire & EMS dispatch'],
  ['tr_intercity_bus', 'Intercity Coach Terminal', 'transport', 'Public Transit', 4, BuildingType.BusHub, 390, 28, 2600, 'Regional coaches', ['Highway', 'Power'], 7, 5, 58, 'Expressway', ['Road', 'Power'], 'Bay queuing', 'Boosts tourism & visitors'],
  ['tr_ebus_depot', 'Electric Bus Charging Depot', 'transport', 'Public Transit', 4, BuildingType.BusHub, 460, 26, 150, '150 e-buses', ['Power', 'Battery'], 8, -4, 30, 'Solar Grid', ['Power', 'Road'], 'Substation overload', 'Zero-emission bus fleet'],
  ['tr_parking_tower', 'Automated Parking Tower', 'transport', 'Intersections', 4, BuildingType.Warehouse, 310, 18, 600, '600 robotic bays', ['Power', 'Data'], 4, 1, 24, 'Automation', ['Power', 'Road'], 'Lift fault queue', 'Frees surface street space'],
  ['en_ev_hub', 'EV Fast-Charging Hub', 'energy', 'Distribution', 4, BuildingType.Commercial, 210, 12, 120, '20x 350kW chargers', ['Power', 'Data'], 4, -5, 22, 'Smart Grid', ['Power', 'Road'], 'Peak feeder trip', 'Supports EV fleet adoption'],
  ['en_wte_plant', 'Waste-to-Energy Recovery Plant', 'energy', 'Thermal', 4, BuildingType.Industrial, 680, 48, 120, '120 MW + waste cut', ['Waste', 'Water'], 7, 11, 56, 'Recycling', ['Waste', 'Water'], 'Filter fault', 'Turns residual waste to power'],
  ['en_pumped_storage', 'Pumped-Storage Hydro Reservoir', 'energy', 'Storage', 5, BuildingType.WaterPlant, 1180, 52, 600, '600 MW peak buffer', ['Water', 'Grid'], 9, -6, 30, 'Hydro Eng', ['Water', 'Power'], 'Low upper basin', 'Grid-scale energy reserve'],
  ['en_smart_grid_hq', 'Smart-Grid Control Centre', 'energy', 'Distribution', 5, BuildingType.Tower, 540, 34, 100, 'City grid AI dispatch', ['Power', 'Data'], 10, -2, 18, 'Telecom', ['Power', 'Data Ctr'], 'Cyber-fault isolation', 'Prevents cascading blackouts'],
];

function deriveSubSubGroupAndArchetype(id: string, subGroup: string): { subSubGroup: string; designArchetype: string } {
  const MAP: Record<string, [string, string]> = {
    // Transport
    tr_dirt_road: ['Unpaved Tracks', 'dirt_road'],
    tr_gravel_road: ['Unpaved Tracks', 'gravel_road'],
    tr_res_street: ['Local Paved Streets', 'res_street'],
    tr_collector: ['Urban Collectors', 'collector_road'],
    tr_arterial: ['Major Corridors', 'expressway'],
    tr_boulevard: ['Landscaped Avenues', 'boulevard'],
    tr_expressway: ['High-Speed Highways', 'expressway'],
    tr_elevated: ['Elevated Spans', 'viaduct'],
    tr_tunnel: ['Underground Bores', 'tunnel_portal'],
    tr_bus_stop: ['Surface Stops', 'bus_stop_shelter'],
    tr_bus_terminal: ['Multi-Bay Terminals', 'bus_terminal'],
    tr_tram_metro: ['Rail & Metro Hubs', 'metro_station'],
    tr_heliport: ['Vertical Pads', 'heliport'],
    tr_seaport: ['Container Terminals', 'seaport'],
    // Energy
    en_wind_turbine: ['Onshore Wind', 'wind_turbine'],
    en_wind_farm: ['Offshore Arrays', 'wind_farm'],
    en_solar_farm: ['Photovoltaic Fields', 'solar_farm'],
    en_coal_plant: ['Solid-Fuel Thermal', 'coal_plant'],
    en_gas_peaker: ['Flexible Gas Peakers', 'coal_plant'],
    en_hydro_dam: ['Hydro Reservoirs', 'hydro_dam'],
    en_nuclear: ['Fission Baseload', 'nuclear_plant'],
    en_fusion: ['Magnetic Confinement', 'fusion_reactor'],
    en_battery_grid: ['Grid-Scale Batteries', 'battery_hub'],
    // Water
    wa_well: ['Groundwater', 'water_tower'],
    wa_intake: ['Surface Intakes', 'desal_plant'],
    wa_pump: ['Booster Pumping', 'water_tower'],
    wa_tower: ['Elevated Tanks', 'water_tower'],
    wa_treatment: ['Potable Filtration', 'desal_plant'],
    wa_desal: ['Membrane Desalination', 'desal_plant'],
    wa_recycle: ['Closed-Loop Reuse', 'hydroponic'],
    // Sewage
    sw_local_pipe: ['Branch Sewers', 'tunnel_portal'],
    sw_main_trunk: ['Interceptor Trunks', 'tunnel_portal'],
    sw_primary: ['Mechanical Settling', 'desal_plant'],
    sw_secondary: ['Biological Aeration', 'recycle_plant'],
    sw_ind_ww: ['Industrial Detox', 'coal_plant'],
    sw_stormwater: ['Storm Retention', 'wetland_basin'],
    // Waste
    wm_collect: ['Curbside Points', 'bus_stop_shelter'],
    wm_depot: ['Haul Fleet Depots', 'battery_hub'],
    wm_landfill: ['Engineered Landfills', 'landfill_site'],
    wm_recycle: ['Material Sorting', 'recycle_plant'],
    wm_compost: ['Organic Digestion', 'wetland_basin'],
    wm_wte: ['Thermal Recovery', 'coal_plant'],
    // Emergency
    em_fire_small: ['Local Engine House', 'fire_hq'],
    em_fire_hq: ['Command Headquarters', 'fire_hq'],
    em_fire_ind: ['Hazmat Response', 'fire_hq'],
    em_police_post: ['Neighborhood Posts', 'police_hq'],
    em_police_hq: ['Metro Headquarters', 'police_hq'],
    em_forensics: ['Crime & Cyber Labs', 'datacenter'],
    em_civil_def: ['Disaster Shelters', 'flood_barrier'],
    // Healthcare
    hc_first_aid: ['Triage Outposts', 'hospital_trauma'],
    hc_clinic: ['Primary Clinics', 'hospital_trauma'],
    hc_general: ['General Acute Wards', 'hospital_trauma'],
    hc_trauma: ['Trauma & Air-Evac', 'hospital_trauma'],
    hc_research: ['Biomedical Labs', 'university_quad'],
    hc_blood_bank: ['Cold-Chain Support', 'battery_hub'],
    // Education
    ed_kinder: ['Early Childhood', 'university_quad'],
    ed_primary: ['Primary Schools', 'university_quad'],
    ed_high: ['Secondary Academies', 'university_quad'],
    ed_vocational: ['Trade Institutes', 'recycle_plant'],
    ed_university: ['Research Campuses', 'university_quad'],
    ed_library: ['Public Knowledge', 'university_quad'],
    // Government
    gv_council: ['Local Councils', 'university_quad'],
    gv_city_hall: ['Municipal Halls', 'university_quad'],
    gv_planning: ['Zoning & GIS', 'datacenter'],
    gv_court: ['Courts & Justice', 'university_quad'],
    gv_command: ['AI City Command', 'fusion_reactor'],
    // Industrial
    in_farm: ['Open-Field Crops', 'landfill_site'],
    in_hydroponic: ['Vertical Soilless', 'hydroponic'],
    in_workshop: ['Artisan Craft', 'bus_stop_shelter'],
    in_factory: ['Heavy Manufacturing', 'coal_plant'],
    in_adv_mfg: ['Cleanroom Tech Fab', 'datacenter'],
    in_warehouse: ['Cold-Chain Logistics', 'seaport'],
    in_office: ['Financial Towers', 'metro_station'],
    // Environmental
    ev_pocket_park: ['Neighborhood Greens', 'wetland_basin'],
    ev_sakura: ['Botanical Groves', 'wetland_basin'],
    ev_wetland: ['Constructed Wetlands', 'wetland_basin'],
    ev_flood_wall: ['Surge & Flood Walls', 'flood_barrier'],
    ev_air_monitor: ['Sensor Networks', 'cell_tower'],
    // Culture
    cu_stadium: ['Major Arenas', 'stadium'],
    cu_museum: ['Museums & Galleries', 'university_quad'],
    cu_theme_park: ['Major Attractions', 'theme_park'],
    cu_lighthouse: ['Coastal Beacons', 'lighthouse'],
    cu_cafe_plaza: ['Market Squares', 'boulevard'],
    // Telecom
    tc_mobile: ['RF & 5G Masts', 'cell_tower'],
    tc_datacenter: ['Hyperscale Compute', 'datacenter'],
    tc_smart_traffic: ['Adaptive Signals', 'expressway'],
    tc_drone_hub: ['Aerial Operations', 'heliport'],
    // Regional
    rg_hsr: ['High-Speed Rail', 'hsr_station'],
    rg_intl_airport: ['Global Aviation', 'airport'],
    rg_power_tie: ['HV Grid Interties', 'cell_tower'],
    rg_waste_hub: ['Circular Complexes', 'recycle_plant'],
    // Master Catalogue Expansion
    tr_pedestrian: ['Walkable Zones', 'pedestrian_street'],
    tr_roundabout: ['Circular Junctions', 'boulevard'],
    tr_bus_only: ['Dedicated BRT', 'boulevard'],
    tr_ferry: ['Waterfront Docks', 'seaport'],
    tr_cable_car: ['Aerial Transit', 'cell_tower'],
    tr_monorail: ['Elevated Beam', 'hsr_station'],
    tr_maglev: ['High-Speed Maglev', 'hsr_station'],
    en_geothermal: ['Deep Thermal', 'hydro_dam'],
    en_tidal: ['Marine Energy', 'hydro_dam'],
    en_biomass: ['Bioenergy', 'coal_plant'],
    en_substation: ['Grid Substations', 'battery_hub'],
    in_quarry: ['Quarries & Pits', 'cargo_mine'],
    in_iron_mine: ['Ore Mining', 'cargo_mine'],
    in_oil_field: ['Hydrocarbons', 'coal_plant'],
    in_steel_mill: ['Heavy Metallurgy', 'coal_plant'],
    in_semicon: ['Cleanroom Chips', 'datacenter'],
    in_dairy: ['Livestock & Dairy', 'recycle_plant'],
    in_aquaculture: ['Aquaculture', 'wetland_basin'],
    ev_carbon_cap: ['Carbon Removal', 'fusion_reactor'],
    ev_seawall: ['Seawalls & Dikes', 'flood_barrier'],
    ev_mangrove: ['Coastal Buffers', 'wetland_basin'],
    cu_cathedral: ['Christian Heritage', 'cathedral_heritage'],
    cu_mosque: ['Islamic Heritage', 'mosque_dome'],
    cu_ferris: ['Leisure Wheels', 'theme_park'],
    cu_aquarium: ['Aquatic Museums', 'desal_plant'],
    cu_observatory: ['Astronomy', 'university_quad'],
    gv_maint_yard: ['Fleet & Repairs', 'recycle_plant'],
    gv_snow_depot: ['Storm Response', 'battery_hub'],
    rg_spaceport: ['Orbital Launch', 'spaceport'],
  };
  const hit = MAP[id];
  return hit ? { subSubGroup: hit[0], designArchetype: hit[1] } : { subSubGroup: subGroup, designArchetype: 'battery_hub' };
}

// Pipes, bin points and signals are not drivable roads
const RETYPE: Record<string, BuildingType> = {
  'Local Sewer Line': BuildingType.WaterPlant, 'Main Interceptor Sewer': BuildingType.WaterPlant,
  'Neighborhood Bin Point': BuildingType.Warehouse, 'AI Traffic Signal Grid': BuildingType.Tower,
};

export const ENCYCLOPEDIA_ASSETS: EncyclopediaAsset[] = RAW_ASSETS.map<EncyclopediaAsset>((r) => {
  const { subSubGroup, designArchetype } = deriveSubSubGroupAndArchetype(r[0], r[3]);
  return {
    id: r[0],
    name: r[1],
    category: r[2],
    subGroup: r[3],
    subSubGroup,
    designArchetype,
    tier: r[4],
    mappedBuildingType: RETYPE[r[0]] ?? RETYPE[r[1]] ?? r[5],
    cost: r[6],
    upkeep: r[7],
    constructionDays: Math.max(1, r[4]),
    footprint: r[4] >= 5 ? '3×3' : r[4] >= 3 ? '2×2' : '1×1',
    capacity: r[8],
    outputLabel: r[9],
    inputs: r[10],
    coverageRadius: r[11],
    reliability: Math.min(99, 74 + r[4] * 4),
    efficiency: Math.min(98, 68 + r[4] * 5 - Math.max(0, r[12] * 0.6)),
    pollution: r[12],
    noise: r[13],
    safety: Math.max(45, 96 - Math.round(r[13] * 0.25) - (r[12] > 20 ? 12 : 0)),
    techReq: r[14],
    dependencies: r[15],
    failureMode: r[16],
    publicImpact: r[17],
  };
}).concat(BIBLE_ROADS);

const ASSETS_BY_ID = new Map(ENCYCLOPEDIA_ASSETS.map((a) => [a.id, a]));

export function getAssetById(id?: string | null): EncyclopediaAsset | undefined {
  if (!id) return undefined;
  return ASSETS_BY_ID.get(id);
}

export interface SubSubGroupNode {
  name: string;
  assets: EncyclopediaAsset[];
}

export interface SubGroupNode {
  name: string;
  subSubGroups: SubSubGroupNode[];
}

export function getCategoryHierarchy(categoryId: InfraCategoryId): SubGroupNode[] {
  const assets = ENCYCLOPEDIA_ASSETS.filter((a) => a.category === categoryId);
  const subMap = new Map<string, Map<string, EncyclopediaAsset[]>>();
  for (const a of assets) {
    if (!subMap.has(a.subGroup)) subMap.set(a.subGroup, new Map());
    const ssMap = subMap.get(a.subGroup)!;
    if (!ssMap.has(a.subSubGroup)) ssMap.set(a.subSubGroup, []);
    ssMap.get(a.subSubGroup)!.push(a);
  }
  return Array.from(subMap.entries()).map(([name, ssMap]) => ({
    name,
    subSubGroups: Array.from(ssMap.entries()).map(([ssName, list]) => ({
      name: ssName,
      assets: list,
    })),
  }));
}

export function getSkinById(id?: string): ArchitecturalSkin {
  return ARCHITECTURAL_SKINS.find((s) => s.id === id) ?? ARCHITECTURAL_SKINS[7]; // default modern
}

export function getQualityTier(id?: QualityTier): QualityTierDef {
  return QUALITY_TIERS.find((q) => q.id === id) ?? QUALITY_TIERS[0];
}

export function getTierDef(tier?: number): InfraTierDef {
  const clamped = Math.max(1, Math.min(6, Math.round(tier ?? 1)));
  return INFRA_TIERS[clamped - 1];
}

export function resolveDefaultSkinForBuilding(type: BuildingType, x: number, y: number): ArchitecturalSkin {
  const pick = (ids: SkinId[]) => {
    const h = Math.abs((x * 31 + y * 17 + type.length * 7) % ids.length);
    return getSkinById(ids[h]);
  };
  switch (type) {
    case BuildingType.Residential:
      return pick(['traditional', 'scandinavian', 'mediterranean', 'alpine', 'colonial']);
    case BuildingType.Commercial:
      return pick(['modern', 'art_deco', 'cyberpunk', 'chinese_modern', 'luxury']);
    case BuildingType.Cafe:
      return pick(['european_classic', 'japanese', 'mediterranean', 'tropical', 'scandinavian']);
    case BuildingType.Industrial:
    case BuildingType.Warehouse:
      return pick(['industrial', 'brutalist', 'modern']);
    case BuildingType.Farm:
      return pick(['traditional', 'alpine', 'desert']);
    case BuildingType.School:
      return pick(['european_classic', 'scandinavian', 'colonial', 'modern']);
    case BuildingType.Hospital:
      return pick(['modern', 'scandinavian', 'futuristic']);
    case BuildingType.FireStation:
      return pick(['industrial', 'art_deco', 'european_classic']);
    case BuildingType.PoliceStation:
      return pick(['brutalist', 'modern', 'art_deco']);
    case BuildingType.BusHub:
      return pick(['modern', 'futuristic', 'eco_futuristic']);
    case BuildingType.WaterPlant:
      return pick(['eco_futuristic', 'industrial', 'modern']);
    case BuildingType.Park:
    case BuildingType.Sakura:
      return pick(['japanese', 'tropical', 'eco_futuristic']);
    case BuildingType.Windmill:
      return pick(['eco_futuristic', 'futuristic', 'scandinavian']);
    case BuildingType.Plaza:
      return pick(['luxury', 'mediterranean', 'european_classic', 'chinese_modern']);
    case BuildingType.Tower:
      return pick(['art_deco', 'luxury', 'cyberpunk', 'futuristic', 'medieval']);
    default:
      return getSkinById('modern');
  }
}

export function resolveTileSkin(tile: Pick<TileData, 'buildingType' | 'x' | 'y' | 'skin'>): ArchitecturalSkin {
  if (tile.skin) {
    const found = ARCHITECTURAL_SKINS.find((s) => s.id === tile.skin);
    if (found) return found;
  }
  return resolveDefaultSkinForBuilding(tile.buildingType, tile.x, tile.y);
}

export function resolveTileQuality(tile: Pick<TileData, 'level' | 'visualQuality'>): QualityTierDef {
  if (tile.visualQuality) return getQualityTier(tile.visualQuality);
  const lvl = tile.level ?? 1;
  if (lvl >= 3) return getQualityTier('premium');
  if (lvl === 2) return getQualityTier('improved');
  return getQualityTier('plain');
}

export function getPrimaryAssetForBuilding(type: BuildingType): EncyclopediaAsset {
  return (
    ENCYCLOPEDIA_ASSETS.find((a) => a.mappedBuildingType === type) ?? ENCYCLOPEDIA_ASSETS[0]
  );
}

export function compareEncyclopediaAssets(a: EncyclopediaAsset, b: EncyclopediaAsset) {
  return {
    costDelta: b.cost - a.cost,
    upkeepDelta: b.upkeep - a.upkeep,
    capacityDelta: b.capacity - a.capacity,
    efficiencyDelta: Math.round((b.efficiency - a.efficiency) * 10) / 10,
    reliabilityDelta: b.reliability - a.reliability,
    pollutionDelta: b.pollution - a.pollution,
    noiseDelta: b.noise - a.noise,
    safer: b.safety >= a.safety ? b.name : a.name,
    greener: b.pollution <= a.pollution ? b.name : a.name,
    betterValue:
      b.capacity / Math.max(1, b.cost) > a.capacity / Math.max(1, a.cost) ? b.name : a.name,
  };
}

function isRoadAdjacent(grid: Grid, x: number, y: number): boolean {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return dirs.some(([dx, dy]) => grid[y + dy]?.[x + dx]?.buildingType === BuildingType.Road);
}

export function evaluateBuildingDependencies(
  tile: TileData,
  grid: Grid,
  powerRatio: number,
  waterRatio: number
): BuildingDependencyReport {
  const condition = tile.condition ?? 100;
  const roadOk =
    tile.buildingType === BuildingType.Park ||
    tile.buildingType === BuildingType.Sakura ||
    tile.buildingType === BuildingType.Windmill ||
    tile.buildingType === BuildingType.Road ||
    isRoadAdjacent(grid, tile.x, tile.y);

  const skin = resolveTileSkin(tile);
  const quality = resolveTileQuality(tile);
  const tier = (tile.infraTier ?? Math.min(6, Math.max(1, (tile.level ?? 1) * 2 - 1))) as InfraTier;

  const checks: DependencyCheck[] = [
    {
      label: 'Road Access',
      status: roadOk ? 'ok' : 'critical',
      detail: roadOk ? 'Connected to street network' : 'No adjacent road — deliveries blocked',
    },
    {
      label: 'Power Grid',
      status: powerRatio >= 0.9 ? 'ok' : powerRatio >= 0.6 ? 'warn' : 'critical',
      detail: `${Math.round(powerRatio * 100)}% citywide supply adequacy`,
    },
    {
      label: 'Water Network',
      status: waterRatio >= 0.9 ? 'ok' : waterRatio >= 0.6 ? 'warn' : 'critical',
      detail: `${Math.round(waterRatio * 100)}% pressure & treatment coverage`,
    },
    {
      label: 'Structural Maint.',
      status: condition >= 75 ? 'ok' : condition >= 45 ? 'warn' : 'critical',
      detail: `${Math.round(condition)}% condition${condition < 65 ? ' — repair crew advised' : ''}`,
    },
  ];

  const baseOp =
    (roadOk ? 100 : 48) *
    (0.55 + powerRatio * 0.45) *
    (0.65 + waterRatio * 0.35) *
    (0.45 + (condition / 100) * 0.55);
  const operationalPct = Math.round(Math.max(12, Math.min(100, baseOp)));

  let bottleneckReason = 'All core dependencies healthy — running at peak capacity.';
  if (!roadOk) bottleneckReason = 'Isolated from road network; citizens & trucks cannot reach this site.';
  else if (powerRatio < 0.65) bottleneckReason = 'Unreliable electricity supply is throttling output.';
  else if (waterRatio < 0.65) bottleneckReason = 'Low water network pressure is reducing operational capacity.';
  else if (condition < 50) bottleneckReason = 'Deferred maintenance has triggered equipment wear & scaffolding.';
  else if (condition < 75) bottleneckReason = 'Aging systems slightly reduce efficiency; schedule maintenance soon.';

  const failureRisk: 'Low' | 'Moderate' | 'High' =
    condition < 45 || !roadOk || powerRatio < 0.55
      ? 'High'
      : condition < 75 || powerRatio < 0.85 || waterRatio < 0.85
      ? 'Moderate'
      : 'Low';

  return {
    x: tile.x,
    y: tile.y,
    buildingType: tile.buildingType,
    tier,
    skin,
    quality,
    operationalPct,
    checks,
    bottleneckReason,
    failureRisk,
    underConstructionLook: condition < 62,
  };
}

export function computeEncyclopediaReport(
  grid: Grid,
  powerRatio: number,
  waterRatio: number
): EncyclopediaReport {
  const skinUsage: Record<string, number> = {};
  const qualityUsage: Record<QualityTier, number> = {
    plain: 0,
    improved: 0,
    premium: 0,
    iconic: 0,
    futuristic: 0,
  };
  const reports: BuildingDependencyReport[] = [];
  let prestigeSum = 0;

  for (const row of grid) {
    for (const tile of row) {
      if (tile.buildingType === BuildingType.None || tile.buildingType === BuildingType.Road) continue;
      const rep = evaluateBuildingDependencies(tile, grid, powerRatio, waterRatio);
      reports.push(rep);
      skinUsage[rep.skin.id] = (skinUsage[rep.skin.id] ?? 0) + 1;
      qualityUsage[rep.quality.id] += 1;
      prestigeSum += rep.quality.prestigeScore;
    }
  }

  const categories: CategoryHealthSummary[] = INFRA_CATEGORIES.map((cat) => {
    const assetCount = ENCYCLOPEDIA_ASSETS.filter((a) => a.category === cat.id).length;
    const matching = reports.filter((r) => cat.linkedBuildingTypes.includes(r.buildingType));
    const builtCount = matching.length;
    const avgOperationalPct =
      builtCount === 0
        ? 0
        : Math.round(matching.reduce((s, r) => s + r.operationalPct, 0) / builtCount);
    const avgCondition =
      builtCount === 0
        ? 0
        : Math.round(
            matching.reduce((s, r) => s + (grid[r.y]?.[r.x]?.condition ?? 100), 0) / builtCount
          );

    const status: CategoryHealthSummary['status'] =
      builtCount === 0
        ? 'Missing'
        : avgOperationalPct >= 82
        ? 'Strong'
        : avgOperationalPct >= 62
        ? 'Partial'
        : 'Stressed';

    return {
      id: cat.id,
      name: cat.name,
      color: cat.color,
      assetCount,
      builtCount,
      avgCondition,
      avgOperationalPct,
      status,
    };
  });

  const bottlenecks = reports
    .filter((r) => r.operationalPct < 90 || r.failureRisk !== 'Low')
    .sort((a, b) => a.operationalPct - b.operationalPct)
    .slice(0, 12);

  return {
    totalAssets: ENCYCLOPEDIA_ASSETS.length,
    totalCategories: INFRA_CATEGORIES.length,
    totalSkins: ARCHITECTURAL_SKINS.length,
    categories,
    skinUsage,
    qualityUsage,
    prestigeScore: Math.round(prestigeSum / Math.max(1, reports.length || 1)),
    avgOperationalPct:
      reports.length === 0
        ? 100
        : Math.round(reports.reduce((s, r) => s + r.operationalPct, 0) / reports.length),
    bottlenecks,
  };
}
