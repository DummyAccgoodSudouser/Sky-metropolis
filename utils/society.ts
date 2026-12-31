import { BuildingType as B, CityIncident, Grid } from '../types';
import { Cell, portalCell } from './portal';
import { Need, roleOf } from './roles';

const CORE: Need[] = ['school', 'health', 'police', 'fire', 'leisure'];
const EXTRA: Need[] = ['water', 'power', 'sanitation', 'civic', 'connect'];
const CREW: Record<CityIncident['type'], Need[]> = {
  fire: ['fire'], flu_wave: ['health'], traffic_jam: ['police'],
  water_main: ['water'], storm_drain: ['sanitation', 'water'], power_surge: ['power'],
};
const id = (c: Cell) => `${c.x},${c.y}`;

/** Shortest road route from a building to every tile it can reach, nearest first. */
export function routes(grid: Grid, start: Cell, reach: number): Cell[][] {
  const queue: Cell[][] = [[{ x: start.x, y: start.y }]];
  const seen = new Set([`${start.x},${start.y}`]);
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i];
    const { x, y } = path[path.length - 1];
    if (path.length > reach || (i && grid[y][x].buildingType !== B.Road)) continue;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const t = grid[ny]?.[nx];
      if (!t || seen.has(`${nx},${ny}`) || (!i && t.buildingType !== B.Road)) continue;
      seen.add(`${nx},${ny}`);
      queue.push([...path, { x: nx, y: ny }]);
    }
  }
  return queue.slice(1);
}

// The road searches. They depend only on what is built where.
function analyse(grid: Grid) {
  const tiles = grid.flat();
  const homes = tiles.filter(t => t.buildingType === B.Residential);
  const isHome = new Set(homes.map(id));
  const served = new Map<Need, Set<string>>([...CORE, ...EXTRA, 'transit' as Need].map(n => [n, new Set<string>()]));
  let jobs = 0;
  const visitorsAt = new Map<string, number>();
  for (const t of tiles) {
    if (t.buildingType === B.None) continue;
    const role = roleOf(t);
    jobs += role.jobs;
    if (role.tourism) visitorsAt.set(id(t), role.tourism);
    if (!role.needs.length || !homes.length) continue;
    const near = routes(grid, t, role.reach).map(p => id(p[p.length - 1])).filter(k => isHome.has(k));
    // Each provider has room for a limited number of homes, nearest first
    for (const need of role.needs) near.filter(k => !served.get(need)!.has(k)).slice(0, role.homes).forEach(k => served.get(need)!.add(k));
  }
  const workplaces = new Map<string, number>();
  const commutes: { path: Cell[]; bus: boolean }[] = [];
  homes.forEach((home, i) => {
    const work = routes(grid, home, 14).filter(p => { const e = p[p.length - 1]; return roleOf(grid[e.y][e.x]).jobs > 0; });
    work.forEach(p => { const e = p[p.length - 1]; workplaces.set(id(e), roleOf(grid[e.y][e.x]).jobs); });
    const mine = work[i % (work.length || 1)];
    if (!mine) return;
    const path = mine.slice(1, -1);
    commutes.push({ path, bus: served.get('transit')!.has(id(home)) || path.some(c => roleOf(grid[c.y][c.x]).noCars) });
  });
  const share = (n: Need) => homes.length ? served.get(n)!.size / homes.length : 0;
  const coverage = Object.fromEntries([...CORE, ...EXTRA].map(n => [n, share(n)])) as Record<Need, number>;
  const reachable = [...workplaces.values()].reduce((a, b) => a + b, 0);
  const gate = portalCell(grid);
  const open = grid[gate.y][gate.x].buildingType === B.Road && visitorsAt.size;
  const tourism = open ? routes(grid, gate, 99).reduce((n, p) => n + (visitorsAt.get(id(p[p.length - 1])) ?? 0), 0) : 0;
  const missing = CORE.find(n => !served.get(n)!.size);
  return { homes: homes.length, jobs, reachable, coverage, commutes, tourism, missing };
}

// Reused until a building changes; wear and population changes don't need a new search.
const layouts = new Map<string, ReturnType<typeof analyse>>();
function layoutOf(grid: Grid) {
  const key = grid.length + grid.flat().map(t => `${t.buildingType}:${t.assetId ?? ''}`).join();
  let found = layouts.get(key);
  if (!found) {
    if (layouts.size >= 4) layouts.delete(layouts.keys().next().value!);
    layouts.set(key, (found = analyse(grid)));
  }
  return found;
}

export function society(grid: Grid, population: number) {
  const { homes, jobs, reachable, coverage, commutes, tourism, missing } = layoutOf(grid);
  const workers = Math.round(population * 0.5);
  const staffing = jobs ? Math.min(1, workers / jobs) : 1;
  const unemployed = workers ? Math.max(0, workers - reachable) / workers : 0;
  const mood = homes
    ? Math.round(CORE.reduce((n, k) => n + coverage[k], 0) * 3 + EXTRA.reduce((n, k) => n + coverage[k], 0)) - 5 - Math.round(unemployed * 10) : 0;
  const advice = !homes ? ''
    : unemployed > 0.25 ? 'Families need work: link homes by road to shops, factories or farms.'
    : staffing < 0.6 ? 'Workplaces are short of staff and earning less. Build more homes.'
    : missing ? `No ${missing} service reaches any home by road.` : '';
  return { staffing, mood, commutes, advice, coverage, jobs, workers, tourism };
}

/** The road route a crew takes to an alert, if a matching building can reach it. */
export function responsePath(grid: Grid, inc: CityIncident): Cell[] | undefined {
  for (const t of grid.flat()) {
    if (!roleOf(t).needs.some(n => CREW[inc.type].includes(n))) continue;
    if (t.x === inc.x && t.y === inc.y) return [t, t];
    const hit = routes(grid, t, 30).find(p => p[p.length - 1].x === inc.x && p[p.length - 1].y === inc.y);
    if (hit) return hit;
  }
}

export const jobsAt = (t: Grid[number][number]) => roleOf(t).jobs;
