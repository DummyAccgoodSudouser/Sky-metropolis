import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Grid } from '../types';
import { homePaths, portalCell } from '../utils/portal';

export type Wave = { id: number; count: number };
const none = () => null;

/** The magic gate, plus the families walking between it and their homes. */
export default function Portal({ grid, wave, seconds }: { grid: Grid; wave: Wave; seconds: number }) {
  const paths = useMemo(() => homePaths(grid), [grid]);
  const half = (grid.length - 1) / 2;
  const gate = portalCell(grid);
  const ring = useRef<THREE.Mesh>(null);
  const folk = useRef<THREE.Group>(null);
  const clock = useRef({ id: -1, t: 0 });
  const shown = paths.length ? Math.min(6, Math.ceil(Math.abs(wave.count) / 5)) : 0;

  useFrame((_, delta) => {
    if (ring.current) ring.current.rotation.z += delta;
    if (clock.current.id !== wave.id) clock.current = { id: wave.id, t: 0 };
    clock.current.t += delta / seconds;
    folk.current?.children.forEach((person, i) => {
      const path = paths[(wave.id + i) % paths.length];
      const p = clock.current.t * 1.3 - i * 0.05;
      person.visible = !!path && p > 0 && p < 1;
      if (!person.visible) return;
      const at = (wave.count < 0 ? 1 - p : p) * (path.length - 1);
      const n = Math.min(path.length - 2, Math.floor(at));
      const a = path[n], b = path[n + 1];
      person.position.set(a.x + (b.x - a.x) * (at - n) - half, -0.18, a.y + (b.y - a.y) * (at - n) - half);
    });
  });

  return (
    <>
      <group position={[gate.x - half - 0.45, 0.15, gate.y - half]} rotation={[0, Math.PI / 2, 0]}>
        <mesh ref={ring} raycast={none}>
          <torusGeometry args={[0.45, 0.07, 8, 6]} />
          <meshBasicMaterial color="#c084fc" toneMapped={false} />
        </mesh>
        <mesh raycast={none}>
          <circleGeometry args={[0.4, 24]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={paths.length ? 0.55 : 0.15} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={folk}>
        {Array.from({ length: shown }, (_, i) => (
          <mesh key={i} visible={false} raycast={none}>
            <boxGeometry args={[0.1, 0.22, 0.08]} />
            <meshBasicMaterial color={['#f472b6', '#facc15', '#4ade80'][i % 3]} />
          </mesh>
        ))}
      </group>
    </>
  );
}
