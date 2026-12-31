import { BuildingType as B, Grid } from '../types';

export type Cell = { x: number; y: number };
export const portalCell = (grid: Grid): Cell => ({ x: 0, y: Math.floor(grid.length / 2) });

/** Lays road from the portal east until it meets a road or a building. */
export function paveToPortal(grid: Grid): Grid {
  const { y } = portalCell(grid);
  const next = grid.map(r => [...r]);
  for (let x = 0; x < next.length && next[y][x].buildingType === B.None; x++)
    next[y][x] = { ...next[y][x], buildingType: B.Road, condition: 100 };
  return next;
}

/** A road path from the portal to every home it can reach. */
export function homePaths(grid: Grid): Cell[][] {
  const start = portalCell(grid);
  if (grid[start.y][start.x].buildingType !== B.Road) return [];
  const queue: Cell[][] = [[start]];
  const seen = new Set([`${start.x},${start.y}`]);
  const homes: Cell[][] = [];
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i];
    const { x, y } = path[path.length - 1];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const t = grid[ny]?.[nx];
      const key = `${nx},${ny}`;
      if (!t || seen.has(key)) continue;
      seen.add(key);
      if (t.buildingType === B.Road) queue.push([...path, { x: nx, y: ny }]);
      else if (t.buildingType === B.Residential) homes.push([...path, { x: nx, y: ny }]);
    }
  }
  return homes;
}

/** People arriving (positive) or leaving (negative) in one day. */
export function migration(grid: Grid, popPerDay: number, happiness: number, population: number, capacity: number): number {
  if (happiness < 30) return -Math.ceil(population * 0.03);
  if (!homePaths(grid).length) return 0;
  const pull = Math.min(1.5, (happiness - 30) / 30);
  return Math.max(0, Math.min(Math.round(popPerDay * pull), capacity - population));
}

/** For imported maps: clears a street from the portal until it meets a road. */
export function connectPortal(grid: Grid): Grid {
  const { y } = portalCell(grid);
  const next = grid.map(r => [...r]);
  if (!next.some(row => row.some(t => t.buildingType === B.Road))) return paveToPortal(grid);
  const column = (x: number) => next.findIndex(row => row[x].buildingType === B.Road);
  let x = 0;
  for (; x < next.length && next[y][x].buildingType !== B.Road; x++) {
    next[y][x] = { x, y, buildingType: B.Road, condition: 100 };
    // turn towards a road in this column if there is one
    const target = column(x) === y ? next.findIndex((row, i) => i !== y && row[x].buildingType === B.Road) : column(x);
    if (target >= 0) {
      for (let i = y; i !== target; i += Math.sign(target - y))
        next[i][x] = { x, y: i, buildingType: B.Road, condition: 100 };
      break;
    }
  }
  return next;
}
