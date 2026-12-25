/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface BlockyPersonProps {
  position: [number, number, number];
  skinColor?: string;
  shirtColor: string;
  pantsColor: string;
  hairColor?: string;
  hatColor?: string;
  apronColor?: string;
  name?: string;
  walkBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  speed?: number;
  stationary?: boolean;
  facingY?: number;
  scale?: number;
  onClick?: () => void;
}

const headGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
const hairTopGeo = new THREE.BoxGeometry(0.5, 0.14, 0.5);
const hairBackGeo = new THREE.BoxGeometry(0.5, 0.28, 0.12);
const hatBrimGeo = new THREE.BoxGeometry(0.62, 0.06, 0.62);
const hatTopGeo = new THREE.BoxGeometry(0.48, 0.2, 0.48);
const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.04);
const mouthGeo = new THREE.BoxGeometry(0.11, 0.032, 0.03);
const torsoGeo = new THREE.BoxGeometry(0.48, 0.62, 0.26);
const apronGeo = new THREE.BoxGeometry(0.4, 0.46, 0.04);
const limbGeo = new THREE.BoxGeometry(0.19, 0.58, 0.2);
// Shift geometry pivot to top shoulder/hip joint for natural blocky swinging
limbGeo.translate(0, -0.26, 0);
const handFootGeo = new THREE.BoxGeometry(0.2, 0.14, 0.22);
const shoeGeo = new THREE.BoxGeometry(0.2, 0.14, 0.26);

/**
 * Articulated Minecraft-style blocky voxel character with hierarchical
 * shoulder/hip pivots, facial features, hair/hat/apron, walk cycle,
 * and cheerful wave-and-hop interaction on click.
 */
const BlockyPerson: React.FC<BlockyPersonProps> = ({
  position,
  skinColor = '#f5cba7',
  shirtColor,
  pantsColor,
  hairColor = '#3b2418',
  hatColor,
  apronColor,
  walkBounds,
  speed = 1.15,
  stationary = false,
  facingY = 0,
  scale = 1,
  onClick,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  const [hovered, setHovered] = useState(false);

  const navRef = useRef({
    x: position[0],
    z: position[2],
    tx: position[0],
    tz: position[2],
    waitTimer: Math.random() * 1.6,
    rotY: facingY,
    waveTimer: 0,
    phase: Math.random() * Math.PI * 2,
  });

  const mats = useMemo(() => {
    const skin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.85, flatShading: true });
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8, flatShading: true });
    const pants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85, flatShading: true });
    const hair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9, flatShading: true });
    const hat = hatColor
      ? new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.72, flatShading: true })
      : null;
    const apron = apronColor
      ? new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.82, flatShading: true })
      : null;
    const eye = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const eyeWhite = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const shoe = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 });
    const smile = new THREE.MeshBasicMaterial({ color: '#9a5543' });
    return { skin, shirt, pants, hair, hat, apron, eye, eyeWhite, shoe, smile };
  }, [skinColor, shirtColor, pantsColor, hairColor, hatColor, apronColor]);

  useEffect(
    () => () => {
      mats.skin.dispose();
      mats.shirt.dispose();
      mats.pants.dispose();
      mats.hair.dispose();
      mats.hat?.dispose();
      mats.apron?.dispose();
      mats.eye.dispose();
      mats.eyeWhite.dispose();
      mats.shoe.dispose();
      mats.smile.dispose();
    },
    [mats]
  );

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const nav = navRef.current;
    const root = rootRef.current;
    if (!root) return;

    let isMoving = false;

    if (!stationary && walkBounds && nav.waveTimer <= 0) {
      if (nav.waitTimer > 0) {
        nav.waitTimer -= dt;
      } else {
        const dx = nav.tx - nav.x;
        const dz = nav.tz - nav.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.14) {
          nav.tx = walkBounds.minX + Math.random() * (walkBounds.maxX - walkBounds.minX);
          nav.tz = walkBounds.minZ + Math.random() * (walkBounds.maxZ - walkBounds.minZ);
          nav.waitTimer = 0.8 + Math.random() * 2.1;
        } else {
          isMoving = true;
          nav.x += (dx / dist) * speed * dt;
          nav.z += (dz / dist) * speed * dt;
          const targetRot = Math.atan2(dx, dz);
          let diff = targetRot - nav.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          nav.rotY += diff * Math.min(1, dt * 7);
        }
      }
    }

    if (nav.waveTimer > 0) {
      nav.waveTimer = Math.max(0, nav.waveTimer - dt);
    }

    const walkSwing = isMoving ? Math.sin(t * 9.5 + nav.phase) : 0;
    const hop = nav.waveTimer > 0 ? Math.abs(Math.sin(t * 14)) * 0.22 : 0;
    const bob = isMoving ? Math.abs(Math.sin(t * 9.5 + nav.phase)) * 0.045 : Math.sin(t * 2.5 + nav.phase) * 0.015;

    root.position.set(nav.x, position[1] + hop + bob, nav.z);
    root.rotation.y = nav.rotY;

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = walkSwing * 0.7;
      rightLegRef.current.rotation.x = -walkSwing * 0.7;
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (nav.waveTimer > 0) {
        rightArmRef.current.rotation.x = -Math.PI * 0.85;
        rightArmRef.current.rotation.z = Math.sin(t * 18) * 0.35 - 0.2;
        leftArmRef.current.rotation.x = -0.15;
      } else {
        leftArmRef.current.rotation.x = -walkSwing * 0.65;
        rightArmRef.current.rotation.x = walkSwing * 0.65;
        rightArmRef.current.rotation.z = -0.05;
      }
    }

    if (headGroupRef.current) {
      headGroupRef.current.rotation.y = nav.waveTimer > 0 ? 0 : Math.sin(t * 1.4 + nav.phase) * 0.14;
      headGroupRef.current.rotation.x = nav.waveTimer > 0 ? -0.12 : 0;
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    navRef.current.waveTimer = 1.6;
    onClick?.();
  };

  return (
    <group
      ref={rootRef}
      position={position}
      scale={hovered ? scale * 1.04 : scale}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Left & Right Articulated Legs */}
      <group ref={leftLegRef} position={[-0.12, 0.58, 0]}>
        <mesh geometry={limbGeo} material={mats.pants} castShadow receiveShadow />
        <mesh geometry={shoeGeo} material={mats.shoe} position={[0, -0.52, 0.03]} castShadow />
      </group>
      <group ref={rightLegRef} position={[0.12, 0.58, 0]}>
        <mesh geometry={limbGeo} material={mats.pants} castShadow receiveShadow />
        <mesh geometry={shoeGeo} material={mats.shoe} position={[0, -0.52, 0.03]} castShadow />
      </group>

      {/* Torso */}
      <mesh geometry={torsoGeo} material={mats.shirt} position={[0, 0.89, 0]} castShadow receiveShadow />
      {mats.apron && (
        <mesh geometry={apronGeo} material={mats.apron} position={[0, 0.82, 0.145]} castShadow />
      )}

      {/* Left & Right Articulated Arms */}
      <group ref={leftArmRef} position={[-0.35, 1.15, 0]}>
        <mesh geometry={limbGeo} material={mats.shirt} castShadow />
        <mesh geometry={handFootGeo} material={mats.skin} position={[0, -0.5, 0]} castShadow />
      </group>
      <group ref={rightArmRef} position={[0.35, 1.15, 0]}>
        <mesh geometry={limbGeo} material={mats.shirt} castShadow />
        <mesh geometry={handFootGeo} material={mats.skin} position={[0, -0.5, 0]} castShadow />
      </group>

      {/* Head with Eyes, Hair, Smile & Optional Hat */}
      <group ref={headGroupRef} position={[0, 1.44, 0]}>
        <mesh geometry={headGeo} material={mats.skin} castShadow receiveShadow />
        {/* Hair */}
        <mesh geometry={hairTopGeo} material={mats.hair} position={[0, 0.2, 0]} castShadow />
        <mesh geometry={hairBackGeo} material={mats.hair} position={[0, 0.08, -0.2]} />
        {/* Eyes */}
        <mesh geometry={eyeGeo} material={mats.eyeWhite} position={[-0.1, 0.02, 0.232]} />
        <mesh geometry={eyeGeo} material={mats.eyeWhite} position={[0.1, 0.02, 0.232]} />
        <mesh geometry={eyeGeo} material={mats.eye} position={[-0.1, 0.02, 0.24]} scale={[0.7, 0.9, 1]} />
        <mesh geometry={eyeGeo} material={mats.eye} position={[0.1, 0.02, 0.24]} scale={[0.7, 0.9, 1]} />
        {/* Friendly smile */}
        <mesh geometry={mouthGeo} material={mats.smile} position={[0, -0.11, 0.236]} />
        {/* Optional worker hardhat / chef / cafe cap */}
        {mats.hat && (
          <group position={[0, 0.27, 0]}>
            <mesh geometry={hatBrimGeo} material={mats.hat} castShadow />
            <mesh geometry={hatTopGeo} material={mats.hat} position={[0, 0.1, 0]} castShadow />
          </group>
        )}
      </group>
    </group>
  );
};

export default BlockyPerson;
