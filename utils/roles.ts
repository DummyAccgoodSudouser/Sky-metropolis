import { BuildingType as B, TileData } from '../types';
import { ENCYCLOPEDIA_ASSETS, getAssetById } from './infrastructureEncyclopedia';

export type Need = 'school' | 'health' | 'police' | 'fire' | 'leisure' | 'water' | 'power' | 'sanitation' | 'civic' | 'connect' | 'transit';
export interface Role { needs: Need[]; reach: number; homes: number; jobs: number; tourism: number; noCars: boolean }

const JOBS: Partial<Record<B, number>> = { [B.Commercial]: 30, [B.Cafe]: 15, [B.Industrial]: 40, [B.Farm]: 20, [B.Warehouse]: 20 };
const BY_TYPE: Partial<Record<B, Need>> = {
  [B.School]: 'school', [B.Hospital]: 'health', [B.PoliceStation]: 'police', [B.FireStation]: 'fire', [B.Park]: 'leisure',
  [B.Sakura]: 'leisure', [B.Plaza]: 'leisure', [B.WaterPlant]: 'water', [B.Windmill]: 'power', [B.BusHub]: 'transit',
};
const BY_CATEGORY: Record<string, Need[]> = {
  healthcare: ['health'], education: ['school'], government: ['civic'], culture: ['leisure'], environmental: ['leisure'],
  energy: ['power'], water: ['water'], sewage: ['sanitation'], waste: ['sanitation'], telecom: ['connect'],
};
// Sub-groups that differ from their category
const BY_GROUP: Record<string, Need[]> = {
  'emergency|Disaster': ['fire', 'police'], 'government|Justice': ['police', 'civic'], 'telecom|Autonomous': ['transit'],
  'regional|Rail': ['transit'], 'regional|Energy': ['power'], 'regional|Waste': ['sanitation'],
};
const TOURISM = ['regional|Rail', 'regional|Aviation', 'regional|Aerospace', 'transport|Aviation', 'culture|Tourism', 'culture|Heritage', 'culture|Culture'];

const median = (category: string) => {
  const list = ENCYCLOPEDIA_ASSETS.filter(a => a.category === category).map(a => a.capacity).sort((a, b) => a - b);
  return list[Math.floor(list.length / 2)] || 1;
};
const medians = new Map<string, number>();

export function roleOf(tile: Pick<TileData, 'buildingType' | 'assetId'>): Role {
  const type = tile.buildingType;
  const asset = getAssetById(tile.assetId);
  const basic = BY_TYPE[type];
  if (!asset) return { needs: basic ? [basic] : [], reach: 14, homes: 12, jobs: JOBS[type] ?? 0, tourism: 0, noCars: false };
  const key = `${asset.category}|${asset.subGroup}`;
  if (!medians.has(asset.category)) medians.set(asset.category, median(asset.category));
  const size = Math.sqrt(asset.capacity / medians.get(asset.category)!) || 1;
  const needs = BY_GROUP[key]
    ?? (asset.category === 'emergency' ? [type === B.PoliceStation ? 'police' : 'fire'] as Need[]
      : asset.category === 'transport' ? (type === B.Road ? [] : ['transit'] as Need[])
      : BY_CATEGORY[asset.category] ?? []);
  return {
    needs,
    reach: 4 + asset.coverageRadius * 2,
    homes: Math.max(3, Math.min(40, Math.round(12 * size))),
    jobs: Math.round((JOBS[type] ?? 0) * (0.7 + asset.tier * 0.3)),
    tourism: TOURISM.includes(key) ? asset.tier : 0,
    noCars: type === B.Road && /pedestrian|cycle|bicycle|bus-only|shared-space/i.test(asset.name),
  };
}
