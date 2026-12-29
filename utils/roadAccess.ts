import { BuildingType, Grid, TileData } from '../types';
import { getAssetById } from './infrastructureEncyclopedia';

/** Open spaces work without roads or utilities. */
const EXEMPT = new Set<BuildingType>([
  BuildingType.None, BuildingType.Road, BuildingType.Park,
  BuildingType.Sakura, BuildingType.Plaza,
]);

/** Share of income and population still produced. */
export const CUT_OFF_OUTPUT = 0.4; // no road
export const OFF_GRID_OUTPUT = 0.7; // road, but no power or water link

const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const isPower = (t: TileData) =>
  t.buildingType === BuildingType.Windmill ||
  (!!t.assetId && getAssetById(t.assetId)?.category === 'energy');
const isWater = (t: TileData) =>
  t.buildingType === BuildingType.WaterPlant || t.buildingType === BuildingType.Plaza ||
  (!!t.assetId && getAssetById(t.assetId)?.category === 'water');

/**
 * Power and water travel along connected roads. A road network is served if a
 * source sits beside it. The island's starting reserve feeds the largest network.
 */
export function analyzeNetwork(grid: Grid) {
  const id = new Map<string, number>();
  const size: number[] = [];
  const power = new Set<number>();
  const water = new Set<number>();
  const isRoad = (x: number, y: number) => grid[y]?.[x]?.buildingType === BuildingType.Road;

  grid.forEach((row, y) => row.forEach((_, x) => {
    if (!isRoad(x, y) || id.has(`${x},${y}`)) return;
    const n = size.length;
    const queue = [[x, y]];
    id.set(`${x},${y}`, n);
    for (let i = 0; i < queue.length; i++) {
      const [cx, cy] = queue[i];
      for (const [dx, dy] of NEXT) {
        const nx = cx + dx, ny = cy + dy;
        const t = grid[ny]?.[nx];
        if (!t) continue;
        if (isPower(t)) power.add(n);
        if (isWater(t)) water.add(n);
        if (isRoad(nx, ny) && !id.has(`${nx},${ny}`)) {
          id.set(`${nx},${ny}`, n);
          queue.push([nx, ny]);
        }
      }
    }
    size.push(queue.length);
  }));

  if (size.length) {
    const main = size.indexOf(Math.max(...size));
    power.add(main);
    water.add(main);
  }

  const factor = (x: number, y: number): number => {
    if (EXEMPT.has(grid[y][x].buildingType)) return 1;
    const nets = NEXT.filter(([dx, dy]) => isRoad(x + dx, y + dy))
      .map(([dx, dy]) => id.get(`${x + dx},${y + dy}`)!);
    if (!nets.length) return CUT_OFF_OUTPUT;
    return nets.some(n => power.has(n)) && nets.some(n => water.has(n)) ? 1 : OFF_GRID_OUTPUT;
  };

  let cutOff = 0;
  let offGrid = 0;
  grid.forEach((row, y) => row.forEach((_, x) => {
    const f = factor(x, y);
    if (f === CUT_OFF_OUTPUT) cutOff++;
    else if (f === OFF_GRID_OUTPUT) offGrid++;
  }));

  // Traffic: BPR delay = 1 + 0.15 (volume / capacity)^4, per road network.
  const capacity = size.map(() => 0);
  const users = size.map(() => new Set<string>());
  id.forEach((n, key) => {
    const [x, y] = key.split(',').map(Number);
    const asset = grid[y][x].assetId ? getAssetById(grid[y][x].assetId!) : undefined;
    capacity[n] += asset?.roadCapacity ?? (asset ? Number(asset.tier) || 2 : 2); // bigger roads carry more
    for (const [dx, dy] of NEXT) {
      const t = grid[y + dy]?.[x + dx];
      if (t && !EXEMPT.has(t.buildingType)) users[n].add(`${x + dx},${y + dy}`);
    }
  });
  const speed = size.map((_, n) => Math.max(0.6, 1 / (1 + 0.15 * (users[n].size / capacity[n]) ** 4)));
  const traffic = (x: number, y: number): number => {
    let best = 0;
    users.forEach((u, n) => { if (u.has(`${x},${y}`)) best = Math.max(best, speed[n]); });
    return best || 1;
  };
  let jammed = 0;
  users.forEach((u, n) => { if (speed[n] < 0.85) jammed += u.size; });

  return { factor, cutOff, offGrid, traffic, jammed };
}

/** Homes within 2 tiles of industry attract fewer residents. */
export const SMOG_GROWTH = 0.7;

export function isSmoggy(grid: Grid, x: number, y: number): boolean {
  if (grid[y][x].buildingType !== BuildingType.Residential) return false;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++)
      if (grid[y + dy]?.[x + dx]?.buildingType === BuildingType.Industrial) return true;
  return false;
}

export const countSmoggy = (grid: Grid): number =>
  grid.reduce((n, row, y) => n + row.filter((_, x) => isSmoggy(grid, x, y)).length, 0);

/** What a building is missing. City-wide shortages hit a matching share of buildings. */
export function problemAt(grid: Grid, network: ReturnType<typeof analyzeNetwork>, x: number, y: number,
  power: number, water: number): 'road' | 'power' | 'water' | null {
  const type = grid[y][x].buildingType;
  if (EXEMPT.has(type) || type === BuildingType.Windmill || type === BuildingType.WaterPlant) return null;
  const f = network.factor(x, y);
  if (f === CUT_OFF_OUTPUT) return 'road';
  if (f === OFF_GRID_OUTPUT) return 'power';
  const share = (((x * 37 + y * 61) % 100) + 0.5) / 100;
  if (share < 1 - power) return 'power';
  return share < 1 - water ? 'water' : null;
}
