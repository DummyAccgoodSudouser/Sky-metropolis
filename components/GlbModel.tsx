import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { BuildingType, Grid } from '../types';
import { HELICOPTER } from '../utils/modelManifest';
import { DEFAULT_FILES, modelsFor } from '../utils/modelCatalog';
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

const ready = new Map<string, THREE.Group | null>();

/** undefined while loading, null if the file cannot be loaded. */
export function useModel(file?: string) {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!file || ready.has(file)) return;
    let alive = true;
    if (!cache.has(file))
      cache.set(file, file.split('|')
        // each name is tried in its folder, then straight under public/models
        .flatMap(f => [f, f.split('/').pop()!])
        .reduce((tried, f) => tried.catch(() => loader.loadAsync(`./models/${f}`)), Promise.reject() as Promise<any>)
        .then(g => nightReady(g.scene), () => null));
    cache.get(file)!.then(scene => { ready.set(file, scene); if (alive) redraw(n => n + 1); });
    return () => { alive = false; };
  }, [file]);
  return file ? ready.get(file) : undefined;
}

/** Gives repeated buildings different paint. Each shade is made once and shared. */
const TINTS = ['#ffffff', '#ffd9c7', '#cfe8ff', '#d9f5d0', '#eadcff', '#fff0b8'];
const painted = new Map<string, THREE.Group>();
function paint(file: string, model: THREE.Group, shade: number) {
  const key = `${file}:${shade}`;
  let copy = painted.get(key);
  if (!copy) {
    copy = model.clone(true);
    copy.traverse(o => {
      const mesh = o as THREE.Mesh;
      const m = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!m?.isMeshStandardMaterial) return;
      const own = m.clone();
      own.color.multiply(new THREE.Color(TINTS[shade]));
      if (own.map) own.map.anisotropy = 8;
      registerGlow(own);
      mesh.material = own;
    });
    painted.set(key, copy);
  }
  return copy;
}

/** Copies a model and scales it to the wanted width, standing on y = 0. */
export function useFitted(model: THREE.Group | null, width: number, maxHeight = 2.2) {
  return useMemo(() => {
    if (!model) return null;
    const object = model.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const scale = Math.min(width / Math.max(size.x, size.z), maxHeight / size.y);
    object.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
    return { object, scale, offset: [-centre.x * scale, -box.min.y * scale, -centre.z * scale] as [number, number, number] };
  }, [model, width, maxHeight]);
}

/** The list written by the Drive sync script. It is read once. */
let known: string[] | null = null;
let catalog: Promise<string[]> | null = null;
export function useCatalog() {
  const [files, setFiles] = useState(known);
  useEffect(() => {
    catalog ??= fetch('./models/manifest.json').then(r => r.json()).catch(() => DEFAULT_FILES);
    catalog.then(list => { known = list; setFiles(list); });
  }, []);
  return files;
}

const plinth = new THREE.BoxGeometry(0.96, 0.025, 0.96);
const paving = new THREE.MeshStandardMaterial({ color: '#b8b2a7', roughness: 0.9 });
const puff = new THREE.SphereGeometry(0.07, 8, 6);
const steam = new THREE.MeshStandardMaterial({ color: '#e5e7eb', transparent: true, opacity: 0.7 });

function Smoke() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => ref.current?.children.forEach((c, i) => {
    const t = (clock.elapsedTime * 0.3 + i / 3) % 1;
    c.position.set(t * 0.15, 0.7 + t * 0.6, 0);
    c.scale.setScalar(0.6 + t);
  }));
  return <group ref={ref}>{[0, 1, 2].map(i => <mesh key={i} geometry={puff} material={steam} raycast={() => null} />)}</group>;
}

export default function GlbModel({ type, x, y, name, children }:
  { type: string; x: number; y: number; name?: string; children: React.ReactNode }) {
  const files = useCatalog();
  // named assets only take a model with a matching name, so they never borrow another's
  const choices = useMemo(() => files ? modelsFor(files, type, name) : [], [files, type, name]);
  // neighbours get different models and paint; a building never changes afterwards
  const file = choices.length ? choices[(x + y * 3) % choices.length].low : undefined;
  const model = useModel(file);
  const tinted = useMemo(() => file && model ? paint(file, model, (x * 5 + y * 2) % TINTS.length) : null, [file, model]);
  const fit = useFitted(tinted, 0.88);
  if (files && (!file || model === null)) return <>{children}</>;
  return (
    <group position={[0, -0.29, 0]}>
      <mesh geometry={plinth} material={paving} position={[0, 0.012, 0]} receiveShadow />
      {fit && <group position={[0, 0.025, 0]}><primitive object={fit.object} scale={fit.scale} position={fit.offset} /></group>}
      {fit && type === 'Industrial' && <Smoke />}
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
