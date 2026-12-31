import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { BuildingType, Grid } from '../types';
import { useModel, useFitted, useCatalog } from './GlbModel';

/** A vehicle that follows the roads, or circles overhead. */
function Vehicle({ file, grid, index, air }: { file: string; grid: Grid; index: number; air: boolean }) {
  const fit = useFitted(useModel(file), air ? 1.4 : 0.45);
  const ref = useRef<THREE.Group>(null);
  const roads = useMemo(() => grid.flat().filter(t => t.buildingType === BuildingType.Road), [grid]);
  const trip = useRef({ from: index * 7, to: index * 7, done: 1 });
  useFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    const half = (grid.length - 1) / 2;
    if (air) {
      const t = clock.elapsedTime * 0.12 + index * 2;
      g.position.set(Math.cos(t) * grid.length * 0.6, 4.5, Math.sin(t) * grid.length * 0.6);
      g.rotation.y = -t;
      return;
    }
    if (!roads.length) return;
    const s = trip.current;
    s.done += delta * 0.9;
    let a = roads[s.from % roads.length], b = roads[s.to % roads.length];
    if (s.done >= 1) {
      const next = roads.map((r, i) => [r, i] as const)
        .filter(([r]) => Math.abs(r.x - b.x) + Math.abs(r.y - b.y) === 1);
      const ahead = next.filter(([r]) => r !== a);
      const options = ahead.length ? ahead : next;
      s.from = s.to;
      if (options.length) s.to = options[Math.floor(Math.random() * options.length)][1];
      s.done = 0;
      a = b; b = roads[s.to % roads.length];
    }
    g.position.set(a.x + (b.x - a.x) * s.done - half, -0.27, a.y + (b.y - a.y) * s.done - half);
    g.rotation.y = Math.atan2(b.x - a.x, b.y - a.y);
  });
  if (!fit) return null;
  return <group ref={ref}><primitive object={fit.object} scale={fit.scale} position={fit.offset} /></group>;
}

export default function Vehicles({ grid }: { grid: Grid }) {
  const files = (useCatalog() ?? []).filter(f => f.startsWith('vehicles/'));
  const air = files.filter(f => /airliner|jet|plane/.test(f)).slice(0, 2);
  const ground = files.filter(f => /truck|bus|car|van/.test(f)).slice(0, 4);
  return <>
    {air.map((f, i) => <Vehicle key={f} file={f} grid={grid} index={i} air />)}
    {ground.map((f, i) => <Vehicle key={f} file={f} grid={grid} index={i} air={false} />)}
  </>;
}
