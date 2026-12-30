import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Box,
  CalendarDays,
  Camera,
  CheckCircle2,
  Compass,
  DoorOpen,
  Footprints,
  Layers,
  MapPin,
  Moon,
  Navigation,
  Plus,
  Save,
  Settings2,
  Sliders,
  Sun,
  Sunrise,
  Upload,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  FacilityAssetRecord,
  FacilityAssetType,
  FacilityLayoutConfig,
  FacilityRecord,
  FacilityReservationRecord,
  RenderQualityPreset,
  TimeOfDayPreset,
} from '../../../types/facilitiesPro';
import {
  ATHLETE_OUTFITS,
  AthleteOutfitPreset,
  AthleteRigController,
  createAthleteCharacterRig,
} from '../../../lib/facilities3DCharacter';
import {
  BuiltComplexWorld,
  DoorRuntime,
  WallColliderBox,
  buildFacilitiesComplexWorld,
  findWalkPathXZ,
} from '../../../lib/facilities3DWorldBuilder';
import { syncLocation2DFrom3D } from '../../../lib/facilitiesProStore';
import { cloudFileObjectUrl, uploadCloudFile } from '../../../lib/cloudFiles';

export type CameraViewMode = 'third' | 'first' | 'panoramic' | 'cinematic';

interface Facilities3DExplorerProps {
  institutionName: string;
  facilities: FacilityRecord[];
  assets: FacilityAssetRecord[];
  reservations: FacilityReservationRecord[];
  layout: FacilityLayoutConfig;
  initialFocusFacilityId: string | null;
  canEdit: boolean;
  editorOpen: boolean;
  settingsOpen: boolean;
  onToggleSettings: (open: boolean) => void;
  onSelectFacility: (id: string | null) => void;
  onBackTo2D: (activeFacilityId: string | null) => void;
  onOpenCalendarFor: (facilityId: string) => void;
  onOpenMaintenanceFor: (facilityId: string) => void;
  onUpdateFacilities: (next: FacilityRecord[]) => void;
  onUpdateAssets: (next: FacilityAssetRecord[]) => void;
  onUpdateLayout: (next: FacilityLayoutConfig) => void;
  onSaveSnapshot?: () => void;
}

const GRAVITY = -22;
const JUMP_VELOCITY = 7.6;
const WALK_SPEED = 4.5;
const RUN_SPEED = 8.4;
const AVATAR_RADIUS = 0.44;

function resolveCircleAABBCollisions(
  x: number,
  z: number,
  y: number,
  colliders: WallColliderBox[]
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxY <= y + 0.25 || c.minY > y + 1.8) continue;
    const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < AVATAR_RADIUS * AVATAR_RADIUS) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = AVATAR_RADIUS - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Inside box: push out shortest axis
        const toLeft = Math.abs(rx - c.minX);
        const toRight = Math.abs(c.maxX - rx);
        const toTop = Math.abs(rz - c.minZ);
        const toBot = Math.abs(c.maxZ - rz);
        const m = Math.min(toLeft, toRight, toTop, toBot);
        if (m === toLeft) rx = c.minX - AVATAR_RADIUS;
        else if (m === toRight) rx = c.maxX + AVATAR_RADIUS;
        else if (m === toTop) rz = c.minZ - AVATAR_RADIUS;
        else rz = c.maxZ + AVATAR_RADIUS;
      }
    }
  }
  return { x: rx, z: rz };
}

function intersectRayColliders(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  colliders: WallColliderBox[]
): number {
  let closest = maxDist;
  const invDx = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
  const invDy = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
  const invDz = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxY <= 0) continue;
    const t1 = (c.minX - ox) * invDx;
    const t2 = (c.maxX - ox) * invDx;
    const t3 = (c.minY - oy) * invDy;
    const t4 = (c.maxY - oy) * invDy;
    const t5 = (c.minZ - oz) * invDz;
    const t6 = (c.maxZ - oz) * invDz;

    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
    if (tmax >= 0 && tmin <= tmax && tmin > 0.65 && tmin < closest) {
      closest = tmin;
    }
  }
  return closest;
}

export const Facilities3DExplorer: React.FC<Facilities3DExplorerProps> = ({
  institutionName,
  facilities,
  assets,
  reservations,
  layout,
  initialFocusFacilityId,
  canEdit,
  editorOpen,
  settingsOpen,
  onToggleSettings,
  onSelectFacility,
  onBackTo2D,
  onOpenCalendarFor,
  onOpenMaintenanceFor,
  onUpdateFacilities,
  onUpdateAssets,
  onUpdateLayout,
  onSaveSnapshot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Live mutable refs read inside animation frame (avoid tearing down WebGL on minor UI toggles)
  const worldRef = useRef<BuiltComplexWorld | null>(null);
  const rigRef = useRef<AthleteRigController | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomEnabledRef = useRef(true);
  const exposureRef = useRef(1.12);
  const qualityRef = useRef<RenderQualityPreset>(layout.environment3D.quality);

  // Player state refs
  const playerPosRef = useRef(
    new THREE.Vector3(
      layout.environment3D.spawnPoint.x,
      0,
      layout.environment3D.spawnPoint.z
    )
  );
  const playerVelYRef = useRef(0);
  const groundedRef = useRef(true);
  const playerYawRef = useRef(initialFocusFacilityId ? 0 : Math.PI / 2 - 0.14); // Character facing East along promenade
  const camYawRef = useRef(initialFocusFacilityId ? 0 : -Math.PI / 2 + 0.14); // Camera trailing West looking East
  const camPitchRef = useRef(initialFocusFacilityId ? 0.32 : 0.22); // Eye-level architectural perspective
  const camDistRef = useRef(6.2);
  const camModeRef = useRef<CameraViewMode>('third');
  const keysRef = useRef<Record<string, boolean>>({});
  const joystickRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const mobileRunRef = useRef(false);
  const interactTriggerRef = useRef(false);
  const autoPathRef = useRef<Array<{ x: number; z: number }>>([]);

  // Lightweight React UI state updated at throttled ~12Hz or on user action
  const [camMode, setCamMode] = useState<CameraViewMode>('third');
  const [outfit, setOutfit] = useState<AthleteOutfitPreset>('sportpro_pro');
  const [nearbyFacility, setNearbyFacility] = useState<FacilityRecord | null>(null);
  const [nearbyDoor, setNearbyDoor] = useState<{
    id: string;
    label: string;
    isOpen: boolean;
    facilityName: string;
  } | null>(null);
  const [insideFacility, setInsideFacility] = useState<FacilityRecord | null>(null);
  const [playerHud, setPlayerHud] = useState({ x: 0, z: 0, yaw: 0 });
  const [nearbyDrawerOpen, setNearbyDrawerOpen] = useState(false);
  const [inspectModalFacId, setInspectModalFacId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [selectedEditorFacId, setSelectedEditorFacId] = useState<string>(
    initialFocusFacilityId || facilities[0]?.id || ''
  );
  const [customAssetType, setCustomAssetType] = useState<FacilityAssetType>('torre_luz');
  const [customGlbUrlInput, setCustomGlbUrlInput] = useState('');
  const [bloomEnabled, setBloomEnabled] = useState(true);
  const [exposure, setExposure] = useState(1.12);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => setStatusToast((c) => (c === msg ? null : c)), 2800);
  };

  // Sync camera mode ref
  const changeCamMode = (m: CameraViewMode) => {
    camModeRef.current = m;
    setCamMode(m);
    if (m === 'first') camDistRef.current = 0.05;
    else if (m === 'third') camDistRef.current = 5.6;
    else if (m === 'panoramic') {
      camDistRef.current = 52;
      camPitchRef.current = 0.72;
    } else if (m === 'cinematic') {
      camDistRef.current = 11;
      camPitchRef.current = 0.28;
    }
  };

  // Teleport / focus when entering 3D from 2D "Ir en 3D"
  useEffect(() => {
    if (!initialFocusFacilityId) return;
    const target = facilities.find((f) => f.id === initialFocusFacilityId);
    if (!target) return;
    setSelectedEditorFacId(target.id);
    const bounds = worldRef.current?.facilityBounds.find((b) => b.facility.id === target.id);
    const ex = bounds ? bounds.entryX : target.location3D.x;
    const ez = bounds ? bounds.entryZ : target.location3D.z + target.location2D.height / 2 + 2.5;
    playerPosRef.current.set(ex, 0, ez);
    // Face toward the facility center
    const yaw = Math.atan2(target.location3D.x - ex, target.location3D.z - ez);
    playerYawRef.current = yaw;
    camYawRef.current = yaw + Math.PI;
    worldRef.current?.setSelectedFacility(target.id);
  }, [initialFocusFacilityId, facilities]);

  // Apply TimeOfDay dynamically without rebuilding scene
  useEffect(() => {
    worldRef.current?.setTimeOfDay(layout.environment3D.timeOfDay);
  }, [layout.environment3D.timeOfDay]);

  // Apply Outfit dynamically
  useEffect(() => {
    rigRef.current?.setOutfit(outfit);
  }, [outfit]);

  // Sync bloom & exposure refs
  useEffect(() => {
    bloomEnabledRef.current = bloomEnabled;
  }, [bloomEnabled]);

  useEffect(() => {
    exposureRef.current = exposure;
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = exposure;
    }
  }, [exposure]);

  // Apply Quality pixel ratio dynamically
  useEffect(() => {
    const renderer = rendererRef.current;
    qualityRef.current = layout.environment3D.quality;
    if (!renderer) return;
    const q = layout.environment3D.quality;
    const dpr = window.devicePixelRatio || 1;
    const targetPr =
      q === 'ultra' ? Math.min(2, dpr) : q === 'alta' ? Math.min(1.5, dpr) : q === 'media' ? 1 : 0.75;
    renderer.setPixelRatio(targetPr);
    composerRef.current?.setPixelRatio(targetPr);
  }, [layout.environment3D.quality]);

  // Core Three.js WebGL Engine + World Builder + Physics + Character Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: layout.environment3D.quality !== 'baja',
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Tu navegador no pudo inicializar el contexto WebGL 3D.');
      return;
    }
    rendererRef.current = renderer;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposureRef.current;
    container.appendChild(renderer.domElement);

    // Detect software GL fallback (SwiftShader / llvmpipe) to prevent GPU lockups
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const glRendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(glRendererStr);

    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const dpr = window.devicePixelRatio || 1;
    const q = layout.environment3D.quality;
    const pixelRatio = isSoftwareGl
      ? 1
      : q === 'ultra'
      ? Math.min(2, dpr)
      : q === 'alta'
      ? Math.min(1.5, dpr)
      : q === 'baja'
      ? 0.75
      : Math.min(1.5, dpr);
    renderer.setPixelRatio(pixelRatio);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b1120, 0.0021);

    // Procedural PBR Image-Based Lighting via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.15, 700);

    // Build synchronized complex world
    const world = buildFacilitiesComplexWorld({
      facilities,
      assets,
      layout,
      anisotropy: maxAniso,
    });
    worldRef.current = world;
    scene.add(world.root);

    // Build detailed anatomical athlete rig
    const rig = createAthleteCharacterRig(outfit, maxAniso);
    rigRef.current = rig;
    if (layout.environment3D.customAvatarModelPath) {
      void cloudFileObjectUrl(layout.environment3D.customAvatarModelPath)
        .then((url) => rig.loadCustomGlb(url))
        .catch(() => showToast('No se pudo recuperar el avatar 3D guardado en la nube.'));
    }
    rig.group.position.copy(playerPosRef.current);
    scene.add(rig.group);

    // Hardware Post-Processing Pipeline (skipped on software WebGL to prevent lockups)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.25,
        0.44,
        0.88
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      composerRef.current = composer;
      renderer.compile(scene, camera);
    }

    // Pointer Look & Click Raycaster (pre-allocated scratch objects)
    let isDraggingLook = false;
    let pointerDownMoved = false;
    let lastPx = 0;
    let lastPy = 0;
    const raycaster = new THREE.Raycaster();
    const clickNdc = new THREE.Vector2();
    const clickMeshes = world.clickTargets.map((t) => t.mesh);

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      isDraggingLook = true;
      pointerDownMoved = false;
      lastPx = e.clientX;
      lastPy = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingLook) return;
      const dx = e.clientX - lastPx;
      const dy = e.clientY - lastPy;
      if (Math.abs(dx) + Math.abs(dy) > 3) pointerDownMoved = true;
      lastPx = e.clientX;
      lastPy = e.clientY;
      camYawRef.current -= dx * 0.0055;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.0045, -0.25, 1.15);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingLook && !pointerDownMoved) {
        // Click select facility or toggle door
        const rect = renderer.domElement.getBoundingClientRect();
        clickNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(clickNdc, camera);
        const hits = raycaster.intersectObjects(clickMeshes, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          let matched: { facilityId: string; doorId?: string } | undefined;
          while (obj && !matched) {
            matched = world.clickTargets.find((t) => t.mesh === obj);
            obj = obj.parent;
          }
          if (matched) {
            if (matched.doorId) {
              const opened = world.toggleDoor(matched.doorId);
              showToast(opened ? 'Puerta abierta' : 'Puerta cerrada');
            }
            onSelectFacility(matched.facilityId);
            setSelectedEditorFacId(matched.facilityId);
            world.setSelectedFacility(matched.facilityId);
          }
        }
      }
      isDraggingLook = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.006, 0.05, 42);
      if (camDistRef.current < 0.7 && camModeRef.current !== 'first') {
        camModeRef.current = 'first';
        setCamMode('first');
      } else if (camDistRef.current >= 0.7 && camModeRef.current === 'first') {
        camModeRef.current = 'third';
        setCamMode('third');
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Se perdió la conexión WebGL GPU. Recargá el modo 3D para restaurar.');
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      bloomPass?.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    };
    window.addEventListener('resize', onResize);

    // Keyboard controls
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      keysRef.current[e.code] = true;
      if (e.code === 'Space' && groundedRef.current) {
        playerVelYRef.current = JUMP_VELOCITY;
        groundedRef.current = false;
      }
      if (e.code === 'KeyE') {
        interactTriggerRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let disposed = false;
    let rafId = 0;
    let swTimerId = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let hudTimer = 0;
    let emaDtMs = 6.94;
    let adaptiveBloomAllowed = true;
    let currentAdaptiveDpr = pixelRatio;

    // Pre-allocated scratch vectors (zero per-frame GC churn at 144Hz+)
    const targetHead = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const camDir = new THREE.Vector3();

    const onVisibilityChange = () => {
      if (!document.hidden) {
        prevTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const stepAndRender = (now: number) => {
      if (document.hidden) {
        prevTime = now;
        return;
      }

      const rawDtMs = now - prevTime;
      const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
      prevTime = now;
      elapsed += dt;
      hudTimer += dt;

      if (!isSoftwareGl && qualityRef.current === 'auto' && rawDtMs > 0.5 && rawDtMs < 100) {
        emaDtMs = emaDtMs * 0.94 + rawDtMs * 0.06;
        if (emaDtMs > 11.5 && adaptiveBloomAllowed) {
          adaptiveBloomAllowed = false;
        } else if (emaDtMs < 7.2 && !adaptiveBloomAllowed) {
          adaptiveBloomAllowed = true;
        }
        const targetDpr = emaDtMs > 13.5 ? 1 : pixelRatio;
        if (Math.abs(targetDpr - currentAdaptiveDpr) > 0.1) {
          currentAdaptiveDpr = targetDpr;
          renderer.setPixelRatio(targetDpr);
          composer?.setPixelRatio(targetDpr);
        }
      }

      // 1. Movement input (Keyboard WASD/Arrows + Mobile Joystick + Auto-Navigation Path)
      const k = keysRef.current;
      let moveForward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      let moveRight = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);

      if (Math.abs(joystickRef.current.dx) > 0.08 || Math.abs(joystickRef.current.dy) > 0.08) {
        moveRight += joystickRef.current.dx;
        moveForward += -joystickRef.current.dy;
      }

      const manualInput = Math.hypot(moveForward, moveRight) > 0.05;
      if (manualInput) {
        autoPathRef.current = []; // Cancel minimap auto-walk when player presses controls
      }

      let horizSpeed = 0;
      const isRunning = Boolean(k.ShiftLeft || k.ShiftRight || mobileRunRef.current);
      const targetSpeed = isRunning ? RUN_SPEED : WALK_SPEED;
      let turningRate = 0;

      if (manualInput) {
        const inputAngle = Math.atan2(moveRight, moveForward);
        const forwardYaw = camYawRef.current + Math.PI;
        const desiredYaw =
          camModeRef.current === 'first'
            ? forwardYaw + inputAngle * 0.65
            : forwardYaw - inputAngle;

        let diff = desiredYaw - playerYawRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        turningRate = diff / Math.max(dt, 0.006);
        playerYawRef.current += diff * (1 - Math.exp(-12 * dt));

        const moveMag = Math.min(1, Math.hypot(moveForward, moveRight));
        horizSpeed = targetSpeed * moveMag;
        const vx = Math.sin(playerYawRef.current) * horizSpeed * dt;
        const vz = Math.cos(playerYawRef.current) * horizSpeed * dt;

        const nextPos = resolveCircleAABBCollisions(
          playerPosRef.current.x + vx,
          playerPosRef.current.z + vz,
          playerPosRef.current.y,
          world.colliders
        );
        playerPosRef.current.x = THREE.MathUtils.clamp(nextPos.x, -layout.worldWidthM / 2 + 1, layout.worldWidthM / 2 - 1);
        playerPosRef.current.z = THREE.MathUtils.clamp(nextPos.z, -layout.worldDepthM / 2 + 1, layout.worldDepthM / 2 - 1);
      } else if (autoPathRef.current.length > 0) {
        const wp = autoPathRef.current[0];
        const dx = wp.x - playerPosRef.current.x;
        const dz = wp.z - playerPosRef.current.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.1) {
          autoPathRef.current.shift();
        } else {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - playerYawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYawRef.current += diff * (1 - Math.exp(-10 * dt));
          horizSpeed = 6.4;
          const nextPos = resolveCircleAABBCollisions(
            playerPosRef.current.x + (dx / dist) * horizSpeed * dt,
            playerPosRef.current.z + (dz / dist) * horizSpeed * dt,
            playerPosRef.current.y,
            world.colliders
          );
          playerPosRef.current.x = nextPos.x;
          playerPosRef.current.z = nextPos.z;
        }
      }

      // 2. Vertical gravity & jump physics
      if (!groundedRef.current || playerPosRef.current.y > 0) {
        playerVelYRef.current += GRAVITY * dt;
        playerPosRef.current.y += playerVelYRef.current * dt;
        if (playerPosRef.current.y <= 0) {
          playerPosRef.current.y = 0;
          playerVelYRef.current = 0;
          groundedRef.current = true;
        }
      }

      // 3. Interact (`E` key or HUD button)
      const triggeredInteract = interactTriggerRef.current;
      interactTriggerRef.current = false;

      let bestDoor: DoorRuntime | null = null;
      let bestDoorDist = 4.0;
      for (let i = 0; i < world.doors.length; i++) {
        const dr = world.doors[i];
        const d = Math.hypot(dr.worldX - playerPosRef.current.x, dr.worldZ - playerPosRef.current.z);
        if (d < bestDoorDist) {
          bestDoorDist = d;
          bestDoor = dr;
        }
      }

      let insideFac: FacilityRecord | null = null;
      let closestFac: FacilityRecord | null = null;
      let closestFacDist = 14;
      const px = playerPosRef.current.x;
      const pz = playerPosRef.current.z;
      for (let i = 0; i < world.facilityBounds.length; i++) {
        const fb = world.facilityBounds[i];
        if (px >= fb.minX && px <= fb.maxX && pz >= fb.minZ && pz <= fb.maxZ) {
          insideFac = fb.facility;
        }
        const dx = Math.max(fb.minX - px, 0, px - fb.maxX);
        const dz = Math.max(fb.minZ - pz, 0, pz - fb.maxZ);
        const d = Math.hypot(dx, dz);
        if (d < closestFacDist) {
          closestFacDist = d;
          closestFac = fb.facility;
        }
      }

      if (triggeredInteract) {
        if (bestDoor) {
          const opened = world.toggleDoor(bestDoor.id);
          showToast(`${bestDoor.label}: ${opened ? 'Abierta — podés ingresar' : 'Cerrada'}`);
        } else if (insideFac || closestFac) {
          const facTarget = insideFac || closestFac!;
          setInspectModalFacId(facTarget.id);
          onSelectFacility(facTarget.id);
          world.setSelectedFacility(facTarget.id);
        }
      }

      // 4. Update character rig & world animations
      rig.group.position.copy(playerPosRef.current);
      rig.group.rotation.y = playerYawRef.current;
      rig.update({
        dt,
        horizontalSpeed: horizSpeed,
        verticalVelocity: playerVelYRef.current,
        grounded: groundedRef.current,
        turningRate,
        isInteracting: triggeredInteract,
        firstPerson: camModeRef.current === 'first',
      });
      world.update(dt, elapsed);

      // 5. Smooth Camera positioning with Zero-Alloc Wall Collision Pull-in
      targetHead.set(
        playerPosRef.current.x,
        playerPosRef.current.y + 1.56,
        playerPosRef.current.z
      );

      if (camModeRef.current === 'first') {
        const lookYaw = camYawRef.current + Math.PI;
        camera.position.copy(targetHead);
        lookTarget.set(
          targetHead.x + Math.sin(lookYaw) * Math.cos(camPitchRef.current) * 6,
          targetHead.y - Math.sin(camPitchRef.current) * 6,
          targetHead.z + Math.cos(lookYaw) * Math.cos(camPitchRef.current) * 6
        );
        camera.lookAt(lookTarget);
      } else {
        const dist = camModeRef.current === 'cinematic' ? 11 + Math.sin(elapsed * 0.4) * 1.5 : camDistRef.current;
        const yawOffset = camModeRef.current === 'cinematic' ? camYawRef.current + elapsed * 0.14 : camYawRef.current;
        desiredCamPos.set(
          targetHead.x + Math.sin(yawOffset) * Math.cos(camPitchRef.current) * dist,
          targetHead.y + Math.sin(camPitchRef.current) * dist,
          targetHead.z + Math.cos(yawOffset) * Math.cos(camPitchRef.current) * dist
        );

        // Fast pure-math slab AABB wall occlusion (zero allocations)
        if (camModeRef.current === 'third') {
          camDir.subVectors(desiredCamPos, targetHead);
          const len = camDir.length();
          if (len > 0.2) {
            camDir.divideScalar(len);
            const hitDist = intersectRayColliders(
              targetHead.x,
              targetHead.y,
              targetHead.z,
              camDir.x,
              camDir.y,
              camDir.z,
              len,
              world.colliders
            );
            if (hitDist < len) {
              desiredCamPos.copy(targetHead).addScaledVector(camDir, Math.max(0.4, hitDist - 0.35));
            }
          }
        }
        desiredCamPos.y = Math.max(0.45, desiredCamPos.y);
        camera.position.lerp(desiredCamPos, 1 - Math.exp(-14 * dt));
        camera.lookAt(targetHead);
      }

      // 6. Throttled React HUD sync (~10 Hz)
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        setPlayerHud({
          x: Number(playerPosRef.current.x.toFixed(1)),
          z: Number(playerPosRef.current.z.toFixed(1)),
          yaw: playerYawRef.current,
        });
        setNearbyDoor(
          bestDoor
            ? {
                id: bestDoor.id,
                label: bestDoor.label,
                isOpen: bestDoor.isOpen,
                facilityName: bestDoor.facilityName,
              }
            : null
        );
        setNearbyFacility(closestFac);
        setInsideFacility(insideFac);
      }

      renderer.toneMappingExposure = exposureRef.current;
      const useComposer =
        Boolean(composer) &&
        !isSoftwareGl &&
        bloomEnabledRef.current &&
        qualityRef.current !== 'baja' &&
        (qualityRef.current !== 'auto' || adaptiveBloomAllowed);
      if (useComposer && composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    const tickHardware = (now: number) => {
      if (disposed) return;
      stepAndRender(now);
      if (!disposed) rafId = requestAnimationFrame(tickHardware);
    };

    const tickSoftware = () => {
      if (disposed) return;
      stepAndRender(performance.now());
      const webgl2 = gl as WebGL2RenderingContext;
      if (typeof webgl2.fenceSync === 'function') {
        const sync = webgl2.fenceSync(webgl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          webgl2.flush();
          webgl2.deleteSync(sync);
        }
      }
      swTimerId = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(tickSoftware);
      }, 80);
    };

    rafId = requestAnimationFrame(isSoftwareGl ? tickSoftware : tickHardware);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(swTimerId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      composer?.dispose();
      composerRef.current = null;
      world.dispose();
      rig.dispose();
      renderer.dispose();
      envTarget.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
      rendererRef.current = null;
      worldRef.current = null;
      rigRef.current = null;
    };
    // Rebuild Three.js scene when facilities/assets/layout structure changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilities, assets, layout.worldWidthM, layout.worldDepthM, layout.paths, layout.perimeterFence,
    layout.environment3D.customAvatarModelPath]);

  const navigateToFacility = (fac: FacilityRecord, instant = false) => {
    const bounds = worldRef.current?.facilityBounds.find((b) => b.facility.id === fac.id);
    const goalX = bounds ? bounds.entryX : fac.location3D.x;
    const goalZ = bounds ? bounds.entryZ : fac.location3D.z + fac.location2D.height / 2 + 2.5;

    if (instant) {
      autoPathRef.current = [];
      playerPosRef.current.set(goalX, 0, goalZ);
      const yaw = Math.atan2(fac.location3D.x - goalX, fac.location3D.z - goalZ);
      playerYawRef.current = yaw;
      camYawRef.current = yaw + Math.PI;
      showToast(`Teletransportado a ${fac.name}`);
    } else if (worldRef.current) {
      autoPathRef.current = findWalkPathXZ({
        startX: playerPosRef.current.x,
        startZ: playerPosRef.current.z,
        goalX,
        goalZ,
        colliders: worldRef.current.colliders,
        worldWidthM: layout.worldWidthM,
        worldDepthM: layout.worldDepthM,
      });
      showToast(`Caminando hacia ${fac.name}...`);
    }
    onSelectFacility(fac.id);
    setSelectedEditorFacId(fac.id);
    worldRef.current?.setSelectedFacility(fac.id);
  };

  const inspectFacility = useMemo(
    () => facilities.find((f) => f.id === inspectModalFacId) || null,
    [facilities, inspectModalFacId]
  );

  const editorFacility = useMemo(
    () => facilities.find((f) => f.id === selectedEditorFacId) || facilities[0] || null,
    [facilities, selectedEditorFacId]
  );

  const handleUpdateEditorFacilityPos = (axis: 'x' | 'z' | 'rotY', val: number) => {
    if (!editorFacility) return;
    onUpdateFacilities(
      facilities.map((f) => {
        if (f.id !== editorFacility.id) return f;
        return syncLocation2DFrom3D(
          {
            ...f,
            location3D: { ...f.location3D, [axis]: val },
          },
          layout
        );
      })
    );
  };

  const handlePlace3DAsset = () => {
    const newAst: FacilityAssetRecord = {
      id: `ast3d_${Date.now()}`,
      facilityId: editorFacility?.id || facilities[0]?.id || 'campus',
      institutionId: layout.institutionId,
      assetType: customAssetType,
      label: `${customAssetType} (${customGlbUrlInput ? 'GLB' : '3D'})`,
      modelUrl: customAssetType === 'custom_glb' ? customGlbUrlInput.trim() : undefined,
      position: {
        x: Number((playerPosRef.current.x + Math.sin(playerYawRef.current) * 3.5).toFixed(2)),
        y: 0,
        z: Number((playerPosRef.current.z + Math.cos(playerYawRef.current) * 3.5).toFixed(2)),
      },
      rotation: { x: 0, y: Number(playerYawRef.current.toFixed(2)), z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
    onUpdateAssets([...assets, newAst]);
    showToast('Objeto 3D colocado frente al personaje.');
  };

  const handleCustomAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !rigRef.current) return;
    try {
      const storagePath = await uploadCloudFile({
        institutionId: layout.institutionId,
        area: 'facility_avatars',
        file,
        name: file.name,
      });
      onUpdateLayout({
        ...layout,
        environment3D: { ...layout.environment3D, customAvatarModelPath: storagePath },
        version: layout.version + 1,
        updatedAt: new Date().toISOString(),
      });
      showToast(`Avatar GLB "${file.name}" guardado en la nube.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo guardar el avatar GLB.');
    }
  };

  const handleCustomPropGlbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let storagePath: string;
    try {
      storagePath = await uploadCloudFile({
        institutionId: layout.institutionId,
        area: 'facility_models',
        file,
        name: file.name,
      });
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo guardar el modelo GLB.');
      return;
    }
    const newAst: FacilityAssetRecord = {
      id: `ast_glb_${Date.now()}`,
      facilityId: editorFacility?.id || facilities[0]?.id || 'campus',
      institutionId: layout.institutionId,
      assetType: 'custom_glb',
      label: file.name,
      modelUrl: storagePath,
      position: {
        x: Number((playerPosRef.current.x + Math.sin(playerYawRef.current) * 4).toFixed(2)),
        y: 0,
        z: Number((playerPosRef.current.z + Math.cos(playerYawRef.current) * 4).toFixed(2)),
      },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
    onUpdateAssets([...assets, newAst]);
    showToast(`Modelo "${file.name}" insertado frente al personaje.`);
  };

  return (
    <div className="relative w-full h-[640px] lg:h-[720px] rounded-2xl border border-white/[0.12] bg-[#06080c] overflow-hidden shadow-2xl select-none">
      {/* Dedicated Empty WebGL Mount Point (ZERO React Children Inside) */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 z-50 bg-[#0B0E14]/95 flex flex-col items-center justify-center p-6 text-center text-slate-200">
          <p className="text-sm font-bold text-rose-400 mb-2">{webglError}</p>
          <button
            type="button"
            onClick={() => onBackTo2D(nearbyFacility?.id || null)}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
          >
            Volver al Mapa 2D
          </button>
        </div>
      )}

      {/* TOP-LEFT HUD: Institution Badge + Context Status (NO backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 pointer-events-auto max-w-[280px]">
        <div className="px-3.5 py-2.5 rounded-xl bg-[#0B0E14]/90 border border-white/[0.14] shadow-xl">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-black text-white truncate">{institutionName}</div>
              <div className="text-[10px] text-slate-400 truncate">
                {insideFacility
                  ? `Dentro de: ${insideFacility.name}`
                  : nearbyFacility
                  ? `Cerca de: ${nearbyFacility.name}`
                  : 'Complejo Deportivo 3D · Exploración Libre'}
              </div>
            </div>
          </div>
        </div>

        {/* Camera Presets Bar */}
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['third', '3ra Persona'],
              ['first', '1ra Persona'],
              ['panoramic', 'Panorámica'],
              ['cinematic', 'Cinemática'],
            ] as Array<[CameraViewMode, string]>
          ).map(([modeKey, lbl]) => (
            <button
              key={modeKey}
              type="button"
              onClick={() => changeCamMode(modeKey)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                camMode === modeKey
                  ? 'bg-rose-600 border-rose-400 text-white'
                  : 'bg-[#0B0E14]/88 border-white/[0.12] text-slate-300 hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* TOP-RIGHT HUD: Interactive Radar Minimap + Quick Action Stack */}
      <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2 pointer-events-auto">
        {/* Interactive Campus Minimap (Click any facility pin to auto-walk there!) */}
        <div className="p-1.5 rounded-2xl bg-[#0B0E14]/92 border border-white/[0.16] shadow-2xl">
          <div className="flex items-center justify-between px-1.5 pb-1 text-[10px] text-slate-300 font-bold">
            <span className="flex items-center gap-1">
              <Compass className="w-3 h-3 text-rose-500" />
              Radar 3D (clic p/ ir)
            </span>
            <span className="font-mono text-slate-400">
              {playerHud.x},{playerHud.z}m
            </span>
          </div>
          <svg
            viewBox={`${-layout.worldWidthM / 2} ${-layout.worldDepthM / 2} ${layout.worldWidthM} ${layout.worldDepthM}`}
            className="w-40 h-28 rounded-xl bg-[#0e2614] border border-white/[0.08] block"
          >
            {facilities.map((f) => {
              const isNear = nearbyFacility?.id === f.id || insideFacility?.id === f.id;
              return (
                <rect
                  key={f.id}
                  x={f.location3D.x - f.location2D.width / 2}
                  y={f.location3D.z - f.location2D.height / 2}
                  width={f.location2D.width}
                  height={f.location2D.height}
                  fill={f.location2D.color}
                  fillOpacity={0.85}
                  stroke={isNear ? '#ffffff' : '#0f172a'}
                  strokeWidth={isNear ? 2.5 : 1}
                  rx={1.5}
                  className="cursor-pointer hover:opacity-100"
                  onClick={() => navigateToFacility(f, false)}
                >
                  <title>{f.name}</title>
                </rect>
              );
            })}
            {/* Player Directional Marker */}
            <g
              transform={`translate(${playerHud.x}, ${playerHud.z}) rotate(${
                (-playerHud.yaw * 180) / Math.PI
              })`}
            >
              <polygon points="0,6 -4,-4 0,-2 4,-4" fill="#C83246" stroke="#ffffff" strokeWidth="1" />
            </g>
          </svg>
        </div>

        {/* Right Quick Action Stack (matching SportPro reference HUD) */}
        <div className="flex flex-col gap-1.5 w-44">
          <button
            type="button"
            onClick={() => setNearbyDrawerOpen((o) => !o)}
            className="px-3 py-1.5 rounded-xl bg-[#0B0E14]/92 hover:bg-[#161b26] border border-white/[0.14] text-xs font-bold text-slate-100 flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-rose-500" />
            <span>Instalaciones Cercanas</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenCalendarFor(insideFacility?.id || nearbyFacility?.id || facilities[0]?.id || '')
            }
            className="px-3 py-1.5 rounded-xl bg-[#0B0E14]/92 hover:bg-[#161b26] border border-white/[0.14] text-xs font-bold text-slate-100 flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
            <span>Reservas</span>
          </button>

          <button
            type="button"
            onClick={() => onBackTo2D(insideFacility?.id || nearbyFacility?.id || null)}
            className="px-3 py-1.5 rounded-xl bg-[#0B0E14]/92 hover:bg-rose-600 border border-white/[0.14] text-xs font-bold text-white flex items-center gap-2 shadow-lg transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-rose-400" />
            <span>Mapa 2D</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSettings(!settingsOpen)}
            className="px-3 py-1.5 rounded-xl bg-[#0B0E14]/92 hover:bg-[#161b26] border border-white/[0.14] text-xs font-bold text-slate-200 flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Clima, Calidad & Avatar</span>
          </button>
        </div>
      </div>

      {/* Nearby Facilities Quick Teleport/Walk Drawer */}
      {nearbyDrawerOpen && (
        <div className="absolute top-52 right-3 z-30 w-64 max-h-72 overflow-y-auto rounded-2xl bg-[#0B0E14]/96 border border-white/[0.16] p-3 space-y-1.5 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-bold text-white pb-1 border-b border-white/[0.08]">
            <span>Destinos del Complejo</span>
            <button
              type="button"
              onClick={() => setNearbyDrawerOpen(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {facilities.map((f) => (
            <div
              key={f.id}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between gap-2 text-[11px]"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">{f.name}</div>
                <div className="text-[10px] text-slate-400">{f.status}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigateToFacility(f, false);
                    setNearbyDrawerOpen(false);
                  }}
                  className="px-2 py-1 rounded bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 font-semibold cursor-pointer"
                  title="Caminar automáticamente"
                >
                  Ir
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateToFacility(f, true);
                    setNearbyDrawerOpen(false);
                  }}
                  className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  title="Teletransportar al acceso"
                >
                  TP
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Environment / Quality / Avatar Settings Panel */}
      {settingsOpen && (
        <div className="absolute top-24 left-3 z-30 w-72 rounded-2xl bg-[#0B0E14]/96 border border-white/[0.16] p-4 space-y-3.5 text-xs shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-rose-500" />
              Entorno 3D & Personaje
            </span>
            <button
              type="button"
              onClick={() => onToggleSettings(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1.5">
              Ciclo Solar & Iluminación
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['day', 'Día', Sun],
                  ['sunset', 'Tarde', Sunrise],
                  ['night', 'Noche', Moon],
                ] as Array<[TimeOfDayPreset, string, typeof Sun]>
              ).map(([tKey, tLbl, Icon]) => (
                <button
                  key={tKey}
                  type="button"
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      environment3D: { ...layout.environment3D, timeOfDay: tKey },
                    })
                  }
                  className={`py-1.5 rounded-lg border font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    layout.environment3D.timeOfDay === tKey
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-white/[0.05] border-white/[0.1] text-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tLbl}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1.5">
              Calidad Gráfica
            </div>
            <select
              value={layout.environment3D.quality}
              onChange={(e) =>
                onUpdateLayout({
                  ...layout,
                  environment3D: {
                    ...layout.environment3D,
                    quality: e.target.value as RenderQualityPreset,
                  },
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.12] text-white"
            >
              <option value="auto">Automática (Adaptativa)</option>
              <option value="ultra">Ultra (Retina / Sombras 2K)</option>
              <option value="alta">Alta (Fluida)</option>
              <option value="media">Media (Equilibrada)</option>
              <option value="baja">Baja (Máximo FPS)</option>
            </select>
          </div>

          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-200">Bloom HD & Iluminación</span>
              <button
                type="button"
                onClick={() => setBloomEnabled((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                  bloomEnabled
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-white/[0.05] border-white/[0.12] text-slate-400'
                }`}
              >
                {bloomEnabled ? 'Activado' : 'Desactivado'}
              </button>
            </div>
            <div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                <span>Exposición lumínica</span>
                <span className="font-mono text-slate-200">{exposure.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.85}
                max={1.35}
                step={0.05}
                value={exposure}
                onChange={(e) => setExposure(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          </div>

          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1.5 flex items-center gap-1">
              <User className="w-3 h-3 text-rose-400" />
              Indumentaria del Deportista 3D
            </div>
            <select
              value={outfit}
              onChange={(e) => setOutfit(e.target.value as AthleteOutfitPreset)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.12] text-white"
            >
              {(Object.keys(ATHLETE_OUTFITS) as AthleteOutfitPreset[]).map((k) => (
                <option key={k} value={k}>
                  {ATHLETE_OUTFITS[k].label}
                </option>
              ))}
            </select>
          </div>

          <label className="w-full py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-slate-200 font-semibold flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span>Importar Personaje .GLB / .GLTF</span>
            <input
              type="file"
              accept=".glb,.gltf"
              onChange={handleCustomAvatarFile}
              className="hidden"
            />
          </label>
        </div>
      )}

      {/* Live 3D Admin Editor Panel */}
      {editorOpen && canEdit && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-3xl rounded-2xl bg-[#0B0E14]/96 border border-rose-500/40 p-3.5 space-y-2.5 text-xs shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-black text-rose-400 flex items-center gap-1.5">
              <Sliders className="w-4 h-4" />
              Editor 3D en Tiempo Real (Sincronizado con Mapa 2D)
            </span>
            <div className="flex items-center gap-1.5">
              <label className="px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 font-semibold flex items-center gap-1 cursor-pointer">
                <Upload className="w-3 h-3 text-sky-400" />
                <span>Cargar Prop .GLB</span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={handleCustomPropGlbFile}
                  className="hidden"
                />
              </label>
              {onSaveSnapshot && (
                <button
                  type="button"
                  onClick={onSaveSnapshot}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  <span>Guardar</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
            <div className="sm:col-span-4">
              <label className="block text-[10px] text-slate-400 mb-0.5">Instalación a posicionar</label>
              <select
                value={editorFacility?.id || ''}
                onChange={(e) => {
                  setSelectedEditorFacId(e.target.value);
                  worldRef.current?.setSelectedFacility(e.target.value);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
              >
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            {editorFacility && (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-0.5">Pos X (m)</label>
                  <input
                    type="number"
                    step={1}
                    value={editorFacility.location3D.x}
                    onChange={(e) => handleUpdateEditorFacilityPos('x', Number(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-0.5">Pos Z (m)</label>
                  <input
                    type="number"
                    step={1}
                    value={editorFacility.location3D.z}
                    onChange={(e) => handleUpdateEditorFacilityPos('z', Number(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-4 flex gap-1.5">
              <select
                value={customAssetType}
                onChange={(e) => setCustomAssetType(e.target.value as FacilityAssetType)}
                className="flex-1 px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
              >
                <option value="torre_luz">Torre LED</option>
                <option value="palmera">Palmera</option>
                <option value="arbol">Árbol</option>
                <option value="banco_suplentes">Banco Suplentes</option>
                <option value="cartel_sportpro">Cartel SportPro</option>
                <option value="custom_glb">URL Modelo .GLB</option>
              </select>
              <button
                type="button"
                onClick={handlePlace3DAsset}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Colocar</span>
              </button>
            </div>
          </div>

          {customAssetType === 'custom_glb' && (
            <input
              type="url"
              value={customGlbUrlInput}
              onChange={(e) => setCustomGlbUrlInput(e.target.value)}
              placeholder="https://.../modelo.glb"
              className="w-full px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
            />
          )}
        </div>
      )}

      {/* Contextual Center-Bottom Interaction Toast / Prompt */}
      {(nearbyDoor || nearbyFacility || statusToast) && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-auto">
          {statusToast && (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-950/95 border border-emerald-500/45 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 shadow-lg">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{statusToast}</span>
            </div>
          )}

          {(nearbyDoor || nearbyFacility) && (
            <button
              type="button"
              onClick={() => {
                interactTriggerRef.current = true;
              }}
              className="px-4 py-2 rounded-xl bg-[#0B0E14]/94 hover:bg-rose-600 border border-white/[0.2] text-white text-xs font-bold flex items-center gap-2 shadow-xl transition-colors cursor-pointer"
            >
              <span className="px-1.5 py-0.5 rounded bg-white text-black font-black text-[11px]">
                E
              </span>
              {nearbyDoor ? (
                <>
                  <DoorOpen className="w-4 h-4 text-rose-400" />
                  <span>
                    {nearbyDoor.isOpen ? 'Cerrar' : 'Abrir'} {nearbyDoor.label} ({nearbyDoor.facilityName})
                  </span>
                </>
              ) : (
                <>
                  <Box className="w-4 h-4 text-rose-400" />
                  <span>Interactuar con {nearbyFacility!.name}</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* BOTTOM-LEFT HUD: Virtual Touch Joystick + Keyboard Controls Hint */}
      <div className="absolute bottom-3 left-3 z-20 flex items-end gap-3 pointer-events-auto">
        <div
          className="w-24 h-24 rounded-full bg-[#0B0E14]/82 border border-white/[0.2] relative flex items-center justify-center touch-none shadow-2xl"
          onPointerDown={(e) => {
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 0 && e.pointerType === 'mouse') return;
            const rect = e.currentTarget.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxR = rect.width * 0.36;
            const dx = THREE.MathUtils.clamp((e.clientX - cx) / maxR, -1, 1);
            const dy = THREE.MathUtils.clamp((e.clientY - cy) / maxR, -1, 1);
            joystickRef.current = { dx, dy };
          }}
          onPointerUp={() => {
            joystickRef.current = { dx: 0, dy: 0 };
          }}
          onPointerCancel={() => {
            joystickRef.current = { dx: 0, dy: 0 };
          }}
        >
          <div className="w-9 h-9 rounded-full bg-white/25 border border-white/50 pointer-events-none" />
          <span className="absolute -bottom-0.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Mover
          </span>
        </div>

        <div className="hidden md:flex flex-col px-3 py-2 rounded-xl bg-[#0B0E14]/88 border border-white/[0.12] text-[10px] text-slate-300 space-y-0.5">
          <div className="font-bold text-white">Controles PC</div>
          <div>WASD / Flechas: Caminar · Arrastrar mouse: Girar cámara</div>
          <div>Shift: Correr · Espacio: Saltar · E: Puertas / Info</div>
        </div>
      </div>

      {/* BOTTOM-RIGHT HUD: Run / Jump / Interact Action Buttons */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onPointerDown={() => {
            mobileRunRef.current = true;
          }}
          onPointerUp={() => {
            mobileRunRef.current = false;
          }}
          onPointerLeave={() => {
            mobileRunRef.current = false;
          }}
          className="w-14 h-14 rounded-full bg-[#0B0E14]/90 active:bg-rose-600 border border-white/[0.2] text-white flex flex-col items-center justify-center gap-0.5 shadow-xl cursor-pointer"
        >
          <Footprints className="w-4 h-4 text-rose-400" />
          <span className="text-[10px] font-bold">Correr</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (groundedRef.current) {
              playerVelYRef.current = JUMP_VELOCITY;
              groundedRef.current = false;
            }
          }}
          className="w-14 h-14 rounded-full bg-[#0B0E14]/90 active:bg-rose-600 border border-white/[0.2] text-white flex flex-col items-center justify-center gap-0.5 shadow-xl cursor-pointer"
        >
          <Zap className="w-4 h-4 text-amber-400" />
          <span className="text-[10px] font-bold">Saltar</span>
        </button>

        <button
          type="button"
          onClick={() => {
            interactTriggerRef.current = true;
          }}
          className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 border border-white/30 text-white flex flex-col items-center justify-center gap-0.5 shadow-2xl shadow-rose-600/40 cursor-pointer"
        >
          <Navigation className="w-5 h-5" />
          <span className="text-[10px] font-extrabold">Interactuar</span>
        </button>
      </div>

      {/* Contextual Facility Inspection & Booking Modal Inside 3D */}
      {inspectFacility && (
        <div className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.14] bg-[#0B0E14] text-slate-100 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono text-rose-400 font-bold uppercase">
                  {inspectFacility.code} · {inspectFacility.discipline}
                </span>
                <h4 className="text-lg font-black text-white">{inspectFacility.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setInspectModalFacId(null)}
                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.15] text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-slate-400 text-[10px]">Estado actual</div>
                <div className="font-bold text-white mt-0.5">{inspectFacility.status}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-slate-400 text-[10px]">Ocupación / Cap.</div>
                <div className="font-bold text-white mt-0.5">
                  {inspectFacility.occupied} / {inspectFacility.capacity}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] col-span-2">
                <div className="text-slate-400 text-[10px]">Superficie & Dimensiones</div>
                <div className="font-semibold text-white mt-0.5">
                  {inspectFacility.surface} · {inspectFacility.dimensions.lengthM}×
                  {inspectFacility.dimensions.widthM}m
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-1">
              <div className="font-bold text-white">Próximas reservas:</div>
              {reservations
                .filter((r) => r.facilityId === inspectFacility.id && r.status !== 'Cancelada')
                .slice(0, 3)
                .map((r) => (
                  <div key={r.id} className="text-slate-400">
                    {r.date} {r.startTime}–{r.endTime} · {r.activityTitle}
                  </div>
                ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const id = inspectFacility.id;
                  setInspectModalFacId(null);
                  onOpenCalendarFor(id);
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CalendarDays className="w-4 h-4" />
                <span>Reservar / Agenda</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = inspectFacility.id;
                  setInspectModalFacId(null);
                  onOpenMaintenanceFor(id);
                }}
                className="py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.14] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wrench className="w-4 h-4 text-orange-400" />
                <span>Mantenimiento</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
