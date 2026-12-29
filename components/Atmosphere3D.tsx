/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRID_SIZE } from '../constants';
import { AtmosphereState, LampPlacement } from '../utils/atmosphere';
import { createWaterfallTexture } from '../utils/proceduralAssets';

const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

const seededHash = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453123) % 1;

// Shared geometries
const sphereGeo = new THREE.SphereGeometry(1, 10, 8);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneGeo = new THREE.ConeGeometry(1, 1, 7);
const ringGeo = new THREE.RingGeometry(0.65, 1.0, 16);
const discGeo = new THREE.PlaneGeometry(1, 1);
const rainStreakGeo = new THREE.BoxGeometry(0.032, 1.1, 0.032);
const snowFlakeGeo = new THREE.OctahedronGeometry(0.07, 0);
const fireflyGeo = new THREE.SphereGeometry(0.055, 6, 6);

function createGlowDiscTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0.0, 'rgba(255, 226, 150, 0.92)');
    grad.addColorStop(0.32, 'rgba(255, 198, 102, 0.48)');
    grad.addColorStop(0.7, 'rgba(255, 175, 75, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 160, 60, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// --- 1. Screen-Space Dynamic Sky Dome + Night Aurora ---
export const DynamicSkyDome: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color('#2c79cc') },
      uHorizon: { value: new THREE.Color('#d8e9fa') },
      uSunColor: { value: new THREE.Color('#ffeed1') },
      uSunVis: { value: 1.0 },
      uMoonVis: { value: 0.0 },
      uRain: { value: 0.0 },
      uAurora: { value: 0.0 },
      uTime: { value: 0.0 },
      uSunSide: { value: 0.5 },
    }),
    []
  );

  const vertexShader = `
    varying vec2 vScreenUv;
    void main() {
      gl_Position = vec4(position.xy, 0.9999, 1.0);
      vScreenUv = position.xy * 0.5 + 0.5;
    }
  `;

  const fragmentShader = `
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uSunColor;
    uniform float uSunVis;
    uniform float uMoonVis;
    uniform float uRain;
    uniform float uAurora;
    uniform float uTime;
    uniform float uSunSide;
    varying vec2 vScreenUv;

    void main() {
      float y = clamp(vScreenUv.y, 0.0, 1.0);
      vec3 deepBottom = mix(uHorizon * 0.72, uZenith * 0.55, 0.35);
      vec3 sky;
      if (y > 0.38) {
        float t = smoothstep(0.38, 1.0, y);
        sky = mix(uHorizon, uZenith, pow(t, 0.85));
      } else {
        float t = smoothstep(0.0, 0.38, y);
        sky = mix(deepBottom, uHorizon, t);
      }

      // Warm horizon atmospheric glow sweeping with the sun
      float sunHorizDist = abs(vScreenUv.x - uSunSide);
      float sunVertDist = abs(y - 0.58);
      float glowMask = exp(-(sunHorizDist * sunHorizDist * 3.2 + sunVertDist * sunVertDist * 7.5));
      float horizonGlow = exp(-pow((y - 0.48) * 3.4, 2.0)) * 0.22;
      sky += uSunColor * (glowMask * 0.4 + horizonGlow) * uSunVis * (1.0 - uRain * 0.82);

      // Subtle cool lunar glow
      float moonDist = length((vScreenUv - vec2(0.76, 0.8)) * vec2(1.0, 1.35));
      float moonGlow = exp(-moonDist * moonDist * 5.0) * 0.24 * uMoonVis * (1.0 - uRain * 0.8);
      sky += vec3(0.55, 0.72, 1.0) * moonGlow;

      // Ethereal Northern Lights (Aurora Borealis) on clear nights
      if (uAurora > 0.01) {
        float wave = sin(vScreenUv.x * 5.2 + uTime * 0.28) * 0.045
                   + sin(vScreenUv.x * 9.8 - uTime * 0.19) * 0.02;
        float bandCenter = 0.82 + wave;
        float band = exp(-pow((y - bandCenter) * 11.5, 2.0));
        float shimmer = 0.65 + 0.35 * sin(vScreenUv.x * 16.0 + uTime * 0.55);
        vec3 auroraCol = mix(vec3(0.14, 0.92, 0.68), vec3(0.45, 0.36, 0.98), clamp((vScreenUv.x - 0.1) * 1.1, 0.0, 1.0));
        sky += auroraCol * band * shimmer * uAurora * 0.26;
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  useFrame(({ clock }) => {
    const mat = materialRef.current;
    if (!mat) return;
    const atmo = atmosphereRef.current;
    mat.uniforms.uZenith.value.setRGB(atmo.zenith.r, atmo.zenith.g, atmo.zenith.b);
    mat.uniforms.uHorizon.value.setRGB(atmo.horizon.r, atmo.horizon.g, atmo.horizon.b);
    mat.uniforms.uSunColor.value.setRGB(atmo.keyColor.r, atmo.keyColor.g, atmo.keyColor.b);
    mat.uniforms.uSunVis.value = atmo.sunVisibility;
    mat.uniforms.uMoonVis.value = atmo.moonVisibility;
    mat.uniforms.uRain.value = atmo.rainIntensity;
    mat.uniforms.uAurora.value = atmo.auroraOpacity;
    mat.uniforms.uTime.value = clock.elapsedTime;
    const sunProgress = THREE.MathUtils.clamp((atmo.hour - 5.0) / 14.0, 0.0, 1.0);
    mat.uniforms.uSunSide.value = THREE.MathUtils.lerp(0.18, 0.82, sunProgress);
  });

  return (
    <mesh raycast={() => null} renderOrder={-100} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        depthTest={false}
        depthWrite={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
};

// --- 2. Twinkling Starfield + Visible Celestial Bodies (Sun & Moon) ---
export const CelestialBodies: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const starPointsRef = useRef<THREE.Points>(null);
  const starMatRef = useRef<THREE.PointsMaterial>(null);
  const sunGroupRef = useRef<THREE.Group>(null);
  const sunMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const moonGroupRef = useRef<THREE.Group>(null);
  const moonMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const starGeo = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = seededHash(i * 3.1 + 1);
      const v = seededHash(i * 7.3 + 2);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(Math.max(0.08, v));
      const r = 72 + seededHash(i * 11.7) * 20;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => () => starGeo.dispose(), [starGeo]);

  useFrame(({ clock }) => {
    const atmo = atmosphereRef.current;
    const t = clock.elapsedTime;

    if (starMatRef.current) {
      const twinkle = 0.86 + Math.sin(t * 2.1) * 0.14;
      starMatRef.current.opacity = atmo.starOpacity * twinkle;
      if (starPointsRef.current) {
        starPointsRef.current.visible = atmo.starOpacity > 0.02;
        starPointsRef.current.rotation.y = t * 0.005;
      }
    }

    if (sunGroupRef.current && sunMatRef.current) {
      sunGroupRef.current.position.set(
        atmo.sunPosition[0] * 1.1,
        atmo.sunPosition[1] * 1.1,
        atmo.sunPosition[2] * 1.1
      );
      const sunShow = atmo.sunVisibility * (1 - atmo.rainIntensity * 0.85);
      sunGroupRef.current.visible = sunShow > 0.03;
      sunMatRef.current.opacity = sunShow;
      sunMatRef.current.color.setRGB(atmo.keyColor.r, atmo.keyColor.g, atmo.keyColor.b);
    }

    if (moonGroupRef.current && moonMatRef.current) {
      moonGroupRef.current.position.set(
        atmo.moonPosition[0] * 1.05,
        atmo.moonPosition[1] * 1.05,
        atmo.moonPosition[2] * 1.05
      );
      const moonShow = atmo.moonVisibility * (1 - atmo.rainIntensity * 0.75);
      moonGroupRef.current.visible = moonShow > 0.03;
      moonMatRef.current.opacity = moonShow;
    }
  });

  return (
    <group raycast={() => null}>
      <points ref={starPointsRef} geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          ref={starMatRef}
          color="#e2ecff"
          size={0.85}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </points>

      <group ref={sunGroupRef}>
        <mesh geometry={sphereGeo} scale={2.1}>
          <meshBasicMaterial ref={sunMatRef} color="#fff6cc" transparent opacity={1} fog={false} />
        </mesh>
      </group>

      <group ref={moonGroupRef}>
        <mesh geometry={sphereGeo} scale={1.55}>
          <meshBasicMaterial ref={moonMatRef} color="#dbeafe" transparent opacity={0} fog={false} />
        </mesh>
      </group>
    </group>
  );
};

// --- 3. Floating Island Underside + Cascading Waterfall + Crystals + Mini Islets ---
export const FloatingIslandBase: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
  gridSize?: number;
}> = ({ atmosphereRef, gridSize = GRID_SIZE }) => {
  const half = gridSize / 2;
  const scaleRatio = gridSize / 15;
  const waterfallTex = useMemo(() => createWaterfallTexture(), []);

  const sideRocks = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2 + seededHash(i * 4.7) * 0.2;
        const radius = half * (0.58 + seededHash(i * 9.3) * 0.24);
        const rx = Math.cos(angle) * radius;
        const rz = Math.sin(angle) * radius;
        const s = 1.45 + seededHash(i * 2.1) * 1.3;
        const h = 2.6 + seededHash(i * 6.5) * 3.0;
        return { rx, rz, s, h, ry: -1.35 - h * 0.5, rotY: seededHash(i * 3.9) * Math.PI };
      }),
    [half]
  );

  const miniIslets = useMemo(
    () => [
      { pos: [-11.5 * scaleRatio, -2.5, 8.2 * scaleRatio] as [number, number, number], s: 1.45, phase: 0.4, tree: true },
      { pos: [11.6 * scaleRatio, -1.7, -7.2 * scaleRatio] as [number, number, number], s: 1.25, phase: 1.9, tree: true },
      { pos: [-10.2 * scaleRatio, -3.4, -9.8 * scaleRatio] as [number, number, number], s: 0.95, phase: 3.1, tree: false },
    ],
    [scaleRatio]
  );

  const dirtMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#785a46', roughness: 0.94, flatShading: true }),
    []
  );
  const rockLightMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, flatShading: true }),
    []
  );
  const rockDarkMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92, flatShading: true }),
    []
  );
  const mossMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.88, flatShading: true }),
    []
  );
  const treeMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.9, flatShading: true }),
    []
  );
  const trunkMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.95 }),
    []
  );
  const crystalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#67e8f9',
        emissive: '#06b6d4',
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.2,
      }),
    []
  );
  const waterfallAlphaTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, '#ffffff');
      grad.addColorStop(0.62, '#ffffff');
      grad.addColorStop(0.88, '#666666');
      grad.addColorStop(1.0, '#000000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 4, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);
  const waterfallMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: waterfallTex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    [waterfallTex]
  );
  const waterfallCurtainMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: waterfallTex,
        alphaMap: waterfallAlphaTex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [waterfallTex, waterfallAlphaTex]
  );
  const snowMossColor = useMemo(() => new THREE.Color('#dbeafe'), []);
  const mistMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    []
  );

  const isletRefs = useRef<(THREE.Group | null)[]>([]);
  const mistRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const atmo = atmosphereRef.current;

    // Gentle snow tint on island grass & moss
    _tempColor.set('#10b981').lerp(snowMossColor, atmo.snowIntensity * 0.72);
    mossMat.color.copy(_tempColor);

    // Underside sky-crystals glow brighter at night
    crystalMat.emissiveIntensity = 0.25 + atmo.lampGlow * 1.45;

    // Scroll waterfall froth downwards continuously
    waterfallTex.offset.y += dt * 1.15;

    // Animate waterfall base mist puffs
    mistRefs.current.forEach((m, i) => {
      if (!m) return;
      const cycle = (t * 0.8 + i * 0.35) % 1;
      const s = 0.38 + cycle * 0.6;
      m.scale.set(s, s * 0.65, s);
      m.position.y = -6.2 + cycle * 1.1;
      m.position.x = 7.9 + Math.sin(t * 2 + i) * 0.18;
    });

    // Hover mini sky-islets
    isletRefs.current.forEach((g, idx) => {
      if (!g) return;
      const base = miniIslets[idx];
      g.position.y = base.pos[1] + Math.sin(t * 0.7 + base.phase) * 0.25;
    });
  });

  useEffect(
    () => () => {
      waterfallTex.dispose();
      waterfallAlphaTex.dispose();
      dirtMat.dispose();
      rockLightMat.dispose();
      rockDarkMat.dispose();
      mossMat.dispose();
      treeMat.dispose();
      trunkMat.dispose();
      crystalMat.dispose();
      waterfallMat.dispose();
      waterfallCurtainMat.dispose();
      mistMat.dispose();
    },
    [
      waterfallTex,
      waterfallAlphaTex,
      dirtMat,
      rockLightMat,
      rockDarkMat,
      mossMat,
      treeMat,
      trunkMat,
      crystalMat,
      waterfallMat,
      waterfallCurtainMat,
      mistMat,
    ]
  );

  return (
    <group raycast={() => null}>
      {/* Upper earth shelf */}
      <mesh position={[0, -1.18, 0]} material={dirtMat} receiveShadow castShadow>
        <boxGeometry args={[gridSize + 0.35, 0.85, gridSize + 0.35]} />
      </mesh>

      {/* Main tapered floating rock core tucked cleanly below earth shelf */}
      <mesh
        position={[0, -4.75, 0]}
        rotation={[Math.PI, Math.PI / 4, 0]}
        material={rockLightMat}
        receiveShadow
      >
        <coneGeometry args={[gridSize * 0.56, 6.4, 8]} />
      </mesh>

      {/* Deep central spire */}
      <mesh
        position={[0, -7.8, 0]}
        rotation={[Math.PI, Math.PI / 8, 0]}
        material={rockDarkMat}
      >
        <coneGeometry args={[gridSize * 0.26, 5.2, 6]} />
      </mesh>

      {/* Perimeter jagged cliff crags */}
      {sideRocks.map((rock, idx) => (
        <mesh
          key={idx}
          geometry={coneGeo}
          material={idx % 2 === 0 ? rockDarkMat : rockLightMat}
          position={[rock.rx, rock.ry, rock.rz]}
          rotation={[Math.PI, rock.rotY, 0]}
          scale={[rock.s, rock.h, rock.s * 0.85]}
          receiveShadow
        />
      ))}

      {/* Glowing sky-crystals hanging beneath cliff rim */}
      {[
        [-3.2, -3.6, 5.4, 0.28],
        [3.6, -4.1, 4.9, 0.25],
        [-0.8, -5.8, -3.4, 0.3],
      ].map(([cx, cy, cz, cs], i) => (
        <mesh
          key={i}
          geometry={coneGeo}
          material={crystalMat}
          position={[cx, cy, cz]}
          rotation={[Math.PI, i * 1.1, 0.22]}
          scale={[cs, cs * 3.1, cs]}
        />
      ))}

      {/* Cascading Sky Waterfall off east edge */}
      <group>
        {/* Top lip pool */}
        <mesh position={[half - 0.05, -0.34, 1.5]} rotation={[-Math.PI / 2, 0, 0]} material={waterfallMat}>
          <planeGeometry args={[1.15, 1.4]} />
        </mesh>
        {/* Falling vertical curtain */}
        <mesh position={[half + 0.22, -3.55, 1.5]} rotation={[0, Math.PI / 2, 0]} material={waterfallCurtainMat}>
          <planeGeometry args={[1.4, 6.5]} />
        </mesh>
        {/* Rising mist puffs at bottom */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              mistRefs.current[i] = el;
            }}
            geometry={sphereGeo}
            material={mistMat}
            position={[half + 0.4, -6.0, 1.0 + i * 0.5]}
            scale={0.45}
          />
        ))}
      </group>

      {/* Hovering Mini Sky-Islets with tiny pines */}
      {miniIslets.map((islet, idx) => (
        <group
          key={idx}
          ref={(el) => {
            isletRefs.current[idx] = el;
          }}
          position={islet.pos}
          scale={islet.s}
        >
          <mesh geometry={cylGeo} material={mossMat} position={[0, 0.2, 0]} scale={[1.05, 0.32, 1.05]} receiveShadow />
          <mesh geometry={coneGeo} material={dirtMat} position={[0, -0.35, 0]} rotation={[Math.PI, 0.4, 0]} scale={[0.98, 0.9, 0.98]} />
          <mesh geometry={coneGeo} material={rockDarkMat} position={[0, -1.15, 0]} rotation={[Math.PI, 1.1, 0]} scale={[0.68, 1.4, 0.68]} />
          {islet.tree && (
            <group position={[0.15, 0.36, -0.1]}>
              <mesh geometry={cylGeo} material={trunkMat} position={[0, 0.18, 0]} scale={[0.07, 0.36, 0.07]} />
              <mesh geometry={coneGeo} material={treeMat} position={[0, 0.5, 0]} scale={[0.36, 0.55, 0.36]} castShadow />
              <mesh geometry={coneGeo} material={treeMat} position={[0, 0.8, 0]} scale={[0.26, 0.42, 0.26]} castShadow />
            </group>
          )}
        </group>
      ))}
    </group>
  );
};

// --- 4. Orbiting Hot Air Balloon with Night Burner Glow ---
export const HotAirBalloon: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const burnerMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.4,
      }),
    []
  );
  const envelopeMatA = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.72, flatShading: true }), []);
  const envelopeMatB = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.72, flatShading: true }), []);
  const basketMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.9 }), []);

  useEffect(
    () => () => {
      burnerMat.dispose();
      envelopeMatA.dispose();
      envelopeMatB.dispose();
      basketMat.dispose();
    },
    [burnerMat, envelopeMatA, envelopeMatB, basketMat]
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    const atmo = atmosphereRef.current;
    // Hide smoothly only during heavy rainstorms
    const visible = atmo.rainIntensity < 0.6;
    groupRef.current.visible = visible;
    if (!visible) return;

    const angle = t * 0.12 + 1.1;
    groupRef.current.position.set(
      Math.cos(angle) * 12.8,
      6.6 + Math.sin(t * 0.9) * 0.45,
      Math.sin(angle) * 12.2
    );
    groupRef.current.rotation.y = -angle;
    burnerMat.opacity = 0.25 + atmo.lampGlow * 0.75 * (0.8 + Math.sin(t * 9) * 0.2);
  });

  return (
    <group ref={groupRef} scale={0.9} raycast={() => null}>
      {/* Envelope */}
      <mesh geometry={sphereGeo} material={envelopeMatA} position={[0, 1.35, 0]} scale={[0.92, 1.08, 0.92]} castShadow />
      <mesh geometry={sphereGeo} material={envelopeMatB} position={[0, 1.35, 0]} scale={[0.94, 0.42, 0.94]} />
      <mesh geometry={cylGeo} material={envelopeMatA} position={[0, 0.45, 0]} scale={[0.35, 0.28, 0.35]} />
      {/* Burner flame */}
      <mesh geometry={sphereGeo} material={burnerMat} position={[0, 0.2, 0]} scale={0.14} />
      {/* Wicker basket */}
      <mesh geometry={boxGeo} material={basketMat} position={[0, -0.22, 0]} scale={[0.34, 0.26, 0.34]} castShadow />
    </group>
  );
};

// --- 5. Drifting Volumetric Clouds ---
interface CloudData {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  puffs: { ox: number; oy: number; oz: number; s: number }[];
  threshold: number;
}

export const DriftingClouds: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const clouds = useMemo<CloudData[]>(() => {
    const list: CloudData[] = [];
    for (let i = 0; i < 18; i++) {
      const band = i % 3;
      const y =
        band === 0
          ? 7.2 + seededHash(i * 3.7) * 2.8
          : band === 1
          ? 1.2 + seededHash(i * 5.1) * 3.6
          : -5.4 + seededHash(i * 2.9) * 2.2;
      const zSpread = band === 0 ? 15 : 19;
      let z = (seededHash(i * 7.3) - 0.5) * 2 * zSpread;
      if (band === 1 && Math.abs(z) < 9.5) {
        z = z >= 0 ? 10.2 + seededHash(i) * 4.5 : -10.2 - seededHash(i) * 4.5;
      }
      const x = (seededHash(i * 11.1) - 0.5) * 44;
      const puffCount = 4 + Math.floor(seededHash(i * 13.7) * 4);
      const puffs = Array.from({ length: puffCount }, (_, p) => ({
        ox: (seededHash(i * 19 + p * 3.1) - 0.5) * 2.5,
        oy: (seededHash(i * 23 + p * 5.3) - 0.5) * 0.55,
        oz: (seededHash(i * 29 + p * 7.7) - 0.5) * 1.6,
        s: 0.58 + seededHash(i * 31 + p * 2.3) * 0.65,
      }));
      list.push({
        x,
        y,
        z,
        scale: (band === 2 ? 1.5 : 1.0) * (0.9 + seededHash(i * 17.3) * 0.8),
        speed: 0.45 + seededHash(i * 4.3) * 0.75,
        puffs,
        threshold: i < 6 ? 0.0 : i < 12 ? 0.36 : 0.68,
      });
    }
    return list;
  }, []);

  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const cloudMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.96,
        flatShading: true,
        transparent: true,
        opacity: 0.85,
      }),
    []
  );

  useEffect(() => () => cloudMat.dispose(), [cloudMat]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const atmo = atmosphereRef.current;
    cloudMat.color.setRGB(atmo.cloudTint.r, atmo.cloudTint.g, atmo.cloudTint.b);
    cloudMat.opacity = atmo.cloudOpacity;

    const bound = 25;
    for (let i = 0; i < clouds.length; i++) {
      const g = groupRefs.current[i];
      if (!g) continue;
      const c = clouds[i];
      g.position.x += c.speed * atmo.windSpeed * dt;
      if (g.position.x > bound) g.position.x = -bound;

      const vis = THREE.MathUtils.clamp((atmo.cloudCoverage - c.threshold) / 0.24, 0, 1);
      g.visible = vis > 0.01;
      if (g.visible) {
        const s = c.scale * (0.25 + 0.75 * vis);
        g.scale.set(s, s * 0.68, s);
      }
    }
  });

  return (
    <group raycast={() => null}>
      {clouds.map((c, i) => (
        <group
          key={i}
          ref={(el) => {
            groupRefs.current[i] = el;
          }}
          position={[c.x, c.y, c.z]}
        >
          {c.puffs.map((p, pi) => (
            <mesh key={pi} geometry={sphereGeo} material={cloudMat} position={[p.ox, p.oy, p.oz]} scale={p.s} />
          ))}
        </group>
      ))}
    </group>
  );
};

// --- 6. Rain Streaks + Ripples & Snowflakes ---
export const WeatherParticles: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const dropCount = 460;
  const rippleCount = 90;
  const snowCount = 260;

  const dropsRef = useRef<THREE.InstancedMesh>(null);
  const ripplesRef = useRef<THREE.InstancedMesh>(null);
  const snowRef = useRef<THREE.InstancedMesh>(null);

  const dropMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0, depthWrite: false }), []);
  const rippleMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), []);
  const snowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0, depthWrite: false }), []);

  const dropState = useMemo(() => {
    const arr = new Float32Array(dropCount * 4);
    const spread = GRID_SIZE + 5;
    for (let i = 0; i < dropCount; i++) {
      arr[i * 4 + 0] = (seededHash(i * 3.1) - 0.5) * spread;
      arr[i * 4 + 1] = seededHash(i * 5.7) * 14 - 1;
      arr[i * 4 + 2] = (seededHash(i * 7.9) - 0.5) * spread;
      arr[i * 4 + 3] = 15 + seededHash(i * 11.3) * 8;
    }
    return arr;
  }, []);

  const rippleState = useMemo(() => {
    const arr = new Float32Array(rippleCount * 4);
    const spread = GRID_SIZE - 0.6;
    for (let i = 0; i < rippleCount; i++) {
      arr[i * 4 + 0] = (seededHash(i * 13.3 + 2) - 0.5) * spread;
      arr[i * 4 + 1] = (seededHash(i * 17.7 + 4) - 0.5) * spread;
      arr[i * 4 + 2] = seededHash(i * 19.1);
      arr[i * 4 + 3] = 1.4 + seededHash(i * 23.3) * 1.1;
    }
    return arr;
  }, []);

  const snowState = useMemo(() => {
    const arr = new Float32Array(snowCount * 4);
    const spread = GRID_SIZE + 6;
    for (let i = 0; i < snowCount; i++) {
      arr[i * 4 + 0] = (seededHash(i * 5.3 + 9) - 0.5) * spread;
      arr[i * 4 + 1] = seededHash(i * 7.1 + 3) * 13 - 1;
      arr[i * 4 + 2] = (seededHash(i * 9.7 + 5) - 0.5) * spread;
      arr[i * 4 + 3] = 1.4 + seededHash(i * 12.1) * 1.3;
    }
    return arr;
  }, []);

  useEffect(
    () => () => {
      dropMat.dispose();
      rippleMat.dispose();
      snowMat.dispose();
    },
    [dropMat, rippleMat, snowMat]
  );

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const { rainIntensity: rain, snowIntensity: snow } = atmosphereRef.current;

    const drops = dropsRef.current;
    const ripples = ripplesRef.current;
    if (drops && ripples) {
      const showRain = rain > 0.02;
      drops.visible = showRain;
      ripples.visible = showRain;
      if (showRain) {
        dropMat.opacity = rain * 0.62;
        rippleMat.opacity = rain * 0.42;
        const spread = GRID_SIZE + 5;
        const half = spread / 2;
        const activeDrops = Math.max(1, Math.floor(dropCount * rain));
        drops.count = activeDrops;
        for (let i = 0; i < activeDrops; i++) {
          const idx = i * 4;
          let x = dropState[idx];
          let y = dropState[idx + 1] - dropState[idx + 3] * dt;
          x += 2.6 * dt;
          if (y < -1.5) {
            y = 12.5 + seededHash(i + x * 0.1) * 2.5;
            x = ((x + half) % spread) - half;
          }
          dropState[idx] = x;
          dropState[idx + 1] = y;
          _dummy.position.set(x, y, dropState[idx + 2]);
          _dummy.rotation.set(0, 0, 0.16);
          _dummy.scale.set(1, 0.75 + rain * 0.55, 1);
          _dummy.updateMatrix();
          drops.setMatrixAt(i, _dummy.matrix);
        }
        drops.instanceMatrix.needsUpdate = true;

        const activeRipples = Math.max(1, Math.floor(rippleCount * rain));
        ripples.count = activeRipples;
        const islandSpread = GRID_SIZE - 0.6;
        for (let i = 0; i < activeRipples; i++) {
          const idx = i * 4;
          let phase = rippleState[idx + 2] + rippleState[idx + 3] * dt;
          if (phase >= 1) {
            phase -= 1;
            rippleState[idx + 0] = (seededHash(i * 4.7 + t) - 0.5) * islandSpread;
            rippleState[idx + 1] = (seededHash(i * 8.3 + t * 1.3) - 0.5) * islandSpread;
          }
          rippleState[idx + 2] = phase;
          const r = 0.08 + phase * 0.34;
          _dummy.position.set(rippleState[idx + 0], -0.26, rippleState[idx + 1]);
          _dummy.rotation.set(-Math.PI / 2, 0, 0);
          _dummy.scale.set(r, r, 1);
          _dummy.updateMatrix();
          ripples.setMatrixAt(i, _dummy.matrix);
        }
        ripples.instanceMatrix.needsUpdate = true;
      }
    }

    const snowMesh = snowRef.current;
    if (snowMesh) {
      const showSnow = snow > 0.02;
      snowMesh.visible = showSnow;
      if (showSnow) {
        snowMat.opacity = snow * 0.88;
        const activeSnow = Math.max(1, Math.floor(snowCount * snow));
        snowMesh.count = activeSnow;
        const spread = GRID_SIZE + 6;
        const half = spread / 2;
        for (let i = 0; i < activeSnow; i++) {
          const idx = i * 4;
          let x = snowState[idx] + Math.sin(t * 1.4 + i) * 0.65 * dt;
          let y = snowState[idx + 1] - snowState[idx + 3] * dt;
          const z = snowState[idx + 2] + Math.cos(t * 1.1 + i) * 0.35 * dt;
          if (y < -1.2) {
            y = 11.5 + seededHash(i + t * 0.1) * 2.0;
            x = ((x + half) % spread) - half;
          }
          snowState[idx] = x;
          snowState[idx + 1] = y;
          snowState[idx + 2] = z;
          _dummy.position.set(x, y, z);
          _dummy.rotation.set(t + i, t * 0.7, 0);
          const s = 0.75 + (i % 3) * 0.3;
          _dummy.scale.set(s, s, s);
          _dummy.updateMatrix();
          snowMesh.setMatrixAt(i, _dummy.matrix);
        }
        snowMesh.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group raycast={() => null}>
      <instancedMesh ref={dropsRef} args={[rainStreakGeo, dropMat, dropCount]} frustumCulled={false} />
      <instancedMesh ref={ripplesRef} args={[ringGeo, rippleMat, rippleCount]} frustumCulled={false} />
      <instancedMesh ref={snowRef} args={[snowFlakeGeo, snowMat, snowCount]} frustumCulled={false} />
    </group>
  );
};

// --- 7. Night Fireflies Around Parks & Homes ---
export const FireflySystem: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const count = 26;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0, depthWrite: false }),
    []
  );
  const anchors = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (seededHash(i * 4.1) - 0.5) * 9.5,
        y: 0.15 + seededHash(i * 6.3) * 1.15,
        z: (seededHash(i * 8.9) - 0.5) * 9.5,
        phase: seededHash(i * 13.7) * Math.PI * 2,
      })),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const op = atmosphereRef.current.fireflyOpacity;
    mesh.visible = op > 0.03;
    if (!mesh.visible) return;
    const t = clock.elapsedTime;
    mat.opacity = op * 0.9;
    for (let i = 0; i < count; i++) {
      const a = anchors[i];
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + a.phase);
      const s = 0.35 + pulse * 0.85;
      _dummy.position.set(
        a.x + Math.sin(t * 0.9 + a.phase) * 0.35,
        a.y + Math.sin(t * 1.3 + a.phase) * 0.18,
        a.z + Math.cos(t * 0.8 + a.phase) * 0.35
      );
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[fireflyGeo, mat, count]} frustumCulled={false} raycast={() => null} />;
};

// --- 8. Soaring Daytime Birds ---
const Bird: React.FC<{
  radius: number;
  height: number;
  speed: number;
  offset: number;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ radius, height, speed, offset, atmosphereRef }) => {
  const ref = useRef<THREE.Group>(null);
  const birdMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1e293b' }), []);
  useEffect(() => () => birdMat.dispose(), [birdMat]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const atmo = atmosphereRef.current;
    const show = atmo.sunVisibility > 0.2 && atmo.rainIntensity < 0.4;
    ref.current.visible = show;
    if (!show) return;

    const t = clock.elapsedTime * speed + offset;
    ref.current.position.set(
      Math.cos(t) * radius,
      height + Math.sin(t * 1.7) * 0.4,
      Math.sin(t) * radius * 0.72
    );
    ref.current.rotation.y = -t;
    ref.current.scale.y = 0.8 + Math.sin(clock.elapsedTime * 12 + offset) * 0.45;
  });

  return (
    <group ref={ref}>
      <mesh geometry={boxGeo} material={birdMat} scale={[0.24, 0.04, 0.06]} position={[0.12, 0, 0]} rotation={[0, 0.35, 0.2]} />
      <mesh geometry={boxGeo} material={birdMat} scale={[0.24, 0.04, 0.06]} position={[-0.12, 0, 0]} rotation={[0, -0.35, -0.2]} />
    </group>
  );
};

export const SkyBirds: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => (
  <group raycast={() => null}>
    <Bird radius={8.5} height={5.2} speed={0.42} offset={0} atmosphereRef={atmosphereRef} />
    <Bird radius={10.2} height={5.8} speed={0.36} offset={2.1} atmosphereRef={atmosphereRef} />
    <Bird radius={7.4} height={4.9} speed={0.48} offset={4.2} atmosphereRef={atmosphereRef} />
  </group>
);

// --- 9. Road Streetlamps with Glowing Lanterns & Ground Light Pools ---
const WORLD_OFFSET = GRID_SIZE / 2 - 0.5;

export const StreetLampSystem: React.FC<{
  lamps: LampPlacement[];
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
  gridSize?: number;
}> = ({ lamps, atmosphereRef, gridSize = GRID_SIZE }) => {
  const worldOffset = gridSize / 2 - 0.5;
  const glowTex = useMemo(() => createGlowDiscTexture(), []);

  const poleMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.75 }),
    []
  );
  const bulbMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#fbbf24',
        emissiveIntensity: 0.1,
        roughness: 0.2,
        metalness: 0.1,
      }),
    []
  );
  const poolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    [glowTex]
  );

  const pointLightIndices = useMemo(() => {
    if (lamps.length === 0) return [];
    const maxLights = Math.min(4, lamps.length);
    return Array.from({ length: maxLights }, (_, i) => Math.floor((i * lamps.length) / maxLights));
  }, [lamps]);

  const pointLightRefs = useRef<(THREE.PointLight | null)[]>([]);

  useEffect(
    () => () => {
      glowTex.dispose();
      poleMat.dispose();
      bulbMat.dispose();
      poolMat.dispose();
    },
    [glowTex, poleMat, bulbMat, poolMat]
  );

  const bulbNightColor = useMemo(() => new THREE.Color('#fff1c1'), []);

  useFrame(() => {
    const glow = atmosphereRef.current.lampGlow;
    bulbMat.emissiveIntensity = 0.08 + glow * 2.6;
    _tempColor.set('#cbd5e1').lerp(bulbNightColor, glow);
    bulbMat.color.copy(_tempColor);
    poolMat.opacity = glow * 0.58;

    const realIntensity = glow * 2.3;
    pointLightRefs.current.forEach((light) => {
      if (light) {
        light.intensity = realIntensity;
        light.visible = realIntensity > 0.04;
      }
    });
  });

  if (lamps.length === 0) return null;

  return (
    <group raycast={() => null}>
      {lamps.map((lamp, idx) => {
        const wx = lamp.tileX - worldOffset + lamp.offsetX;
        const wz = lamp.tileY - worldOffset + lamp.offsetZ;
        const isLightSource = pointLightIndices.includes(idx);
        const lightSlot = pointLightIndices.indexOf(idx);

        return (
          <group key={lamp.key} position={[wx, -0.29, wz]}>
            <group rotation={[0, lamp.rotY, 0]}>
              <mesh geometry={cylGeo} material={poleMat} position={[0, 0.045, 0]} scale={[0.045, 0.09, 0.045]} castShadow />
              <mesh geometry={cylGeo} material={poleMat} position={[0, 0.34, 0]} scale={[0.018, 0.58, 0.018]} castShadow />
              <mesh geometry={boxGeo} material={poleMat} position={[0.065, 0.62, 0]} scale={[0.15, 0.02, 0.02]} />
              <mesh geometry={coneGeo} material={poleMat} position={[0.125, 0.635, 0]} scale={[0.06, 0.045, 0.06]} />
              <mesh geometry={sphereGeo} material={bulbMat} position={[0.125, 0.585, 0]} scale={0.042} />
              {isLightSource && (
                <pointLight
                  ref={(el) => {
                    pointLightRefs.current[lightSlot] = el;
                  }}
                  position={[0.125, 0.52, 0]}
                  color="#ffcb77"
                  intensity={0}
                  distance={5.0}
                  decay={1.8}
                />
              )}
            </group>

            <mesh
              geometry={discGeo}
              material={poolMat}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[Math.cos(lamp.rotY) * 0.14, 0.016, -Math.sin(lamp.rotY) * 0.14]}
              scale={1.45}
            />
          </group>
        );
      })}
    </group>
  );
};

// --- 10. Orbiting Pastel Sky Airship / Dirigible ---
export const SkyAirship: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const propRef = useRef<THREE.Mesh>(null);

  const hullMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.58, flatShading: true }),
    []
  );
  const stripeMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.52, flatShading: true }),
    []
  );
  const finMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.6, flatShading: true }),
    []
  );
  const gondolaMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85, flatShading: true }),
    []
  );
  const winMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.35,
      }),
    []
  );

  useEffect(
    () => () => {
      hullMat.dispose();
      stripeMat.dispose();
      finMat.dispose();
      gondolaMat.dispose();
      winMat.dispose();
    },
    [hullMat, stripeMat, finMat, gondolaMat, winMat]
  );

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!groupRef.current) return;
    const atmo = atmosphereRef.current;
    const visible = atmo.rainIntensity < 0.72;
    groupRef.current.visible = visible;
    if (!visible) return;

    const t = clock.elapsedTime;
    const angle = -t * 0.085 + 3.6;
    const rx = 14.5;
    const rz = 13.8;
    groupRef.current.position.set(
      Math.cos(angle) * rx,
      8.2 + Math.sin(t * 0.7 + 1.2) * 0.4,
      Math.sin(angle) * rz
    );
    groupRef.current.rotation.y = -angle - Math.PI / 2;
    if (propRef.current) {
      propRef.current.rotation.x += dt * 16;
    }
    winMat.opacity = 0.25 + atmo.windowGlow * 0.75;
  });

  return (
    <group ref={groupRef} scale={0.78} raycast={() => null}>
      {/* Elongated dirigible hull */}
      <mesh geometry={sphereGeo} material={hullMat} scale={[1.85, 0.76, 0.76]} castShadow />
      {/* Center accent band */}
      <mesh geometry={sphereGeo} material={stripeMat} scale={[0.42, 0.78, 0.78]} position={[0.15, 0, 0]} />
      {/* Tail fins */}
      <mesh geometry={boxGeo} material={finMat} position={[-1.45, 0.45, 0]} scale={[0.45, 0.55, 0.06]} />
      <mesh geometry={boxGeo} material={finMat} position={[-1.45, -0.32, 0]} scale={[0.38, 0.35, 0.06]} />
      <mesh geometry={boxGeo} material={finMat} position={[-1.45, 0, 0.45]} scale={[0.42, 0.06, 0.5]} />
      <mesh geometry={boxGeo} material={finMat} position={[-1.45, 0, -0.45]} scale={[0.42, 0.06, 0.5]} />
      {/* Gondola cabin */}
      <mesh geometry={boxGeo} material={gondolaMat} position={[0.15, -0.92, 0]} scale={[0.82, 0.28, 0.36]} castShadow />
      {/* Warm glowing cabin windows */}
      <mesh geometry={boxGeo} material={winMat} position={[0.15, -0.9, 0.19]} scale={[0.62, 0.1, 0.02]} />
      <mesh geometry={boxGeo} material={winMat} position={[0.15, -0.9, -0.19]} scale={[0.62, 0.1, 0.02]} />
      {/* Rear spinning propeller */}
      <mesh ref={propRef} geometry={boxGeo} material={finMat} position={[-0.32, -0.92, 0]} scale={[0.04, 0.32, 0.06]} />
    </group>
  );
};

// --- 11. Subtle Clear-Night Shooting Stars ---
export const ShootingStars: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const stateRef = useRef({
    active: false,
    timer: 3.5,
    age: 0,
    dur: 0.9,
    sx: -14,
    sy: 18,
    sz: -12,
    vx: 18,
    vy: -7,
    vz: 6,
  });

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    []
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const mesh = meshRef.current;
    if (!mesh) return;
    const atmo = atmosphereRef.current;
    const st = stateRef.current;

    if (atmo.starOpacity < 0.45 || atmo.rainIntensity > 0.25) {
      mesh.visible = false;
      st.active = false;
      return;
    }

    if (!st.active) {
      st.timer -= dt;
      mesh.visible = false;
      if (st.timer <= 0) {
        st.active = true;
        st.age = 0;
        st.dur = 0.75 + Math.random() * 0.45;
        st.sx = -18 + Math.random() * 14;
        st.sy = 14 + Math.random() * 9;
        st.sz = -22 + Math.random() * 10;
        st.vx = 18 + Math.random() * 10;
        st.vy = -6 - Math.random() * 4;
        st.vz = 5 + Math.random() * 6;
      }
      return;
    }

    st.age += dt;
    const p = st.age / st.dur;
    if (p >= 1) {
      st.active = false;
      st.timer = 4.5 + Math.random() * 7.5;
      mesh.visible = false;
      return;
    }

    mesh.visible = true;
    mesh.position.set(st.sx + st.vx * st.age, st.sy + st.vy * st.age, st.sz + st.vz * st.age);
    mesh.rotation.set(0, -Math.atan2(st.vz, st.vx), Math.atan2(st.vy, Math.hypot(st.vx, st.vz)));
    mat.opacity = Math.sin(p * Math.PI) * atmo.starOpacity * 0.9;
  });

  return (
    <mesh ref={meshRef} visible={false} material={mat} raycast={() => null}>
      <boxGeometry args={[2.4, 0.05, 0.05]} />
    </mesh>
  );
};

// --- 12. Soft Pastel Post-Rain Rainbow Arc ---
export const PostRainRainbow: React.FC<{
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}> = ({ atmosphereRef }) => {
  const groupRef = useRef<THREE.Group>(null);
  const prevRainRef = useRef(0);
  const opacityRef = useRef(0);

  const bands = useMemo(
    () => [
      { r: 15.6, color: '#f87171' },
      { r: 15.25, color: '#fbbf24' },
      { r: 14.9, color: '#4ade80' },
      { r: 14.55, color: '#38bdf8' },
      { r: 14.2, color: '#a78bfa' },
    ],
    []
  );

  const bandMats = useMemo(
    () =>
      bands.map(
        (b) =>
          new THREE.MeshBasicMaterial({
            color: b.color,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
          })
      ),
    [bands]
  );

  useEffect(() => () => bandMats.forEach((m) => m.dispose()), [bandMats]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const atmo = atmosphereRef.current;

    // Trigger soft lingering rainbow when clearing up after rain in daylight
    if (prevRainRef.current > 0.35 && atmo.rainIntensity < 0.2 && atmo.sunVisibility > 0.25) {
      opacityRef.current = 1.0;
    }
    prevRainRef.current = atmo.rainIntensity;

    if (atmo.rainIntensity > 0.5 || atmo.sunVisibility < 0.15) {
      opacityRef.current = Math.max(0, opacityRef.current - dt * 0.4);
    } else if (opacityRef.current > 0) {
      opacityRef.current = Math.max(0, opacityRef.current - dt * 0.025);
    }

    const show = opacityRef.current > 0.01;
    if (groupRef.current) groupRef.current.visible = show;
    if (!show) return;

    const op = opacityRef.current * 0.26 * atmo.sunVisibility;
    bandMats.forEach((m) => {
      m.opacity = op;
    });
  });

  return (
    <group ref={groupRef} position={[-6, -1.5, -12]} rotation={[0, Math.PI / 4, 0]} visible={false} raycast={() => null}>
      {bands.map((b, i) => (
        <mesh key={b.color} material={bandMats[i]}>
          <ringGeometry args={[b.r, b.r + 0.36, 48, 1, 0, Math.PI]} />
        </mesh>
      ))}
    </group>
  );
};
