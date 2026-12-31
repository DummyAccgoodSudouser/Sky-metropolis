import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useModel, useFitted, useCatalog } from './GlbModel';
import { roomsFor } from '../utils/modelCatalog';

/** Your 3D room for this building. Falls back to the built-in room. */
export default function GlbInterior({ type, seed, classic, onReady, onTap, children }: {
  type: string; seed: number; classic: boolean; onReady: (found: boolean) => void;
  onTap: () => void; children: React.ReactNode;
}) {
  const rooms = roomsFor(useCatalog() ?? [], type);
  const file = rooms.length ? rooms[seed % rooms.length] : undefined;
  const fit = useFitted(useModel(file), 7, 4.5);
  const warm = useRef<THREE.PointLight>(null);
  const neon = useRef<THREE.PointLight>(null);
  useEffect(() => onReady(!!fit), [fit]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (warm.current) warm.current.intensity = 14 + Math.sin(t * 2) * 1.5;
    if (neon.current) neon.current.position.set(Math.cos(t * 0.6) * 3.5, 2.5, Math.sin(t * 0.6) * 3.5);
  });
  if (!fit || classic) return <>{children}</>;
  return (
    <>
      <hemisphereLight args={['#fff4e0', '#3b3654', 1.3]} />
      <directionalLight position={[5, 8, 4]} intensity={1.4} castShadow />
      <pointLight ref={warm} position={[0, 3.6, 0]} color="#ffc977" intensity={14} />
      <pointLight ref={neon} color="#c084fc" intensity={10} />
      <group position={[0, -1, 0]} onClick={e => { e.stopPropagation(); onTap(); }}>
        <primitive object={fit.object} scale={fit.scale} position={fit.offset} />
      </group>
      <OrbitControls autoRotate autoRotateSpeed={0.6} enablePan={false} minDistance={5} maxDistance={16} />
    </>
  );
}
