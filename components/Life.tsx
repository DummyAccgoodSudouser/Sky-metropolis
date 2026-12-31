import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CityIncident, Grid } from '../types';
import { responsePath, society } from '../utils/society';

/** Commuters going to and from work, and the crew driving to an alert. */
export default function Life({ grid, population, incident, moving }: { grid: Grid; population: number; incident?: CityIncident | null; moving: boolean }) {
  const time = useRef(0);
  const trips = useMemo(() => {
    const list = society(grid, population).commutes.slice(0, Math.ceil(population / 25)).slice(0, 10)
      .map((c, i) => ({ path: c.path, walk: c.bus, color: ['#60a5fa', '#fbbf24', '#34d399'][i % 3], speed: c.bus ? 0.6 : 1.3 }));
    const crew = incident && responsePath(grid, incident);
    if (crew) list.push({ path: crew.slice(1), walk: false, color: '#ef4444', speed: 2.5 });
    return list.filter(t => t.path.length > 1);
  }, [grid, population, incident]);
  const group = useRef<THREE.Group>(null);
  const half = (grid.length - 1) / 2;

  useFrame((_, delta) => {
    if (moving) time.current += delta;
    group.current?.children.forEach((mesh, i) => {
      const trip = trips[i];
      if (!trip) return;
      const length = trip.path.length - 1;
      let d = (time.current * trip.speed + i * 1.7) % (2 * length);
      if (d > length) d = 2 * length - d;
      const n = Math.min(length - 1, Math.floor(d));
      const a = trip.path[n], b = trip.path[n + 1];
      mesh.position.set(a.x + (b.x - a.x) * (d - n) - half, -0.2, a.y + (b.y - a.y) * (d - n) - half);
      mesh.rotation.y = a.x === b.x ? Math.PI / 2 : 0;
    });
  });

  return (
    <group ref={group}>
      {trips.map((t, i) => (
        <mesh key={i} raycast={() => null}>
          <boxGeometry args={t.walk ? [0.08, 0.2, 0.08] : [0.24, 0.13, 0.14]} />
          <meshBasicMaterial color={t.color} />
        </mesh>
      ))}
    </group>
  );
}
