/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ActiveFestivalState,
  ActiveTool,
  AIGoal,
  BlueprintItem,
  BuildingType,
  CameraPreset,
  CityIncident,
  CityMission,
  CityStats,
  DayPhase,
  DistrictOrdinanceId,
  FestivalConfig,
  Grid,
  HistoryPoint,
  MaterialType,
  MaterialsInventory,
  ModalView,
  NewsItem,
  OverlayMode,
  PlayMode,
  PolicyId,
  SaveSlotMeta,
  ScenarioId,
  SelectedBuildingInfo,
  TaxRates,
  TechId,
  TechNodeConfig,
  TileData,
  TileMetrics,
  TimeSpeed,
  WeatherType,
  WorldEventState,
} from './types';
import { GRID_SIZE, BUILDINGS, TICK_RATE_MS, INITIAL_MONEY } from './constants';
import IsoMap from './components/IsoMap';
import UIOverlay from './components/UIOverlay';
import StartScreen from './components/StartScreen';
import BuildingInteriorView from './components/BuildingInteriorView';
import CityDashboard from './components/CityDashboard';
import CityModals from './components/CityModals';
import { CityboundModal } from './components/CityboundModal';
import EncyclopediaModal from './components/EncyclopediaModal';
import { computeBlueprintImpact, computeCityboundReport } from './utils/cityboundEngine';
import {
  EncyclopediaAsset,
  InfraTier,
  QualityTier,
  SkinId,
  computeEncyclopediaReport,
  evaluateBuildingDependencies,
  getAssetById,
  resolveTileQuality,
  resolveTileSkin,
} from './utils/infrastructureEncyclopedia';
import {
  LAND_EXPANSION_TIERS,
  expandGridCentered,
  getNextExpansionTier,
} from './utils/landExpansion';
import { generateCityGoal, generateNewsEvent } from './services/geminiService';
import {
  INITIAL_TIME_OF_DAY,
  getDayPhase,
  normalizeHour,
} from './utils/atmosphere';
import {
  CraftingRecipe,
  INITIAL_MATERIALS,
  applyCraftingRecipe,
  canAffordUpgrade,
  computeCitySimulation,
  deductMaterials,
  getUpgradeCost,
} from './utils/simulation';
import { migration, paveToPortal, homePaths, connectPortal } from './utils/portal';
import { society, responsePath } from './utils/society';
import SaveBackup from './components/SaveBackup';
import CityReport from './components/CityReport';
import AssetBible from './components/AssetBible';
import CityHarmony from './components/CityHarmony';
import RealCity from './components/RealCity';
import ToolsMenu from './components/ToolsMenu';
import {
  BOND_CHUNK,
  DEFAULT_TAX_RATES,
  MAX_DEBT,
  POLICIES,
  TECH_TREE,
  appendHistoryPoint,
  canUnlockTech,
  computeCityIntelligence,
  computeDecayPerDay,
  deleteSaveSlot,
  listSaveSlots,
  loadCityFromSlot,
  maybeRollWorldEvent,
  saveCityToSlot,
} from './utils/cityCore';
import {
  computeWorldSystems,
  getSeasonState,
  maybeSpawnIncident,
} from './utils/worldSystems';
import {
  REGIONAL_CITIES,
  SCENARIO_PRESETS,
  buildScenarioGrid,
  canUnlockTechNode,
  computeGrandSystems,
  computeOrdinanceEffects,
} from './utils/grandSystems';
import { soundEngine } from './utils/proceduralAssets';
import {
  MusicMood,
  MusicStateSnapshot,
  musicEngine,
} from './utils/musicEngine';

const createInitialGrid = (): Grid => {
  const grid: Grid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({ x, y, buildingType: BuildingType.None });
    }
    grid.push(row);
  }

  // Central avenue & loop
  for (let i = 4; i <= 10; i++) {
    grid[7][i].buildingType = BuildingType.Road;
    grid[i][7].buildingType = BuildingType.Road;
  }
  grid[5][8].buildingType = BuildingType.Road;
  grid[5][9].buildingType = BuildingType.Road;
  grid[6][9].buildingType = BuildingType.Road;

  // Residential cottages & townhouses
  grid[6][5].buildingType = BuildingType.Residential;
  grid[6][6].buildingType = BuildingType.Residential;
  grid[8][5].buildingType = BuildingType.Residential;
  grid[9][6].buildingType = BuildingType.Residential;
  grid[4][6].buildingType = BuildingType.Residential;
  grid[9][8].buildingType = BuildingType.Residential;

  // Commercial shops & towers
  grid[6][8].buildingType = BuildingType.Commercial;
  grid[8][8].buildingType = BuildingType.Commercial;
  grid[8][9].buildingType = BuildingType.Commercial;
  grid[4][8].buildingType = BuildingType.Commercial;

  // Parks, sakura grove & shimmering pond plaza
  grid[8][6].buildingType = BuildingType.Park;
  grid[5][6].buildingType = BuildingType.Park;
  grid[6][10].buildingType = BuildingType.Plaza;
  grid[5][5].buildingType = BuildingType.Sakura;
  grid[9][5].buildingType = BuildingType.Sakura;

  // Cozy corner cafe & iconic clock tower landmark
  grid[7][11].buildingType = BuildingType.Road;
  grid[6][4].buildingType = BuildingType.Cafe;
  grid[5][7].buildingType = BuildingType.Tower;

  // Civic services, farm, transit hub, depot & water treatment
  grid[6][11].buildingType = BuildingType.BusHub;
  grid[8][10].buildingType = BuildingType.School;
  grid[4][7].buildingType = BuildingType.Hospital;
  grid[8][3].buildingType = BuildingType.Farm;
  grid[10][7].buildingType = BuildingType.FireStation;
  grid[6][3].buildingType = BuildingType.PoliceStation;
  grid[10][8].buildingType = BuildingType.Warehouse;
  grid[8][11].buildingType = BuildingType.WaterPlant;

  // Edge factory & clean wind turbines
  grid[10][9].buildingType = BuildingType.Industrial;
  grid[3][10].buildingType = BuildingType.Windmill;
  grid[4][11].buildingType = BuildingType.Windmill;

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (grid[y][x].buildingType !== BuildingType.None) {
        grid[y][x].builtDay = 1;
        grid[y][x].condition = 100;
      }
    }
  }

  return paveToPortal(grid);
};

function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [gameStarted, setGameStarted] = useState(autostart);
  const [aiEnabled, setAiEnabled] = useState(!autostart);

  const [grid, setGrid] = useState<Grid>(createInitialGrid);
  const [stats, setStats] = useState<CityStats>({
    money: INITIAL_MONEY,
    population: 120,
    day: 1,
  });

  // Start in free View/Orbit mode so user is never stuck placing buildings accidentally!
  const [activeTool, setActiveTool] = useState<ActiveTool>('inspect');
  const [activeAssetId, setActiveAssetId] = useState<string | null>(null);
  const activeAssetIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeAssetIdRef.current = activeAssetId;
  }, [activeAssetId]);

  // Atmosphere & Weather
  const timeOfDayRef = useRef<number>(INITIAL_TIME_OF_DAY);
  const [displayHour, setDisplayHour] = useState<number>(INITIAL_TIME_OF_DAY);
  const [dayPhase, setDayPhase] = useState<DayPhase>(() => getDayPhase(INITIAL_TIME_OF_DAY));
  const [speed, setSpeed] = useState<TimeSpeed>(1);
  const [weather, setWeather] = useState<WeatherType>('clear');

  // Camera & HUD Controls
  const [cameraPreset, setCameraPreset] = useState<CameraPreset | null>(null);
  const [presetVersion, setPresetVersion] = useState(0);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [musicState, setMusicState] = useState<MusicStateSnapshot>(() => musicEngine.getSnapshot());

  // SimCity Economy, Materials & Building Interior State
  const [materials, setMaterials] = useState<MaterialsInventory>(INITIAL_MATERIALS);
  const [taxRates, setTaxRates] = useState<TaxRates>(DEFAULT_TAX_RATES);
  const [policies, setPolicies] = useState<PolicyId[]>([]);
  const [unlockedTechs, setUnlockedTechs] = useState<TechId[]>([]);
  const [debt, setDebt] = useState<number>(0);
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('none');
  const [showDashboard, setShowDashboard] = useState<boolean>(false);
  const [worldEvent, setWorldEvent] = useState<WorldEventState | null>(null);
  const [activeIncident, setActiveIncident] = useState<CityIncident | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [saveSlots, setSaveSlots] = useState<SaveSlotMeta[]>(() => listSaveSlots());
  const [selectedBuilding, setSelectedBuilding] = useState<SelectedBuildingInfo | null>(null);

  // Grand Systems & Bespoke Modal State
  const [modalView, setModalView] = useState<ModalView>(null);
  const [playMode, setPlayMode] = useState<PlayMode>('progression');
  const [rentControlFactor, setRentControlFactor] = useState<number>(1.0);
  const [districtOrdinances, setDistrictOrdinances] = useState<Record<string, DistrictOrdinanceId[]>>({});
  const [activeFestival, setActiveFestival] = useState<ActiveFestivalState | null>(null);
  const [activeTradePacts, setActiveTradePacts] = useState<string[]>([]);
  const [unlockedTechNodes, setUnlockedTechNodes] = useState<string[]>([]);
  const [claimedMissionIds, setClaimedMissionIds] = useState<string[]>([]);
  const [activeScenario, setActiveScenario] = useState<ScenarioId>('meadow');
  const [planMode, setPlanMode] = useState<boolean>(false);
  const [blueprints, setBlueprints] = useState<BlueprintItem[]>([]);

  // AI State
  const [currentGoal, setCurrentGoal] = useState<AIGoal | null>(null);
  const [isGeneratingGoal, setIsGeneratingGoal] = useState(false);
  const [newsFeed, setNewsFeed] = useState<NewsItem[]>([]);

  const gridRef = useRef(grid);
  const [wave, setWave] = useState({ id: 0, count: 0 });
  const waveRef = useRef(wave);
  const dirtyRef = useRef(false);
  type Before = { x: number; y: number; tile: Grid[number][number]; money: number; materials: Record<string, number> };
  const pendingRef = useRef<(Before & { at: number }) | null>(null);
  const undoRef = useRef<(Before & { size: number; after: BuildingType })[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  // Undo history and families on the road belong to one city only
  const resetHistory = useCallback(() => { undoRef.current = []; setUndoCount(0); waveRef.current = { id: 0, count: 0 }; }, []);
  const statsRef = useRef(stats);
  const materialsRef = useRef(materials);
  const taxRatesRef = useRef(taxRates);
  const policiesRef = useRef(policies);
  const unlockedTechsRef = useRef(unlockedTechs);
  const debtRef = useRef(debt);
  const weatherRef = useRef(weather);
  const displayHourRef = useRef(displayHour);
  const worldEventRef = useRef(worldEvent);
  const incidentRef = useRef(activeIncident);
  const historyRef = useRef(history);
  const selectedBuildingRef = useRef(selectedBuilding);
  const showDashboardRef = useRef(showDashboard);
  const goalRef = useRef(currentGoal);
  const aiEnabledRef = useRef(aiEnabled);
  const activeFestivalRef = useRef(activeFestival);
  const activeTradePactsRef = useRef(activeTradePacts);
  const districtOrdinancesRef = useRef(districtOrdinances);
  const playModeRef = useRef(playMode);
  const blueprintsRef = useRef(blueprints);
  const unlockedTechNodesRef = useRef(unlockedTechNodes);
  const claimedMissionIdsRef = useRef(claimedMissionIds);
  const rentControlFactorRef = useRef(rentControlFactor);
  const activeScenarioRef = useRef(activeScenario);

  useEffect(() => { blueprintsRef.current = blueprints; }, [blueprints]);
  useEffect(() => { unlockedTechNodesRef.current = unlockedTechNodes; }, [unlockedTechNodes]);
  useEffect(() => { claimedMissionIdsRef.current = claimedMissionIds; }, [claimedMissionIds]);
  useEffect(() => { rentControlFactorRef.current = rentControlFactor; }, [rentControlFactor]);
  useEffect(() => { activeScenarioRef.current = activeScenario; }, [activeScenario]);

  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { statsRef.current = stats; }, [stats]);
  useEffect(() => { materialsRef.current = materials; }, [materials]);
  useEffect(() => { taxRatesRef.current = taxRates; }, [taxRates]);
  useEffect(() => { policiesRef.current = policies; }, [policies]);
  useEffect(() => { unlockedTechsRef.current = unlockedTechs; }, [unlockedTechs]);
  useEffect(() => { debtRef.current = debt; }, [debt]);
  useEffect(() => { weatherRef.current = weather; }, [weather]);
  useEffect(() => { displayHourRef.current = displayHour; }, [displayHour]);
  useEffect(() => { worldEventRef.current = worldEvent; }, [worldEvent]);
  useEffect(() => { incidentRef.current = activeIncident; }, [activeIncident]);
  useEffect(() => { historyRef.current = history; }, [history]);
  useEffect(() => { selectedBuildingRef.current = selectedBuilding; }, [selectedBuilding]);
  useEffect(() => { showDashboardRef.current = showDashboard; }, [showDashboard]);
  useEffect(() => { goalRef.current = currentGoal; }, [currentGoal]);
  useEffect(() => { aiEnabledRef.current = aiEnabled; }, [aiEnabled]);
  useEffect(() => { activeFestivalRef.current = activeFestival; }, [activeFestival]);
  useEffect(() => { activeTradePactsRef.current = activeTradePacts; }, [activeTradePacts]);
  useEffect(() => { districtOrdinancesRef.current = districtOrdinances; }, [districtOrdinances]);
  useEffect(() => { playModeRef.current = playMode; }, [playMode]);

  useEffect(() => {
    document.body.dataset.modal = modalView ?? 'none';
  }, [modalView]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalView) setModalView(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalView]);

  const avgTaxRate = useMemo(
    () => Math.round((taxRates.residential + taxRates.commercial + taxRates.industrial) / 3),
    [taxRates]
  );

  const seasonState = useMemo(() => getSeasonState(stats.day, weather), [stats.day, weather]);

  const simulation = useMemo(
    () =>
      computeCitySimulation(grid, BUILDINGS, stats.population, avgTaxRate, materials, {
        taxRates,
        policies,
        unlockedTechs,
        eventIncomeMod: worldEvent?.incomeMod,
        eventDemandMod: worldEvent?.demandMod,
        eventHappinessMod: worldEvent?.happinessMod,
        debt,
        seasonIncomeMod: seasonState.incomeMod,
        seasonPowerMod: seasonState.powerMod,
        seasonWaterMod: seasonState.waterMod,
        seasonFarmMod: seasonState.farmMod,
      }),
    [grid, stats.population, avgTaxRate, materials, taxRates, policies, unlockedTechs, worldEvent, debt, seasonState]
  );

  const intelligence = useMemo(
    () =>
      computeCityIntelligence({
        grid,
        configs: BUILDINGS,
        day: stats.day,
        population: stats.population,
        money: stats.money,
        materials,
        taxRates,
        policies,
        unlockedTechs,
        debt,
        weather,
        worldEvent,
      }),
    [grid, stats.day, stats.population, stats.money, materials, taxRates, policies, unlockedTechs, debt, weather, worldEvent]
  );

  const worldSystems = useMemo(
    () =>
      computeWorldSystems({
        grid,
        day: stats.day,
        displayHour,
        population: stats.population,
        materials,
        policies,
        unlockedTechs,
        weather,
        avgPollution: intelligence.avgPollution,
        cycleMod: intelligence.cycle === 'boom' ? 1.12 : intelligence.cycle === 'recession' ? 0.88 : 1.0,
      }),
    [grid, stats.day, displayHour, stats.population, materials, policies, unlockedTechs, weather, intelligence.avgPollution, intelligence.cycle]
  );

  const mergedTileMetrics: TileMetrics[][] = useMemo(
    () =>
      intelligence.tileMetrics.map((row, y) =>
        row.map((tm, x) => ({
          ...tm,
          traffic: worldSystems.trafficGrid[y]?.[x] ?? 0,
          education: worldSystems.educationGrid[y]?.[x] ?? 0,
          health: worldSystems.healthGrid[y]?.[x] ?? 0,
          safety: worldSystems.safetyGrid[y]?.[x] ?? 0,
          floodRisk: worldSystems.floodGrid[y]?.[x] ?? 0,
          noise: worldSystems.noiseGrid[y]?.[x] ?? 0,
        }))
      ),
    [intelligence.tileMetrics, worldSystems]
  );

  const grandSystems = useMemo(
    () =>
      computeGrandSystems({
        intelligence,
        worldSystems,
        population: stats.population,
        money: stats.money,
        happiness: simulation.happiness,
        rentControlFactor,
        districtOrdinances,
        activeFestival,
        activeTradePacts,
        unlockedTechNodes,
        claimedMissionIds,
      }),
    [
      intelligence,
      worldSystems,
      stats.population,
      stats.money,
      simulation.happiness,
      rentControlFactor,
      districtOrdinances,
      activeFestival,
      activeTradePacts,
      unlockedTechNodes,
      claimedMissionIds,
    ]
  );

  const claimableMissions = useMemo(
    () => grandSystems.missions.filter((m) => m.completed && !m.claimed).length,
    [grandSystems.missions]
  );

  // Citybound micro-simulation & blueprint impact report
  const cityboundReport = useMemo(
    () =>
      computeCityboundReport({
        grid,
        trafficGrid: worldSystems.trafficGrid,
        day: stats.day,
        displayHour,
        happiness: simulation.happiness,
      }),
    [grid, worldSystems.trafficGrid, stats.day, displayHour, simulation.happiness]
  );

  const blueprintImpact = useMemo(
    () => computeBlueprintImpact(blueprints, grid, stats.money, materials),
    [blueprints, grid, stats.money, materials]
  );

  const livePowerRatio = simulation.powerDemand > 0 ? Math.min(1, simulation.powerSupply / simulation.powerDemand) : 1;
  const liveWaterRatio = simulation.waterDemand > 0 ? Math.min(1, simulation.waterSupply / simulation.waterDemand) : 1;

  const encyclopediaReport = useMemo(
    () => computeEncyclopediaReport(grid, livePowerRatio, liveWaterRatio),
    [grid, livePowerRatio, liveWaterRatio]
  );

  const selectedTile = selectedBuilding ? grid[selectedBuilding.y]?.[selectedBuilding.x] ?? null : null;
  const selectedTileSkin = useMemo(
    () => (selectedTile ? resolveTileSkin(selectedTile) : undefined),
    [selectedTile]
  );
  const selectedTileQuality = selectedTile ? resolveTileQuality(selectedTile).id : undefined;
  const selectedTileTier = selectedTile?.infraTier as InfraTier | undefined;
  const selectedDependencyReport = useMemo(
    () =>
      selectedTile
        ? evaluateBuildingDependencies(selectedTile, grid, livePowerRatio, liveWaterRatio)
        : null,
    [selectedTile, grid, livePowerRatio, liveWaterRatio]
  );

  const selectedEntity = useMemo(() => {
    if (!selectedBuilding) return null;
    return (
      intelligence.buildings.find(
        (b) => b.x === selectedBuilding.x && b.y === selectedBuilding.y
      ) ?? null
    );
  }, [selectedBuilding, intelligence.buildings]);

  // Seed initial history snapshot so sparklines render cleanly on Day 1
  useEffect(() => {
    if (!gameStarted || history.length > 0) return;
    setHistory(
      appendHistoryPoint([], {
        day: stats.day,
        money: stats.money,
        population: stats.population,
        happiness: simulation.happiness,
        income: intelligence.budget.totalIncome,
        expenses: intelligence.budget.totalExpenses,
        landValue: intelligence.avgLandValue,
        pollution: intelligence.avgPollution,
        powerRatio: simulation.powerDemand > 0 ? Math.min(1, simulation.powerSupply / simulation.powerDemand) : 1,
        waterRatio: simulation.waterDemand > 0 ? Math.min(1, simulation.waterSupply / simulation.waterDemand) : 1,
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStarted]);

  // Keyboard shortcuts: Esc closes interior/dashboard or deselects build tool, H toggles Zen mode, M toggles music
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape') {
        if (selectedBuildingRef.current) {
          setSelectedBuilding(null);
        } else if (showDashboardRef.current) {
          setShowDashboard(false);
        } else {
          setActiveTool('inspect');
        }
      } else if (tag === 'INPUT' || tag === 'TEXTAREA') {
        return;
      } else if (e.key.toLowerCase() === 'h' && gameStarted && !selectedBuildingRef.current) {
        setHudHidden((v) => !v);
      } else if (e.key.toLowerCase() === 'm' && gameStarted) {
        musicEngine.togglePlaying();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameStarted]);

  // Subscribe to adaptive jazz engine & keep time-of-day mood synced
  useEffect(() => musicEngine.subscribe(setMusicState), []);
  useEffect(() => {
    musicEngine.setDayPhase(dayPhase);
  }, [dayPhase]);

  // Auto-release tool if user can no longer afford it after placing
  useEffect(() => {
    if (activeTool === 'inspect' || activeTool === BuildingType.None) return;
    if (stats.money < BUILDINGS[activeTool].cost) {
      setActiveTool('inspect');
    }
  }, [stats.money, activeTool]);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    document.body.dataset.state = gameStarted ? 'playing' : 'title';
    document.body.dataset.weather = weather;
    document.body.dataset.speed = String(speed);
    document.body.dataset.phase = dayPhase;
    document.body.dataset.tool = activeTool;
    document.body.dataset.timeOfDay = displayHour.toFixed(1);
    document.body.dataset.music = musicState.isPlaying ? musicState.activeMood : 'off';
    document.body.dataset.interior = selectedBuilding ? selectedBuilding.buildingType : 'none';
    document.body.dataset.happiness = String(simulation.happiness);
    document.body.dataset.taxRate = String(avgTaxRate);
    document.body.dataset.overlay = overlayMode;
    document.body.dataset.dashboard = showDashboard ? 'open' : 'closed';
  }, [
    gameStarted,
    weather,
    speed,
    dayPhase,
    activeTool,
    displayHour,
    musicState.isPlaying,
    musicState.activeMood,
    selectedBuilding,
    simulation.happiness,
    avgTaxRate,
    overlayMode,
    showDashboard,
  ]);

  const handleClockTick = useCallback((hour: number, phase: DayPhase) => {
    setDisplayHour(hour);
    setDayPhase(phase);
  }, []);

  const handleScrubTime = useCallback((hour: number) => {
    const norm = normalizeHour(hour);
    timeOfDayRef.current = norm;
    setDisplayHour(norm);
    setDayPhase(getDayPhase(norm));
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setAutoOrbit(false);
    setCameraPreset(preset);
    setPresetVersion((v) => v + 1);
  }, []);

  const handleUserOrbit = useCallback(() => {
    setAutoOrbit(false);
  }, []);

  const addNewsItem = useCallback((item: NewsItem) => {
    setNewsFeed((prev) => [...prev.slice(-12), item]);
  }, []);

  const fetchNewGoal = useCallback(async () => {
    if (isGeneratingGoal || !aiEnabledRef.current) return;
    setIsGeneratingGoal(true);
    await new Promise((r) => setTimeout(r, 500));
    const newGoal = await generateCityGoal(statsRef.current, gridRef.current);
    if (newGoal) {
      setCurrentGoal(newGoal);
    } else if (aiEnabledRef.current) {
      setTimeout(fetchNewGoal, 5000);
    }
    setIsGeneratingGoal(false);
  }, [isGeneratingGoal]);

  const fetchNews = useCallback(async () => {
    if (!aiEnabledRef.current || Math.random() > 0.15) return;
    const news = await generateNewsEvent(statsRef.current, null);
    if (news) addNewsItem(news);
  }, [addNewsItem]);

  useEffect(() => {
    if (!gameStarted) return;
    addNewsItem({
      id: Date.now().toString(),
      text: 'Welcome to SkyMetropolis. Click any panel minus button to minimize, or press H for Zen view.',
      type: 'positive',
    });
    if (aiEnabled) fetchNewGoal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStarted]);

  useEffect(() => {
    if (!gameStarted || speed === 0) return;
    const intervalId = setInterval(() => {
      const currentDay = statsRef.current.day;
      const prevEvent = worldEventRef.current;
      const nextEvent = maybeRollWorldEvent(currentDay, prevEvent);
      if (nextEvent?.id !== prevEvent?.id) {
        if (nextEvent) {
          addNewsItem({
            id: `evt-${Date.now()}`,
            text: `${nextEvent.title}: ${nextEvent.effectLabel}`,
            type: nextEvent.incomeMod >= 1 ? 'positive' : 'negative',
          });
        } else if (prevEvent) {
          addNewsItem({
            id: `evt-end-${Date.now()}`,
            text: `${prevEvent.title} has concluded.`,
            type: 'neutral',
          });
        }
      }
      if (nextEvent !== prevEvent) setWorldEvent(nextEvent);

      const curTaxRates = taxRatesRef.current;
      const curAvgTax = Math.round(
        (curTaxRates.residential + curTaxRates.commercial + curTaxRates.industrial) / 3
      );
      const curPolicies = policiesRef.current;
      const curTechs = unlockedTechsRef.current;
      const curDebt = debtRef.current;

      // Apply light building wear every 2 days using weather, pollution & Fireproofing tech
      let nextGridForTick = gridRef.current;
      if (currentDay % 2 === 0) {
        const preIntel = computeCityIntelligence({
          grid: gridRef.current,
          configs: BUILDINGS,
          day: currentDay,
          population: statsRef.current.population,
          money: statsRef.current.money,
          materials: materialsRef.current,
          taxRates: curTaxRates,
          policies: curPolicies,
          unlockedTechs: curTechs,
          debt: curDebt,
          weather: weatherRef.current,
          worldEvent: nextEvent,
        });
        nextGridForTick = gridRef.current.map((row, y) =>
          row.map((tile, x) => {
            if (tile.buildingType === BuildingType.None) return tile;
            const pollution = preIntel.tileMetrics[y]?.[x]?.pollution ?? 0;
            const decay = computeDecayPerDay(tile, weatherRef.current, pollution, curTechs);
            const nextCond = Math.max(15, Number(((tile.condition ?? 100) - decay * 2).toFixed(1)));
            return nextCond === (tile.condition ?? 100) ? tile : { ...tile, condition: nextCond };
          })
        );
        setGrid(nextGridForTick);
      }

      const sim = computeCitySimulation(
        nextGridForTick,
        BUILDINGS,
        statsRef.current.population,
        curAvgTax,
        materialsRef.current,
        {
          taxRates: curTaxRates,
          policies: curPolicies,
          unlockedTechs: curTechs,
          eventIncomeMod: nextEvent?.incomeMod,
          eventDemandMod: nextEvent?.demandMod,
          eventHappinessMod: nextEvent?.happinessMod,
          debt: curDebt,
        }
      );
      const resCount = sim.counts[BuildingType.Residential] || 0;

      // Accumulate daily material output + regional airship trade imports
      const nextMaterials: MaterialsInventory = {
        wood: materialsRef.current.wood + sim.materialRate.wood,
        stone: materialsRef.current.stone + sim.materialRate.stone,
        steel: materialsRef.current.steel + sim.materialRate.steel,
        glass: materialsRef.current.glass + sim.materialRate.glass,
        goods: materialsRef.current.goods + sim.materialRate.goods,
        coffee: materialsRef.current.coffee + sim.materialRate.coffee,
        food: (materialsRef.current.food ?? 0) + (sim.materialRate.food ?? 0),
      };
      let tradeNetIncome = 0;
      for (const pactId of activeTradePactsRef.current) {
        const city = REGIONAL_CITIES.find((c) => c.id === pactId);
        if (!city) continue;
        tradeNetIncome += city.dailyTradeIncome - city.dailyTradeCost;
        nextMaterials[city.exportMaterial] = (nextMaterials[city.exportMaterial] ?? 0) + city.exportQtyPerDay;
      }
      setMaterials(nextMaterials);

      // Tick active festival revenue & countdown
      const curFest = activeFestivalRef.current;
      let festIncome = 0;
      if (curFest) {
        festIncome = curFest.dailyRevenue;
        if (curFest.daysRemaining <= 1) {
          setActiveFestival(null);
          addNewsItem({
            id: `fest-end-${Date.now()}`,
            text: `${curFest.name} concluded with strong visitor reviews!`,
            type: 'positive',
          });
        } else {
          setActiveFestival({ ...curFest, daysRemaining: curFest.daysRemaining - 1 });
        }
      }

      // District ordinance net fiscal effect
      const ordFx = computeOrdinanceEffects(districtOrdinancesRef.current);
      const ordNet = ordFx.incomeDelta - ordFx.dailyCost;

      const wsTick = computeWorldSystems({
        grid: nextGridForTick,
        day: currentDay + 1,
        displayHour: displayHourRef.current,
        population: statsRef.current.population,
        materials: nextMaterials,
        policies: curPolicies,
        unlockedTechs: curTechs,
        weather: weatherRef.current,
        avgPollution: 20,
      });
      const nextIncident = maybeSpawnIncident(
        currentDay + 1,
        nextGridForTick,
        wsTick.serviceSummary,
        incidentRef.current
      );
      if (nextIncident?.id !== incidentRef.current?.id) {
        if (nextIncident) {
          addNewsItem({
            id: `inc-news-${Date.now()}`,
            text: `${nextIncident.title} in ${nextIncident.district}! Open Alert or City OS → Services.`,
            type: 'negative',
          });
        }
        setActiveIncident(nextIncident);
      } else if (nextIncident !== incidentRef.current) {
        setActiveIncident(nextIncident);
      }

      let newPop = statsRef.current.population + waveRef.current.count;
      if (newPop > sim.maxPopulation) newPop = sim.maxPopulation;
      if (resCount === 0 && statsRef.current.population > 0) {
        newPop = Math.max(0, statsRef.current.population - 5);
      }

      newPop = Math.max(0, newPop);
      waveRef.current = { id: currentDay + 1, count: migration(nextGridForTick, sim.popPerDay, sim.happiness, newPop, sim.maxPopulation) };
      setWave(waveRef.current);

      // An alert left to expire costs twice the response fee
      const expired = incidentRef.current && !nextIncident ? incidentRef.current : null;
      const ignored = expired && !responsePath(nextGridForTick, expired) ? expired : null;
      if (expired && !ignored) addNewsItem({ id: `crew-${Date.now()}`, text: `${expired.title}: your crew handled it.`, type: 'positive' });
      if (ignored) addNewsItem({ id: `ign-${Date.now()}`, text: `${ignored.title} went unanswered: $${ignored.responseCost * 2} in damage.`, type: 'negative' });

      const newStats = {
        money: statsRef.current.money + sim.incomePerDay + tradeNetIncome + festIncome + ordNet - (ignored ? ignored.responseCost * 2 : 0),
        population: newPop,
        day: currentDay + 1,
      };

      setStats(newStats);

      const postIntel = computeCityIntelligence({
        grid: nextGridForTick,
        configs: BUILDINGS,
        day: newStats.day,
        population: newStats.population,
        money: newStats.money,
        materials: nextMaterials,
        taxRates: curTaxRates,
        policies: curPolicies,
        unlockedTechs: curTechs,
        debt: curDebt,
        weather: weatherRef.current,
        worldEvent: nextEvent,
      });

      setHistory((prev) =>
        appendHistoryPoint(prev, {
          day: newStats.day,
          money: newStats.money,
          population: newStats.population,
          happiness: sim.happiness,
          income: postIntel.budget.totalIncome,
          expenses: postIntel.budget.totalExpenses,
          landValue: postIntel.avgLandValue,
          pollution: postIntel.avgPollution,
          powerRatio: sim.powerDemand > 0 ? Math.min(1, sim.powerSupply / sim.powerDemand) : 1,
          waterRatio: sim.waterDemand > 0 ? Math.min(1, sim.waterSupply / sim.waterDemand) : 1,
        })
      );

      const goal = goalRef.current;
      if (aiEnabledRef.current && goal && !goal.completed) {
        let isMet = false;
        if (goal.targetType === 'money' && newStats.money >= goal.targetValue) isMet = true;
        if (goal.targetType === 'population' && newStats.population >= goal.targetValue) isMet = true;
        if (goal.targetType === 'building_count' && goal.buildingType) {
          if ((sim.counts[goal.buildingType] || 0) >= goal.targetValue) isMet = true;
        }
        if (isMet) setCurrentGoal({ ...goal, completed: true });
      }
      fetchNews();
    }, TICK_RATE_MS / Math.min(5, Math.sqrt(speed)));

    return () => clearInterval(intervalId);
  }, [addNewsItem, fetchNews, gameStarted, speed]);

  const handleTileClick = useCallback(
    (x: number, y: number) => {
      if (!gameStarted || activeTool === 'inspect') return;
      const currentGrid = gridRef.current;
      const currentStats = statsRef.current;
      const gSize = currentGrid.length;
      if (x < 0 || x >= gSize || y < 0 || y >= gSize) return;

      const currentTile = currentGrid[y][x];
      dirtyRef.current = true;
      pendingRef.current = { x, y, tile: currentTile, money: currentStats.money, materials: { ...(materialsRef.current as any) }, at: Date.now() };
      const chosenAsset = activeAssetIdRef.current ? getAssetById(activeAssetIdRef.current) : undefined;
      const buildingConfig = BUILDINGS[activeTool];
      const effectiveCost = chosenAsset ? chosenAsset.cost : buildingConfig.cost;

      if (activeTool === BuildingType.None) {
        if (currentTile.buildingType !== BuildingType.None) {
          const demolishCost = 5;
          if (currentStats.money >= demolishCost) {
            const newGrid = currentGrid.map((row) => [...row]);
            newGrid[y][x] = { ...currentTile, buildingType: BuildingType.None, assetId: undefined };
            setGrid(newGrid);
            setStats((prev) => ({ ...prev, money: prev.money - demolishCost }));
            soundEngine.playDemolish();
          } else {
            addNewsItem({
              id: Date.now().toString(),
              text: 'Cannot afford demolition costs.',
              type: 'negative',
            });
          }
        }
        return;
      }

      // A bible road can also be laid over an existing road to upgrade it.
      const isRoadUpgrade = !planMode && currentTile.buildingType === BuildingType.Road &&
        !!chosenAsset?.roadCapacity && currentTile.assetId !== chosenAsset.id;
      if (currentTile.buildingType === BuildingType.None || isRoadUpgrade) {
        if (planMode) {
          setBlueprints((prev) => {
            const exists = prev.findIndex((b) => b.x === x && b.y === y);
            if (exists >= 0) {
              return prev.filter((_, i) => i !== exists);
            }
            return [
              ...prev,
              {
                id: `bp-${x}-${y}-${Date.now()}`,
                x,
                y,
                buildingType: activeTool,
                costMoney: effectiveCost,
                costMaterials: {},
                assetId: chosenAsset?.id,
                infraTier: chosenAsset?.tier,
                createdAt: Date.now(),
              },
            ];
          });
          soundEngine.playClick();
          return;
        }
        if (currentStats.money >= effectiveCost || playModeRef.current === 'sandbox') {
          if (playModeRef.current !== 'sandbox') {
            setStats((prev) => ({ ...prev, money: prev.money - effectiveCost }));
          }
          const newGrid = currentGrid.map((row) => [...row]);
          newGrid[y][x] = {
            ...currentTile,
            buildingType: activeTool,
            level: 1,
            builtDay: currentStats.day,
            condition: 100,
            assetId: chosenAsset?.id,
            infraTier: chosenAsset?.tier,
          };
          setGrid(newGrid);
          soundEngine.playBuild();
        } else {
          addNewsItem({
            id: `${Date.now()}.${Math.random()}`,
            text: `Treasury insufficient for ${buildingConfig.name}.`,
            type: 'negative',
          });
        }
      }
    },
    [activeTool, addNewsItem, gameStarted, planMode]
  );

  const linked = homePaths(grid).length > 0;
  useEffect(() => {
    if (gameStarted && !linked) addNewsItem({ id: `gate-${Date.now()}`, text: 'No newcomers yet: join a home by road to the portal on the west edge.', type: 'neutral' });
  }, [gameStarted, linked, addNewsItem]);

  const advice = useMemo(() => society(grid, stats.population).advice, [grid, stats.population]);
  useEffect(() => {
    if (gameStarted && advice) addNewsItem({ id: `adv-${Date.now()}`, text: advice, type: 'neutral' });
  }, [gameStarted, advice, addNewsItem]);

  useEffect(() => {
    const p = pendingRef.current;
    pendingRef.current = null;
    if (!p || Date.now() - p.at > 500 || grid[p.y]?.[p.x]?.buildingType === p.tile.buildingType) return;
    const materials = Object.fromEntries(Object.entries(p.materials).map(([k, v]) => [k, v - ((materialsRef.current as any)[k] ?? 0)]));
    undoRef.current = [...undoRef.current.slice(-19), { ...p, after: grid[p.y][p.x].buildingType, size: grid.length, money: p.money - statsRef.current.money, materials }];
    setUndoCount(undoRef.current.length);
  }, [grid]);

  const handleUndo = () => {
    const u = undoRef.current.pop();
    setUndoCount(undoRef.current.length);
    if (!u || u.size !== gridRef.current.length || gridRef.current[u.y][u.x].buildingType !== u.after) return;
    setGrid((g) => g.map((row, y) => row.map((t, x) => (x === u.x && y === u.y ? u.tile : t))));
    setStats((s) => ({ ...s, money: s.money + u.money }));
    setMaterials((m) => {
      const next: any = { ...m };
      for (const k in u.materials) next[k] = (next[k] ?? 0) + u.materials[k];
      return next;
    });
  };

  const handleTogglePlanMode = useCallback(() => {
    setPlanMode((prev) => {
      const next = !prev;
      if (next && activeTool === 'inspect') {
        setActiveTool(BuildingType.Road);
      }
      return next;
    });
  }, [activeTool]);

  const handleUndoBlueprint = useCallback(() => {
    setBlueprints((prev) => prev.slice(0, -1));
  }, []);

  const handleClearBlueprints = useCallback(() => {
    setBlueprints([]);
  }, []);

  const handleCommitBlueprints = useCallback(() => {
    const staged = blueprintsRef.current;
    if (staged.length === 0) return;
    const impact = computeBlueprintImpact(staged, gridRef.current, statsRef.current.money, materialsRef.current);
    const isSandbox = playModeRef.current === 'sandbox';
    if (!isSandbox && (!impact.affordableMoney || !impact.affordableMaterials)) {
      addNewsItem({
        id: `bp-fail-${Date.now()}`,
        text: 'Cannot commit blueprint plan: insufficient funds or materials.',
        type: 'negative',
      });
      return;
    }
    const nextGrid = gridRef.current.map((row) => [...row]);
    let placed = 0;
    for (const bp of staged) {
      if (nextGrid[bp.y]?.[bp.x]?.buildingType === BuildingType.None) {
        nextGrid[bp.y][bp.x] = {
          ...nextGrid[bp.y][bp.x],
          buildingType: bp.buildingType,
          assetId: bp.assetId,
          infraTier: bp.infraTier,
          level: 1,
          builtDay: statsRef.current.day,
          condition: 100,
        };
        placed++;
      }
    }
    if (placed > 0) {
      setGrid(nextGrid);
      if (!isSandbox) {
        setStats((prev) => ({ ...prev, money: prev.money - impact.totalMoney }));
      }
      setBlueprints([]);
      setPlanMode(false);
      soundEngine.playBuild();
      addNewsItem({
        id: `bp-ok-${Date.now()}`,
        text: `Blueprint committed: built ${placed} structure${placed === 1 ? '' : 's'} ($${impact.totalMoney}).`,
        type: 'positive',
      });
    }
  }, [addNewsItem]);

  const handleSelectBuilding = useCallback(
    (x: number, y: number) => {
      if (!gameStarted) return;
      const gSize = gridRef.current.length;
      if (x < 0 || x >= gSize || y < 0 || y >= gSize) return;
      const tile = gridRef.current[y][x];
      if (tile.buildingType === BuildingType.None || tile.buildingType === BuildingType.Road) {
        return;
      }
      soundEngine.playClick();
      setSelectedBuilding({
        x,
        y,
        buildingType: tile.buildingType,
        level: tile.level ?? 1,
      });
    },
    [gameStarted]
  );

  const handleExpandLand = useCallback(() => {
    const currentGrid = gridRef.current;
    const nextTier = getNextExpansionTier(currentGrid.length);
    if (!nextTier) {
      addNewsItem({
        id: Date.now().toString(),
        text: `Island already at maximum ${currentGrid.length}×${currentGrid.length} continent size.`,
        type: 'neutral',
      });
      return;
    }
    const cost = playMode === 'sandbox' ? 0 : nextTier.cost;
    if (statsRef.current.money < cost) {
      addNewsItem({
        id: Date.now().toString(),
        text: `Need $${nextTier.cost.toLocaleString()} to buy ${nextTier.label} (${nextTier.size}×${nextTier.size}).`,
        type: 'negative',
      });
      return;
    }
    const expanded = expandGridCentered(currentGrid);
    setGrid(paveToPortal(expanded));
    setBlueprints((prev) => prev.map((bp) => ({ ...bp, x: bp.x + 1, y: bp.y + 1 })));
    setSelectedBuilding((prev) =>
      prev ? { ...prev, x: prev.x + 1, y: prev.y + 1 } : null
    );
    if (cost > 0) {
      setStats((prev) => ({ ...prev, money: prev.money - cost }));
    }
    soundEngine.playBuild();
    addNewsItem({
      id: Date.now().toString(),
      text: `Expanded island to ${nextTier.size}×${nextTier.size} (${nextTier.label}, +${nextTier.addedTiles} tiles)!`,
      type: 'positive',
    });
  }, [addNewsItem, playMode]);

  const handleUpgradeBuilding = useCallback(
    (x: number, y: number) => {
      const tile = gridRef.current[y]?.[x];
      if (!tile) return;
      const currentLevel = tile.level ?? 1;
      const cost = getUpgradeCost(tile.buildingType, currentLevel);
      if (!cost || !canAffordUpgrade(cost, statsRef.current.money, materialsRef.current)) {
        addNewsItem({
          id: `${Date.now()}-${Math.random()}`,
          text: `Need more treasury or materials to upgrade ${BUILDINGS[tile.buildingType].name}.`,
          type: 'negative',
        });
        return;
      }

      const nextLevel = currentLevel + 1;
      const newGrid = gridRef.current.map((row) => [...row]);
      newGrid[y][x] = { ...tile, level: nextLevel };
      setGrid(newGrid);
      setStats((prev) => ({ ...prev, money: prev.money - cost.money }));
      setMaterials((prev) => deductMaterials(prev, cost.materials));
      setSelectedBuilding((prev) =>
        prev && prev.x === x && prev.y === y ? { ...prev, level: nextLevel } : prev
      );
      addNewsItem({
        id: `${Date.now()}-${Math.random()}`,
        text: `${BUILDINGS[tile.buildingType].name} upgraded to Level ${nextLevel}!`,
        type: 'positive',
      });
    },
    [addNewsItem]
  );

  const handleCraftRecipe = useCallback(
    (recipe: CraftingRecipe) => {
      const result = applyCraftingRecipe(recipe, statsRef.current.money, materialsRef.current);
      if (!result) return;
      setStats((prev) => ({ ...prev, money: result.money }));
      setMaterials(result.materials);
      soundEngine.playBuild();
      addNewsItem({
        id: `${Date.now()}-${Math.random()}`,
        text: `Crafted +${recipe.outputQty} ${recipe.output.charAt(0).toUpperCase() + recipe.output.slice(1)} (${recipe.label}).`,
        type: 'positive',
      });
    },
    [addNewsItem]
  );

  const handleHarvestMaterial = useCallback((material: MaterialType, qty: number) => {
    setMaterials((prev) => ({ ...prev, [material]: prev[material] + qty }));
  }, []);

  const handleCheerPerson = useCallback(() => {
    setStats((prev) => ({ ...prev, money: prev.money + 5 }));
  }, []);

  const handleWorkshopTaxRate = useCallback((rate: number) => {
    setTaxRates({ residential: rate, commercial: rate, industrial: rate });
  }, []);

  const handleTogglePolicy = useCallback(
    (id: PolicyId) => {
      const policy = POLICIES.find((p) => p.id === id);
      setPolicies((prev) => {
        const active = prev.includes(id);
        const next = active ? prev.filter((p) => p !== id) : [...prev, id];
        if (policy) {
          addNewsItem({
            id: `pol-${Date.now()}-${Math.random()}`,
            text: `${policy.name} ${active ? 'repealed' : 'enacted'}.`,
            type: active ? 'neutral' : 'positive',
          });
        }
        return next;
      });
      soundEngine.playClick();
    },
    [addNewsItem]
  );

  const handleUnlockTech = useCallback(
    (id: TechId) => {
      const tech = TECH_TREE.find((t) => t.id === id);
      if (!tech) return;
      if (!canUnlockTech(tech, unlockedTechsRef.current, statsRef.current.money, materialsRef.current)) {
        return;
      }
      setStats((prev) => ({ ...prev, money: prev.money - tech.moneyCost }));
      setMaterials((prev) => deductMaterials(prev, tech.materials));
      setUnlockedTechs((prev) => [...prev, id]);
      soundEngine.playBuild();
      addNewsItem({
        id: `tech-${Date.now()}-${Math.random()}`,
        text: `Research completed: ${tech.name} (${tech.effectSummary}).`,
        type: 'positive',
      });
    },
    [addNewsItem]
  );

  const handleBorrowBond = useCallback(() => {
    if (debtRef.current >= MAX_DEBT) return;
    setDebt((prev) => Math.min(MAX_DEBT, prev + BOND_CHUNK));
    setStats((prev) => ({ ...prev, money: prev.money + BOND_CHUNK }));
    soundEngine.playClick();
    addNewsItem({
      id: `bond-${Date.now()}`,
      text: `Issued $${BOND_CHUNK.toLocaleString()} municipal bond (1.5%/d interest).`,
      type: 'neutral',
    });
  }, [addNewsItem]);

  const handleRepayBond = useCallback(() => {
    if (debtRef.current < BOND_CHUNK || statsRef.current.money < BOND_CHUNK) return;
    setDebt((prev) => Math.max(0, prev - BOND_CHUNK));
    setStats((prev) => ({ ...prev, money: prev.money - BOND_CHUNK }));
    soundEngine.playClick();
    addNewsItem({
      id: `repay-${Date.now()}`,
      text: `Repaid $${BOND_CHUNK.toLocaleString()} municipal bond principal.`,
      type: 'positive',
    });
  }, [addNewsItem]);

  const handleRepairBuilding = useCallback(
    (x: number, y: number) => {
      const entity = intelligence.buildings.find((b) => b.x === x && b.y === y);
      if (!entity || entity.condition >= 99) return;
      if (statsRef.current.money < entity.repairCostMoney || materialsRef.current.stone < entity.repairCostStone) {
        return;
      }
      setStats((prev) => ({ ...prev, money: prev.money - entity.repairCostMoney }));
      if (entity.repairCostStone > 0) {
        setMaterials((prev) => ({ ...prev, stone: Math.max(0, prev.stone - entity.repairCostStone) }));
      }
      setGrid((prev) => {
        const next = prev.map((row) => [...row]);
        next[y][x] = { ...next[y][x], condition: 100, lastMaintainedDay: statsRef.current.day };
        return next;
      });
      soundEngine.playBuild();
      addNewsItem({
        id: `repair-${Date.now()}-${Math.random()}`,
        text: `Repaired ${entity.name} (${entity.id}) to 100%.`,
        type: 'positive',
      });
    },
    [addNewsItem, intelligence.buildings]
  );

  const handleRepairAll = useCallback(() => {
    const worn = intelligence.buildings.filter((b) => b.condition < 99);
    if (worn.length === 0) return;
    const totalMoney = worn.reduce((s, b) => s + b.repairCostMoney, 0);
    const totalStone = worn.reduce((s, b) => s + b.repairCostStone, 0);
    if (statsRef.current.money < totalMoney || materialsRef.current.stone < totalStone) {
      addNewsItem({
        id: `repair-fail-${Date.now()}`,
        text: `Need $${totalMoney}${totalStone > 0 ? ` and ${totalStone} Stone` : ''} to repair all buildings.`,
        type: 'negative',
      });
      return;
    }
    setStats((prev) => ({ ...prev, money: prev.money - totalMoney }));
    if (totalStone > 0) {
      setMaterials((prev) => ({ ...prev, stone: Math.max(0, prev.stone - totalStone) }));
    }
    setGrid((prev) =>
      prev.map((row) =>
        row.map((tile) =>
          tile.buildingType === BuildingType.None
            ? tile
            : { ...tile, condition: 100, lastMaintainedDay: statsRef.current.day }
        )
      )
    );
    soundEngine.playBuild();
    addNewsItem({
      id: `repair-all-${Date.now()}`,
      text: `Restored ${worn.length} buildings to 100% condition.`,
      type: 'positive',
    });
  }, [addNewsItem, intelligence.buildings]);

  const buildSave = useCallback((name: string) => ({
        name,
        grid: gridRef.current,
        stats: statsRef.current,
        materials: materialsRef.current,
        taxRates: taxRatesRef.current,
        policies: policiesRef.current,
        unlockedTechs: unlockedTechsRef.current,
        debt: debtRef.current,
        history: historyRef.current,
        displayHour: displayHourRef.current,
        weather: weatherRef.current,
        grandState: {
          playMode: playModeRef.current,
          activeScenario: activeScenarioRef.current,
          unlockedTechNodes: unlockedTechNodesRef.current,
          signedTradePacts: activeTradePactsRef.current,
          activeFestival: activeFestivalRef.current,
          claimedMissions: claimedMissionIdsRef.current,
          districtOrdinances: districtOrdinancesRef.current,
          rentCapMultiplier: rentControlFactorRef.current,
          blueprints: blueprintsRef.current,
        },
  }), []);

  // Slot 0 is the autosave. A new city only replaces it once you have built something.
  useEffect(() => {
    if (!gameStarted) return;
    const save = () => { if (dirtyRef.current) saveCityToSlot(0, buildSave('Autosave')); };
    const timer = setInterval(save, 15000);
    document.addEventListener('visibilitychange', save);
    window.addEventListener('pagehide', save);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', save);
      window.removeEventListener('pagehide', save);
    };
  }, [gameStarted, buildSave]);

  const handleSaveSlot = useCallback(
    (slot: number) => {
      const ok = saveCityToSlot(slot, buildSave(`Sky City ${slot}`));
      setSaveSlots(listSaveSlots());
      addNewsItem({
        id: `save-${Date.now()}`,
        text: ok ? `City saved to Slot ${slot} (v3 full state).` : `Could not save to Slot ${slot}.`,
        type: ok ? 'positive' : 'negative',
      });
    },
    [addNewsItem]
  );

  const handleLoadSlot = useCallback(
    (slot: number) => {
      const loaded = loadCityFromSlot(slot);
      if (!loaded) return;
      dirtyRef.current = true;
      undoRef.current = [];
      setUndoCount(0);
      waveRef.current = { id: 0, count: 0 };
      setGrid(loaded.grid);
      setStats(loaded.stats);
      setMaterials({
        ...loaded.materials,
        food: loaded.materials.food ?? 12,
      });
      setTaxRates(loaded.taxRates);
      setPolicies(loaded.policies);
      setUnlockedTechs(loaded.unlockedTechs);
      setDebt(loaded.debt ?? 0);
      setHistory(loaded.history ?? []);
      setWeather(loaded.weather ?? 'clear');
      handleScrubTime(loaded.displayHour ?? INITIAL_TIME_OF_DAY);
      if (loaded.grandState) {
        setPlayMode(loaded.grandState.playMode);
        setActiveScenario(loaded.grandState.activeScenario);
        setUnlockedTechNodes(loaded.grandState.unlockedTechNodes ?? []);
        setActiveTradePacts(loaded.grandState.signedTradePacts ?? []);
        setActiveFestival(loaded.grandState.activeFestival ?? null);
        setClaimedMissionIds(loaded.grandState.claimedMissions ?? []);
        setDistrictOrdinances(loaded.grandState.districtOrdinances ?? {});
        setRentControlFactor(loaded.grandState.rentCapMultiplier ?? 1.0);
        setBlueprints(loaded.grandState.blueprints ?? []);
      }
      setSelectedBuilding(null);
      setOverlayMode('none');
      soundEngine.playBuild();
      addNewsItem({
        id: `load-${Date.now()}`,
        text: `Loaded ${loaded.name} (Day ${loaded.stats.day}).`,
        type: 'positive',
      });
    },
    [addNewsItem, handleScrubTime]
  );

  const handleDeleteSlot = useCallback(
    (slot: number) => {
      deleteSaveSlot(slot);
      setSaveSlots(listSaveSlots());
      addNewsItem({
        id: `del-${Date.now()}`,
        text: `Cleared Save Slot ${slot}.`,
        type: 'neutral',
      });
    },
    [addNewsItem]
  );

  const handleTrade = useCallback(
    (material: MaterialType, side: 'buy' | 'sell', qty: number, unitPrice: number) => {
      const total = qty * unitPrice;
      if (side === 'buy') {
        if (statsRef.current.money < total) return;
        setStats((prev) => ({ ...prev, money: prev.money - total }));
        setMaterials((prev) => ({ ...prev, [material]: (prev[material] ?? 0) + qty }));
        addNewsItem({
          id: `trd-${Date.now()}-${Math.random()}`,
          text: `Imported +${qty} ${material} for $${total}.`,
          type: 'neutral',
        });
      } else {
        if ((materialsRef.current[material] ?? 0) < qty) return;
        setStats((prev) => ({ ...prev, money: prev.money + total }));
        setMaterials((prev) => ({ ...prev, [material]: Math.max(0, (prev[material] ?? 0) - qty) }));
        addNewsItem({
          id: `trd-${Date.now()}-${Math.random()}`,
          text: `Exported -${qty} ${material} for +$${total}.`,
          type: 'positive',
        });
      }
    },
    [addNewsItem]
  );

  const handleDispatchIncident = useCallback(() => {
    const inc = incidentRef.current;
    if (!inc) return;
    if (playModeRef.current !== 'sandbox' && statsRef.current.money < inc.responseCost) return;
    if (playModeRef.current !== 'sandbox') {
      setStats((prev) => ({ ...prev, money: prev.money - inc.responseCost }));
    }
    setActiveIncident(null);
    addNewsItem({
      id: `res-${Date.now()}`,
      text: `Emergency crew resolved "${inc.title}" in ${inc.district}.`,
      type: 'positive',
    });
  }, [addNewsItem]);

  const handleUnlockTechNode = useCallback(
    (node: TechNodeConfig) => {
      if (unlockedTechNodes.includes(node.id)) return;
      if (playMode !== 'sandbox' && !canUnlockTechNode(node, unlockedTechNodes, stats.money, materials)) {
        return;
      }
      if (playMode !== 'sandbox') {
        setStats((prev) => ({ ...prev, money: prev.money - node.moneyCost }));
        setMaterials((prev) => deductMaterials(prev, node.materials));
      }
      setUnlockedTechNodes((prev) => [...prev, node.id]);
      if (node.linkedCoreTech && !unlockedTechs.includes(node.linkedCoreTech)) {
        setUnlockedTechs((prev) => [...prev, node.linkedCoreTech!]);
      }
      addNewsItem({
        id: `tgn-${Date.now()}`,
        text: `Researched ${node.name} (${node.branch}): ${node.effectSummary}.`,
        type: 'positive',
      });
    },
    [unlockedTechNodes, playMode, stats.money, materials, unlockedTechs, addNewsItem]
  );

  const handleToggleTradePact = useCallback(
    (cityId: string) => {
      const city = REGIONAL_CITIES.find((c) => c.id === cityId);
      setActiveTradePacts((prev) => {
        const exists = prev.includes(cityId);
        if (city) {
          addNewsItem({
            id: `pact-${Date.now()}`,
            text: exists
              ? `Closed airship trade pact with ${city.name}.`
              : `Signed trade pact with ${city.name} (+${city.exportQtyPerDay} ${city.exportMaterial}/d).`,
            type: exists ? 'neutral' : 'positive',
          });
        }
        return exists ? prev.filter((id) => id !== cityId) : [...prev, cityId];
      });
    },
    [addNewsItem]
  );

  const handleLaunchFestival = useCallback(
    (fest: FestivalConfig) => {
      if (playMode !== 'sandbox' && stats.money < fest.cost) return;
      if (playMode !== 'sandbox') {
        setStats((prev) => ({ ...prev, money: prev.money - fest.cost }));
      }
      setActiveFestival({
        id: fest.id,
        name: fest.name,
        category: fest.category,
        daysRemaining: fest.durationDays,
        visitorBoost: fest.visitorBoost,
        dailyRevenue: fest.dailyRevenue,
        happinessBoost: fest.happinessBoost,
        trafficImpact: fest.trafficImpact,
      });
      addNewsItem({
        id: `fest-${Date.now()}`,
        text: `Launched ${fest.name}! +${fest.visitorBoost} visitors/d for ${fest.durationDays} days.`,
        type: 'positive',
      });
    },
    [playMode, stats.money, addNewsItem]
  );

  const handleClaimMission = useCallback(
    (mission: CityMission) => {
      if (claimedMissionIds.includes(mission.id) || !mission.completed) return;
      setClaimedMissionIds((prev) => [...prev, mission.id]);
      setStats((prev) => ({ ...prev, money: prev.money + mission.rewardMoney }));
      setMaterials((prev) => {
        const next = { ...prev };
        for (const [k, q] of Object.entries(mission.rewardMaterials)) {
          const mk = k as MaterialType;
          next[mk] = (next[mk] ?? 0) + (q ?? 0);
        }
        return next;
      });
      addNewsItem({
        id: `mis-${Date.now()}`,
        text: `Milestone claimed: ${mission.title} (+$${mission.rewardMoney})!`,
        type: 'positive',
      });
    },
    [claimedMissionIds, addNewsItem]
  );

  const handleToggleDistrictOrdinance = useCallback(
    (districtId: string, ordId: DistrictOrdinanceId) => {
      setDistrictOrdinances((prev) => {
        const list = prev[districtId] ?? [];
        const exists = list.includes(ordId);
        return {
          ...prev,
          [districtId]: exists ? list.filter((i) => i !== ordId) : [...list, ordId],
        };
      });
    },
    []
  );

  const handleLoadScenario = useCallback(
    (scenarioId: ScenarioId) => {
      const cfg = SCENARIO_PRESETS.find((s) => s.id === scenarioId);
      if (!cfg) return;
      setActiveScenario(scenarioId);
      resetHistory();
      setGrid(paveToPortal(buildScenarioGrid(scenarioId)));
      setStats({ money: cfg.startingMoney, population: scenarioId === 'port' ? 185 : 130, day: cfg.startingDay });
      setDebt(cfg.startingDebt);
      setWeather(cfg.startingWeather);
      setMaterials(INITIAL_MATERIALS);
      setActiveIncident(null);
      setActiveFestival(null);
      setSelectedBuilding(null);
      setOverlayMode('none');
      setModalView(null);
      addNewsItem({
        id: `scn-${Date.now()}`,
        text: `Launched scenario "${cfg.name}" (${cfg.difficulty}).`,
        type: 'positive',
      });
    },
    [addNewsItem]
  );

  const handleClearIsland = useCallback(() => {
    const empty: Grid = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      const row: TileData[] = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        row.push({ x, y, buildingType: BuildingType.None });
      }
      empty.push(row);
    }
    resetHistory();
      setGrid(empty);
    setBlueprints([]);
    setPlanMode(false);
    setSelectedBuilding(null);
    setActiveIncident(null);
    setActiveFestival(null);
    setOverlayMode('none');
    setStats((prev) => ({ ...prev, population: 0 }));
    addNewsItem({
      id: `wipe-${Date.now()}`,
      text: 'Island cleared to open meadow. Ready to build from scratch.',
      type: 'neutral',
    });
  }, [addNewsItem]);

  const handleRestoreStarterCity = useCallback(() => {
    resetHistory();
      setGrid(createInitialGrid());
    setBlueprints([]);
    setPlanMode(false);
    setSelectedBuilding(null);
    setActiveIncident(null);
    setActiveFestival(null);
    setOverlayMode('none');
    setStats({ money: INITIAL_MONEY, population: 120, day: 1 });
    addNewsItem({
      id: `restore-${Date.now()}`,
      text: 'Starter SkyMetropolis layout restored.',
      type: 'positive',
    });
  }, [addNewsItem]);

  const handleUpdateTileStyle = useCallback(
    (x: number, y: number, patch: { skin?: SkinId; visualQuality?: QualityTier; infraTier?: InfraTier }) => {
      setGrid((prev) =>
        prev.map((row, ry) =>
          ry === y
            ? row.map((tile, rx) => (rx === x ? { ...tile, ...patch } : tile))
            : row
        )
      );
    },
    []
  );

  const handleApplyCitySkin = useCallback(
    (skin: SkinId) => {
      setGrid((prev) =>
        prev.map((row) =>
          row.map((tile) =>
            tile.buildingType !== BuildingType.None && tile.buildingType !== BuildingType.Road
              ? { ...tile, skin }
              : tile
          )
        )
      );
      addNewsItem({
        id: `skin-${Date.now()}`,
        text: `Restyled city buildings to the "${skin.replace('_', ' ')}" architectural skin.`,
        type: 'positive',
      });
    },
    [addNewsItem]
  );

  const handleApplyCityQuality = useCallback(
    (visualQuality: QualityTier) => {
      setGrid((prev) =>
        prev.map((row) =>
          row.map((tile) =>
            tile.buildingType !== BuildingType.None && tile.buildingType !== BuildingType.Road
              ? { ...tile, visualQuality }
              : tile
          )
        )
      );
    },
    []
  );

  const handleSelectBuildAsset = useCallback(
    (asset: EncyclopediaAsset) => {
      setActiveAssetId(asset.id);
      setActiveTool(asset.mappedBuildingType);
      setModalView(null);
      addNewsItem({
        id: `arm-${Date.now()}`,
        text: `Ready to build ${asset.name} ($${asset.cost}) — click any empty tile.`,
        type: 'neutral',
      });
    },
    [addNewsItem]
  );

  const handleClaimReward = () => {
    if (currentGoal && currentGoal.completed) {
      setStats((prev) => ({ ...prev, money: prev.money + currentGoal.reward }));
      addNewsItem({
        id: Date.now().toString(),
        text: `Goal achieved! $${currentGoal.reward} deposited to treasury.`,
        type: 'positive',
      });
      setCurrentGoal(null);
      soundEngine.playBuild();
      fetchNewGoal();
    }
  };

  const handleStart = (enabled: boolean) => {
    setAiEnabled(enabled);
    setGameStarted(true);
  };

  return (
    <div className="relative w-full h-full overflow-hidden selection:bg-transparent selection:text-transparent bg-slate-900">
      <IsoMap
        powerRatio={simulation.powerRatio}
        waterRatio={simulation.waterRatio}
        grid={grid}
        onTileClick={handleTileClick}
        onSelectBuilding={handleSelectBuilding}
        activeTool={activeTool}
        activeAssetId={activeAssetId}
        population={stats.population}
        wave={wave}
        incident={activeIncident}
        timeOfDayRef={timeOfDayRef}
        speed={speed}
        weather={weather}
        onClockTick={handleClockTick}
        cameraPreset={cameraPreset}
        presetVersion={presetVersion}
        autoOrbit={autoOrbit}
        onUserOrbit={handleUserOrbit}
        overlayMode={overlayMode}
        tileMetrics={mergedTileMetrics}
        busRoute={worldSystems.busRoute}
        busCount={worldSystems.serviceSummary.busFleetCount}
        blueprints={blueprints}
        planMode={planMode}
        trips={cityboundReport.trips}
      />

      {!gameStarted && <StartScreen onStart={handleStart} />}

      {!gameStarted && loadCityFromSlot(0) && (
        <button type="button" onClick={() => { handleStart(false); handleLoadSlot(0); }}
          className="fixed inset-x-6 bottom-4 z-[200] rounded-full bg-emerald-400 py-3 text-sm font-semibold text-slate-900">Continue last city</button>
      )}
      {gameStarted && undoCount > 0 && (
        <button type="button" onClick={handleUndo}
          className="fixed right-2 top-[calc(30%+2.75rem)] z-10 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-900">Undo</button>
      )}
      {gameStarted && !selectedBuilding && <ToolsMenu><SaveBackup /><AssetBible /><CityHarmony grid={grid} /><CityReport grid={grid} population={stats.population} /><RealCity size={grid.length} onLoad={(g) => { resetHistory(); dirtyRef.current = true; setGrid(connectPortal(g)); }} /></ToolsMenu>}

      {gameStarted && !selectedBuilding && (
        <UIOverlay
          stats={stats}
          simulation={simulation}
          materials={materials}
          taxRate={avgTaxRate}
          onTaxRateChange={handleWorkshopTaxRate}
          onCraftRecipe={handleCraftRecipe}
          overlayMode={overlayMode}
          onClearOverlay={() => setOverlayMode('none')}
          alertCount={intelligence.alerts.length}
          incidentCount={activeIncident ? 1 : 0}
          seasonLabel={worldSystems.seasonLabel}
          temperatureC={worldSystems.temperatureC}
          showDashboard={showDashboard}
          onToggleDashboard={() => setShowDashboard((v) => !v)}
          onOpenModal={setModalView}
          playMode={playMode}
          activeFestivalName={activeFestival?.name ?? null}
          claimableMissions={claimableMissions}
          cityRank={grandSystems.cityRank}
          planMode={planMode}
          blueprintCount={blueprints.length}
          blueprintCost={blueprintImpact.totalMoney}
          blueprintAffordable={playMode === 'sandbox' || (blueprintImpact.affordableMoney && blueprintImpact.affordableMaterials)}
          onTogglePlanMode={handleTogglePlanMode}
          onCommitBlueprints={handleCommitBlueprints}
          onUndoBlueprint={handleUndoBlueprint}
          onClearBlueprints={handleClearBlueprints}
          activeTool={activeTool}
          activeAssetId={activeAssetId}
          onSelectTool={(tool) => {
            setActiveAssetId(null);
            setActiveTool(tool);
          }}
          onSelectAsset={handleSelectBuildAsset}
          currentGoal={currentGoal}
          newsFeed={newsFeed}
          onClaimReward={handleClaimReward}
          isGeneratingGoal={isGeneratingGoal}
          aiEnabled={aiEnabled}
          displayHour={displayHour}
          dayPhase={dayPhase}
          speed={speed}
          onSpeedChange={setSpeed}
          onScrubTime={handleScrubTime}
          weather={weather}
          onWeatherChange={setWeather}
          onCameraPreset={handleCameraPreset}
          autoOrbit={autoOrbit}
          onToggleAutoOrbit={() => setAutoOrbit((v) => !v)}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          hudHidden={hudHidden}
          onToggleHudHidden={() => setHudHidden((v) => !v)}
          musicState={musicState}
          onToggleMusic={() => musicEngine.togglePlaying()}
          onSelectMusicMood={(mood: MusicMood) => musicEngine.setMood(mood)}
          onMusicVolume={(vol: number) => musicEngine.setVolume(vol)}
          onToggleVinyl={() => musicEngine.setVinylCrackle(!musicState.vinylCrackle)}
          onSkipMusic={() => musicEngine.skipProgression()}
          onPrevTrack={() => musicEngine.prevTrack()}
          onNextTrack={() => musicEngine.nextTrack()}
          gridSize={grid.length}
          nextExpansion={getNextExpansionTier(grid.length)}
          maxGridSize={LAND_EXPANSION_TIERS[LAND_EXPANSION_TIERS.length - 1].size}
          onExpandLand={handleExpandLand}
        />
      )}

      {gameStarted && !selectedBuilding && showDashboard && !hudHidden && (
        <CityDashboard
          intelligence={intelligence}
          worldSystems={worldSystems}
          activeIncident={activeIncident}
          history={history}
          money={stats.money}
          materials={materials}
          taxRates={taxRates}
          policies={policies}
          unlockedTechs={unlockedTechs}
          overlayMode={overlayMode}
          worldEvent={worldEvent}
          saveSlots={saveSlots}
          onClose={() => setShowDashboard(false)}
          onSelectOverlay={setOverlayMode}
          onTaxRatesChange={setTaxRates}
          onTogglePolicy={handleTogglePolicy}
          onUnlockTech={handleUnlockTech}
          onBorrowBond={handleBorrowBond}
          onRepayBond={handleRepayBond}
          onRepairAll={handleRepairAll}
          onTrade={handleTrade}
          onDispatchIncident={handleDispatchIncident}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          onClearIsland={handleClearIsland}
          onRestoreStarter={handleRestoreStarterCity}
          onOpenModal={setModalView}
          districtOrdinances={districtOrdinances}
          onToggleDistrictOrdinance={handleToggleDistrictOrdinance}
          cityRank={grandSystems.cityRank}
        />
      )}

      {gameStarted && !selectedBuilding && (
        <CityModals
          modalView={modalView}
          onClose={() => setModalView(null)}
          intelligence={intelligence}
          worldSystems={worldSystems}
          grandSystems={grandSystems}
          money={stats.money}
          materials={materials}
          playMode={playMode}
          onChangePlayMode={setPlayMode}
          rentControlFactor={rentControlFactor}
          onChangeRentControl={setRentControlFactor}
          unlockedTechNodes={unlockedTechNodes}
          onUnlockTechNode={handleUnlockTechNode}
          activeTradePacts={activeTradePacts}
          onToggleTradePact={handleToggleTradePact}
          activeFestival={activeFestival}
          onLaunchFestival={handleLaunchFestival}
          onClaimMission={handleClaimMission}
          onLoadScenario={handleLoadScenario}
          activeScenario={activeScenario}
          activeIncident={activeIncident}
          onDispatchIncident={handleDispatchIncident}
          onDismissIncident={() => setModalView(null)}
        />
      )}

      {gameStarted && !selectedBuilding && modalView === 'citybound' && (
        <CityboundModal
          onClose={() => setModalView(null)}
          report={cityboundReport}
          grid={grid}
          blueprints={blueprints}
          blueprintImpact={blueprintImpact}
          planMode={planMode}
          onTogglePlanMode={handleTogglePlanMode}
          onCommitBlueprints={handleCommitBlueprints}
          onUndoBlueprint={handleUndoBlueprint}
          onClearBlueprints={handleClearBlueprints}
          overlay={overlayMode}
          onSetOverlay={setOverlayMode}
          sandbox={playMode === 'sandbox'}
        />
      )}

      {gameStarted && !selectedBuilding && modalView === 'encyclopedia' && (
        <EncyclopediaModal
          report={encyclopediaReport}
          onClose={() => setModalView(null)}
          onApplyCitySkin={handleApplyCitySkin}
          onApplyCityQuality={handleApplyCityQuality}
          onBuildAsset={handleSelectBuildAsset}
        />
      )}

      {gameStarted && selectedBuilding && (
        <BuildingInteriorView
          building={selectedBuilding}
          tileSkin={selectedTileSkin}
          tileQuality={selectedTileQuality}
          tileTier={selectedTileTier}
          dependencyReport={selectedDependencyReport}
          money={stats.money}
          materials={materials}
          dayPhase={dayPhase}
          entity={selectedEntity}
          onRepair={handleRepairBuilding}
          onClose={() => setSelectedBuilding(null)}
          onUpgrade={handleUpgradeBuilding}
          onHarvest={handleHarvestMaterial}
          onCheerPerson={handleCheerPerson}
          onUpdateStyle={handleUpdateTileStyle}
        />
      )}
    </div>
  );
}

export default App;