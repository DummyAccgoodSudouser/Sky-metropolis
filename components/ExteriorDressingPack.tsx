/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Exterior & rooftop dressing pack (30+ deterministic 3D props inspired by
 * Kenney City Kit CC0 modular proportions + Encyclopedia architectural skins,
 * quality prestige rings, construction scaffolding, and roadside streetscape).
 * Zero raycasting so clicks pass through cleanly to tiles underneath.
 */
import { hasSkyline } from '../utils/buildingDesigns';
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BuildingType, Grid } from '../types';
import { GRID_SIZE } from '../constants';
import { AtmosphereState } from '../utils/atmosphere';
import { getBuildingSubtype } from '../utils/subtypes';
import {
  ArchitecturalSkin,
  QualityTier,
  resolveTileQuality,
  resolveTileSkin,
} from '../utils/infrastructureEncyclopedia';


function tileHash(x: number, y: number, salt = 0): number {
  let n = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

const getRoofHeight = (type: BuildingType, level: number): number => {
  const boost = (level - 1) * 0.14;
  switch (type) {
    case BuildingType.Residential: return 0.56 + boost;
    case BuildingType.Commercial: return 0.92 + boost * 1.4;
    case BuildingType.Cafe: return 0.44 + boost * 0.8;
    case BuildingType.Industrial: return 0.62 + boost;
    case BuildingType.School: return 0.52 + boost;
    case BuildingType.Hospital: return 0.72 + boost;
    case BuildingType.FireStation: return 0.5 + boost;
    case BuildingType.PoliceStation: return 0.54 + boost;
    case BuildingType.BusHub: return 0.42 + boost;
    case BuildingType.Warehouse: return 0.46 + boost;
    case BuildingType.WaterPlant: return 0.44 + boost;
    case BuildingType.Tower: return 1.38 + boost;
    default: return 0;
  }
};

// --- Classic rooftop & yard props ---
const RooftopSolar: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos} rotation={[-0.38, 0, 0]}>
    <mesh>
      <boxGeometry args={[0.24, 0.015, 0.16]} />
      <meshStandardMaterial color="#1d4ed8" metalness={0.65} roughness={0.22} />
    </mesh>
    <mesh position={[0, 0.009, 0]}>
      <boxGeometry args={[0.22, 0.004, 0.01]} />
      <meshBasicMaterial color="#93c5fd" />
    </mesh>
  </group>
);

const RooftopWaterTank: React.FC<{ pos: [number, number, number]; color: string }> = ({ pos, color }) => (
  <group position={pos}>
    {[-0.04, 0.04].map((ox) =>
      [-0.04, 0.04].map((oz) => (
        <mesh key={`${ox}-${oz}`} position={[ox, 0.035, oz]}>
          <boxGeometry args={[0.015, 0.07, 0.015]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>
      ))
    )}
    <mesh position={[0, 0.11, 0]}>
      <cylinderGeometry args={[0.065, 0.065, 0.1, 10]} />
      <meshStandardMaterial color={color} roughness={0.72} flatShading />
    </mesh>
    <mesh position={[0, 0.175, 0]}>
      <coneGeometry args={[0.072, 0.04, 10]} />
      <meshStandardMaterial color="#334155" roughness={0.65} />
    </mesh>
  </group>
);

const RooftopHvac: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.04, 0]}>
      <boxGeometry args={[0.13, 0.08, 0.1]} />
      <meshStandardMaterial color="#cbd5e1" roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.083, 0]}>
      <cylinderGeometry args={[0.032, 0.032, 0.008, 8]} />
      <meshStandardMaterial color="#334155" roughness={0.4} />
    </mesh>
  </group>
);

const RooftopPlanter: React.FC<{ pos: [number, number, number]; flower: string }> = ({ pos, flower }) => (
  <group position={pos}>
    <mesh position={[0, 0.025, 0]}>
      <boxGeometry args={[0.2, 0.05, 0.08]} />
      <meshStandardMaterial color="#92400e" roughness={0.85} />
    </mesh>
    <mesh position={[-0.05, 0.065, 0]}>
      <dodecahedronGeometry args={[0.042, 0]} />
      <meshStandardMaterial color="#16a34a" flatShading />
    </mesh>
    <mesh position={[0.05, 0.065, 0]}>
      <dodecahedronGeometry args={[0.038, 0]} />
      <meshStandardMaterial color="#22c55e" flatShading />
    </mesh>
    <mesh position={[0, 0.085, 0.015]}>
      <sphereGeometry args={[0.016, 6, 6]} />
      <meshBasicMaterial color={flower} />
    </mesh>
  </group>
);

const RooftopSkylight: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.016, 0]}>
      <boxGeometry args={[0.18, 0.03, 0.14]} />
      <meshStandardMaterial color="#334155" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.032, 0]}>
      <boxGeometry args={[0.14, 0.008, 0.1]} />
      <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.35} roughness={0.18} />
    </mesh>
  </group>
);

const YardUmbrella: React.FC<{ pos: [number, number, number]; color: string }> = ({ pos, color }) => (
  <group position={pos}>
    <mesh position={[0, 0.08, 0]}>
      <cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
      <meshStandardMaterial color="#475569" />
    </mesh>
    <mesh position={[0, 0.16, 0]}>
      <coneGeometry args={[0.11, 0.055, 8]} />
      <meshStandardMaterial color={color} flatShading roughness={0.65} />
    </mesh>
  </group>
);

const MarketStall: React.FC<{ pos: [number, number, number]; accent: string; secondary: string }> = ({
  pos,
  accent,
  secondary,
}) => (
  <group position={pos}>
    <mesh position={[0, 0.035, 0]}>
      <boxGeometry args={[0.16, 0.07, 0.08]} />
      <meshStandardMaterial color="#92400e" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.12, 0]} rotation={[0.18, 0, 0]}>
      <boxGeometry args={[0.19, 0.018, 0.12]} />
      <meshStandardMaterial color={accent} roughness={0.65} />
    </mesh>
    <mesh position={[0.04, 0.08, 0]}>
      <sphereGeometry args={[0.02, 6, 6]} />
      <meshStandardMaterial color={secondary} />
    </mesh>
    <mesh position={[-0.04, 0.08, 0]}>
      <sphereGeometry args={[0.02, 6, 6]} />
      <meshStandardMaterial color="#f59e0b" />
    </mesh>
  </group>
);

const MiniBillboard: React.FC<{ pos: [number, number, number]; color: string }> = ({ pos, color }) => (
  <group position={pos}>
    <mesh position={[0, 0.07, 0]}>
      <boxGeometry args={[0.018, 0.14, 0.018]} />
      <meshStandardMaterial color="#475569" />
    </mesh>
    <mesh position={[0, 0.145, 0]}>
      <boxGeometry args={[0.24, 0.11, 0.022]} />
      <meshStandardMaterial color="#0f172a" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.145, 0.014]}>
      <boxGeometry args={[0.2, 0.07, 0.004]} />
      <meshBasicMaterial color={color} />
    </mesh>
  </group>
);

const YardLantern: React.FC<{ pos: [number, number, number]; glowMat: THREE.MeshBasicMaterial }> = ({
  pos,
  glowMat,
}) => (
  <group position={pos}>
    <mesh position={[0, 0.08, 0]}>
      <cylinderGeometry args={[0.01, 0.015, 0.16, 6]} />
      <meshStandardMaterial color="#1e293b" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.175, 0]} material={glowMat}>
      <octahedronGeometry args={[0.03, 0]} />
    </mesh>
  </group>
);

const SkyFlagpole: React.FC<{ pos: [number, number, number]; color: string; index: number }> = ({
  pos,
  color,
  index,
}) => {
  const flagRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(clock.elapsedTime * 3.1 + index) * 0.28;
    }
  });
  return (
    <group position={pos}>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.008, 0.01, 0.26, 6]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh ref={flagRef} position={[0.055, 0.22, 0]}>
        <boxGeometry args={[0.11, 0.06, 0.008]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
};

const BeaconAntenna: React.FC<{ pos: [number, number, number]; glowMat: THREE.MeshBasicMaterial }> = ({
  pos,
  glowMat,
}) => (
  <group position={pos}>
    <mesh position={[0, 0.14, 0]}>
      <cylinderGeometry args={[0.006, 0.014, 0.28, 6]} />
      <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.29, 0]} material={glowMat}>
      <sphereGeometry args={[0.024, 6, 6]} />
    </mesh>
  </group>
);

const CornerMooringBollard: React.FC<{
  pos: [number, number, number];
  glowMat: THREE.MeshBasicMaterial;
}> = ({ pos, glowMat }) => (
  <group position={pos}>
    <mesh position={[0, 0.11, 0]}>
      <cylinderGeometry args={[0.08, 0.1, 0.22, 8]} />
      <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
    </mesh>
    <mesh position={[0, 0.23, 0]}>
      <cylinderGeometry args={[0.1, 0.09, 0.05, 8]} />
      <meshStandardMaterial color="#451a03" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.3, 0]} material={glowMat}>
      <sphereGeometry args={[0.048, 8, 8]} />
    </mesh>
    <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.095, 0.018, 6, 12]} />
      <meshStandardMaterial color="#d6b485" roughness={0.95} />
    </mesh>
  </group>
);

// --- Kenney City Kit (CC0)-inspired streetscape props ---
const TrafficSignalGantry: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.16, 0]}>
      <cylinderGeometry args={[0.01, 0.013, 0.32, 6]} />
      <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0.08, 0.28, 0]}>
      <boxGeometry args={[0.16, 0.015, 0.015]} />
      <meshStandardMaterial color="#334155" />
    </mesh>
    <mesh position={[0.13, 0.26, 0]}>
      <boxGeometry args={[0.036, 0.085, 0.026]} />
      <meshStandardMaterial color="#0f172a" />
    </mesh>
    <mesh position={[0.13, 0.285, 0.016]}><sphereGeometry args={[0.01, 5, 5]} /><meshBasicMaterial color="#ef4444" /></mesh>
    <mesh position={[0.13, 0.26, 0.016]}><sphereGeometry args={[0.01, 5, 5]} /><meshBasicMaterial color="#facc15" /></mesh>
    <mesh position={[0.13, 0.235, 0.016]}><sphereGeometry args={[0.01, 5, 5]} /><meshBasicMaterial color="#22c55e" /></mesh>
  </group>
);

const FireHydrant: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.04, 0]}>
      <cylinderGeometry args={[0.018, 0.022, 0.08, 6]} />
      <meshStandardMaterial color="#dc2626" roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.086, 0]}>
      <sphereGeometry args={[0.02, 6, 6]} />
      <meshStandardMaterial color="#ef4444" />
    </mesh>
  </group>
);

const RoadsideBins: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[-0.025, 0.03, 0]}>
      <boxGeometry args={[0.036, 0.06, 0.032]} />
      <meshStandardMaterial color="#16a34a" roughness={0.6} />
    </mesh>
    <mesh position={[0.025, 0.03, 0]}>
      <boxGeometry args={[0.036, 0.06, 0.032]} />
      <meshStandardMaterial color="#2563eb" roughness={0.6} />
    </mesh>
  </group>
);

const BusStopShelter: React.FC<{ pos: [number, number, number] }> = ({ pos }) => (
  <group position={pos}>
    <mesh position={[0, 0.09, -0.04]}>
      <boxGeometry args={[0.18, 0.14, 0.012]} />
      <meshStandardMaterial color="#7dd3fc" transparent opacity={0.55} />
    </mesh>
    <mesh position={[0, 0.165, 0]}>
      <boxGeometry args={[0.2, 0.016, 0.1]} />
      <meshStandardMaterial color="#0f172a" />
    </mesh>
    <mesh position={[0, 0.035, -0.01]}>
      <boxGeometry args={[0.13, 0.02, 0.035]} />
      <meshStandardMaterial color="#b45309" />
    </mesh>
  </group>
);

const ConstructionScaffold: React.FC<{ roofY: number }> = ({ roofY }) => (
  <group>
    {[
      [-0.36, -0.36],
      [0.36, -0.36],
      [-0.36, 0.36],
      [0.36, 0.36],
    ].map(([ox, oz], i) => (
      <mesh key={i} position={[ox, roofY * 0.52, oz]}>
        <boxGeometry args={[0.018, roofY * 1.04, 0.018]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
    ))}
    <mesh position={[0, roofY * 0.45, 0.36]}>
      <boxGeometry args={[0.72, 0.018, 0.02]} />
      <meshStandardMaterial color="#fbbf24" />
    </mesh>
    <mesh position={[0, roofY * 0.85, 0.36]}>
      <boxGeometry args={[0.72, 0.018, 0.02]} />
      <meshStandardMaterial color="#fbbf24" />
    </mesh>
  </group>
);

// --- Encyclopedia Architectural Skin Silhouettes ---
const SkinCrownOrnament: React.FC<{
  skin: ArchitecturalSkin;
  roofY: number;
  isOutdoor: boolean;
}> = ({ skin, roofY, isOutdoor }) => {
  if (isOutdoor) return null;
  switch (skin.silhouette) {
    case 'stepped': // Art Deco
      return (
        <group position={[0, roofY, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.38, 0.07, 0.38]} />
            <meshStandardMaterial color={skin.accentColor} metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.24, 0.07, 0.24]} />
            <meshStandardMaterial color={skin.roofColor} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.015, 0.03, 0.12, 6]} />
            <meshBasicMaterial color={skin.glowColor} />
          </mesh>
        </group>
      );
    case 'turret': // Medieval
      return (
        <group position={[0, roofY, 0]}>
          {[[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.06, z]}>
              <cylinderGeometry args={[0.055, 0.06, 0.12, 6]} />
              <meshStandardMaterial color={skin.roofColor} flatShading roughness={0.85} />
            </mesh>
          ))}
        </group>
      );
    case 'pagoda': // Japanese
      return (
        <group position={[0, roofY, 0]}>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.68, 0.03, 0.68]} />
            <meshStandardMaterial color={skin.roofColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.42, 0.04, 0.42]} />
            <meshStandardMaterial color={skin.accentColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <coneGeometry args={[0.26, 0.11, 4]} />
            <meshStandardMaterial color={skin.roofColor} flatShading />
          </mesh>
        </group>
      );
    case 'neon_fin': // Cyberpunk
      return (
        <group position={[0, 0, 0]}>
          <mesh position={[-0.3, roofY * 0.58, 0.26]}>
            <boxGeometry args={[0.025, roofY * 0.85, 0.08]} />
            <meshBasicMaterial color={skin.accentColor} />
          </mesh>
          <mesh position={[0.3, roofY * 0.58, -0.26]}>
            <boxGeometry args={[0.025, roofY * 0.85, 0.08]} />
            <meshBasicMaterial color={skin.glowColor} />
          </mesh>
          <mesh position={[0, roofY + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.015, 6, 4]} />
            <meshBasicMaterial color={skin.glowColor} />
          </mesh>
        </group>
      );
    case 'green_canopy': // Eco-Futuristic
      return (
        <group position={[0, roofY + 0.03, 0]}>
          <mesh>
            <boxGeometry args={[0.52, 0.04, 0.52]} />
            <meshStandardMaterial color="#15803d" roughness={0.85} />
          </mesh>
          <mesh position={[-0.14, 0.06, 0.1]}>
            <dodecahedronGeometry args={[0.08, 0]} />
            <meshStandardMaterial color="#4ade80" flatShading />
          </mesh>
          <mesh position={[0.14, 0.055, -0.1]}>
            <dodecahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#22c55e" flatShading />
          </mesh>
        </group>
      );
    case 'aero_dome': // Futuristic
      return (
        <group position={[0, roofY, 0]}>
          <mesh scale={[1, 0.58, 1]}>
            <sphereGeometry args={[0.24, 12, 8]} />
            <meshStandardMaterial color={skin.wallColor} metalness={0.5} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.014, 6, 20]} />
            <meshBasicMaterial color={skin.glowColor} />
          </mesh>
        </group>
      );
    case 'terracotta': // Mediterranean
    case 'chalet': // Alpine
    case 'pitched': // Traditional
      return (
        <mesh position={[0, roofY + 0.025, 0]}>
          <boxGeometry args={[0.56, 0.025, 0.56]} />
          <meshStandardMaterial color={skin.roofColor} roughness={0.8} />
        </mesh>
      );
    case 'crown_arch': // Luxury
      return (
        <group position={[0, roofY + 0.02, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.26, 0.02, 6, 20]} />
            <meshStandardMaterial color={skin.accentColor} metalness={0.75} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshBasicMaterial color={skin.glowColor} />
          </mesh>
        </group>
      );
    case 'columned': // Colonial
      return (
        <group position={[0, 0.16, 0.31]}>
          {[-0.22, -0.07, 0.07, 0.22].map((ox, i) => (
            <mesh key={i} position={[ox, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.025, 0.32, 6]} />
              <meshStandardMaterial color={skin.wallColor} roughness={0.6} />
            </mesh>
          ))}
        </group>
      );
    default:
      return null;
  }
};

const PrestigeHalo: React.FC<{ quality: QualityTier; roofY: number; color: string }> = ({
  quality,
  roofY,
  color,
}) => {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = clock.elapsedTime * (quality === 'futuristic' ? 0.9 : 0.35);
    }
  });
  if (quality === 'plain' || quality === 'improved') return null;
  return (
    <mesh
      ref={ringRef}
      position={[0, roofY + (quality === 'futuristic' ? 0.18 : 0.11), 0]}
      rotation={[Math.PI / 2, 0, 0]}
    >
      <torusGeometry args={[quality === 'futuristic' ? 0.32 : 0.27, 0.014, 6, 20]} />
      <meshBasicMaterial color={quality === 'premium' ? '#fbbf24' : color} />
    </mesh>
  );
};

interface Props {
  grid: Grid;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}

export const ExteriorDressingLayer: React.FC<Props> = ({ grid, atmosphereRef }) => {
  const lanternGlowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fde68a' }), []);
  const beaconGlowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fb7185' }), []);

  useFrame(({ clock }) => {
    const night = atmosphereRef.current.lampGlow;
    const pulse = 0.6 + 0.4 * Math.sin(clock.elapsedTime * 3.4);
    lanternGlowMat.color.setHex(night > 0.35 ? 0xfef08a : 0xfde68a);
    beaconGlowMat.color.setHex(pulse > 0.68 ? 0xf43f5e : 0x881337);
  });

  const { buildingProps, roadProps, meadowTufts, flowerClusters, perimeterBollards } = useMemo(() => {
    const bProps: Array<{
      key: string;
      wx: number;
      wz: number;
      roofY: number;
      type: BuildingType;
      level: number;
      condition: number;
      accent: string;
      secondary: string;
      skin: ArchitecturalSkin;
      quality: QualityTier;
      seed: number;
      idx: number;
    }> = [];
    const rProps: Array<{ key: string; wx: number; wz: number; kind: 'signal' | 'hydrant' | 'bins' | 'bus' }> = [];
    const tufts: Array<{ key: string; wx: number; wz: number; scale: number; rot: number; pebble: boolean }> = [];
    const flowers: Array<{ key: string; wx: number; wz: number; color: string; rot: number }> = [];

    const flowerPalette = ['#f472b6', '#fbbf24', '#60a5fa', '#c084fc', '#fb7185', '#fef08a'];
    let idx = 0;

    const gridSize = grid.length || GRID_SIZE;
    const worldOffset = gridSize / 2 - 0.5;
    const toWorld = (x: number, y: number): [number, number] => [x - worldOffset, y - worldOffset];

    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const tile = grid[y]?.[x];
        if (!tile) continue;
        const [wx, wz] = toWorld(x, y);
        const h = tileHash(x, y, 7);

        if (tile.buildingType === BuildingType.None) {
          if (h > 0.66) {
            tufts.push({
              key: `t-${x}-${y}`,
              wx: wx + (tileHash(x, y, 1) - 0.5) * 0.58,
              wz: wz + (tileHash(x, y, 2) - 0.5) * 0.58,
              scale: 0.7 + tileHash(x, y, 3) * 0.7,
              rot: tileHash(x, y, 4) * Math.PI,
              pebble: h > 0.88,
            });
          }
          if (h < 0.2) {
            flowers.push({
              key: `f-${x}-${y}`,
              wx: wx + (tileHash(x, y, 5) - 0.5) * 0.55,
              wz: wz + (tileHash(x, y, 6) - 0.5) * 0.55,
              color: flowerPalette[Math.floor(tileHash(x, y, 9) * flowerPalette.length)],
              rot: tileHash(x, y, 10) * Math.PI,
            });
          }
          continue;
        }

        if (tile.buildingType === BuildingType.Road) {
          const adjRoads =
            (grid[y - 1]?.[x]?.buildingType === BuildingType.Road ? 1 : 0) +
            (grid[y + 1]?.[x]?.buildingType === BuildingType.Road ? 1 : 0) +
            (grid[y]?.[x - 1]?.buildingType === BuildingType.Road ? 1 : 0) +
            (grid[y]?.[x + 1]?.buildingType === BuildingType.Road ? 1 : 0);
          if (adjRoads >= 3) {
            rProps.push({ key: `sig-${x}-${y}`, wx: wx - 0.4, wz: wz - 0.4, kind: 'signal' });
          } else if (h > 0.78) {
            rProps.push({ key: `bus-${x}-${y}`, wx: wx + 0.36, wz: wz - 0.36, kind: 'bus' });
          } else if (h < 0.24) {
            rProps.push({ key: `hyd-${x}-${y}`, wx: wx - 0.38, wz: wz + 0.38, kind: 'hydrant' });
          } else if (h > 0.45 && h < 0.62) {
            rProps.push({ key: `bin-${x}-${y}`, wx: wx + 0.38, wz: wz + 0.38, kind: 'bins' });
          }
          continue;
        }

        if (tile.assetId) continue;

        const subtype = getBuildingSubtype(tile.buildingType, x, y);
        const skin = resolveTileSkin(tile);
        const quality = resolveTileQuality(tile).id;
        const level = tile.level ?? 1;
        bProps.push({
          key: `bp-${x}-${y}-${tile.buildingType}-${level}-${skin.id}-${quality}`,
          wx,
          wz,
          roofY: getRoofHeight(tile.buildingType, level),
          type: tile.buildingType,
          level,
          condition: tile.condition ?? 100,
          accent: skin.accentColor || subtype.accentColor,
          secondary: subtype.secondaryColor,
          skin,
          quality,
          seed: h,
          idx: idx++,
        });
      }
    }

    const edge = gridSize / 2 + 0.08;
    const bollards: Array<[number, number, number]> = [
      [-edge, 0, -edge],
      [edge, 0, -edge],
      [-edge, 0, edge],
      [edge, 0, edge],
    ];

    return {
      buildingProps: bProps,
      roadProps: rProps,
      meadowTufts: tufts,
      flowerClusters: flowers,
      perimeterBollards: bollards,
    };
  }, [grid]);

  return (
    <group raycast={() => null}>
      {perimeterBollards.map((pos, i) => (
        <CornerMooringBollard key={`bol-${i}`} pos={pos} glowMat={beaconGlowMat} />
      ))}

      {/* CC0-inspired roadside furniture */}
      {roadProps.map((rp) => {
        if (rp.kind === 'signal') return <TrafficSignalGantry key={rp.key} pos={[rp.wx, 0, rp.wz]} />;
        if (rp.kind === 'bus') return <BusStopShelter key={rp.key} pos={[rp.wx, 0, rp.wz]} />;
        if (rp.kind === 'hydrant') return <FireHydrant key={rp.key} pos={[rp.wx, 0, rp.wz]} />;
        return <RoadsideBins key={rp.key} pos={[rp.wx, 0, rp.wz]} />;
      })}

      {meadowTufts.map((t) => (
        <group key={t.key} position={[t.wx, 0.01, t.wz]} rotation={[0, t.rot, 0]} scale={t.scale}>
          {t.pebble ? (
            <mesh position={[0, 0.02, 0]}>
              <dodecahedronGeometry args={[0.055, 0]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.92} flatShading />
            </mesh>
          ) : (
            <>
              <mesh position={[0, 0.04, 0]}>
                <coneGeometry args={[0.032, 0.08, 4]} />
                <meshStandardMaterial color="#16a34a" flatShading roughness={0.9} />
              </mesh>
              <mesh position={[0.045, 0.03, 0.02]} rotation={[0, 0, -0.25]}>
                <coneGeometry args={[0.024, 0.06, 4]} />
                <meshStandardMaterial color="#4ade80" flatShading roughness={0.9} />
              </mesh>
            </>
          )}
        </group>
      ))}

      {flowerClusters.map((f) => (
        <group key={f.key} position={[f.wx, 0.01, f.wz]} rotation={[0, f.rot, 0]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.06, 4]} />
            <meshStandardMaterial color="#15803d" />
          </mesh>
          <mesh position={[0, 0.065, 0]}>
            <sphereGeometry args={[0.026, 5, 5]} />
            <meshStandardMaterial color={f.color} roughness={0.7} />
          </mesh>
          <mesh position={[0.07, 0.05, 0.04]}>
            <sphereGeometry args={[0.02, 5, 5]} />
            <meshStandardMaterial color={f.color} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {buildingProps.map((b) => {
        const isCivic =
          b.type === BuildingType.School ||
          b.type === BuildingType.Hospital ||
          b.type === BuildingType.FireStation ||
          b.type === BuildingType.PoliceStation ||
          b.type === BuildingType.Tower;
        const isOutdoor =
          b.type === BuildingType.Park ||
          b.type === BuildingType.Sakura ||
          b.type === BuildingType.Plaza ||
          b.type === BuildingType.Farm ||
          b.type === BuildingType.Windmill;

        // Rooftop pieces were sized for the old shapes and would hang in the air on new ones.
        if (hasSkyline(b.type)) {
          return b.condition < 62
            ? <group key={b.key} position={[b.wx, 0, b.wz]}><ConstructionScaffold roofY={b.roofY} /></group>
            : null;
        }

        return (
          <group key={b.key} position={[b.wx, 0, b.wz]}>
            {/* Encyclopedia Architectural Skin Crown / Silhouette */}
            <SkinCrownOrnament skin={b.skin} roofY={b.roofY} isOutdoor={isOutdoor} />

            {/* Independent Visual Quality Prestige Ring */}
            {!isOutdoor && (
              <PrestigeHalo quality={b.quality} roofY={b.roofY} color={b.skin.glowColor} />
            )}

            {/* Live Scaffolding when building condition < 62% */}
            {!isOutdoor && b.condition < 62 && <ConstructionScaffold roofY={b.roofY} />}

            {b.seed > 0.25 && (
              <YardLantern
                pos={[b.seed > 0.62 ? 0.36 : -0.36, 0, 0.36]}
                glowMat={lanternGlowMat}
              />
            )}

            {b.type === BuildingType.Plaza && (
              <>
                <MarketStall pos={[-0.24, 0, 0.26]} accent={b.accent} secondary={b.secondary} />
                <YardUmbrella pos={[0.28, 0, -0.22]} color={b.accent} />
                <SkyFlagpole pos={[-0.32, 0, -0.32]} color={b.secondary} index={b.idx} />
              </>
            )}
            {(b.type === BuildingType.Park || b.type === BuildingType.Sakura) && (
              <>
                <RooftopPlanter pos={[-0.24, 0, 0.34]} flower={b.accent} />
                {b.level >= 2 && <YardUmbrella pos={[0.28, 0, 0.26]} color={b.accent} />}
              </>
            )}
            {b.type === BuildingType.Farm && (
              <>
                <MarketStall pos={[0.28, 0, 0.3]} accent="#d97706" secondary="#fde047" />
                <SkyFlagpole pos={[-0.34, 0, -0.34]} color="#f59e0b" index={b.idx} />
              </>
            )}
            {b.type === BuildingType.Cafe && (
              <>
                <YardUmbrella pos={[-0.3, 0, 0.34]} color={b.accent} />
                <YardUmbrella pos={[0.28, 0, 0.32]} color={b.secondary} />
                <RooftopPlanter pos={[0, b.roofY, -0.14]} flower={b.accent} />
              </>
            )}
            {b.type === BuildingType.Commercial && (
              <>
                <MiniBillboard pos={[0, b.roofY, 0.14]} color={b.skin.glowColor} />
                <RooftopHvac pos={[-0.18, b.roofY, -0.14]} />
                {b.seed > 0.45 && <RooftopSolar pos={[0.16, b.roofY + 0.02, -0.14]} />}
                {b.level >= 2 && <BeaconAntenna pos={[0.22, b.roofY, 0.12]} glowMat={beaconGlowMat} />}
              </>
            )}
            {b.type === BuildingType.Residential && !isOutdoor && (
              <>
                {b.seed > 0.5 && <RooftopSolar pos={[-0.1, b.roofY + 0.02, -0.05]} />}
                {b.seed <= 0.5 && <RooftopPlanter pos={[0.2, 0, 0.35]} flower={b.accent} />}
                {b.level >= 2 && <RooftopSkylight pos={[0.12, b.roofY, 0.05]} />}
                {b.level >= 3 && <SkyFlagpole pos={[0.28, b.roofY - 0.1, -0.2]} color={b.accent} index={b.idx} />}
              </>
            )}
            {(b.type === BuildingType.Industrial ||
              b.type === BuildingType.Warehouse ||
              b.type === BuildingType.WaterPlant) && (
              <>
                <RooftopWaterTank pos={[-0.18, b.roofY, -0.12]} color={b.accent} />
                <RooftopHvac pos={[0.18, b.roofY, 0.08]} />
                <BeaconAntenna pos={[0.24, b.roofY, -0.18]} glowMat={beaconGlowMat} />
              </>
            )}
            {b.type === BuildingType.BusHub && (
              <>
                <MiniBillboard pos={[0, b.roofY, 0.15]} color="#14b8a6" />
                <SkyFlagpole pos={[-0.32, 0, 0.32]} color="#06b6d4" index={b.idx} />
              </>
            )}
            {isCivic && (
              <>
                <SkyFlagpole pos={[-0.34, 0, 0.34]} color={b.accent} index={b.idx} />
                {b.type !== BuildingType.Tower && <RooftopSkylight pos={[0, b.roofY, 0]} />}
                <BeaconAntenna pos={[0.2, b.roofY, -0.12]} glowMat={beaconGlowMat} />
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};
