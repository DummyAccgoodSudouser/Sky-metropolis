import { BuildingType as B, Grid } from '../types';

export const CELL_METRES = 30;
type Point = { lat: number; lon: number };
export type OsmElement = { tags?: Record<string, string>; geometry?: Point[] };

const M_PER_DEG = 111_320;

/** Overpass query for the square covered by the game grid. */
export function buildQuery(lat: number, lon: number, size: number): string {
  const dLat = (size * CELL_METRES) / 2 / M_PER_DEG;
  const dLon = dLat / Math.cos((lat * Math.PI) / 180);
  const box = `(${lat - dLat},${lon - dLon},${lat + dLat},${lon + dLon})`;
  return `[out:json][timeout:25];(way["building"]${box};way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)$"]${box};way["leisure"~"park|garden"]${box};way["landuse"~"grass|forest|recreation_ground"]${box};);out geom;`;
}

function buildingType(t: Record<string, string>): B {
  const kind = `${t.building} ${t.amenity ?? ''} ${t.shop ? 'retail' : ''} ${t.office ? 'office' : ''}`;
  if (/hospital|clinic/.test(kind)) return B.Hospital;
  if (/school|university|college/.test(kind)) return B.School;
  if (/fire_station/.test(kind)) return B.FireStation;
  if (/police/.test(kind)) return B.PoliceStation;
  if (/cafe|restaurant/.test(kind)) return B.Cafe;
  if (/warehouse/.test(kind)) return B.Warehouse;
  if (/industrial/.test(kind)) return B.Industrial;
  if (/commercial|retail|office|hotel/.test(kind)) return B.Commercial;
  return Number(t['building:levels']) >= 12 ? B.Tower : B.Residential;
}

/** Turns map shapes into a size × size grid, north at the top. */
export function rasterize(elements: OsmElement[], lat: number, lon: number, size: number): Grid {
  const grid: Grid = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => ({ x, y, buildingType: B.None })));
  const lonScale = M_PER_DEG * Math.cos((lat * Math.PI) / 180);
  const toCell = (p: Point): [number, number] => [
    ((p.lon - lon) * lonScale) / CELL_METRES + size / 2,
    ((lat - p.lat) * M_PER_DEG) / CELL_METRES + size / 2,
  ];
  const put = (x: number, y: number, type: B) => {
    const tile = grid[Math.floor(y)]?.[Math.floor(x)];
    if (tile && tile.buildingType === B.None) tile.buildingType = type;
  };
  const inside = (x: number, y: number, ring: [number, number][]) =>
    ring.reduce((hit, [ax, ay], i) => {
      const [bx, by] = ring[(i + 1) % ring.length];
      return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit;
    }, false);
  const fill = (ring: [number, number][], type: B) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (inside(x + 0.5, y + 0.5, ring)) put(x, y, type);
  };

  // Roads first, then buildings, then green space.
  const shapes = elements.filter(e => e.geometry?.length && e.tags)
    .map(e => ({ tags: e.tags!, ring: e.geometry!.map(toCell) }));
  for (const { tags, ring } of shapes) {
    if (!tags.highway || tags.tunnel === 'yes') continue;
    ring.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = ring[i];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 4) || 1;
      for (let s = 0; s <= steps; s++) put(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps, B.Road);
    });
  }
  for (const { tags, ring } of shapes) {
    if (!tags.building) continue;
    const type = buildingType(tags);
    fill(ring, type);
    // small buildings may miss every cell centre
    put(ring.reduce((n, p) => n + p[0], 0) / ring.length, ring.reduce((n, p) => n + p[1], 0) / ring.length, type);
  }
  for (const { tags, ring } of shapes) if (tags.leisure || tags.landuse) fill(ring, B.Park);
  // Real maps have no game utilities, so add windmills and water plants beside roads.
  const tiles = grid.flat();
  const wanted = Math.ceil(tiles.filter(t => t.buildingType !== B.None && t.buildingType !== B.Road).length / 4);
  const spots = tiles.filter(t => t.buildingType === B.None &&
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[t.y + dy]?.[t.x + dx]?.buildingType === B.Road));
  const step = Math.max(1, Math.floor(spots.length / Math.max(1, wanted)));
  spots.filter((_, i) => i % step === 0).slice(0, wanted)
    .forEach((t, i) => { t.buildingType = i % 2 ? B.WaterPlant : B.Windmill; });
  return grid;
}
