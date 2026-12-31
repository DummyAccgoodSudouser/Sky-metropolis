import { BuildingType as B, Grid } from '../types';

/** Background people and cars: more and bigger buildings mean busier streets, up to a limit. */
export function streetLife(grid: Grid, population: number) {
  if (population <= 0) return { walkers: 0, cars: 0 };
  const size = grid.flat().reduce((n, t) => t.buildingType === B.None || t.buildingType === B.Road
    ? n : n + 1 + 0.5 * (Math.max(t.level ?? 1, t.infraTier ?? 1) - 1), 0);
  return { walkers: Math.min(30, Math.ceil(size / 2)), cars: Math.min(14, Math.ceil(size / 5)) };
}
