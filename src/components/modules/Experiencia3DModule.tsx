import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bendHumanoid, createFootballHumanoid, createSeatedCrowd, disposeCityHumanoid, loadFootballHumanoid, poseFootballHumanoid, type FootballHumanoidRig, type HumanoidAppearance } from '../../lib/footballHumanoid';
import {
  BookmarkPlus,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudRain,
  Compass,
  Crosshair,
  Eye,
  Footprints,
  HelpCircle,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Sun,
  Trash2,
  Trophy,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import tacticalPitchImg from '../../assets/images/sportpro_tactical_pitch_1796738276125.jpg';
import { useSportPro } from '../../context/SportProContext';
import {
  COMPLEX_ZONES,
  ChallengeRecord,
  ComplexZoneId,
  ComplexZoneInfo,
  ExplorationMode,
  ExperienciaCameraBookmark,
  LIGHTING_PRESETS,
  LightingPresetId,
  PITCH_DRILLS,
  PitchDrillId,
  WEATHER_PRESETS,
  WeatherPresetId,
  loadChallengeRecord,
  loadSavedBookmarks,
  play3DSoundEffect,
  saveBookmarks,
  saveChallengeRecord,
} from '../../lib/experiencia3DUtils';
import {
  ComplexWorldRefs,
  SquadRosterSeed,
  buildComplex3DWorld,
  disposeComplexWorld,
  stepComplexWorldAnimations,
  triggerHitBurst,
  updateMeasureBeamVisual,
} from '../../lib/experiencia3DBuilders';

type DockTab = 'zonas' | 'ambiente' | 'inspector';
type ShotCurveType = 'raso' | 'comba' | 'angulo';

interface SelectedActorUI {
  id: string;
  name: string;
  number: string;
  role: string;
  team: 'A' | 'B';
  speedMps: number;
  heartRateBpm: number;
}

function probeSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Experiencia3DModule: React.FC = () => {
  const { activeInstitution, moduleItems, navigateTo, studioMode, setStudioMode } = useSportPro();

  // Extract real club roster names to populate 3D players
  const rosterSeed = useMemo<SquadRosterSeed[]>(() => {
    const personas = moduleItems.filter(
      (i) => !i.deleted && i.institutionId === activeInstitution.id && i.moduleId === 'personas'
    );
    return personas.slice(0, 11).map((p, idx) => ({
      name: p.title,
      number: String(idx + 1),
    }));
  }, [activeInstitution.id, moduleItems]);

  // UI State
  const [mode, setMode] = useState<ExplorationMode>('orbita');
  const [selectedZoneId, setSelectedZoneId] = useState<ComplexZoneId>('general');
  const [hoveredZoneId, setHoveredZoneId] = useState<ComplexZoneId | null>(null);
  const [showZoneCard, setShowZoneCard] = useState(false);

  const [lightingId, setLightingId] = useState<LightingPresetId>('dia');
  const [weatherId, setWeatherId] = useState<WeatherPresetId>('despejado');
  const [pitchDrill, setPitchDrill] = useState<PitchDrillId>('rondo');
  const [explodedPct, setExplodedPct] = useState(0);
  const [simSpeed, setSimSpeed] = useState(1);
  const [droneOrbit, setDroneOrbit] = useState(false);

  // Selected Athlete & Follow Camera
  const [selectedActor, setSelectedActor] = useState<SelectedActorUI | null>(null);
  const [followActor, setFollowActor] = useState(false);

  // Layer toggles
  const [showGrid, setShowGrid] = useState(false);
  const [showTacticalZones, setShowTacticalZones] = useState(false);
  const [showPassLines, setShowPassLines] = useState(true);
  const [showSafetyOverlay, setShowSafetyOverlay] = useState(false);
  const [showTrees, setShowTrees] = useState(true);
  const [showMiniMap, setShowMiniMap] = useState(true);

  // Dock, Modals & HUD
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<DockTab>('zonas');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Guided Tour
  const [tourActive, setTourActive] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);

  // 3D Measurement Tool
  const [measureMode, setMeasureMode] = useState(false);
  const [measureReadout, setMeasureReadout] = useState<{
    dist3d: number;
    distHoriz: number;
    deltaY: number;
    hasA: boolean;
    hasB: boolean;
  }>({ dist3d: 0, distHoriz: 0, deltaY: 0, hasA: false, hasB: false });

  // Recording state
  const [isRecording, setIsRecording] = useState(false);

  // Camera Bookmarks
  const [bookmarks, setBookmarks] = useState<ExperienciaCameraBookmark[]>(() =>
    loadSavedBookmarks(activeInstitution.id)
  );
  const [bookmarkName, setBookmarkName] = useState('');

  // Camera Radar Coordinates (updated periodically inside loop)
  const [radarCamPos, setRadarCamPos] = useState<{ x: number; z: number }>({ x: -62, z: 86 });

  // Desafío 3D
  const [shotCurve, setShotCurve] = useState<ShotCurveType>('comba');
  const [challengeScore, setChallengeScore] = useState(0);
  const [challengeStreak, setChallengeStreak] = useState(0);
  const [challengeShots, setChallengeShots] = useState(0);
  const [challengeFeedback, setChallengeFeedback] = useState<string | null>(null);
  const [challengeRecord, setChallengeRecord] = useState<ChallengeRecord>(() =>
    loadChallengeRecord(activeInstitution.id)
  );

  useEffect(() => {
    setBookmarks(loadSavedBookmarks(activeInstitution.id));
    setChallengeRecord(loadChallengeRecord(activeInstitution.id));
  }, [activeInstitution.id]);

  // Persistent Refs
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const worldRef = useRef<ComplexWorldRefs | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    sun: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);

  // Mutable State Mirrors for the Render Loop
  const modeRef = useRef<ExplorationMode>(mode);
  modeRef.current = mode;
  const lightingRef = useRef<LightingPresetId>(lightingId);
  lightingRef.current = lightingId;
  const weatherRef = useRef<WeatherPresetId>(weatherId);
  weatherRef.current = weatherId;
  const pitchDrillRef = useRef<PitchDrillId>(pitchDrill);
  pitchDrillRef.current = pitchDrill;
  const explodedMixRef = useRef<number>(explodedPct / 100);
  explodedMixRef.current = mode === 'capas' ? Math.max(0.18, explodedPct / 100) : explodedPct / 100;
  const simSpeedRef = useRef<number>(simSpeed);
  simSpeedRef.current = simSpeed;
  const soundRef = useRef<boolean>(soundEnabled);
  soundRef.current = soundEnabled;
  const measureModeRef = useRef<boolean>(measureMode);
  measureModeRef.current = measureMode;
  const shotCurveRef = useRef<ShotCurveType>(shotCurve);
  shotCurveRef.current = shotCurve;
  const droneOrbitRef = useRef<boolean>(droneOrbit);
  droneOrbitRef.current = droneOrbit;
  const selectedActorIdRef = useRef<string | null>(selectedActor?.id || null);
  selectedActorIdRef.current = selectedActor?.id || null;
  const followActorRef = useRef<boolean>(followActor);
  followActorRef.current = followActor;
  const crowdCheerRef = useRef<number>(0);

  const institutionIdRef = useRef<string>(activeInstitution.id);
  institutionIdRef.current = activeInstitution.id;
  const challengeScoreRef = useRef<number>(challengeScore);
  challengeScoreRef.current = challengeScore;
  const challengeStreakRef = useRef<number>(challengeStreak);
  challengeStreakRef.current = challengeStreak;
  const challengeRecordRef = useRef<ChallengeRecord>(challengeRecord);
  challengeRecordRef.current = challengeRecord;

  const camGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(-98, 76, 134),
    target: new THREE.Vector3(0, 2, 10),
  });

  const fpStateRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
    velY: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
    virtualMove: { fwd: number; right: number };
  }>({
    pos: new THREE.Vector3(-8, 1.72, 38),
    yaw: 0.15,
    pitch: -0.04,
    velY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    virtualMove: { fwd: 0, right: 0 },
  });

  const keysRef = useRef<Set<string>>(new Set());
  const measurePtsRef = useRef<{ a: THREE.Vector3 | null; b: THREE.Vector3 | null }>({ a: null, b: null });

  const challengeFlightRef = useRef<{
    active: boolean;
    t: number;
    duration: number;
    start: THREE.Vector3;
    end: THREE.Vector3;
    peakY: number;
    curveZ: number;
    resolved: boolean;
  }>({
    active: false,
    t: 0,
    duration: 0.9,
    start: new THREE.Vector3(18, 0.18, -26),
    end: new THREE.Vector3(42, 1.5, -26),
    peakY: 3.2,
    curveZ: 0,
    resolved: false,
  });

  const notify = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 2600);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  useEffect(() => {
    if (!challengeFeedback) return;
    const t = window.setTimeout(() => setChallengeFeedback(null), 2000);
    return () => window.clearTimeout(t);
  }, [challengeFeedback]);

  const activeZone: ComplexZoneInfo = useMemo(
    () => COMPLEX_ZONES.find((z) => z.id === selectedZoneId) || COMPLEX_ZONES[0],
    [selectedZoneId]
  );

  // Fly camera to zone smoothly
  const flyToZone = useCallback((zoneId: ComplexZoneId, openInspector = true) => {
    const z = COMPLEX_ZONES.find((item) => item.id === zoneId) || COMPLEX_ZONES[0];
    setSelectedZoneId(z.id);
    setFollowActor(false);
    setDroneOrbit(false);
    if (openInspector && z.id !== 'general') {
      setShowZoneCard(true);
    }
    if (modeRef.current === 'primera_persona' || modeRef.current === 'tercera_persona') {
      fpStateRef.current.pos.set(z.cameraTarget[0] - 8, 1.72, z.cameraTarget[2] + 14);
      fpStateRef.current.yaw = Math.atan2(
        z.cameraTarget[0] - fpStateRef.current.pos.x,
        z.cameraTarget[2] - fpStateRef.current.pos.z
      );
      fpStateRef.current.pitch = -0.05;
    } else {
      camGoalRef.current = {
        active: true,
        pos: new THREE.Vector3(...z.cameraPos),
        target: new THREE.Vector3(...z.cameraTarget),
      };
    }
    play3DSoundEffect('whoosh', soundRef.current);
  }, []);

  const handleSelectMode = useCallback(
    (nextMode: ExplorationMode) => {
      setMode(nextMode);
      setTourActive(false);
      setMeasureMode(false);
      setFollowActor(false);
      setDroneOrbit(false);

      if (nextMode === 'orbita') {
        if (controlsRef.current) controlsRef.current.enabled = true;
        flyToZone(selectedZoneId, false);
      } else if (nextMode === 'primera_persona' || nextMode === 'tercera_persona') {
        if (controlsRef.current) controlsRef.current.enabled = false;
        camGoalRef.current.active = false;
        if (modeRef.current !== 'primera_persona' && modeRef.current !== 'tercera_persona') {
          fpStateRef.current.pos.set(-8, 1.72, 38);
          fpStateRef.current.yaw = Math.PI;
          fpStateRef.current.pitch = -0.04;
          fpStateRef.current.velY = 0;
        }
        notify(`${nextMode === 'tercera_persona' ? '3ª' : '1ª'} Persona: WASD o flechas para caminar, arrastrá para mirar y Shift para correr.`);
      } else if (nextMode === 'capas') {
        if (controlsRef.current) controlsRef.current.enabled = true;
        setExplodedPct((p) => (p < 35 ? 70 : p));
        setShowTacticalZones(true);
        camGoalRef.current = {
          active: true,
          pos: new THREE.Vector3(-56, 42, 84),
          target: new THREE.Vector3(0, 4, 8),
        };
        notify('Despiece Arquitectónico & Capas Tácticas activado');
      } else if (nextMode === 'desafio') {
        if (controlsRef.current) controlsRef.current.enabled = false;
        setShowZoneCard(false);
        setSelectedActor(null);
        camGoalRef.current = {
          active: true,
          pos: new THREE.Vector3(10.5, 3.6, -26),
          target: new THREE.Vector3(41.5, 1.7, -26),
        };
        challengeFlightRef.current.active = false;
        if (worldRef.current) {
          worldRef.current.challengeBall.position.set(18, 0.18, -26);
        }
        play3DSoundEffect('whistle', soundRef.current);
        notify('Desafío 3D: Esquiva la barrera y al arquero');
      }
    },
    [flyToZone, notify, selectedZoneId]
  );

  // Sync Layer Visibility
  useEffect(() => {
    const w = worldRef.current;
    if (!w) return;
    w.gridOverlay.visible = showGrid;
    w.tacticalZonesOverlay.visible = showTacticalZones;
    w.passLinesOverlay.visible = showPassLines;
    w.safetyOverlay.visible = showSafetyOverlay;
    w.treesInstanced.visible = showTrees;

    const isDesafio = mode === 'desafio';
    w.challengeBall.visible = isDesafio;
    w.challengeReticle.visible = isDesafio;
    w.challengePreviewLine.visible = isDesafio;
    w.challengeGK.root.visible = isDesafio;
    w.challengeWallGroup.visible = isDesafio;
    w.challengeTargets.forEach((ct) => {
      ct.group.visible = isDesafio;
    });
    w.beaconMeshes.forEach((bm) => {
      bm.group.visible = !isDesafio;
    });
  }, [activeInstitution.id, mode, showGrid, showPassLines, showSafetyOverlay, showTacticalZones, showTrees]);

  // Sync Lighting + GLSL Sky Dome + Weather Engine
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    const world = worldRef.current;
    if (!scene || !renderer || !lights || !world) return;

    const cfg = LIGHTING_PRESETS[lightingId];
    const wCfg = WEATHER_PRESETS[weatherId];

    // Sky Shader Uniforms
    world.skyMaterial.uniforms.uTopColor.value.setHex(cfg.skyTopHex);
    world.skyMaterial.uniforms.uHorizonColor.value.setHex(cfg.skyHorizonHex);
    world.skyMaterial.uniforms.uSunColor.value.setHex(cfg.sunDiscHex);
    world.skyMaterial.uniforms.uSunDir.value.set(...cfg.sunPos).normalize();
    world.skyMaterial.uniforms.uStarsOpacity.value = weatherId === 'despejado' ? cfg.starsOpacity : 0;

    scene.fog = new THREE.FogExp2(cfg.fogHex, cfg.fogDensity * wCfg.fogMultiplier);
    renderer.toneMappingExposure = cfg.exposure;

    lights.hemi.color.setHex(cfg.hemiSky);
    lights.hemi.groundColor.setHex(cfg.hemiGround);
    lights.hemi.intensity = cfg.hemiIntensity;

    lights.sun.color.setHex(cfg.sunColor);
    lights.sun.intensity = weatherId === 'lluvia' ? cfg.sunIntensity * 0.68 : cfg.sunIntensity;
    lights.sun.position.set(...cfg.sunPos);

    lights.rim.color.setHex(cfg.rimColor);
    lights.rim.intensity = cfg.rimIntensity;

    // Wet Pitch Specular Reflection under Rain
    world.pitchMaterial.roughness = wCfg.pitchRoughness;
    world.rainPoints.visible = weatherId === 'lluvia';

    world.floodlightCones.forEach((c) => {
      c.visible = cfg.floodlightsOn;
    });
    world.floodlightSpots.forEach((sp) => {
      sp.intensity = cfg.floodlightsOn ? 950 : 0;
    });
    world.floodlightMaterials.forEach((mat) => {
      mat.emissiveIntensity = cfg.floodlightsOn ? 2.4 : 0.15;
    });

    // City Skyline & Streetlight Glow
    const isNightOrDusk = lightingId === 'noche' || lightingId === 'atardecer';
    world.buildingWindowMaterial.emissiveIntensity = lightingId === 'noche' ? 1.15 : isNightOrDusk ? 0.72 : 0.18;
    world.streetLampMaterial.emissiveIntensity = lightingId === 'noche' ? 1.8 : isNightOrDusk ? 1.1 : 0.2;
  }, [activeInstitution.id, lightingId, weatherId]);

  // Auto-Guided Tour
  useEffect(() => {
    if (!tourActive) return;
    const tourZones: ComplexZoneId[] = [
      'general',
      'estadio',
      'natacion',
      'tenis_padel',
      'auxiliar',
      'gimnasio',
      'medico_video',
      'plaza_escudo',
    ];
    const id = window.setInterval(() => {
      setTourIndex((prev) => {
        const next = (prev + 1) % tourZones.length;
        flyToZone(tourZones[next], true);
        return next;
      });
    }, 6200);
    return () => window.clearInterval(id);
  }, [flyToZone, tourActive]);

  const launchChallengeShot = useCallback(() => {
    const world = worldRef.current;
    if (!world || challengeFlightRef.current.active) return;

    const targetPos = world.challengeReticle.position.clone();
    const curveType = shotCurveRef.current;
    const curveZ = curveType === 'comba' ? -3.4 : curveType === 'angulo' ? 2.2 : 0;
    const peakY = curveType === 'raso' ? 0.55 : curveType === 'angulo' ? 3.8 : 2.3;

    challengeFlightRef.current = {
      active: true,
      t: 0,
      duration: curveType === 'raso' ? 0.62 : 0.85,
      start: new THREE.Vector3(18, 0.18, -26),
      end: new THREE.Vector3(42.5, Math.max(0.25, targetPos.y), targetPos.z),
      peakY,
      curveZ,
      resolved: false,
    };
    setChallengeShots((s) => s + 1);
    play3DSoundEffect('kick', soundRef.current);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      keysRef.current.add(e.code);
      if (modeRef.current === 'primera_persona' || modeRef.current === 'tercera_persona') {
        if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
        if (e.key !== '?') return;
      }
      if (e.key === 'h' || e.key === 'H') setDockCollapsed((v) => !v);
      if (e.key === 'r' || e.key === 'R') flyToZone('general', false);
      if (e.key === 'm' || e.key === 'M') setMeasureMode((v) => !v);
      if (e.key === 'd' || e.key === 'D') setDroneOrbit((v) => !v);
      if (e.key === '?') setShowHelpModal((v) => !v);
      if (['1', '2', '3', '4', '5', '6', '7', '8'].includes(e.key) && modeRef.current !== 'desafio') {
        const idx = Number(e.key) - 1;
        if (COMPLEX_ZONES[idx]) flyToZone(COMPLEX_ZONES[idx].id, COMPLEX_ZONES[idx].id !== 'general');
      }
      if (e.code === 'Space' && modeRef.current === 'desafio') {
        e.preventDefault();
        launchChallengeShot();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [flyToZone, launchChallengeShot]);

  // ---------------------------------------------------------------------------
  // PRIMARY THREE.JS WEBGL INITIALIZATION
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let disposed = false;

    setWebglError(null);
    const isSoftwareGl = probeSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Tu navegador no pudo inicializar WebGL 3D.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const initCfg = LIGHTING_PRESETS[lightingRef.current];
    renderer.toneMappingExposure = initCfg.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 1024, container.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(initCfg.fogHex, initCfg.fogDensity);
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || 1024;
    const height = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.3, 680);
    camera.position.set(-98, 76, 134);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 2, 10);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 8;
    controls.maxDistance = 310;
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      camGoalRef.current.active = false;
      setDroneOrbit(false);
      setFollowActor(false);
    };
    controls.addEventListener('start', onControlStart);

    const hemi = new THREE.HemisphereLight(initCfg.hemiSky, initCfg.hemiGround, initCfg.hemiIntensity);
    const sun = new THREE.DirectionalLight(initCfg.sunColor, initCfg.sunIntensity);
    sun.position.set(...initCfg.sunPos);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -125;
      sun.shadow.camera.right = 125;
      sun.shadow.camera.top = 115;
      sun.shadow.camera.bottom = -115;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 290;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    const rim = new THREE.DirectionalLight(initCfg.rimColor, initCfg.rimIntensity);
    rim.position.set(-65, 38, -70);
    scene.add(hemi, sun, rim);
    lightsRef.current = { hemi, sun, rim };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildComplex3DWorld(
      activeInstitution.name,
      activeInstitution.crestInitials || 'SP',
      activeInstitution.primaryColor || '#2E8B6D',
      activeInstitution.secondaryColor || '#0f172a',
      maxAniso,
      isSoftwareGl,
      rosterSeed
    );
    scene.add(world.root);
    worldRef.current = world;
    const explorer: { avatar: FootballHumanoidRig | null } = { avatar: null };
    const detailedActors = new Map<string, FootballHumanoidRig>();
    const extras: FootballHumanoidRig[] = [];
    const swimmerRigs: FootballHumanoidRig[] = [];
    const sprinterRigs: FootballHumanoidRig[] = [];
    let keeperRig: FootballHumanoidRig | null = null;
    const crowdState: { value: Awaited<ReturnType<typeof createSeatedCrowd>> } = { value: null };
    const pedestrians: Array<{ rig: FootballHumanoidRig; route: number }> = [];
    const pedestrianPaths: Array<[number, number, number, number]> = [
      [-95,-81,95,-81], [-95,101,95,101], [-128,-75,-128,90], [128,-75,128,90],
      [-170,-115,74,-115], [-160,130,150,130]
    ];
    const avatarShadow = new THREE.CanvasTexture((() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const ctx = c.getContext('2d')!, gradient = ctx.createRadialGradient(32,32,1,32,32,31);
      gradient.addColorStop(0,'rgba(0,0,0,.55)'); gradient.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=gradient; ctx.fillRect(0,0,64,64); return c;
    })());
    void loadFootballHumanoid().then(() => {
      if (disposed) return;
      const avatar = createFootballHumanoid({ id: 'explorer', name: 'Explorador', number: '', team: 'A', lineGroup: 'Mediocampistas',
        roleLabel: '', visible: true, x: 50, z: 50, yawDeg: 0, heightScale: 1.05, keypoints: [] },
        { name: activeInstitution.name, primaryColor: activeInstitution.primaryColor || '#2E8B6D', secondaryColor: '#ffffff',
          shortsColor: '#172334', socksColor: activeInstitution.primaryColor || '#2E8B6D', gkColor: '#C68A32', visible: true }, avatarShadow,
        { style: 'civil' });
      if (avatar) {
        explorer.avatar = avatar;
        avatar.labelSprite.visible = false; avatar.selectionRing.visible = false; avatar.influenceRing.visible = false;
        avatar.root.visible = false; scene.add(avatar.root);
        const colors = ['#526d82','#886a51','#526c56','#745b70','#475d72','#9b7856'];
        Array.from({ length: 18 }, (_, i) => i).forEach(i => {
          const color = colors[i % colors.length];
          const rig = createFootballHumanoid({ id: `visitor_${i}`, name: 'Visitante', number: '', team: 'B', lineGroup: 'Mediocampistas',
            roleLabel: '', visible: true, x: 50, z: 50, yawDeg: 0, heightScale: 0.96 + (i%3)*0.045, keypoints: [] },
            { name: 'Visitantes', primaryColor: color, secondaryColor: color, shortsColor: ['#263241','#52504a','#273a50'][i%3], socksColor: '#394653', gkColor: color, visible: true }, avatarShadow,
            { style: 'civil', skinTint: ['#e8bb99','#b87e5d','#906047','#f0c6a5','#a47051','#d99b76'][i%6] });
          if (rig) { rig.labelSprite.visible=false; rig.selectionRing.visible=false; rig.influenceRing.visible=false;
            rig.root.scale.x *= 0.91 + (i%4)*0.055;
            scene.add(rig.root); pedestrians.push({rig,route:i}); }
        });
        const makeRig = (id: string, name: string, number: string, team: 'A' | 'B', appearance: HumanoidAppearance = {}) =>
          createFootballHumanoid({ id, name, number, team, lineGroup: id === 'city_keeper' ? 'Arquero' : 'Mediocampistas', roleLabel: '', visible: true,
            x: 50, z: 50, yawDeg: 0, keypoints: [] },
            { name: activeInstitution.name, primaryColor: team === 'A' ? activeInstitution.primaryColor || '#2E8B6D' : '#C83246',
              secondaryColor: '#ffffff', shortsColor: '#172334', socksColor: team === 'A' ? '#2E8B6D' : '#C83246',
              gkColor: '#C68A32', visible: true }, avatarShadow, appearance);
        for (const actor of [...world.pitchActors, ...world.agilityActors, ...(world.gymActor ? [world.gymActor] : [])]) {
          const rig = makeRig(actor.id, actor.name, actor.number, actor.team, { skinTint: ['#e8bb99','#b87e5d','#906047','#f0c6a5'][Number(actor.number)%4 || 0] });
          if (!rig) continue;
          for (const child of actor.rig.root.children) {
            if (child !== actor.hitMesh && child !== actor.visionCone && child !== actor.rig.selectionRing &&
              child !== actor.rig.influenceRing && child !== actor.rig.labelSprite) child.visible = false;
          }
          rig.labelSprite.visible = false; rig.selectionRing.visible = false; rig.influenceRing.visible = false;
          actor.rig.root.add(rig.root); detailedActors.set(actor.id, rig);
        }
        for (const [i, sp] of world.sprinters.entries()) {
          const rig = makeRig('city_sprinter_'+i, 'Velocista', String(21+i), i === 0 ? 'A' : 'B');
          if (!rig) continue;
          for (const child of sp.rig.root.children) child.visible = false;
          rig.labelSprite.visible = false; rig.selectionRing.visible = false; rig.influenceRing.visible = false;
          sp.rig.root.add(rig.root); extras.push(rig); sprinterRigs[i] = rig;
        }
        const keeper = makeRig('city_keeper', 'Arquero', '1', 'B');
        if (keeper) {
          for (const child of world.challengeGK.root.children) child.visible = false;
          keeper.labelSprite.visible = false; keeper.selectionRing.visible = false; keeper.influenceRing.visible = false;
          world.challengeGK.root.add(keeper.root); extras.push(keeper); keeperRig = keeper;
        }
        for (const [i, swimmer] of world.swimmers.entries()) {
          const rig = makeRig('city_swimmer_'+i, 'Nadador', '', 'B', { style: 'swim', skinTint: ['#e8bb99','#b87e5d','#906047','#f0c6a5'][i%4] });
          if (!rig) continue;
          for (const child of swimmer.group.children) child.visible = false;
          for (const child of rig.root.children) if (child !== rig.model) child.visible = false;
          rig.root.rotation.x = Math.PI/2; rig.root.position.set(0, -0.05, -0.85);
          swimmer.group.add(rig.root); swimmerRigs[i] = rig; extras.push(rig);
        }
        void createSeatedCrowd(avatarShadow, world.crowdBaseTransforms.length).then(crowd => {
          if (!crowd) return;
          if (disposed) { crowd.dispose(); return; }
          crowdState.value = crowd;
          crowd.mesh.instanceMatrix = world.crowdInstanced.instanceMatrix;
          crowd.mesh.instanceColor = world.crowdInstanced.instanceColor;
          world.root.add(crowd.mesh); world.crowdInstanced.visible = false;
        }).catch(() => undefined);
      }
    }).catch(() => undefined);
    world.root.updateMatrixWorld(true);
    const obstacles: THREE.Box3[] = [];
    world.root.traverse(obj => {
      if (obj.userData.walkObstacle) {
        const { halfX, halfZ } = obj.userData.walkObstacle;
        const p = obj.getWorldPosition(new THREE.Vector3());
        obstacles.push(new THREE.Box3(new THREE.Vector3(p.x-halfX,0,p.z-halfZ), new THREE.Vector3(p.x+halfX,100,p.z+halfZ)));
      } else if (obj instanceof THREE.Mesh && obj.geometry.type === 'BoxGeometry' && !obj.parent?.userData.walkObstacle) {
        const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
        if (box.min.y < 0.6 && box.max.y > 1.5 && size.x > 2 && size.z > 2 && size.x < 110 && size.z < 110) obstacles.push(box);
      }
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasters: Layer 1 (Zone Beacons), Layer 2 (Athletes), Layer 0 (Measurement)
    const beaconRaycaster = new THREE.Raycaster();
    beaconRaycaster.layers.set(1);
    const actorRaycaster = new THREE.Raycaster();
    actorRaycaster.layers.set(2);
    const worldRaycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const planeHit = new THREE.Vector3();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updateNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (modeRef.current === 'primera_persona' || modeRef.current === 'tercera_persona') {
        renderer.domElement.setPointerCapture(e.pointerId);
        fpStateRef.current.dragging = true;
        fpStateRef.current.lastX = e.clientX;
        fpStateRef.current.lastY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNDC(e.clientX, e.clientY);

      if ((modeRef.current === 'primera_persona' || modeRef.current === 'tercera_persona') && fpStateRef.current.dragging) {
        const dx = e.clientX - fpStateRef.current.lastX;
        const dy = e.clientY - fpStateRef.current.lastY;
        fpStateRef.current.lastX = e.clientX;
        fpStateRef.current.lastY = e.clientY;
        fpStateRef.current.yaw -= dx * 0.0045;
        fpStateRef.current.pitch = THREE.MathUtils.clamp(
          fpStateRef.current.pitch - dy * 0.004,
          -0.65,
          0.65
        );
        return;
      }

      if (modeRef.current === 'desafio') {
        const targetZ = THREE.MathUtils.clamp(-26 - pointerNDC.x * 5.2, -30.2, -21.8);
        const targetY = THREE.MathUtils.clamp(1.35 + pointerNDC.y * 1.45, 0.45, 2.65);
        world.challengeReticle.position.set(42.5, targetY, targetZ);
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;

      beaconRaycaster.setFromCamera(pointerNDC, camera);
      const bHits = beaconRaycaster.intersectObjects(
        world.beaconMeshes.map((b) => b.hitMesh),
        false
      );
      if (bHits.length > 0) {
        const zid = bHits[0].object.userData.zoneId as ComplexZoneId;
        setHoveredZoneId(zid);
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      actorRaycaster.setFromCamera(pointerNDC, camera);
      const aHits = actorRaycaster.intersectObjects(world.actorHitMeshes, false);
      if (aHits.length > 0) {
        setHoveredZoneId(null);
        renderer.domElement.style.cursor = 'pointer';
        return;
      }

      setHoveredZoneId(null);
      renderer.domElement.style.cursor = measureModeRef.current ? 'crosshair' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      fpStateRef.current.dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) renderer.domElement.releasePointerCapture(e.pointerId);
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 7) return;

      updateNDC(e.clientX, e.clientY);

      if (modeRef.current === 'desafio') {
        launchChallengeShot();
        return;
      }

      if (measureModeRef.current) {
        worldRaycaster.setFromCamera(pointerNDC, camera);
        const hits = worldRaycaster.intersectObject(world.root, true);
        let pt: THREE.Vector3 | null = null;
        if (hits.length > 0) {
          pt = hits[0].point.clone();
        } else if (worldRaycaster.ray.intersectPlane(groundPlane, planeHit)) {
          pt = planeHit.clone();
        }
        if (pt) {
          const cur = measurePtsRef.current;
          if (!cur.a || (cur.a && cur.b)) {
            cur.a = pt;
            cur.b = null;
            updateMeasureBeamVisual(world, cur.a, null);
            setMeasureReadout({ dist3d: 0, distHoriz: 0, deltaY: 0, hasA: true, hasB: false });
          } else {
            cur.b = pt;
            updateMeasureBeamVisual(world, cur.a, cur.b);
            const dist3d = Number(cur.a.distanceTo(cur.b).toFixed(2));
            const distHoriz = Number(Math.hypot(cur.b.x - cur.a.x, cur.b.z - cur.a.z).toFixed(2));
            const deltaY = Number(Math.abs(cur.b.y - cur.a.y).toFixed(2));
            setMeasureReadout({ dist3d, distHoriz, deltaY, hasA: true, hasB: true });
          }
          play3DSoundEffect('measure', soundRef.current);
        }
        return;
      }

      // Click Athlete on Pitch / Court / Gym
      actorRaycaster.setFromCamera(pointerNDC, camera);
      const aHits = actorRaycaster.intersectObjects(world.actorHitMeshes, false);
      if (aHits.length > 0) {
        const aid = aHits[0].object.userData.actorId as string;
        const found =
          world.pitchActors.find((a) => a.id === aid) ||
          world.agilityActors.find((a) => a.id === aid) ||
          (world.gymActor?.id === aid ? world.gymActor : null);
        if (found) {
          setSelectedActor({
            id: found.id,
            name: found.name,
            number: found.number,
            role: found.role,
            team: found.team,
            speedMps: found.currentSpeedMps,
            heartRateBpm: found.heartRateBpm,
          });
          setShowZoneCard(false);
          play3DSoundEffect('click', soundRef.current);
          return;
        }
      }

      // Click Zone Beacon
      beaconRaycaster.setFromCamera(pointerNDC, camera);
      const bHits = beaconRaycaster.intersectObjects(
        world.beaconMeshes.map((b) => b.hitMesh),
        false
      );
      if (bHits.length > 0) {
        const zid = bHits[0].object.userData.zoneId as ComplexZoneId;
        setSelectedActor(null);
        flyToZone(zid, true);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Se suspendió el contexto WebGL temporalmente. Restaurando...');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth || 1024;
      const h = container.clientHeight || 600;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let simTimeSec = 0;
    let lastStamp = performance.now();
    let lastRadarSync = 0;
    const startStamp = lastStamp;
    const lookTargetVec = new THREE.Vector3();
    const actorWorldVec = new THREE.Vector3();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const onVisibilityChange = () => {
      if (!document.hidden) lastStamp = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    function tick(rafNow?: number) {
      if (disposed) return;
      const now = typeof rafNow === 'number' ? rafNow : performance.now();
      if (document.hidden) {
        lastStamp = now;
        if (!isSoftwareGl) frameId = requestAnimationFrame(tick);
        else frameId = window.setTimeout(tick, 120);
        return;
      }
      const delta = Math.min(0.05, Math.max(0.001, (now - lastStamp) / 1000));
      lastStamp = now;
      const clockSec = (now - startStamp) / 1000;
      simTimeSec += delta * simSpeedRef.current;

      if (crowdCheerRef.current > 0) {
        crowdCheerRef.current = Math.max(0, crowdCheerRef.current - delta * 0.45);
      }

      stepComplexWorldAnimations(
        world,
        simTimeSec,
        clockSec,
        simSpeedRef.current,
        explodedMixRef.current,
        pitchDrillRef.current,
        selectedActorIdRef.current,
        crowdCheerRef.current,
        shotCurveRef.current,
        delta
      );

      for (const actor of [...world.pitchActors, ...world.agilityActors, ...(world.gymActor ? [world.gymActor] : [])]) {
        const rig = detailedActors.get(actor.id);
        if (!rig) continue;
        if (actor.kind === 'gym_squat') {
          const sq = (Math.sin(simTimeSec * 2.5) + 1) * 0.5;
          poseFootballHumanoid(rig, 'quieto', 0, 0, clockSec, simTimeSec, delta);
          bendHumanoid(rig, [['LeftUpperLeg', -sq*0.88], ['RightUpperLeg', -sq*0.88],
            ['LeftLowerLeg', sq*1.45], ['RightLowerLeg', sq*1.45], ['Chest', sq*0.24],
            ['LeftUpperArm', -0.5], ['RightUpperArm', -0.5]]);
          rig.root.position.y = -sq*0.34;
        } else {
          poseFootballHumanoid(rig, actor.kind === 'formation' ? 'quieto' : actor.currentSpeedMps > 5.8 ? 'esprintar' : actor.currentSpeedMps > 2.4 ? 'correr' : 'caminar',
            simTimeSec*7 + actor.phaseOffset, simSpeedRef.current > 0 ? actor.currentSpeedMps : 0, clockSec, simTimeSec, delta);
        }
      }
      sprinterRigs.forEach((rig, i) => poseFootballHumanoid(rig, 'esprintar', simTimeSec*10+i, simSpeedRef.current > 0 ? 7.5 : 0, clockSec, simTimeSec, delta));
      if (keeperRig && world.challengeGK.root.visible) poseFootballHumanoid(keeperRig, 'marcar', simTimeSec*5, 2.2, clockSec, simTimeSec, delta);
      swimmerRigs.forEach((rig, i) => {
        poseFootballHumanoid(rig, 'quieto', 0, 0, clockSec, simTimeSec, delta);
        const stroke = simTimeSec*5 + i*1.4;
        bendHumanoid(rig, [['LeftUpperArm', Math.sin(stroke)*1.7-1.2], ['RightUpperArm', -Math.sin(stroke)*1.7-1.2],
          ['LeftUpperLeg', Math.sin(stroke*2)*0.24], ['RightUpperLeg', -Math.sin(stroke*2)*0.24]]);
      });
      for (const { rig, route } of pedestrians) {
        const [ax,az,bx,bz] = pedestrianPaths[route % pedestrianPaths.length];
        const length = Math.hypot(bx-ax,bz-az);
        const cycle = (clockSec*(1.25+(route%3)*0.17)/length + Math.floor(route/pedestrianPaths.length)*0.61) % 2;
        const forward = cycle < 1, t = forward ? cycle : 2-cycle;
        rig.root.position.set(ax+(bx-ax)*t + (route%3-1)*0.65, 0.03, az+(bz-az)*t + (route%3-1)*0.65);
        rig.root.rotation.y = Math.atan2(bx-ax,bz-az) + (forward ? 0 : Math.PI);
        poseFootballHumanoid(rig, 'caminar', clockSec*6+route, 1.8, clockSec, clockSec, delta);
      }

      // Camera Logic
      const walking = modeRef.current === 'primera_persona' || modeRef.current === 'tercera_persona';
      if (!walking) {
        if (followActorRef.current && selectedActorIdRef.current && modeRef.current !== 'desafio') {
          const tracked =
            world.pitchActors.find((a) => a.id === selectedActorIdRef.current) ||
            world.agilityActors.find((a) => a.id === selectedActorIdRef.current) ||
            (world.gymActor?.id === selectedActorIdRef.current ? world.gymActor : null);
          if (tracked) {
            tracked.rig.root.getWorldPosition(actorWorldVec);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, actorWorldVec.x, 5.5, delta);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, actorWorldVec.y + 1.2, 5.5, delta);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, actorWorldVec.z, 5.5, delta);
            camera.position.x = THREE.MathUtils.damp(camera.position.x, actorWorldVec.x - 10, 3.8, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, actorWorldVec.y + 6.5, 3.8, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, actorWorldVec.z + 12, 3.8, delta);
          }
        } else if (droneOrbitRef.current && modeRef.current !== 'desafio') {
          const angle = clockSec * 0.16;
          const dx = Math.cos(angle) * 124;
          const dz = Math.sin(angle) * 112 + 10;
          const dy = 48 + Math.sin(clockSec * 0.35) * 14;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, dx, 2.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, dy, 2.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, dz, 2.5, delta);
          controls.target.set(0, 2, 10);
        } else if (camGoalRef.current.active) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalRef.current.pos.x, 5.2, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalRef.current.pos.y, 5.2, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalRef.current.pos.z, 5.2, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalRef.current.target.x, 5.2, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalRef.current.target.y, 5.2, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalRef.current.target.z, 5.2, delta);
          if (
            camera.position.distanceTo(camGoalRef.current.pos) < 0.2 &&
            controls.target.distanceTo(camGoalRef.current.target) < 0.2
          ) {
            camGoalRef.current.active = false;
          }
        }

        if (modeRef.current === 'desafio') {
          camera.lookAt(controls.target);
        } else {
          controls.update();
        }
      } else {
        // First Person Walkthrough across entire Campus & Boulevard
        const fp = fpStateRef.current;
        const keys = keysRef.current;
        const fwdInput =
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) +
          fp.virtualMove.fwd;
        const rightInput =
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
          fp.virtualMove.right;

        const walkSpeed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.5 : 2.8;
        const sinY = Math.sin(fp.yaw);
        const cosY = Math.cos(fp.yaw);
        const norm = Math.max(1, Math.hypot(fwdInput, rightInput));
        const nextX = THREE.MathUtils.clamp(fp.pos.x + (sinY*fwdInput-cosY*rightInput)*walkSpeed*delta/norm, -225, 225);
        const nextZ = THREE.MathUtils.clamp(fp.pos.z + (cosY*fwdInput+sinY*rightInput)*walkSpeed*delta/norm, -210, 185);
        const blocked = (x: number, z: number) => obstacles.some(b => x > b.min.x-0.35 && x < b.max.x+0.35 && z > b.min.z-0.35 && z < b.max.z+0.35);
        if (!blocked(nextX, fp.pos.z)) fp.pos.x = nextX;
        if (!blocked(fp.pos.x, nextZ)) fp.pos.z = nextZ;

        if (keys.has('Space') && fp.pos.y <= 1.73) {
          fp.velY = 5.4;
        }
        fp.velY -= 14.5 * delta;
        fp.pos.y = Math.max(1.72, fp.pos.y + fp.velY * delta);
        if (fp.pos.y <= 1.72) fp.velY = 0;

        if (modeRef.current === 'tercera_persona') {
          const avatar = explorer.avatar;
          const moving = Math.hypot(fwdInput, rightInput) > 0.01;
          if (avatar) {
            avatar.root.visible = true;
            avatar.root.position.set(fp.pos.x, fp.pos.y - 1.72, fp.pos.z);
            avatar.root.rotation.y = fp.yaw + (moving ? Math.atan2(-rightInput, fwdInput) : 0);
            const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
            poseFootballHumanoid(avatar, moving ? (running ? 'esprintar' : 'caminar') : 'quieto',
              clockSec * (running ? 10 : 6), moving ? (running ? 7 : 2) : 0, clockSec, clockSec, delta);
          }
          const focus = new THREE.Vector3(fp.pos.x, fp.pos.y + 0.25, fp.pos.z);
          const pitch = THREE.MathUtils.clamp(fp.pitch, -0.65, 0.65);
          const desired = new THREE.Vector3(fp.pos.x - sinY * 5.3, fp.pos.y + 1.15 - Math.sin(pitch)*3.5, fp.pos.z - cosY * 5.3);
          const ray = new THREE.Ray(focus, desired.clone().sub(focus).normalize());
          let distance = focus.distanceTo(desired);
          const hit = new THREE.Vector3();
          for (const box of obstacles) {
            const point = ray.intersectBox(box, hit);
            if (point) distance = Math.min(distance, Math.max(0.6, focus.distanceTo(point) - 0.3));
          }
          desired.copy(focus).addScaledVector(ray.direction, distance);
          if (camera.position.distanceTo(desired) > 12) camera.position.copy(desired);
          else camera.position.lerp(desired, 1 - Math.exp(-12 * delta));
          lookTargetVec.set(fp.pos.x + sinY*3, fp.pos.y + 0.2 + Math.sin(pitch)*4, fp.pos.z + cosY*3);
          camera.lookAt(lookTargetVec);
        } else {
        camera.position.copy(fp.pos);
        lookTargetVec.set(
          fp.pos.x + Math.sin(fp.yaw) * Math.cos(fp.pitch) * 6,
          fp.pos.y + Math.sin(fp.pitch) * 6,
          fp.pos.z + Math.cos(fp.yaw) * Math.cos(fp.pitch) * 6
        );
        camera.lookAt(lookTargetVec);
        }
      }
      if (explorer.avatar && (!walking || modeRef.current === 'primera_persona')) explorer.avatar.root.visible = false;
      if (world.poolWaterMaterial.normalMap) {
        world.poolWaterMaterial.normalMap.offset.set(Math.sin(clockSec*0.12)*0.05, clockSec*0.018);
      }

      if (now - lastRadarSync > 180) {
        lastRadarSync = now;
        setRadarCamPos({ x: camera.position.x, z: camera.position.z });
      }

      // Desafío 3D Flight Physics + Wall / Goalkeeper / Target Collisions (STADIUM_Z = -26)
      const flight = challengeFlightRef.current;
      if (flight.active) {
        flight.t += delta;
        const p = Math.min(1, flight.t / flight.duration);
        const ball = world.challengeBall;
        ball.position.lerpVectors(flight.start, flight.end, p);
        ball.position.y =
          THREE.MathUtils.lerp(flight.start.y, flight.end.y, p) + Math.sin(p * Math.PI) * flight.peakY * 0.65;
        ball.position.z += Math.sin(p * Math.PI) * flight.curveZ;
        ball.rotation.x += delta * 18;
        ball.rotation.y += delta * 12;

        if (
          !flight.resolved &&
          Math.abs(ball.position.x - 27.5) < 0.75 &&
          ball.position.y < 1.88 &&
          ball.position.z > -27.9 &&
          ball.position.z < -24.5
        ) {
          flight.resolved = true;
          flight.active = false;
          setChallengeStreak(0);
          setChallengeFeedback('¡Rebotó en la Barrera! Usa Comba o Ángulo');
          play3DSoundEffect('save', soundRef.current);
          window.setTimeout(() => {
            if (!disposed) world.challengeBall.position.set(18, 0.18, -26);
          }, 420);
        }

        if (
          !flight.resolved &&
          ball.position.x > 41.8 &&
          Math.abs(ball.position.z - world.challengeGK.root.position.z) < 0.85 &&
          ball.position.y < 2.1
        ) {
          flight.resolved = true;
          flight.active = false;
          setChallengeStreak(0);
          setChallengeFeedback('¡Atajada del Arquero!');
          play3DSoundEffect('save', soundRef.current);
          window.setTimeout(() => {
            if (!disposed) world.challengeBall.position.set(18, 0.18, -26);
          }, 420);
        }

        if (!flight.resolved) {
          for (let i = 0; i < world.challengeTargets.length; i++) {
            const ct = world.challengeTargets[i];
            if (ball.position.distanceTo(ct.group.position) <= ct.radius) {
              flight.resolved = true;
              const nextStreak = challengeStreakRef.current + 1;
              const ptsEarned = ct.points * nextStreak;
              const nextScore = challengeScoreRef.current + ptsEarned;
              setChallengeStreak(nextStreak);
              setChallengeScore(nextScore);
              setChallengeFeedback(`¡GOLAZO +${ptsEarned} pts! (Racha x${nextStreak})`);
              crowdCheerRef.current = 1.0;
              triggerHitBurst(world, ct.group.position);
              play3DSoundEffect('hit', soundRef.current);

              const prevRec = challengeRecordRef.current;
              const updated: ChallengeRecord = {
                bestScore: Math.max(prevRec.bestScore, nextScore),
                bestStreak: Math.max(prevRec.bestStreak, nextStreak),
                totalHits: prevRec.totalHits + 1,
                lastUpdated: new Date().toISOString(),
              };
              setChallengeRecord(updated);
              saveChallengeRecord(institutionIdRef.current, updated);
              break;
            }
          }
        }

        if (p >= 1) {
          flight.active = false;
          if (!flight.resolved) {
            setChallengeStreak(0);
            setChallengeFeedback('Desviado · Ajusta curva o altura');
          }
          window.setTimeout(() => {
            if (!disposed && !challengeFlightRef.current.active) {
              world.challengeBall.position.set(18, 0.18, -26);
            }
          }, 420);
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      envRT.dispose();
      const avatar = explorer.avatar;
      if (avatar) disposeCityHumanoid(avatar);
      for (const rig of detailedActors.values()) disposeCityHumanoid(rig);
      for (const { rig } of pedestrians) disposeCityHumanoid(rig);
      for (const rig of extras) disposeCityHumanoid(rig);
      crowdState.value?.dispose();
      avatarShadow.dispose();
      disposeComplexWorld(world);
      renderer.dispose();
    };
  }, [
    activeInstitution.crestInitials,
    activeInstitution.id,
    activeInstitution.name,
    activeInstitution.primaryColor,
    activeInstitution.secondaryColor,
    flyToZone,
    launchChallengeShot,
    rosterSeed,
  ]);

  const handleSnapshot = () => {
    const r = rendererRef.current;
    const s = sceneRef.current;
    const c = cameraRef.current;
    if (!r || !s || !c) return;
    r.render(s, c);
    const dataUrl = r.domElement.toDataURL('image/png', 0.94);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `SportPro_Complejo3D_${Date.now()}.png`;
    a.click();
    play3DSoundEffect('click', soundEnabled);
    notify('Captura PNG exportada');
  };

  const handleToggleRecording = () => {
    const r = rendererRef.current;
    if (!r) return;
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      notify('Grabación WebM guardada');
      return;
    }
    try {
      const stream = r.domElement.captureStream(30);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType: mime });
      recordedChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SportPro_Recorrido3D_${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
      };
      rec.start(250);
      mediaRecorderRef.current = rec;
      setIsRecording(true);
      notify('Grabando recorrido 3D en WebM...');
    } catch {
      notify('Grabación WebM no soportada en este navegador');
    }
  };

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const cam = cameraRef.current;
    const ctr = controlsRef.current;
    if (!cam || !ctr) return;
    const cleanName = bookmarkName.trim() || `Vista ${bookmarks.length + 1}`;
    const bm: ExperienciaCameraBookmark = {
      id: `bm_${Date.now()}`,
      name: cleanName,
      position: [
        Number(cam.position.x.toFixed(1)),
        Number(cam.position.y.toFixed(1)),
        Number(cam.position.z.toFixed(1)),
      ],
      target: [
        Number(ctr.target.x.toFixed(1)),
        Number(ctr.target.y.toFixed(1)),
        Number(ctr.target.z.toFixed(1)),
      ],
      lighting: lightingId,
    };
    const next = [bm, ...bookmarks];
    setBookmarks(next);
    saveBookmarks(activeInstitution.id, next);
    setBookmarkName('');
    play3DSoundEffect('click', soundEnabled);
    notify(`Cámara "${cleanName}" guardada`);
  };

  const applyBookmark = (bm: ExperienciaCameraBookmark) => {
    setMode('orbita');
    setDroneOrbit(false);
    setFollowActor(false);
    setLightingId(bm.lighting);
    if (controlsRef.current) controlsRef.current.enabled = true;
    camGoalRef.current = {
      active: true,
      pos: new THREE.Vector3(...bm.position),
      target: new THREE.Vector3(...bm.target),
    };
    play3DSoundEffect('whoosh', soundEnabled);
  };

  const clearMeasure = () => {
    measurePtsRef.current = { a: null, b: null };
    if (worldRef.current) updateMeasureBeamVisual(worldRef.current, null, null);
    setMeasureReadout({ dist3d: 0, distHoriz: 0, deltaY: 0, hasA: false, hasB: false });
  };

  const hoveredZoneInfo = hoveredZoneId
    ? COMPLEX_ZONES.find((z) => z.id === hoveredZoneId) || null
    : null;

  // Map world coordinates [-120..120] X, [-100..120] Z into Mini-Map SVG [0..140] x [0..110]
  const toRadar = (wx: number, wz: number) => ({
    x: THREE.MathUtils.clamp(((wx + 120) / 240) * 140, 4, 136),
    y: THREE.MathUtils.clamp(((wz + 100) / 220) * 110, 4, 106),
  });
  const camDot = toRadar(radarCamPos.x, radarCamPos.z);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-800 bg-[#070b14] text-slate-100 select-none ${
        studioMode ? 'h-[calc(100vh-1.5rem)]' : 'h-[calc(100vh-7.5rem)] min-h-[600px]'
      }`}
    >
      {/* DEDICATED ISOLATED WEBGL CONTAINER */}
      <div ref={mountRef} className="w-full h-full" />

      {/* WEBGL FALLBACK */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#080d18] p-6">
          <div className="max-w-md text-center space-y-3 p-6 rounded-2xl border border-white/10 bg-[#0f172a]">
            <img
              src={tacticalPitchImg}
              alt="Vista previa Complejo Deportivo"
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover rounded-xl opacity-80"
            />
            <h2 className="font-display text-lg font-bold">Entorno 3D en Espera</h2>
            <p className="text-xs text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* TOP COMPACT BAR */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#090d16]/90 border border-white/10">
          <div>
            <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap">
              Experiencia Interactiva 3D
            </h1>
            <p className="text-[11px] text-slate-400 whitespace-nowrap">
              {activeInstitution.name} · {LIGHTING_PRESETS[lightingId].label} · {WEATHER_PRESETS[weatherId].label}
            </p>
          </div>
        </div>

        {/* Exploration Mode Switcher */}
        <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-[#090d16]/90 border border-white/10 overflow-x-auto max-w-full">
          {(
            [
              { id: 'orbita', label: 'Órbita 3D', icon: <Compass className="w-3.5 h-3.5" /> },
              { id: 'primera_persona', label: '1ª Persona', icon: <Footprints className="w-3.5 h-3.5" /> },
              { id: 'tercera_persona', label: '3ª Persona', icon: <UserCheck className="w-3.5 h-3.5" /> },
              { id: 'capas', label: 'Capas', icon: <Layers className="w-3.5 h-3.5" /> },
              { id: 'desafio', label: 'Desafío 3D', icon: <Trophy className="w-3.5 h-3.5" /> },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSelectMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                mode === m.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        {/* Quick Utilities */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (mode === 'desafio' || mode === 'primera_persona' || mode === 'tercera_persona') handleSelectMode('orbita');
              setFollowActor(false);
              setDroneOrbit((v) => !v);
            }}
            title="Vuelo Orbital de Drone [D]"
            className={`px-2.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              droneOrbit
                ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                : 'bg-[#090d16]/90 border-white/10 text-slate-200 hover:border-white/25'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Drone</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMeasureMode((v) => !v);
              if (mode === 'desafio') handleSelectMode('orbita');
              setDockTab('inspector');
              setDockCollapsed(false);
            }}
            title="Medidor Láser 3D [M]"
            className={`px-2.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              measureMode
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                : 'bg-[#090d16]/90 border-white/10 text-slate-200 hover:border-white/25'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Medir</span>
          </button>

          <button
            type="button"
            onClick={handleSnapshot}
            title="Captura PNG"
            className="px-2.5 py-2 rounded-xl bg-[#090d16]/90 border border-white/10 hover:border-white/25 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden md:inline">PNG</span>
          </button>

          <button
            type="button"
            onClick={handleToggleRecording}
            title="Grabar WebM"
            className={`px-2.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              isRecording
                ? 'bg-red-600 border-red-400 text-white font-semibold'
                : 'bg-[#090d16]/90 border-white/10 text-slate-200 hover:border-white/25'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isRecording ? 'Detener' : 'Grabar'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'Silenciar efectos' : 'Activar efectos'}
            className="p-2 rounded-xl bg-[#090d16]/90 border border-white/10 hover:border-white/25 text-slate-200 cursor-pointer shrink-0"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => setShowHelpModal((v) => !v)}
            title="Atajos y Guía [?]"
            className="p-2 rounded-xl bg-[#090d16]/90 border border-white/10 hover:border-white/25 text-slate-200 cursor-pointer shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-300" />
          </button>

          <button
            type="button"
            onClick={() => setStudioMode(!studioMode)}
            title={studioMode ? 'Salir Modo Estudio' : 'Expandir Modo Estudio'}
            className="px-2.5 py-2 rounded-xl bg-[#090d16]/90 border border-white/10 hover:border-white/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            {studioMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{studioMode ? 'Salir' : 'Estudio'}</span>
          </button>
        </div>
      </div>

      {/* HOVER ZONE TOOLTIP */}
      {hoveredZoneInfo && !showZoneCard && mode !== 'desafio' && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-3 py-1.5 rounded-lg bg-[#090d16]/95 border border-white/15 text-xs flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: hoveredZoneInfo.accentColor }}
          />
          <span className="font-semibold text-white">{hoveredZoneInfo.name}</span>
          <span className="text-slate-400">· Clic para explorar</span>
        </div>
      )}

      {/* TRANSIENT STATUS NOTICE */}
      {statusNotice && (
        <div className="absolute top-16 right-4 z-20 pointer-events-none px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs">
          {statusNotice}
        </div>
      )}

      {/* SELECTED ATHLETE 3D INSPECTOR CARD (Click any athlete on the pitch!) */}
      {selectedActor && mode !== 'desafio' && (
        <div className="absolute top-20 left-3 z-20 w-72 rounded-2xl bg-[#090d16]/95 border border-sky-500/40 p-4 space-y-3 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono text-sky-400">
                DORSAL #{selectedActor.number} · {selectedActor.role}
              </p>
              <h2 className="font-display text-base font-bold text-white mt-0.5">{selectedActor.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedActor(null);
                setFollowActor(false);
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs bg-slate-900/90 rounded-xl p-2.5 border border-white/10">
            <div>
              <p className="text-[10px] text-slate-400">Velocidad Actual</p>
              <p className="font-mono font-bold text-emerald-400 tabular-nums">
                {simSpeed === 0 ? '0.0' : (selectedActor.speedMps * simSpeed).toFixed(1)} m/s
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Frecuencia Est.</p>
              <p className="font-mono font-bold text-amber-400 tabular-nums">
                {selectedActor.heartRateBpm} LPM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('orbita');
                setDroneOrbit(false);
                setFollowActor((v) => !v);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                followActor
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{followActor ? 'Siguiendo Jugador' : 'Seguir Cámara'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('progreso_360')}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
            >
              Ficha 360°
            </button>
          </div>
        </div>
      )}

      {/* COMPACT ZONE INSPECTOR POPOVER */}
      {showZoneCard && !selectedActor && mode !== 'desafio' && (
        <div className="absolute top-20 left-3 z-20 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#090d16]/95 border border-white/15 p-4 space-y-3 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono text-slate-400">
                {activeZone.areaLabel} · {activeZone.dimensionsLabel}
              </p>
              <h2 className="font-display text-base font-bold text-white mt-0.5">{activeZone.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowZoneCard(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{activeZone.description}</p>

          <div className="space-y-1 text-xs">
            <p className="text-[11px] font-semibold text-slate-400">
              Equipamiento & Capacidad ({activeZone.capacityLabel})
            </p>
            <ul className="space-y-1 text-slate-200">
              {activeZone.equipment.map((eq) => (
                <li key={eq} className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">·</span>
                  <span>{eq}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => navigateTo(activeZone.linkedModuleId)}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap truncate"
            >
              {activeZone.linkedActionLabel}
            </button>
            <button
              type="button"
              onClick={() => navigateTo(activeZone.secondaryModuleId)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-xs cursor-pointer whitespace-nowrap truncate"
            >
              {activeZone.secondaryActionLabel}
            </button>
          </div>
        </div>
      )}

      {/* INTERACTIVE 2D RADAR MINI-MAP (Bottom Right, Clickable Zones) */}
      {showMiniMap && mode !== 'desafio' && !dockCollapsed && (
        <div className="hidden lg:block absolute bottom-32 right-3 z-20 rounded-2xl bg-[#090d16]/92 border border-white/15 p-2.5 w-48">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1.5">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-400" />
              RADAR CIUDAD 3D
            </span>
            <button
              type="button"
              onClick={() => setShowMiniMap(false)}
              className="text-slate-500 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
          <svg viewBox="0 0 140 110" className="w-full h-auto rounded-lg bg-[#0d141d] border border-white/10">
            {/* Ring Boulevard Road */}
            <rect x="6" y="6" width="128" height="98" fill="none" stroke="#475569" strokeWidth="3.5" strokeDasharray="3 2" />
            {/* Tennis & Padel West */}
            <rect x="13" y="20" width="14" height="30" fill="#1e3a8a" stroke="#C68A32" strokeWidth="0.7" />
            {/* Main Stadium Pitch */}
            <rect x="33" y="18" width="60" height="35" fill="#153e24" stroke="#4CA98A" strokeWidth="0.8" />
            <line x1="63" y1="18" x2="63" y2="53" stroke="#4CA98A" strokeOpacity="0.45" strokeWidth="0.6" />
            {/* Open-Air Swimming Pools East */}
            <rect x="103" y="18" width="20" height="25" fill="#164E63" stroke="#469EB2" strokeWidth="0.8" />
            {/* Medical Wing */}
            <rect x="105" y="48" width="16" height="14" fill="#3b1623" stroke="#C83246" strokeWidth="0.7" />
            {/* Basket & Voley */}
            <rect x="15" y="72" width="22" height="16" fill="#1e3a5f" stroke="#5A9BE2" strokeWidth="0.7" />
            {/* Rugby / Handball */}
            <rect x="42" y="72" width="26" height="16" fill="#14532d" stroke="#2E8B6D" strokeWidth="0.7" />
            {/* Gym VBT */}
            <rect x="74" y="72" width="22" height="16" fill="#3f2c12" stroke="#C68A32" strokeWidth="0.7" />
            {/* Skate & Heliport */}
            <rect x="102" y="72" width="22" height="16" fill="#312e81" stroke="#907ED5" strokeWidth="0.7" />
            {/* Athletics Track */}
            <rect x="15" y="92" width="108" height="6" fill="#6E1E2E" stroke="#DB6D7F" strokeWidth="0.5" />

            {/* Clickable Zone Pins */}
            {COMPLEX_ZONES.filter((z) => z.id !== 'general').map((z) => {
              const pt = toRadar(z.cameraTarget[0], z.cameraTarget[2]);
              return (
                <circle
                  key={z.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={selectedZoneId === z.id ? 4.0 : 2.8}
                  fill={z.accentColor}
                  stroke="#090d16"
                  strokeWidth="1"
                  className="cursor-pointer"
                  onClick={() => flyToZone(z.id, true)}
                />
              );
            })}

            {/* Live Camera Position Dot */}
            <circle cx={camDot.x} cy={camDot.y} r="3.4" fill="#ffffff" stroke="#2E8B6D" strokeWidth="1.5" />
          </svg>
        </div>
      )}

      {/* FIRST-PERSON ON-SCREEN CONTROLS */}
      {(mode === 'primera_persona' || mode === 'tercera_persona') && (
        <div className="absolute bottom-28 left-4 z-20 flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-[#090d16]/90 border border-white/15">
          <button
            type="button"
            onPointerDown={() => {
              fpStateRef.current.virtualMove.fwd = 1;
            }}
            onPointerUp={() => {
              fpStateRef.current.virtualMove.fwd = 0;
            }}
            onPointerLeave={() => {
              fpStateRef.current.virtualMove.fwd = 0;
            }}
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
          >
            W
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onPointerDown={() => {
                fpStateRef.current.virtualMove.right = -1;
              }}
              onPointerUp={() => {
                fpStateRef.current.virtualMove.right = 0;
              }}
              onPointerLeave={() => {
                fpStateRef.current.virtualMove.right = 0;
              }}
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              A
            </button>
            <button
              type="button"
              onPointerDown={() => {
                fpStateRef.current.virtualMove.fwd = -1;
              }}
              onPointerUp={() => {
                fpStateRef.current.virtualMove.fwd = 0;
              }}
              onPointerLeave={() => {
                fpStateRef.current.virtualMove.fwd = 0;
              }}
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              S
            </button>
            <button
              type="button"
              onPointerDown={() => {
                fpStateRef.current.virtualMove.right = 1;
              }}
              onPointerUp={() => {
                fpStateRef.current.virtualMove.right = 0;
              }}
              onPointerLeave={() => {
                fpStateRef.current.virtualMove.right = 0;
              }}
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              D
            </button>
          </div>
          <p className="text-[10px] text-slate-400 pt-0.5">Arrastra en escena para mirar</p>
        </div>
      )}

      {/* DESAFÍO 3D SCOREBOARD */}
      {mode === 'desafio' && (
        <div className="absolute top-20 right-4 z-20 w-72 rounded-2xl bg-[#090d16]/95 border border-white/15 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-amber-400" />
              <span>Desafío Tiro Libre 3D</span>
            </h3>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Récord {challengeRecord.bestScore}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-slate-900/90 rounded-xl p-2 border border-white/10">
            <div>
              <p className="text-[10px] text-slate-400">Puntos</p>
              <p className="font-mono text-base font-bold text-emerald-400 tabular-nums">{challengeScore}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Racha</p>
              <p className="font-mono text-base font-bold text-amber-400 tabular-nums">x{challengeStreak}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Tiros</p>
              <p className="font-mono text-base font-bold text-slate-200 tabular-nums">{challengeShots}</p>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="text-[11px] text-slate-400">Efecto (Salta barrera y arquero)</p>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'raso', label: 'Raso' },
                  { id: 'comba', label: 'Comba' },
                  { id: 'angulo', label: 'Ángulo' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setShotCurve(c.id)}
                  className={`py-1.5 rounded-lg font-semibold cursor-pointer ${
                    shotCurve === c.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={launchChallengeShot}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Patear al Blanco (Clic o Espacio)
          </button>

          {challengeFeedback && (
            <p className="text-xs font-semibold text-center text-amber-300">{challengeFeedback}</p>
          )}
        </div>
      )}

      {/* COLLAPSIBLE UNIFIED BOTTOM CONTROL DOCK */}
      <div
        className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-2.25rem)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center mb-1">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="px-3.5 py-1 rounded-t-xl bg-[#090d16]/95 border border-b-0 border-white/15 text-[11px] font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Mostrar Controles [H]' : 'Ocultar HUD [H]'}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#090d16]/95 border border-white/15 p-3 space-y-2.5 shadow-2xl">
          {/* Dock Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl">
              {(
                [
                  { id: 'zonas', label: 'Zonas & Cámaras' },
                  { id: 'ambiente', label: 'Campo, Clima & Capas' },
                  { id: 'inspector', label: 'Ficha & Medición' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDockTab(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    dockTab === t.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    const idx = (tourIndex - 1 + COMPLEX_ZONES.length) % COMPLEX_ZONES.length;
                    setTourIndex(idx);
                    flyToZone(COMPLEX_ZONES[idx].id, true);
                  }}
                  title="Zona anterior"
                  className="p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTourActive((v) => !v)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    tourActive ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {tourActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{tourActive ? 'Pausar Tour' : 'Tour Guiado'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = (tourIndex + 1) % COMPLEX_ZONES.length;
                    setTourIndex(idx);
                    flyToZone(COMPLEX_ZONES[idx].id, true);
                  }}
                  title="Siguiente zona"
                  className="p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-white/10">
                <span className="text-[11px] text-slate-400 mr-1">Sim</span>
                {[0, 0.5, 1, 1.5].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSimSpeed(sp)}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums cursor-pointer ${
                      simSpeed === sp ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sp === 0 ? '0x' : `${sp}x`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => flyToZone('general', false)}
                title="Restablecer Cámara [R]"
                className="p-1.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* TAB 1: ZONAS & CÁMARAS */}
          {dockTab === 'zonas' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                {COMPLEX_ZONES.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => flyToZone(z.id, z.id !== 'general')}
                    className={`px-2 py-1.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selectedZoneId === z.id
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <p className="text-[11px] font-semibold truncate">{z.name}</p>
                    <p className="text-[10px] text-slate-400 truncate mt-0.5">{z.dimensionsLabel}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <form onSubmit={handleSaveBookmark} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={bookmarkName}
                    onChange={(e) => setBookmarkName(e.target.value)}
                    placeholder="Nombre vista (ej. Córner)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-slate-200 placeholder:text-slate-500 w-44"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Guardar Vista</span>
                  </button>
                </form>

                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="inline-flex items-center rounded-lg bg-slate-900 border border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => applyBookmark(bm)}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:text-white cursor-pointer"
                    >
                      {bm.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = bookmarks.filter((x) => x.id !== bm.id);
                        setBookmarks(next);
                        saveBookmarks(activeInstitution.id, next);
                      }}
                      className="px-1.5 py-1 text-slate-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: CAMPO, CLIMA & CAPAS */}
          {dockTab === 'ambiente' && (
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                {/* Lighting Time-of-Day */}
                <div className="md:col-span-6 flex flex-wrap items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-amber-400 mr-1" />
                  {(Object.values(LIGHTING_PRESETS) as Array<(typeof LIGHTING_PRESETS)[LightingPresetId]>).map(
                    (lp) => (
                      <button
                        key={lp.id}
                        type="button"
                        onClick={() => setLightingId(lp.id)}
                        className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer whitespace-nowrap ${
                          lightingId === lp.id
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {lp.label}
                      </button>
                    )
                  )}
                </div>

                {/* Weather Presets */}
                <div className="md:col-span-6 flex flex-wrap items-center gap-1 md:justify-end">
                  <CloudRain className="w-3.5 h-3.5 text-sky-400 mr-1" />
                  {(Object.values(WEATHER_PRESETS) as Array<(typeof WEATHER_PRESETS)[WeatherPresetId]>).map(
                    (wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => setWeatherId(wp.id)}
                        className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer whitespace-nowrap ${
                          weatherId === wp.id
                            ? 'bg-sky-400 text-slate-950 font-semibold'
                            : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {wp.label}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                {/* Live Tactical Pitch Formation Switcher */}
                <div className="md:col-span-5 flex flex-wrap items-center gap-1">
                  <span className="text-[11px] text-slate-400 mr-1">Campo:</span>
                  {PITCH_DRILLS.map((dr) => (
                    <button
                      key={dr.id}
                      type="button"
                      onClick={() => setPitchDrill(dr.id)}
                      className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer whitespace-nowrap ${
                        pitchDrill === dr.id
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'bg-slate-900 border border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      {dr.label}
                    </button>
                  ))}
                </div>

                {/* Exploded Layers Slider */}
                <div className="md:col-span-3 flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-white/10">
                  <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="whitespace-nowrap text-slate-300">Despiece</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={explodedPct}
                    onChange={(e) => setExplodedPct(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] tabular-nums w-9 text-right">{explodedPct}%</span>
                </div>

                {/* Layer Toggles */}
                <div className="md:col-span-4 flex flex-wrap items-center gap-1 justify-end">
                  {[
                    { label: 'Grilla', active: showGrid, toggle: () => setShowGrid((v) => !v) },
                    { label: 'Tercios', active: showTacticalZones, toggle: () => setShowTacticalZones((v) => !v) },
                    { label: 'Pases', active: showPassLines, toggle: () => setShowPassLines((v) => !v) },
                    { label: 'DEA', active: showSafetyOverlay, toggle: () => setShowSafetyOverlay((v) => !v) },
                    { label: 'Árboles', active: showTrees, toggle: () => setShowTrees((v) => !v) },
                    { label: 'Radar', active: showMiniMap, toggle: () => setShowMiniMap((v) => !v) },
                  ].map((ov) => (
                    <button
                      key={ov.label}
                      type="button"
                      onClick={ov.toggle}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        ov.active
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ov.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INSPECTOR & MEDICIÓN */}
          {dockTab === 'inspector' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-center">
              <div className="md:col-span-7 flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2 rounded-xl border border-white/10">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    {activeZone.name} · <span className="text-emerald-400">{activeZone.capacityLabel}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    Haz clic sobre cualquier jugador en la cancha para inspeccionarlo o seguirlo en 3D.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigateTo(activeZone.linkedModuleId)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {activeZone.linkedActionLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowZoneCard((v) => !v)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ficha</span>
                  </button>
                </div>
              </div>

              <div className="md:col-span-5 flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2 rounded-xl border border-white/10">
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <p className="font-mono font-bold text-white tabular-nums">
                      {measureReadout.hasB
                        ? `${measureReadout.dist3d} m`
                        : measureReadout.hasA
                        ? 'Marca punto B'
                        : 'Medidor 3D'}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400 tabular-nums">
                      Horiz {measureReadout.distHoriz}m · ΔY {measureReadout.deltaY}m
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMeasureMode((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap ${
                      measureMode ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    {measureMode ? 'Midiendo...' : 'Activar'}
                  </button>
                  {(measureReadout.hasA || measureReadout.hasB) && (
                    <button
                      type="button"
                      onClick={clearMeasure}
                      className="px-2 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-red-400 cursor-pointer"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KEYBOARD SHORTCUTS & INTERACTION GUIDE MODAL */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1422] p-5 space-y-3 text-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Guía & Atajos Experiencia 3D</h3>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['Clic en Jugador / Baliza', 'Inspecciona atleta en 3D (cono de visión + seguir cámara) o abre ficha de zona'],
                ['1 – 8', 'Vuela al instante a cualquiera de las 8 zonas (Estadio, Piletas, Tenis/Pádel, Polideportivo, Gimnasio, Médico, Ciudad)'],
                ['D', 'Activa/desactiva el vuelo orbital cinemático de Drone'],
                ['M', 'Activa el Medidor Láser 3D en metros entre 2 clics'],
                ['W A S D / Flechas', 'Camina por el complejo en modo 1ª Persona (+ Shift para correr)'],
                ['H', 'Oculta o muestra el panel inferior de controles (Modo Cine)'],
                ['R', 'Restablece la cámara panorámica general'],
                ['Espacio (en Desafío)', 'Ejecuta el tiro libre con efecto hacia el blanco'],
              ].map(([k, desc]) => (
                <div key={k} className="flex items-start justify-between gap-3 py-1 border-b border-white/10">
                  <span className="font-mono font-bold text-emerald-400 whitespace-nowrap">{k}</span>
                  <span className="text-slate-300 text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
