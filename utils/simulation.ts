import { society, jobsAt } from './society';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  BuildingConfig,
  BuildingType,
  Grid,
  MaterialType,
  MaterialsInventory,
  TileData,
} from '../types';
import { getAssetById } from './infrastructureEncyclopedia';

import { synergyAt } from './synergy';
import { analyzeNetwork, isSmoggy, countSmoggy, SMOG_GROWTH } from './roadAccess';
export const MAX_BUILDING_LEVEL = 3;

export const MATERIAL_META: Record<
  MaterialType,
  { label: string; color: string; short: string }
> = {
  wood: { label: 'Wood', color: '#d97706', short: 'Wd' },
  stone: { label: 'Stone', color: '#94a3b8', short: 'St' },
  steel: { label: 'Steel', color: '#60a5fa', short: 'Fe' },
  glass: { label: 'Glass', color: '#67e8f9', short: 'Gl' },
  goods: { label: 'Goods', color: '#fbbf24', short: 'Gd' },
  coffee: { label: 'Coffee', color: '#fb923c', short: 'Cf' },
  food: { label: 'Food', color: '#a3e635', short: 'Fd' },
};

export const INITIAL_MATERIALS: MaterialsInventory = {
  wood: 30,
  stone: 24,
  steel: 12,
  glass: 10,
  goods: 14,
  coffee: 8,
  food: 18,
};

export interface UpgradeCost {
  money: number;
  materials: Partial<MaterialsInventory>;
}

export interface CraftingRecipe {
  id: string;
  label: string;
  description: string;
  moneyCost: number;
  inputs: Partial<MaterialsInventory>;
  output: MaterialType;
  outputQty: number;
  buildingHint: BuildingType;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'timber',
    label: 'Cut Timber',
    description: 'Harvest timber & wood planks',
    moneyCost: 15,
    inputs: {},
    output: 'wood',
    outputQty: 6,
    buildingHint: BuildingType.Park,
  },
  {
    id: 'quarry',
    label: 'Quarry Stone',
    description: 'Cut structural building stone',
    moneyCost: 20,
    inputs: {},
    output: 'stone',
    outputQty: 5,
    buildingHint: BuildingType.Plaza,
  },
  {
    id: 'smelt_steel',
    label: 'Smelt Steel',
    description: 'Forge beams for high-rises',
    moneyCost: 25,
    inputs: { wood: 2, stone: 3 },
    output: 'steel',
    outputQty: 4,
    buildingHint: BuildingType.Industrial,
  },
  {
    id: 'blow_glass',
    label: 'Blow Glass',
    description: 'Clear panes for towers & shops',
    moneyCost: 25,
    inputs: { stone: 2, wood: 2 },
    output: 'glass',
    outputQty: 4,
    buildingHint: BuildingType.Tower,
  },
  {
    id: 'craft_goods',
    label: 'Craft Goods',
    description: 'Retail items sold in shops',
    moneyCost: 20,
    inputs: { wood: 2, steel: 1 },
    output: 'goods',
    outputQty: 5,
    buildingHint: BuildingType.Commercial,
  },
  {
    id: 'roast_coffee',
    label: 'Roast Coffee',
    description: 'Boosts citizen morale & cafe income',
    moneyCost: 15,
    inputs: { wood: 1, goods: 1 },
    output: 'coffee',
    outputQty: 4,
    buildingHint: BuildingType.Cafe,
  },
  {
    id: 'harvest_food',
    label: 'Harvest Crops',
    description: 'Fresh produce for food security',
    moneyCost: 12,
    inputs: {},
    output: 'food',
    outputQty: 6,
    buildingHint: BuildingType.Farm,
  },
];

export interface SimulationMetrics {
  powerSupply: number;
  powerDemand: number;
  waterSupply: number;
  waterDemand: number;
  powerRatio: number; // 0..1
  waterRatio: number; // 0..1
  cutOffBuildings: number; // buildings with no adjacent road
  smoggyHomes: number; // homes close to industry
  jammedBuildings: number; // slowed by overloaded roads
  offGridBuildings: number; // road access, but missing power or water
  happiness: number; // 0..100
  ecoScore: number;
  incomePerDay: number;
  taxIncome: number;
  popPerDay: number;
  maxPopulation: number;
  rci: {
    residential: number; // -100..100
    commercial: number;
    industrial: number;
  };
  materialRate: MaterialsInventory;
  counts: Partial<Record<BuildingType, number>>;
}

export function getLevelMultiplier(level = 1): number {
  const safe = Math.max(1, Math.min(MAX_BUILDING_LEVEL, level));
  return 1 + (safe - 1) * 0.65;
}

export function getUpgradeCost(type: BuildingType, currentLevel = 1): UpgradeCost | null {
  if (currentLevel >= MAX_BUILDING_LEVEL || type === BuildingType.None || type === BuildingType.Road) {
    return null;
  }
  const tier = currentLevel; // 1->2 or 2->3
  const baseMoney: Partial<Record<BuildingType, number>> = {
    [BuildingType.Residential]: 120,
    [BuildingType.Commercial]: 220,
    [BuildingType.Cafe]: 175,
    [BuildingType.Industrial]: 340,
    [BuildingType.Park]: 80,
    [BuildingType.Sakura]: 110,
    [BuildingType.Windmill]: 260,
    [BuildingType.Plaza]: 95,
    [BuildingType.Tower]: 450,
    [BuildingType.Farm]: 110,
    [BuildingType.School]: 250,
    [BuildingType.Hospital]: 320,
    [BuildingType.FireStation]: 210,
    [BuildingType.PoliceStation]: 230,
    [BuildingType.BusHub]: 190,
    [BuildingType.Warehouse]: 170,
    [BuildingType.WaterPlant]: 270,
  };
  const money = Math.round((baseMoney[type] ?? 150) * tier * 1.15);

  switch (type) {
    case BuildingType.Residential:
      return { money, materials: { wood: 5 * tier, stone: 4 * tier, glass: 2 * tier } };
    case BuildingType.Commercial:
      return { money, materials: { steel: 4 * tier, glass: 4 * tier, goods: 3 * tier } };
    case BuildingType.Cafe:
      return { money, materials: { wood: 4 * tier, glass: 2 * tier, coffee: 2 * tier } };
    case BuildingType.Industrial:
      return { money, materials: { stone: 6 * tier, steel: 5 * tier } };
    case BuildingType.Farm:
      return { money, materials: { wood: 4 * tier, food: 2 * tier } };
    case BuildingType.School:
      return { money, materials: { wood: 4 * tier, stone: 4 * tier, glass: 3 * tier } };
    case BuildingType.Hospital:
      return { money, materials: { stone: 5 * tier, steel: 4 * tier, glass: 4 * tier } };
    case BuildingType.FireStation:
    case BuildingType.PoliceStation:
      return { money, materials: { stone: 4 * tier, steel: 3 * tier } };
    case BuildingType.BusHub:
      return { money, materials: { steel: 4 * tier, glass: 3 * tier } };
    case BuildingType.Warehouse:
      return { money, materials: { wood: 5 * tier, steel: 4 * tier } };
    case BuildingType.WaterPlant:
      return { money, materials: { stone: 6 * tier, steel: 4 * tier } };
    case BuildingType.Park:
    case BuildingType.Sakura:
      return { money, materials: { wood: 4 * tier, stone: 2 * tier } };
    case BuildingType.Windmill:
      return { money, materials: { steel: 5 * tier, glass: 2 * tier } };
    case BuildingType.Plaza:
      return { money, materials: { stone: 5 * tier, glass: 2 * tier } };
    case BuildingType.Tower:
      return { money, materials: { stone: 8 * tier, steel: 6 * tier, glass: 5 * tier } };
    default:
      return { money, materials: { wood: 4 * tier, stone: 4 * tier } };
  }
}

export function canAffordUpgrade(
  cost: UpgradeCost | null,
  money: number,
  materials: MaterialsInventory
): boolean {
  if (!cost) return false;
  if (money < cost.money) return false;
  for (const [mat, qty] of Object.entries(cost.materials) as [MaterialType, number][]) {
    if ((materials[mat] || 0) < qty) return false;
  }
  return true;
}

export function deductMaterials(
  materials: MaterialsInventory,
  costs: Partial<MaterialsInventory>
): MaterialsInventory {
  const next = { ...materials };
  for (const [mat, qty] of Object.entries(costs) as [MaterialType, number][]) {
    next[mat] = Math.max(0, (next[mat] || 0) - qty);
  }
  return next;
}

export function canCraftRecipe(
  recipe: CraftingRecipe,
  money: number,
  materials: MaterialsInventory
): boolean {
  if (money < recipe.moneyCost) return false;
  for (const [mat, qty] of Object.entries(recipe.inputs) as [MaterialType, number][]) {
    if ((materials[mat] || 0) < qty) return false;
  }
  return true;
}

export function applyCraftingRecipe(
  recipe: CraftingRecipe,
  money: number,
  materials: MaterialsInventory
): { money: number; materials: MaterialsInventory } | null {
  if (!canCraftRecipe(recipe, money, materials)) return null;
  const nextMats = deductMaterials(materials, recipe.inputs);
  nextMats[recipe.output] = (nextMats[recipe.output] || 0) + recipe.outputQty;
  return { money: money - recipe.moneyCost, materials: nextMats };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Full Micropolis/SimCity-inspired simulation step coupling utilities,
 * tax rate (Laffer curve), RCI demand valves, happiness, and material output.
 */
export interface SimulationOptions {
  taxRates?: { residential: number; commercial: number; industrial: number };
  policies?: string[];
  unlockedTechs?: string[];
  eventIncomeMod?: number;
  eventDemandMod?: number;
  eventHappinessMod?: number;
  debt?: number;
  seasonIncomeMod?: number;
  seasonPowerMod?: number;
  seasonWaterMod?: number;
  seasonFarmMod?: number;
}

export function computeCitySimulation(
  grid: Grid,
  configs: Record<BuildingType, BuildingConfig>,
  population: number,
  taxRate: number,
  materials: MaterialsInventory,
  options?: SimulationOptions
): SimulationMetrics {
  const effectiveTaxRates = options?.taxRates ?? {
    residential: taxRate,
    commercial: taxRate,
    industrial: taxRate,
  };
  const avgTaxRate =
    (effectiveTaxRates.residential + effectiveTaxRates.commercial + effectiveTaxRates.industrial) / 3;
  const policies = options?.policies ?? [];
  const techs = options?.unlockedTechs ?? [];
  const hasFreeTransit = policies.includes('free_transit');
  const hasEcoPolicy = policies.includes('eco_standards');
  const hasRecycling = policies.includes('recycling_mandate');
  const hasSmartGrid = policies.includes('smart_grid');
  const hasAffordable = policies.includes('affordable_housing');
  const hasSolar = techs.includes('solar_roofs');
  const hasDripWater = techs.includes('drip_water');
  const hasLeanMfg = techs.includes('lean_mfg');
  const hasSmartTraffic = techs.includes('smart_traffic');
  const eventIncomeMod = options?.eventIncomeMod ?? 1.0;
  const eventDemandMod = options?.eventDemandMod ?? 0;
  const eventHappinessMod = options?.eventHappinessMod ?? 0;
  const debtService = Math.round((options?.debt ?? 0) * 0.015);

  const seasonIncomeMod = options?.seasonIncomeMod ?? 1.0;
  const seasonPowerMod = options?.seasonPowerMod ?? 1.0;
  const seasonWaterMod = options?.seasonWaterMod ?? 1.0;
  const seasonFarmMod = options?.seasonFarmMod ?? 1.0;

  const network = analyzeNetwork(grid);
  let powerSupply = 14; // Base floating-island solar reserve
  let powerDemand = 0;
  let waterSupply = 18; // Base sky-spring reserve feeding waterfall
  let waterDemand = 0;
  let ecoScore = 0;
  let baseIncome = 0;
  let popPerDay = 0;
  let resCapacity = 0;
  let commJobs = 0;
  let indJobs = 0;
  let parkBonus = 0;

  const materialRate: MaterialsInventory = {
    wood: 0,
    stone: 0,
    steel: 0,
    glass: 0,
    goods: 0,
    coffee: 0,
    food: 0,
  };
  const counts: Partial<Record<BuildingType, number>> = {};

  const flatTiles: TileData[] = grid.flat();
  const life = society(grid, population);
  baseIncome += life.tourism * 12; // visitors through the portal
  for (const tile of flatTiles) {
    const t = tile.buildingType;
    if (t === BuildingType.None) continue;
    counts[t] = (counts[t] || 0) + 1;
    const lvl = tile.level ?? 1;
    const mult = getLevelMultiplier(lvl);
    const cfg = configs[t];

    // tile.x / tile.y match the grid position
    const access = network.factor(tile.x, tile.y);
    baseIncome += cfg.incomeGen * mult * access * network.traffic(tile.x, tile.y) * synergyAt(grid, tile.x, tile.y).multiplier * (jobsAt(tile) ? life.staffing : 1);
    popPerDay += Math.round(cfg.popGen * mult * access * (isSmoggy(grid, tile.x, tile.y) ? SMOG_GROWTH : 1));
    ecoScore += (cfg.ecoScore ?? 0) * (t === BuildingType.Industrial ? 1 : lvl * 0.8 + 0.2);

    switch (t) {
      case BuildingType.Residential:
        powerDemand += 2 * lvl;
        waterDemand += 2 * lvl;
        resCapacity += Math.round(50 * mult);
        break;
      case BuildingType.Commercial:
        powerDemand += 4 * lvl;
        waterDemand += 2 * lvl;
        commJobs += Math.round(28 * mult);
        materialRate.goods += Math.round(1 * mult);
        break;
      case BuildingType.Cafe:
        powerDemand += 2 * lvl;
        waterDemand += 2 * lvl;
        commJobs += Math.round(14 * mult);
        parkBonus += 3 * lvl;
        materialRate.coffee += Math.round(1 * mult);
        break;
      case BuildingType.Industrial:
        powerDemand += 6 * lvl;
        waterDemand += 4 * lvl;
        indJobs += Math.round(36 * mult);
        materialRate.steel += Math.round(1.5 * mult);
        materialRate.stone += Math.round(1.5 * mult);
        materialRate.glass += Math.round(0.8 * mult);
        break;
      case BuildingType.Park:
        waterDemand += 1;
        parkBonus += 4 * lvl;
        materialRate.wood += Math.round(1.2 * mult);
        break;
      case BuildingType.Sakura:
        waterDemand += 1;
        parkBonus += 6 * lvl;
        materialRate.wood += Math.round(1.5 * mult);
        break;
      case BuildingType.Windmill:
        powerSupply += Math.round(14 * mult);
        break;
      case BuildingType.Plaza:
        waterSupply += Math.round(16 * mult);
        parkBonus += 3 * lvl;
        materialRate.stone += Math.round(0.8 * mult);
        break;
      case BuildingType.Tower:
        powerDemand += 3;
        waterDemand += 1;
        parkBonus += 9 * lvl;
        commJobs += Math.round(16 * mult);
        break;
      case BuildingType.Farm:
        waterDemand += 2 * lvl;
        indJobs += Math.round(10 * mult);
        materialRate.food += Math.max(1, Math.round(2.5 * mult * seasonFarmMod));
        materialRate.wood += Math.round(0.6 * mult);
        break;
      case BuildingType.School:
        powerDemand += 2 * lvl;
        waterDemand += 1 * lvl;
        commJobs += Math.round(12 * mult);
        parkBonus += 4 * lvl;
        break;
      case BuildingType.Hospital:
        powerDemand += 4 * lvl;
        waterDemand += 3 * lvl;
        commJobs += Math.round(18 * mult);
        parkBonus += 5 * lvl;
        break;
      case BuildingType.FireStation:
      case BuildingType.PoliceStation:
        powerDemand += 2 * lvl;
        waterDemand += 1 * lvl;
        commJobs += Math.round(10 * mult);
        parkBonus += 3 * lvl;
        break;
      case BuildingType.BusHub:
        powerDemand += 3 * lvl;
        commJobs += Math.round(10 * mult);
        parkBonus += 3 * lvl;
        break;
      case BuildingType.Warehouse:
        powerDemand += 2 * lvl;
        indJobs += Math.round(14 * mult);
        materialRate.goods += Math.round(0.8 * mult);
        break;
      case BuildingType.WaterPlant:
        powerDemand += 4 * lvl;
        waterSupply += Math.round(24 * mult);
        indJobs += Math.round(10 * mult);
        break;
      default:
        break;
    }

    // Apply real encyclopedia asset simulation bonuses/deltas when a specific sub-group asset is built
    if (tile.assetId) {
      const asset = getAssetById(tile.assetId);
      if (asset) {
        // Adjust ecoScore from asset pollution (negative pollution = purifier/carbon capture)
        if (asset.pollution < 0) {
          ecoScore += Math.min(18, Math.abs(asset.pollution) * 0.65);
          parkBonus += Math.min(8, Math.abs(asset.pollution) * 0.25);
        } else if (asset.pollution > 8) {
          ecoScore -= Math.min(14, (asset.pollution - 6) * 0.35);
        }
        // Apply category-specific capacity deltas on top of base tile type
        if (asset.category === 'energy') {
          const mw = Math.max(0, Math.round(asset.capacity * 0.5));
          powerSupply += mw;
        } else if (asset.category === 'water') {
          waterSupply += Math.max(0, Math.round(asset.capacity * 0.04));
        } else if (asset.category === 'sewage' || asset.category === 'waste' || asset.category === 'environmental') {
          ecoScore += Math.max(1, Math.round(asset.tier * 1.4));
          parkBonus += asset.category === 'environmental' ? asset.tier * 1.6 : asset.tier * 0.5;
        } else if (asset.category === 'culture') {
          parkBonus += Math.round(asset.tier * 2.4);
          baseIncome += Math.round(asset.tier * 8);
        } else if (asset.category === 'telecom' || asset.category === 'regional') {
          commJobs += Math.round(asset.tier * 12);
          baseIncome += Math.round(asset.tier * 12);
        } else if (asset.category === 'industrial') {
          indJobs += Math.round(asset.tier * 10);
          materialRate.goods += Math.max(0, Math.floor(asset.tier / 2));
        }
        // Upkeep & safety effect
        baseIncome -= Math.round(asset.upkeep * 0.08);
      }
    }
  }

  powerDemand = Math.round(powerDemand * seasonPowerMod);
  waterDemand = Math.round(waterDemand * seasonWaterMod);

  if (hasSmartGrid) {
    powerSupply = Math.round(powerSupply * 1.14);
    waterSupply = Math.round(waterSupply * 1.14);
  }
  if (hasSolar) powerSupply = Math.round(powerSupply * 1.25);
  if (hasDripWater) waterDemand = Math.max(1, Math.round(waterDemand * 0.8));

  if (hasRecycling) {
    materialRate.wood += 1;
    materialRate.stone += 1;
    materialRate.steel += 1;
  }
  if (hasLeanMfg) {
    materialRate.wood = Math.round(materialRate.wood * 1.3);
    materialRate.stone = Math.round(materialRate.stone * 1.3);
    materialRate.steel = Math.round(materialRate.steel * 1.3);
    materialRate.glass = Math.round(materialRate.glass * 1.3);
    materialRate.goods = Math.round(materialRate.goods * 1.3);
    materialRate.coffee = Math.round(materialRate.coffee * 1.3);
    materialRate.food = Math.round(materialRate.food * 1.3);
  }

  const powerRatio = powerDemand === 0 ? 1 : clamp(powerSupply / powerDemand, 0, 1);
  const waterRatio = waterDemand === 0 ? 1 : clamp(waterSupply / waterDemand, 0, 1);

  // Tax Laffer curve: sweet spot ~7–9%; high taxes hurt demand & happiness
  const taxHappinessDelta = (8 - avgTaxRate) * 2.8;
  const coffeeMorale = materials.coffee > 0 ? Math.min(8, materials.coffee * 0.4) : -2;
  const utilityFactor = (powerRatio * 0.55 + waterRatio * 0.45) * 32 - 32; // 0 when full, -32 when blackout
  const ecoDelta = clamp(ecoScore * 1.4, -18, 16);
  const policyHappy = (hasFreeTransit ? 8 : 0) + (hasEcoPolicy ? 4 : 0) + (hasAffordable ? 4 : 0);

  const happiness = Math.round(
    clamp(
      56 + parkBonus + taxHappinessDelta + coffeeMorale + utilityFactor + ecoDelta + policyHappy + eventHappinessMod + life.mood,
      10,
      100
    )
  );

  // Micropolis-style RCI demand valves (-100..+100)
  const totalJobs = commJobs + indJobs;
  const happinessBoost = (happiness - 50) * 0.65;
  const rRaw =
    (totalJobs - population * 0.85) * 0.65 +
    happinessBoost -
    (effectiveTaxRates.residential - 8) * 7.5 +
    (hasAffordable ? 14 : 0) +
    eventDemandMod;
  const cRaw =
    (population * 0.55 - commJobs * 0.7 + (materials.goods > 5 ? 16 : -10)) +
    happinessBoost * 0.5 -
    (effectiveTaxRates.commercial - 8) * 6.8 +
    (hasSmartTraffic ? 8 : 0) +
    eventDemandMod;
  const iRaw =
    (population * 0.45 - indJobs * 0.65 + (materials.steel < 10 ? 20 : 0)) -
    (effectiveTaxRates.industrial - 8) * 5.8 -
    (hasEcoPolicy ? 6 : 0) +
    eventDemandMod;

  // Dynamic tax revenue scales with population, happiness, policies, tech, and utility efficiency
  const eff = 0.45 + 0.55 * (powerRatio * 0.5 + waterRatio * 0.5);
  const resTaxFactor = hasAffordable ? 0.85 : 1.0;
  const taxIncome = Math.round(
    population * ((effectiveTaxRates.residential * resTaxFactor) / 100) * 1.8 * (0.65 + happiness / 200) * eff
  );
  const goodsBonus =
    materials.goods > 0 && (counts[BuildingType.Commercial] || 0) > 0
      ? Math.min(45, (counts[BuildingType.Commercial] || 0) * 6)
      : 0;
  const policyCost =
    (hasFreeTransit ? 24 : 0) +
    (hasEcoPolicy ? 14 : 0) +
    (hasRecycling ? 18 : 0) +
    (hasSmartGrid ? 22 : 0) +
    (hasAffordable ? 16 : 0) +
    (policies.includes('safety_lighting') ? 15 : 0);
  const commBonus = hasSmartTraffic ? Math.round((counts[BuildingType.Commercial] || 0) * 6) : 0;
  const indPenalty = hasEcoPolicy ? Math.round((counts[BuildingType.Industrial] || 0) * 5) : 0;

  const grossIncome = Math.round((baseIncome * eff + commBonus - indPenalty) * eventIncomeMod * seasonIncomeMod) + taxIncome + goodsBonus;
  const incomePerDay = grossIncome - policyCost - debtService;

  return {
    powerSupply,
    powerDemand,
    waterSupply,
    waterDemand,
    powerRatio,
    waterRatio,
    cutOffBuildings: network.cutOff,
    jammedBuildings: network.jammed,
    smoggyHomes: countSmoggy(grid),
    offGridBuildings: network.offGrid,
    happiness,
    ecoScore: Math.round(ecoScore),
    incomePerDay,
    taxIncome,
    popPerDay,
    maxPopulation: resCapacity,
    rci: {
      residential: Math.round(clamp(rRaw, -100, 100)),
      commercial: Math.round(clamp(cRaw, -100, 100)),
      industrial: Math.round(clamp(iRaw, -100, 100)),
    },
    materialRate,
    counts,
  };
}

export function getBuildingInteriorRole(type: BuildingType): {
  title: string;
  subtitle: string;
  actionLabel: string;
  harvestMaterial: MaterialType;
  harvestQty: number;
  chatter: string[];
} {
  switch (type) {
    case BuildingType.Commercial:
      return {
        title: 'Market Shop',
        subtitle: 'Bustling retail floor & checkout',
        actionLabel: 'Pack Retail Goods',
        harvestMaterial: 'goods',
        harvestQty: 3,
        chatter: ['Love the skyline view!', 'Fresh goods just arrived.', 'Business is booming today!'],
      };
    case BuildingType.Cafe:
      return {
        title: 'Skyline Cafe',
        subtitle: 'Artisan espresso bar & lounge',
        actionLabel: 'Brew Artisan Coffee',
        harvestMaterial: 'coffee',
        harvestQty: 3,
        chatter: ['Best latte above the clouds!', 'This jazz playlist is pure magic.', 'Care for a warm croissant?'],
      };
    case BuildingType.Industrial:
      return {
        title: 'Foundry Works',
        subtitle: 'Smelter floor & assembly line',
        actionLabel: 'Forge Steel Beams',
        harvestMaterial: 'steel',
        harvestQty: 3,
        chatter: ['Furnace running clean & hot!', 'New steel shipment ready.', 'Keep those upgrades rolling!'],
      };
    case BuildingType.Residential:
      return {
        title: 'Cozy Home',
        subtitle: 'Warm living room & study',
        actionLabel: 'Gather Craft Supplies',
        harvestMaterial: 'wood',
        harvestQty: 3,
        chatter: ['Such a peaceful neighborhood.', 'The aurora looks magical tonight!', 'Happy to live in SkyMetropolis.'],
      };
    case BuildingType.Sakura:
      return {
        title: 'Sakura Shrine',
        subtitle: 'Blossom garden & lantern path',
        actionLabel: 'Gather Blossom Timber',
        harvestMaterial: 'wood',
        harvestQty: 4,
        chatter: ['Listen to the breeze in the petals.', 'Peaceful place for afternoon tea.', 'Eco score keeps climbing!'],
      };
    case BuildingType.Park:
      return {
        title: 'Pine Park',
        subtitle: 'Woodland clearing & fountain',
        actionLabel: 'Collect Timber',
        harvestMaterial: 'wood',
        harvestQty: 3,
        chatter: ['Fresh air feels wonderful!', 'The kids love this fountain.', 'Green cities are happy cities.'],
      };
    case BuildingType.Plaza:
      return {
        title: 'Pond Courtyard',
        subtitle: 'Spring water reserve & footbridge',
        actionLabel: 'Quarry River Stone',
        harvestMaterial: 'stone',
        harvestQty: 3,
        chatter: ['Crystal-clear sky spring water!', 'Watch the ripples under the bridge.', 'Water pressure looks great.'],
      };
    case BuildingType.Windmill:
      return {
        title: 'Wind Turbine Hub',
        subtitle: 'Clean energy control deck',
        actionLabel: 'Salvage Glass Cells',
        harvestMaterial: 'glass',
        harvestQty: 2,
        chatter: ['Turbines spinning at peak output!', 'Zero emissions up here.', 'Strong tailwind today!'],
      };
    case BuildingType.Tower:
      return {
        title: 'Grand Clock Tower',
        subtitle: 'Bell chamber & golden gearwork',
        actionLabel: 'Craft Fine Glass',
        harvestMaterial: 'glass',
        harvestQty: 4,
        chatter: ['Right on the chime!', 'You can see every cloud from up here.', 'City morale is shining bright!'],
      };
    case BuildingType.Farm:
      return {
        title: 'Sky Meadow Farm',
        subtitle: 'Barn, silo & terraced crop beds',
        actionLabel: 'Harvest Fresh Crops',
        harvestMaterial: 'food',
        harvestQty: 4,
        chatter: ['Golden wheat looks plump this season!', 'Plenty of food for the market.', 'Rain keeps the irrigation brimming.'],
      };
    case BuildingType.School:
      return {
        title: 'Sky Academy',
        subtitle: 'Classrooms, library & bell tower',
        actionLabel: 'Gather Timber Supplies',
        harvestMaterial: 'wood',
        harvestQty: 3,
        chatter: ['Science fair is tomorrow!', 'Higher skills raise city wages.', 'Love our sunlit study hall!'],
      };
    case BuildingType.Hospital:
      return {
        title: 'Aurora Medical Center',
        subtitle: 'Emergency wing & rooftop helipad',
        actionLabel: 'Restock Lab Glass',
        harvestMaterial: 'glass',
        harvestQty: 3,
        chatter: ['Health coverage is looking strong!', 'Air quality keeps visits low.', 'Helipad clear for sky rescues.'],
      };
    case BuildingType.FireStation:
      return {
        title: 'Central Firehouse',
        subtitle: 'Engine bay & watchtower',
        actionLabel: 'Maintain Hose Stone',
        harvestMaterial: 'stone',
        harvestQty: 3,
        chatter: ['Engines inspected and ready!', 'Road access keeps response fast.', 'Zero flare-ups on our shift!'],
      };
    case BuildingType.PoliceStation:
      return {
        title: 'Skyward Precinct',
        subtitle: 'Patrol dispatch & safety desk',
        actionLabel: 'Collect Steel Equipment',
        harvestMaterial: 'steel',
        harvestQty: 2,
        chatter: ['Neighborhoods are calm tonight.', 'LED streetlamps help a lot!', 'Community patrol heading out.'],
      };
    case BuildingType.BusHub:
      return {
        title: 'Sky Transit Terminal',
        subtitle: 'Electric shuttle bay & timetable',
        actionLabel: 'Salvage Transit Steel',
        harvestMaterial: 'steel',
        harvestQty: 3,
        chatter: ['Next shuttle departs in 2 minutes!', 'Buses cut avenue congestion fast.', 'Free transit keeps commuters smiling!'],
      };
    case BuildingType.Warehouse:
      return {
        title: 'Horizon Depot',
        subtitle: 'Freight loading bay & crate yard',
        actionLabel: 'Sort Trade Goods',
        harvestMaterial: 'goods',
        harvestQty: 4,
        chatter: ['Extra warehouse racks unlocked!', 'Market trade volume expanded.', 'Forklifts humming non-stop!'],
      };
    case BuildingType.WaterPlant:
      return {
        title: 'Sky Treatment Plant',
        subtitle: 'Aeration basins & sewage recycling',
        actionLabel: 'Reclaim Clean Stone',
        harvestMaterial: 'stone',
        harvestQty: 3,
        chatter: ['Crystal clean outflow guaranteed!', 'Zero stormwater overflow today.', 'Pressure steady across all wards.'],
      };
    default:
      return {
        title: 'City Site',
        subtitle: 'Interactive district view',
        actionLabel: 'Collect Materials',
        harvestMaterial: 'stone',
        harvestQty: 2,
        chatter: ['Great day in the sky city!'],
      };
  }
}
