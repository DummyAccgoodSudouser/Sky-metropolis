import React from 'react';
import * as THREE from 'three';
import { design, variantCount } from '../utils/buildingDesigns';

const GEO: Record<string, THREE.BufferGeometry> = {
  b: new THREE.BoxGeometry(1, 1, 1),
  c: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
  p: new THREE.ConeGeometry(0.707, 1, 4).rotateY(Math.PI / 4),
  s: new THREE.SphereGeometry(0.5, 16, 12),
};
// wall, unlit window, lit window
const FACADES: Record<string, [string, string, string]> = {
  glass: ['#3d7ea6', '#9fd8ef', '#fff1b8'], blue: ['#2f4b7c', '#86b6f6', '#d9f2ff'], night: ['#23233b', '#4b5578', '#ffcf6e'],
  sand: ['#d9b98a', '#5b6f86', '#ffd98a'], brick: ['#a9533f', '#f3e3c3', '#ffc866'], cream: ['#efe0c2', '#5d7f99', '#ffd27a'],
  teal: ['#3c8d84', '#d5f0ec', '#ffe7a3'], white: ['#eef2f5', '#5fa8d3', '#e8fbff'],
};

const materials = new Map<string, THREE.MeshStandardMaterial>();
let glow = 0;
const lit = (m: THREE.MeshStandardMaterial) => { m.emissiveIntensity = 0.08 + glow * m.userData.power; };

/** Called by the sky controller so windows and neon brighten at night. */
export function setFacadeGlow(value: number) {
  glow = value;
  materials.forEach(m => m.userData.power && lit(m));
}

function paint(colors: (i: number) => string, wall: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.fillStyle = wall;
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 24; i++) {
    g.fillStyle = colors(i);
    g.fillRect(3 + (i % 4) * 16, 3 + Math.floor(i / 4) * 10.5, 10, 6);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function material(key: string) {
  let m = materials.get(key);
  if (m) return m;
  const [kind, value] = key.split(':');
  if (kind === 'f') {
    const [wall, dim, bright] = FACADES[value];
    const on = (i: number) => (i * 7) % 5 < 3;
    m = new THREE.MeshStandardMaterial({
      map: paint(i => (on(i) ? bright : dim), wall), emissiveMap: paint(i => (on(i) ? bright : '#000'), '#000'),
      emissive: '#fff', roughness: 0.45, metalness: 0.2,
    });
    m.userData.power = 1.3;
  } else if (kind === 'glow') {
    m = new THREE.MeshStandardMaterial({ color: value, emissive: value });
    m.userData.power = 1.8;
  } else m = new THREE.MeshStandardMaterial({ color: key, roughness: 0.8 });
  if (m.userData.power) lit(m);
  materials.set(key, m);
  return m;
}

export default function SkylineBuilding({ type, x, y, level }: { type: string; x: number; y: number; level: number }) {
  const seed = Math.abs((x * 73856093) ^ (y * 19349663));
  const parts = design(type, seed % variantCount(type), level);
  return (
    <group position={[0, -0.29, 0]} rotation={[0, (seed % 4) * (Math.PI / 2), 0]}>
      <mesh geometry={GEO.b} material={material('#cfcac0')} position={[0, 0.01, 0]} scale={[0.94, 0.02, 0.94]} receiveShadow />
      {parts.map(([shape, px, py, pz, w, h, d, mat, turn = 0], i) => {
        const side = material(mat);
        const faces = shape === 'b' && mat.startsWith('f:')
          ? [side, side, material('#59606b'), material('#59606b'), side, side] : side;
        return (
          <mesh key={i} geometry={GEO[shape]} material={faces} position={[px, py + h / 2, pz]}
            scale={[w, h, d]} rotation={[0, turn, 0]} castShadow receiveShadow />
        );
      })}
    </group>
  );
}
