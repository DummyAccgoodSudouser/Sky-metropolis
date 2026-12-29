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
    g.fillStyle = icon === 'road' ? '#dc2626' : icon === 'power' ? '#f59e0b' : '#2563eb';
    g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    if (icon === 'power') [[36, 8], [18, 36], [30, 36], [26, 56], [46, 26], [34, 26]].forEach(([x, y]) => g.lineTo(x, y));
    else if (icon === 'water') { g.moveTo(32, 9); g.quadraticCurveTo(60, 50, 32, 53); g.quadraticCurveTo(4, 50, 32, 9); }
    else { g.rect(12, 25, 40, 14); }
    g.fill();
    textures.set(icon, new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, toneMapped: false, fog: false }));
  }
  return textures.get(icon)!;
}
/** City-wide shortages show a few signs, not one on every building. */
const MAX_SHORTAGE_SIGNS = 4;

/** A floating sign over each building that lacks a road, power or water. */
export default function WarningSigns({ grid, power, water }: { grid: Grid; power: number; water: number }) {
  const network = useMemo(() => analyzeNetwork(grid), [grid]);
  const half = (grid.length - 1) / 2;
  const shown = { road: 0, power: 0, water: 0 };
  return (
    <group>
      {grid.flatMap((row, y) => row.map((_, x) => {
        const problem = problemAt(grid, network, x, y, power, water);
        if (!problem || (problem !== 'road' && network.factor(x, y) === 1 && ++shown[problem] > MAX_SHORTAGE_SIGNS)) return null;
        return <sprite key={`${x}-${y}`} material={sign(problem)}
          position={[x - half, 1.25, y - half]} scale={0.34} renderOrder={10} raycast={() => null} />;
      }))}
    </group>
  );
}
