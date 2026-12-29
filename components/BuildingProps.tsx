import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { BuildingType as B, Grid } from '../types';
import { getGlow } from './SkylineBuilding';

type Item = { p: [number, number, number]; s: [number, number, number]; c: string };
const box = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.IcosahedronGeometry(0.5, 1);
const disc = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
const solid = new THREE.MeshStandardMaterial({ roughness: 0.8 });
const bulb = new THREE.MeshBasicMaterial({ toneMapped: false });
const pool = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

/** One draw call for every copy of a prop. `wave` animates flags. */
function Instances({ items, geometry, material, wave }:
  { items: Item[]; geometry: THREE.BufferGeometry; material: THREE.Material; wave?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const place = (time: number) => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach(({ p, s }, i) => {
      dummy.position.set(...p);
      dummy.scale.set(...s);
      dummy.rotation.set(0, wave ? Math.sin(time * 3 + i) * 0.45 : 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => {
    place(0);
    const colour = new THREE.Color();
    items.forEach((item, i) => ref.current?.setColorAt(i, colour.set(item.c)));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items]);
  useFrame(({ clock }) => { if (wave) place(clock.elapsedTime); });
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]}
    raycast={() => null} frustumCulled={false} />;
}

const SKIP = new Set([B.None, B.Road, B.Park, B.Sakura, B.Plaza, B.Farm]);
const CIVIC = new Set([B.Hospital, B.PoliceStation, B.School, B.FireStation]);
const NEON = ['#22d3ee', '#f472b6', '#a3e635', '#c084fc'];

/** Lamps, shrubs, benches, neon trim and flags around buildings. */
export default function BuildingProps({ grid }: { grid: Grid }) {
  const props = useMemo(() => {
    const solids: Item[] = [], lights: Item[] = [], pools: Item[] = [], leaves: Item[] = [], flags: Item[] = [];
    const half = (grid.length - 1) / 2;
    grid.forEach((row, y) => row.forEach((tile, x) => {
      if (SKIP.has(tile.buildingType)) return;
      const cx = x - half, cz = y - half;
      const seed = Math.abs((x * 73856093) ^ (y * 19349663));
      const neon = seed % 3 === 0;
      const colour = neon ? NEON[seed % NEON.length] : '#ffd08a';
      for (const side of [-0.43, 0.43]) {
        solids.push({ p: [cx + side, -0.17, cz + 0.43], s: [0.018, 0.24, 0.018], c: '#334155' });
        lights.push({ p: [cx + side, -0.04, cz + 0.43], s: [0.055, 0.055, 0.055], c: colour });
        pools.push({ p: [cx + side, -0.262, cz + 0.43], s: [0.34, 1, 0.34], c: colour });
      }
      if (neon) {
        lights.push({ p: [cx, -0.255, cz + 0.47], s: [0.86, 0.018, 0.018], c: colour });
        lights.push({ p: [cx + 0.47, -0.255, cz], s: [0.018, 0.018, 0.86], c: colour });
      } else {
        solids.push({ p: [cx, -0.23, cz + 0.45], s: [0.18, 0.035, 0.05], c: '#8b5e34' });
      }
      for (const side of [-0.45, 0.45])
        leaves.push({ p: [cx + side, -0.23, cz - 0.4], s: [0.1, 0.1, 0.1], c: seed % 2 ? '#3f9b5a' : '#6fbf4a' });
      if (CIVIC.has(tile.buildingType)) {
        solids.push({ p: [cx - 0.4, 0.06, cz + 0.2], s: [0.015, 0.7, 0.015], c: '#cbd5e1' });
        flags.push({ p: [cx - 0.33, 0.36, cz + 0.2], s: [0.14, 0.09, 0.008], c: '#ef4444' });
      }
    }));
    return { solids, lights, pools, leaves, flags };
  }, [grid]);

  // lamps brighten at sunset and fade out after sunrise
  useFrame(() => {
    const glow = getGlow();
    bulb.color.setScalar(0.3 + glow * 0.9);
    pool.opacity = glow * 0.22;
    pool.visible = glow > 0.05;
  });

  return (
    <group>
      <Instances items={props.solids} geometry={box} material={solid} />
      <Instances items={props.lights} geometry={box} material={bulb} />
      <Instances items={props.pools} geometry={disc} material={pool} />
      <Instances items={props.leaves} geometry={ball} material={solid} />
      <Instances items={props.flags} geometry={box} material={solid} wave />
    </group>
  );
}
