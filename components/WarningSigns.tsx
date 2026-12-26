import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Grid } from '../types';
import { problemAt, analyzeNetwork } from '../utils/roadAccess';

const textures = new Map<string, THREE.SpriteMaterial>();
function sign(icon: string) {
  if (!textures.has(icon)) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fbbf24';
    g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    g.font = '34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(icon, 32, 35);
    textures.set(icon, new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  }
  return textures.get(icon)!;
}
const ICONS = { road: '🚧', power: '⚡', water: '💧' };

/** A floating sign over each building that lacks a road, power or water. */
export default function WarningSigns({ grid, power, water }: { grid: Grid; power: number; water: number }) {
  const network = useMemo(() => analyzeNetwork(grid), [grid]);
  const half = (grid.length - 1) / 2;
  return (
    <group>
      {grid.flatMap((row, y) => row.map((_, x) => {
        const problem = problemAt(grid, network, x, y, power, water);
        return problem && <sprite key={`${x}-${y}`} material={sign(ICONS[problem])}
          position={[x - half, 1.25, y - half]} scale={0.34} renderOrder={10} raycast={() => null} />;
      }))}
    </group>
  );
}
