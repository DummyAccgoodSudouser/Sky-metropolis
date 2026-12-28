import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { BuildingType, Grid } from '../types';
import { MODELS, HELICOPTER } from '../utils/modelManifest';
import { registerGlow } from './SkylineBuilding';

const loader = new GLTFLoader()
  .setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/'))
  .setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group | null>>();

/** Warm window light after dark. Clones share these materials and textures. */
function nightReady(scene: THREE.Group) {
  scene.traverse(o => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.isMeshStandardMaterial) return;
    m.emissive.set('#ffb35c');
    m.emissiveMap = m.map;
    m.userData = { power: 0.45, base: 0 };
    registerGlow(m);
  });
  return scene;
}

function useModel(file?: string) {
  const [model, setModel] = useState<THREE.Group | null>(null);
  useEffect(() => {
    let alive = true;
    setModel(null);
    if (!file) return;
    if (!cache.has(file))
      cache.set(file, loader.loadAsync(`./models/${file}`)
        // files uploaded straight into public/models still work
        .catch(() => loader.loadAsync(`./models/${file.split('/').pop()}`))
        .then(g => nightReady(g.scene), () => null));
    cache.get(file)!.then(scene => { if (alive) setModel(scene); });
    return () => { alive = false; };
  }, [file]);
  return model;
}

/** Copies a model and scales it to the wanted width, standing on y = 0. */
function useFitted(model: THREE.Group | null, width: number) {
  return useMemo(() => {
    if (!model) return null;
    const object = model.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const scale = Math.min(width / Math.max(size.x, size.z), 2.2 / size.y);
    object.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
    return { object, scale, offset: [-centre.x * scale, -box.min.y * scale, -centre.z * scale] as [number, number, number] };
  }, [model, width]);
}

/** Zoom at which large services swap to their detailed model. */
const DETAIL_ZOOM = 75;

export default function GlbModel({ type, x, y, children }:
  { type: string; x: number; y: number; children: React.ReactNode }) {
  const entry = MODELS[type];
  const seed = Math.abs((x * 73856093) ^ (y * 19349663));
  const path = (list?: string[]) => list && `${entry.folder}/${list[seed % list.length]}`;
  const [close, setClose] = useState(false);
  // the camera is orthographic, so level of detail follows zoom
  useFrame(({ camera }) => {
    const next = !!entry?.high && camera.zoom >= DETAIL_ZOOM;
    if (next !== close) setClose(next);
  });
  const low = useFitted(useModel(entry && path(entry.low)), 0.92);
  const high = useFitted(useModel(close ? path(entry.high) : undefined), 0.92);
  const fit = (close && high) || low;
  if (!fit) return <>{children}</>;
  return (
    <group position={[0, -0.29, 0]} rotation={[0, (seed % 4) * (Math.PI / 2), 0]}>
      <primitive object={fit.object} scale={fit.scale} position={fit.offset} />
    </group>
  );
}

/** A police helicopter circles any city that has a police station. */
export function Helicopter({ grid }: { grid: Grid }) {
  const wanted = grid.some(row => row.some(t => t.buildingType === BuildingType.PoliceStation));
  const fit = useFitted(useModel(wanted ? HELICOPTER : undefined), 0.9);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.25;
    const radius = grid.length * 0.32;
    ref.current?.position.set(Math.cos(t) * radius, 2.8 + Math.sin(t * 6) * 0.08, Math.sin(t) * radius);
    if (ref.current) ref.current.rotation.y = -t;
  });
  if (!fit) return null;
  return <group ref={ref}><primitive object={fit.object} scale={fit.scale} position={fit.offset} /></group>;
}
