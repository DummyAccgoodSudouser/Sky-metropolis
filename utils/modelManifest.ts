/** Folders under public/models. */
export const FOLDERS = ['residential', 'commercial', 'industrial', 'civic', 'energy', 'water', 'sanitation', 'roads',
  'bridges', 'railway', 'airports', 'ports', 'vehicles', 'parks', 'landmarks', 'street-props', 'trees'] as const;

/** `low` is used for repeated buildings. `high` loads only when zoomed in, for large services and landmarks. */
export const MODELS: Record<string, { folder: typeof FOLDERS[number]; low: string[]; high?: string[] }> = {
  Hospital: { folder: 'civic', low: ['low_poly_hospital.glb'], high: ['large-city-hospital.glb'] },
  PoliceStation: { folder: 'civic', low: ['modern-police-station-low-poly.glb'], high: ['modern-police-station.glb'] },
  Industrial: { folder: 'industrial', low: ['modern-factory-building-low-poly.glb', 'industrial-factory-building-low-poly.glb'] },
  Cafe: { folder: 'commercial', low: ['japanese-ramen-shop-low-poly.glb', 'ice-cream-shop-low-poly.glb', 'seafood-shack-restaurant-low-poly.glb'] },
  Commercial: { folder: 'commercial', low: ['hardware-store-building-low-poly.glb', 'butcher-shop-building-low-poly.glb'] },
};
export const HELICOPTER = 'vehicles/police-helicopter-low-poly.glb';

/** Rooms shown when a building is opened, in public/models/interiors. "a|b" tries a, then b. */
const room = (name: string) => `${name}.glb|${name}-low-poly.glb`;
export const INTERIORS: Record<string, string[]> = {
  Cafe: ['anime-style-cafe-interior', 'restaurant-interior', 'fast-food-restaurant-interior'].map(room),
  Commercial: ['clothing-store-interior', 'shopping-mall-atrium-interior', 'barber-shop-interior', 'convenience-store-interior'].map(room),
  Residential: ['modular-kitchen-interior', 'bedroom-interior'].map(room),
  PoliceStation: ['police-station-interior'].map(room),
};
