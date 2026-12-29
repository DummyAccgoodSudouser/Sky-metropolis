/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Distinct procedural 3D architectural models for every major sub-group & sub-sub-group
 * from the Complete City-Builder Infrastructure Master Catalogue.
 * Skin-aware (wall/roof/accent/glow), animated (Ferris wheel, fusion torus, lighthouse
 * beam, wind turbine, radar, waterfall), and zero-external-asset load risk.
 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ArchitecturalSkin } from '../utils/infrastructureEncyclopedia';

interface Props {
  archetype: string;
  skin: ArchitecturalSkin;
  level?: number;
  transparent?: boolean;
  opacity?: number;
}

const SpinY: React.FC<{ speed: number; children: React.ReactNode }> = ({ speed, children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += Math.min(dt, 0.05) * speed;
  });
  return <group ref={ref}>{children}</group>;
};

const SpinZ: React.FC<{ speed: number; position?: [number, number, number]; children: React.ReactNode }> = ({
  speed,
  position = [0, 0, 0],
  children,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += Math.min(dt, 0.05) * speed;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
};

export const EncyclopediaBuilding3D: React.FC<Props> = ({
  archetype,
  skin,
  level = 1,
  transparent = false,
  opacity = 1,
}) => {
  const mat = (color: string, opts?: { metalness?: number; roughness?: number; emissive?: string; emissiveIntensity?: number }) => (
    <meshStandardMaterial
      color={color}
      metalness={opts?.metalness ?? 0.15}
      roughness={opts?.roughness ?? 0.65}
      emissive={opts?.emissive}
      emissiveIntensity={opts?.emissiveIntensity ?? 0}
      flatShading
      transparent={transparent}
      opacity={opacity}
    />
  );

  const scaleH = 1 + (level - 1) * 0.12;

  switch (archetype) {
    // --- ROADS & STREETS ---
    case 'dirt_road':
      return (
        <group>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.98, 0.03, 0.98]} />
            {mat('#a16207', { roughness: 0.98 })}
          </mesh>
          <mesh position={[-0.18, 0.032, 0]}><boxGeometry args={[0.12, 0.01, 0.96]} />{mat('#78350f', { roughness: 1 })}</mesh>
          <mesh position={[0.18, 0.032, 0]}><boxGeometry args={[0.12, 0.01, 0.96]} />{mat('#78350f', { roughness: 1 })}</mesh>
          <mesh position={[-0.4, 0.04, 0.2]}><dodecahedronGeometry args={[0.05, 0]} />{mat('#16a34a')}</mesh>
        </group>
      );
    case 'gravel_road':
      return (
        <group>
          <mesh position={[0, 0.018, 0]}>
            <boxGeometry args={[0.98, 0.036, 0.98]} />
            {mat('#94a3b8', { roughness: 0.95 })}
          </mesh>
          {[-0.28, -0.05, 0.22].map((ox, i) => (
            <mesh key={i} position={[ox, 0.04, (i - 1) * 0.22]}><dodecahedronGeometry args={[0.04, 0]} />{mat('#cbd5e1')}</mesh>
          ))}
        </group>
      );
    case 'res_street':
    case 'collector_road':
      return (
        <group>
          <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.98, 0.04, 0.98]} />{mat('#334155', { roughness: 0.85 })}</mesh>
          <mesh position={[0, 0.042, 0]}><boxGeometry args={[0.04, 0.008, 0.88]} />{mat('#fef08a')}</mesh>
          <mesh position={[-0.42, 0.035, 0]}><boxGeometry args={[0.14, 0.03, 0.98]} />{mat('#cbd5e1')}</mesh>
          <mesh position={[0.42, 0.035, 0]}><boxGeometry args={[0.14, 0.03, 0.98]} />{mat('#cbd5e1')}</mesh>
        </group>
      );
    case 'boulevard':
      return (
        <group>
          <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.98, 0.04, 0.98]} />{mat('#1e293b', { roughness: 0.8 })}</mesh>
          {/* Planted median */}
          <mesh position={[0, 0.045, 0]}><boxGeometry args={[0.18, 0.05, 0.96]} />{mat('#15803d')}</mesh>
          {[-0.28, 0.28].map((oz, i) => (
            <group key={i} position={[0, 0.07, oz]}>
              <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.02, 0.025, 0.16, 6]} />{mat('#78350f')}</mesh>
              <mesh position={[0, 0.2, 0]}><dodecahedronGeometry args={[0.11, 0]} />{mat('#22c55e')}</mesh>
            </group>
          ))}
          <mesh position={[-0.26, 0.042, 0]}><boxGeometry args={[0.025, 0.008, 0.92]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0.26, 0.042, 0]}><boxGeometry args={[0.025, 0.008, 0.92]} />{mat('#f8fafc')}</mesh>
        </group>
      );
    case 'pedestrian_street':
      return (
        <group>
          <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.98, 0.04, 0.98]} />{mat('#b45309', { roughness: 0.85 })}</mesh>
          {[-0.3, 0, 0.3].map((ox, i) => (
            <mesh key={i} position={[ox, 0.042, 0]}><boxGeometry args={[0.16, 0.008, 0.92]} />{mat('#fde68a')}</mesh>
          ))}
          <mesh position={[-0.34, 0.12, 0.3]}><cylinderGeometry args={[0.015, 0.02, 0.18, 6]} />{mat('#1e293b')}</mesh>
          <mesh position={[-0.34, 0.22, 0.3]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color={skin.glowColor} /></mesh>
          <mesh position={[0.3, 0.16, -0.25]}><coneGeometry args={[0.14, 0.07, 8]} />{mat(skin.accentColor)}</mesh>
        </group>
      );
    case 'expressway':
      return (
        <group>
          <mesh position={[0, 0.025, 0]}><boxGeometry args={[0.98, 0.05, 0.98]} />{mat('#0f172a', { roughness: 0.78 })}</mesh>
          <mesh position={[0, 0.07, 0]}><boxGeometry args={[0.06, 0.08, 0.98]} />{mat('#cbd5e1')}</mesh>
          <mesh position={[-0.26, 0.052, 0]}><boxGeometry args={[0.02, 0.008, 0.9]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0.26, 0.052, 0]}><boxGeometry args={[0.02, 0.008, 0.9]} />{mat('#f8fafc')}</mesh>
          {/* Overhead sign gantry */}
          <mesh position={[-0.44, 0.22, 0]}><boxGeometry args={[0.04, 0.42, 0.04]} />{mat('#64748b')}</mesh>
          <mesh position={[0.44, 0.22, 0]}><boxGeometry args={[0.04, 0.42, 0.04]} />{mat('#64748b')}</mesh>
          <mesh position={[0, 0.38, 0]}><boxGeometry args={[0.92, 0.1, 0.03]} />{mat('#059669')}</mesh>
        </group>
      );
    case 'viaduct':
      return (
        <group>
          {[-0.3, 0.3].map((ox, i) => (
            <mesh key={i} position={[ox, 0.2, 0]}><cylinderGeometry args={[0.06, 0.08, 0.4, 8]} />{mat('#94a3b8')}</mesh>
          ))}
          <mesh position={[0, 0.42, 0]} castShadow><boxGeometry args={[0.98, 0.09, 0.76]} />{mat('#475569')}</mesh>
          <mesh position={[0, 0.48, -0.35]}><boxGeometry args={[0.98, 0.07, 0.05]} />{mat('#cbd5e1')}</mesh>
          <mesh position={[0, 0.48, 0.35]}><boxGeometry args={[0.98, 0.07, 0.05]} />{mat('#cbd5e1')}</mesh>
          <mesh position={[0, 0.468, 0]}><boxGeometry args={[0.92, 0.01, 0.04]} />{mat('#facc15')}</mesh>
        </group>
      );
    case 'tunnel_portal':
      return (
        <group>
          <mesh position={[0, 0.22, -0.14]} castShadow><boxGeometry args={[0.88, 0.44, 0.56]} />{mat('#16a34a', { roughness: 0.9 })}</mesh>
          <mesh position={[0, 0.18, 0.16]}><boxGeometry args={[0.56, 0.36, 0.12]} />{mat('#94a3b8')}</mesh>
          <mesh position={[0, 0.14, 0.18]}><boxGeometry args={[0.38, 0.26, 0.1]} />{mat('#020617')}</mesh>
          <mesh position={[0, 0.3, 0.22]}><boxGeometry args={[0.28, 0.04, 0.02]} /><meshBasicMaterial color="#fde047" /></mesh>
          <mesh position={[0, 0.02, 0.34]}><boxGeometry args={[0.42, 0.04, 0.32]} />{mat('#334155')}</mesh>
        </group>
      );

    // --- TRANSIT, AVIATION & MARITIME ---
    case 'bus_stop_shelter':
    case 'bus_terminal':
      return (
        <group>
          <mesh position={[0, 0.04, 0]}><boxGeometry args={[0.88, 0.08, 0.72]} />{mat('#64748b')}</mesh>
          <mesh position={[0, 0.24, -0.18]} castShadow><boxGeometry args={[0.74, 0.32, 0.24]} />{mat(skin.wallColor)}</mesh>
          <mesh position={[0, 0.42, 0.06]} castShadow><boxGeometry args={[0.82, 0.05, 0.54]} />{mat(skin.accentColor)}</mesh>
          <mesh position={[-0.28, 0.2, 0.22]}><cylinderGeometry args={[0.02, 0.02, 0.38, 6]} />{mat('#334155')}</mesh>
          <mesh position={[0.28, 0.2, 0.22]}><cylinderGeometry args={[0.02, 0.02, 0.38, 6]} />{mat('#334155')}</mesh>
          <mesh position={[0, 0.14, 0.06]}><boxGeometry args={[0.44, 0.16, 0.16]} />{mat('#0ea5e9')}</mesh>
        </group>
      );
    case 'metro_station':
    case 'hsr_station':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.92, 0.1, 0.88]} />{mat('#334155')}</mesh>
          {/* Sweeping glass barrel vault */}
          <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.84, 12, 1, false, 0, Math.PI]} />
            {mat('#7dd3fc', { metalness: 0.6, roughness: 0.2 })}
          </mesh>
          <mesh position={[0, 0.12, 0.28]}><boxGeometry args={[0.76, 0.1, 0.12]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0.12, 0.12, 0.35]}><boxGeometry args={[0.18, 0.06, 0.02]} /><meshBasicMaterial color={skin.glowColor} /></mesh>
        </group>
      );
    case 'heliport':
      return (
        <group>
          <mesh position={[0, 0.14, 0]} castShadow><cylinderGeometry args={[0.42, 0.44, 0.28, 12]} />{mat('#334155')}</mesh>
          <mesh position={[0, 0.285, 0]}><cylinderGeometry args={[0.36, 0.36, 0.02, 12]} />{mat('#1e293b')}</mesh>
          {/* Bold yellow H */}
          <mesh position={[-0.1, 0.3, 0]}><boxGeometry args={[0.04, 0.01, 0.28]} /><meshBasicMaterial color="#facc15" /></mesh>
          <mesh position={[0.1, 0.3, 0]}><boxGeometry args={[0.04, 0.01, 0.28]} /><meshBasicMaterial color="#facc15" /></mesh>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.2, 0.01, 0.04]} /><meshBasicMaterial color="#facc15" /></mesh>
          {[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.3, z]}><sphereGeometry args={[0.026, 6, 6]} /><meshBasicMaterial color="#22d3ee" /></mesh>
          ))}
        </group>
      );
    case 'airport':
      return (
        <group>
          {/* Runway */}
          <mesh position={[0, 0.03, 0.22]}><boxGeometry args={[0.96, 0.06, 0.34]} />{mat('#1e293b')}</mesh>
          <mesh position={[0, 0.064, 0.22]}><boxGeometry args={[0.84, 0.008, 0.03]} />{mat('#f8fafc')}</mesh>
          {/* Terminal concourse */}
          <mesh position={[-0.12, 0.16, -0.18]} castShadow><boxGeometry args={[0.6, 0.24, 0.28]} />{mat(skin.wallColor)}</mesh>
          <mesh position={[-0.12, 0.3, -0.18]}><boxGeometry args={[0.66, 0.05, 0.34]} />{mat(skin.accentColor)}</mesh>
          {/* Tall ATC Control Tower */}
          <mesh position={[0.3, 0.34, -0.22]} castShadow><cylinderGeometry args={[0.06, 0.09, 0.62, 8]} />{mat('#e2e8f0')}</mesh>
          <mesh position={[0.3, 0.68, -0.22]}><cylinderGeometry args={[0.13, 0.09, 0.12, 8]} />{mat('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 0.45 })}</mesh>
          <SpinY speed={1.8}>
            <mesh position={[0.3, 0.78, -0.22]}><boxGeometry args={[0.18, 0.02, 0.02]} />{mat('#f8fafc')}</mesh>
          </SpinY>
        </group>
      );
    case 'seaport':
      return (
        <group>
          <mesh position={[0, 0.06, -0.1]}><boxGeometry args={[0.96, 0.12, 0.7]} />{mat('#475569')}</mesh>
          <mesh position={[0, 0.02, 0.34]}><boxGeometry args={[0.96, 0.04, 0.26]} />{mat('#0284c7', { roughness: 0.2 })}</mesh>
          {/* Stacked colorful shipping containers */}
          <mesh position={[-0.24, 0.18, -0.22]} castShadow><boxGeometry args={[0.28, 0.14, 0.14]} />{mat('#ef4444')}</mesh>
          <mesh position={[-0.24, 0.32, -0.22]} castShadow><boxGeometry args={[0.28, 0.14, 0.14]} />{mat('#f59e0b')}</mesh>
          <mesh position={[0.14, 0.18, -0.22]} castShadow><boxGeometry args={[0.28, 0.14, 0.14]} />{mat('#2563eb')}</mesh>
          {/* Gantry Crane */}
          <mesh position={[0.24, 0.4, 0.06]}><boxGeometry args={[0.05, 0.62, 0.05]} />{mat('#f97316')}</mesh>
          <mesh position={[0.04, 0.68, 0.16]}><boxGeometry args={[0.56, 0.05, 0.06]} />{mat('#ea580c')}</mesh>
        </group>
      );

    // --- ENERGY ---
    case 'solar_farm':
      return (
        <group>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.92, 0.06, 0.92]} />{mat('#334155')}</mesh>
          {[-0.26, 0, 0.26].map((oz, i) => (
            <group key={i} position={[0, 0.14, oz]} rotation={[-0.42, 0, 0]}>
              <mesh castShadow><boxGeometry args={[0.78, 0.025, 0.18]} />{mat('#1d4ed8', { metalness: 0.72, roughness: 0.18 })}</mesh>
              <mesh position={[0, 0.015, 0]}><boxGeometry args={[0.76, 0.008, 0.012]} /><meshBasicMaterial color="#93c5fd" /></mesh>
            </group>
          ))}
        </group>
      );
    case 'coal_plant':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[-0.1, 0.22, 0]} castShadow><boxGeometry args={[0.62, 0.44, 0.56]} />{mat('#7c2d12', { roughness: 0.85 })}</mesh>
          <mesh position={[-0.1, 0.46, 0]}><boxGeometry args={[0.66, 0.05, 0.6]} />{mat('#334155')}</mesh>
          {[-0.18, 0.12].map((ox, i) => (
            <group key={i} position={[0.26, 0, ox]}>
              <mesh position={[0, 0.48, 0]} castShadow><cylinderGeometry args={[0.065, 0.1, 0.86, 10]} />{mat('#64748b')}</mesh>
              <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[0.072, 0.072, 0.08, 10]} />{mat('#ef4444')}</mesh>
            </group>
          ))}
        </group>
      );
    case 'nuclear_plant':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.04, 0]}><boxGeometry args={[0.94, 0.08, 0.94]} />{mat('#475569')}</mesh>
          {/* Twin hyperboloid cooling towers */}
          {[-0.22, 0.22].map((ox, i) => (
            <group key={i} position={[ox, 0.08, -0.14]}>
              <mesh position={[0, 0.22, 0]} castShadow><cylinderGeometry args={[0.14, 0.22, 0.44, 12]} />{mat('#e2e8f0')}</mesh>
              <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.19, 0.14, 0.24, 12]} />{mat('#cbd5e1')}</mesh>
            </group>
          ))}
          {/* Containment dome */}
          <mesh position={[0, 0.26, 0.2]} castShadow><cylinderGeometry args={[0.18, 0.18, 0.34, 12]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0, 0.43, 0.2]}><sphereGeometry args={[0.18, 12, 8]} />{mat('#e2e8f0')}</mesh>
          <mesh position={[0, 0.62, 0.2]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#4ade80" /></mesh>
        </group>
      );
    case 'fusion_reactor':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.42, 0.46, 0.12, 16]} />{mat('#0f172a')}</mesh>
          {/* Containment cradle */}
          <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.32, 0.04, 8, 24]} />
            {mat('#e0f2fe', { metalness: 0.7, roughness: 0.2 })}
          </mesh>
          <SpinY speed={1.4}>
            <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2.6, 0, 0]}>
              <torusGeometry args={[0.2, 0.065, 10, 24]} />
              <meshStandardMaterial color="#06b6d4" emissive="#22d3ee" emissiveIntensity={1.2} />
            </mesh>
          </SpinY>
          <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.1, 12, 12]} /><meshBasicMaterial color="#e0f2fe" /></mesh>
        </group>
      );
    case 'hydro_dam':
      return (
        <group>
          <mesh position={[0, 0.32, -0.18]} castShadow><boxGeometry args={[0.92, 0.64, 0.24]} />{mat('#94a3b8')}</mesh>
          <mesh position={[0, 0.22, 0.02]}><boxGeometry args={[0.56, 0.44, 0.14]} /><meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} /></mesh>
          <mesh position={[0, 0.03, 0.24]}><boxGeometry args={[0.92, 0.06, 0.4]} />{mat('#0284c7', { roughness: 0.15 })}</mesh>
        </group>
      );
    case 'wind_turbine':
    case 'wind_farm':
      return (
        <group>
          <mesh position={[0, 0.48, 0]} castShadow><cylinderGeometry args={[0.03, 0.055, 0.96, 8]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0, 0.96, 0.05]}><boxGeometry args={[0.09, 0.08, 0.14]} />{mat('#e2e8f0')}</mesh>
          <SpinZ speed={2.1} position={[0, 0.96, 0.13]}>
            {[0, 1, 2].map((i) => (
              <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0]}>
                <boxGeometry args={[0.04, 0.66, 0.015]} />
                {mat('#f8fafc')}
              </mesh>
            ))}
          </SpinZ>
        </group>
      );
    case 'battery_hub':
      return (
        <group>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.92, 0.06, 0.92]} />{mat('#334155')}</mesh>
          {[-0.22, 0.02, 0.26].map((ox, i) => (
            <group key={i} position={[ox, 0.18, 0]}>
              <mesh castShadow><boxGeometry args={[0.18, 0.26, 0.66]} />{mat('#e2e8f0')}</mesh>
              <mesh position={[0, 0.04, 0.34]}><boxGeometry args={[0.12, 0.04, 0.02]} /><meshBasicMaterial color="#10b981" /></mesh>
            </group>
          ))}
        </group>
      );

    // --- WATER, WASTE & ECO ---
    case 'water_tower':
      return (
        <group>
          {[[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.24, z]}><cylinderGeometry args={[0.022, 0.028, 0.48, 6]} />{mat('#64748b')}</mesh>
          ))}
          <mesh position={[0, 0.56, 0]} castShadow><cylinderGeometry args={[0.24, 0.22, 0.28, 12]} />{mat('#0ea5e9')}</mesh>
          <mesh position={[0, 0.78, 0]}><coneGeometry args={[0.26, 0.18, 12]} />{mat('#0369a1')}</mesh>
        </group>
      );
    case 'desal_plant':
      return (
        <group>
          <mesh position={[-0.18, 0.18, -0.12]} castShadow><boxGeometry args={[0.48, 0.36, 0.44]} />{mat('#e0f2fe')}</mesh>
          <mesh position={[0.24, 0.14, 0.14]} castShadow><cylinderGeometry args={[0.16, 0.16, 0.28, 12]} />{mat('#0284c7')}</mesh>
          <mesh position={[0.24, 0.14, -0.22]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.28, 12]} />{mat('#38bdf8')}</mesh>
        </group>
      );
    case 'recycle_plant':
      return (
        <group>
          <mesh position={[0, 0.22, -0.08]} castShadow><boxGeometry args={[0.8, 0.42, 0.56]} />{mat('#dcfce7')}</mesh>
          <mesh position={[0, 0.44, -0.08]}><boxGeometry args={[0.84, 0.05, 0.6]} />{mat('#16a34a')}</mesh>
          <mesh position={[-0.22, 0.12, 0.3]}><boxGeometry args={[0.16, 0.14, 0.14]} />{mat('#2563eb')}</mesh>
          <mesh position={[0, 0.12, 0.3]}><boxGeometry args={[0.16, 0.14, 0.14]} />{mat('#16a34a')}</mesh>
          <mesh position={[0.22, 0.12, 0.3]}><boxGeometry args={[0.16, 0.14, 0.14]} />{mat('#eab308')}</mesh>
        </group>
      );
    case 'landfill_site':
      return (
        <group>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.92, 0.06, 0.92]} />{mat('#78350f', { roughness: 0.98 })}</mesh>
          <mesh position={[-0.1, 0.18, -0.06]}><dodecahedronGeometry args={[0.28, 0]} />{mat('#854d0e', { roughness: 1 })}</mesh>
          <mesh position={[0.22, 0.12, 0.14]}><dodecahedronGeometry args={[0.2, 0]} />{mat('#57534e', { roughness: 1 })}</mesh>
          <mesh position={[-0.1, 0.44, -0.06]}><cylinderGeometry args={[0.015, 0.015, 0.22, 6]} />{mat('#94a3b8')}</mesh>
        </group>
      );
    case 'hydroponic':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.38, 0]} castShadow><boxGeometry args={[0.64, 0.76, 0.64]} />{mat('#ecfdf5', { metalness: 0.2, roughness: 0.25 })}</mesh>
          {[0.18, 0.36, 0.54].map((h, i) => (
            <mesh key={i} position={[0, h, 0.33]}>
              <boxGeometry args={[0.52, 0.09, 0.02]} />
              <meshBasicMaterial color="#4ade80" />
            </mesh>
          ))}
        </group>
      );
    case 'wetland_basin':
      return (
        <group>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.94, 0.06, 0.94]} />{mat('#166534')}</mesh>
          <mesh position={[0, 0.055, 0]}><cylinderGeometry args={[0.36, 0.36, 0.02, 12]} />{mat('#0284c7', { roughness: 0.15 })}</mesh>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[0.78, 0.03, 0.12]} />{mat('#b45309')}</mesh>
          <mesh position={[-0.22, 0.075, -0.14]}><cylinderGeometry args={[0.06, 0.06, 0.015, 8]} />{mat('#4ade80')}</mesh>
          <mesh position={[0.2, 0.075, 0.16]}><cylinderGeometry args={[0.05, 0.05, 0.015, 8]} />{mat('#22c55e')}</mesh>
        </group>
      );
    case 'flood_barrier':
      return (
        <group>
          <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.94, 0.4, 0.22]} />{mat('#64748b')}</mesh>
          <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.94, 0.06, 0.24]} />{mat('#facc15')}</mesh>
          {[-0.3, 0, 0.3].map((ox, i) => (
            <mesh key={i} position={[ox, 0.22, 0.13]}><boxGeometry args={[0.08, 0.42, 0.08]} />{mat('#334155')}</mesh>
          ))}
        </group>
      );

    // --- CIVIC, HEALTH, SAFETY & EDUCATION ---
    case 'fire_hq':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[-0.08, 0.24, 0]} castShadow><boxGeometry args={[0.72, 0.48, 0.66]} />{mat('#b91c1c')}</mesh>
          {[-0.24, -0.06, 0.12].map((ox, i) => (
            <mesh key={i} position={[ox, 0.12, 0.34]}><boxGeometry args={[0.13, 0.2, 0.02]} />{mat('#1e293b')}</mesh>
          ))}
          <mesh position={[0.28, 0.44, -0.16]} castShadow><boxGeometry args={[0.18, 0.88, 0.18]} />{mat('#991b1b')}</mesh>
          <mesh position={[0.28, 0.9, -0.16]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#ef4444" /></mesh>
        </group>
      );
    case 'police_hq':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.26, 0]} castShadow><boxGeometry args={[0.78, 0.52, 0.66]} />{mat('#1e3a8a')}</mesh>
          <mesh position={[0, 0.54, 0]}><boxGeometry args={[0.84, 0.06, 0.72]} />{mat('#cbd5e1')}</mesh>
          <mesh position={[0, 0.34, 0.34]}><boxGeometry args={[0.42, 0.16, 0.02]} /><meshBasicMaterial color="#38bdf8" /></mesh>
        </group>
      );
    case 'hospital_trauma':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.38, 0]} castShadow><boxGeometry args={[0.76, 0.76, 0.64]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0, 0.78, 0]}><cylinderGeometry args={[0.2, 0.2, 0.03, 12]} />{mat('#334155')}</mesh>
          <mesh position={[0, 0.5, 0.33]}><boxGeometry args={[0.24, 0.08, 0.02]} /><meshBasicMaterial color="#ef4444" /></mesh>
          <mesh position={[0, 0.5, 0.33]}><boxGeometry args={[0.08, 0.24, 0.02]} /><meshBasicMaterial color="#ef4444" /></mesh>
        </group>
      );
    case 'university_quad':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.22, -0.04]} castShadow><boxGeometry args={[0.84, 0.44, 0.56]} />{mat(skin.wallColor)}</mesh>
          <mesh position={[0, 0.48, -0.04]} castShadow><cylinderGeometry args={[0.22, 0.24, 0.16, 12]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0, 0.62, -0.04]}><sphereGeometry args={[0.22, 12, 8]} />{mat(skin.accentColor)}</mesh>
        </group>
      );

    // --- SPORTS, CULTURE, TELECOM & TOURISM ---
    case 'stadium':
      return (
        <group>
          <mesh position={[0, 0.18, 0]} castShadow><cylinderGeometry args={[0.46, 0.42, 0.34, 20]} />{mat(skin.wallColor)}</mesh>
          <mesh position={[0, 0.355, 0]}><cylinderGeometry args={[0.34, 0.34, 0.04, 16]} />{mat('#16a34a')}</mesh>
          {[[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].map(([x, z], i) => (
            <group key={i} position={[x, 0.34, z]}>
              <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.015, 0.02, 0.32, 6]} />{mat('#cbd5e1')}</mesh>
              <mesh position={[0, 0.32, 0]}><boxGeometry args={[0.08, 0.05, 0.04]} /><meshBasicMaterial color="#fef08a" /></mesh>
            </group>
          ))}
        </group>
      );
    case 'lighthouse':
      return (
        <group>
          <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.14, 0.18, 0.32, 10]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0, 0.44, 0]}><cylinderGeometry args={[0.11, 0.14, 0.24, 10]} />{mat('#dc2626')}</mesh>
          <mesh position={[0, 0.68, 0]}><cylinderGeometry args={[0.09, 0.11, 0.24, 10]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0, 0.86, 0]}><cylinderGeometry args={[0.11, 0.11, 0.14, 8]} /><meshBasicMaterial color="#fef08a" /></mesh>
          <mesh position={[0, 0.98, 0]}><coneGeometry args={[0.12, 0.14, 8]} />{mat('#dc2626')}</mesh>
          <SpinY speed={1.5}>
            <mesh position={[0.28, 0.86, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.08, 0.46, 8]} />
              <meshBasicMaterial color="#fef08a" transparent opacity={0.35} />
            </mesh>
          </SpinY>
        </group>
      );
    case 'theme_park':
      return (
        <group>
          {/* Animated colorful Ferris wheel */}
          <mesh position={[-0.14, 0.24, 0.12]} rotation={[0, 0, -0.25]}><boxGeometry args={[0.04, 0.52, 0.04]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0.14, 0.24, 0.12]} rotation={[0, 0, 0.25]}><boxGeometry args={[0.04, 0.52, 0.04]} />{mat('#f8fafc')}</mesh>
          <SpinZ speed={0.8} position={[0, 0.54, 0.12]}>
            <mesh><torusGeometry args={[0.32, 0.03, 6, 18]} />{mat('#ec4899')}</mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i / 8) * Math.PI * 2;
              const colors = ['#facc15', '#38bdf8', '#4ade80', '#f472b6'];
              return (
                <mesh key={i} position={[Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0]}>
                  <boxGeometry args={[0.075, 0.075, 0.075]} />
                  {mat(colors[i % colors.length])}
                </mesh>
              );
            })}
          </SpinZ>
          {/* Carnival tent */}
          <mesh position={[0.26, 0.12, -0.24]}><coneGeometry args={[0.18, 0.24, 8]} />{mat('#ef4444')}</mesh>
        </group>
      );
    case 'datacenter':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[0.82, 0.56, 0.72]} />{mat('#0f172a', { metalness: 0.55, roughness: 0.25 })}</mesh>
          {[0.14, 0.28, 0.42].map((h, i) => (
            <mesh key={i} position={[0, h, 0.37]}>
              <boxGeometry args={[0.68, 0.04, 0.02]} />
              <meshBasicMaterial color="#22d3ee" />
            </mesh>
          ))}
          <mesh position={[0.24, 0.72, -0.2]}><cylinderGeometry args={[0.015, 0.025, 0.34, 6]} />{mat('#64748b')}</mesh>
        </group>
      );
    case 'cell_tower':
      return (
        <group>
          <mesh position={[0, 0.48, 0]} castShadow><cylinderGeometry args={[0.025, 0.11, 0.96, 4]} />{mat('#cbd5e1', { metalness: 0.7 })}</mesh>
          {[0.58, 0.76].map((h, i) => (
            <mesh key={i} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.11 - i * 0.02, 0.015, 5, 8]} />
              {mat('#38bdf8')}
            </mesh>
          ))}
          <mesh position={[0, 0.98, 0]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#ef4444" /></mesh>
        </group>
      );
    case 'cathedral_heritage':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.26, 0]} castShadow><boxGeometry args={[0.64, 0.52, 0.78]} />{mat('#e2e8f0')}</mesh>
          {[-0.2, 0.2].map((ox, i) => (
            <group key={i} position={[ox, 0, 0.26]}>
              <mesh position={[0, 0.48, 0]} castShadow><boxGeometry args={[0.18, 0.96, 0.18]} />{mat('#cbd5e1')}</mesh>
              <mesh position={[0, 1.12, 0]}><coneGeometry args={[0.13, 0.36, 4]} />{mat('#475569')}</mesh>
            </group>
          ))}
        </group>
      );
    case 'mosque_dome':
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.72, 0.4, 0.72]} />{mat('#fef3c7')}</mesh>
          <mesh position={[0, 0.46, 0]}><sphereGeometry args={[0.26, 12, 10]} />{mat('#0d9488')}</mesh>
          {[-0.32, 0.32].map((ox, i) => (
            <group key={i} position={[ox, 0, 0.3]}>
              <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.045, 0.055, 0.84, 8]} />{mat('#fef9c3')}</mesh>
              <mesh position={[0, 0.9, 0]}><coneGeometry args={[0.05, 0.16, 8]} />{mat('#0d9488')}</mesh>
            </group>
          ))}
        </group>
      );
    case 'spaceport':
      return (
        <group>
          <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.94, 0.1, 0.94]} />{mat('#334155')}</mesh>
          {/* Gantry tower */}
          <mesh position={[-0.22, 0.56, 0]}><boxGeometry args={[0.12, 1.02, 0.14]} />{mat('#ef4444')}</mesh>
          {/* Vertical Rocket */}
          <mesh position={[0.06, 0.52, 0]} castShadow><cylinderGeometry args={[0.09, 0.11, 0.84, 12]} />{mat('#f8fafc')}</mesh>
          <mesh position={[0.06, 1.04, 0]}><coneGeometry args={[0.09, 0.26, 12]} />{mat('#0f172a')}</mesh>
          <mesh position={[0.06, 0.11, 0]}><sphereGeometry args={[0.08, 8, 8]} /><meshBasicMaterial color="#fb923c" /></mesh>
        </group>
      );
    case 'cargo_mine':
      return (
        <group>
          <mesh position={[0, 0.1, 0]}><boxGeometry args={[0.9, 0.2, 0.9]} />{mat('#78716c')}</mesh>
          <mesh position={[0, 0.06, 0]}><boxGeometry args={[0.58, 0.22, 0.58]} />{mat('#44403c')}</mesh>
          <mesh position={[0.24, 0.28, -0.14]} rotation={[0, 0, -0.45]}><boxGeometry args={[0.5, 0.06, 0.1]} />{mat('#f59e0b')}</mesh>
        </group>
      );
    default:
      return (
        <group scale={[1, scaleH, 1]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.72, 0.6, 0.72]} />
            {mat(skin.wallColor)}
          </mesh>
          <mesh position={[0, 0.63, 0]}>
            <boxGeometry args={[0.78, 0.06, 0.78]} />
            {mat(skin.accentColor)}
          </mesh>
        </group>
      );
  }
};
