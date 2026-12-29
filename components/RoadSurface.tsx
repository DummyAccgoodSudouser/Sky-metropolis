import React from 'react';
import * as THREE from 'three';
import { BuildingType, Grid } from '../types';

const box = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.IcosahedronGeometry(1, 0);
const cache = new Map<string, THREE.MeshStandardMaterial>();
const mat = (color: string) => {
  if (!cache.has(color)) cache.set(color, new THREE.MeshStandardMaterial({ color }));
  return cache.get(color)!;
};

type V = [number, number, number];
const Block = ({ p, s, c }: { p: V; s: V; c: string }) =>
  <mesh geometry={box} material={mat(c)} position={p} scale={s} />;
const Tree = ({ x, z }: { x: number; z: number }) => (
  <>
    <Block p={[x, -0.23, z]} s={[0.025, 0.08, 0.025]} c="#6b4a2f" />
    <mesh geometry={ball} material={mat('#3f9b5a')} position={[x, -0.16, z]} scale={0.07} />
  </>
);

/** Draws one bible road tile, with markings that follow its connections. */
export default function RoadSurface({ grid, x, y, id, color }:
  { grid: Grid; x: number; y: number; id: string; color: string }) {
  const n = Number(id.split('_').pop());
  const road = (dx: number, dy: number) => grid[y + dy]?.[x + dx]?.buildingType === BuildingType.Road;
  const across = road(1, 0) || road(-1, 0);
  const along = road(0, 1) || road(0, -1) || !across;
  const axes = [across && 'x', along && 'z'].filter(Boolean) as ('x' | 'z')[];
  // place(distance along the road, sideways offset)
  const at = (axis: 'x' | 'z', a: number, b: number, h = -0.264): V => axis === 'x' ? [a, h, b] : [b, h, a];
  const size = (axis: 'x' | 'z', len: number, wide: number, tall = 0.006): V =>
    axis === 'x' ? [len, tall, wide] : [wide, tall, len];
  const dirt = n <= 2;
  const paved = n === 10 || n === 11;
  const cycle = n === 16 || n === 17;
  const wide = (n >= 5 && n <= 8) || (n >= 21 && n <= 26);
  const junction = axes.length > 1;

  return (
    <group>
      <Block p={[0, -0.272, 0]} s={[0.98, 0.008, 0.98]} c={color} />
      {axes.map(axis => (
        <group key={axis}>
          {dirt && [-0.17, 0.17].map(o => <Block key={o} p={at(axis, 0, o)} s={size(axis, 0.98, 0.08)} c="#6f4e30" />)}
          {!dirt && !paved && !junction && [-0.33, 0, 0.33].map(a =>
            <Block key={a} p={at(axis, a, 0)} s={size(axis, 0.18, 0.025)} c={cycle ? '#ffffff' : '#f4d35e'} />)}
          {wide && !junction && [-0.25, 0.25].map(o =>
            <Block key={o} p={at(axis, 0, o)} s={size(axis, 0.98, 0.012)} c="#e8e8e8" />)}
          {!dirt && !junction && [-0.45, 0.45].map(o =>
            <Block key={o} p={at(axis, 0, o, -0.258)} s={size(axis, 0.98, 0.07, 0.018)} c="#c9c5bc" />)}
          {(n === 6 || n === 8) && !junction && <>
            <Block p={at(axis, 0, 0, -0.255)} s={size(axis, 0.98, 0.1, 0.02)} c="#4f8a52" />
            {(x + y) % 2 === 0 && <Tree x={0} z={0} />}
          </>}
        </group>
      ))}
      {paved && [-0.3, 0, 0.3].flatMap(a => [-0.3, 0, 0.3].map(b =>
        <Block key={`${a},${b}`} p={[a, -0.266, b]} s={[0.24, 0.006, 0.24]} c={(a + b) ? '#d8c3a0' : '#b99c74'} />))}
      {n === 28 && <>
        <mesh geometry={ball} material={mat('#d8d2c4')} position={[0, -0.27, 0]} scale={[0.22, 0.05, 0.22]} />
        <Tree x={0} z={0} />
      </>}
      {n === 29 && [-0.4, 0.4].map(o => <group key={o}>
        <Block p={[o, -0.18, o]} s={[0.025, 0.18, 0.025]} c="#2b2b2b" />
        <Block p={[o, -0.08, o]} s={[0.05, 0.08, 0.05]} c={o > 0 ? '#ef4444' : '#22c55e'} />
      </group>)}
    </group>
  );
}
