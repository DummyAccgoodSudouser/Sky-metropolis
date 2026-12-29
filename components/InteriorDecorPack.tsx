/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reusable 20+ prop 3D interior & courtyard decoration kit for BuildingInteriorView.
 * Adds architectural depth (molding, wainscoting, rugs, wall art, clock, aquarium,
 * bookshelves, string lights, pendants, curtains, vending machine, plants, upgrades).
 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BuildingSubtypeInfo } from '../utils/subtypes';

export const PottedPlant: React.FC<{
  position: [number, number, number];
  scale?: number;
  leafColor?: string;
  potColor?: string;
  tall?: boolean;
}> = ({ position, scale = 1, leafColor = '#22c55e', potColor = '#c2410c', tall = false }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.22, 0]} castShadow>
      <cylinderGeometry args={[0.24, 0.18, 0.44, 8]} />
      <meshStandardMaterial color={potColor} roughness={0.85} flatShading />
    </mesh>
    <mesh position={[0, 0.44, 0]}>
      <cylinderGeometry args={[0.26, 0.26, 0.06, 8]} />
      <meshStandardMaterial color="#78350f" roughness={0.95} />
    </mesh>
    {tall ? (
      <>
        <mesh position={[0, 0.82, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 0.78, 6]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <dodecahedronGeometry args={[0.36, 0]} />
          <meshStandardMaterial color={leafColor} flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0.18, 1.05, 0.12]} castShadow>
          <dodecahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial color="#4ade80" flatShading roughness={0.8} />
        </mesh>
      </>
    ) : (
      <>
        <mesh position={[-0.1, 0.62, 0.06]} castShadow>
          <dodecahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial color={leafColor} flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0.14, 0.58, -0.08]} castShadow>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#16a34a" flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#4ade80" flatShading roughness={0.8} />
        </mesh>
      </>
    )}
  </group>
);

export const WallClock: React.FC<{ position: [number, number, number]; accent: string }> = ({ position, accent }) => {
  const minRef = useRef<THREE.Mesh>(null);
  const hourRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (minRef.current) minRef.current.rotation.z = -t * 0.45;
    if (hourRef.current) hourRef.current.rotation.z = -t * 0.05;
  });
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.1, 16]} />
        <meshStandardMaterial color={accent} metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]}>
        <cylinderGeometry args={[0.31, 0.31, 0.08, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh ref={minRef} position={[0, 0.09, 0.085]}>
        <boxGeometry args={[0.03, 0.22, 0.02]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
      <mesh ref={hourRef} position={[0, 0.06, 0.09]}>
        <boxGeometry args={[0.04, 0.15, 0.02]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
    </group>
  );
};

export const AquariumTank: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const fish1 = useRef<THREE.Mesh>(null);
  const fish2 = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (fish1.current) {
      fish1.current.position.x = Math.sin(t * 1.1) * 0.42;
      fish1.current.position.y = 1.2 + Math.sin(t * 2.2) * 0.06;
    }
    if (fish2.current) {
      fish2.current.position.x = Math.cos(t * 0.85) * 0.38;
      fish2.current.position.y = 1.05 + Math.cos(t * 1.9) * 0.05;
    }
  });
  return (
    <group position={position}>
      {/* Stand */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[1.4, 0.84, 0.56]} />
        <meshStandardMaterial color="#1e293b" flatShading roughness={0.7} />
      </mesh>
      {/* Glowing Water Block */}
      <mesh position={[0, 1.18, 0]}>
        <boxGeometry args={[1.32, 0.68, 0.48]} />
        <meshStandardMaterial color="#0ea5e9" transparent opacity={0.48} emissive="#0284c7" emissiveIntensity={0.45} />
      </mesh>
      {/* Coral & Kelp */}
      <mesh position={[-0.4, 0.92, 0]}>
        <boxGeometry args={[0.1, 0.24, 0.1]} />
        <meshStandardMaterial color="#f472b6" />
      </mesh>
      <mesh position={[0.42, 0.96, 0.06]}>
        <boxGeometry args={[0.07, 0.32, 0.07]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>
      {/* Animated fish */}
      <mesh ref={fish1} position={[0, 1.2, 0]}>
        <boxGeometry args={[0.14, 0.08, 0.05]} />
        <meshStandardMaterial color="#fb923c" emissive="#fb923c" emissiveIntensity={0.3} />
      </mesh>
      <mesh ref={fish2} position={[0.2, 1.08, 0.08]}>
        <boxGeometry args={[0.11, 0.06, 0.04]} />
        <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={0.3} />
      </mesh>
      {/* Lid */}
      <mesh position={[0, 1.54, 0]} castShadow>
        <boxGeometry args={[1.38, 0.07, 0.54]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} />
      </mesh>
    </group>
  );
};

export const BookshelfProp: React.FC<{ position: [number, number, number]; rotation?: [number, number, number] }> = ({
  position,
  rotation = [0, 0, 0],
}) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.55, 2.3, 0.44]} />
      <meshStandardMaterial color="#78350f" flatShading roughness={0.85} />
    </mesh>
    {[0.45, 0.95, 1.45, 1.95].map((sy, row) => (
      <group key={row} position={[0, sy, 0.1]}>
        <mesh position={[0, -0.18, 0]}>
          <boxGeometry args={[1.4, 0.05, 0.34]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
        {[-0.5, -0.25, 0, 0.25, 0.48].map((bx, i) => (
          <mesh key={i} position={[bx, 0, 0]} rotation={[0, 0, i === 4 ? 0.15 : 0]}>
            <boxGeometry args={[0.17, 0.28 + ((i + row) % 2) * 0.06, 0.24]} />
            <meshStandardMaterial
              color={['#ef4444', '#38bdf8', '#fbbf24', '#34d399', '#c084fc'][(i + row * 2) % 5]}
              flatShading
            />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

export const FramedArt: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  canvasColor: string;
  accentColor: string;
  size?: [number, number];
}> = ({ position, rotation = [0, 0, 0], canvasColor, accentColor, size = [1.0, 0.72] }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow>
      <boxGeometry args={[size[0] + 0.12, size[1] + 0.12, 0.06]} />
      <meshStandardMaterial color="#1e293b" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0, 0.04]}>
      <boxGeometry args={[size[0], size[1], 0.02]} />
      <meshStandardMaterial color={canvasColor} flatShading />
    </mesh>
    <mesh position={[-size[0] * 0.15, size[1] * 0.12, 0.055]}>
      <boxGeometry args={[size[0] * 0.26, size[1] * 0.28, 0.015]} />
      <meshStandardMaterial color={accentColor} />
    </mesh>
    <mesh position={[size[0] * 0.18, -size[1] * 0.16, 0.055]}>
      <boxGeometry args={[size[0] * 0.42, size[1] * 0.16, 0.015]} />
      <meshStandardMaterial color="#f8fafc" />
    </mesh>
  </group>
);

export const PendantLamp: React.FC<{ position: [number, number, number]; color: string; isNight: boolean }> = ({
  position,
  color,
  isNight,
}) => (
  <group position={position}>
    <mesh position={[0, 0.6, 0]}>
      <cylinderGeometry args={[0.02, 0.02, 1.2, 6]} />
      <meshStandardMaterial color="#1e293b" />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <coneGeometry args={[0.28, 0.24, 10, 1, false]} />
      <meshStandardMaterial color={color} flatShading roughness={0.45} />
    </mesh>
    <mesh position={[0, -0.1, 0]}>
      <sphereGeometry args={[0.1, 8, 8]} />
      <meshBasicMaterial color={isNight ? '#fef08a' : '#fffbeb'} />
    </mesh>
  </group>
);

export const StringLights: React.FC<{ isNight: boolean }> = ({ isNight }) => {
  const bulbs = [-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6];
  const palette = ['#fde047', '#fb7185', '#38bdf8', '#34d399', '#fbbf24'];
  return (
    <group position={[0, 3.85, -4.18]}>
      <mesh>
        <boxGeometry args={[7.8, 0.025, 0.025]} />
        <meshBasicMaterial color="#0f172a" />
      </mesh>
      {bulbs.map((bx, i) => (
        <mesh key={i} position={[bx, -0.14 - Math.sin((i / 8) * Math.PI) * 0.22, 0]}>
          <sphereGeometry args={[0.08, 6, 6]} />
          <meshBasicMaterial color={isNight ? palette[i % palette.length] : '#fef9c3'} />
        </mesh>
      ))}
    </group>
  );
};

export const VendingOrCooler: React.FC<{ position: [number, number, number]; accent: string }> = ({ position, accent }) => (
  <group position={position}>
    <mesh position={[0, 0.92, 0]} castShadow>
      <boxGeometry args={[0.92, 1.84, 0.62]} />
      <meshStandardMaterial color={accent} flatShading roughness={0.4} metalness={0.3} />
    </mesh>
    <mesh position={[-0.08, 1.15, 0.32]}>
      <boxGeometry args={[0.56, 0.92, 0.04]} />
      <meshBasicMaterial color="#e0f2fe" />
    </mesh>
    {[0.92, 1.18, 1.44].map((ry, i) => (
      <mesh key={i} position={[-0.08, ry, 0.345]}>
        <boxGeometry args={[0.48, 0.09, 0.02]} />
        <meshBasicMaterial color={['#f43f5e', '#22c55e', '#fbbf24'][i]} />
      </mesh>
    ))}
    <mesh position={[0.28, 1.1, 0.33]}>
      <boxGeometry args={[0.12, 0.28, 0.03]} />
      <meshStandardMaterial color="#0f172a" />
    </mesh>
    <mesh position={[-0.04, 0.34, 0.32]}>
      <boxGeometry args={[0.62, 0.28, 0.04]} />
      <meshStandardMaterial color="#0f172a" />
    </mesh>
  </group>
);

export const SideCredenza: React.FC<{ position: [number, number, number]; accent: string }> = ({ position, accent }) => (
  <group position={position}>
    <mesh position={[0, 0.38, 0]} castShadow>
      <boxGeometry args={[1.45, 0.76, 0.5]} />
      <meshStandardMaterial color="#475569" flatShading roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.78, 0]}>
      <boxGeometry args={[1.52, 0.07, 0.56]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.5} />
    </mesh>
    {/* Mini globe */}
    <mesh position={[-0.36, 1.05, 0]}>
      <sphereGeometry args={[0.18, 10, 10]} />
      <meshStandardMaterial color="#38bdf8" roughness={0.4} />
    </mesh>
    {/* Table lamp */}
    <mesh position={[0.38, 0.94, 0]}>
      <cylinderGeometry args={[0.04, 0.08, 0.26, 8]} />
      <meshStandardMaterial color={accent} />
    </mesh>
    <mesh position={[0.38, 1.14, 0]}>
      <coneGeometry args={[0.18, 0.2, 8]} />
      <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.4} />
    </mesh>
  </group>
);

export const CornerSafetyKit: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {/* Coat rack */}
    <mesh position={[0, 0.85, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.06, 1.7, 6]} />
      <meshStandardMaterial color="#78350f" />
    </mesh>
    <mesh position={[0, 0.06, 0]}>
      <cylinderGeometry args={[0.26, 0.3, 0.1, 8]} />
      <meshStandardMaterial color="#451a03" />
    </mesh>
    {/* Fire extinguisher */}
    <mesh position={[0.42, 0.32, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.1, 0.56, 8]} />
      <meshStandardMaterial color="#ef4444" metalness={0.4} roughness={0.35} />
    </mesh>
    <mesh position={[0.42, 0.64, 0]}>
      <boxGeometry args={[0.1, 0.09, 0.08]} />
      <meshStandardMaterial color="#0f172a" />
    </mesh>
  </group>
);

/**
 * Full universal architectural dressing pack mounted inside every indoor room:
 * Molding, wainscoting, curtains, flower-box sill, patterned area rug, clock,
 * 3 framed artworks, pendant lamps, string lights, plants, bookshelf, aquarium,
 * side credenza, vending machine, floor lamp, coat rack, doormat & Lv.2/3 upgrades!
 */
export const UniversalInteriorDecor: React.FC<{
  subtype: BuildingSubtypeInfo;
  level: number;
  isNight: boolean;
}> = ({ subtype, level, isNight }) => (
  <group>
    {/* Baseboards & Wainscoting Trim */}
    <mesh position={[0, 0.18, -4.27]}>
      <boxGeometry args={[9.0, 0.36, 0.08]} />
      <meshStandardMaterial color={subtype.accentColor} roughness={0.75} flatShading />
    </mesh>
    <mesh position={[-4.27, 0.18, 0]}>
      <boxGeometry args={[0.08, 0.36, 9.0]} />
      <meshStandardMaterial color={subtype.accentColor} roughness={0.75} flatShading />
    </mesh>
    {/* Crown Molding */}
    <mesh position={[0, 4.3, -4.27]}>
      <boxGeometry args={[9.0, 0.18, 0.14]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.6} />
    </mesh>
    <mesh position={[-4.27, 4.3, 0]}>
      <boxGeometry args={[0.14, 0.18, 9.0]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.6} />
    </mesh>

    {/* Patterned Area Rug + Border */}
    <mesh position={[0, 0.015, 0.5]} receiveShadow>
      <boxGeometry args={[5.4, 0.03, 4.2]} />
      <meshStandardMaterial color={subtype.accentColor} roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.025, 0.5]} receiveShadow>
      <boxGeometry args={[4.8, 0.02, 3.6]} />
      <meshStandardMaterial color={subtype.secondaryColor} roughness={0.95} />
    </mesh>
    {/* Welcoming Entry Doormat */}
    <mesh position={[1.4, 0.018, 4.0]}>
      <boxGeometry args={[1.45, 0.025, 0.72]} />
      <meshStandardMaterial color="#78350f" roughness={0.95} />
    </mesh>

    {/* Window Curtains + Flower Box Sill */}
    <mesh position={[-1.92, 2.35, -4.18]}>
      <boxGeometry args={[0.38, 2.15, 0.14]} />
      <meshStandardMaterial color={subtype.accentColor} roughness={0.9} flatShading />
    </mesh>
    <mesh position={[1.92, 2.35, -4.18]}>
      <boxGeometry args={[0.38, 2.15, 0.14]} />
      <meshStandardMaterial color={subtype.accentColor} roughness={0.9} flatShading />
    </mesh>
    <mesh position={[0, 1.32, -4.15]} castShadow>
      <boxGeometry args={[3.9, 0.14, 0.34]} />
      <meshStandardMaterial color="#f8fafc" />
    </mesh>
    {[-1.1, 0, 1.1].map((fx, i) => (
      <mesh key={i} position={[fx, 1.48, -4.14]}>
        <dodecahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color={['#f472b6', '#facc15', '#34d399'][i]} flatShading />
      </mesh>
    ))}

    {/* Animated Wall Clock & String Lights */}
    <WallClock position={[3.0, 2.85, -4.24]} accent={subtype.accentColor} />
    <StringLights isNight={isNight} />

    {/* 3 Framed Gallery Artworks */}
    <FramedArt position={[-3.05, 2.65, -4.25]} canvasColor="#0f172a" accentColor={subtype.accentColor} />
    <FramedArt position={[-4.25, 2.55, -2.0]} rotation={[0, Math.PI / 2, 0]} canvasColor="#fef3c7" accentColor="#f43f5e" size={[1.1, 0.78]} />
    <FramedArt position={[-4.25, 2.55, 1.9]} rotation={[0, Math.PI / 2, 0]} canvasColor="#e0f2fe" accentColor="#0ea5e9" size={[0.92, 0.68]} />

    {/* Hanging Pendant Lamps */}
    <PendantLamp position={[-1.9, 3.65, -0.4]} color={subtype.accentColor} isNight={isNight} />
    <PendantLamp position={[1.9, 3.65, -0.4]} color={subtype.accentColor} isNight={isNight} />

    {/* Corner Props: Tall Plants, Bookshelf, Aquarium, Side Credenza, Vending, Safety Kit */}
    <PottedPlant position={[-3.7, 0, 3.7]} tall scale={1.08} />
    <PottedPlant position={[3.7, 0, 3.7]} scale={1.0} />
    <PottedPlant position={[3.75, 0, -3.5]} tall scale={0.95} leafColor="#10b981" />
    <BookshelfProp position={[-4.02, 0, 0.1]} rotation={[0, Math.PI / 2, 0]} />
    <AquariumTank position={[2.65, 0, -3.82]} />
    <SideCredenza position={[-2.95, 0, -3.88]} accent={subtype.accentColor} />
    <VendingOrCooler position={[-3.82, 0, -3.65]} accent={subtype.accentColor} />
    <CornerSafetyKit position={[3.85, 0, 0.4]} />

    {/* Level 2 Upgrade: Gold Wall Trophy Plaque & Extra Floor Lamp */}
    {level >= 2 && (
      <group>
        <mesh position={[0, 3.75, -4.22]} castShadow>
          <boxGeometry args={[1.6, 0.34, 0.08]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.75} roughness={0.25} />
        </mesh>
        <group position={[3.8, 0, 2.2]}>
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[0.04, 0.07, 2.0, 6]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.7} />
          </mesh>
          <mesh position={[0, 2.1, 0]}>
            <coneGeometry args={[0.32, 0.34, 10]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </group>
    )}

    {/* Level 3 Upgrade: Grand Center Skylight Halo & Twin Gold Pedestals */}
    {level >= 3 && (
      <group>
        <mesh position={[0, 4.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.4, 0.08, 8, 24]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.8} metalness={0.8} />
        </mesh>
        {[-3.4, 3.4].map((px, i) => (
          <group key={i} position={[px, 0, 1.6]}>
            <mesh position={[0, 0.48, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 0.96, 8]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.16, 0]}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color="#fde047" metalness={0.85} roughness={0.2} emissive="#f59e0b" emissiveIntensity={0.4} />
            </mesh>
          </group>
        ))}
      </group>
    )}
  </group>
);

/**
 * Rich 12+ prop Outdoor Courtyard Kit (for Park, Sakura, Plaza, Farm)
 */
export const OutdoorCourtyardDecor: React.FC<{
  subtype: BuildingSubtypeInfo;
  level: number;
  isNight: boolean;
}> = ({ subtype, level, isNight }) => (
  <group>
    {/* Wooden Perimeter Fence Posts & Rails */}
    {[-3.8, -2.5, -1.2, 0.1, 1.4, 2.7, 3.8].map((fx, i) => (
      <group key={`fz-${i}`}>
        <mesh position={[fx, 0.38, -4.15]} castShadow>
          <boxGeometry args={[0.16, 0.76, 0.16]} />
          <meshStandardMaterial color="#78350f" flatShading />
        </mesh>
        <mesh position={[-4.15, 0.38, fx]} castShadow>
          <boxGeometry args={[0.16, 0.76, 0.16]} />
          <meshStandardMaterial color="#78350f" flatShading />
        </mesh>
      </group>
    ))}
    <mesh position={[0, 0.55, -4.15]}>
      <boxGeometry args={[8.0, 0.1, 0.08]} />
      <meshStandardMaterial color="#92400e" />
    </mesh>
    <mesh position={[-4.15, 0.55, 0]}>
      <boxGeometry args={[0.08, 0.1, 8.0]} />
      <meshStandardMaterial color="#92400e" />
    </mesh>

    {/* Stepping Stones Path */}
    {[-1.5, -0.5, 0.5, 1.5, 2.5].map((sz, i) => (
      <mesh key={i} position={[Math.sin(i) * 0.25, 0.02, sz]} receiveShadow>
        <cylinderGeometry args={[0.38, 0.42, 0.06, 7]} />
        <meshStandardMaterial color="#cbd5e1" flatShading />
      </mesh>
    ))}

    {/* Stone Garden Lanterns */}
    {[[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]].map(([lx, lz], i) => (
      <group key={i} position={[lx, 0, lz]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.28, 0.84, 0.28]} />
          <meshStandardMaterial color="#94a3b8" flatShading />
        </mesh>
        <mesh position={[0, 0.94, 0]}>
          <boxGeometry args={[0.32, 0.28, 0.32]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={isNight ? 1.4 : 0.35}
          />
        </mesh>
        <mesh position={[0, 1.18, 0]} castShadow>
          <coneGeometry args={[0.42, 0.24, 4]} />
          <meshStandardMaterial color="#475569" flatShading />
        </mesh>
      </group>
    ))}

    {/* Flowerbeds */}
    {[[-2.8, 1.1], [2.8, 1.1]].map(([bx, bz], i) => (
      <group key={i} position={[bx, 0, bz]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[1.6, 0.28, 0.95]} />
          <meshStandardMaterial color="#78350f" flatShading />
        </mesh>
        {[-0.5, 0, 0.5].map((dx, j) => (
          <mesh key={j} position={[dx, 0.38, (j % 2 - 0.5) * 0.25]}>
            <dodecahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial color={[subtype.accentColor, '#facc15', '#fb7185'][j]} flatShading />
          </mesh>
        ))}
      </group>
    ))}

    {/* Garden Archway */}
    <group position={[0, 0, -2.6]}>
      <mesh position={[-1.4, 1.35, 0]} castShadow>
        <boxGeometry args={[0.18, 2.7, 0.18]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      <mesh position={[1.4, 1.35, 0]} castShadow>
        <boxGeometry args={[0.18, 2.7, 0.18]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow>
        <boxGeometry args={[3.2, 0.2, 0.5]} />
        <meshStandardMaterial color={subtype.accentColor} flatShading />
      </mesh>
    </group>

    {/* Upgraded Level 2+: Patio Umbrella & Bunting */}
    {level >= 2 && (
      <group position={[2.2, 0, -1.2]}>
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 1.9, 6]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 1.95, 0]} castShadow>
          <coneGeometry args={[1.15, 0.45, 8]} />
          <meshStandardMaterial color={subtype.accentColor} flatShading />
        </mesh>
      </group>
    )}
    {level >= 3 && (
      <mesh position={[0, 2.95, -2.6]}>
        <torusGeometry args={[0.6, 0.07, 6, 16]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.65} />
      </mesh>
    )}
  </group>
);
