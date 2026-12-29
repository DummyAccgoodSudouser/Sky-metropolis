/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import GlbInterior from './GlbInterior';
import * as THREE from 'three';
import {
  BuildingEntity,
  BuildingType,
  DayPhase,
  MaterialType,
  MaterialsInventory,
  SelectedBuildingInfo,
} from '../types';
import { BUILDINGS } from '../constants';
import {
  MATERIAL_META,
  MAX_BUILDING_LEVEL,
  canAffordUpgrade,
  getBuildingInteriorRole,
  getLevelMultiplier,
  getUpgradeCost,
} from '../utils/simulation';
import { soundEngine } from '../utils/proceduralAssets';
import BlockyPerson from './BlockyPerson';
import { OutdoorCourtyardDecor, UniversalInteriorDecor } from './InteriorDecorPack';
import { BuildingSubtypeInfo, getBuildingSubtype } from '../utils/subtypes';
import { assignBuildingRecipe } from '../utils/cityboundEngine';
import {
  ARCHITECTURAL_SKINS,
  ArchitecturalSkin,
  BuildingDependencyReport,
  INFRA_TIERS,
  InfraTier,
  QUALITY_TIERS,
  QualityTier,
  SkinId,
  getPrimaryAssetForBuilding,
  getQualityTier,
} from '../utils/infrastructureEncyclopedia';

interface BuildingInteriorViewProps {
  building: SelectedBuildingInfo;
  entity?: BuildingEntity | null;
  tileSkin?: ArchitecturalSkin;
  tileQuality?: QualityTier;
  tileTier?: InfraTier;
  dependencyReport?: BuildingDependencyReport | null;
  money: number;
  materials: MaterialsInventory;
  dayPhase: DayPhase;
  onClose: () => void;
  onUpgrade: (x: number, y: number) => void;
  onRepair?: (x: number, y: number) => void;
  onHarvest: (material: MaterialType, qty: number, label: string) => void;
  onCheerPerson: (message: string) => void;
  onUpdateStyle?: (x: number, y: number, patch: { skin?: SkinId; visualQuality?: QualityTier; infraTier?: InfraTier }) => void;
}

const RotatingGear: React.FC<{ position: [number, number, number]; radius: number; speed: number; color: string }> = ({
  position,
  radius,
  speed,
  color,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z += dt * speed;
  });
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, 0.25, 12]} />
        <meshStandardMaterial color={color} metalness={0.75} roughness={0.28} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * (radius + 0.14), Math.sin(a) * (radius + 0.14), 0]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.3, 0.18, 0.22]} />
            <meshStandardMaterial color={color} metalness={0.75} roughness={0.28} />
          </mesh>
        );
      })}
    </group>
  );
};

const MovingCrate: React.FC = () => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const x = ((clock.elapsedTime * 1.1) % 5.4) - 2.7;
      ref.current.position.x = x;
    }
  });
  return (
    <mesh ref={ref} position={[0, 0.96, -1.6]} castShadow>
      <boxGeometry args={[0.58, 0.45, 0.58]} />
      <meshStandardMaterial color="#d97706" flatShading roughness={0.85} />
    </mesh>
  );
};

const InteriorScene: React.FC<{
  type: BuildingType;
  level: number;
  dayPhase: DayPhase;
  subtype: BuildingSubtypeInfo;
  skin?: ArchitecturalSkin;
  onStationClick: () => void;
  onPersonClick: (msg: string) => void;
}> = ({ type, level, dayPhase, subtype, skin, onStationClick, onPersonClick }) => {
  const isNight = dayPhase === 'night' || dayPhase === 'dusk';
  const role = useMemo(() => getBuildingInteriorRole(type), [type]);

  const skyOutside = isNight ? '#0f1c3a' : dayPhase === 'sunset' ? '#fb923c' : dayPhase === 'dawn' ? '#fde68a' : '#7dd3fc';
  const isOutdoor = type === BuildingType.Park || type === BuildingType.Sakura || type === BuildingType.Plaza || type === BuildingType.Farm;

  const floorColor =
    type === BuildingType.Cafe
      ? '#7c5338'
      : type === BuildingType.Commercial
      ? '#cbd5e1'
      : type === BuildingType.Industrial
      ? '#475569'
      : type === BuildingType.Residential
      ? '#92623a'
      : type === BuildingType.Tower
      ? '#312e81'
      : type === BuildingType.Windmill
      ? '#334155'
      : type === BuildingType.Farm
      ? '#4d7c0f'
      : type === BuildingType.School
      ? '#d6bfa0'
      : type === BuildingType.Hospital
      ? '#e2e8f0'
      : type === BuildingType.FireStation
      ? '#475569'
      : type === BuildingType.PoliceStation
      ? '#334155'
      : type === BuildingType.BusHub
      ? '#64748b'
      : type === BuildingType.Warehouse
      ? '#52525b'
      : type === BuildingType.WaterPlant
      ? '#155e75'
      : '#10b981';

  const wallColor =
    type === BuildingType.Cafe
      ? '#fef3c7'
      : type === BuildingType.Commercial
      ? '#e2e8f0'
      : type === BuildingType.Industrial
      ? '#334155'
      : type === BuildingType.Residential
      ? '#fde68a'
      : type === BuildingType.Tower
      ? '#4c1d95'
      : type === BuildingType.School
      ? '#fef9c3'
      : type === BuildingType.Hospital
      ? '#f1f5f9'
      : type === BuildingType.FireStation
      ? '#7f1d1d'
      : type === BuildingType.PoliceStation
      ? '#1e3a8a'
      : type === BuildingType.BusHub
      ? '#0f766e'
      : type === BuildingType.Warehouse
      ? '#3f3f46'
      : type === BuildingType.WaterPlant
      ? '#0c4a6e'
      : '#1e293b';

  const activeFloorColor = isOutdoor ? floorColor : (skin?.floorColor ?? floorColor);
  const activeWallColor = isOutdoor ? wallColor : (skin?.wallColor ?? wallColor);

  const pickChatter = (i: number) => role.chatter[i % role.chatter.length];

  return (
    <>
      <color attach="background" args={[isOutdoor ? skyOutside : isNight ? '#0f172a' : '#1e293b']} />
      <ambientLight intensity={isNight ? 0.5 : 0.72} />
      <directionalLight position={[6, 10, 8]} intensity={isNight ? 0.85 : 1.5} color={isNight ? '#c7d2fe' : '#fff7ed'} castShadow />
      <pointLight position={[0, 4.2, 0]} intensity={isNight ? 2.4 : 1.2} color="#fde68a" distance={14} decay={1.6} />

      {/* Floor Slab */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[9.2, 0.3, 9.2]} />
        <meshStandardMaterial color={activeFloorColor} roughness={0.85} flatShading />
      </mesh>

      {/* Cozy Cutaway Back & Left Walls (hidden for outdoor courtyards) */}
      {!isOutdoor && (
        <group>
          <mesh position={[0, 2.2, -4.45]} receiveShadow>
            <boxGeometry args={[9.2, 4.4, 0.3]} />
            <meshStandardMaterial color={activeWallColor} roughness={0.9} flatShading />
          </mesh>
          <mesh position={[-4.45, 2.2, 0]} receiveShadow>
            <boxGeometry args={[0.3, 4.4, 9.2]} />
            <meshStandardMaterial color={activeWallColor} roughness={0.9} flatShading />
          </mesh>
          {/* Large glowing window showing live time-of-day sky */}
          <mesh position={[0, 2.35, -4.28]}>
            <boxGeometry args={[3.6, 1.9, 0.08]} />
            <meshBasicMaterial color={skyOutside} />
          </mesh>
          <mesh position={[0, 2.35, -4.22]}>
            <boxGeometry args={[0.1, 1.92, 0.1]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, 2.35, -4.22]}>
            <boxGeometry args={[3.64, 0.1, 0.1]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        </group>
      )}

      {/* === 20+ Prop Universal Interior or Courtyard Decoration Pack === */}
      {isOutdoor ? (
        <OutdoorCourtyardDecor subtype={subtype} level={level} isNight={isNight} />
      ) : (
        <UniversalInteriorDecor subtype={subtype} level={level} isNight={isNight} />
      )}

      {/* === Building-Specific Interactive Props & Workstations === */}
      {type === BuildingType.Cafe && (
        <group>
          {/* Espresso Counter (clickable to brew coffee!) */}
          <group position={[0, 0, -2.1]} onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.8, 1.1, 1.0]} />
              <meshStandardMaterial color="#78350f" flatShading />
            </mesh>
            <mesh position={[0, 1.12, 0]} castShadow>
              <boxGeometry args={[4.0, 0.1, 1.15]} />
              <meshStandardMaterial color="#fef3c7" flatShading />
            </mesh>
            {/* Shiny espresso machine */}
            <mesh position={[-0.9, 1.48, 0]} castShadow>
              <boxGeometry args={[0.9, 0.65, 0.6]} />
              <meshStandardMaterial color="#ea580c" metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Warm steaming coffee mugs */}
            <mesh position={[0.4, 1.28, 0.1]}>
              <cylinderGeometry args={[0.12, 0.1, 0.22, 8]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            <mesh position={[0.85, 1.28, 0.05]}>
              <cylinderGeometry args={[0.12, 0.1, 0.22, 8]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          </group>
          {/* Round Cafe Tables */}
          {[-2.2, 2.2].map((tx, i) => (
            <group key={i} position={[tx, 0, 1.8]}>
              <mesh position={[0, 0.45, 0]} castShadow>
                <cylinderGeometry args={[0.08, 0.12, 0.9, 8]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.72, 0.72, 0.08, 12]} />
                <meshStandardMaterial color="#fde68a" />
              </mesh>
              <mesh position={[0.15, 1.06, 0]}>
                <cylinderGeometry args={[0.09, 0.08, 0.18, 8]} />
                <meshStandardMaterial color="#fb923c" />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {type === BuildingType.Commercial && (
        <group>
          {/* Retail shelves & clickable checkout counter */}
          <group position={[-2.4, 0, -2.6]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[2.2, 2.2, 0.7]} />
              <meshStandardMaterial color="#475569" flatShading />
            </mesh>
            {[0.6, 1.2, 1.8].map((sy, i) => (
              <mesh key={i} position={[0, sy, 0.22]}>
                <boxGeometry args={[1.8, 0.28, 0.3]} />
                <meshStandardMaterial color={i === 1 ? '#60a5fa' : '#fbbf24'} flatShading />
              </mesh>
            ))}
          </group>
          <group position={[1.4, 0, -1.2]} onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.6, 1.1, 0.95]} />
              <meshStandardMaterial color="#2563eb" flatShading />
            </mesh>
            <mesh position={[0.6, 1.32, 0]} castShadow>
              <boxGeometry args={[0.58, 0.45, 0.45]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
            <mesh position={[-0.6, 1.3, 0]} castShadow>
              <boxGeometry args={[0.55, 0.42, 0.45]} />
              <meshStandardMaterial color="#fbbf24" />
            </mesh>
          </group>
        </group>
      )}

      {type === BuildingType.Industrial && (
        <group>
          {/* Moving Conveyor Belt (clickable to forge steel!) */}
          <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
            <mesh position={[0, 0.58, -1.6]} castShadow receiveShadow>
              <boxGeometry args={[6.2, 0.3, 1.1]} />
              <meshStandardMaterial color="#1e293b" metalness={0.5} />
            </mesh>
            <MovingCrate />
          </group>
          {/* Glowing Forge Furnace */}
          <group position={[-2.9, 0, 1.5]} onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
            <mesh position={[0, 1.2, 0]} castShadow>
              <boxGeometry args={[1.8, 2.4, 1.8]} />
              <meshStandardMaterial color="#475569" flatShading />
            </mesh>
            <mesh position={[0.91, 0.85, 0]}>
              <boxGeometry args={[0.08, 1.1, 0.95]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
          </group>
          <pointLight position={[-1.4, 1.1, 1.5]} color="#fb923c" intensity={3} distance={6} />
        </group>
      )}

      {type === BuildingType.Residential && (
        <group>
          {/* Cozy Living Room Rug */}
          <mesh position={[0, 0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[4.4, 3.2]} />
            <meshStandardMaterial color="#f87171" roughness={0.95} />
          </mesh>
          {/* Bed / Sofa */}
          <group position={[-2.2, 0, -2.2]} onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[2.2, 0.7, 1.6]} />
              <meshStandardMaterial color="#e2e8f0" flatShading />
            </mesh>
            <mesh position={[-0.75, 0.78, 0]} castShadow>
              <boxGeometry args={[0.6, 0.25, 1.3]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
          </group>
          {/* Detailed Bookshelf with Colorful Books (clear of window) */}
          <group position={[3.25, 0, -3.75]}>
            <mesh position={[0, 1.25, 0]} castShadow>
              <boxGeometry args={[1.65, 2.5, 0.55]} />
              <meshStandardMaterial color="#78350f" flatShading />
            </mesh>
            {[0.55, 1.15, 1.75].map((sy, idx) => (
              <group key={idx} position={[0, sy, 0.09]}>
                <mesh>
                  <boxGeometry args={[1.4, 0.06, 0.48]} />
                  <meshStandardMaterial color="#92400e" />
                </mesh>
                {[-0.45, -0.15, 0.15, 0.45].map((bx, bi) => (
                  <mesh key={bi} position={[bx, 0.22, 0.06]} castShadow>
                    <boxGeometry args={[0.22, 0.34 + ((idx + bi) % 2) * 0.08, 0.34]} />
                    <meshStandardMaterial
                      color={['#38bdf8', '#fbbf24', '#f87171', '#34d399', '#c084fc'][(idx * 3 + bi) % 5]}
                      flatShading
                    />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
          {/* Warm Framed Painting on Left Wall */}
          <group position={[-4.26, 2.25, 0.5]}>
            <mesh>
              <boxGeometry args={[0.08, 1.35, 1.85]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0.03, 0, 0]}>
              <boxGeometry args={[0.05, 1.1, 1.6]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
            <mesh position={[0.05, 0.2, 0.3]}>
              <boxGeometry args={[0.03, 0.28, 0.28]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
            <mesh position={[0.05, -0.25, -0.1]}>
              <boxGeometry args={[0.03, 0.45, 1.35]} />
              <meshStandardMaterial color="#10b981" />
            </mesh>
          </group>
          {/* Glowing Floor Lamp */}
          <group position={[-3.5, 0, -3.2]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.14, 2.1, 8]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.3, 0.48, 0.55, 8]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.65} />
            </mesh>
          </group>
        </group>
      )}

      {(type === BuildingType.Sakura || type === BuildingType.Park || type === BuildingType.Plaza) && (
        <group>
          {/* Courtyard Pond or Fountain */}
          <group position={[0, 0.08, -0.8]} onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
            <mesh receiveShadow>
              <cylinderGeometry args={[2.0, 2.1, 0.22, 16]} />
              <meshStandardMaterial color="#cbd5e1" flatShading />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[1.7, 1.7, 0.08, 16]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.12} metalness={0.45} />
            </mesh>
          </group>
          {/* Oversized Stylized Trees */}
          {[-2.8, 2.8].map((tx, i) => (
            <group key={i} position={[tx, 0, -2.6]}>
              <mesh position={[0, 1.1, 0]} castShadow>
                <cylinderGeometry args={[0.25, 0.32, 2.2, 8]} />
                <meshStandardMaterial color="#78350f" flatShading />
              </mesh>
              <mesh position={[0, 2.5, 0]} castShadow>
                <sphereGeometry args={[1.35, 10, 10]} />
                <meshStandardMaterial color={type === BuildingType.Sakura ? '#fbcfe8' : '#22c55e'} flatShading />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {(type === BuildingType.Tower || type === BuildingType.Windmill) && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {/* Giant glowing golden gears / turbine hub */}
          <RotatingGear position={[-1.0, 2.4, -3.5]} radius={1.25} speed={0.8} color={type === BuildingType.Tower ? '#fbbf24' : '#38bdf8'} />
          <RotatingGear position={[1.15, 2.4, -3.5]} radius={0.95} speed={-1.05} color={type === BuildingType.Tower ? '#f59e0b' : '#e2e8f0'} />
          {/* Control Console */}
          <mesh position={[0, 0.55, -1.5]} castShadow>
            <boxGeometry args={[2.8, 1.1, 1.1]} />
            <meshStandardMaterial color="#1e293b" flatShading />
          </mesh>
          <mesh position={[0, 1.15, -1.35]}>
            <boxGeometry args={[2.0, 0.14, 0.45]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </group>
      )}

      {/* --- BESPOKE: Farm --- */}
      {type === BuildingType.Farm && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {/* Red barn backdrop */}
          <mesh position={[0, 1.35, -3.1]} castShadow>
            <boxGeometry args={[5.0, 2.7, 2.0]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.85} flatShading />
          </mesh>
          <mesh position={[0, 3.0, -3.1]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[3.9, 1.4, 4]} />
            <meshStandardMaterial color="#7c2d12" roughness={0.9} flatShading />
          </mesh>
          {/* Crop rows */}
          {[-2.4, -0.8, 0.8, 2.4].map((x) => (
            <group key={x} position={[x, 0.16, 1.1]}>
              <mesh receiveShadow>
                <boxGeometry args={[1.05, 0.32, 3.6]} />
                <meshStandardMaterial color="#713f12" roughness={0.95} flatShading />
              </mesh>
              <mesh position={[0, 0.28, 0]} castShadow>
                <boxGeometry args={[0.78, 0.28, 3.2]} />
                <meshStandardMaterial color="#eab308" roughness={0.85} flatShading />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* --- BESPOKE: School --- */}
      {type === BuildingType.School && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          <mesh position={[0, 2.0, -4.15]}>
            <boxGeometry args={[4.4, 1.65, 0.12]} />
            <meshStandardMaterial color="#14532d" roughness={0.85} />
          </mesh>
          {[-2.1, 0, 2.1].map((x) => (
            <group key={x} position={[x, 0, 0.8]}>
              <mesh position={[0, 0.55, 0]} castShadow>
                <boxGeometry args={[1.35, 0.14, 0.72]} />
                <meshStandardMaterial color="#d97706" flatShading />
              </mesh>
              <mesh position={[0, 0.27, 0]} castShadow>
                <boxGeometry args={[1.15, 0.52, 0.55]} />
                <meshStandardMaterial color="#475569" flatShading />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* --- BESPOKE: Hospital --- */}
      {type === BuildingType.Hospital && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {/* Medical cross sign */}
          <mesh position={[0, 2.8, -4.15]}>
            <boxGeometry args={[0.45, 1.35, 0.15]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          <mesh position={[0, 2.8, -4.15]}>
            <boxGeometry args={[1.35, 0.45, 0.15]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          {[-2.2, 2.2].map((x) => (
            <group key={x} position={[x, 0, -0.4]}>
              <mesh position={[0, 0.48, 0]} castShadow>
                <boxGeometry args={[1.5, 0.42, 2.4]} />
                <meshStandardMaterial color="#ffffff" roughness={0.7} flatShading />
              </mesh>
              <mesh position={[0, 0.72, -0.8]} castShadow>
                <boxGeometry args={[1.2, 0.2, 0.55]} />
                <meshStandardMaterial color="#38bdf8" flatShading />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* --- BESPOKE: FireStation --- */}
      {type === BuildingType.FireStation && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {/* Detailed fire engine */}
          <group position={[0, 0, -0.6]}>
            <mesh position={[0, 0.95, 0]} castShadow>
              <boxGeometry args={[2.1, 1.35, 4.0]} />
              <meshStandardMaterial color="#dc2626" roughness={0.45} metalness={0.2} flatShading />
            </mesh>
            <mesh position={[0, 1.72, 0.1]} castShadow>
              <boxGeometry args={[0.55, 0.22, 3.2]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.72, 1.5]}>
              <boxGeometry args={[1.3, 0.22, 0.35]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        </group>
      )}

      {/* --- BESPOKE: PoliceStation --- */}
      {type === BuildingType.PoliceStation && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          <mesh position={[0, 0.65, -2.0]} castShadow>
            <boxGeometry args={[4.4, 1.3, 1.0]} />
            <meshStandardMaterial color="#1e40af" roughness={0.65} flatShading />
          </mesh>
          <mesh position={[0, 1.4, -1.8]}>
            <boxGeometry args={[1.8, 0.5, 0.12]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[-2.4, 1.1, 0.5]} castShadow>
            <boxGeometry args={[1.2, 2.2, 1.6]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} flatShading />
          </mesh>
        </group>
      )}

      {/* --- BESPOKE: BusHub --- */}
      {type === BuildingType.BusHub && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {/* Waiting shelter */}
          <mesh position={[0, 2.3, -2.4]} castShadow>
            <boxGeometry args={[6.4, 0.25, 2.2]} />
            <meshStandardMaterial color="#0d9488" roughness={0.5} flatShading />
          </mesh>
          {/* Electric Sky Bus parked at bay */}
          <group position={[0, 0.85, 0.4]}>
            <mesh castShadow>
              <boxGeometry args={[4.4, 1.35, 1.55]} />
              <meshStandardMaterial color="#14b8a6" roughness={0.45} metalness={0.2} flatShading />
            </mesh>
            <mesh position={[0, 0.22, 0.79]}>
              <boxGeometry args={[3.6, 0.48, 0.06]} />
              <meshBasicMaterial color="#e0f2fe" />
            </mesh>
          </group>
        </group>
      )}

      {/* --- BESPOKE: Warehouse --- */}
      {type === BuildingType.Warehouse && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {[-2.4, 2.4].map((x) => (
            <group key={x} position={[x, 0, -1.6]}>
              <mesh position={[0, 1.5, 0]} castShadow>
                <boxGeometry args={[1.8, 3.0, 2.4]} />
                <meshStandardMaterial color="#71717a" metalness={0.45} roughness={0.55} flatShading />
              </mesh>
              <mesh position={[0.2, 0.6, 1.2]} castShadow>
                <boxGeometry args={[0.9, 0.8, 0.9]} />
                <meshStandardMaterial color="#d97706" flatShading />
              </mesh>
              <mesh position={[-0.2, 1.45, 1.2]} castShadow>
                <boxGeometry args={[0.85, 0.75, 0.85]} />
                <meshStandardMaterial color="#b45309" flatShading />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* --- BESPOKE: WaterPlant --- */}
      {type === BuildingType.WaterPlant && (
        <group onClick={(e) => { e.stopPropagation(); onStationClick(); }}>
          {[-1.9, 1.9].map((x) => (
            <group key={x} position={[x, 0, -1.3]}>
              <mesh position={[0, 1.25, 0]} castShadow>
                <cylinderGeometry args={[1.25, 1.25, 2.5, 16]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.35} />
              </mesh>
              <mesh position={[0, 2.55, 0]}>
                <cylinderGeometry args={[1.05, 1.05, 0.14, 16]} />
                <meshBasicMaterial color="#38bdf8" />
              </mesh>
            </group>
          ))}
          <RotatingGear position={[0, 1.8, -3.5]} radius={1.0} speed={0.9} color="#38bdf8" />
        </group>
      )}

      {/* Golden Level Upgrade Pedestal Glow */}
      {level >= 2 && (
        <pointLight
          position={[0, 3.6, 1.5]}
          color={level >= 3 ? '#fbbf24' : '#38bdf8'}
          intensity={level >= 3 ? 2.4 : 1.2}
          distance={10}
        />
      )}

      {/* === Interactive Articulated Blocky People! === */}
      <BlockyPerson
        position={[0, 0, -3.1]}
        shirtColor={type === BuildingType.Cafe ? '#ea580c' : type === BuildingType.Industrial ? '#f59e0b' : '#3b82f6'}
        pantsColor="#1e293b"
        apronColor={type === BuildingType.Cafe ? '#fef3c7' : type === BuildingType.Commercial ? '#e2e8f0' : undefined}
        hatColor={type === BuildingType.Industrial ? '#fbbf24' : type === BuildingType.Cafe ? '#9a3412' : undefined}
        stationary
        facingY={0}
        scale={1.08}
        onClick={() => onPersonClick(pickChatter(0))}
      />
      <BlockyPerson
        position={[-1.6, 0, 1.4]}
        shirtColor="#ec4899"
        pantsColor="#334155"
        hairColor="#713f12"
        walkBounds={{ minX: -3.2, maxX: 3.2, minZ: 0.4, maxZ: 3.4 }}
        speed={1.25}
        scale={1.04}
        onClick={() => onPersonClick(pickChatter(1))}
      />
      <BlockyPerson
        position={[1.8, 0, 2.2]}
        shirtColor="#10b981"
        pantsColor="#1e3a8a"
        hairColor="#1e293b"
        walkBounds={{ minX: -3.2, maxX: 3.2, minZ: 0.2, maxZ: 3.4 }}
        speed={1.05}
        scale={1.04}
        onClick={() => onPersonClick(pickChatter(2))}
      />
      {level >= 2 && (
        <BlockyPerson
          position={[0.4, 0, 2.9]}
          shirtColor="#a78bfa"
          pantsColor="#312e81"
          hairColor="#f59e0b"
          walkBounds={{ minX: -3.0, maxX: 3.0, minZ: 0.6, maxZ: 3.5 }}
          speed={1.35}
          scale={1.0}
          onClick={() => onPersonClick(`Level ${level} upgrade looks incredible!`)}
        />
      )}

      <OrbitControls
        enablePan={false}
        minDistance={6.5}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2.15}
        minPolarAngle={0.35}
        target={[0, 1.2, -0.4]}
      />
    </>
  );
};

const BuildingInteriorView: React.FC<BuildingInteriorViewProps> = ({
  building,
  entity,
  money,
  materials,
  dayPhase,
  onClose,
  onUpgrade,
  onRepair,
  onHarvest,
  onCheerPerson,
  tileSkin,
  tileQuality,
  tileTier,
  dependencyReport,
  onUpdateStyle,
}) => {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(12);
  const [speech, setSpeech] = useState<string | null>(null);
  const [cheered, setCheered] = useState(0);
  const [classic, setClassic] = useState(false);
  const [hasModel, setHasModel] = useState(false);
  const [harvestCooldown, setHarvestCooldown] = useState(false);
  const [panelTab, setPanelTab] = useState<'actions' | 'intel' | 'style'>('actions');

  const cfg = BUILDINGS[building.buildingType];
  const role = useMemo(() => getBuildingInteriorRole(building.buildingType), [building.buildingType]);
  const upgradeCost = getUpgradeCost(building.buildingType, building.level);
  const canUpgrade = canAffordUpgrade(upgradeCost, money, materials);
  const mult = getLevelMultiplier(building.level);

  // Smooth zoom-in loading screen (~0.7s)
  useEffect(() => {
    setLoading(true);
    setProgress(18);
    const t1 = window.setTimeout(() => setProgress(62), 160);
    const t2 = window.setTimeout(() => setProgress(94), 420);
    const t3 = window.setTimeout(() => {
      setProgress(100);
      setLoading(false);
    }, 680);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [building.x, building.y, building.buildingType]);

  // Close interior on Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePersonClick = (msg: string) => {
    soundEngine.playClick();
    setSpeech(msg);
    setCheered((c) => c + 1);
    onCheerPerson(msg);
    window.setTimeout(() => setSpeech((cur) => (cur === msg ? null : cur)), 3200);
  };

  const handleHarvest = () => {
    if (harvestCooldown) return;
    soundEngine.playBuild();
    const bonusQty = role.harvestQty + (building.level - 1);
    onHarvest(role.harvestMaterial, bonusQty, role.title);
    setSpeech(`+${bonusQty} ${MATERIAL_META[role.harvestMaterial].label} collected!`);
    setHarvestCooldown(true);
    window.setTimeout(() => setHarvestCooldown(false), 900);
  };

  const baseSubtype = useMemo(
    () => getBuildingSubtype(building.buildingType, building.x, building.y),
    [building.buildingType, building.x, building.y]
  );
  const subtype = useMemo<BuildingSubtypeInfo>(
    () =>
      tileSkin
        ? {
            ...baseSubtype,
            accentColor: tileSkin.accentColor,
            secondaryColor: tileSkin.glowColor,
          }
        : baseSubtype,
    [baseSubtype, tileSkin]
  );
  const recipe = useMemo(
    () => assignBuildingRecipe(building.buildingType, building.x, building.y),
    [building.buildingType, building.x, building.y]
  );
  const encAsset = useMemo(
    () => getPrimaryAssetForBuilding(building.buildingType),
    [building.buildingType]
  );
  const qualityDef = getQualityTier(tileQuality);

  return (
    <div
      className="absolute inset-0 z-40 bg-slate-950 font-sans text-white"
      data-testid="interior-view"
    >
      {/* Interactive 3D Building Interior */}
      <Canvas shadows dpr={[1, 2]} camera={{ position: [6.8, 5.6, 8.2], fov: 40 }}>
        <GlbInterior type={building.buildingType} seed={building.level} classic={classic}
          onReady={setHasModel} onTap={handleHarvest}>
        <InteriorScene
          type={building.buildingType}
          level={building.level}
          dayPhase={dayPhase}
          subtype={subtype}
          skin={tileSkin}
          onStationClick={handleHarvest}
          onPersonClick={handlePersonClick}
        />
        </GlbInterior>
      </Canvas>
      {hasModel && (
        <button type="button" onClick={() => setClassic(!classic)}
          className="absolute right-4 top-24 z-10 rounded-full bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white">
          {classic ? 'Show 3D model' : 'Show classic room'}
        </button>
      )}

      {/* Top Navigation & Title */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none gap-3">
        <div className="pointer-events-auto bg-slate-950/90 border border-white/15 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
            data-testid="exit-interior"
          >
            ← City (Esc)
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white leading-none">{subtype.name}</h2>
              <span
                className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border"
                style={{
                  backgroundColor: `${subtype.accentColor}26`,
                  borderColor: `${subtype.accentColor}66`,
                  color: subtype.accentColor,
                }}
              >
                {recipe.name}
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/30">
                Lv.{building.level}/{MAX_BUILDING_LEVEL}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-none">
              {role.title} · {subtype.signatureFeature} · Click people or workstations
            </p>
          </div>
        </div>

        {/* Live Speech Bubble Toast */}
        {speech && (
          <div className="pointer-events-none bg-slate-950/95 border border-emerald-400/40 text-emerald-200 text-xs font-medium px-4 py-2 rounded-2xl shadow-2xl">
            “{speech}”
          </div>
        )}
      </div>

      {/* Right Interactive Panel: Actions/Upgrade + Building Intelligence/Accounting */}
      <div className="absolute bottom-4 right-4 w-[304px] max-w-[92vw] bg-slate-950/95 border border-white/15 rounded-2xl shadow-2xl p-3.5 flex flex-col gap-2.5">
        <div className="flex justify-between items-center border-b border-white/10 pb-2">
          <div>
            <div className="text-xs font-semibold text-white">{cfg.name} Output</div>
            <div className="text-[10px] text-slate-400 font-mono">
              {entity ? `${entity.id} · ${entity.district}` : `Multiplier ×${mult.toFixed(2)} · Cheered ${cheered}`}
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-400">
            ${money.toLocaleString()}
          </span>
        </div>

        {/* Sub-tab Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-slate-900 p-0.5 rounded-lg border border-white/10">
          <button
            type="button"
            onClick={() => setPanelTab('actions')}
            className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
              panelTab === 'actions' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Produce
          </button>
          <button
            type="button"
            data-testid="interior-intel-tab"
            onClick={() => setPanelTab('intel')}
            className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
              panelTab === 'intel' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Intel & Deps
          </button>
          <button
            type="button"
            data-testid="interior-style-tab"
            onClick={() => setPanelTab('style')}
            className={`py-1 rounded-md text-[10px] font-semibold cursor-pointer ${
              panelTab === 'style' ? 'bg-pink-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Style (19)
          </button>
        </div>

        {panelTab === 'style' ? (
          <div className="space-y-2.5 text-[10.5px] max-h-[300px] overflow-y-auto pr-0.5">
            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-pink-200">Architectural Skin</span>
                <span className="font-mono text-slate-400">{tileSkin?.name ?? 'Modern'}</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {ARCHITECTURAL_SKINS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    data-testid={`interior-skin-${s.id}`}
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateStyle?.(building.x, building.y, { skin: s.id });
                    }}
                    className={`flex items-center gap-1.5 px-1.5 py-1 rounded border text-[9.5px] text-left cursor-pointer truncate ${
                      tileSkin?.id === s.id
                        ? 'bg-pink-500/20 border-pink-400 text-white font-bold'
                        : 'bg-slate-950 border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20" style={{ backgroundColor: s.wallColor }} />
                    <span className="truncate">{s.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-amber-200">Visual Prestige</span>
                <span className="font-mono text-slate-400">{qualityDef.name} (+{qualityDef.prestigeScore})</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {QUALITY_TIERS.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateStyle?.(building.x, building.y, { visualQuality: q.id });
                    }}
                    className={`py-1 rounded border text-[9px] font-semibold cursor-pointer ${
                      qualityDef.id === q.id
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-300 border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    {q.name.slice(0, 4)}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/90 border border-white/10 rounded-xl p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-sky-200">Infrastructure Tier</span>
                <span className="font-mono text-slate-400">L{tileTier ?? 1}/6</span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {INFRA_TIERS.map((t) => (
                  <button
                    key={t.tier}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateStyle?.(building.x, building.y, { infraTier: t.tier });
                    }}
                    className={`py-1 rounded border text-[9.5px] font-mono font-bold cursor-pointer ${
                      (tileTier ?? 1) === t.tier
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : 'bg-slate-950 text-slate-300 border-white/10 hover:bg-slate-800'
                    }`}
                  >
                    L{t.tier}
                  </button>
                ))}
              </div>
              <div className="text-[9.5px] text-slate-400 leading-snug">
                Ref: {encAsset.name} · {encAsset.outputLabel} · {encAsset.footprint}
              </div>
            </div>
          </div>
        ) : panelTab === 'actions' ? (
          <>
            {/* Direct Interactive Material Production */}
            <button
              type="button"
              onClick={handleHarvest}
              disabled={harvestCooldown}
              className={`w-full py-2.5 px-3 rounded-xl font-semibold text-xs transition-colors flex justify-between items-center cursor-pointer ${
                harvestCooldown
                  ? 'bg-slate-800 text-slate-500 cursor-wait'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              }`}
            >
              <span>{role.actionLabel}</span>
              <span className="font-mono font-bold">
                +{role.harvestQty + (building.level - 1)} {MATERIAL_META[role.harvestMaterial].short}
              </span>
            </button>

            {/* Building Upgrade Section */}
            <div className="bg-slate-900/90 rounded-xl border border-white/10 p-3 flex flex-col gap-2">
              <div className="text-[11px] font-semibold text-sky-200">
                {upgradeCost ? `Upgrade to Level ${building.level + 1}` : 'Maximum Level Reached'}
              </div>
              {upgradeCost ? (
                <>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <span className={`px-2 py-0.5 rounded bg-slate-950 border border-white/10 ${money >= upgradeCost.money ? 'text-emerald-300' : 'text-rose-400'}`}>
                      ${upgradeCost.money}
                    </span>
                    {(Object.entries(upgradeCost.materials) as [MaterialType, number][]).map(([mat, qty]) => {
                      const have = materials[mat] || 0;
                      return (
                        <span
                          key={mat}
                          className={`px-2 py-0.5 rounded bg-slate-950 border border-white/10 ${have >= qty ? 'text-slate-100' : 'text-rose-400'}`}
                        >
                          {MATERIAL_META[mat].label} {have}/{qty}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => {
                      soundEngine.playBuild();
                      onUpgrade(building.x, building.y);
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                      canUpgrade
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                    data-testid="upgrade-building-btn"
                  >
                    {canUpgrade ? `Upgrade Now` : 'Need More Materials'}
                  </button>
                </>
              ) : (
                <p className="text-[11px] text-amber-300">This landmark shines at peak Lv.3 efficiency!</p>
              )}
            </div>
          </>
        ) : entity ? (
          <div className="space-y-2 text-[10.5px]" data-testid="interior-intel-panel">
            {/* Operational Status & Owner */}
            <div className="bg-slate-900/90 rounded-xl border border-white/10 p-2.5 space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Status</span>
                <span
                  className={`font-mono font-bold capitalize px-1.5 py-0.5 rounded text-[9.5px] ${
                    entity.status === 'operational'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : entity.status === 'partially_operational'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {entity.status.replace('_', ' ')}
                </span>
              </div>
              <div className="text-[10px] text-slate-300">{entity.statusReason}</div>
              <div className="flex justify-between text-[10px] text-slate-400 pt-1 border-t border-white/10">
                <span>Owner: <strong className="text-slate-200">{entity.ownerName}</strong></span>
                <span className="font-mono">Age {entity.age}d</span>
              </div>
            </div>

            {/* Condition Bar + Repair Action */}
            <div className="bg-slate-900/90 rounded-xl border border-white/10 p-2.5 space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-slate-300 font-sans font-semibold">Condition</span>
                <span className={entity.condition < 50 ? 'text-rose-400' : 'text-emerald-300'}>
                  {entity.condition}% · Eff ×{entity.efficiency}
                </span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${entity.condition < 45 ? 'bg-rose-400' : entity.condition < 75 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                  style={{ width: `${entity.condition}%` }}
                />
              </div>
              {onRepair && entity.condition < 99 && (
                <button
                  type="button"
                  disabled={money < entity.repairCostMoney || materials.stone < entity.repairCostStone}
                  onClick={() => {
                    soundEngine.playBuild();
                    onRepair(building.x, building.y);
                  }}
                  className={`w-full py-1.5 rounded-lg text-[10.5px] font-bold ${
                    money >= entity.repairCostMoney && materials.stone >= entity.repairCostStone
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Repair to 100% (${entity.repairCostMoney}{entity.repairCostStone > 0 ? ` · ${entity.repairCostStone} St` : ''})
                </button>
              )}
            </div>

            {/* Subtype & Citybound Recipe Summary */}
            <div className="bg-slate-900/90 rounded-xl border border-white/10 p-2.5 text-[10px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans font-semibold text-white truncate">{subtype.name}</span>
                <span
                  className="px-1.5 py-0.5 rounded border text-[9px] font-mono shrink-0"
                  style={{
                    backgroundColor: `${subtype.accentColor}22`,
                    borderColor: `${subtype.accentColor}66`,
                    color: subtype.accentColor,
                  }}
                >
                  {recipe.name}
                </span>
              </div>
              <div className="text-[9.5px] text-slate-400">{subtype.signatureFeature}</div>
              <div className="flex items-center gap-3 font-mono text-[9.5px] text-slate-300 pt-0.5">
                <span>Mood +{subtype.moodBonus}</span>
                <span>Value ×{subtype.valueMult.toFixed(2)}</span>
              </div>
            </div>

            {/* Internal Profit & Loss Ledger */}
            <div className="bg-slate-900/90 rounded-xl border border-white/10 p-2.5 font-mono text-[10px] space-y-0.5">
              <div className="font-sans text-[10.5px] font-semibold text-sky-200 mb-1">Daily Ledger</div>
              <div className="flex justify-between"><span className="text-slate-400">Revenue</span><span className="text-emerald-300">+${entity.accounting.revenue}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Power / Water</span><span className="text-rose-300">-${entity.accounting.electricityCost + entity.accounting.waterCost}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Maintenance / Tax</span><span className="text-rose-300">-${entity.accounting.maintenanceCost + entity.accounting.taxes}</span></div>
              <div className="flex justify-between border-t border-white/10 pt-1 font-bold">
                <span>Net Profit</span>
                <span className={entity.accounting.profit >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
                  {entity.accounting.profit >= 0 ? `+$${entity.accounting.profit}` : `-$${Math.abs(entity.accounting.profit)}`}
                </span>
              </div>
            </div>

            {/* Spatial & Safety Indicators */}
            <div className="grid grid-cols-3 gap-1 font-mono text-[9.5px] text-center">
              <div className="bg-slate-900 rounded-lg border border-white/10 py-1"><span className="text-slate-400 block">Value</span>${entity.marketValue}</div>
              <div className="bg-slate-900 rounded-lg border border-white/10 py-1"><span className="text-slate-400 block">Land V.</span>{entity.landValue}</div>
              <div className="bg-slate-900 rounded-lg border border-white/10 py-1"><span className="text-slate-400 block">Road</span><span className={entity.roadConnected ? 'text-emerald-300' : 'text-rose-400'}>{entity.roadConnected ? 'Yes' : 'No'}</span></div>
            </div>

            {dependencyReport && (
              <div className="bg-slate-900/90 rounded-xl border border-white/10 p-2 text-[9.5px] space-y-1">
                <div className="flex justify-between font-bold">
                  <span className="text-sky-200">Dependencies</span>
                  <span className={dependencyReport.failureRisk === 'High' ? 'text-rose-300' : dependencyReport.failureRisk === 'Moderate' ? 'text-amber-300' : 'text-emerald-300'}>
                    Op {dependencyReport.operationalPct}% · {dependencyReport.failureRisk} Risk
                  </span>
                </div>
                <div className="text-slate-400">{dependencyReport.bottleneckReason}</div>
                <div className="grid grid-cols-2 gap-1 font-mono">
                  {dependencyReport.checks.map((c) => (
                    <div key={c.label} className="flex items-center justify-between bg-slate-950 rounded px-1.5 py-0.5 border border-white/5">
                      <span className="truncate">{c.label}</span>
                      <span className={c.status === 'ok' ? 'text-emerald-300' : c.status === 'warn' ? 'text-amber-300' : 'text-rose-400'}>
                        {c.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-slate-400">No entity data available.</p>
        )}
      </div>

      {/* Animated Zoom-In Loading Transition Overlay */}
      {loading && (
        <div
          className="absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 text-center"
          data-testid="interior-loader"
        >
          <div className="w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center mb-4">
            <div className="w-8 h-8 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
          </div>
          <h3 className="text-xl font-bold text-white mb-1">Entering {role.title}</h3>
          <p className="text-xs text-slate-400 mb-5">
            Loading blocky citizens & level {building.level} interior...
          </p>
          <div className="w-64 h-2 bg-slate-800 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-sky-400 transition-all duration-200 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BuildingInteriorView;
