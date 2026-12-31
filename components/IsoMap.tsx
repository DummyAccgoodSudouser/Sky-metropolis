import Vehicles from './Vehicles';
import Life from './Life';
import { streetLife } from '../utils/streets';
import Portal, { Wave } from './Portal';
import NightShow from './NightShow';
import BuildingProps from './BuildingProps';
import GlbModel, { Helicopter } from './GlbModel';
import SkylineBuilding, { setFacadeGlow } from './SkylineBuilding';
import WarningSigns from './WarningSigns';
import { hasSkyline } from '../utils/buildingDesigns';
import RoadSurface from './RoadSurface';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree, ThreeElements } from '@react-three/fiber';
import { MapControls, Environment, Lightformer, Float, OrthographicCamera } from '@react-three/drei';
import * as THREE from 'three';
import { MathUtils } from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import {
  ActiveTool,
  BlueprintItem,
  BuildingType,
  CameraPreset,
  DayPhase,
  Grid,
  OverlayMode,
  PlannedTrip,
  RoadNodeCoord,
  TileMetrics,
  TimeSpeed,
  WeatherType,
} from '../types';
import { GRID_SIZE, BUILDINGS } from '../constants';
import {
  AtmosphereState,
  advanceTimeOfDay,
  computeAtmosphereState,
  computeStreetlampPositions,
  getWeatherTargets,
} from '../utils/atmosphere';
import {
  createGrassTexture,
  createRoadTexture,
  soundEngine,
} from '../utils/proceduralAssets';
import { musicEngine } from '../utils/musicEngine';
import {
  CelestialBodies,
  DriftingClouds,
  DynamicSkyDome,
  FireflySystem,
  FloatingIslandBase,
  HotAirBalloon,
  PostRainRainbow,
  ShootingStars,
  SkyAirship,
  SkyBirds,
  StreetLampSystem,
  WeatherParticles,
} from './Atmosphere3D';
import { ExteriorDressingLayer } from './ExteriorDressingPack';
import { EncyclopediaBuilding3D } from './EncyclopediaBuilding3D';
import { getAssetById, resolveTileSkin } from '../utils/infrastructureEncyclopedia';

declare global {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

const gridToWorld = (x: number, y: number, gridSize = GRID_SIZE) => {
  const offset = gridSize / 2 - 0.5;
  return [x - offset, 0, y - offset] as [number, number, number];
};
const getHash = (x: number, y: number) =>
  Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
const getRandomRange = (min: number, max: number) => Math.random() * (max - min) + min;

// Shared geometries
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneGeo = new THREE.ConeGeometry(1, 1, 4);
const sphereGeo = new THREE.SphereGeometry(1, 8, 8);
const tileBoxGeo = new THREE.BoxGeometry(1, 0.5, 1);
const roadLineGeo = new THREE.PlaneGeometry(0.1, 0.5);
const roadJunctionGeo = new THREE.PlaneGeometry(0.12, 0.12);
const parkPlaneGeo = new THREE.PlaneGeometry(0.92, 0.92);
const cursorPlaneGeo = new THREE.PlaneGeometry(1, 1);

// Scratch reusable colors
const _winDayColor = new THREE.Color('#93c5fd');
const _winNightAmber = new THREE.Color('#fde68a');
const _winNightWarm = new THREE.Color('#fef3c7');
const _winNightCool = new THREE.Color('#bae6fd');
const _roadDryColor = new THREE.Color('#374151');
const _roadWetColor = new THREE.Color('#252f3d');
const _snowRoadColor = new THREE.Color('#94a3b8');
const _grassSnowColor = new THREE.Color('#e2eef8');
const _grassBaseA = new THREE.Color('#059669');
const _grassBaseB = new THREE.Color('#10b981');
const _grassBaseC = new THREE.Color('#34d399');
const _tempColor = new THREE.Color();

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; zoom: number; target: [number, number, number] }
> = {
  iso: { pos: [22, 18, 22], zoom: 44, target: [0, -0.8, 0] },
  close: { pos: [14, 10, 14], zoom: 76, target: [0, 0.2, 0] },
  top: { pos: [0.1, 34, 0.1], zoom: 46, target: [0, -0.5, 0] },
  side: { pos: [26, 7.5, 16], zoom: 48, target: [0, -0.6, 0] },
};

interface SharedMaterialSet {
  amber: THREE.MeshStandardMaterial;
  warm: THREE.MeshStandardMaterial;
  cool: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  roadLine: THREE.MeshStandardMaterial;
  grassA: THREE.MeshStandardMaterial;
  grassB: THREE.MeshStandardMaterial;
  grassC: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  headlight: THREE.MeshBasicMaterial;
  taillight: THREE.MeshBasicMaterial;
  parkGrass: THREE.MeshStandardMaterial;
  fountainRim: THREE.MeshStandardMaterial;
  fountainWater: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  metalGray: THREE.MeshStandardMaterial;
  factoryStack: THREE.MeshStandardMaterial;
  awningRed: THREE.MeshStandardMaterial;
  awningBlue: THREE.MeshStandardMaterial;
  turbineWhite: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  lilyPad: THREE.MeshStandardMaterial;
  sakuraPink: THREE.MeshStandardMaterial;
  sakuraDeep: THREE.MeshStandardMaterial;
  cream: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  toriiRed: THREE.MeshStandardMaterial;
  goldAccent: THREE.MeshStandardMaterial;
  woodBridge: THREE.MeshStandardMaterial;
  crosswalkWhite: THREE.MeshStandardMaterial;
  flowerYellow: THREE.MeshStandardMaterial;
  flowerPink: THREE.MeshStandardMaterial;
  flowerWhite: THREE.MeshStandardMaterial;
  stoneGray: THREE.MeshStandardMaterial;
  clockFace: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createSharedMaterials(): SharedMaterialSet {
  const grassTex = createGrassTexture();
  const roadTex = createRoadTexture();

  const amber = new THREE.MeshStandardMaterial({
    color: '#93c5fd',
    emissive: '#fbbf24',
    emissiveIntensity: 0.05,
    roughness: 0.12,
    metalness: 0.65,
  });
  const warm = new THREE.MeshStandardMaterial({
    color: '#bfdbfe',
    emissive: '#fde68a',
    emissiveIntensity: 0.05,
    roughness: 0.14,
    metalness: 0.6,
  });
  const cool = new THREE.MeshStandardMaterial({
    color: '#a5d8ff',
    emissive: '#7dd3fc',
    emissiveIntensity: 0.05,
    roughness: 0.12,
    metalness: 0.72,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: '#475569',
    emissive: '#1e293b',
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.75,
  });
  const road = new THREE.MeshStandardMaterial({
    color: '#374151',
    map: roadTex,
    flatShading: true,
    roughness: 0.88,
    metalness: 0.06,
  });
  const roadLine = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const grassA = new THREE.MeshStandardMaterial({
    color: '#059669',
    map: grassTex,
    flatShading: true,
    roughness: 0.94,
  });
  const grassB = new THREE.MeshStandardMaterial({
    color: '#10b981',
    map: grassTex,
    flatShading: true,
    roughness: 0.94,
  });
  const grassC = new THREE.MeshStandardMaterial({
    color: '#34d399',
    map: grassTex,
    flatShading: true,
    roughness: 0.94,
  });
  const concrete = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    flatShading: true,
    roughness: 0.88,
  });
  const headlight = new THREE.MeshBasicMaterial({
    color: '#fef9c3',
    transparent: true,
    opacity: 0,
  });
  const taillight = new THREE.MeshBasicMaterial({
    color: '#ef4444',
    transparent: true,
    opacity: 0,
  });
  const parkGrass = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.9 });
  const fountainRim = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 });
  const fountainWater = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.08,
    metalness: 0.45,
  });
  const trunk = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.95 });
  const metalGray = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.48, metalness: 0.5 });
  const factoryStack = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.75 });
  const awningRed = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.7 });
  const awningBlue = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.7 });
  const turbineWhite = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35, metalness: 0.25 });
  const beaconRed = new THREE.MeshStandardMaterial({
    color: '#fca5a5',
    emissive: '#ef4444',
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const lilyPad = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75 });
  const sakuraPink = new THREE.MeshStandardMaterial({ color: '#fbcfe8', flatShading: true, roughness: 0.85 });
  const sakuraDeep = new THREE.MeshStandardMaterial({ color: '#f472b6', flatShading: true, roughness: 0.85 });
  const cream = new THREE.MeshStandardMaterial({ color: '#fef3c7', flatShading: true, roughness: 0.85 });
  const terracotta = new THREE.MeshStandardMaterial({ color: '#ea580c', flatShading: true, roughness: 0.78 });
  const toriiRed = new THREE.MeshStandardMaterial({ color: '#dc2626', flatShading: true, roughness: 0.7 });
  const goldAccent = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.72 });
  const woodBridge = new THREE.MeshStandardMaterial({ color: '#92400e', flatShading: true, roughness: 0.9 });
  const crosswalkWhite = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const flowerYellow = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.85 });
  const flowerPink = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.85 });
  const flowerWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
  const stoneGray = new THREE.MeshStandardMaterial({ color: '#94a3b8', flatShading: true, roughness: 0.92 });
  const clockFace = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fbbf24',
    emissiveIntensity: 0.25,
    roughness: 0.25,
  });

  return {
    amber,
    warm,
    cool,
    dark,
    road,
    roadLine,
    grassA,
    grassB,
    grassC,
    concrete,
    headlight,
    taillight,
    parkGrass,
    fountainRim,
    fountainWater,
    trunk,
    metalGray,
    factoryStack,
    awningRed,
    awningBlue,
    turbineWhite,
    beaconRed,
    lilyPad,
    sakuraPink,
    sakuraDeep,
    cream,
    terracotta,
    toriiRed,
    goldAccent,
    woodBridge,
    crosswalkWhite,
    flowerYellow,
    flowerPink,
    flowerWhite,
    stoneGray,
    clockFace,
    dispose: () => {
      grassTex.dispose();
      roadTex.dispose();
      amber.dispose();
      warm.dispose();
      cool.dispose();
      dark.dispose();
      road.dispose();
      roadLine.dispose();
      grassA.dispose();
      grassB.dispose();
      grassC.dispose();
      concrete.dispose();
      headlight.dispose();
      taillight.dispose();
      parkGrass.dispose();
      fountainRim.dispose();
      fountainWater.dispose();
      trunk.dispose();
      metalGray.dispose();
      factoryStack.dispose();
      awningRed.dispose();
      awningBlue.dispose();
      turbineWhite.dispose();
      beaconRed.dispose();
      lilyPad.dispose();
      sakuraPink.dispose();
      sakuraDeep.dispose();
      cream.dispose();
      terracotta.dispose();
      toriiRed.dispose();
      goldAccent.dispose();
      woodBridge.dispose();
      crosswalkWhite.dispose();
      flowerYellow.dispose();
      flowerPink.dispose();
      flowerWhite.dispose();
      stoneGray.dispose();
      clockFace.dispose();
    },
  };
}

// --- 1. Software-WebGL Pacer ---
const SoftwareFramePacer: React.FC<{ isSoftwareGl: boolean }> = ({ isSoftwareGl }) => {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    if (!isSoftwareGl) return;
    let cancelled = false;
    let timerId = 0;

    const scheduleNext = () => {
      if (cancelled) return;
      const ctx = gl.getContext() as WebGL2RenderingContext;
      if (ctx && typeof ctx.fenceSync === 'function') {
        const sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0);
        ctx.flush();
        const poll = () => {
          if (cancelled) {
            if (sync) ctx.deleteSync(sync);
            return;
          }
          const state = sync && ctx.getSyncParameter(sync, ctx.SYNC_STATUS);
          if (state === ctx.UNSIGNALED) {
            timerId = window.setTimeout(poll, 6);
          } else {
            if (sync) ctx.deleteSync(sync);
            timerId = window.setTimeout(() => {
              if (!cancelled) {
                invalidate();
                scheduleNext();
              }
            }, 80);
          }
        };
        timerId = window.setTimeout(poll, 6);
      } else {
        timerId = window.setTimeout(() => {
          if (!cancelled) {
            invalidate();
            scheduleNext();
          }
        }, 90);
      }
    };

    invalidate();
    scheduleNext();

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [gl, invalidate, isSoftwareGl]);

  return null;
};

// --- 2. Smooth Damped Camera Preset & Auto-Orbit Rig ---
const CameraRig: React.FC<{
  cameraPreset: CameraPreset | null;
  presetVersion: number;
  autoOrbit: boolean;
  controlsRef: React.RefObject<MapControlsImpl | null>;
  onUserInteract: () => void;
}> = ({ cameraPreset, presetVersion, autoOrbit, controlsRef, onUserInteract }) => {
  const { camera } = useThree();
  const transitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
    zoom: number;
  }>({
    active: false,
    pos: new THREE.Vector3(22, 18, 22),
    target: new THREE.Vector3(0, -0.8, 0),
    zoom: 44,
  });

  useEffect(() => {
    if (!cameraPreset) return;
    const p = CAMERA_PRESETS[cameraPreset];
    transitionRef.current.pos.set(...p.pos);
    transitionRef.current.target.set(...p.target);
    transitionRef.current.zoom = p.zoom;
    transitionRef.current.active = true;
  }, [cameraPreset, presetVersion]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleStart = () => {
      transitionRef.current.active = false;
      onUserInteract();
    };
    controls.addEventListener('start', handleStart);
    return () => controls.removeEventListener('start', handleStart);
  }, [controlsRef, onUserInteract]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const controls = controlsRef.current;
    if (!controls) return;

    const tr = transitionRef.current;
    if (tr.active) {
      const k = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(tr.pos, k);
      controls.target.lerp(tr.target, k);
      if (camera instanceof THREE.OrthographicCamera) {
        camera.zoom = MathUtils.lerp(camera.zoom, tr.zoom, k);
        camera.updateProjectionMatrix();
      }
      controls.update();
      if (
        camera.position.distanceTo(tr.pos) < 0.08 &&
        controls.target.distanceTo(tr.target) < 0.05
      ) {
        tr.active = false;
      }
    } else if (autoOrbit) {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.7;
      controls.update();
    } else {
      controls.autoRotate = false;
    }
  });

  return null;
};

// --- 3. Atmosphere Controller ---
interface AtmosphereControllerProps {
  timeOfDayRef: React.MutableRefObject<number>;
  speed: TimeSpeed;
  weather: WeatherType;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
  sharedMaterials: SharedMaterialSet;
  onClockTick: (hour: number, phase: DayPhase) => void;
  isSoftwareGl: boolean;
}

const AtmosphereController: React.FC<AtmosphereControllerProps> = ({
  timeOfDayRef,
  speed,
  weather,
  atmosphereRef,
  sharedMaterials,
  onClockTick,
  isSoftwareGl,
}) => {
  const { scene, gl } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const fogRef = useRef<THREE.FogExp2>(null);

  const weatherStateRef = useRef({
    cloudBlend: getWeatherTargets(weather).cloudBlend,
    rainBlend: getWeatherTargets(weather).rainBlend,
    snowBlend: getWeatherTargets(weather).snowBlend,
    lightningFlash: 0,
    nextLightningIn: 5 + Math.random() * 6,
  });

  const lastHudEmitRef = useRef(0);
  const lastPhaseRef = useRef<DayPhase>(atmosphereRef.current.phase);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    if (speed > 0) {
      timeOfDayRef.current = advanceTimeOfDay(timeOfDayRef.current, dt, speed);
    }

    const targets = getWeatherTargets(weather);
    const ws = weatherStateRef.current;
    const dampLambda = 1.9;
    ws.cloudBlend = MathUtils.damp(ws.cloudBlend, targets.cloudBlend, dampLambda, dt);
    ws.rainBlend = MathUtils.damp(ws.rainBlend, targets.rainBlend, dampLambda, dt);
    ws.snowBlend = MathUtils.damp(ws.snowBlend, targets.snowBlend, dampLambda, dt);

    if (ws.rainBlend > 0.55) {
      ws.nextLightningIn -= dt;
      if (ws.nextLightningIn <= 0) {
        ws.lightningFlash = 0.85;
        ws.nextLightningIn = 6.5 + Math.random() * 9.0;
      }
    }
    ws.lightningFlash = Math.max(0, ws.lightningFlash - dt * 2.8);

    const atmo = computeAtmosphereState(
      timeOfDayRef.current,
      ws.cloudBlend,
      ws.rainBlend,
      ws.lightningFlash,
      ws.snowBlend
    );
    atmosphereRef.current = atmo;

    // Gentle rain audio ambience & snow celesta music sparkle
    soundEngine.setRainVolume(atmo.rainIntensity);
    musicEngine.setSnowAmount(atmo.snowIntensity);

    if (fogRef.current) {
      fogRef.current.color.setRGB(atmo.fog.r, atmo.fog.g, atmo.fog.b);
      fogRef.current.density = atmo.fogDensity;
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.setRGB(atmo.horizon.r, atmo.horizon.g, atmo.horizon.b);
    }
    gl.toneMappingExposure = atmo.exposure;

    if (dirLightRef.current) {
      dirLightRef.current.position.set(
        atmo.keyPosition[0],
        atmo.keyPosition[1],
        atmo.keyPosition[2]
      );
      dirLightRef.current.color.setRGB(atmo.keyColor.r, atmo.keyColor.g, atmo.keyColor.b);
      dirLightRef.current.intensity = atmo.keyIntensity;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.setRGB(atmo.hemiSky.r, atmo.hemiSky.g, atmo.hemiSky.b);
      hemiLightRef.current.groundColor.setRGB(
        atmo.hemiGround.r,
        atmo.hemiGround.g,
        atmo.hemiGround.b
      );
      hemiLightRef.current.intensity = atmo.hemiIntensity;
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = atmo.ambientIntensity;
    }

    // Shared glowing window materials
    const wg = atmo.windowGlow;
    setFacadeGlow(wg);
    sharedMaterials.amber.emissiveIntensity = 0.04 + wg * 2.15;
    _tempColor.copy(_winDayColor).lerp(_winNightAmber, wg);
    sharedMaterials.amber.color.copy(_tempColor);

    sharedMaterials.warm.emissiveIntensity = 0.04 + wg * 1.85;
    _tempColor.copy(_winDayColor).lerp(_winNightWarm, wg);
    sharedMaterials.warm.color.copy(_tempColor);

    sharedMaterials.cool.emissiveIntensity = 0.03 + wg * 1.5;
    _tempColor.copy(_winDayColor).lerp(_winNightCool, wg);
    sharedMaterials.cool.color.copy(_tempColor);

    // Grass & Road weather response (wet sheen in rain, frosty blanket in snow!)
    const snow = atmo.snowIntensity;
    sharedMaterials.grassA.color.copy(_grassBaseA).lerp(_grassSnowColor, snow * 0.72);
    sharedMaterials.grassB.color.copy(_grassBaseB).lerp(_grassSnowColor, snow * 0.78);
    sharedMaterials.grassC.color.copy(_grassBaseC).lerp(_grassSnowColor, snow * 0.82);

    sharedMaterials.road.roughness = atmo.roadRoughness;
    sharedMaterials.road.metalness = 0.06 + atmo.rainIntensity * 0.3;
    _tempColor.copy(_roadDryColor).lerp(_roadWetColor, atmo.rainIntensity);
    _tempColor.lerp(_snowRoadColor, snow * 0.45);
    sharedMaterials.road.color.copy(_tempColor);

    // Car headlights & taillights
    const lightOp = Math.min(1, atmo.lampGlow * 1.15);
    sharedMaterials.headlight.opacity = lightOp;
    sharedMaterials.taillight.opacity = lightOp * 0.9;

    // Subtle pulsing red aviation beacon & clock tower glowing dials
    sharedMaterials.beaconRed.emissiveIntensity =
      0.2 + (0.5 + 0.5 * Math.sin(clock.elapsedTime * 3.5)) * (0.6 + wg * 1.2);
    sharedMaterials.clockFace.emissiveIntensity = 0.15 + wg * 1.95;

    // Throttled HUD clock sync
    const now = clock.elapsedTime;
    if (now - lastHudEmitRef.current > 0.22 || atmo.phase !== lastPhaseRef.current) {
      lastHudEmitRef.current = now;
      lastPhaseRef.current = atmo.phase;
      onClockTick(atmo.hour, atmo.phase);
    }
  });

  const shadowMapSize = isSoftwareGl ? 512 : 2048;

  return (
    <>
      <color attach="background" args={['#cde2f7']} />
      <fogExp2 ref={fogRef} attach="fog" args={['#cde2f7', 0.0085]} />

      <ambientLight ref={ambientLightRef} intensity={0.25} color="#dbeafe" />
      <hemisphereLight
        ref={hemiLightRef}
        args={['#b7dcff', '#58785f', 0.85]}
        position={[0, 30, 0]}
      />
      <directionalLight
        ref={dirLightRef}
        castShadow={!isSoftwareGl}
        position={[18, 22, 12]}
        intensity={2.0}
        color="#fff4d6"
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-near={1}
        shadow-camera-far={75}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={4}
      />

      <Environment resolution={64} frames={1} environmentIntensity={0.38}>
        <Lightformer
          form="ring"
          intensity={1.6}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
          color="#dbeafe"
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          position={[10, 6, 10]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[10, 6, 1]}
          color="#fef3c7"
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[24, 24, 1]}
          color="#475569"
        />
      </Environment>
    </>
  );
};

// --- 4. Procedural Buildings (with Wind Turbine & Pond Plaza!) ---
const WindowBlock = React.memo(
  ({
    position,
    scale,
    material,
  }: {
    position: [number, number, number];
    scale: [number, number, number];
    material: THREE.MeshStandardMaterial;
  }) => <mesh geometry={boxGeo} position={position} scale={scale} material={material} />
);

const SmokeStack = ({
  position,
  material,
  atmosphereRef,
}: {
  position: [number, number, number];
  material: THREE.MeshStandardMaterial;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}) => {
  const ref = useRef<THREE.Group>(null);
  const puffMaterials = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new THREE.MeshStandardMaterial({
            color: '#d1d5db',
            transparent: true,
            opacity: 0.55,
            flatShading: true,
            depthWrite: false,
          })
      ),
    []
  );

  useEffect(() => () => puffMaterials.forEach((m) => m.dispose()), [puffMaterials]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const wind = atmosphereRef.current.windSpeed;
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      const cloud = child as THREE.Mesh;
      cloud.position.y += (0.55 + i * 0.2) * dt;
      cloud.position.x += 0.16 * wind * dt;
      cloud.scale.setScalar(cloud.scale.x + 0.18 * dt);
      const mat = puffMaterials[i];
      if (mat) {
        mat.opacity -= 0.28 * dt;
        if (cloud.position.y > 1.65) {
          cloud.position.set((Math.random() - 0.5) * 0.08, 0, (Math.random() - 0.5) * 0.08);
          cloud.scale.setScalar(0.11 + Math.random() * 0.08);
          mat.opacity = 0.55;
        }
      }
    });
  });

  return (
    <group position={position}>
      <mesh geometry={cylinderGeo} material={material} castShadow receiveShadow position={[0, 0.5, 0]} scale={[0.18, 1, 0.18]} />
      <group ref={ref} position={[0, 1, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={sphereGeo} material={puffMaterials[i]} position={[0.02 * i, i * 0.42, 0.02 * i]} scale={0.18} />
        ))}
      </group>
    </group>
  );
};

const WindTurbineRotor = ({
  material,
  atmosphereRef,
  offset,
}: {
  material: THREE.MeshStandardMaterial;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
  offset: number;
}) => {
  const rotorRef = useRef<THREE.Group>(null);
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (rotorRef.current) {
      rotorRef.current.rotation.z -= (1.5 * atmosphereRef.current.windSpeed) * dt;
    }
  });

  return (
    <group ref={rotorRef} position={[0, 2.02, 0.16]} rotation={[0, 0, offset]}>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
          <mesh geometry={boxGeo} material={material} position={[0, 0.42, 0]} scale={[0.055, 0.82, 0.025]} castShadow />
        </group>
      ))}
      <mesh geometry={sphereGeo} material={material} scale={0.08} />
    </group>
  );
};

const SakuraPetals = ({
  material,
  atmosphereRef,
}: {
  material: THREE.MeshStandardMaterial;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
}) => {
  const ref = useRef<THREE.Group>(null);
  const seeds = useMemo(() => [0.2, 1.5, 2.8, 4.1, 5.2], []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const wind = atmosphereRef.current.windSpeed;
    ref.current.children.forEach((child, i) => {
      const s = seeds[i];
      const cyc = (t * 0.28 + s) % 1;
      child.position.set(
        Math.sin(t * 1.4 + s) * 0.34 + (cyc - 0.5) * 0.22 * wind,
        0.72 - cyc * 0.68,
        Math.cos(t * 1.1 + s) * 0.32
      );
      child.rotation.set(t * 2 + s, t * 1.5, s);
    });
  });
  return (
    <group ref={ref}>
      {seeds.map((_, i) => (
        <mesh key={i} geometry={boxGeo} material={material} scale={[0.045, 0.015, 0.035]} />
      ))}
    </group>
  );
};

interface BuildingMeshProps {
  type: BuildingType;
  baseColor: string;
  x: number;
  y: number;
  level?: number;
  sharedMaterials: SharedMaterialSet;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
  opacity?: number;
  transparent?: boolean;
}

const ProceduralBuilding = React.memo(
  ({
    type,
    baseColor,
    x,
    y,
    level = 1,
    sharedMaterials,
    atmosphereRef,
    opacity = 1,
    transparent = false,
  }: BuildingMeshProps) => {
    const hash = getHash(x, y);
    const variant = Math.floor(hash * 100);
    const rotation = Math.floor(hash * 4) * (Math.PI / 2);

    const pickWinMat = (slot: number) => {
      const h = getHash(x * 7 + slot * 3, y * 11 - slot * 5);
      if (h < 0.14) return sharedMaterials.dark;
      if (type === BuildingType.Commercial && h > 0.58) return sharedMaterials.cool;
      return h > 0.46 ? sharedMaterials.amber : sharedMaterials.warm;
    };

    const mats = useMemo(() => {
      const c = new THREE.Color(baseColor);
      c.offsetHSL(hash * 0.1 - 0.05, 0, hash * 0.18 - 0.09);
      const mainMat = new THREE.MeshStandardMaterial({
        color: c,
        flatShading: true,
        opacity,
        transparent,
        roughness: 0.82,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(c).multiplyScalar(0.72),
        flatShading: true,
        opacity,
        transparent,
        roughness: 0.78,
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(c).multiplyScalar(0.52).offsetHSL(0, 0, -0.08),
        flatShading: true,
        opacity,
        transparent,
        roughness: 0.9,
      });
      return { mainMat, accentMat, roofMat };
    }, [baseColor, hash, opacity, transparent]);

    const treeMats = useMemo(() => {
      if (type !== BuildingType.Park) return [];
      return [0, 1, 2, 3].map((i) => {
        const treeColor = new THREE.Color('#166534').offsetHSL(
          getHash(x + i, y) * 0.05 - 0.025,
          0,
          getHash(x, y + i) * 0.18
        );
        return new THREE.MeshStandardMaterial({ color: treeColor, flatShading: true, roughness: 0.9 });
      });
    }, [type, x, y]);

    useEffect(
      () => () => {
        mats.mainMat.dispose();
        mats.accentMat.dispose();
        mats.roofMat.dispose();
        treeMats.forEach((m) => m.dispose());
      },
      [mats, treeMats]
    );

    const commonProps = { castShadow: true, receiveShadow: true };
    const yOffset = -0.28;
    const heightScale = 1 + (Math.max(1, level) - 1) * 0.14;

    return (
      <group rotation={[0, rotation, 0]} position={[0, yOffset, 0]} scale={[1, heightScale, 1]}>
        {/* Golden pedestal accent for upgraded Lv.2 / Lv.3 buildings */}
        {level >= 2 && (
          <mesh
            geometry={boxGeo}
            material={sharedMaterials.goldAccent}
            position={[0, 0.025, 0]}
            scale={[0.92, 0.045, 0.92]}
          />
        )}
        {level >= 3 && (
          <mesh
            geometry={sphereGeo}
            material={sharedMaterials.goldAccent}
            position={[0.38, 0.08, 0.38]}
            scale={0.055}
          />
        )}
        {(() => {
          switch (type) {
            case BuildingType.Residential:
              if (variant < 33) {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[0, 0.3, 0]} scale={[0.7, 0.6, 0.6]} />
                    <mesh {...commonProps} material={mats.roofMat} geometry={coneGeo} position={[0, 0.75, 0]} scale={[0.62, 0.42, 0.62]} rotation={[0, Math.PI / 4, 0]} />
                    {/* Chimney */}
                    <mesh {...commonProps} material={mats.accentMat} geometry={boxGeo} position={[0.18, 0.85, -0.14]} scale={[0.12, 0.28, 0.12]} />
                    <WindowBlock material={pickWinMat(0)} position={[0.2, 0.31, 0.308]} scale={[0.15, 0.19, 0.04]} />
                    <WindowBlock material={pickWinMat(1)} position={[-0.2, 0.31, 0.308]} scale={[0.15, 0.19, 0.04]} />
                    <WindowBlock material={pickWinMat(2)} position={[0, 0.31, -0.308]} scale={[0.24, 0.19, 0.04]} />
                    <WindowBlock material={pickWinMat(3)} position={[0.358, 0.31, 0]} scale={[0.04, 0.18, 0.2]} />
                    <mesh {...commonProps} material={mats.accentMat} geometry={boxGeo} position={[0, 0.1, 0.312]} scale={[0.14, 0.2, 0.04]} />
                  </>
                );
              } else if (variant < 66) {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[-0.1, 0.35, 0]} scale={[0.6, 0.7, 0.8]} />
                    <mesh {...commonProps} material={mats.accentMat} geometry={boxGeo} position={[0.25, 0.25, 0.1]} scale={[0.4, 0.5, 0.6]} />
                    <WindowBlock material={pickWinMat(0)} position={[-0.1, 0.5, 0.408]} scale={[0.42, 0.18, 0.04]} />
                    <WindowBlock material={pickWinMat(1)} position={[-0.1, 0.23, 0.408]} scale={[0.28, 0.16, 0.04]} />
                    <WindowBlock material={pickWinMat(2)} position={[-0.408, 0.42, 0]} scale={[0.04, 0.18, 0.42]} />
                    <WindowBlock material={pickWinMat(3)} position={[0.458, 0.28, 0.1]} scale={[0.04, 0.18, 0.32]} />
                  </>
                );
              } else {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[0, 0.5, 0]} scale={[0.54, 1.0, 0.64]} />
                    <mesh {...commonProps} material={mats.roofMat} geometry={boxGeo} position={[0, 1.04, 0]} scale={[0.58, 0.09, 0.68]} />
                    {/* Balcony rail */}
                    <mesh {...commonProps} material={mats.accentMat} geometry={boxGeo} position={[0, 0.6, 0.36]} scale={[0.42, 0.06, 0.12]} />
                    <WindowBlock material={pickWinMat(0)} position={[0, 0.76, 0.328]} scale={[0.32, 0.18, 0.04]} />
                    <WindowBlock material={pickWinMat(1)} position={[0, 0.38, 0.328]} scale={[0.32, 0.18, 0.04]} />
                    <WindowBlock material={pickWinMat(2)} position={[0, 0.76, -0.328]} scale={[0.32, 0.18, 0.04]} />
                    <WindowBlock material={pickWinMat(3)} position={[0.278, 0.55, 0]} scale={[0.04, 0.18, 0.32]} />
                  </>
                );
              }

            case BuildingType.Commercial:
              if (variant < 40) {
                const height = 1.6 + hash * 1.45;
                const floors = Math.floor(height * 2.8);
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[0, height / 2, 0]} scale={[0.7, height, 0.7]} />
                    {Array.from({ length: floors }).map((_, i) => (
                      <WindowBlock key={i} material={pickWinMat(i)} position={[0, 0.25 + i * 0.32, 0]} scale={[0.72, 0.14, 0.72]} />
                    ))}
                    <mesh {...commonProps} material={mats.accentMat} geometry={boxGeo} position={[0, height + 0.1, 0]} scale={[0.48, 0.2, 0.48]} />
                    <mesh geometry={cylinderGeo} material={sharedMaterials.metalGray} position={[0, height + 0.36, 0]} scale={[0.02, 0.34, 0.02]} />
                    <mesh geometry={sphereGeo} material={sharedMaterials.beaconRed} position={[0, height + 0.54, 0]} scale={0.045} />
                  </>
                );
              } else if (variant < 70) {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[0, 0.4, 0]} scale={[0.88, 0.8, 0.78]} />
                    <WindowBlock material={pickWinMat(0)} position={[0, 0.28, 0.4]} scale={[0.72, 0.36, 0.04]} />
                    <WindowBlock material={pickWinMat(1)} position={[0, 0.62, 0.4]} scale={[0.66, 0.16, 0.04]} />
                    <WindowBlock material={pickWinMat(2)} position={[0.448, 0.32, 0]} scale={[0.04, 0.32, 0.48]} />
                    <WindowBlock material={pickWinMat(3)} position={[-0.448, 0.32, 0]} scale={[0.04, 0.32, 0.48]} />
                    <mesh
                      {...commonProps}
                      material={hash > 0.5 ? sharedMaterials.awningRed : sharedMaterials.awningBlue}
                      geometry={boxGeo}
                      position={[0, 0.52, 0.48]}
                      scale={[0.9, 0.09, 0.2]}
                      rotation={[Math.PI / 6, 0, 0]}
                    />
                  </>
                );
              } else {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[-0.18, 0.55, -0.18]} scale={[0.52, 1.1, 0.52]} />
                    <mesh {...commonProps} material={mats.accentMat} geometry={boxGeo} position={[0.1, 0.3, 0.1]} scale={[0.68, 0.6, 0.68]} />
                    <WindowBlock material={pickWinMat(0)} position={[0.1, 0.3, 0.448]} scale={[0.54, 0.28, 0.04]} />
                    <WindowBlock material={pickWinMat(1)} position={[-0.18, 0.82, 0.09]} scale={[0.36, 0.18, 0.04]} />
                    <WindowBlock material={pickWinMat(2)} position={[0.448, 0.3, 0.1]} scale={[0.04, 0.28, 0.44]} />
                    <mesh {...commonProps} material={sharedMaterials.metalGray} geometry={boxGeo} position={[0.2, 0.64, 0.2]} scale={[0.2, 0.08, 0.2]} />
                  </>
                );
              }

            case BuildingType.Industrial:
              if (variant < 50) {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[0, 0.4, 0]} scale={[0.88, 0.8, 0.78]} />
                    <mesh {...commonProps} material={mats.roofMat} geometry={boxGeo} position={[-0.2, 0.88, 0]} scale={[0.38, 0.2, 0.78]} rotation={[0, 0, Math.PI / 4]} />
                    <mesh {...commonProps} material={mats.roofMat} geometry={boxGeo} position={[0.2, 0.88, 0]} scale={[0.38, 0.2, 0.78]} rotation={[0, 0, Math.PI / 4]} />
                    <WindowBlock material={sharedMaterials.amber} position={[-0.2, 0.36, 0.4]} scale={[0.26, 0.16, 0.04]} />
                    <WindowBlock material={sharedMaterials.amber} position={[0.2, 0.36, 0.4]} scale={[0.26, 0.16, 0.04]} />
                    <SmokeStack position={[0.3, 0.4, -0.25]} material={sharedMaterials.factoryStack} atmosphereRef={atmosphereRef} />
                  </>
                );
              } else {
                return (
                  <>
                    <mesh {...commonProps} material={mats.mainMat} geometry={boxGeo} position={[-0.2, 0.32, 0]} scale={[0.5, 0.64, 0.86]} />
                    <WindowBlock material={sharedMaterials.warm} position={[-0.2, 0.38, 0.44]} scale={[0.34, 0.14, 0.04]} />
                    <mesh {...commonProps} material={mats.accentMat} geometry={cylinderGeo} position={[0.25, 0.4, -0.2]} scale={[0.19, 0.8, 0.19]} />
                    <mesh {...commonProps} material={mats.accentMat} geometry={cylinderGeo} position={[0.25, 0.4, 0.25]} scale={[0.19, 0.8, 0.19]} />
                    <mesh {...commonProps} material={sharedMaterials.metalGray} geometry={boxGeo} position={[0.25, 0.7, 0]} scale={[0.05, 0.05, 0.5]} />
                  </>
                );
              }

            case BuildingType.Park: {
              const treeCount = 2 + Math.floor(hash * 2);
              const positions = [
                [-0.24, -0.22],
                [0.24, 0.22],
                [-0.24, 0.24],
                [0.24, -0.24],
              ];
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} geometry={parkPlaneGeo} material={sharedMaterials.parkGrass} />
                  {variant < 55 && (
                    <group position={[0, 0.04, 0]}>
                      <mesh material={sharedMaterials.fountainRim} geometry={cylinderGeo} scale={[0.34, 0.09, 0.34]} castShadow receiveShadow />
                      <mesh material={sharedMaterials.fountainWater} geometry={cylinderGeo} position={[0, 0.055, 0]} scale={[0.26, 0.04, 0.26]} />
                    </group>
                  )}
                  {/* Warm glowing park bollard */}
                  <mesh geometry={cylinderGeo} material={sharedMaterials.metalGray} position={[0.34, 0.09, -0.34]} scale={[0.025, 0.18, 0.025]} />
                  <mesh geometry={sphereGeo} material={sharedMaterials.amber} position={[0.34, 0.19, -0.34]} scale={0.036} />
                  {Array.from({ length: treeCount }).map((_, i) => {
                    const pos = positions[i % positions.length];
                    const scale = 0.52 + getHash(x + i, y - i) * 0.42;
                    return (
                      <group key={i} position={[pos[0], 0, pos[1]]} scale={scale} rotation={[0, getHash(i, x) * Math.PI, 0]}>
                        <mesh castShadow receiveShadow material={sharedMaterials.trunk} geometry={cylinderGeo} position={[0, 0.15, 0]} scale={[0.1, 0.3, 0.1]} />
                        <mesh castShadow receiveShadow material={treeMats[i]} geometry={coneGeo} position={[0, 0.4, 0]} scale={[0.4, 0.5, 0.4]} />
                        <mesh castShadow receiveShadow material={treeMats[i]} geometry={coneGeo} position={[0, 0.64, 0]} scale={[0.3, 0.4, 0.3]} />
                      </group>
                    );
                  })}
                </group>
              );
            }

            case BuildingType.Cafe:
              return (
                <group>
                  {/* Cozy cream corner bakery/cafe */}
                  <mesh {...commonProps} material={sharedMaterials.cream} geometry={boxGeo} position={[-0.08, 0.34, -0.06]} scale={[0.72, 0.68, 0.64]} />
                  {/* Terracotta parapet roof */}
                  <mesh {...commonProps} material={sharedMaterials.terracotta} geometry={boxGeo} position={[-0.08, 0.72, -0.06]} scale={[0.78, 0.1, 0.7]} />
                  {/* Warm striped awning */}
                  <mesh
                    {...commonProps}
                    material={sharedMaterials.terracotta}
                    geometry={boxGeo}
                    position={[-0.08, 0.42, 0.34]}
                    scale={[0.7, 0.07, 0.22]}
                    rotation={[Math.PI / 5, 0, 0]}
                  />
                  {/* Glowing front & side cafe windows */}
                  <WindowBlock material={sharedMaterials.amber} position={[-0.08, 0.22, 0.27]} scale={[0.52, 0.24, 0.04]} />
                  <WindowBlock material={sharedMaterials.warm} position={[0.29, 0.24, -0.06]} scale={[0.04, 0.22, 0.38]} />
                  <WindowBlock material={sharedMaterials.warm} position={[-0.08, 0.54, 0.27]} scale={[0.42, 0.14, 0.04]} />
                  {/* Outdoor patio table + tiny umbrella */}
                  <group position={[0.28, 0, 0.3]}>
                    <mesh geometry={cylinderGeo} material={sharedMaterials.metalGray} position={[0, 0.11, 0]} scale={[0.018, 0.22, 0.018]} />
                    <mesh geometry={cylinderGeo} material={sharedMaterials.cream} position={[0, 0.1, 0]} scale={[0.11, 0.025, 0.11]} />
                    <mesh geometry={coneGeo} material={sharedMaterials.awningRed} position={[0, 0.27, 0]} scale={[0.17, 0.09, 0.17]} castShadow />
                  </group>
                  {/* Cozy roasting chimney puff */}
                  <SmokeStack position={[-0.3, 0.24, -0.22]} material={sharedMaterials.factoryStack} atmosphereRef={atmosphereRef} />
                </group>
              );

            case BuildingType.Sakura:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} geometry={parkPlaneGeo} material={sharedMaterials.parkGrass} />
                  {/* Mossy stepping stones */}
                  {[
                    [-0.18, 0.22],
                    [0.0, 0.08],
                    [0.14, -0.06],
                  ].map(([sx, sz], i) => (
                    <mesh key={i} geometry={cylinderGeo} material={sharedMaterials.stoneGray} position={[sx, 0.014, sz]} scale={[0.08, 0.02, 0.07]} />
                  ))}
                  {/* Miniature red torii arch */}
                  <group position={[-0.18, 0, 0.24]} rotation={[0, -0.45, 0]}>
                    <mesh geometry={cylinderGeo} material={sharedMaterials.toriiRed} position={[-0.12, 0.18, 0]} scale={[0.025, 0.36, 0.025]} castShadow />
                    <mesh geometry={cylinderGeo} material={sharedMaterials.toriiRed} position={[0.12, 0.18, 0]} scale={[0.025, 0.36, 0.025]} castShadow />
                    <mesh geometry={boxGeo} material={sharedMaterials.toriiRed} position={[0, 0.34, 0]} scale={[0.36, 0.045, 0.05]} castShadow />
                    <mesh geometry={boxGeo} material={sharedMaterials.toriiRed} position={[0, 0.26, 0]} scale={[0.28, 0.03, 0.035]} />
                  </group>
                  {/* Soft layered cherry blossom trees */}
                  {[
                    { px: -0.22, pz: -0.18, sc: 0.92, pink: sharedMaterials.sakuraPink },
                    { px: 0.22, pz: 0.16, sc: 0.78, pink: sharedMaterials.sakuraDeep },
                    { px: 0.18, pz: -0.22, sc: 0.68, pink: sharedMaterials.sakuraPink },
                  ].map((tree, i) => (
                    <group key={i} position={[tree.px, 0, tree.pz]} scale={tree.sc}>
                      <mesh castShadow geometry={cylinderGeo} material={sharedMaterials.trunk} position={[0, 0.18, 0]} scale={[0.07, 0.36, 0.07]} />
                      <mesh castShadow geometry={sphereGeo} material={tree.pink} position={[0, 0.44, 0]} scale={[0.28, 0.22, 0.28]} />
                      <mesh castShadow geometry={sphereGeo} material={sharedMaterials.sakuraDeep} position={[0.12, 0.38, 0.06]} scale={[0.18, 0.15, 0.18]} />
                      <mesh castShadow geometry={sphereGeo} material={tree.pink} position={[-0.1, 0.5, -0.06]} scale={[0.18, 0.14, 0.18]} />
                    </group>
                  ))}
                  {/* Warm stone garden lantern */}
                  <group position={[-0.32, 0, 0.0]}>
                    <mesh geometry={cylinderGeo} material={sharedMaterials.stoneGray} position={[0, 0.09, 0]} scale={[0.04, 0.18, 0.04]} />
                    <mesh geometry={boxGeo} material={sharedMaterials.amber} position={[0, 0.2, 0]} scale={[0.075, 0.075, 0.075]} />
                    <mesh geometry={coneGeo} material={sharedMaterials.stoneGray} position={[0, 0.265, 0]} scale={[0.09, 0.06, 0.09]} />
                  </group>
                  <SakuraPetals material={sharedMaterials.sakuraPink} atmosphereRef={atmosphereRef} />
                </group>
              );

            case BuildingType.Tower:
              return (
                <group>
                  {/* Stepped stone plaza base */}
                  <mesh {...commonProps} geometry={boxGeo} material={sharedMaterials.stoneGray} position={[0, 0.12, 0]} scale={[0.84, 0.24, 0.84]} />
                  {/* Main clock tower shaft */}
                  <mesh {...commonProps} geometry={boxGeo} material={mats.mainMat} position={[0, 1.05, 0]} scale={[0.52, 1.65, 0.52]} />
                  {/* Accent vertical corner ribs */}
                  <mesh {...commonProps} geometry={boxGeo} material={mats.accentMat} position={[0, 1.05, 0]} scale={[0.56, 0.12, 0.56]} />
                  <mesh {...commonProps} geometry={boxGeo} material={mats.accentMat} position={[0, 1.65, 0]} scale={[0.58, 0.12, 0.58]} />
                  {/* Tall lancet windows */}
                  <WindowBlock material={sharedMaterials.warm} position={[0, 0.65, 0.268]} scale={[0.14, 0.42, 0.03]} />
                  <WindowBlock material={sharedMaterials.warm} position={[0, 0.65, -0.268]} scale={[0.14, 0.42, 0.03]} />
                  <WindowBlock material={sharedMaterials.warm} position={[0.268, 0.65, 0]} scale={[0.03, 0.42, 0.14]} />
                  <WindowBlock material={sharedMaterials.warm} position={[-0.268, 0.65, 0]} scale={[0.03, 0.42, 0.14]} />
                  {/* Illuminated clock housing */}
                  <mesh {...commonProps} geometry={boxGeo} material={mats.roofMat} position={[0, 1.98, 0]} scale={[0.6, 0.52, 0.6]} />
                  {/* Glowing clock dials on all 4 sides */}
                  <mesh geometry={cylinderGeo} material={sharedMaterials.clockFace} position={[0, 1.98, 0.31]} rotation={[Math.PI / 2, 0, 0]} scale={[0.19, 0.025, 0.19]} />
                  <mesh geometry={cylinderGeo} material={sharedMaterials.clockFace} position={[0, 1.98, -0.31]} rotation={[Math.PI / 2, 0, 0]} scale={[0.19, 0.025, 0.19]} />
                  <mesh geometry={cylinderGeo} material={sharedMaterials.clockFace} position={[0.31, 1.98, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.19, 0.025, 0.19]} />
                  <mesh geometry={cylinderGeo} material={sharedMaterials.clockFace} position={[-0.31, 1.98, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.19, 0.025, 0.19]} />
                  {/* Gold trim ring + gothic spire */}
                  <mesh {...commonProps} geometry={boxGeo} material={sharedMaterials.goldAccent} position={[0, 2.26, 0]} scale={[0.64, 0.07, 0.64]} />
                  <mesh {...commonProps} geometry={coneGeo} material={mats.roofMat} position={[0, 2.75, 0]} scale={[0.38, 0.92, 0.38]} rotation={[0, Math.PI / 4, 0]} />
                  <mesh geometry={cylinderGeo} material={sharedMaterials.goldAccent} position={[0, 3.3, 0]} scale={[0.025, 0.32, 0.025]} />
                  <mesh geometry={sphereGeo} material={sharedMaterials.beaconRed} position={[0, 3.48, 0]} scale={0.048} />
                </group>
              );

            case BuildingType.Windmill:
              return (
                <group>
                  {/* Concrete foundation pad */}
                  <mesh {...commonProps} geometry={cylinderGeo} material={sharedMaterials.fountainRim} position={[0, 0.05, 0]} scale={[0.28, 0.1, 0.28]} />
                  {/* Slender white tower */}
                  <mesh {...commonProps} geometry={cylinderGeo} material={sharedMaterials.turbineWhite} position={[0, 1.05, 0]} scale={[0.07, 1.95, 0.07]} />
                  {/* Nacelle housing */}
                  <mesh {...commonProps} geometry={boxGeo} material={sharedMaterials.turbineWhite} position={[0, 2.02, 0.02]} scale={[0.14, 0.16, 0.32]} />
                  {/* Red tip beacon */}
                  <mesh geometry={sphereGeo} material={sharedMaterials.beaconRed} position={[0, 2.13, -0.06]} scale={0.036} />
                  {/* Wind-reactive spinning blades */}
                  <WindTurbineRotor
                    material={sharedMaterials.turbineWhite}
                    atmosphereRef={atmosphereRef}
                    offset={hash * Math.PI * 2}
                  />
                </group>
              );

            case BuildingType.Plaza:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} material={sharedMaterials.fountainRim} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} />
                  {/* Shimmering reflective pond */}
                  <mesh geometry={cylinderGeo} material={sharedMaterials.fountainWater} position={[0, 0.02, 0]} scale={[0.38, 0.04, 0.38]} receiveShadow />
                  {/* Tiny wooden arched footbridge across pond */}
                  <group rotation={[0, 0.65, 0]}>
                    <mesh geometry={boxGeo} material={sharedMaterials.woodBridge} position={[0, 0.065, 0]} scale={[0.64, 0.035, 0.16]} castShadow />
                    <mesh geometry={boxGeo} material={sharedMaterials.woodBridge} position={[0, 0.115, 0.07]} scale={[0.62, 0.02, 0.02]} />
                    <mesh geometry={boxGeo} material={sharedMaterials.woodBridge} position={[0, 0.115, -0.07]} scale={[0.62, 0.02, 0.02]} />
                  </group>
                  {/* Floating lily pads */}
                  <mesh geometry={cylinderGeo} material={sharedMaterials.lilyPad} position={[-0.14, 0.044, 0.15]} scale={[0.085, 0.015, 0.085]} />
                  <mesh geometry={cylinderGeo} material={sharedMaterials.lilyPad} position={[0.16, 0.044, -0.14]} scale={[0.065, 0.015, 0.065]} />
                  {/* Warm glowing corner lanterns */}
                  {[
                    [-0.36, -0.36],
                    [0.36, 0.36],
                  ].map(([lx, lz], i) => (
                    <group key={i} position={[lx, 0, lz]}>
                      <mesh geometry={cylinderGeo} material={sharedMaterials.metalGray} position={[0, 0.12, 0]} scale={[0.025, 0.24, 0.025]} />
                      <mesh geometry={sphereGeo} material={sharedMaterials.amber} position={[0, 0.25, 0]} scale={0.038} />
                    </group>
                  ))}
                </group>
              );

            case BuildingType.Farm:
              return (
                <group position={[0, 0.01, 0]}>
                  {/* Lush soil base */}
                  <mesh receiveShadow geometry={parkPlaneGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
                    <meshStandardMaterial color="#4d7c0f" roughness={0.9} />
                  </mesh>
                  {/* Terraced crop rows */}
                  {[-0.28, -0.1, 0.08, 0.26].map((rz, idx) => (
                    <mesh key={idx} castShadow receiveShadow geometry={boxGeo} position={[-0.14, 0.04, rz]} scale={[0.48, 0.06, 0.1]}>
                      <meshStandardMaterial color={idx % 2 === 0 ? '#a3e635' : '#65a30d'} roughness={0.85} />
                    </mesh>
                  ))}
                  {/* Classic red barn */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0.24, 0.2, -0.12]} scale={[0.36, 0.36, 0.42]}>
                    <meshStandardMaterial color="#dc2626" roughness={0.75} />
                  </mesh>
                  <mesh {...commonProps} geometry={coneGeo} position={[0.24, 0.48, -0.12]} rotation={[0, Math.PI / 4, 0]} scale={[0.32, 0.22, 0.34]}>
                    <meshStandardMaterial color="#7c2d12" roughness={0.8} />
                  </mesh>
                  {/* White door trim */}
                  <mesh geometry={boxGeo} position={[0.055, 0.14, -0.12]} scale={[0.02, 0.2, 0.18]}>
                    <meshStandardMaterial color="#fef3c7" roughness={0.7} />
                  </mesh>
                  {/* Grain silo */}
                  <mesh {...commonProps} geometry={cylinderGeo} position={[0.28, 0.34, 0.26]} scale={[0.13, 0.64, 0.13]}>
                    <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.45} />
                  </mesh>
                  <mesh {...commonProps} geometry={sphereGeo} position={[0.28, 0.66, 0.26]} scale={[0.13, 0.09, 0.13]}>
                    <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.4} />
                  </mesh>
                </group>
              );

            case BuildingType.School:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} material={sharedMaterials.fountainRim} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} />
                  {/* Main cream/sand school hall */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.24, -0.06]} scale={[0.8, 0.44, 0.44]}>
                    <meshStandardMaterial color="#fef3c7" roughness={0.72} />
                  </mesh>
                  {/* Side wing */}
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.24, 0.2, 0.2]} scale={[0.32, 0.36, 0.24]}>
                    <meshStandardMaterial color="#fde68a" roughness={0.72} />
                  </mesh>
                  {/* Pitched terracotta roof */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.49, -0.06]} scale={[0.84, 0.08, 0.48]}>
                    <meshStandardMaterial color="#d97706" roughness={0.75} />
                  </mesh>
                  {/* Bright yellow bell tower */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.64, -0.06]} scale={[0.2, 0.42, 0.2]}>
                    <meshStandardMaterial color="#facc15" roughness={0.6} />
                  </mesh>
                  <mesh {...commonProps} geometry={coneGeo} position={[0, 0.96, -0.06]} scale={[0.16, 0.24, 0.16]}>
                    <meshStandardMaterial color="#b45309" roughness={0.6} />
                  </mesh>
                  {/* Glowing warm classroom windows */}
                  <mesh geometry={boxGeo} material={sharedMaterials.warm} position={[0, 0.26, 0.165]} scale={[0.62, 0.1, 0.015]} />
                  {/* Courtyard tree */}
                  <mesh geometry={cylinderGeo} position={[0.24, 0.09, 0.26]} scale={[0.03, 0.16, 0.03]}>
                    <meshStandardMaterial color="#78350f" />
                  </mesh>
                  <mesh geometry={sphereGeo} position={[0.24, 0.22, 0.26]} scale={0.11}>
                    <meshStandardMaterial color="#4ade80" roughness={0.85} />
                  </mesh>
                </group>
              );

            case BuildingType.Hospital:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} material={sharedMaterials.fountainRim} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} />
                  {/* Crisp white main medical tower */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.42, -0.02]} scale={[0.78, 0.8, 0.62]}>
                    <meshStandardMaterial color="#f8fafc" roughness={0.45} />
                  </mesh>
                  {/* Cyan glass emergency wing */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.2, 0.28]} scale={[0.5, 0.36, 0.2]}>
                    <meshStandardMaterial color="#bae6fd" roughness={0.25} metalness={0.2} />
                  </mesh>
                  {/* Iconic Red Cross badge (front & roof) */}
                  <mesh geometry={boxGeo} position={[0, 0.62, 0.295]} scale={[0.22, 0.07, 0.02]}>
                    <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.45} />
                  </mesh>
                  <mesh geometry={boxGeo} position={[0, 0.62, 0.295]} scale={[0.07, 0.22, 0.02]}>
                    <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.45} />
                  </mesh>
                  {/* Helipad ring on roof */}
                  <mesh geometry={cylinderGeo} position={[0, 0.83, -0.02]} scale={[0.24, 0.02, 0.24]}>
                    <meshStandardMaterial color="#334155" roughness={0.7} />
                  </mesh>
                  <mesh geometry={boxGeo} position={[-0.06, 0.842, -0.02]} scale={[0.03, 0.008, 0.14]}>
                    <meshStandardMaterial color="#fef08a" />
                  </mesh>
                  <mesh geometry={boxGeo} position={[0.06, 0.842, -0.02]} scale={[0.03, 0.008, 0.14]}>
                    <meshStandardMaterial color="#fef08a" />
                  </mesh>
                  <mesh geometry={boxGeo} position={[0, 0.842, -0.02]} scale={[0.12, 0.008, 0.03]}>
                    <meshStandardMaterial color="#fef08a" />
                  </mesh>
                  {/* Windows */}
                  <mesh geometry={boxGeo} material={sharedMaterials.cool} position={[0, 0.4, 0.295]} scale={[0.62, 0.12, 0.015]} />
                </group>
              );

            case BuildingType.FireStation:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} material={sharedMaterials.fountainRim} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} />
                  {/* Main crimson firehouse */}
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.05, 0.25, 0]} scale={[0.66, 0.48, 0.62]}>
                    <meshStandardMaterial color="#dc2626" roughness={0.65} />
                  </mesh>
                  {/* Roof trim */}
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.05, 0.51, 0]} scale={[0.7, 0.06, 0.66]}>
                    <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
                  </mesh>
                  {/* Twin white garage bay doors */}
                  <mesh geometry={boxGeo} position={[-0.2, 0.14, 0.315]} scale={[0.2, 0.24, 0.02]}>
                    <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
                  </mesh>
                  <mesh geometry={boxGeo} position={[0.08, 0.14, 0.315]} scale={[0.2, 0.24, 0.02]}>
                    <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
                  </mesh>
                  {/* Hose/watch tower */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0.28, 0.42, -0.14]} scale={[0.22, 0.82, 0.22]}>
                    <meshStandardMaterial color="#b91c1c" roughness={0.65} />
                  </mesh>
                  <mesh geometry={sphereGeo} material={sharedMaterials.beaconRed} position={[0.28, 0.88, -0.14]} scale={0.055} />
                </group>
              );

            case BuildingType.PoliceStation:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} material={sharedMaterials.fountainRim} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} />
                  {/* Slate/stone civic base */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.28, 0]} scale={[0.74, 0.52, 0.6]}>
                    <meshStandardMaterial color="#1e3a8a" roughness={0.55} />
                  </mesh>
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.56, 0]} scale={[0.78, 0.07, 0.64]}>
                    <meshStandardMaterial color="#cbd5e1" roughness={0.45} />
                  </mesh>
                  {/* Stone entrance portico */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.18, 0.32]} scale={[0.38, 0.32, 0.12]}>
                    <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
                  </mesh>
                  {/* Blue glass dome skylight */}
                  <mesh {...commonProps} geometry={sphereGeo} position={[0, 0.62, 0]} scale={[0.22, 0.16, 0.22]}>
                    <meshStandardMaterial color="#60a5fa" emissive="#2563eb" emissiveIntensity={0.45} roughness={0.25} />
                  </mesh>
                  <mesh geometry={boxGeo} material={sharedMaterials.cool} position={[0, 0.36, 0.305]} scale={[0.56, 0.1, 0.015]} />
                </group>
              );

            case BuildingType.BusHub:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
                    <meshStandardMaterial color="#475569" roughness={0.85} />
                  </mesh>
                  {/* Teal cantilevered canopy */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.38, 0]} scale={[0.84, 0.07, 0.54]}>
                    <meshStandardMaterial color="#14b8a6" roughness={0.4} metalness={0.25} />
                  </mesh>
                  {/* Glass shelter pillars */}
                  {[-0.32, 0.32].map((px, i) => (
                    <mesh key={i} {...commonProps} geometry={cylinderGeo} position={[px, 0.19, -0.14]} scale={[0.04, 0.38, 0.04]}>
                      <meshStandardMaterial color="#e2e8f0" metalness={0.4} />
                    </mesh>
                  ))}
                  {/* Glowing route board */}
                  <mesh geometry={boxGeo} material={sharedMaterials.amber} position={[0, 0.22, -0.14]} scale={[0.42, 0.18, 0.04]} />
                  {/* Parked miniature teal shuttle */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0.06, 0.11, 0.14]} scale={[0.46, 0.16, 0.18]}>
                    <meshStandardMaterial color="#0d9488" roughness={0.4} />
                  </mesh>
                  <mesh geometry={boxGeo} material={sharedMaterials.warm} position={[0.06, 0.13, 0.235]} scale={[0.38, 0.06, 0.01]} />
                </group>
              );

            case BuildingType.Warehouse:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
                    <meshStandardMaterial color="#64748b" roughness={0.88} />
                  </mesh>
                  {/* Steel ribbed depot hall */}
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.04, 0.25, -0.06]} scale={[0.78, 0.46, 0.56]}>
                    <meshStandardMaterial color="#94a3b8" roughness={0.55} metalness={0.35} />
                  </mesh>
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.04, 0.49, -0.06]} scale={[0.82, 0.05, 0.6]}>
                    <meshStandardMaterial color="#334155" roughness={0.6} />
                  </mesh>
                  {/* Stacked colorful cargo crates */}
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.22, 0.09, 0.31]} scale={[0.18, 0.14, 0.14]}>
                    <meshStandardMaterial color="#f59e0b" roughness={0.7} />
                  </mesh>
                  <mesh {...commonProps} geometry={boxGeo} position={[0.02, 0.09, 0.31]} scale={[0.18, 0.14, 0.14]}>
                    <meshStandardMaterial color="#3b82f6" roughness={0.7} />
                  </mesh>
                  <mesh {...commonProps} geometry={boxGeo} position={[-0.1, 0.22, 0.31]} scale={[0.16, 0.12, 0.12]}>
                    <meshStandardMaterial color="#ef4444" roughness={0.7} />
                  </mesh>
                  {/* Loading door */}
                  <mesh geometry={boxGeo} position={[0.22, 0.14, 0.225]} scale={[0.2, 0.24, 0.02]}>
                    <meshStandardMaterial color="#1e293b" roughness={0.5} />
                  </mesh>
                </group>
              );

            case BuildingType.WaterPlant:
              return (
                <group position={[0, 0.01, 0]}>
                  <mesh receiveShadow geometry={parkPlaneGeo} material={sharedMaterials.fountainRim} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} />
                  {/* Twin aeration clarification basins */}
                  {[[-0.22, 0.1], [0.22, 0.1]].map(([tx, tz], i) => (
                    <group key={i} position={[tx, 0, tz]}>
                      <mesh {...commonProps} geometry={cylinderGeo} position={[0, 0.09, 0]} scale={[0.2, 0.16, 0.2]}>
                        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
                      </mesh>
                      <mesh geometry={cylinderGeo} material={sharedMaterials.fountainWater} position={[0, 0.17, 0]} scale={[0.17, 0.02, 0.17]} />
                    </group>
                  ))}
                  {/* Elevated pump house */}
                  <mesh {...commonProps} geometry={boxGeo} position={[0, 0.22, -0.24]} scale={[0.68, 0.4, 0.28]}>
                    <meshStandardMaterial color="#0891b2" roughness={0.45} metalness={0.25} />
                  </mesh>
                  <mesh geometry={boxGeo} material={sharedMaterials.cool} position={[0, 0.26, -0.095]} scale={[0.46, 0.1, 0.015]} />
                </group>
              );

            default:
              return null;
          }
        })()}
      </group>
    );
  }
);

// --- 5. Upgraded Two-Part Traffic Cars with Headlights & Red Taillights ---
const carColors = ['#ef4444', '#3b82f6', '#eab308', '#f8fafc', '#1f2937', '#f97316'];

const MAX_CARS = 24;

const TrafficSystem = ({
  grid,
  population,
  headlightMaterial,
  taillightMaterial,
}: {
  grid: Grid;
  population: number;
  headlightMaterial: THREE.MeshBasicMaterial;
  taillightMaterial: THREE.MeshBasicMaterial;
}) => {
  const roadTiles = useMemo(() => {
    const roads: { x: number; y: number }[] = [];
    grid.forEach((row) =>
      row.forEach((tile) => {
        if (tile.buildingType === BuildingType.Road) roads.push({ x: tile.x, y: tile.y });
      })
    );
    return roads;
  }, [grid]);

  const carCount = roadTiles.length < 2 ? 0 : Math.min(roadTiles.length, MAX_CARS, streetLife(grid, population).cars);
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const cabinRef = useRef<THREE.InstancedMesh>(null);
  const frontLightsRef = useRef<THREE.InstancedMesh>(null);
  const rearLightsRef = useRef<THREE.InstancedMesh>(null);
  const carsState = useRef<Float32Array>(new Float32Array(0));
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = bodyRef.current;
    if (mesh) {
      const c = new THREE.Color();
      for (let i = 0; i < MAX_CARS; i++) {
        c.set(carColors[i % carColors.length]);
        mesh.setColorAt(i, c);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (carCount === 0 || roadTiles.length < 2) {
      carsState.current = new Float32Array(0);
      if (bodyRef.current) bodyRef.current.count = 0;
      if (cabinRef.current) cabinRef.current.count = 0;
      if (frontLightsRef.current) frontLightsRef.current.count = 0;
      if (rearLightsRef.current) rearLightsRef.current.count = 0;
      return;
    }
    const nextState = new Float32Array(carCount * 6);
    for (let i = 0; i < carCount; i++) {
      const old = carsState.current.subarray(i * 6, i * 6 + 6);
      if (old.length === 6 && roadTiles.some((r) => r.x === old[2] && r.y === old[3])) {
        nextState.set(old, i * 6);
        continue;
      }
      const startNode = roadTiles[i % roadTiles.length];
      if (!startNode) continue;
      nextState[i * 6 + 0] = startNode.x;
      nextState[i * 6 + 1] = startNode.y;
      nextState[i * 6 + 2] = startNode.x;
      nextState[i * 6 + 3] = startNode.y;
      nextState[i * 6 + 4] = 1;
      nextState[i * 6 + 5] = getRandomRange(0.9, 1.85);
    }
    carsState.current = nextState;
    if (bodyRef.current) bodyRef.current.count = carCount;
    if (cabinRef.current) cabinRef.current.count = carCount;
    if (frontLightsRef.current) frontLightsRef.current.count = carCount;
    if (rearLightsRef.current) rearLightsRef.current.count = carCount;
  }, [roadTiles, carCount]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!bodyRef.current || carCount === 0 || roadTiles.length < 2 || carsState.current.length !== carCount * 6) {
      if (bodyRef.current) bodyRef.current.count = 0;
      if (cabinRef.current) cabinRef.current.count = 0;
      if (frontLightsRef.current) frontLightsRef.current.count = 0;
      if (rearLightsRef.current) rearLightsRef.current.count = 0;
      return;
    }

    for (let i = 0; i < carCount; i++) {
      const idx = i * 6;
      let curX = carsState.current[idx];
      let curY = carsState.current[idx + 1];
      let tarX = carsState.current[idx + 2];
      let tarY = carsState.current[idx + 3];
      let progress = carsState.current[idx + 4] + carsState.current[idx + 5] * dt;

      if (progress >= 1) {
        curX = tarX;
        curY = tarY;
        progress = 0;
        const neighbors = roadTiles.filter(
          (t) =>
            (Math.abs(t.x - curX) === 1 && t.y === curY) ||
            (Math.abs(t.y - curY) === 1 && t.x === curX)
        );
        if (neighbors.length > 0) {
          const valid =
            neighbors.length > 1
              ? neighbors.filter(
                  (n) =>
                    Math.abs(n.x - carsState.current[idx]) > 0.1 ||
                    Math.abs(n.y - carsState.current[idx + 1]) > 0.1
                )
              : neighbors;
          const next = (valid.length > 0 ? valid : neighbors)[Math.floor(Math.random() * (valid.length > 0 ? valid.length : neighbors.length))];
          if (next) {
            tarX = next.x;
            tarY = next.y;
          }
        }
      }

      carsState.current[idx] = curX;
      carsState.current[idx + 1] = curY;
      carsState.current[idx + 2] = tarX;
      carsState.current[idx + 3] = tarY;
      carsState.current[idx + 4] = progress;

      const gx = MathUtils.lerp(curX, tarX, progress);
      const gy = MathUtils.lerp(curY, tarY, progress);
      const dx = tarX - curX;
      const dy = tarY - curY;
      const angle = Math.atan2(dy, dx);
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const offX = (-dy / len) * 0.16;
      const offY = (dx / len) * 0.16;
      const [wx, , wz] = gridToWorld(gx + offX, gy + offY, grid.length);

      dummy.position.set(wx, -0.225, wz);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(0.42, 0.11, 0.24);
      dummy.updateMatrix();
      bodyRef.current.setMatrixAt(i, dummy.matrix);

      if (cabinRef.current) {
        dummy.position.set(wx - (dx / len) * 0.03, -0.145, wz - (dy / len) * 0.03);
        dummy.scale.set(0.22, 0.09, 0.2);
        dummy.updateMatrix();
        cabinRef.current.setMatrixAt(i, dummy.matrix);
      }

      if (frontLightsRef.current) {
        dummy.position.set(wx + (dx / len) * 0.22, -0.225, wz + (dy / len) * 0.22);
        dummy.scale.set(0.05, 0.05, 0.21);
        dummy.updateMatrix();
        frontLightsRef.current.setMatrixAt(i, dummy.matrix);
      }

      if (rearLightsRef.current) {
        dummy.position.set(wx - (dx / len) * 0.22, -0.225, wz - (dy / len) * 0.22);
        dummy.scale.set(0.04, 0.045, 0.21);
        dummy.updateMatrix();
        rearLightsRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    bodyRef.current.count = carCount;
    bodyRef.current.instanceMatrix.needsUpdate = true;
    if (cabinRef.current) {
      cabinRef.current.count = carCount;
      cabinRef.current.instanceMatrix.needsUpdate = true;
    }
    if (frontLightsRef.current) {
      frontLightsRef.current.count = carCount;
      frontLightsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (rearLightsRef.current) {
      rearLightsRef.current.count = carCount;
      rearLightsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group visible={carCount > 0}>
      <instancedMesh ref={bodyRef} args={[boxGeo, undefined, MAX_CARS]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.38} metalness={0.35} />
      </instancedMesh>
      <instancedMesh ref={cabinRef} args={[boxGeo, undefined, MAX_CARS]} frustumCulled={false}>
        <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={frontLightsRef} args={[boxGeo, headlightMaterial, MAX_CARS]} frustumCulled={false} />
      <instancedMesh ref={rearLightsRef} args={[boxGeo, taillightMaterial, MAX_CARS]} frustumCulled={false} />
    </group>
  );
};

// --- 6. Detailed Multi-Part Blocky Citizens Walking System ---
const clothesColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#f8fafc', '#06b6d4'];
const skinColors = ['#f5cba7', '#e0ac69', '#c68642', '#ffdbac', '#8d5524'];
const hairColors = ['#3b2418', '#1e293b', '#92400e', '#ca8a04', '#7f1d1d'];

const MAX_AGENTS = 45;

const PopulationSystem = ({ population, grid }: { population: number; grid: Grid }) => {
  const torsoRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const hairRef = useRef<THREE.InstancedMesh>(null);
  const legLRef = useRef<THREE.InstancedMesh>(null);
  const legRRef = useRef<THREE.InstancedMesh>(null);

  const walkableTiles = useMemo(() => {
    const tiles: { x: number; y: number }[] = [];
    grid.forEach((row) =>
      row.forEach((tile) => {
        if (
          tile.buildingType === BuildingType.Road ||
          tile.buildingType === BuildingType.Park ||
          tile.buildingType === BuildingType.Sakura ||
          tile.buildingType === BuildingType.Plaza ||
          tile.buildingType === BuildingType.Cafe
        ) {
          tiles.push({ x: tile.x, y: tile.y });
          return;
        }
        if (tile.buildingType === BuildingType.None) {
          const gSize = grid.length;
          const nearTown =
            (tile.y > 0 && grid[tile.y - 1][tile.x].buildingType === BuildingType.Road) ||
            (tile.y < gSize - 1 && grid[tile.y + 1][tile.x].buildingType === BuildingType.Road) ||
            (tile.x > 0 && grid[tile.y][tile.x - 1].buildingType === BuildingType.Road) ||
            (tile.x < gSize - 1 && grid[tile.y][tile.x + 1].buildingType === BuildingType.Road);
          if (nearTown) tiles.push({ x: tile.x, y: tile.y });
        }
      })
    );
    return tiles;
  }, [grid]);

  const activeCount = walkableTiles.length === 0 ? 0 : Math.min(streetLife(grid, population).walkers, MAX_AGENTS);
  const agentsState = useRef<Float32Array>(new Float32Array(0));
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Initialize instance colors once on the fixed-size pools so NPCs NEVER turn white
  useEffect(() => {
    const shirt = new THREE.Color();
    const skin = new THREE.Color();
    const hair = new THREE.Color();
    for (let i = 0; i < MAX_AGENTS; i++) {
      shirt.set(clothesColors[i % clothesColors.length]);
      skin.set(skinColors[i % skinColors.length]);
      hair.set(hairColors[i % hairColors.length]);
      torsoRef.current?.setColorAt(i, shirt);
      headRef.current?.setColorAt(i, skin);
      hairRef.current?.setColorAt(i, hair);
    }
    if (torsoRef.current?.instanceColor) torsoRef.current.instanceColor.needsUpdate = true;
    if (headRef.current?.instanceColor) headRef.current.instanceColor.needsUpdate = true;
    if (hairRef.current?.instanceColor) hairRef.current.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    if (activeCount === 0 || walkableTiles.length === 0) {
      agentsState.current = new Float32Array(0);
      if (torsoRef.current) torsoRef.current.count = 0;
      if (headRef.current) headRef.current.count = 0;
      if (hairRef.current) hairRef.current.count = 0;
      if (legLRef.current) legLRef.current.count = 0;
      if (legRRef.current) legRRef.current.count = 0;
      return;
    }
    const nextState = new Float32Array(activeCount * 6);
    for (let i = 0; i < activeCount; i++) {
      const old = agentsState.current.subarray(i * 6, i * 6 + 6);
      if (old.length === 6 && walkableTiles.some((w) => w.x === Math.round(old[2]) && w.y === Math.round(old[3]))) {
        nextState.set(old, i * 6);
        continue;
      }
      const t = walkableTiles[Math.floor(Math.random() * walkableTiles.length)];
      const tt = t;
      if (!t) continue;
      nextState[i * 6 + 0] = t.x + getRandomRange(-0.38, 0.38);
      nextState[i * 6 + 1] = t.y + getRandomRange(-0.38, 0.38);
      nextState[i * 6 + 2] = tt.x + getRandomRange(-0.38, 0.38);
      nextState[i * 6 + 3] = tt.y + getRandomRange(-0.38, 0.38);
      nextState[i * 6 + 4] = getRandomRange(0.32, 0.7);
      nextState[i * 6 + 5] = Math.random() * Math.PI * 2;
    }
    agentsState.current = nextState;
    if (torsoRef.current) torsoRef.current.count = activeCount;
    if (headRef.current) headRef.current.count = activeCount;
    if (hairRef.current) hairRef.current.count = activeCount;
    if (legLRef.current) legLRef.current.count = activeCount;
    if (legRRef.current) legRRef.current.count = activeCount;
  }, [activeCount, walkableTiles]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (
      !torsoRef.current ||
      activeCount === 0 ||
      walkableTiles.length === 0 ||
      agentsState.current.length !== activeCount * 6
    ) {
      if (torsoRef.current) torsoRef.current.count = 0;
      if (headRef.current) headRef.current.count = 0;
      if (hairRef.current) hairRef.current.count = 0;
      if (legLRef.current) legLRef.current.count = 0;
      if (legRRef.current) legRRef.current.count = 0;
      return;
    }
    const time = state.clock.elapsedTime;
    for (let i = 0; i < activeCount; i++) {
      const idx = i * 6;
      let x = agentsState.current[idx];
      let y = agentsState.current[idx + 1];
      let tx = agentsState.current[idx + 2];
      let ty = agentsState.current[idx + 3];
      const dx = tx - x;
      const dy = ty - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.1 || !Number.isFinite(dist)) {
        const near = walkableTiles.filter((w) => Math.abs(w.x - Math.round(tx)) + Math.abs(w.y - Math.round(ty)) === 1);
        const tt = near[Math.floor(Math.random() * near.length)];
        if (tt) {
          tx = tt.x + getRandomRange(-0.38, 0.38);
          ty = tt.y + getRandomRange(-0.38, 0.38);
          agentsState.current[idx + 2] = tx;
          agentsState.current[idx + 3] = ty;
        }
      } else {
        x += (dx / dist) * agentsState.current[idx + 4] * dt;
        y += (dy / dist) * agentsState.current[idx + 4] * dt;
        agentsState.current[idx] = x;
        agentsState.current[idx + 1] = y;
      }
      const [wx, , wz] = gridToWorld(x, y, grid.length);
      const phase = agentsState.current[idx + 5];
      const yaw = -Math.atan2(dy || 0.0001, dx || 0.0001) + Math.PI / 2;
      const bounce = Math.abs(Math.sin(time * 9 + phase)) * 0.022;
      const stride = Math.sin(time * 9 + phase) * 0.032;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);

      // Blocky torso
      dummy.position.set(wx, -0.175 + bounce, wz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(0.088, 0.095, 0.055);
      dummy.updateMatrix();
      torsoRef.current.setMatrixAt(i, dummy.matrix);

      // Blocky head
      if (headRef.current) {
        dummy.position.set(wx, -0.095 + bounce, wz);
        dummy.scale.set(0.072, 0.072, 0.072);
        dummy.updateMatrix();
        headRef.current.setMatrixAt(i, dummy.matrix);
      }

      // Blocky hair cap
      if (hairRef.current) {
        dummy.position.set(wx, -0.056 + bounce, wz);
        dummy.scale.set(0.078, 0.024, 0.078);
        dummy.updateMatrix();
        hairRef.current.setMatrixAt(i, dummy.matrix);
      }

      // Articulated left & right swinging blocky legs
      if (legLRef.current) {
        dummy.position.set(wx - cosY * 0.022 + sinY * stride, -0.255, wz + sinY * 0.022 + cosY * stride);
        dummy.scale.set(0.032, 0.075, 0.036);
        dummy.updateMatrix();
        legLRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (legRRef.current) {
        dummy.position.set(wx + cosY * 0.022 - sinY * stride, -0.255, wz - sinY * 0.022 - cosY * stride);
        dummy.scale.set(0.032, 0.075, 0.036);
        dummy.updateMatrix();
        legRRef.current.setMatrixAt(i, dummy.matrix);
      }
    }
    torsoRef.current.count = activeCount;
    torsoRef.current.instanceMatrix.needsUpdate = true;
    if (headRef.current) {
      headRef.current.count = activeCount;
      headRef.current.instanceMatrix.needsUpdate = true;
    }
    if (hairRef.current) {
      hairRef.current.count = activeCount;
      hairRef.current.instanceMatrix.needsUpdate = true;
    }
    if (legLRef.current) {
      legLRef.current.count = activeCount;
      legLRef.current.instanceMatrix.needsUpdate = true;
    }
    if (legRRef.current) {
      legRRef.current.count = activeCount;
      legRRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group visible={activeCount > 0}>
      <instancedMesh ref={torsoRef} args={[boxGeo, undefined, MAX_AGENTS]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.82} flatShading />
      </instancedMesh>
      <instancedMesh ref={headRef} args={[boxGeo, undefined, MAX_AGENTS]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.85} flatShading />
      </instancedMesh>
      <instancedMesh ref={hairRef} args={[boxGeo, undefined, MAX_AGENTS]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={legLRef} args={[boxGeo, undefined, MAX_AGENTS]} frustumCulled={false}>
        <meshStandardMaterial color="#1e293b" roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={legRRef} args={[boxGeo, undefined, MAX_AGENTS]} frustumCulled={false}>
        <meshStandardMaterial color="#1e293b" roughness={0.9} flatShading />
      </instancedMesh>
    </group>
  );
};

// --- 7. Ground Tiles with Drag-vs-Click Protection ---
const RoadMarkings = React.memo(
  ({
    x,
    y,
    grid,
    yOffset,
    material,
    crosswalkMat,
  }: {
    x: number;
    y: number;
    grid: Grid;
    yOffset: number;
    material: THREE.MeshStandardMaterial;
    crosswalkMat: THREE.MeshStandardMaterial;
  }) => {
    const gSize = grid.length;
    const hasUp = y > 0 && grid[y - 1][x].buildingType === BuildingType.Road;
    const hasDown = y < gSize - 1 && grid[y + 1][x].buildingType === BuildingType.Road;
    const hasLeft = x > 0 && grid[y][x - 1].buildingType === BuildingType.Road;
    const hasRight = x < gSize - 1 && grid[y][x + 1].buildingType === BuildingType.Road;
    const connections = (hasUp ? 1 : 0) + (hasDown ? 1 : 0) + (hasLeft ? 1 : 0) + (hasRight ? 1 : 0);

    if (connections === 0) {
      return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, yOffset, 0]} geometry={roadLineGeo} material={material} />;
    }

    const isJunction = connections >= 3;

    return (
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, yOffset, 0]}>
        {(hasUp || hasDown) && (hasLeft || hasRight) && (
          <mesh position={[0, 0, 0.004]} geometry={roadJunctionGeo} material={material} />
        )}
        {hasUp && <mesh position={[0, 0.25, 0]} geometry={roadLineGeo} material={material} />}
        {hasDown && <mesh position={[0, -0.25, 0]} geometry={roadLineGeo} material={material} />}
        {hasLeft && <mesh position={[-0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={roadLineGeo} material={material} />}
        {hasRight && <mesh position={[0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={roadLineGeo} material={material} />}
        {/* Crisp white crosswalk stripes on intersections */}
        {isJunction && hasUp &&
          [-0.24, -0.08, 0.08, 0.24].map((o) => (
            <mesh key={`u${o}`} position={[o, 0.36, 0.006]} material={crosswalkMat} geometry={roadJunctionGeo} scale={[0.7, 1.1, 1]} />
          ))}
        {isJunction && hasDown &&
          [-0.24, -0.08, 0.08, 0.24].map((o) => (
            <mesh key={`d${o}`} position={[o, -0.36, 0.006]} material={crosswalkMat} geometry={roadJunctionGeo} scale={[0.7, 1.1, 1]} />
          ))}
      </group>
    );
  }
);

interface GroundTileProps {
  type: BuildingType;
  x: number;
  y: number;
  grid: Grid;
  sharedMaterials: SharedMaterialSet;
  onHover: (x: number, y: number) => void;
  onLeave: () => void;
  onTilePointerDown: (clientX: number, clientY: number) => void;
  onTilePointerUp: (x: number, y: number, clientX: number, clientY: number) => void;
}

const GroundTile = React.memo(
  ({
    type,
    x,
    y,
    grid,
    sharedMaterials,
    onHover,
    onLeave,
    onTilePointerDown,
    onTilePointerUp,
  }: GroundTileProps) => {
    const [wx, , wz] = gridToWorld(x, y, grid.length);
    const noise = getHash(x, y);

    let topY = -0.3;
    if (type === BuildingType.None) {
      topY = -0.3 - noise * 0.06;
    } else if (type === BuildingType.Road) {
      topY = -0.29;
    } else {
      topY = -0.28;
    }

    const material =
      type === BuildingType.Road
        ? sharedMaterials.road
        : type === BuildingType.None
        ? noise > 0.7
          ? sharedMaterials.grassA
          : noise > 0.3
          ? sharedMaterials.grassB
          : sharedMaterials.grassC
        : sharedMaterials.concrete;

    const centerY = topY - 0.25;

    return (
      <mesh
        position={[wx, centerY, wz]}
        geometry={tileBoxGeo}
        material={material}
        receiveShadow
        castShadow
        onPointerEnter={(e) => {
          e.stopPropagation();
          onHover(x, y);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onLeave();
        }}
        onPointerDown={(e) => {
          if (e.button === 0) onTilePointerDown(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.button === 0) onTilePointerUp(x, y, e.clientX, e.clientY);
        }}
      >
        {type === BuildingType.Road && (
          <RoadMarkings
            x={x}
            y={y}
            grid={grid}
            yOffset={0.252}
            material={sharedMaterials.roadLine}
            crosswalkMat={sharedMaterials.crosswalkWhite}
          />
        )}
        {/* Handcrafted wildflowers & meadow boulders on select empty grass tiles */}
        {type === BuildingType.None && noise > 0.78 && (
          <group position={[0, 0.27, 0]} raycast={() => null}>
            <mesh
              geometry={sphereGeo}
              material={noise > 0.9 ? sharedMaterials.flowerPink : noise > 0.84 ? sharedMaterials.flowerYellow : sharedMaterials.flowerWhite}
              position={[-0.2, 0.015, 0.16]}
              scale={[0.045, 0.032, 0.045]}
            />
            <mesh
              geometry={sphereGeo}
              material={sharedMaterials.flowerYellow}
              position={[0.18, 0.012, -0.18]}
              scale={[0.038, 0.028, 0.038]}
            />
            {noise > 0.88 && (
              <mesh
                geometry={sphereGeo}
                material={sharedMaterials.stoneGray}
                position={[0.22, 0.025, 0.2]}
                scale={[0.09, 0.055, 0.075]}
              />
            )}
          </group>
        )}
      </mesh>
    );
  }
);

const Cursor = ({ x, y, color, gridSize }: { x: number; y: number; color: string; gridSize: number }) => {
  const [wx, , wz] = gridToWorld(x, y, gridSize);
  return (
    <group position={[wx, -0.23, wz]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={cursorPlaneGeo} raycast={() => null}>
        <meshBasicMaterial color={color} transparent opacity={0.32} side={THREE.DoubleSide} depthTest={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} raycast={() => null}>
        <ringGeometry args={[0.45, 0.5, 4]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} side={THREE.DoubleSide} depthTest={false} />
      </mesh>
    </group>
  );
};

const _overlayDummy = new THREE.Object3D();
const _overlayLow = new THREE.Color();
const _overlayHigh = new THREE.Color();
const _overlayCol = new THREE.Color();
const overlayTileGeo = new THREE.PlaneGeometry(0.96, 0.96);

const SpatialOverlayLayer: React.FC<{
  overlayMode: OverlayMode;
  tileMetrics?: TileMetrics[][];
  grid: Grid;
}> = ({ overlayMode, tileMetrics, grid }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const gSize = grid.length || GRID_SIZE;
  const count = gSize * gSize;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || overlayMode === 'none' || !tileMetrics) return;

    let idx = 0;
    for (let y = 0; y < gSize; y++) {
      for (let x = 0; x < gSize; x++) {
        const tm = tileMetrics[y]?.[x];
        const [wx, , wz] = gridToWorld(x, y, gSize);
        const type = grid[y]?.[x]?.buildingType ?? BuildingType.None;
        const topY = type === BuildingType.None ? -0.265 : type === BuildingType.Road ? -0.255 : -0.245;

        _overlayDummy.position.set(wx, topY, wz);
        _overlayDummy.rotation.set(-Math.PI / 2, 0, 0);
        _overlayDummy.scale.set(1, 1, 1);
        _overlayDummy.updateMatrix();
        mesh.setMatrixAt(idx, _overlayDummy.matrix);

        if (!tm) {
          _overlayCol.set('#475569');
        } else if (overlayMode === 'landValue') {
          _overlayLow.set('#334155');
          _overlayHigh.set('#fbbf24');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, tm.landValue / 100);
        } else if (overlayMode === 'pollution') {
          _overlayLow.set('#10b981');
          _overlayHigh.set('#ef4444');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, tm.pollution / 100);
        } else if (overlayMode === 'road') {
          if (type === BuildingType.None) {
            _overlayCol.set('#1e293b');
          } else {
            _overlayCol.set(tm.roadConnected ? '#38bdf8' : '#f43f5e');
          }
        } else if (overlayMode === 'power') {
          _overlayLow.set('#f43f5e');
          _overlayHigh.set('#fde047');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, tm.powerScore / 100);
        } else if (overlayMode === 'water') {
          _overlayLow.set('#f97316');
          _overlayHigh.set('#38bdf8');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, tm.waterScore / 100);
        } else if (overlayMode === 'condition') {
          _overlayLow.set('#ef4444');
          _overlayHigh.set('#34d399');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, tm.condition / 100);
        } else if (overlayMode === 'fireRisk') {
          _overlayLow.set('#22c55e');
          _overlayHigh.set('#f97316');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, tm.fireRisk / 100);
        } else if (overlayMode === 'traffic') {
          _overlayLow.set('#22c55e');
          _overlayHigh.set('#ef4444');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.traffic ?? 0) / 100);
        } else if (overlayMode === 'education') {
          _overlayLow.set('#334155');
          _overlayHigh.set('#facc15');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.education ?? 0) / 100);
        } else if (overlayMode === 'health') {
          _overlayLow.set('#f43f5e');
          _overlayHigh.set('#34d399');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.health ?? 0) / 100);
        } else if (overlayMode === 'safety') {
          _overlayLow.set('#f97316');
          _overlayHigh.set('#3b82f6');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.safety ?? 0) / 100);
        } else if (overlayMode === 'floodRisk') {
          _overlayLow.set('#10b981');
          _overlayHigh.set('#0ea5e9');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.floodRisk ?? 0) / 100);
        } else if (overlayMode === 'noise') {
          _overlayLow.set('#334155');
          _overlayHigh.set('#a855f7');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.noise ?? 0) / 100);
        } else if (overlayMode === 'trips') {
          _overlayLow.set('#0f172a');
          _overlayHigh.set('#0891b2');
          _overlayCol.copy(_overlayLow).lerp(_overlayHigh, (tm.traffic ?? 0) / 100);
        }
        mesh.setColorAt(idx, _overlayCol);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [overlayMode, tileMetrics, grid]);

  if (overlayMode === 'none' || !tileMetrics) return null;

  return (
    <instancedMesh ref={meshRef} args={[overlayTileGeo, undefined, count]} raycast={() => null} renderOrder={2}>
      <meshBasicMaterial transparent opacity={0.62} depthWrite={false} />
    </instancedMesh>
  );
};

// --- Citybound Blueprint Ghosts (cb_planning) ---
const BlueprintPreviewLayer: React.FC<{
  blueprints?: BlueprintItem[];
  sharedMaterials: SharedMaterialSet;
  atmosphereRef: React.MutableRefObject<AtmosphereState>;
  gridSize: number;
}> = ({ blueprints, sharedMaterials, atmosphereRef, gridSize }) => {
  if (!blueprints || blueprints.length === 0) return null;
  return (
    <group raycast={() => null}>
      {blueprints.map((bp) => {
        const [wx, , wz] = gridToWorld(bp.x, bp.y, gridSize);
        return (
          <group key={bp.id} position={[wx, 0, wz]}>
            <mesh position={[0, -0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.96, 0.96]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.35} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[0.94, 0.62, 0.94]} />
              <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.6} />
            </mesh>
            {bp.buildingType !== BuildingType.Road && bp.buildingType !== BuildingType.None && (
              <ProceduralBuilding
                type={bp.buildingType}
                baseColor="#22d3ee"
                x={bp.x}
                y={bp.y}
                sharedMaterials={sharedMaterials}
                atmosphereRef={atmosphereRef}
                transparent
                opacity={0.48}
              />
            )}
          </group>
        );
      })}
    </group>
  );
};

// --- Citybound A* Trip Corridors ---
const TRIP_ARC_COLOR: Record<string, string> = {
  Commute: '#38bdf8',
  Shop: '#34d399',
  Freight: '#f59e0b',
  Leisure: '#c084fc',
};

const TripCorridorArc: React.FC<{ trip: PlannedTrip; index: number; gridSize: number }> = ({ trip, index, gridSize }) => {
  const geo = useMemo(() => {
    const start = gridToWorld(trip.from.x, trip.from.y, gridSize);
    const end = gridToWorld(trip.to.x, trip.to.y, gridSize);
    const dist = Math.hypot(end[0] - start[0], end[2] - start[2]);
    const archH = Math.min(2.6, 0.75 + dist * 0.16 + (index % 3) * 0.18);
    const pts: THREE.Vector3[] = [];
    if (trip.path.length >= 2) {
      const n = trip.path.length - 1;
      for (let i = 0; i <= n; i++) {
        const t = i / Math.max(1, n);
        const p = gridToWorld(trip.path[i].x, trip.path[i].y, gridSize);
        const lift = Math.sin(t * Math.PI) * archH;
        pts.push(new THREE.Vector3(p[0], 0.08 + lift, p[2]));
      }
    } else {
      const midX = (start[0] + end[0]) / 2;
      const midZ = (start[2] + end[2]) / 2;
      pts.push(new THREE.Vector3(start[0], 0.1, start[2]));
      pts.push(new THREE.Vector3(midX, archH, midZ));
      pts.push(new THREE.Vector3(end[0], 0.1, end[2]));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, Math.max(12, pts.length * 4), 0.036, 5, false);
  }, [trip, index, gridSize]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} renderOrder={4}>
      <meshBasicMaterial color={TRIP_ARC_COLOR[trip.kind] ?? '#38bdf8'} transparent opacity={0.82} />
    </mesh>
  );
};

const TripCorridorLayer: React.FC<{ visible: boolean; trips?: PlannedTrip[]; gridSize: number }> = ({ visible, trips, gridSize }) => {
  if (!visible || !trips || trips.length === 0) return null;
  return (
    <group raycast={() => null}>
      {trips.slice(0, 14).map((trip, i) => (
        <TripCorridorArc key={trip.id} trip={trip} index={i} gridSize={gridSize} />
      ))}
    </group>
  );
};


// Live Sky City Transit Buses gliding smoothly along BFS-extracted road route
const SkyBusSystem: React.FC<{ busRoute?: RoadNodeCoord[]; busCount: number; gridSize: number }> = ({ busRoute, busCount, gridSize }) => {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);
  const points = useMemo(() => {
    if (!busRoute || busRoute.length < 3) return [];
    const pts = busRoute.map((n) => gridToWorld(n.x, n.y, gridSize));
    return [...pts, ...pts.slice(1, -1).reverse()];
  }, [busRoute, gridSize]);

  const activeBuses = Math.min(3, Math.max(busCount > 0 ? 1 : 0, busCount));

  useFrame((_, rawDelta) => {
    if (!groupRef.current || points.length < 2) return;
    const dt = Math.min(rawDelta, 0.05);
    progressRef.current = (progressRef.current + dt * 0.85) % points.length;

    groupRef.current.children.forEach((bus, i) => {
      const p = (progressRef.current + (i * points.length) / Math.max(1, activeBuses)) % points.length;
      const idxA = Math.floor(p);
      const idxB = (idxA + 1) % points.length;
      const t = p - idxA;
      const a = points[idxA];
      const b = points[idxB];
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      bus.position.set(x, -0.14, z);
      bus.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
    });
  });

  if (points.length < 3 || activeBuses === 0) return null;

  return (
    <group ref={groupRef} raycast={() => null}>
      {Array.from({ length: activeBuses }).map((_, idx) => (
        <group key={idx}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.14, 0.34]} />
            <meshStandardMaterial color="#14b8a6" roughness={0.35} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.13, 0.04, 0.32]} />
            <meshStandardMaterial color="#fef9c3" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0.172]}>
            <boxGeometry args={[0.1, 0.04, 0.01]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// --- 8. Main Exported Component ---
export interface IsoMapProps {
  wave?: Wave;
  incident?: import('../types').CityIncident | null;
  powerRatio: number;
  waterRatio: number;
  grid: Grid;
  onTileClick: (x: number, y: number) => void;
  onSelectBuilding?: (x: number, y: number) => void;
  activeTool: ActiveTool;
  activeAssetId?: string | null;
  population: number;
  timeOfDayRef: React.MutableRefObject<number>;
  speed: TimeSpeed;
  weather: WeatherType;
  onClockTick: (hour: number, phase: DayPhase) => void;
  cameraPreset: CameraPreset | null;
  presetVersion: number;
  autoOrbit: boolean;
  onUserOrbit: () => void;
  overlayMode?: OverlayMode;
  tileMetrics?: TileMetrics[][];
  busRoute?: RoadNodeCoord[];
  busCount?: number;
  blueprints?: BlueprintItem[];
  planMode?: boolean;
  trips?: PlannedTrip[];
}

const IsoMap: React.FC<IsoMapProps> = ({
  powerRatio,
  waterRatio,
  grid,
  onTileClick,
  onSelectBuilding,
  activeTool,
  activeAssetId,
  population,
  wave,
  incident,
  timeOfDayRef,
  speed,
  weather,
  busRoute,
  busCount = 1,
  blueprints,
  planMode = false,
  trips,
  onClockTick,
  cameraPreset,
  presetVersion,
  autoOrbit,
  onUserOrbit,
  overlayMode = 'none',
  tileMetrics,
}) => {
  const [hoveredTile, setHoveredTile] = useState<{ x: number; y: number } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const controlsRef = useRef<MapControlsImpl | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const sharedMaterials = useMemo(() => createSharedMaterials(), []);
  useEffect(() => () => sharedMaterials.dispose(), [sharedMaterials]);

  const initialWeather = getWeatherTargets(weather);
  const atmosphereRef = useRef<AtmosphereState>(
    computeAtmosphereState(
      timeOfDayRef.current,
      initialWeather.cloudBlend,
      initialWeather.rainBlend,
      0,
      initialWeather.snowBlend
    )
  );

  const lampPlacements = useMemo(() => computeStreetlampPositions(grid), [grid]);

  const handleHover = useCallback((x: number, y: number) => {
    setHoveredTile({ x, y });
  }, []);

  const handleLeave = useCallback(() => {
    setHoveredTile(null);
  }, []);

  const handleTilePointerDown = useCallback((clientX: number, clientY: number) => {
    pointerDownRef.current = { x: clientX, y: clientY };
  }, []);

  const handleTilePointerUp = useCallback(
    (x: number, y: number, clientX: number, clientY: number) => {
      const start = pointerDownRef.current;
      pointerDownRef.current = null;
      if (!start) return;
      const dx = clientX - start.x;
      const dy = clientY - start.y;
      // Only trigger click if NOT a camera drag
      if (Math.hypot(dx, dy) >= 6) return;

      if (activeTool === 'inspect') {
        const tile = grid[y]?.[x];
        if (
          tile &&
          tile.buildingType !== BuildingType.None &&
          tile.buildingType !== BuildingType.Road
        ) {
          onSelectBuilding?.(x, y);
        }
        return;
      }
      onTileClick(x, y);
    },
    [activeTool, grid, onSelectBuilding, onTileClick]
  );

  const gridSize = grid.length || GRID_SIZE;
  const isInspect = activeTool === 'inspect';
  const showPreview =
    !isInspect &&
    hoveredTile &&
    grid[hoveredTile.y]?.[hoveredTile.x]?.buildingType === BuildingType.None &&
    activeTool !== BuildingType.None;
  const previewColor = showPreview ? BUILDINGS[activeTool as BuildingType].color : 'white';
  const isBulldoze = activeTool === BuildingType.None;
  const previewPos = hoveredTile ? gridToWorld(hoveredTile.x, hoveredTile.y, gridSize) : [0, 0, 0];

  if (contextLost) {
    return (
      <div className="absolute inset-0 bg-slate-950 flex items-center justify-center text-slate-200">
        <div className="text-center p-6">
          <p className="text-lg font-semibold mb-2">3D graphics context interrupted</p>
          <p className="text-sm text-slate-400">Reload the page to restore the floating island.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-slate-900 touch-none" data-testid="city-canvas">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        gl={{
          antialias: !isSoftwareGl,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <OrthographicCamera makeDefault zoom={44} position={[22, 18, 22]} near={-120} far={260} />

        <MapControls
          ref={controlsRef}
          enableRotate
          enableZoom
          enableDamping={!isSoftwareGl}
          dampingFactor={0.08}
          minZoom={22}
          maxZoom={110}
          maxPolarAngle={Math.PI / 2.08}
          minPolarAngle={0.18}
          target={[0, -0.8, 0]}
        />

        <CameraRig
          cameraPreset={cameraPreset}
          presetVersion={presetVersion}
          autoOrbit={autoOrbit}
          controlsRef={controlsRef}
          onUserInteract={onUserOrbit}
        />

        <SoftwareFramePacer isSoftwareGl={isSoftwareGl} />

        <AtmosphereController
          timeOfDayRef={timeOfDayRef}
          speed={speed}
          weather={weather}
          atmosphereRef={atmosphereRef}
          sharedMaterials={sharedMaterials}
          onClockTick={onClockTick}
          isSoftwareGl={isSoftwareGl}
        />

        <DynamicSkyDome atmosphereRef={atmosphereRef} />
        <CelestialBodies atmosphereRef={atmosphereRef} />
        <ShootingStars atmosphereRef={atmosphereRef} />
        <PostRainRainbow atmosphereRef={atmosphereRef} />
        <DriftingClouds atmosphereRef={atmosphereRef} />
        <HotAirBalloon atmosphereRef={atmosphereRef} />
        <SkyAirship atmosphereRef={atmosphereRef} />
        <SkyBirds atmosphereRef={atmosphereRef} />
        <FloatingIslandBase atmosphereRef={atmosphereRef} gridSize={gridSize} />

        <group>
          {grid.map((row, y) =>
            row.map((tile, x) => {
              const [wx, , wz] = gridToWorld(x, y, gridSize);
              return (
                <React.Fragment key={`${x}-${y}`}>
                  <GroundTile
                    type={tile.buildingType}
                    x={x}
                    y={y}
                    grid={grid}
                    sharedMaterials={sharedMaterials}
                    onHover={handleHover}
                    onLeave={handleLeave}
                    onTilePointerDown={handleTilePointerDown}
                    onTilePointerUp={handleTilePointerUp}
                  />
                  <group position={[wx, 0, wz]} raycast={() => null}>
                    {getAssetById(tile.assetId)?.surface ? (
                      <RoadSurface grid={grid} x={x} y={y} id={tile.assetId!} color={getAssetById(tile.assetId)!.surface!} />
                    ) : tile.assetId && getAssetById(tile.assetId) ? (
                      <group position={[0, tile.buildingType === BuildingType.Road ? -0.29 : -0.28, 0]}>
                        <GlbModel type={tile.buildingType} x={x} y={y} name={getAssetById(tile.assetId!)?.name}><EncyclopediaBuilding3D
                          archetype={getAssetById(tile.assetId)!.designArchetype}
                          skin={resolveTileSkin(tile)}
                          level={tile.level ?? 1}
                        /></GlbModel>
                      </group>
                    ) : (
                      tile.buildingType !== BuildingType.None &&
                      tile.buildingType !== BuildingType.Road && (
                        hasSkyline(tile.buildingType) ? (
                          <GlbModel type={tile.buildingType} x={x} y={y}><SkylineBuilding type={tile.buildingType} x={x} y={y} level={tile.level ?? 1} /></GlbModel>
                        ) : <GlbModel type={tile.buildingType} x={x} y={y}><ProceduralBuilding
                          type={tile.buildingType}
                          baseColor={BUILDINGS[tile.buildingType].color}
                          x={x}
                          y={y}
                          level={tile.level ?? 1}
                          sharedMaterials={sharedMaterials}
                          atmosphereRef={atmosphereRef}
                        /></GlbModel>
                      )
                    )}
                  </group>
                </React.Fragment>
              );
            })
          )}
          <WarningSigns grid={grid} power={powerRatio} water={waterRatio} />
          <Helicopter grid={grid} />
          <Vehicles grid={grid} />
          <Life grid={grid} population={population} incident={incident} moving={speed !== 0} />
          {wave && <Portal grid={grid} wave={wave} seconds={speed ? 2 / Math.min(5, Math.sqrt(speed)) : Infinity} />}
          <BuildingProps grid={grid} />
          <group position={[0, -0.29, 0]}><ExteriorDressingLayer grid={grid} atmosphereRef={atmosphereRef} /></group>
          <NightShow grid={grid} />
          <SpatialOverlayLayer key={`ov-${gridSize}`} overlayMode={overlayMode} tileMetrics={tileMetrics} grid={grid} />
          <BlueprintPreviewLayer blueprints={blueprints} sharedMaterials={sharedMaterials} atmosphereRef={atmosphereRef} gridSize={gridSize} />
          <TripCorridorLayer visible={overlayMode === 'trips'} trips={trips} gridSize={gridSize} />

          <group raycast={() => null}>
            <StreetLampSystem lamps={lampPlacements} atmosphereRef={atmosphereRef} gridSize={gridSize} />
            <TrafficSystem
              population={population}
              grid={grid}
              headlightMaterial={sharedMaterials.headlight}
              taillightMaterial={sharedMaterials.taillight}
            />
            <SkyBusSystem busRoute={busRoute} busCount={busCount} gridSize={gridSize} />
            <PopulationSystem population={population} grid={grid} />
            <FireflySystem atmosphereRef={atmosphereRef} />
            <WeatherParticles atmosphereRef={atmosphereRef} />

            {showPreview && hoveredTile && (
              <group position={[previewPos[0], 0, previewPos[2]]}>
                <Float speed={3} rotationIntensity={0} floatIntensity={0.08} floatingRange={[0, 0.08]}>
                  {activeAssetId && getAssetById(activeAssetId) ? (
                    <group position={[0, -0.28, 0]}>
                      <EncyclopediaBuilding3D
                        archetype={getAssetById(activeAssetId)!.designArchetype}
                        skin={resolveTileSkin({
                          x: hoveredTile.x,
                          y: hoveredTile.y,
                          buildingType: activeTool as BuildingType,
                        })}
                        transparent
                        opacity={planMode ? 0.55 : 0.72}
                      />
                    </group>
                  ) : (
                    <ProceduralBuilding
                      type={activeTool as BuildingType}
                      baseColor={planMode ? '#22d3ee' : previewColor}
                      x={hoveredTile.x}
                      y={hoveredTile.y}
                      sharedMaterials={sharedMaterials}
                      atmosphereRef={atmosphereRef}
                      transparent
                      opacity={planMode ? 0.55 : 0.7}
                    />
                  )}
                </Float>
              </group>
            )}

            {hoveredTile && !isInspect && (
              <Cursor
                x={hoveredTile.x}
                y={hoveredTile.y}
                gridSize={gridSize}
                color={isBulldoze ? '#ef4444' : planMode ? '#22d3ee' : showPreview ? '#ffffff' : '#94a3b8'}
              />
            )}

            {hoveredTile &&
              isInspect &&
              grid[hoveredTile.y]?.[hoveredTile.x]?.buildingType !== BuildingType.None &&
              grid[hoveredTile.y]?.[hoveredTile.x]?.buildingType !== BuildingType.Road && (
                <Cursor x={hoveredTile.x} y={hoveredTile.y} gridSize={gridSize} color="#fbbf24" />
              )}
          </group>
        </group>
      </Canvas>
    </div>
  );
};

export default IsoMap;