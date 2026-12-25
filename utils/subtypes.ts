/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rich single-player building subtypes, exterior rooftop dressing metadata,
 * and interior decor themes (50+ distinct subtypes across all 18 building types).
 */
import { BuildingType } from '../types';

export interface BuildingSubtypeInfo {
  id: string;
  name: string;
  parentType: BuildingType;
  accentColor: string;
  secondaryColor: string;
  decorTheme: 'warm' | 'modern' | 'industrial' | 'civic' | 'eco' | 'luxury';
  signatureFeature: string;
  moodBonus: number;
  valueMult: number;
}

export const BUILDING_SUBTYPES: Record<BuildingType, BuildingSubtypeInfo[]> = {
  [BuildingType.None]: [],
  [BuildingType.Road]: [
    { id: 'road_avenue', name: 'Boulevard', parentType: BuildingType.Road, accentColor: '#38bdf8', secondaryColor: '#64748b', decorTheme: 'modern', signatureFeature: 'Planter median & bollards', moodBonus: 1, valueMult: 1 },
  ],
  [BuildingType.Residential]: [
    { id: 'res_cottage', name: 'Timber Cottage', parentType: BuildingType.Residential, accentColor: '#f59e0b', secondaryColor: '#fef3c7', decorTheme: 'warm', signatureFeature: 'Flower boxes & chimney', moodBonus: 3, valueMult: 1.0 },
    { id: 'res_townhouse', name: 'Brownstone Loft', parentType: BuildingType.Residential, accentColor: '#fb7185', secondaryColor: '#f1f5f9', decorTheme: 'modern', signatureFeature: 'Juliet balconies & skylight', moodBonus: 2, valueMult: 1.12 },
    { id: 'res_villa', name: 'Sky Garden Villa', parentType: BuildingType.Residential, accentColor: '#34d399', secondaryColor: '#ecfdf5', decorTheme: 'eco', signatureFeature: 'Rooftop terrace & pergola', moodBonus: 5, valueMult: 1.24 },
    { id: 'res_studio', name: 'Artisan Studio Home', parentType: BuildingType.Residential, accentColor: '#a78bfa', secondaryColor: '#ede9fe', decorTheme: 'luxury', signatureFeature: 'Corner atelier bay window', moodBonus: 4, valueMult: 1.18 },
  ],
  [BuildingType.Commercial]: [
    { id: 'com_bakery', name: 'Corner Bakery', parentType: BuildingType.Commercial, accentColor: '#f59e0b', secondaryColor: '#ffedd5', decorTheme: 'warm', signatureFeature: 'Striped awning & pastry dome', moodBonus: 3, valueMult: 1.05 },
    { id: 'com_boutique', name: 'Design Boutique', parentType: BuildingType.Commercial, accentColor: '#ec4899', secondaryColor: '#fce7f3', decorTheme: 'luxury', signatureFeature: 'Glass vitrine & neon sign', moodBonus: 4, valueMult: 1.22 },
    { id: 'com_tech', name: 'Tech Showroom', parentType: BuildingType.Commercial, accentColor: '#38bdf8', secondaryColor: '#e0f2fe', decorTheme: 'modern', signatureFeature: 'Hologram kiosk & LED trim', moodBonus: 2, valueMult: 1.26 },
    { id: 'com_books', name: 'Skyline Bookshop', parentType: BuildingType.Commercial, accentColor: '#14b8a6', secondaryColor: '#ccfbf1', decorTheme: 'warm', signatureFeature: 'Reading alcove & ladder wall', moodBonus: 4, valueMult: 1.1 },
  ],
  [BuildingType.Cafe]: [
    { id: 'cafe_espresso', name: 'Artisan Espresso Bar', parentType: BuildingType.Cafe, accentColor: '#ea580c', secondaryColor: '#fef3c7', decorTheme: 'warm', signatureFeature: 'Copper roaster & chalk menu', moodBonus: 4, valueMult: 1.08 },
    { id: 'cafe_tea', name: 'Botanical Tea House', parentType: BuildingType.Cafe, accentColor: '#10b981', secondaryColor: '#d1fae5', decorTheme: 'eco', signatureFeature: 'Hanging ferns & paper lanterns', moodBonus: 5, valueMult: 1.14 },
    { id: 'cafe_jazz', name: 'Vinyl Jazz Lounge', parentType: BuildingType.Cafe, accentColor: '#8b5cf6', secondaryColor: '#ede9fe', decorTheme: 'luxury', signatureFeature: 'Turntable booth & warm pendants', moodBonus: 6, valueMult: 1.2 },
    { id: 'cafe_patisserie', name: 'Cloud Patisserie', parentType: BuildingType.Cafe, accentColor: '#f472b6', secondaryColor: '#fdf2f8', decorTheme: 'warm', signatureFeature: 'Tiered cake stand & patio umbrellas', moodBonus: 5, valueMult: 1.16 },
  ],
  [BuildingType.Industrial]: [
    { id: 'ind_foundry', name: 'Alloy Foundry', parentType: BuildingType.Industrial, accentColor: '#f97316', secondaryColor: '#334155', decorTheme: 'industrial', signatureFeature: 'Overhead crane & furnace glow', moodBonus: 0, valueMult: 1.1 },
    { id: 'ind_robotics', name: 'Robotics Assembly', parentType: BuildingType.Industrial, accentColor: '#38bdf8', secondaryColor: '#1e293b', decorTheme: 'modern', signatureFeature: 'Laser calibration bay & racks', moodBonus: 1, valueMult: 1.28 },
    { id: 'ind_solar', name: 'Solar Cell Works', parentType: BuildingType.Industrial, accentColor: '#facc15', secondaryColor: '#1e293b', decorTheme: 'eco', signatureFeature: 'PV test bench & cleanroom hood', moodBonus: 2, valueMult: 1.22 },
    { id: 'ind_mill', name: 'Timber Millworks', parentType: BuildingType.Industrial, accentColor: '#d97706', secondaryColor: '#44403c', decorTheme: 'industrial', signatureFeature: 'Sawtooth skylight & lumber racks', moodBonus: 0, valueMult: 1.05 },
  ],
  [BuildingType.Farm]: [
    { id: 'farm_hydro', name: 'Hydroponic Tower', parentType: BuildingType.Farm, accentColor: '#22d3ee', secondaryColor: '#065f46', decorTheme: 'eco', signatureFeature: 'Vertical LED grow towers', moodBonus: 3, valueMult: 1.2 },
    { id: 'farm_orchard', name: 'Sky Apple Orchard', parentType: BuildingType.Farm, accentColor: '#f43f5e', secondaryColor: '#4d7c0f', decorTheme: 'warm', signatureFeature: 'Fruit trees & wooden crates', moodBonus: 4, valueMult: 1.1 },
    { id: 'farm_apiary', name: 'Wildflower Apiary', parentType: BuildingType.Farm, accentColor: '#fbbf24', secondaryColor: '#65a30d', decorTheme: 'eco', signatureFeature: 'Honey hives & blossom rows', moodBonus: 4, valueMult: 1.15 },
    { id: 'farm_greenhouse', name: 'Glass Conservatory', parentType: BuildingType.Farm, accentColor: '#34d399', secondaryColor: '#0f766e', decorTheme: 'eco', signatureFeature: 'Mist arches & irrigation tank', moodBonus: 4, valueMult: 1.18 },
  ],
  [BuildingType.School]: [
    { id: 'sch_elem', name: 'Neighborhood Academy', parentType: BuildingType.School, accentColor: '#facc15', secondaryColor: '#fef9c3', decorTheme: 'civic', signatureFeature: 'Globe shelf & colorful lockers', moodBonus: 4, valueMult: 1.0 },
    { id: 'sch_stem', name: 'Aero STEM Lab', parentType: BuildingType.School, accentColor: '#38bdf8', secondaryColor: '#e0f2fe', decorTheme: 'modern', signatureFeature: '3D printer desk & telescope', moodBonus: 5, valueMult: 1.18 },
    { id: 'sch_arts', name: 'Arts Conservatory', parentType: BuildingType.School, accentColor: '#c084fc', secondaryColor: '#f3e8ff', decorTheme: 'luxury', signatureFeature: 'Easels, gallery wall & piano', moodBonus: 5, valueMult: 1.12 },
  ],
  [BuildingType.Hospital]: [
    { id: 'hos_clinic', name: 'Family Care Clinic', parentType: BuildingType.Hospital, accentColor: '#10b981', secondaryColor: '#ecfdf5', decorTheme: 'civic', signatureFeature: 'Waiting lounge & aquarium', moodBonus: 4, valueMult: 1.0 },
    { id: 'hos_trauma', name: 'Stratos Trauma Center', parentType: BuildingType.Hospital, accentColor: '#ef4444', secondaryColor: '#f8fafc', decorTheme: 'modern', signatureFeature: 'Triage monitors & med bay', moodBonus: 5, valueMult: 1.2 },
    { id: 'hos_bio', name: 'Botanical Bio-Lab', parentType: BuildingType.Hospital, accentColor: '#06b6d4', secondaryColor: '#ecfeff', decorTheme: 'eco', signatureFeature: 'Cleanroom glass & specimen racks', moodBonus: 5, valueMult: 1.22 },
  ],
  [BuildingType.FireStation]: [
    { id: 'fire_ladder', name: 'Ladder Company', parentType: BuildingType.FireStation, accentColor: '#ef4444', secondaryColor: '#fca5a5', decorTheme: 'civic', signatureFeature: 'Brass fire pole & hose wall', moodBonus: 3, valueMult: 1.0 },
    { id: 'fire_aero', name: 'Air-Rescue Depot', parentType: BuildingType.FireStation, accentColor: '#f97316', secondaryColor: '#fed7aa', decorTheme: 'modern', signatureFeature: 'Drone pad & dispatch console', moodBonus: 4, valueMult: 1.16 },
    { id: 'fire_hazmat', name: 'Safety Engineering Hall', parentType: BuildingType.FireStation, accentColor: '#facc15', secondaryColor: '#fef9c3', decorTheme: 'industrial', signatureFeature: 'Foam tanks & training wall', moodBonus: 3, valueMult: 1.12 },
  ],
  [BuildingType.PoliceStation]: [
    { id: 'pol_precinct', name: 'Civic Precinct', parentType: BuildingType.PoliceStation, accentColor: '#3b82f6', secondaryColor: '#dbeafe', decorTheme: 'civic', signatureFeature: 'Evidence board & radio desk', moodBonus: 3, valueMult: 1.0 },
    { id: 'pol_command', name: 'Sky Watch Command', parentType: BuildingType.PoliceStation, accentColor: '#6366f1', secondaryColor: '#e0e7ff', decorTheme: 'modern', signatureFeature: 'Holo city map & radar wall', moodBonus: 4, valueMult: 1.18 },
    { id: 'pol_ranger', name: 'Greenway Rangers', parentType: BuildingType.PoliceStation, accentColor: '#10b981', secondaryColor: '#d1fae5', decorTheme: 'eco', signatureFeature: 'Trail map & rescue gear', moodBonus: 4, valueMult: 1.08 },
  ],
  [BuildingType.BusHub]: [
    { id: 'bus_metro', name: 'Sky-Bus Terminal', parentType: BuildingType.BusHub, accentColor: '#14b8a6', secondaryColor: '#ccfbf1', decorTheme: 'modern', signatureFeature: 'LED arrivals board & kiosks', moodBonus: 3, valueMult: 1.08 },
    { id: 'bus_solar', name: 'Solar Charge Concourse', parentType: BuildingType.BusHub, accentColor: '#facc15', secondaryColor: '#ecfeff', decorTheme: 'eco', signatureFeature: 'Fast-charge bays & lounge', moodBonus: 4, valueMult: 1.15 },
    { id: 'bus_exchange', name: 'Grand Transit Exchange', parentType: BuildingType.BusHub, accentColor: '#38bdf8', secondaryColor: '#f1f5f9', decorTheme: 'luxury', signatureFeature: 'Clock arch & café kiosk', moodBonus: 5, valueMult: 1.24 },
  ],
  [BuildingType.Warehouse]: [
    { id: 'wh_freight', name: 'Pallet Fulfillment Hub', parentType: BuildingType.Warehouse, accentColor: '#f59e0b', secondaryColor: '#3f3f46', decorTheme: 'industrial', signatureFeature: 'High-bay shelving & forklift', moodBonus: 0, valueMult: 1.05 },
    { id: 'wh_cold', name: 'Cold-Chain Vault', parentType: BuildingType.Warehouse, accentColor: '#38bdf8', secondaryColor: '#1e293b', decorTheme: 'modern', signatureFeature: 'Cryo doors & temp gauges', moodBonus: 1, valueMult: 1.2 },
    { id: 'wh_sky', name: 'Airship Cargo Depot', parentType: BuildingType.Warehouse, accentColor: '#a78bfa', secondaryColor: '#312e81', decorTheme: 'luxury', signatureFeature: 'Gantry hoist & manifest board', moodBonus: 2, valueMult: 1.22 },
  ],
  [BuildingType.WaterPlant]: [
    { id: 'wat_filter', name: 'Sand & UV Filtration', parentType: BuildingType.WaterPlant, accentColor: '#0ea5e9', secondaryColor: '#0c4a6e', decorTheme: 'industrial', signatureFeature: 'Glass basins & steel catwalk', moodBonus: 2, valueMult: 1.05 },
    { id: 'wat_mist', name: 'Cloud-Harvest Condenser', parentType: BuildingType.WaterPlant, accentColor: '#22d3ee', secondaryColor: '#155e75', decorTheme: 'eco', signatureFeature: 'Mist towers & valve wall', moodBonus: 4, valueMult: 1.2 },
    { id: 'wat_reclaim', name: 'Aqua-Loop Bio-Plant', parentType: BuildingType.WaterPlant, accentColor: '#34d399', secondaryColor: '#064e3b', decorTheme: 'eco', signatureFeature: 'Reed filter beds & lab rack', moodBonus: 4, valueMult: 1.18 },
  ],
  [BuildingType.Park]: [
    { id: 'park_meadow', name: 'Whispering Meadow', parentType: BuildingType.Park, accentColor: '#22c55e', secondaryColor: '#bbf7d0', decorTheme: 'eco', signatureFeature: 'Picnic pergola & birdbath', moodBonus: 5, valueMult: 1.05 },
    { id: 'park_sculpture', name: 'Sculpture Courtyard', parentType: BuildingType.Park, accentColor: '#f59e0b', secondaryColor: '#fde68a', decorTheme: 'luxury', signatureFeature: 'Modern arch & stone benches', moodBonus: 6, valueMult: 1.15 },
    { id: 'park_play', name: 'Lantern Garden', parentType: BuildingType.Park, accentColor: '#fb7185', secondaryColor: '#dcfce7', decorTheme: 'warm', signatureFeature: 'String lights & stepping stones', moodBonus: 6, valueMult: 1.12 },
  ],
  [BuildingType.Sakura]: [
    { id: 'sak_shrine', name: 'Sakura Shrine Grove', parentType: BuildingType.Sakura, accentColor: '#f472b6', secondaryColor: '#fbcfe8', decorTheme: 'warm', signatureFeature: 'Red torii & stone lanterns', moodBonus: 7, valueMult: 1.2 },
    { id: 'sak_tea', name: 'Blossom Tea Terrace', parentType: BuildingType.Sakura, accentColor: '#fb7185', secondaryColor: '#fef3c7', decorTheme: 'eco', signatureFeature: 'Tatami deck & koi pond', moodBonus: 7, valueMult: 1.22 },
    { id: 'sak_moon', name: 'Moonview Promenade', parentType: BuildingType.Sakura, accentColor: '#c084fc', secondaryColor: '#fce7f3', decorTheme: 'luxury', signatureFeature: 'Glowing arch & petal path', moodBonus: 8, valueMult: 1.26 },
  ],
  [BuildingType.Windmill]: [
    { id: 'win_turbine', name: 'Skyline Wind Turbine', parentType: BuildingType.Windmill, accentColor: '#38bdf8', secondaryColor: '#e2e8f0', decorTheme: 'eco', signatureFeature: 'Battery racks & telemetry rack', moodBonus: 2, valueMult: 1.05 },
    { id: 'win_hybrid', name: 'Aero-Solar Mast', parentType: BuildingType.Windmill, accentColor: '#facc15', secondaryColor: '#0f172a', decorTheme: 'modern', signatureFeature: 'PV arrays & inverter cabinet', moodBonus: 3, valueMult: 1.18 },
    { id: 'win_classic', name: 'Heritage Sail Mill', parentType: BuildingType.Windmill, accentColor: '#f59e0b', secondaryColor: '#fef3c7', decorTheme: 'warm', signatureFeature: 'Timber beams & grain wheel', moodBonus: 4, valueMult: 1.12 },
  ],
  [BuildingType.Plaza]: [
    { id: 'plz_fountain', name: 'Mirror Fountain Plaza', parentType: BuildingType.Plaza, accentColor: '#0ea5e9', secondaryColor: '#e0f2fe', decorTheme: 'civic', signatureFeature: 'Tiered fountain & flower urns', moodBonus: 6, valueMult: 1.15 },
    { id: 'plz_market', name: 'Weekend Artisan Square', parentType: BuildingType.Plaza, accentColor: '#f59e0b', secondaryColor: '#fef3c7', decorTheme: 'warm', signatureFeature: 'Festival bunting & stalls', moodBonus: 6, valueMult: 1.2 },
    { id: 'plz_koi', name: 'Reflection Koi Basin', parentType: BuildingType.Plaza, accentColor: '#22d3ee', secondaryColor: '#14b8a6', decorTheme: 'eco', signatureFeature: 'Lily pads & lantern bridge', moodBonus: 7, valueMult: 1.22 },
  ],
  [BuildingType.Tower]: [
    { id: 'tow_clock', name: 'Grand Sky Clocktower', parentType: BuildingType.Tower, accentColor: '#a78bfa', secondaryColor: '#fde047', decorTheme: 'luxury', signatureFeature: 'Golden pendulum & observatory', moodBonus: 8, valueMult: 1.3 },
    { id: 'tow_beacon', name: 'Aether Observatory', parentType: BuildingType.Tower, accentColor: '#38bdf8', secondaryColor: '#e0e7ff', decorTheme: 'modern', signatureFeature: 'Brass telescope & star map', moodBonus: 8, valueMult: 1.35 },
    { id: 'tow_bell', name: 'Heritage Carillon Spire', parentType: BuildingType.Tower, accentColor: '#f59e0b', secondaryColor: '#4c1d95', decorTheme: 'civic', signatureFeature: 'Bronze bells & velvet gallery', moodBonus: 8, valueMult: 1.28 },
  ],
};

function subtypeHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getBuildingSubtype(type: BuildingType, x: number, y: number): BuildingSubtypeInfo {
  const list = BUILDING_SUBTYPES[type] ?? [];
  if (list.length === 0) {
    return {
      id: `generic_${type}`,
      name: type,
      parentType: type,
      accentColor: '#38bdf8',
      secondaryColor: '#94a3b8',
      decorTheme: 'civic',
      signatureFeature: 'Custom interior',
      moodBonus: 0,
      valueMult: 1,
    };
  }
  return list[subtypeHash(`${type}:${x},${y}`) % list.length];
}

export function countAllSubtypes(): number {
  return Object.values(BUILDING_SUBTYPES).reduce((sum, list) => sum + list.length, 0);
}
