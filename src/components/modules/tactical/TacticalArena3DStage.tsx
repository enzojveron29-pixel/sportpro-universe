import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { disposeTacticalGroup } from '../../../lib/tacticalPitchDetails';
import { advancePlayerMotion, motionAction, type PlayerMotion } from '../../../lib/tacticalPlayerMotion';
import {
  createFootballHumanoid, footballSharedResources, loadFootballHumanoid, poseFootballHumanoid,
  releaseFootballHumanoid, type FootballHumanoidRig,
} from '../../../lib/footballHumanoid';
import {
  CameraPresetId,
  FieldObjectKind,
  SPORT_FIELD_SPECS,
  SavedCameraBookmark,
  TacticalArenaProject,
  evaluateSimulationAtTime,
  fieldPercentToMeters,
  metersToFieldPercent,
} from '../../../lib/tacticalArenaUtils';
import {
  ArticulatedPlayerRig,
  applyPlayerPose,
  buildStadiumEnvironment,
  buildTacticalOverlaysGroup,
  create3DBallMesh,
  createArticulatedPlayerRig,
  createContactShadowTexture,
  createFieldObjectMesh,
  createGoalNetTexture,
} from '../../../lib/tacticalArena3DBuilders';

export type ArenaToolId =
  | 'select'
  | 'move'
  | 'playerA'
  | 'playerB'
  | 'ball'
  | 'cono'
  | 'porteria'
  | 'miniporteria'
  | 'valla'
  | 'escalera'
  | 'aro'
  | 'dummy'
  | 'barrera'
  | 'pica'
  | 'zone'
  | 'arrow'
  | 'dashed'
  | 'shot'
  | 'line'
  | 'text'
  | 'draw'
  | 'erase';

export interface SelectedEntityRef {
  type: 'player' | 'ball' | 'object' | 'zone' | 'stroke';
  id: string;
}

export interface TacticalArena3DHandle {
  captureSnapshot: (format?: 'png' | 'jpg') => string | null;
  applyCameraPreset: (preset: CameraPresetId) => void;
  applyBookmark: (bookmark: SavedCameraBookmark) => void;
  getCurrentCameraState: () => { position: [number, number, number]; target: [number, number, number]; fov: number };
  nudgeCamera: (action: 'up' | 'down' | 'left' | 'right' | 'zoomIn' | 'zoomOut' | 'reset') => void;
  startRecordingWebM: () => boolean;
  stopRecordingWebM: () => Promise<Blob | null>;
}

interface TacticalArena3DStageProps {
  project: TacticalArenaProject;
  currentTimeSec: number;
  isPlaying: boolean;
  activeTool: ArenaToolId;
  drawColor: string;
  snapToGrid: boolean;
  selectedEntity: SelectedEntityRef | null;
  cameraPreset: CameraPresetId;
  camAllowZoom: boolean;
  camAllowRotate: boolean;
  camAllowPan: boolean;
  readOnly?: boolean;
  onSelectEntity: (entity: SelectedEntityRef | null) => void;
  onMovePlayer: (playerId: string, nx: number, nz: number) => void;
  onMovePlayerKeypoint: (playerId: string, keypointId: string, nx: number, nz: number) => void;
  onMoveBall: (ballId: string, nx: number, nz: number) => void;
  onMoveObject: (objId: string, nx: number, nz: number) => void;
  onPlacePlayer: (team: 'A' | 'B', nx: number, nz: number) => void;
  onPlaceObject: (kind: FieldObjectKind, nx: number, nz: number) => void;
  onPlaceBall: (nx: number, nz: number) => void;
  onAddStroke: (kind: 'arrow' | 'dashed' | 'shot' | 'line' | 'freehand' | 'text', pts: Array<{ x: number; z: number }>, text?: string) => void;
  onAddZone: (kind: 'rect' | 'circle', p0: { x: number; z: number }, p1: { x: number; z: number }) => void;
  onDeleteEntity: (entity: SelectedEntityRef) => void;
  onCameraPresetChange?: (preset: CameraPresetId) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const ren = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(ren)) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function getPresetCameraCoordinates(
  preset: CameraPresetId,
  sportLengthM: number,
  sportWidthM: number
): { pos: [number, number, number]; target: [number, number, number] } {
  const s = Math.max(0.45, sportLengthM / 105);
  switch (preset) {
    case 'aerea':
      return { pos: [0, 92 * s, 14 * s], target: [0, 0, 0] };
    case 'lateral':
      return { pos: [0, 26 * s, 64 * s], target: [0, 0, 0] };
    case 'frontal':
      return { pos: [-78 * s, 26 * s, 0], target: [12 * s, 1, 0] };
    case 'arco':
      return { pos: [66 * s, 11 * s, 14 * s], target: [34 * s, 1.4, 0] };
    case 'mediocampo':
      return { pos: [0, 14 * s, 32 * s], target: [0, 1.2, 0] };
    case 'entrenador':
      return { pos: [-8 * s, 3.2, sportWidthM * 0.54], target: [6 * s, 1.4, 0] };
    case 'jugador':
      return { pos: [-28 * s, 4.2, 8 * s], target: [26 * s, 1.5, 0] };
    case 'seguimiento_balon':
      return { pos: [-16 * s, 16 * s, 34 * s], target: [0, 1, 0] };
    case 'cinematica':
      return { pos: [-48 * s, 24 * s, 44 * s], target: [6 * s, 0.8, 0] };
    case 'general':
    default:
      return { pos: [-12 * s, 48 * s, 79 * s], target: [0, 0, 0] };
  }
}

export const TacticalArena3DStage = forwardRef<TacticalArena3DHandle, TacticalArena3DStageProps>(
  (props, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const propsRef = useRef(props);
    propsRef.current = props;

    // Three.js persistent refs
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const isSwRef = useRef<boolean>(false);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const playerRigsRef = useRef<Map<string, ArticulatedPlayerRig | FootballHumanoidRig>>(new Map());
    const playerMotionRef = useRef<Map<string, PlayerMotion>>(new Map());
    const [footballAssetState, setFootballAssetState] = useState<'loading' | 'ready' | 'error'>('loading');
    const usesFootballHumanoid = props.project.sportId === 'futbol' || props.project.sportId === 'futsal';
    useEffect(() => {
      if (!usesFootballHumanoid) return;
      let current = true;
      loadFootballHumanoid().then(() => { if (current) setFootballAssetState('ready'); })
        .catch(() => { if (current) setFootballAssetState('error'); });
      return () => { current = false; };
    }, [usesFootballHumanoid]);
    const ballMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
    const objectMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
    const stadiumGroupRef = useRef<THREE.Group | null>(null);
    const stadiumDisposablesRef = useRef<Array<{ dispose: () => void }>>([]);
    const overlaysGroupRef = useRef<THREE.Group | null>(null);
    const entitiesGroupRef = useRef<THREE.Group | null>(null);
    const lightsRef = useRef<{
      ambient: THREE.HemisphereLight;
      sun: THREE.DirectionalLight;
      rim: THREE.DirectionalLight;
    } | null>(null);
    const sharedTexRef = useRef<{
      shadow: THREE.CanvasTexture;
      net: THREE.CanvasTexture;
    } | null>(null);

    // Camera transition state
    const camGoalRef = useRef<{
      active: boolean;
      pos: THREE.Vector3;
      target: THREE.Vector3;
    }>({
      active: false,
      pos: new THREE.Vector3(-46, 29, 49),
      target: new THREE.Vector3(4, 0, 0),
    });

    // Recording state
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const recordedChunksRef = useRef<BlobPart[]>([]);

    // Keyboard state
    const keysPressedRef = useRef<Set<string>>(new Set());

    // Drag / drawing state
    const pointerActionRef = useRef<{
      mode: 'idle' | 'drag-entity' | 'drag-keypoint' | 'draw-shape';
      entity?: SelectedEntityRef;
      playerId?: string;
      keypointId?: string;
      startPct?: { x: number; z: number };
      freePts?: Array<{ x: number; z: number }>;
    }>({ mode: 'idle' });

    const snapVal = (v: number, enabled: boolean) => (enabled ? Math.round(v * 2) / 2 : v);

    useImperativeHandle(ref, () => ({
      captureSnapshot: (format = 'png') => {
        const r = rendererRef.current;
        const s = sceneRef.current;
        const c = cameraRef.current;
        if (!r || !s || !c) return null;
        r.render(s, c);
        return r.domElement.toDataURL(format === 'jpg' ? 'image/jpeg' : 'image/png', 0.92);
      },
      applyCameraPreset: (preset) => {
        const spec = SPORT_FIELD_SPECS[propsRef.current.project.sportId] || SPORT_FIELD_SPECS.futbol;
        const coords = getPresetCameraCoordinates(preset, spec.lengthM, spec.widthM);
        const position = new THREE.Vector3(...coords.pos);
        const camera = cameraRef.current;
        if (preset === 'general' && camera) position.multiplyScalar(Math.min(2.2, Math.max(1, 1.45 / camera.aspect)));
        camGoalRef.current = {
          active: true,
          pos: position,
          target: new THREE.Vector3(...coords.target),
        };
      },
      applyBookmark: (bm) => {
        camGoalRef.current = {
          active: true,
          pos: new THREE.Vector3(...bm.position),
          target: new THREE.Vector3(...bm.target),
        };
        if (cameraRef.current && bm.fov) {
          cameraRef.current.fov = bm.fov;
          cameraRef.current.updateProjectionMatrix();
        }
      },
      getCurrentCameraState: () => {
        const c = cameraRef.current;
        const ctr = controlsRef.current;
        return {
          position: c ? [Number(c.position.x.toFixed(2)), Number(c.position.y.toFixed(2)), Number(c.position.z.toFixed(2))] : [-46, 29, 49],
          target: ctr ? [Number(ctr.target.x.toFixed(2)), Number(ctr.target.y.toFixed(2)), Number(ctr.target.z.toFixed(2))] : [0, 0, 0],
          fov: c ? c.fov : 46,
        };
      },
      nudgeCamera: (action) => {
        const cam = cameraRef.current;
        const ctr = controlsRef.current;
        if (!cam || !ctr) return;
        camGoalRef.current.active = false;
        const forward = new THREE.Vector3().subVectors(ctr.target, cam.position);
        const dist = forward.length();
        const dirH = new THREE.Vector3(forward.x, 0, forward.z).normalize();
        const rightH = new THREE.Vector3(-dirH.z, 0, dirH.x).normalize();

        if (action === 'reset') {
          const spec = SPORT_FIELD_SPECS[propsRef.current.project.sportId] || SPORT_FIELD_SPECS.futbol;
          const coords = getPresetCameraCoordinates('general', spec.lengthM, spec.widthM);
          const position = new THREE.Vector3(...coords.pos).multiplyScalar(Math.min(2.2, Math.max(1, 1.45 / cam.aspect)));
          camGoalRef.current = {
            active: true,
            pos: position,
            target: new THREE.Vector3(...coords.target),
          };
          return;
        }
        if (action === 'zoomIn') {
          const step = Math.max(2.5, dist * 0.16);
          cam.position.addScaledVector(forward.normalize(), step);
        } else if (action === 'zoomOut') {
          const step = Math.max(2.5, dist * 0.18);
          cam.position.addScaledVector(forward.normalize(), -step);
        } else if (action === 'up') {
          cam.position.addScaledVector(dirH, 4.5);
          ctr.target.addScaledVector(dirH, 4.5);
        } else if (action === 'down') {
          cam.position.addScaledVector(dirH, -4.5);
          ctr.target.addScaledVector(dirH, -4.5);
        } else if (action === 'left') {
          cam.position.addScaledVector(rightH, -4.5);
          ctr.target.addScaledVector(rightH, -4.5);
        } else if (action === 'right') {
          cam.position.addScaledVector(rightH, 4.5);
          ctr.target.addScaledVector(rightH, 4.5);
        }
        ctr.update();
      },
      startRecordingWebM: () => {
        const r = rendererRef.current;
        if (!r || typeof MediaRecorder === 'undefined') return false;
        try {
          const stream = r.domElement.captureStream(30);
          recordedChunksRef.current = [];
          const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
            ? 'video/webm;codecs=vp9'
            : 'video/webm';
          const rec = new MediaRecorder(stream, { mimeType: mime });
          rec.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
          };
          rec.start(250);
          mediaRecorderRef.current = rec;
          return true;
        } catch {
          return false;
        }
      },
      stopRecordingWebM: () => {
        return new Promise<Blob | null>((resolve) => {
          const rec = mediaRecorderRef.current;
          if (!rec) {
            resolve(null);
            return;
          }
          rec.onstop = () => {
            const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
            mediaRecorderRef.current = null;
            resolve(blob);
          };
          rec.stop();
        });
      },
    }));

    // 1. Mount Core WebGL Scene, Renderer, Lights, Controls, Keyboard & Pointer Handlers
    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;
      const isSw = detectSoftwareWebGL();
      isSwRef.current = isSw;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#090d16');
      scene.fog = new THREE.FogExp2('#090d16', 0.0028);
      sceneRef.current = scene;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSw,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = !isSw;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 520);
      mount.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      // Environment IBL
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const envTarget = pmrem.fromScene(room, 0.04);
      room.dispose();
      const envTex = envTarget.texture;
      scene.environment = envTex;

      // Camera & OrbitControls
      const camera = new THREE.PerspectiveCamera(
        46,
        (mount.clientWidth || 800) / Math.max(1, mount.clientHeight || 520),
        0.5,
        460
      );
      const specInit = SPORT_FIELD_SPECS[propsRef.current.project.sportId] || SPORT_FIELD_SPECS.futbol;
      const initCam = getPresetCameraCoordinates(propsRef.current.cameraPreset, specInit.lengthM, specInit.widthM);
      camera.position.set(...initCam.pos);
      if (propsRef.current.cameraPreset === 'general') {
        camera.position.multiplyScalar(Math.min(2.2, Math.max(1, 1.45 / camera.aspect)));
      }
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...initCam.target);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minDistance = 4;
      controls.maxDistance = 260;
      controls.update();
      controlsRef.current = controls;

      const cancelCamGoal = () => {
        camGoalRef.current.active = false;
      };
      controls.addEventListener('start', cancelCamGoal);

      // Lights (Max 3)
      const ambient = new THREE.HemisphereLight('#d3e3fa', '#617252', 0.85);
      const sun = new THREE.DirectionalLight('#fff8eb', 1.85);
      sun.position.set(-38, 64, 29);
      sun.castShadow = !isSw;
      sun.shadow.mapSize.set(isSw ? 512 : 2048, isSw ? 512 : 2048);
      sun.shadow.camera.left = -75;
      sun.shadow.camera.right = 75;
      sun.shadow.camera.top = 55;
      sun.shadow.camera.bottom = -55;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 190;
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.00015;
      sun.shadow.normalBias = 0.035;

      const rim = new THREE.DirectionalLight('#60a5fa', 0.55);
      rim.position.set(-48, 36, -42);
      scene.add(ambient, sun, rim);
      lightsRef.current = { ambient, sun, rim };

      // Groups
      const entitiesGroup = new THREE.Group();
      scene.add(entitiesGroup);
      entitiesGroupRef.current = entitiesGroup;

      sharedTexRef.current = {
        shadow: createContactShadowTexture(),
        net: createGoalNetTexture(),
      };

      // Raycasting & Pointer Logic
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const groundHit = new THREE.Vector3();

      const updatePointerNdc = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const raycastGroundPct = (ev: PointerEvent): { x: number; z: number } | null => {
        updatePointerNdc(ev);
        raycaster.setFromCamera(pointerNdc, camera);
        if (!raycaster.ray.intersectPlane(groundPlane, groundHit)) return null;
        const pct = metersToFieldPercent(groundHit.x, groundHit.z, propsRef.current.project.sportId);
        return {
          x: snapVal(pct.nx, propsRef.current.snapToGrid),
          z: snapVal(pct.nz, propsRef.current.snapToGrid),
        };
      };

      const findEntityInHit = (obj: THREE.Object3D | null): SelectedEntityRef | null => {
        let cur: THREE.Object3D | null = obj;
        while (cur) {
          if (cur.userData && cur.userData.entityType && cur.userData.entityId) {
            return {
              type: cur.userData.entityType,
              id: cur.userData.entityId,
            };
          }
          cur = cur.parent;
        }
        return null;
      };

      const handlePointerDown = (ev: PointerEvent) => {
        if (ev.button !== 0) return; // only primary left click selects/drags/places
        const p = propsRef.current;
        updatePointerNdc(ev);
        raycaster.setFromCamera(pointerNdc, camera);

        if (!p.readOnly && (p.activeTool === 'select' || p.activeTool === 'move')) {
          const keypointHit = raycaster.intersectObjects(overlaysGroupRef.current?.children || [], true)
            .find((hit) => hit.object.userData.tacticalKeypointRef);
          const keypointRef = keypointHit?.object.userData.tacticalKeypointRef as
            | { playerId: string; keypointId: string }
            | undefined;
          if (keypointRef) {
            p.onSelectEntity({ type: 'player', id: keypointRef.playerId });
            pointerActionRef.current = {
              mode: 'drag-keypoint',
              playerId: keypointRef.playerId,
              keypointId: keypointRef.keypointId,
            };
            controls.enabled = false;
            return;
          }
        }

        const hits = raycaster.intersectObjects(entitiesGroup.children, true);
        const hitEntity = hits.length > 0 ? findEntityInHit(hits[0].object) : null;

        if (p.readOnly) {
          if (hitEntity) p.onSelectEntity(hitEntity);
          return;
        }

        if (p.activeTool === 'erase') {
          if (hitEntity) {
            p.onDeleteEntity(hitEntity);
            p.onSelectEntity(null);
          }
          return;
        }

        if (p.activeTool === 'select' || p.activeTool === 'move') {
          if (hitEntity) {
            p.onSelectEntity(hitEntity);
            pointerActionRef.current = { mode: 'drag-entity', entity: hitEntity };
            controls.enabled = false;
            return;
          } else {
            p.onSelectEntity(null);
            return;
          }
        }

        const pct = raycastGroundPct(ev);
        if (!pct) return;

        if (p.activeTool === 'playerA') {
          p.onPlacePlayer('A', pct.x, pct.z);
          return;
        }
        if (p.activeTool === 'playerB') {
          p.onPlacePlayer('B', pct.x, pct.z);
          return;
        }
        if (p.activeTool === 'ball') {
          p.onPlaceBall(pct.x, pct.z);
          return;
        }
        if (
          ['cono', 'porteria', 'miniporteria', 'valla', 'escalera', 'aro', 'dummy', 'barrera', 'pica'].includes(
            p.activeTool
          )
        ) {
          p.onPlaceObject(p.activeTool as FieldObjectKind, pct.x, pct.z);
          return;
        }
        if (p.activeTool === 'text') {
          p.onAddStroke('text', [pct], 'Indicación');
          return;
        }
        if (['arrow', 'dashed', 'shot', 'line', 'zone', 'draw'].includes(p.activeTool)) {
          pointerActionRef.current = {
            mode: 'draw-shape',
            startPct: pct,
            freePts: [pct],
          };
          controls.enabled = false;
        }
      };

      const handlePointerMove = (ev: PointerEvent) => {
        const act = pointerActionRef.current;
        if (act.mode === 'idle') return;
        const pct = raycastGroundPct(ev);
        if (!pct) return;

        if (act.mode === 'drag-entity' && act.entity) {
          if (act.entity.type === 'player') propsRef.current.onMovePlayer(act.entity.id, pct.x, pct.z);
          else if (act.entity.type === 'ball') propsRef.current.onMoveBall(act.entity.id, pct.x, pct.z);
          else if (act.entity.type === 'object') propsRef.current.onMoveObject(act.entity.id, pct.x, pct.z);
        } else if (act.mode === 'drag-keypoint' && act.playerId && act.keypointId) {
          propsRef.current.onMovePlayerKeypoint(act.playerId, act.keypointId, pct.x, pct.z);
        } else if (act.mode === 'draw-shape' && act.freePts) {
          const last = act.freePts[act.freePts.length - 1];
          if (Math.hypot(pct.x - last.x, pct.z - last.z) > 1.2) {
            act.freePts.push(pct);
          }
        }
      };

      const handlePointerUp = (ev: PointerEvent) => {
        const act = pointerActionRef.current;
        const p = propsRef.current;
        if (act.mode === 'draw-shape' && act.startPct) {
          const endPct = raycastGroundPct(ev) || act.startPct;
          const dist = Math.hypot(endPct.x - act.startPct.x, endPct.z - act.startPct.z);
          if (dist > 1.5) {
            if (p.activeTool === 'zone') {
              p.onAddZone('rect', act.startPct, endPct);
            } else if (p.activeTool === 'draw' && act.freePts && act.freePts.length >= 2) {
              p.onAddStroke('freehand', act.freePts);
            } else if (['arrow', 'dashed', 'shot', 'line'].includes(p.activeTool)) {
              p.onAddStroke(p.activeTool as 'arrow' | 'dashed' | 'shot' | 'line', [act.startPct, endPct]);
            }
          }
        }
        pointerActionRef.current = { mode: 'idle' };
        controls.enabled = true;
      };

      renderer.domElement.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);

      // Keyboard WASD + Arrow + Q/E Free Camera Navigation
      const onKeyDown = (ev: KeyboardEvent) => {
        const tag = (ev.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        keysPressedRef.current.add(ev.key.toLowerCase());
      };
      const onKeyUp = (ev: KeyboardEvent) => {
        keysPressedRef.current.delete(ev.key.toLowerCase());
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // ResizeObserver
      const ro = new ResizeObserver(() => {
        if (!mount) return;
        const w = Math.max(100, mount.clientWidth);
        const h = Math.max(100, mount.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(mount);

      // Animation Loop
      let rafId = 0;
      let lastTs = performance.now();
      let lastTimeline = propsRef.current.currentTimeSec;
      const tmpFwd = new THREE.Vector3();
      const tmpRight = new THREE.Vector3();
      const followTargetVec = new THREE.Vector3();
      const orbitOffsetVec = new THREE.Vector3();
      const upAxisVec = new THREE.Vector3(0, 1, 0);

      const onVisibilityChange = () => {
        if (!document.hidden) lastTs = performance.now();
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      const animate = (now: number) => {
        if (document.hidden) {
          lastTs = now;
          rafId = requestAnimationFrame(animate);
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        const p = propsRef.current;
        const timelineDelta = p.currentTimeSec - lastTimeline;
        const seek = (!p.isPlaying && Math.abs(timelineDelta) > 0.00001) || timelineDelta < -0.001 || (!p.isPlaying && timelineDelta > 0.3);
        lastTimeline = p.currentTimeSec;

        // 1. Keyboard Free-Flight Navigation
        if (keysPressedRef.current.size > 0) {
          camera.getWorldDirection(tmpFwd);
          tmpFwd.y = 0;
          if (tmpFwd.lengthSq() > 0.0001) tmpFwd.normalize();
          tmpRight.crossVectors(tmpFwd, camera.up).normalize();
          const moveSpeed = 34 * dt;

          let moved = false;
          if (keysPressedRef.current.has('w') || keysPressedRef.current.has('arrowup')) {
            camera.position.addScaledVector(tmpFwd, moveSpeed);
            controls.target.addScaledVector(tmpFwd, moveSpeed);
            moved = true;
          }
          if (keysPressedRef.current.has('s') || keysPressedRef.current.has('arrowdown')) {
            camera.position.addScaledVector(tmpFwd, -moveSpeed);
            controls.target.addScaledVector(tmpFwd, -moveSpeed);
            moved = true;
          }
          if (keysPressedRef.current.has('d') || keysPressedRef.current.has('arrowright')) {
            camera.position.addScaledVector(tmpRight, moveSpeed);
            controls.target.addScaledVector(tmpRight, moveSpeed);
            moved = true;
          }
          if (keysPressedRef.current.has('a') || keysPressedRef.current.has('arrowleft')) {
            camera.position.addScaledVector(tmpRight, -moveSpeed);
            controls.target.addScaledVector(tmpRight, -moveSpeed);
            moved = true;
          }
          if (keysPressedRef.current.has('e')) {
            camera.position.y = Math.min(130, camera.position.y + moveSpeed * 0.7);
            moved = true;
          }
          if (keysPressedRef.current.has('q')) {
            camera.position.y = Math.max(1.8, camera.position.y - moveSpeed * 0.7);
            moved = true;
          }
          if (moved) camGoalRef.current.active = false;
        }

        // 2. Smooth Camera Preset Transition or Follow Modes
        if (camGoalRef.current.active) {
          const factor = 1 - Math.exp(-5.5 * dt);
          camera.position.lerp(camGoalRef.current.pos, factor);
          controls.target.lerp(camGoalRef.current.target, factor);
          if (
            camera.position.distanceTo(camGoalRef.current.pos) < 0.25 &&
            controls.target.distanceTo(camGoalRef.current.target) < 0.25
          ) {
            camGoalRef.current.active = false;
          }
        }

        // 3. Deterministic Simulation Evaluation (Players + Balls)
        const evalState = evaluateSimulationAtTime(p.project, p.currentTimeSec);
        const clockSec = now / 1000;

        for (const pl of p.project.players) {
          const rig = playerRigsRef.current.get(pl.id);
          if (!rig) continue;
          const teamVis = pl.team === 'A' ? p.project.teams.A.visible : pl.team === 'B' ? p.project.teams.B.visible : true;
          rig.root.visible = pl.visible && teamVis;
          if (!rig.root.visible) continue;

          const evPl = evalState.players[pl.id];
          const nx = evPl ? evPl.x : pl.x;
          const nz = evPl ? evPl.z : pl.z;
          const m = fieldPercentToMeters(nx, nz, p.project.sportId);
          const targetAction = evPl ? evPl.action : 'quieto';
          const targetSpeed = evPl ? evPl.speedMps : 0;
          const motion = advancePlayerMotion(playerMotionRef.current.get(pl.id), {
            x: m.xM, z: m.zM,
            yaw: evPl ? evPl.yawRad : (pl.yawDeg * Math.PI) / 180,
            speed: targetSpeed, distancePhase: evPl?.movePhase || 0,
            playing: p.isPlaying, snap: seek,
          }, dt);
          playerMotionRef.current.set(pl.id, motion);
          rig.root.position.set(motion.x, 0, motion.z);
          rig.root.rotation.y = motion.yaw;

          const isSel = p.selectedEntity?.type === 'player' && p.selectedEntity.id === pl.id;
          rig.selectionRing.visible = p.project.layers.markers || isSel;
          (rig.selectionRing.material as THREE.MeshBasicMaterial).color.set(
            isSel ? '#2B8499' : pl.team === 'A' ? '#ffffff' : '#C83246'
          );
          rig.influenceRing.visible = p.project.layers.influence;
          rig.labelSprite.visible = p.project.layers.names;

          const action = motionAction(motion, targetAction, p.isPlaying);
          const phase = motion.phase;
          const speed = motion.speed;
          if ('kind' in rig) poseFootballHumanoid(rig, action, phase, speed, clockSec, p.currentTimeSec, dt);
          else applyPlayerPose(rig, action, phase, speed, clockSec);
        }

        for (const b of p.project.balls) {
          const mesh = ballMeshesRef.current.get(b.id);
          if (!mesh) continue;
          mesh.visible = b.visible;
          const evB = evalState.balls[b.id];
          const bx = evB ? evB.x : b.x;
          const by = evB ? evB.y : b.y;
          const bz = evB ? evB.z : b.z;
          const m = fieldPercentToMeters(bx, bz, p.project.sportId);
          const sphere = mesh.getObjectByName('ballSphere');
          const hitProxy = mesh.getObjectByName('ballHitProxy');
          const shadow = mesh.getObjectByName('ballShadow');
          mesh.position.set(m.xM, 0, m.zM);
          if (sphere) {
            sphere.position.y = by;
            sphere.rotation.x = evB ? evB.spinRad : 0;
            sphere.rotation.z = evB ? evB.spinRad * 0.45 : 0;
          }
          if (hitProxy) {
            hitProxy.position.y = Math.max(0.22, by);
          }
          if (shadow) {
            const sScale = Math.max(0.4, 1 - by * 0.1);
            shadow.scale.setScalar(sScale);
          }

          if (p.cameraPreset === 'seguimiento_balon' && b.id === p.project.balls[0]?.id) {
            followTargetVec.set(m.xM, Math.min(2, by * 0.4), m.zM);
            controls.target.lerp(followTargetVec, 1 - Math.exp(-4.5 * dt));
          }
        }

        if (p.cameraPreset === 'cinematica' && p.isPlaying) {
          const angle = dt * 0.28;
          orbitOffsetVec.subVectors(camera.position, controls.target);
          orbitOffsetVec.applyAxisAngle(upAxisVec, angle);
          camera.position.copy(controls.target).add(orbitOffsetVec);
        }

        controls.enableZoom = p.camAllowZoom;
        controls.enableRotate = p.camAllowRotate;
        controls.enablePan = p.camAllowPan;
        controls.update();

        renderer.render(scene, camera);

        if (isSw) {
          setTimeout(() => {
            rafId = requestAnimationFrame(animate);
          }, 16);
        } else {
          rafId = requestAnimationFrame(animate);
        }
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        ro.disconnect();
        controls.removeEventListener('start', cancelCamGoal);
        renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        controls.dispose();
        playerMotionRef.current.clear();
        envTarget.dispose();
        pmrem.dispose();
        for (const rig of playerRigsRef.current.values()) if ('kind' in rig) releaseFootballHumanoid(rig);
        const shared = [...footballSharedResources(), ...(sharedTexRef.current ? [sharedTexRef.current.shadow, sharedTexRef.current.net] : [])];
        if (stadiumGroupRef.current) disposeTacticalGroup(stadiumGroupRef.current, stadiumDisposablesRef.current);
        if (entitiesGroupRef.current) disposeTacticalGroup(entitiesGroupRef.current, [], shared);
        if (overlaysGroupRef.current) disposeTacticalGroup(overlaysGroupRef.current);
        sharedTexRef.current?.shadow.dispose();
        sharedTexRef.current?.net.dispose();
        sun.shadow.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
      };
    }, []);

    // 2. Rebuild Stadium Environment & Sky Lighting when sportId / stadium config changes
    const stadiumKey = JSON.stringify({
      sport: props.project.sportId,
      stadium: props.project.stadium,
    });
    useEffect(() => {
      const scene = sceneRef.current;
      const renderer = rendererRef.current;
      const lights = lightsRef.current;
      if (!scene || !renderer || !lights) return;

      if (stadiumGroupRef.current) {
        scene.remove(stadiumGroupRef.current);
        disposeTacticalGroup(stadiumGroupRef.current, stadiumDisposablesRef.current);
      }
      stadiumDisposablesRef.current = [];

      const spec = SPORT_FIELD_SPECS[props.project.sportId] || SPORT_FIELD_SPECS.futbol;
      const { group, disposables } = buildStadiumEnvironment(
        props.project.stadium,
        spec,
        renderer.capabilities.getMaxAnisotropy()
      );
      scene.add(group);
      stadiumGroupRef.current = group;
      stadiumDisposablesRef.current = disposables;

      // Sky & Light intensity per LightingTimeMode
      const mode = props.project.stadium.lighting;
      const quality = props.project.stadium.quality;
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const ratioCap = quality === 'rendimiento' ? 1 : quality === 'media' || coarse ? 1.5 : 2;
      renderer.setPixelRatio(isSwRef.current ? 1 : Math.min(window.devicePixelRatio || 1, ratioCap));
      const shadowSize = isSwRef.current || quality === 'rendimiento' ? 512 : quality === 'media' || coarse ? 1024 : 2048;
      if (lights.sun.shadow.mapSize.x !== shadowSize) {
        lights.sun.shadow.map?.dispose();
        lights.sun.shadow.map = null;
        lights.sun.shadow.mapSize.set(shadowSize, shadowSize);
      }
      const bgHex =
        mode === 'dia' ? '#a8c7dc' : mode === 'atardecer' ? '#b48a79' : '#101b2c';
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, mode === 'dia' ? 0.0009 : 0.0018);

      if (mode === 'dia') {
        lights.sun.position.set(-38, 64, 29);
        lights.ambient.intensity = 1.0;
        lights.sun.color.set('#fffef2');
        lights.sun.intensity = 2.45;
        lights.rim.intensity = 0.3;
      } else if (mode === 'atardecer') {
        lights.sun.position.set(-60, 30, 24);
        lights.ambient.intensity = 0.85;
        lights.sun.color.set('#ffb478');
        lights.sun.intensity = 1.95;
        lights.rim.intensity = 0.75;
      } else {
        lights.ambient.intensity = 0.82;
        lights.sun.color.set('#f8fafc');
        lights.sun.intensity = 0.65;
        lights.rim.intensity = 0.45;
      }
      const camera = cameraRef.current;
      if (!isSwRef.current && camera) {
        renderer.compile(scene, camera);
      }
    }, [stadiumKey]);

    // 3. Sync Players, Balls, Field Objects cleanly without tearing down scene
    const entitiesKey = JSON.stringify({
      sport: props.project.sportId,
      teams: props.project.teams,
      players: props.project.players.map((p) => ({
        id: p.id,
        name: p.name,
        num: p.number,
        team: p.team,
        line: p.lineGroup,
        color: p.colorOverride,
        h: p.heightScale,
      })),
      balls: props.project.balls.map((b) => ({ id: b.id, c: b.color })),
      objects: props.project.objects,
    });

    useEffect(() => {
      const container = entitiesGroupRef.current;
      const tex = sharedTexRef.current;
      if (!container || !tex) return;

      // Clear previous entity meshes cleanly
      for (const rig of playerRigsRef.current.values()) if ('kind' in rig) releaseFootballHumanoid(rig);
      disposeTacticalGroup(container, [], [tex.shadow, tex.net, ...footballSharedResources()]);
      while (container.children.length > 0) {
        container.remove(container.children[0]);
      }
      playerRigsRef.current.clear();
      const playerIds = new Set(props.project.players.map(pl => pl.id));
      for (const id of playerMotionRef.current.keys()) if (!playerIds.has(id)) playerMotionRef.current.delete(id);
      ballMeshesRef.current.clear();
      objectMeshesRef.current.clear();

      const spec = SPORT_FIELD_SPECS[props.project.sportId] || SPORT_FIELD_SPECS.futbol;
      const liveProps = propsRef.current;
      const initialTime = liveProps.isPlaying ? 0 : liveProps.currentTimeSec;
      const initialEvaluation = evaluateSimulationAtTime(liveProps.project, initialTime);

      // Players
      for (const pl of props.project.players) {
        const uniform = pl.team === 'B' ? props.project.teams.B : props.project.teams.A;
        if (usesFootballHumanoid && footballAssetState === 'loading') continue;
        const rig = usesFootballHumanoid && footballAssetState === 'ready'
          ? createFootballHumanoid(pl, uniform, tex.shadow) || createArticulatedPlayerRig(pl, uniform, tex.shadow)
          : createArticulatedPlayerRig(pl, uniform, tex.shadow);
        const initial = initialEvaluation.players[pl.id];
        const initialX = initial?.x ?? pl.x;
        const initialZ = initial?.z ?? pl.z;
        const m = fieldPercentToMeters(initialX, initialZ, props.project.sportId);
        rig.root.position.set(m.xM, 0, m.zM);
        const initialYaw = initial?.yawRad ?? (pl.yawDeg * Math.PI) / 180;
        rig.root.rotation.y = initialYaw;
        playerMotionRef.current.set(pl.id, {
          x: m.xM,
          z: m.zM,
          yaw: initialYaw,
          phase: 0,
          speed: 0,
          resting: 0,
        });
        container.add(rig.root);
        playerRigsRef.current.set(pl.id, rig);
      }

      // Balls
      for (const b of props.project.balls) {
        const mesh = create3DBallMesh(b.id, spec, b.color, tex.shadow);
        const m = fieldPercentToMeters(b.x, b.z, props.project.sportId);
        mesh.position.set(m.xM, 0, m.zM);
        container.add(mesh);
        ballMeshesRef.current.set(b.id, mesh);
      }

      // Field Objects
      for (const obj of props.project.objects) {
        const mesh = createFieldObjectMesh(obj, tex.net);
        mesh.visible = obj.visible;
        const m = fieldPercentToMeters(obj.x, obj.z, props.project.sportId);
        mesh.position.set(m.xM, 0, m.zM);
        container.add(mesh);
        objectMeshesRef.current.set(obj.id, mesh);
      }
    }, [entitiesKey, footballAssetState, usesFootballHumanoid]);

    // 4. Rebuild Tactical Trajectory / Zones / Arrows Overlays cleanly
    const overlaysKey = JSON.stringify({
      sport: props.project.sportId,
      layers: props.project.layers,
      zones: props.project.zones,
      strokes: props.project.strokes,
      teams: props.project.teams,
      playerKps: props.project.players.map((p) => ({
        id: p.id,
        vis: p.visible,
        x: p.x,
        z: p.z,
        kps: p.keypoints,
      })),
      selectedPlayerId: props.selectedEntity?.type === 'player' ? props.selectedEntity.id : null,
      ballKps: props.project.balls.map((b) => ({ id: b.id, vis: b.visible, kps: b.keypoints })),
    });

    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;
      if (overlaysGroupRef.current) {
        scene.remove(overlaysGroupRef.current);
        disposeTacticalGroup(overlaysGroupRef.current);
      }
      const spec = SPORT_FIELD_SPECS[props.project.sportId] || SPORT_FIELD_SPECS.futbol;
      const g = buildTacticalOverlaysGroup(props.project, spec);
      if (!props.readOnly && props.selectedEntity?.type === 'player' && props.project.layers.trajectories) {
        const selectedPlayer = props.project.players.find((player) => player.id === props.selectedEntity?.id);
        if (selectedPlayer?.visible) {
          for (const keypoint of (selectedPlayer.keypoints || []).slice(1)) {
            const meters = fieldPercentToMeters(keypoint.x, keypoint.z, props.project.sportId);
            const handle = new THREE.Mesh(
              new THREE.SphereGeometry(0.42, 14, 10),
              new THREE.MeshBasicMaterial({ color: '#f8fafc', depthTest: false })
            );
            handle.name = `tactical-keypoint-handle-${selectedPlayer.id}-${keypoint.id}`;
            handle.position.set(meters.xM, 0.42, meters.zM);
            handle.renderOrder = 40;
            handle.userData.tacticalKeypointRef = { playerId: selectedPlayer.id, keypointId: keypoint.id };
            g.add(handle);
          }
        }
      }
      scene.add(g);
      overlaysGroupRef.current = g;
    }, [overlaysKey, props.readOnly]);

    return (
      <div className="relative w-full h-full">
      <div
        ref={mountRef}
        className={`w-full h-full relative overflow-hidden ${
          props.activeTool !== 'select' && props.activeTool !== 'move' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />
      {usesFootballHumanoid && footballAssetState !== 'ready' && (
        <div role="status" className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-10 rounded-lg bg-slate-900/90 px-3 py-1 text-xs text-white">
          {footballAssetState === 'loading' ? 'Cargando futbolistas 3D…' : 'No se pudo cargar el modelo 3D. Se usa la vista anterior.'}
        </div>
      )}
      </div>
    );
  }
);

TacticalArena3DStage.displayName = 'TacticalArena3DStage';
