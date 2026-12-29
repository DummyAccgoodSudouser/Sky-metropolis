import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { BuildingType as B, Grid } from '../types';
import { getGlow } from './SkylineBuilding';

const beam = new THREE.ConeGeometry(0.55, 5, 20, 1, true).rotateX(Math.PI).translate(0, 2.5, 0);
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const beamMaterial = new THREE.MeshBasicMaterial({ ...additive, color: '#9fd8ff' });
const flyMaterial = new THREE.PointsMaterial({ ...additive, color: '#fff3a0', size: 4, sizeAttenuation: false });

/** After dark: fireflies drift over the island and searchlights sweep the skyline. */
export default function NightShow({ grid }: { grid: Grid }) {
  const half = (grid.length - 1) / 2;
  const flies = useMemo(() => {
    const points = Array.from({ length: 140 }, (_, i) => new THREE.Vector3(
      ((i * 7.31) % grid.length) - half, 0.05 + ((i * 0.137) % 0.9), ((i * 3.77) % grid.length) - half));
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [grid.length]);
  const towers = useMemo(() => grid.flat()
    .filter(t => t.buildingType === B.Tower || t.buildingType === B.Commercial).slice(0, 3), [grid]);
  const cloud = useRef<THREE.Points>(null);
  const lights = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const night = Math.max(0, getGlow() - 0.4) / 0.6;
    beamMaterial.opacity = night * 0.1;
    flyMaterial.opacity = night * (0.6 + Math.sin(t * 3) * 0.3);
    if (cloud.current) {
      cloud.current.visible = night > 0;
      cloud.current.position.set(Math.sin(t * 0.3) * 0.3, Math.sin(t * 0.9) * 0.08, Math.cos(t * 0.23) * 0.3);
    }
    if (!lights.current) return;
    lights.current.visible = night > 0;
    lights.current.children.forEach((c, i) => c.rotation.set(Math.sin(t * 0.5 + i * 2) * 0.5, 0, Math.cos(t * 0.4 + i) * 0.5));
  });
  return (
    <group>
      <points ref={cloud} geometry={flies} material={flyMaterial} raycast={() => null} />
      <group ref={lights}>
        {towers.map(t => <mesh key={`${t.x}-${t.y}`} geometry={beam} material={beamMaterial}
          position={[t.x - half, 0.8, t.y - half]} raycast={() => null} />)}
      </group>
    </group>
  );
}
