import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { citySurface, cityLeafTextures } from './experienciaCityMaterials';
import {
  ArticulatedPlayerRig,
  applyPlayerPose,
  create3DBallMesh,
  createArticulatedPlayerRig,
  createContactShadowTexture,
  createFieldObjectMesh,
  createGoalNetTexture,
  createPerimeterBannerTexture,
  createScoreboardTexture,
  createSportSurfaceTexture,
} from './tacticalArena3DBuilders';
import { SPORT_FIELD_SPECS, TacticalPlayer } from './tacticalArenaUtils';
import {
  COMPLEX_ZONES,
  ComplexZoneId,
  FORMATION_SHAPES_3D,
  LIGHTING_PRESETS,
  PitchDrillId,
} from './experiencia3DUtils';

export interface ExplodedTarget {
  object: THREE.Object3D;
  baseY: number;
  liftY: number;
}

export interface AnimatedActor {
  id: string;
  name: string;
  number: string;
  role: string;
  team: 'A' | 'B';
  rig: ArticulatedPlayerRig;
  visionCone: THREE.Mesh;
  hitMesh: THREE.Mesh;
  kind: 'rondo_outer' | 'rondo_press' | 'formation' | 'agility' | 'gym_squat';
  center: THREE.Vector3;
  radiusX: number;
  radiusZ: number;
  phaseOffset: number;
  speed: number;
  basePos: THREE.Vector3;
  currentSpeedMps: number;
  heartRateBpm: number;
}

export interface AnimatedSwimmer {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  laneX: number;
  minZ: number;
  maxZ: number;
  speed: number;
  phase: number;
}

export interface AnimatedSprinter {
  rig: ArticulatedPlayerRig;
  laneZ: number;
  minX: number;
  maxX: number;
  speed: number;
  phase: number;
}

export interface CityVehicle {
  group: THREE.Group;
  progress: number;
  speed: number;
  laneOffset: number;
}

export interface ChallengeTarget {
  id: string;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  ampY: number;
  ampZ: number;
  freq: number;
  phase: number;
  points: number;
  radius: number;
}

export interface SquadRosterSeed {
  name: string;
  number: string;
}

export interface ComplexWorldRefs {
  root: THREE.Group;
  skyMesh: THREE.Mesh;
  skyMaterial: THREE.ShaderMaterial;
  pitchMaterial: THREE.MeshStandardMaterial;
  poolWaterMaterial: THREE.MeshPhysicalMaterial;
  buildingWindowMaterial: THREE.MeshStandardMaterial;
  streetLampMaterial: THREE.MeshStandardMaterial;
  stadiumOrigin: THREE.Vector3;
  pitchActors: AnimatedActor[];
  agilityActors: AnimatedActor[];
  gymActor: AnimatedActor | null;
  gymBarbellGroup: THREE.Group;
  medHoloGroup: THREE.Group;
  fountainWater: THREE.Mesh;
  fountainSpray: THREE.Mesh;
  heliMainRotor: THREE.Group;
  heliTailRotor: THREE.Mesh;
  swimmers: AnimatedSwimmer[];
  sprinters: AnimatedSprinter[];
  cityVehicles: CityVehicle[];
  tennisBall: THREE.Mesh;
  volleyball: THREE.Mesh;
  tvBeaconMat: THREE.MeshBasicMaterial;
  cornerFlags: THREE.Mesh[];
  crowdInstanced: THREE.InstancedMesh;
  crowdBaseTransforms: Array<{ x: number; y: number; z: number; rotY: number; phase: number; scale: number }>;
  rondoBall: THREE.Group;
  auxBall: THREE.Group;
  challengeBall: THREE.Group;
  challengeReticle: THREE.Mesh;
  challengePreviewLine: THREE.Line;
  challengePreviewPositions: Float32Array;
  challengeGK: ArticulatedPlayerRig;
  challengeWallGroup: THREE.Group;
  challengeTargets: ChallengeTarget[];
  hitBurstPoints: THREE.Points;
  hitBurstPositions: Float32Array;
  hitBurstVelocities: Float32Array;
  hitBurstLife: { remaining: number };
  rainPoints: THREE.Points;
  rainPositions: Float32Array;
  explodedTargets: ExplodedTarget[];
  floodlightCones: THREE.Mesh[];
  floodlightSpots: THREE.SpotLight[];
  floodlightMaterials: THREE.MeshStandardMaterial[];
  beaconMeshes: Array<{ zoneId: ComplexZoneId; group: THREE.Group; hitMesh: THREE.Mesh; ring: THREE.Mesh }>;
  actorHitMeshes: THREE.Mesh[];
  gridOverlay: THREE.Group;
  tacticalZonesOverlay: THREE.Group;
  passLinesOverlay: THREE.Group;
  passLineSegments: THREE.LineSegments;
  passLinePositions: Float32Array;
  safetyOverlay: THREE.Group;
  treesInstanced: THREE.Group;
  measureGroup: THREE.Group;
  measurePointA: THREE.Mesh;
  measurePointB: THREE.Mesh;
  measureBeam: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
}

const STADIUM_Z = -26;

// Reusable scratch vectors to eliminate per-frame GC allocations
const _scratchA = new THREE.Vector3();
const _scratchB = new THREE.Vector3();
const _scratchDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _posVec = new THREE.Vector3();

function createAtmosphericSkyDome(): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const initCfg = LIGHTING_PRESETS.dia;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(initCfg.skyTopHex) },
      uHorizonColor: { value: new THREE.Color(initCfg.skyHorizonHex) },
      uSunColor: { value: new THREE.Color(initCfg.sunDiscHex) },
      uSunDir: { value: new THREE.Vector3(...initCfg.sunPos).normalize() },
      uStarsOpacity: { value: initCfg.starsOpacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uStarsOpacity;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 1.15 + 0.08, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.62));

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunDot, 28.0) * 0.55;
        sky += uSunColor * smoothstep(0.9965, 0.9992, sunDot) * 0.9;

        if (uStarsOpacity > 0.01 && dir.y > 0.04) {
          vec3 grid = floor(dir * 165.0);
          float n = hash(grid);
          if (n > 0.992) {
            float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + n * 100.0);
            sky += vec3(0.92, 0.96, 1.0) * twinkle * uStarsOpacity * smoothstep(0.04, 0.35, dir.y);
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(460, 32, 20), material);
  mesh.frustumCulled = false;
  return { mesh, material };
}

function makeCampusGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#14261c';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 7919) % 1024;
    const y = (i * 6271) % 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 197, 94, 0.05)' : 'rgba(6, 12, 9, 0.14)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function makePlazaPavingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#273244';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#1b2434';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 8);
  return tex;
}

function makeRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b212c';
  ctx.fillRect(0, 0, 512, 256);

  // Side edges
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 10, 512, 6);
  ctx.fillRect(0, 240, 512, 6);

  // Center double yellow
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 122, 512, 4);
  ctx.fillRect(0, 130, 512, 4);

  // Dashed lane lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
  for (let x = 16; x < 512; x += 64) {
    ctx.fillRect(x, 66, 32, 4);
    ctx.fillRect(x, 186, 32, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(18, 1);
  return tex;
}

function makeBuildingFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 20; row++) {
    for (let col = 0; col < 8; col++) {
      const lit = (row * 13 + col * 7) % 5 !== 0;
      const warm = (row + col * 3) % 4 === 0;
      const x = 10 + col * 30, y = 10 + row * 25;
      const glass = ctx.createLinearGradient(x,y,x+18,y+16);
      glass.addColorStop(0, lit ? (warm ? '#e6bf81' : '#96bfd0') : '#40586c');
      glass.addColorStop(0.45, lit ? '#7696a7' : '#263e51');
      glass.addColorStop(1, '#172a3a');
      ctx.fillStyle = '#526370'; ctx.fillRect(x-1,y-1,23,18);
      ctx.fillStyle = glass; ctx.fillRect(x,y,20,15);
      ctx.fillStyle = 'rgba(211,228,235,.24)'; ctx.fillRect(x+9,y,1,15);
      ctx.fillStyle = 'rgba(4,12,20,.65)'; ctx.fillRect(x-1,y+15,23,2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePoolTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(0, 0, 512, 512);

  // Tile grid + 8 lane lines
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  for (let lane = 0; lane < 8; lane++) {
    const cx = 32 + lane * 64;
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(cx - 4, 28, 8, 456);
    ctx.fillRect(cx - 14, 28, 28, 8);
    ctx.fillRect(cx - 14, 476, 28, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

function makeTennisTexture(surfaceColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 512, 1024);

  ctx.fillStyle = surfaceColor;
  ctx.fillRect(58, 92, 396, 840);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(58, 92, 396, 840);
  // Singles sidelines
  ctx.beginPath();
  ctx.moveTo(106, 92);
  ctx.lineTo(106, 932);
  ctx.moveTo(406, 92);
  ctx.lineTo(406, 932);
  // Service lines
  ctx.moveTo(106, 302);
  ctx.lineTo(406, 302);
  ctx.moveTo(106, 722);
  ctx.lineTo(406, 722);
  // Center service line & net line
  ctx.moveTo(256, 302);
  ctx.lineTo(256, 722);
  ctx.moveTo(58, 512);
  ctx.lineTo(454, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

function makeRugbyTurfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  for (let s = 0; s < 10; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#166534' : '#15803d';
    ctx.fillRect(s * 102.4, 0, 103, 512);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 32, 960, 448);
  // Try lines + 22m + half
  [120, 260, 512, 764, 904].forEach((lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, 32);
    ctx.lineTo(lx, 480);
    ctx.stroke();
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

function makeAthleticsTrackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  for (let lane = 0; lane <= 6; lane++) {
    const y = 16 + lane * 37;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }
  // Finish line checks
  ctx.fillStyle = '#ffffff';
  for (let y = 16; y < 238; y += 14) {
    ctx.fillRect(920, y, 8, 7);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

function makeHelipadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 256, 200, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(160, 145, 38, 222);
  ctx.fillRect(314, 145, 38, 222);
  ctx.fillRect(160, 238, 192, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  return tex;
}

function makeCrestEmblemTexture(
  clubName: string,
  initials: string,
  primaryHex: string,
  secondaryHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = secondaryHex;
  ctx.beginPath();
  ctx.moveTo(512, 0);
  ctx.lineTo(512, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.arc(256, 256, 185, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#f8fafc';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 132px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials.slice(0, 3).toUpperCase(), 256, 236);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(clubName.slice(0, 22).toUpperCase(), 256, 355);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGymTelemetryTexture(clubName: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 992, 480);

  ctx.fillStyle = '#2E8B6D';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.fillText(`LAB VBT & FUERZA · ${clubName.toUpperCase().slice(0, 20)}`, 44, 70);

  const bars = [
    { label: 'POTENCIA MEDIA (W)', val: '965 W', pct: 0.86, color: '#2E8B6D' },
    { label: 'VELOCIDAD BARRA (m/s)', val: '0.92 m/s', pct: 0.78, color: '#5A9BE2' },
    { label: 'ZONA CARDÍACA PLANTEL', val: '158 LPM', pct: 0.72, color: '#C68A32' },
    { label: 'DISPONIBILIDAD FÍSICA', val: '95%', pct: 0.95, color: '#735EC2' },
  ];

  bars.forEach((b, i) => {
    const y = 135 + i * 86;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(b.label, 44, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(b.val, 820, y);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(44, y + 14, 920, 18);
    ctx.fillStyle = b.color;
    ctx.fillRect(44, y + 14, Math.round(920 * b.pct), 18);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHoloTacticalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#04121d';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#5A9BE2';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 280);
  ctx.beginPath();
  ctx.moveTo(256, 20);
  ctx.lineTo(256, 300);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 160, 42, 0, Math.PI * 2);
  ctx.stroke();

  const pts = [
    [90, 160],
    [175, 80],
    [175, 240],
    [290, 115],
    [290, 205],
    [390, 160],
  ];
  ctx.strokeStyle = '#C68A32';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(90, 160);
  ctx.lineTo(175, 80);
  ctx.lineTo(290, 115);
  ctx.lineTo(390, 160);
  ctx.stroke();
  ctx.setLineDash([]);

  pts.forEach(([x, y]) => {
    ctx.fillStyle = '#2E8B6D';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Strict spatial boundary check: guarantees trees/props NEVER clip into stands, pools, courts, roads or buildings
function isProtectedCampusOrRoad(x: number, z: number): boolean {
  // Entire inner sports campus core (-102..102 X, -80..100 Z)
  if (x > -104 && x < 104 && z > -82 && z < 102) return true;
  // Ring boulevard road bands
  if (Math.abs(x + 112) < 9 || Math.abs(x - 112) < 9) return true;
  if (Math.abs(z + 90) < 9 || Math.abs(z - 110) < 9) return true;
  // Cross avenues
  if (Math.abs(x) < 9 || Math.abs(z - 12) < 9) return true;
  // North-East City Lake
  if (x > 128 && x < 210 && z > -185 && z < -112) return true;
  return false;
}

export function buildComplex3DWorld(
  clubName: string,
  crestInitials: string,
  primaryColor: string,
  secondaryColor: string,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  rosterSeed: SquadRosterSeed[] = []
): ComplexWorldRefs {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const explodedTargets: ExplodedTarget[] = [];
  const floodlightCones: THREE.Mesh[] = [];
  const floodlightSpots: THREE.SpotLight[] = [];
  const floodlightMaterials: THREE.MeshStandardMaterial[] = [];
  const actorHitMeshes: THREE.Mesh[] = [];

  // Atmospheric Sky Dome
  const sky = createAtmosphericSkyDome();
  root.add(sky.mesh);
  disposables.push(sky.mesh.geometry, sky.material);

  const shadowTex = createContactShadowTexture();
  const netTex = createGoalNetTexture();
  const groundTex = makeCampusGroundTexture(maxAnisotropy);
  const plazaTex = makePlazaPavingTexture(maxAnisotropy);
  const roadTex = makeRoadTexture(maxAnisotropy);
  const facadeTex = makeBuildingFacadeTexture(maxAnisotropy);
  const poolTex = makePoolTexture(maxAnisotropy);
  const tennisHardTex = makeTennisTexture('#1d4ed8', maxAnisotropy);
  const tennisClayTex = makeTennisTexture('#b45309', maxAnisotropy);
  const rugbyTex = makeRugbyTurfTexture(maxAnisotropy);
  const trackTex = makeAthleticsTrackTexture(maxAnisotropy);
  const helipadTex = makeHelipadTexture(maxAnisotropy);
  const emblemTex = makeCrestEmblemTexture(clubName, crestInitials, primaryColor, secondaryColor);
  const gymTelTex = makeGymTelemetryTexture(clubName);
  const holoTex = makeHoloTacticalTexture();
  const bannerTex = createPerimeterBannerTexture(clubName, crestInitials, primaryColor || '#2E8B6D');
  const scoreboardTex = createScoreboardTexture(clubName, crestInitials, 'ESTADIO CENTRAL', primaryColor || '#2E8B6D');
  disposables.push(
    shadowTex,
    netTex,
    groundTex,
    plazaTex,
    roadTex,
    facadeTex,
    poolTex,
    tennisHardTex,
    tennisClayTex,
    rugbyTex,
    trackTex,
    helipadTex,
    emblemTex,
    gymTelTex,
    holoTex,
    bannerTex,
    scoreboardTex
  );

  // Shared PBR Materials
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, metalness: 0.08 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.05 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.78 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.45 });
  const deckStoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.04 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 });
  const accentPrimaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryColor || '#2E8B6D'),
    roughness: 0.46,
    metalness: 0.16,
  });
  const accentSecondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondaryColor || '#0f172a'),
    roughness: 0.52,
    metalness: 0.18,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.5,
    ior: 1.5,
    thickness: 0.4,
    depthWrite: false,
  });
  const visionConeMat = new THREE.MeshBasicMaterial({
    color: 0x5A9BE2,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const buildingWindowMaterial = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.32,
    metalness: 0.45,
    emissive: 0x1e293b,
    emissiveMap: facadeTex,
    emissiveIntensity: 0.35,
  });
  const streetLampMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  disposables.push(
    concreteMat,
    sidewalkMat,
    darkSteelMat,
    brushedSteelMat,
    roofMat,
    deckStoneMat,
    whiteTrimMat,
    accentPrimaryMat,
    accentSecondaryMat,
    glassMat,
    visionConeMat,
    buildingWindowMaterial,
    streetLampMaterial
  );

  // ---------------------------------------------------------------------------
  // 1. EXPANSIVE METROPOLIS GROUND & CENTRAL SPORTS CAMPUS PLAZA
  // ---------------------------------------------------------------------------
  const grassDetail = citySurface('grass', [100, 100]);
  const stoneDetail = citySurface('stone', [12, 12]);
  disposables.push(stoneDetail.map, stoneDetail.normal);
  buildingWindowMaterial.normalMap = stoneDetail.normal;
  buildingWindowMaterial.normalScale.set(0.08, 0.08);
  concreteMat.normalMap = stoneDetail.normal; concreteMat.normalScale.set(0.25,0.25);
  sidewalkMat.normalMap = stoneDetail.normal; sidewalkMat.normalScale.set(0.3,0.3);
  disposables.push(grassDetail.map, grassDetail.normal);
  const terrainMat = new THREE.MeshStandardMaterial({
    map: grassDetail.map,
    normalMap: grassDetail.normal, normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.94,
    metalness: 0.0,
  });
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(680, 660), terrainMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = -0.08;
  terrain.receiveShadow = true;
  root.add(terrain);
  disposables.push(terrain.geometry, terrainMat);

  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.8,
    metalness: 0.06,
  });
  // Main Sports Campus Paved Apron (X ∈ [-100, +100], Z ∈ [-79, +99])
  const campusBase = new THREE.Mesh(new THREE.BoxGeometry(200, 0.08, 178), plazaMat);
  campusBase.position.set(0, -0.03, 10);
  campusBase.receiveShadow = true;
  root.add(campusBase);
  disposables.push(campusBase.geometry, plazaMat);

  // ---------------------------------------------------------------------------
  // 2. ZONA ESTADIO: MAIN FOOTBALL PITCH (Centered at x = -8, z = -26)
  //    Pitch Z bounds: [-60, +8]. North Stand: [-75, -63]. South Stand: [+11.5, +19.5]
  //    Completely clear of Central Plaza (Z: +22..+40) & all South Courts (Z >= +44)!
  // ---------------------------------------------------------------------------
  const stadiumOrigin = new THREE.Vector3(-8, 0, STADIUM_Z);
  const stadiumGroup = new THREE.Group();
  stadiumGroup.position.copy(stadiumOrigin);
  root.add(stadiumGroup);

  const futbolSpec = SPORT_FIELD_SPECS.futbol;
  const pitchTex = createSportSurfaceTexture(futbolSpec, maxAnisotropy);
  const pitchMaterial = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.86,
    metalness: 0.05,
  });
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(futbolSpec.lengthM + 10, futbolSpec.widthM + 8),
    pitchMaterial
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.03;
  pitchMesh.receiveShadow = true;
  stadiumGroup.add(pitchMesh);
  disposables.push(pitchTex, pitchMaterial, pitchMesh.geometry);

  // 4 Waving Corner Flags
  const cornerFlags: THREE.Mesh[] = [];
  const flagPoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8);
  const flagClothGeo = new THREE.PlaneGeometry(0.55, 0.36, 4, 2);
  const flagMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryColor || '#C83246'),
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  const cornerCoords: Array<[number, number]> = [
    [-futbolSpec.lengthM / 2, -futbolSpec.widthM / 2],
    [futbolSpec.lengthM / 2, -futbolSpec.widthM / 2],
    [-futbolSpec.lengthM / 2, futbolSpec.widthM / 2],
    [futbolSpec.lengthM / 2, futbolSpec.widthM / 2],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(flagPoleGeo, brushedSteelMat);
    pole.position.set(cx, 0.78, cz);
    const cloth = new THREE.Mesh(flagClothGeo, flagMat);
    cloth.position.set(cx + 0.28, 1.38, cz);
    stadiumGroup.add(pole, cloth);
    cornerFlags.push(cloth);
  });
  disposables.push(flagPoleGeo, flagClothGeo, flagMat);

  // Goals at East/West ends of main pitch
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.65 });
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(postMat, netMat);

  [-1, 1].forEach((side) => {
    const goalGroup = new THREE.Group();
    const gx = side * (futbolSpec.lengthM / 2);
    goalGroup.position.set(gx, 0.03, 0);
    if (side === -1) goalGroup.rotation.y = Math.PI;

    const gw = 7.32;
    const gh = 2.44;
    const gd = 2.1;
    const postGeo = new THREE.CylinderGeometry(0.075, 0.075, gh, 12);
    const barGeo = new THREE.CylinderGeometry(0.075, 0.075, gw + 0.15, 12);

    const pLeft = new THREE.Mesh(postGeo, postMat);
    pLeft.position.set(0, gh / 2, -gw / 2);
    pLeft.castShadow = true;
    const pRight = new THREE.Mesh(postGeo, postMat);
    pRight.position.set(0, gh / 2, gw / 2);
    pRight.castShadow = true;
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, gh, 0);
    crossbar.castShadow = true;

    const netBack = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), netMat);
    netBack.position.set(gd, gh / 2, 0);
    netBack.rotation.y = Math.PI / 2;
    const netTop = new THREE.Mesh(new THREE.PlaneGeometry(gd, gw), netMat);
    netTop.position.set(gd / 2, gh, 0);
    netTop.rotation.x = Math.PI / 2;
    const netSideL = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh), netMat);
    netSideL.position.set(gd / 2, gh / 2, -gw / 2);
    const netSideR = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh), netMat);
    netSideR.position.set(gd / 2, gh / 2, gw / 2);

    goalGroup.add(pLeft, pRight, crossbar, netBack, netTop, netSideL, netSideR);
    stadiumGroup.add(goalGroup);
    disposables.push(postGeo, barGeo, netBack.geometry, netTop.geometry, netSideL.geometry);
  });

  // LED Perimeter Advertising Boards
  const ledMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.35,
    emissive: new THREE.Color(primaryColor || '#2E8B6D'),
    emissiveIntensity: 0.2,
  });
  disposables.push(ledMat);
  [-1, 1].forEach((zSign) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(92, 0.95, 0.3), ledMat);
    board.position.set(0, 0.5, zSign * (futbolSpec.widthM / 2 + 2.2));
    board.castShadow = true;
    stadiumGroup.add(board);
    disposables.push(board.geometry);
  });

  // Grandstands + Animated Crowd Spectators (Strict non-overlapping Z bounds!)
  // North stand: 4 tiers. South stand: 3 compact VIP tiers (stops cleanly at Z=+19.5!)
  const crowdTransforms: ComplexWorldRefs['crowdBaseTransforms'] = [];
  [-1, 1].forEach((zSign) => {
    const isSouth = zSign === 1;
    const tiers = isSouth ? 3 : 4;
    const standGroup = new THREE.Group();
    const standZ = zSign * (futbolSpec.widthM / 2 + 5.0); // ±39 relative to stadiumOrigin
    standGroup.position.set(0, 0, standZ);
    if (isSouth) standGroup.rotation.y = Math.PI;

    for (let t = 0; t < tiers; t++) {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(88, 1.2, 2.5), concreteMat);
      riser.position.set(0, 0.6 + t * 1.05, -t * 2.15 - 1.2);
      riser.castShadow = true;
      riser.receiveShadow = true;
      const seatRow = new THREE.Mesh(
        new THREE.BoxGeometry(86, 0.22, 1.0),
        t % 2 === 0 ? accentPrimaryMat : accentSecondaryMat
      );
      seatRow.position.set(0, 1.3 + t * 1.05, -t * 2.15 - 1.2);
      standGroup.add(riser, seatRow);
      disposables.push(riser.geometry, seatRow.geometry);

      for (let sx = -40; sx <= 40; sx += 2.2) {
        if ((Math.abs(sx) * 7 + t) % 5 === 0) continue;
        const localZ = -t * 2.15 - 1.2;
        const worldZ = isSouth ? standZ - localZ : standZ + localZ;
        crowdTransforms.push({
          x: stadiumOrigin.x + sx,
          y: 1.75 + t * 1.05,
          z: stadiumOrigin.z + worldZ,
          rotY: isSouth ? Math.PI : 0,
          phase: sx * 0.2 + t * 0.8,
          scale: 0.9 + ((Math.abs(sx) + t) % 3) * 0.08,
        });
      }
    }

    const backZ = -(tiers * 2.15 + 0.8);
    const backH = isSouth ? 5.2 : 6.8;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(88, backH, 0.6), concreteMat);
    backWall.position.set(0, backH / 2, backZ);
    backWall.castShadow = true;
    standGroup.add(backWall);
    disposables.push(backWall.geometry);

    for (let p = -36; p <= 36; p += 18) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, backH + 1.5, 10), darkSteelMat);
      col.position.set(p, (backH + 1.5) / 2, backZ + 0.5);
      col.castShadow = true;
      standGroup.add(col);
      disposables.push(col.geometry);
    }

    const canopyY = backH + 1.5;
    const canopyDepth = isSouth ? 7.8 : 11.2;
    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(0, canopyY, backZ / 2 - 0.3);
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(90, 0.4, canopyDepth), roofMat);
    roofSlab.rotation.x = 0.06;
    roofSlab.castShadow = true;
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(90.4, 0.26, 0.35), accentPrimaryMat);
    roofTrim.position.set(0, -0.3, canopyDepth / 2 - 0.1);
    canopyGroup.add(roofSlab, roofTrim);
    standGroup.add(canopyGroup);
    explodedTargets.push({ object: canopyGroup, baseY: canopyY, liftY: 14 });
    disposables.push(roofSlab.geometry, roofTrim.geometry);

    stadiumGroup.add(standGroup);
  });

  // Instanced Crowd Silhouettes
  const fanGeo = new THREE.CapsuleGeometry(0.22, 0.5, 4, 6);
  const fanMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const crowdInstanced = new THREE.InstancedMesh(fanGeo, fanMat, crowdTransforms.length);
  crowdInstanced.frustumCulled = false;
  const colPrim = new THREE.Color(primaryColor || '#2E8B6D');
  const colSec = new THREE.Color(secondaryColor || '#1e293b');
  const colWhite = new THREE.Color(0xf8fafc);

  crowdTransforms.forEach((ct, idx) => {
    _posVec.set(ct.x, ct.y, ct.z);
    _quat.setFromAxisAngle(_upAxis, ct.rotY);
    _scaleVec.setScalar(ct.scale);
    _mat4.compose(_posVec, _quat, _scaleVec);
    crowdInstanced.setMatrixAt(idx, _mat4);
    const palettePick = idx % 4;
    crowdInstanced.setColorAt(idx, palettePick === 0 ? colPrim : palettePick === 1 ? colSec : colWhite);
  });
  crowdInstanced.instanceMatrix.needsUpdate = true;
  if (crowdInstanced.instanceColor) crowdInstanced.instanceColor.needsUpdate = true;
  crowdInstanced.computeBoundingSphere();
  root.add(crowdInstanced);
  disposables.push(fanGeo, fanMat);

  // Main Stadium Scoreboard Tower (West End)
  const sbGroup = new THREE.Group();
  sbGroup.position.set(-futbolSpec.lengthM / 2 - 6.5, 0, 0);
  const sbMast = new THREE.Mesh(new THREE.BoxGeometry(1.3, 9.5, 1.3), darkSteelMat);
  sbMast.position.set(0, 4.75, 0);
  const sbScreenMat = new THREE.MeshStandardMaterial({
    map: scoreboardTex,
    roughness: 0.3,
    emissive: 0x111827,
    emissiveIntensity: 0.4,
  });
  const sbScreen = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.0, 11.0), sbScreenMat);
  sbScreen.position.set(0.4, 9.2, 0);
  sbGroup.add(sbMast, sbScreen);
  stadiumGroup.add(sbGroup);
  disposables.push(sbMast.geometry, sbScreen.geometry, sbScreenMat);

  // Team Dugouts (South Touchline)
  [-14, 14].forEach((dx, idx) => {
    const dugout = new THREE.Group();
    dugout.position.set(dx, 0.03, futbolSpec.widthM / 2 + 1.9);
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.2, 2.0), concreteMat);
    base.position.y = 0.1;
    const back = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.0, 0.16), glassMat);
    back.position.set(0, 1.1, 0.9);
    back.renderOrder = 3;
    const hood = new THREE.Mesh(
      new THREE.BoxGeometry(8.7, 0.14, 2.2),
      idx === 0 ? accentPrimaryMat : accentSecondaryMat
    );
    hood.position.set(0, 2.15, 0.1);
    dugout.add(base, back, hood);
    stadiumGroup.add(dugout);
    disposables.push(base.geometry, back.geometry, hood.geometry);
  });

  // 4 Floodlight Towers (Corners of Main Stadium)
  const towerCorners: Array<[number, number]> = [
    [-55, -39],
    [55, -39],
    [-55, 37],
    [55, 37],
  ];
  towerCorners.forEach(([tx, tz], idx) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    tower.lookAt(0, 0, 0);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.8, 8), concreteMat);
    plinth.position.y = 0.9;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.65, 23, 10), brushedSteelMat);
    mast.position.y = 12.4;
    mast.castShadow = !isSoftwareGl;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 24.2, 0);
    const rigFrame = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 0.5), darkSteelMat);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xfef08a,
      emissiveIntensity: 0.1,
      roughness: 0.2,
    });
    floodlightMaterials.push(lampMat);
    const lampPanel = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.9, 0.2), lampMat);
    lampPanel.position.z = 0.22;

    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(16, 36, 18, 1, true), coneMat);
    cone.position.set(0, -11, 14);
    cone.rotation.x = -Math.PI * 0.34;
    cone.visible = false;
    floodlightCones.push(cone);

    headGroup.add(rigFrame, lampPanel, cone);
    tower.add(plinth, mast, headGroup);
    explodedTargets.push({ object: headGroup, baseY: 24.2, liftY: 29 });

    if (idx === 0 || idx === 3) {
      const spot = new THREE.SpotLight(0xfffbeb, 0, 145, Math.PI / 4, 0.55, 1.1);
      spot.position.set(stadiumOrigin.x + tx, 24.2, stadiumOrigin.z + tz);
      spot.target.position.copy(stadiumOrigin);
      root.add(spot, spot.target);
      floodlightSpots.push(spot);
    }

    stadiumGroup.add(tower);
    disposables.push(plinth.geometry, mast.geometry, rigFrame.geometry, lampPanel.geometry, lampMat, cone.geometry, coneMat);
  });

  // Build 11 Team A Players + 3 Pressing Defenders
  const pitchActors: AnimatedActor[] = [];
  const createActorWithVisionAndHit = (
    id: string,
    num: string,
    name: string,
    role: string,
    team: 'A' | 'B',
    primary: string,
    trim: string,
    kind: AnimatedActor['kind'],
    center: THREE.Vector3,
    radiusX: number,
    radiusZ: number,
    phaseOffset: number,
    speed: number
  ): AnimatedActor => {
    const pData: TacticalPlayer = {
      id,
      team,
      number: num,
      name,
      roleLabel: role,
      lineGroup: 'Mediocampistas',
      visible: true,
      x: 50,
      z: 50,
      yawDeg: 0,
      heightScale: 1,
      keypoints: [],
    };
    const rig = createArticulatedPlayerRig(
      pData,
      {
        name: team === 'A' ? clubName : 'Rival',
        primaryColor: primary,
        secondaryColor: trim,
        shortsColor: '#0f172a',
        socksColor: primary,
        gkColor: '#C68A32',
        visible: true,
      },
      shadowTex
    );

    const vCone = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 18, -Math.PI * 0.22, Math.PI * 0.44),
      visionConeMat
    );
    vCone.rotation.x = -Math.PI / 2;
    vCone.rotation.z = -Math.PI / 2;
    vCone.position.y = 0.05;
    vCone.visible = false;
    rig.root.add(vCone);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 2.2, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.1;
    hitMesh.layers.enable(2);
    hitMesh.userData = { actorId: id };
    rig.root.add(hitMesh);
    actorHitMeshes.push(hitMesh);
    disposables.push(vCone.geometry, hitMesh.geometry);

    return {
      id,
      name,
      number: num,
      role,
      team,
      rig,
      visionCone: vCone,
      hitMesh,
      kind,
      center,
      radiusX,
      radiusZ,
      phaseOffset,
      speed,
      basePos: new THREE.Vector3(),
      currentSpeedMps: 4.5,
      heartRateBpm: 148 + ((Number(num) || 7) % 5) * 6,
    };
  };

  const default433 = FORMATION_SHAPES_3D['4-3-3'];
  for (let i = 0; i < 11; i++) {
    const fSlot = default433[i];
    const roster = rosterSeed[i];
    const numStr = roster?.number || String(fSlot.num);
    const nameStr = roster?.name || `Jugador #${numStr}`;
    const isOuterRondo = i >= 1 && i <= 6;
    const actor = createActorWithVisionAndHit(
      `pitch_a_${i}`,
      numStr,
      nameStr,
      fSlot.role,
      'A',
      i === 0 ? '#C68A32' : primaryColor || '#3B7DDD',
      '#ffffff',
      isOuterRondo ? 'rondo_outer' : 'formation',
      new THREE.Vector3(-12, 0, 0),
      14,
      11,
      ((i - 1) * Math.PI * 2) / 6,
      0.48
    );
    stadiumGroup.add(actor.rig.root);
    pitchActors.push(actor);
  }

  for (let i = 0; i < 3; i++) {
    const actor = createActorWithVisionAndHit(
      `pitch_b_${i}`,
      String(i + 7),
      `Presión #${i + 7}`,
      'PRES',
      'B',
      '#C94040',
      '#fef2f2',
      'rondo_press',
      new THREE.Vector3(-12, 0, 0),
      5.8,
      4.5,
      (i * Math.PI * 2) / 3 + 0.5,
      -0.76
    );
    stadiumGroup.add(actor.rig.root);
    pitchActors.push(actor);
  }

  const rondoBall = create3DBallMesh('rondo_ball', futbolSpec, '#ffffff', shadowTex);
  stadiumGroup.add(rondoBall);

  // ---------------------------------------------------------------------------
  // 3. ZONA NATACIÓN: OPEN-AIR OLYMPIC AQUATIC CENTER (x = +78, z = -28)
  //    X ∈ [+60, +96], Z ∈ [-52, -4] — ZERO ROOFS OR STRUCTURES BLOCKING POOLS!
  // ---------------------------------------------------------------------------
  const poolGroup = new THREE.Group();
  poolGroup.position.set(78, 0, -28);
  root.add(poolGroup);

  const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(36, 0.25, 48), deckStoneMat);
  poolDeck.position.y = 0.125;
  poolDeck.receiveShadow = true;
  poolGroup.add(poolDeck);
  disposables.push(poolDeck.geometry);

  // Olympic 8-Lane Swimming Pool (18m wide X × 28m long Z)
  const poolBasinMat = new THREE.MeshStandardMaterial({ map: poolTex, roughness: 0.45 });
  const poolBasin = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), poolBasinMat);
  poolBasin.rotation.x = -Math.PI / 2;
  poolBasin.position.set(-4, 0.27, -4);

  const waterDetail = citySurface('water', [3, 5]);
  disposables.push(waterDetail.map, waterDetail.normal);
  const poolWaterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    normalMap: waterDetail.normal, normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.08,
    metalness: 0.08,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), poolWaterMaterial);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(-4, 0.38, -4);
  poolWater.renderOrder = 2;

  // Raised White Marble Pool Coping Rim
  const rimH = 0.42;
  const rimN = new THREE.Mesh(new THREE.BoxGeometry(19.2, rimH, 0.6), whiteTrimMat);
  rimN.position.set(-4, rimH / 2, -18.3);
  const rimS = new THREE.Mesh(new THREE.BoxGeometry(19.2, rimH, 0.6), whiteTrimMat);
  rimS.position.set(-4, rimH / 2, 10.3);
  const rimW = new THREE.Mesh(new THREE.BoxGeometry(0.6, rimH, 29.2), whiteTrimMat);
  rimW.position.set(-13.3, rimH / 2, -4);
  const rimE = new THREE.Mesh(new THREE.BoxGeometry(0.6, rimH, 29.2), whiteTrimMat);
  rimE.position.set(5.3, rimH / 2, -4);
  poolGroup.add(poolBasin, poolWater, rimN, rimS, rimW, rimE);
  disposables.push(
    poolBasin.geometry,
    poolBasinMat,
    poolWater.geometry,
    poolWaterMaterial,
    rimN.geometry,
    rimS.geometry,
    rimW.geometry,
    rimE.geometry
  );

  // Floating Lane Dividers (7 ropes) + 8 Starting Blocks
  const laneRopeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 });
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
  const ropeGeo = new THREE.CylinderGeometry(0.05, 0.05, 27.6, 8);
  const blockGeo = new THREE.BoxGeometry(0.65, 0.58, 0.75);
  disposables.push(laneRopeMat, buoyMat, ropeGeo, blockGeo);

  for (let l = 1; l < 8; l++) {
    const lx = -13 + l * 2.25;
    const rope = new THREE.Mesh(ropeGeo, l % 2 === 0 ? laneRopeMat : buoyMat);
    rope.rotation.x = Math.PI / 2;
    rope.position.set(lx, 0.39, -4);
    poolGroup.add(rope);
  }
  for (let l = 0; l < 8; l++) {
    const lx = -11.88 + l * 2.25;
    const startBlock = new THREE.Mesh(blockGeo, whiteTrimMat);
    startBlock.position.set(lx, 0.55, -18.3);
    poolGroup.add(startBlock);
  }

  // Secondary Hydrotherapy / Recovery Pool (South Deck: 18m × 8m)
  const hydroBasin = new THREE.Mesh(new THREE.PlaneGeometry(18, 8.2), poolBasinMat);
  hydroBasin.rotation.x = -Math.PI / 2;
  hydroBasin.position.set(-4, 0.27, 17.5);
  const hydroWater = new THREE.Mesh(new THREE.PlaneGeometry(18, 8.2), poolWaterMaterial);
  hydroWater.rotation.x = -Math.PI / 2;
  hydroWater.position.set(-4, 0.38, 17.5);
  const hydroRim = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.36, 9.2), whiteTrimMat);
  hydroRim.position.set(-4, 0.18, 17.5);
  // 2 Diving Springboards on West Side of Hydro/Dive end + Lifeguard Chair
  [-7.5, -0.5].forEach((bx) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 3.2), accentPrimaryMat);
    board.position.set(bx, 1.15, 11.8);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.0, 8), brushedSteelMat);
    pedestal.position.set(bx, 0.6, 12.6);
    poolGroup.add(board, pedestal);
    disposables.push(board.geometry, pedestal.geometry);
  });

  // Poolside Loungers & Parasols on East Deck (x = +10.5)
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  disposables.push(umbrellaMat);
  [-12, -4, 4, 12].forEach((lz, idx) => {
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.3, 0.85), whiteTrimMat);
    lounger.position.set(10.5, 0.4, lz);
    poolGroup.add(lounger);
    disposables.push(lounger.geometry);
    if (idx % 2 === 0) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), brushedSteelMat);
      pole.position.set(12.2, 1.5, lz);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.65, 8), umbrellaMat);
      shade.position.set(12.2, 2.75, lz);
      poolGroup.add(pole, shade);
      disposables.push(pole.geometry, shade.geometry);
    }
  });
  poolGroup.add(hydroRim, hydroBasin, hydroWater);
  disposables.push(hydroBasin.geometry, hydroWater.geometry, hydroRim.geometry);

  // 4 Animated Freestyle Swimmers inside Olympic Pool Lanes
  const swimmers: AnimatedSwimmer[] = [];
  const swimSuitMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
  disposables.push(swimSuitMat, skinMat);
  [1, 3, 4, 6].forEach((laneIdx, i) => {
    const swGroup = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.95, 4, 8), swimSuitMat);
    torso.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), accentPrimaryMat);
    head.position.set(0, 0.14, 0.65);
    const armGeo = new THREE.BoxGeometry(0.11, 0.11, 0.65);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.28, 0.12, 0.35);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.28, 0.12, 0.35);
    swGroup.add(torso, head, leftArm, rightArm);
    const laneX = -11.88 + laneIdx * 2.25;
    swGroup.position.set(laneX, 0.42, -4);
    poolGroup.add(swGroup);
    swimmers.push({
      group: swGroup,
      leftArm,
      rightArm,
      laneX,
      minZ: -16,
      maxZ: 8,
      speed: 1.55 + i * 0.25,
      phase: i * 1.4,
    });
    disposables.push(torso.geometry, head.geometry, armGeo);
  });

  // ---------------------------------------------------------------------------
  // 4. ZONA TENIS & PÁDEL (West Side: center x = -84, z = -26)
  //    X ∈ [-98, -70], Z ∈ [-56, +4] — Clear of Stadium Scoreboard (x = -67)
  // ---------------------------------------------------------------------------
  const racketGroup = new THREE.Group();
  racketGroup.position.set(-84, 0, -26);
  root.add(racketGroup);

  const racketPad = new THREE.Mesh(new THREE.BoxGeometry(28, 0.12, 62), concreteMat);
  racketPad.position.y = 0.06;
  racketPad.receiveShadow = true;
  racketGroup.add(racketPad);
  disposables.push(racketPad.geometry);

  // 2 Full Tennis Courts (Blue Hardcourt North, Clay South)
  const hardMat = new THREE.MeshStandardMaterial({ map: tennisHardTex, roughness: 0.72 });
  const clayMat = new THREE.MeshStandardMaterial({ map: tennisClayTex, roughness: 0.85 });
  const tNetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  disposables.push(hardMat, clayMat, tNetMat);

  [
    { z: -16, mat: hardMat },
    { z: 16, mat: clayMat },
  ].forEach((tc, idx) => {
    const court = new THREE.Mesh(new THREE.PlaneGeometry(14, 26), tc.mat);
    court.rotation.x = -Math.PI / 2;
    court.rotation.z = Math.PI / 2;
    court.position.set(-5.5, 0.14, tc.z);
    court.receiveShadow = true;

    const net = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 0.95), tNetMat);
    net.rotation.y = Math.PI / 2;
    net.position.set(-5.5, 0.62, tc.z);

    // Umpire High Chair
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 0.8), whiteTrimMat);
    chair.position.set(-5.5, 1.2, tc.z + (idx === 0 ? -7.2 : 7.2));

    racketGroup.add(court, net, chair);
    disposables.push(court.geometry, net.geometry, chair.geometry);
  });

  // Animated Tennis Ball Rally on North Hardcourt
  const tennisBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0x84cc16, emissiveIntensity: 0.45 })
  );
  tennisBall.position.set(-5.5, 1.2, -16);
  racketGroup.add(tennisBall);
  disposables.push(tennisBall.geometry);

  // 2 Glass-Walled Padel Courts (East column of Racket Zone: x = +6.5, z = -14 & +14)
  const padelTurfMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.78 });
  disposables.push(padelTurfMat);
  [-14, 14].forEach((pz) => {
    const pCourt = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 20), padelTurfMat);
    pCourt.position.set(6.8, 0.15, pz);
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(10, 3.0, 0.12), glassMat);
    wallN.position.set(6.8, 1.65, pz - 10);
    wallN.renderOrder = 3;
    const wallS = new THREE.Mesh(new THREE.BoxGeometry(10, 3.0, 0.12), glassMat);
    wallS.position.set(6.8, 1.65, pz + 10);
    wallS.renderOrder = 3;
    const pNet = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 0.88), tNetMat);
    pNet.position.set(6.8, 0.62, pz);
    racketGroup.add(pCourt, wallN, wallS, pNet);
    disposables.push(pCourt.geometry, wallN.geometry, wallS.geometry, pNet.geometry);
  });

  // ---------------------------------------------------------------------------
  // 5. ZONA MÉDICO, RECOVERY & VIDEOLAB (x = +78, z = +18)
  //    X ∈ [+67, +89], Z ∈ [+6, +30] — Cleanly between Pools (Z<=-4) and Arena (Z>=44)!
  // ---------------------------------------------------------------------------
  const medGroup = new THREE.Group();
  medGroup.position.set(78, 0, 18);
  root.add(medGroup);

  const medSlab = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 24), concreteMat);
  medSlab.position.y = 0.175;
  medSlab.receiveShadow = true;
  const medBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.4, 23), concreteMat);
  medBack.position.set(10.6, 2.9, 0);
  medBack.castShadow = true;
  const medFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 5.0, 22), glassMat);
  medFrontGlass.position.set(-10.5, 2.8, 0);
  medFrontGlass.renderOrder = 4;

  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 0.9, 14), darkSteelMat);
  tableBase.position.set(-2, 0.8, -4.5);
  const tableMat = new THREE.MeshStandardMaterial({
    map: holoTex,
    roughness: 0.2,
    emissive: 0x3B7DDD,
    emissiveIntensity: 0.55,
  });
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 3.0), tableMat);
  tableTop.position.set(-2, 1.32, -4.5);

  const medHoloGroup = new THREE.Group();
  medHoloGroup.position.set(-2, 2.25, -4.5);
  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x5A9BE2,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const holoObj = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), holoMat);
  const holoRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.0, 24),
    new THREE.MeshBasicMaterial({ color: 0x2E8B6D, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  holoRing.rotation.x = -Math.PI / 2;
  medHoloGroup.add(holoObj, holoRing);
  medGroup.add(medHoloGroup);
  disposables.push(holoObj.geometry, holoMat, holoRing.geometry);

  const cryoBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 2.2, 18), brushedSteelMat);
  cryoBase.position.set(3.5, 1.45, 4.8);
  const cryoGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.98, 0.98, 1.7, 18),
    new THREE.MeshStandardMaterial({
      color: 0x5A9BE2,
      emissive: 0x3B7DDD,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.72,
    })
  );
  cryoGlow.position.set(3.5, 1.5, 4.8);

  const physioPad = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 1.0), accentPrimaryMat);
  physioPad.position.set(-3, 1.05, 4.8);
  const physioLeg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 0.7), darkSteelMat);
  physioLeg.position.set(-3, 0.7, 4.8);

  const medRoofGroup = new THREE.Group();
  medRoofGroup.position.set(0, 5.8, 0);
  const medRoof = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.42, 25.2), roofMat);
  medRoof.castShadow = true;
  const medCross = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 1.4, 4.0),
    new THREE.MeshStandardMaterial({ color: 0xC83246, emissive: 0xB63A4E, emissiveIntensity: 0.65 })
  );
  medCross.position.set(-11.4, 0.8, 0);
  medRoofGroup.add(medRoof, medCross);
  explodedTargets.push({ object: medRoofGroup, baseY: 5.8, liftY: 13.5 });

  medGroup.add(medSlab, medBack, medFrontGlass, tableBase, tableTop, cryoBase, cryoGlow, physioPad, physioLeg, medRoofGroup);
  disposables.push(
    medSlab.geometry,
    medBack.geometry,
    medFrontGlass.geometry,
    tableBase.geometry,
    tableTop.geometry,
    tableMat,
    cryoBase.geometry,
    cryoGlow.geometry,
    physioPad.geometry,
    physioLeg.geometry,
    medRoof.geometry,
    medCross.geometry
  );

  // ---------------------------------------------------------------------------
  // 6. PLAZA CENTRAL & MONUMENTO + FUENTE (x = -8, z = +31, Z ∈ [+22, +40])
  // ---------------------------------------------------------------------------
  const plazaMonGroup = new THREE.Group();
  plazaMonGroup.position.set(-8, 0, 31);
  root.add(plazaMonGroup);

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.35, 8), concreteMat);
  step1.position.set(-9, 0.175, 0);
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.3, 0.45, 8), darkSteelMat);
  step2.position.set(-9, 0.55, 0);

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-1.35, 1.4);
  shieldShape.lineTo(1.35, 1.4);
  shieldShape.lineTo(1.35, 0.1);
  shieldShape.quadraticCurveTo(1.25, -1.1, 0, -1.65);
  shieldShape.quadraticCurveTo(-1.25, -1.1, -1.35, 0.1);
  shieldShape.closePath();
  const shieldGeom = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 3,
  });
  shieldGeom.center();
  const shieldMesh = new THREE.Mesh(shieldGeom, accentPrimaryMat);
  shieldMesh.position.set(-9, 2.75, 0);
  shieldMesh.castShadow = true;

  const emblemDiscMat = new THREE.MeshStandardMaterial({ map: emblemTex, roughness: 0.35, metalness: 0.15 });
  const emblemFront = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), emblemDiscMat);
  emblemFront.position.set(-9, 2.78, 0.36);
  const emblemBack = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), emblemDiscMat);
  emblemBack.position.set(-9, 2.78, -0.36);
  emblemBack.rotation.y = Math.PI;

  // Architectural Fountain Basin
  const fountainRim = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.32, 10, 28), concreteMat);
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.set(10, 0.25, 0);
  const fountainWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    normalMap: waterDetail.normal, normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });
  const fountainWater = new THREE.Mesh(new THREE.CircleGeometry(3.35, 28), fountainWaterMat);
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(10, 0.34, 0);
  const fountainSprayMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
    wireframe: true,
  });
  const fountainSpray = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.4, 12, 1, true), fountainSprayMat);
  fountainSpray.position.set(10, 1.45, 0);
  fountainSpray.rotation.x = Math.PI;

  plazaMonGroup.add(step1, step2, shieldMesh, emblemFront, emblemBack, fountainRim, fountainWater, fountainSpray);
  disposables.push(
    step1.geometry,
    step2.geometry,
    shieldGeom,
    emblemFront.geometry,
    emblemBack.geometry,
    emblemDiscMat,
    fountainRim.geometry,
    fountainWater.geometry,
    fountainWaterMat,
    fountainSpray.geometry,
    fountainSprayMat
  );

  // LED Walkway Bollards along Promenade
  const bollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.95, 8);
  const bollardMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x10b981,
    emissiveIntensity: 0.5,
    roughness: 0.35,
    metalness: 0.65,
  });
  const bollardPts: Array<[number, number]> = [];
  for (let bx = -90; bx <= 90; bx += 15) {
    bollardPts.push([bx, 22.5]);
    bollardPts.push([bx, 41.5]);
  }
  const bollardInst = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardPts.length);
  bollardPts.forEach(([x, z], idx) => {
    _posVec.set(x, 0.48, z);
    _quat.identity();
    _scaleVec.set(1, 1, 1);
    _mat4.compose(_posVec, _quat, _scaleVec);
    bollardInst.setMatrixAt(idx, _mat4);
  });
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardInst.computeBoundingSphere();
  root.add(bollardInst);
  disposables.push(bollardGeo, bollardMat);

  // ---------------------------------------------------------------------------
  // 7. SOUTH SPORTS ROW (Z ∈ [+45, +80]) — ALL CLEARLY SPACED, ZERO OVERLAP!
  // ---------------------------------------------------------------------------

  // 7A. BÁSQUET & VÓLEY (x = -72, z = +62 | X ∈ [-90, -54], Z ∈ [+45, +79])
  const auxGroup = new THREE.Group();
  auxGroup.position.set(-72, 0, 56);
  root.add(auxGroup);

  const basketSpec = SPORT_FIELD_SPECS.basquet;
  const auxTex = createSportSurfaceTexture(basketSpec, maxAnisotropy);
  const auxMat = new THREE.MeshStandardMaterial({ map: auxTex, roughness: 0.65, metalness: 0.04 });
  const auxFloor = new THREE.Mesh(new THREE.BoxGeometry(32, 0.14, 18), auxMat);
  auxFloor.position.y = 0.07;
  auxFloor.receiveShadow = true;
  auxGroup.add(auxFloor);
  disposables.push(auxTex, auxMat, auxFloor.geometry);

  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.6 });
  disposables.push(rimMat);
  [-1, 1].forEach((side) => {
    const hoop = new THREE.Group();
    hoop.position.set(side * 14.8, 0.14, 0);
    if (side === 1) hoop.rotation.y = Math.PI;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 1.3), accentPrimaryMat);
    base.position.set(-0.6, 0.425, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.3, 10), darkSteelMat);
    pole.position.set(-0.3, 1.65, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.14), darkSteelMat);
    arm.position.set(0.3, 3.25, 0);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 1.85), glassMat);
    board.position.set(0.95, 3.3, 0);
    board.renderOrder = 4;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 18), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(1.25, 3.05, 0);
    hoop.add(base, pole, arm, board, rim);
    auxGroup.add(hoop);
    disposables.push(base.geometry, pole.geometry, arm.geometry, board.geometry, rim.geometry);
  });

  const agilityActors: AnimatedActor[] = [];
  for (let i = 0; i < 3; i++) {
    const actor = createActorWithVisionAndHit(
      `aux_p_${i}`,
      String(14 + i),
      `Cantera #${14 + i}`,
      'BÁSQUET',
      i === 2 ? 'B' : 'A',
      i === 2 ? '#3B7DDD' : '#2E8B6D',
      '#ffffff',
      'agility',
      new THREE.Vector3(0, 0.14, 0),
      9.5,
      4.5,
      (i * Math.PI * 2) / 3,
      0.72
    );
    auxGroup.add(actor.rig.root);
    agilityActors.push(actor);
  }
  const auxBall = create3DBallMesh('aux_ball', basketSpec, '#d96b1f', shadowTex);
  auxGroup.add(auxBall);

  // Volleyball / Beach Vóley Court right south of Basketball (x = -72, z = +73.5)
  const voleyGroup = new THREE.Group();
  voleyGroup.position.set(-72, 0, 73.5);
  root.add(voleyGroup);
  const voleySpec = SPORT_FIELD_SPECS.voley;
  const voleyTex = createSportSurfaceTexture(voleySpec, maxAnisotropy);
  const voleyMat = new THREE.MeshStandardMaterial({ map: voleyTex, roughness: 0.78 });
  const voleyFloor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 11.5), voleyMat);
  voleyFloor.position.y = 0.06;
  const voleyNet = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 1.0), tNetMat);
  voleyNet.rotation.y = Math.PI / 2;
  voleyNet.position.set(0, 1.9, 0);
  const vPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.55, 8);
  const vPostL = new THREE.Mesh(vPostGeo, brushedSteelMat);
  vPostL.position.set(0, 1.3, -5.3);
  const vPostR = new THREE.Mesh(vPostGeo, brushedSteelMat);
  vPostR.position.set(0, 1.3, 5.3);
  const volleyball = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  volleyball.position.set(0, 2.7, 0);
  voleyGroup.add(voleyFloor, voleyNet, vPostL, vPostR, volleyball);
  disposables.push(voleyTex, voleyMat, voleyFloor.geometry, voleyNet.geometry, vPostGeo, volleyball.geometry);

  // 7B. POLIDEPORTIVO: RUGBY/HOCKEY + HANDBALL & AGILIDAD (x = -24, Z ∈ [+46, +79])
  // North half (z = 54): Rugby & Field Hockey Turf with H-Posts
  const rugbyGroup = new THREE.Group();
  rugbyGroup.position.set(-24, 0, 54);
  root.add(rugbyGroup);
  const rugbyMat = new THREE.MeshStandardMaterial({ map: rugbyTex, roughness: 0.84 });
  const rugbyFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), rugbyMat);
  rugbyFloor.rotation.x = -Math.PI / 2;
  rugbyFloor.position.y = 0.04;
  rugbyFloor.receiveShadow = true;
  rugbyGroup.add(rugbyFloor);
  disposables.push(rugbyMat, rugbyFloor.geometry);

  [-18.5, 18.5].forEach((hx) => {
    const hPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 8), whiteTrimMat);
    hPostL.position.set(hx, 3.1, -2.6);
    const hPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 8), whiteTrimMat);
    hPostR.position.set(hx, 3.1, 2.6);
    const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.3, 8), whiteTrimMat);
    hBar.rotation.x = Math.PI / 2;
    hBar.position.set(hx, 3.0, 0);
    rugbyGroup.add(hPostL, hPostR, hBar);
    disposables.push(hPostL.geometry, hPostR.geometry, hBar.geometry);
  });

  // South half (z = 72): Handball / Futsal Court + Agility Gear
  const handballGroup = new THREE.Group();
  handballGroup.position.set(-24, 0, 72);
  root.add(handballGroup);
  const handballSpec = SPORT_FIELD_SPECS.handball;
  const handballTex = createSportSurfaceTexture(handballSpec, maxAnisotropy);
  const handballMat = new THREE.MeshStandardMaterial({ map: handballTex, roughness: 0.65 });
  const handballFloor = new THREE.Mesh(new THREE.BoxGeometry(38, 0.12, 15), handballMat);
  handballFloor.position.y = 0.06;
  handballGroup.add(handballFloor);
  disposables.push(handballTex, handballMat, handballFloor.geometry);

  [-1, 1].forEach((side) => {
    const hg = createFieldObjectMesh(
      {
        id: `hb_goal_${side}`,
        kind: 'porteria',
        label: 'Handball',
        x: 50,
        z: 50,
        rotationDeg: side === -1 ? 90 : -90,
        scale: 0.72,
        color: '#ef4444',
        visible: true,
      },
      netTex
    );
    hg.position.set(side * 17.6, 0.12, 0);
    hg.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    handballGroup.add(hg);
  });

  // 7C. PABELLÓN GIMNASIO VBT (x = +26, z = +62 | X ∈ [+8, +44], Z ∈ [+51, +73])
  const gymGroup = new THREE.Group();
  gymGroup.position.set(26, 0, 62);
  root.add(gymGroup);

  const gymW = 36;
  const gymD = 22;
  const gymH = 7.4;

  const gymSlab = new THREE.Mesh(new THREE.BoxGeometry(gymW + 1.2, 0.35, gymD + 1.2), concreteMat);
  gymSlab.position.y = 0.175;
  gymSlab.receiveShadow = true;
  const gymFloorMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.08 });
  const gymFloor = new THREE.Mesh(new THREE.BoxGeometry(gymW - 0.6, 0.05, gymD - 0.6), gymFloorMat);
  gymFloor.position.y = 0.37;
  gymFloor.receiveShadow = true;

  const sledTrackMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.86, metalness: 0.02 });
  const sledTrack = new THREE.Mesh(new THREE.BoxGeometry(24, 0.06, 4.2), sledTrackMat);
  sledTrack.position.set(-2, 0.4, 6.2);
  sledTrack.receiveShadow = true;
  gymGroup.add(gymSlab, gymFloor, sledTrack);
  disposables.push(gymSlab.geometry, gymFloor.geometry, gymFloorMat, sledTrack.geometry, sledTrackMat);

  [-gymW / 2 + 0.4, 0, gymW / 2 - 0.4].forEach((cx) => {
    [-gymD / 2 + 0.4, gymD / 2 - 0.4].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, gymH, 0.55), darkSteelMat);
      col.position.set(cx, gymH / 2 + 0.3, cz);
      col.castShadow = true;
      gymGroup.add(col);
      disposables.push(col.geometry);
    });
  });

  const backGymWall = new THREE.Mesh(new THREE.BoxGeometry(gymW, gymH, 0.45), concreteMat);
  backGymWall.position.set(0, gymH / 2 + 0.3, gymD / 2 - 0.25);
  backGymWall.castShadow = true;
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(gymW - 1.2, gymH - 0.6, 0.14), glassMat);
  frontGlass.position.set(0, gymH / 2 + 0.3, -gymD / 2 + 0.3);
  frontGlass.renderOrder = 4;
  const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.14, gymH - 0.6, gymD - 1.2), glassMat);
  sideGlassL.position.set(-gymW / 2 + 0.3, gymH / 2 + 0.3, 0);
  sideGlassL.renderOrder = 4;
  const sideGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.14, gymH - 0.6, gymD - 1.2), glassMat);
  sideGlassR.position.set(gymW / 2 - 0.3, gymH / 2 + 0.3, 0);
  sideGlassR.renderOrder = 4;
  gymGroup.add(backGymWall, frontGlass, sideGlassL, sideGlassR);
  disposables.push(backGymWall.geometry, frontGlass.geometry, sideGlassL.geometry, sideGlassR.geometry);

  const telMat = new THREE.MeshStandardMaterial({
    map: gymTelTex,
    roughness: 0.25,
    emissive: 0x0f172a,
    emissiveIntensity: 0.5,
  });
  const telScreen = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.4, 0.25), telMat);
  telScreen.position.set(-6, 4.2, gymD / 2 - 0.65);
  gymGroup.add(telScreen);
  disposables.push(telScreen.geometry, telMat);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42, metalness: 0.2 });
  disposables.push(plateMat);
  [-10.5, -4.5, 1.5].forEach((rx) => {
    const rack = new THREE.Group();
    rack.position.set(rx, 0.4, -3.5);
    const postGeo = new THREE.BoxGeometry(0.16, 2.7, 0.16);
    const topGeo = new THREE.BoxGeometry(1.6, 0.14, 1.4);
    const barGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.3, 10);
    const plateGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 16);

    [
      [-0.7, 1.35, -0.55],
      [0.7, 1.35, -0.55],
      [-0.7, 1.35, 0.55],
      [0.7, 1.35, 0.55],
    ].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(postGeo, darkSteelMat);
      p.position.set(px, py, pz);
      p.castShadow = true;
      rack.add(p);
    });
    const frameTop = new THREE.Mesh(topGeo, accentPrimaryMat);
    frameTop.position.set(0, 2.7, 0);
    if (rx !== -4.5) {
      const barbell = new THREE.Mesh(barGeo, brushedSteelMat);
      barbell.rotation.z = Math.PI / 2;
      barbell.position.set(0, 1.45, 0.55);
      [-1.02, 1.02].forEach((bx) => {
        const pl = new THREE.Mesh(plateGeo, plateMat);
        pl.rotation.z = Math.PI / 2;
        pl.position.set(bx, 1.45, 0.55);
        rack.add(pl);
      });
      rack.add(barbell);
    }
    rack.add(frameTop);
    gymGroup.add(rack);
    disposables.push(postGeo, topGeo, barGeo, plateGeo);
  });

  const gymBarbellGroup = new THREE.Group();
  gymBarbellGroup.position.set(-4.5, 1.85, -2.5);
  const vbtBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 10), brushedSteelMat);
  vbtBar.rotation.z = Math.PI / 2;
  const vbtPlateGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16);
  const vbtPlateL = new THREE.Mesh(vbtPlateGeo, plateMat);
  vbtPlateL.rotation.z = Math.PI / 2;
  vbtPlateL.position.x = -1.04;
  const vbtPlateR = new THREE.Mesh(vbtPlateGeo, plateMat);
  vbtPlateR.rotation.z = Math.PI / 2;
  vbtPlateR.position.x = 1.04;
  gymBarbellGroup.add(vbtBar, vbtPlateL, vbtPlateR);
  gymGroup.add(gymBarbellGroup);
  disposables.push(vbtBar.geometry, vbtPlateGeo);

  [8.5, 12.2].forEach((tx) => {
    const tm = new THREE.Group();
    tm.position.set(tx, 0.4, -4);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 2.3), darkSteelMat);
    deck.position.y = 0.12;
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.18), brushedSteelMat);
    upright.position.set(0, 0.85, -0.95);
    const consoleHead = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.25), accentPrimaryMat);
    consoleHead.position.set(0, 1.55, -0.88);
    tm.add(deck, upright, consoleHead);
    gymGroup.add(tm);
    disposables.push(deck.geometry, upright.geometry, consoleHead.geometry);
  });

  const gymActor = createActorWithVisionAndHit(
    'gym_athlete',
    '9',
    rosterSeed[8]?.name || 'Atleta VBT',
    'FUERZA',
    'A',
    '#C68A32',
    '#0f172a',
    'gym_squat',
    new THREE.Vector3(-4.5, 0.4, -2.6),
    0,
    0,
    0,
    1
  );
  gymActor.rig.root.position.set(-4.5, 0.4, -2.6);
  gymActor.rig.root.rotation.y = Math.PI;
  gymGroup.add(gymActor.rig.root);

  const gymRoofGroup = new THREE.Group();
  gymRoofGroup.position.set(0, gymH + 0.4, 0);
  const roofShell = new THREE.Mesh(new THREE.BoxGeometry(gymW + 1.6, 0.48, gymD + 1.6), roofMat);
  roofShell.castShadow = true;
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(gymW * 0.68, 0.55, gymD * 0.48), glassMat);
  skylight.position.y = 0.12;
  skylight.renderOrder = 5;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(gymW + 1.8, 0.36, 0.35), accentPrimaryMat);
  fascia.position.set(0, 0, -gymD / 2 - 0.75);
  gymRoofGroup.add(roofShell, skylight, fascia);
  gymGroup.add(gymRoofGroup);
  explodedTargets.push({ object: gymRoofGroup, baseY: gymH + 0.4, liftY: 14 });
  disposables.push(roofShell.geometry, skylight.geometry, fascia.geometry);

  // 7D. ARENA URBANA: SKATEPARK + STREETBALL 3X3 + HELIPUERTO H (x = +76, z = +62)
  const urbanArena = new THREE.Group();
  urbanArena.position.set(76, 0, 62);
  root.add(urbanArena);

  const skatePad = new THREE.Mesh(new THREE.BoxGeometry(18, 0.22, 16), concreteMat);
  skatePad.position.set(-8, 0.11, -8);
  const rampGeo = new THREE.CylinderGeometry(4.2, 4.2, 5.5, 12, 1, false, 0, Math.PI / 2);
  const rampL = new THREE.Mesh(rampGeo, sidewalkMat);
  rampL.rotation.z = Math.PI / 2;
  rampL.position.set(-14, 0.22, -8);
  const rampR = new THREE.Mesh(rampGeo, sidewalkMat);
  rampR.rotation.z = -Math.PI / 2;
  rampR.position.set(-2, 0.22, -8);
  const grindRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.5, 8), brushedSteelMat);
  grindRail.rotation.z = Math.PI / 2;
  grindRail.position.set(-8, 0.72, -8);
  urbanArena.add(skatePad, rampL, rampR, grindRail);
  disposables.push(skatePad.geometry, rampGeo, grindRail.geometry);

  // Helipad & Helicopter
  const helipadMat = new THREE.MeshStandardMaterial({ map: helipadTex, roughness: 0.7 });
  const helipad = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.28, 24), helipadMat);
  helipad.position.set(7, 0.14, 6);
  urbanArena.add(helipad);
  disposables.push(helipad.geometry, helipadMat);

  const heliGroup = new THREE.Group();
  heliGroup.position.set(7, 0.85, 6);
  heliGroup.rotation.y = -0.5;
  const heliFuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 2.6, 6, 12), accentPrimaryMat);
  heliFuselage.rotation.x = Math.PI / 2;
  const heliCockpit = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), glassMat);
  heliCockpit.position.set(0, 0.12, 1.35);
  const heliBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 4.2, 8), darkSteelMat);
  heliBoom.rotation.x = Math.PI / 2;
  heliBoom.position.set(0, 0.2, -2.9);
  const skidGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8);
  const skidL = new THREE.Mesh(skidGeo, brushedSteelMat);
  skidL.rotation.x = Math.PI / 2;
  skidL.position.set(-0.75, -0.55, 0.2);
  const skidR = new THREE.Mesh(skidGeo, brushedSteelMat);
  skidR.rotation.x = Math.PI / 2;
  skidR.position.set(0.75, -0.55, 0.2);

  const heliMainRotor = new THREE.Group();
  heliMainRotor.position.set(0, 1.15, 0);
  const bladeGeo = new THREE.BoxGeometry(6.8, 0.05, 0.22);
  const b1 = new THREE.Mesh(bladeGeo, darkSteelMat);
  const b2 = new THREE.Mesh(bladeGeo, darkSteelMat);
  b2.rotation.y = Math.PI / 2;
  heliMainRotor.add(b1, b2);

  const heliTailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.16), darkSteelMat);
  heliTailRotor.position.set(0.28, 0.4, -4.85);
  heliGroup.add(heliFuselage, heliCockpit, heliBoom, skidL, skidR, heliMainRotor, heliTailRotor);
  urbanArena.add(heliGroup);
  disposables.push(
    heliFuselage.geometry,
    heliCockpit.geometry,
    heliBoom.geometry,
    skidGeo,
    bladeGeo,
    heliTailRotor.geometry
  );

  // 7E. PISTA DE ATLETISMO 6 CARRILES + SALTO EN LARGO (center x = 0, z = +89)
  const trackMat = new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.82 });
  const trackStrip = new THREE.Mesh(new THREE.BoxGeometry(168, 0.1, 12), trackMat);
  trackStrip.position.set(0, 0.05, 89);
  trackStrip.receiveShadow = true;
  root.add(trackStrip);
  disposables.push(trackMat, trackStrip.geometry);

  const sprinters: AnimatedSprinter[] = [];
  [85.8, 89.2].forEach((laneZ, idx) => {
    const spRig = createArticulatedPlayerRig(
      {
        id: `sprinter_${idx}`,
        name: `Velocista ${idx + 1}`,
        number: String(21 + idx),
        roleLabel: 'VEL',
        lineGroup: 'Delanteros',
        team: idx === 0 ? 'A' : 'B',
        visible: true,
        x: 50,
        z: 50,
        yawDeg: 90,
        heightScale: 1,
        keypoints: [],
      },
      {
        name: clubName,
        primaryColor: idx === 0 ? primaryColor : '#5A9BE2',
        secondaryColor: '#ffffff',
        shortsColor: '#0f172a',
        socksColor: '#ffffff',
        gkColor: '#C68A32',
        visible: true,
      },
      shadowTex
    );
    spRig.root.rotation.y = Math.PI / 2;
    root.add(spRig.root);
    sprinters.push({
      rig: spRig,
      laneZ,
      minX: -76,
      maxX: 76,
      speed: 7.4 + idx * 0.9,
      phase: idx * 30,
    });
  });

  // ---------------------------------------------------------------------------
  // 8. FULL SURROUNDING METROPOLIS: AVENUES, SKYSCRAPERS, TV TOWER, LAKE & TRAFFIC
  // ---------------------------------------------------------------------------
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78, metalness: 0.05 });
  const roadN = new THREE.Mesh(new THREE.PlaneGeometry(420, 14), roadMat);
  roadN.rotation.x = -Math.PI / 2;
  roadN.position.set(0, 0.02, -90);
  const roadS = new THREE.Mesh(new THREE.PlaneGeometry(420, 14), roadMat);
  roadS.rotation.x = -Math.PI / 2;
  roadS.position.set(0, 0.02, 110);
  const roadW = new THREE.Mesh(new THREE.PlaneGeometry(360, 14), roadMat);
  roadW.rotation.x = -Math.PI / 2;
  roadW.rotation.z = Math.PI / 2;
  roadW.position.set(-112, 0.02, 10);
  const roadE = new THREE.Mesh(new THREE.PlaneGeometry(360, 14), roadMat);
  roadE.rotation.x = -Math.PI / 2;
  roadE.rotation.z = Math.PI / 2;
  roadE.position.set(112, 0.02, 10);
  root.add(roadN, roadS, roadW, roadE);
  disposables.push(roadMat, roadN.geometry, roadS.geometry, roadW.geometry, roadE.geometry);

  // Surrounding Urban Skyscrapers & Residential Blocks (Strictly Outside Ring Roads!)
  const cityGroup = new THREE.Group();
  root.add(cityGroup);

  const cityBlocks: Array<{ x: number; z: number; w: number; d: number; h: number; glassTint: number }> = [
    // North City Skyline (Z < -118)
    { x: -165, z: -130, w: 22, d: 20, h: 42, glassTint: 0x334155 },
    { x: -125, z: -134, w: 24, d: 22, h: 58, glassTint: 0x1e3a5f },
    { x: -78, z: -132, w: 20, d: 18, h: 36, glassTint: 0x334155 },
    { x: -34, z: -136, w: 26, d: 22, h: 66, glassTint: 0x1e293b },
    { x: 18, z: -134, w: 22, d: 20, h: 48, glassTint: 0x0f172a },
    { x: 64, z: -132, w: 24, d: 20, h: 52, glassTint: 0x1e3a5f },
    { x: -155, z: -176, w: 28, d: 24, h: 74, glassTint: 0x1e293b },
    { x: -95, z: -178, w: 24, d: 24, h: 46, glassTint: 0x334155 },
    { x: -20, z: -182, w: 30, d: 26, h: 86, glassTint: 0x0f172a },
    { x: 48, z: -178, w: 24, d: 22, h: 62, glassTint: 0x1e3a5f },

    // East City Skyline (X > +136)
    { x: 146, z: -65, w: 22, d: 24, h: 48, glassTint: 0x1e3a5f },
    { x: 148, z: -18, w: 20, d: 22, h: 38, glassTint: 0x334155 },
    { x: 146, z: 36, w: 24, d: 24, h: 64, glassTint: 0x0f172a },
    { x: 148, z: 82, w: 22, d: 22, h: 44, glassTint: 0x1e293b },
    { x: 192, z: -48, w: 26, d: 26, h: 76, glassTint: 0x0f172a },
    { x: 194, z: 10, w: 24, d: 24, h: 56, glassTint: 0x1e3a5f },
    { x: 192, z: 68, w: 26, d: 24, h: 68, glassTint: 0x334155 },

    // West City Skyline (X < -136)
    { x: -146, z: -64, w: 22, d: 24, h: 50, glassTint: 0x1e3a5f },
    { x: -148, z: -14, w: 22, d: 24, h: 62, glassTint: 0x0f172a },
    { x: -146, z: 38, w: 20, d: 22, h: 40, glassTint: 0x334155 },
    { x: -148, z: 84, w: 24, d: 22, h: 54, glassTint: 0x1e293b },
    { x: -192, z: -42, w: 26, d: 26, h: 82, glassTint: 0x0f172a },
    { x: -194, z: 18, w: 24, d: 24, h: 58, glassTint: 0x1e3a5f },
    { x: -192, z: 74, w: 26, d: 24, h: 64, glassTint: 0x334155 },

    // South City Skyline (Z > +138)
    { x: -158, z: 146, w: 24, d: 22, h: 48, glassTint: 0x1e3a5f },
    { x: -102, z: 148, w: 24, d: 22, h: 60, glassTint: 0x0f172a },
    { x: -46, z: 146, w: 22, d: 20, h: 42, glassTint: 0x334155 },
    { x: 14, z: 148, w: 26, d: 24, h: 72, glassTint: 0x1e293b },
    { x: 74, z: 146, w: 22, d: 22, h: 52, glassTint: 0x1e3a5f },
    { x: 138, z: 148, w: 26, d: 24, h: 66, glassTint: 0x0f172a },
  ];

  cityBlocks.forEach((b, idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, 0, b.z);

    // Podium + Tower Shaft + Stepped Crown
    const podium = new THREE.Mesh(new THREE.BoxGeometry(b.w + 2, 4, b.d + 2), concreteMat);
    podium.position.y = 2;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), buildingWindowMaterial);
    shaft.position.y = b.h / 2;
    shaft.castShadow = !isSoftwareGl;
    shaft.receiveShadow = true;

    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.65, 4.5, b.d * 0.65),
      idx % 3 === 0 ? accentPrimaryMat : darkSteelMat
    );
    crown.position.y = b.h + 2.25;

    bGroup.add(podium, shaft, crown);
    cityGroup.add(bGroup);
    bGroup.userData.walkObstacle = { halfX: (b.w + 2) / 2, halfZ: (b.d + 2) / 2 };
    disposables.push(podium.geometry, shaft.geometry, crown.geometry);
  });

  // Repeated architectural details are batched across the skyline.
  const facadeParts: Array<{ p: THREE.Vector3; s: THREE.Vector3; color: number }> = [];
  const addPart = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) =>
    facadeParts.push({ p: new THREE.Vector3(x,y,z), s: new THREE.Vector3(w,h,d), color });
  cityBlocks.forEach((b, idx) => {
    const trim = [0x647480,0x88949b,0x536976][idx%3];
    for (let y=5; y<b.h-1; y+=3.4) {
      for (const side of [-1,1]) {
        addPart(b.x,y,b.z+side*(b.d/2+0.09),b.w+0.3,0.16,0.3,trim);
        addPart(b.x+side*(b.w/2+0.09),y,b.z,0.3,0.16,b.d+0.3,trim);
      }
    }
    for (const side of [-1,1]) {
      for (let x=-b.w/2+2; x<b.w/2; x+=4) addPart(b.x+x,b.h/2+2,b.z+side*(b.d/2+0.13),0.16,b.h-4,0.24,trim);
      for (let z=-b.d/2+2; z<b.d/2; z+=4) addPart(b.x+side*(b.w/2+0.13),b.h/2+2,b.z+z,0.24,b.h-4,0.16,trim);
    }
    addPart(b.x,2.7,b.z+b.d/2+0.55,4.6,0.25,1.5,trim);
    addPart(b.x,1.4,b.z+b.d/2+1.03,2.5,2.7,0.12,0x203d4a);
    for (const side of [-1,1]) addPart(b.x+side*b.w*0.31,b.h+4.7,b.z,1.5,1,2.8,trim);
  });
  const detailGeo = new THREE.BoxGeometry(1,1,1);
  const detailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, metalness: 0.28 });
  const detailMesh = new THREE.InstancedMesh(detailGeo,detailMat,facadeParts.length);
  facadeParts.forEach((p,i) => { const matrix = new THREE.Matrix4().makeScale(p.s.x,p.s.y,p.s.z);
    matrix.setPosition(p.p); detailMesh.setMatrixAt(i,matrix); detailMesh.setColorAt(i,new THREE.Color(p.color)); });
  detailMesh.receiveShadow = true; cityGroup.add(detailMesh); disposables.push(detailGeo,detailMat);

  // Low residential buildings along the streets between campus and skyline.
  const houseWall = new RoundedBoxGeometry(10,4.8,8,2,0.12);
  const houseRoof = new THREE.ConeGeometry(1,1,4);
  const houseWindow = new THREE.BoxGeometry(1.5,1.65,0.1);
  const houseDoor = new THREE.BoxGeometry(1.3,2.4,0.12);
  const roofTile = new THREE.MeshStandardMaterial({ color: 0x765048, roughness: 0.88, normalMap: grassDetail.normal, normalScale: new THREE.Vector2(0.12,0.12) });
  const wallMats = [0xc7b8a2,0xb6b5aa,0xd0baa7].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  const homes = [[-100,-110],[-55,-110],[0,-110],[53,-110],[-76,128],[-15,128],[48,128],[104,128]];
  homes.forEach(([x,z],i) => {
    const home = new THREE.Group(); home.position.set(x,0,z);
    home.userData.walkObstacle = { halfX: 5.2, halfZ: 4.2 };
    const wall = new THREE.Mesh(houseWall,wallMats[i%3]); wall.position.y=2.4; wall.castShadow=!isSoftwareGl;
    const roof = new THREE.Mesh(houseRoof,roofTile); roof.rotation.y=Math.PI/4; roof.scale.set(8,2.1,6.4); roof.position.y=5.8;
    home.add(wall,roof);
    for (const side of [-1,1]) for (const dx of [-3,3]) {
      const win = new THREE.Mesh(houseWindow,glassMat); win.position.set(dx,2.65,side*4.05); home.add(win);
    }
    const door = new THREE.Mesh(houseDoor,darkSteelMat); door.position.set(0,1.2,4.07); home.add(door);
    cityGroup.add(home);
  });
  disposables.push(houseWall,houseRoof,houseWindow,houseDoor,roofTile,...wallMats);

  // Broadcast TV / Telecom Tower in North-East City Sector (x = +126, z = -124)
  const tvGroup = new THREE.Group();
  tvGroup.position.set(126, 0, -124);
  const tvShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.2, 82, 12), brushedSteelMat);
  tvShaft.position.y = 41;
  const tvPod = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 4.5, 6.5, 16), darkSteelMat);
  tvPod.position.y = 66;
  const tvSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.6, 22, 8), whiteTrimMat);
  tvSpire.position.y = 92;
  const tvBeaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const tvBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), tvBeaconMat);
  tvBeacon.position.y = 103.5;
  tvGroup.add(tvShaft, tvPod, tvSpire, tvBeacon);
  cityGroup.add(tvGroup);
  disposables.push(tvShaft.geometry, tvPod.geometry, tvSpire.geometry, tvBeacon.geometry, tvBeaconMat);

  // North-East City Urban Park Lake (x = +168, z = -148)
  const lakeWater = new THREE.Mesh(new THREE.CircleGeometry(32, 32), fountainWaterMat);
  lakeWater.rotation.x = -Math.PI / 2;
  lakeWater.position.set(168, 0.05, -148);
  const lakeShore = new THREE.Mesh(new THREE.RingGeometry(31.8, 35, 32), deckStoneMat);
  lakeShore.rotation.x = -Math.PI / 2;
  lakeShore.position.set(168, 0.03, -148);
  cityGroup.add(lakeShore, lakeWater);
  disposables.push(lakeWater.geometry, lakeShore.geometry);

  // Instanced City Streetlights along the 4-Lane Boulevard
  const lampPts: Array<[number, number, number]> = [];
  for (let x = -100; x <= 100; x += 25) {
    lampPts.push([x, -82, 0]);
    lampPts.push([x, 102, Math.PI]);
  }
  for (let z = -76; z <= 96; z += 25) {
    lampPts.push([-104, z, Math.PI / 2]);
    lampPts.push([104, z, -Math.PI / 2]);
  }
  const lampPoleGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.4, 8);
  const lampBulbGeo = new THREE.BoxGeometry(1.1, 0.22, 0.45);
  const lampPoleInst = new THREE.InstancedMesh(lampPoleGeo, darkSteelMat, lampPts.length);
  const lampBulbInst = new THREE.InstancedMesh(lampBulbGeo, streetLampMaterial, lampPts.length);
  lampPts.forEach(([x, z, rot], idx) => {
    _posVec.set(x, 3.2, z);
    _quat.setFromAxisAngle(_upAxis, rot);
    _scaleVec.set(1, 1, 1);
    _mat4.compose(_posVec, _quat, _scaleVec);
    lampPoleInst.setMatrixAt(idx, _mat4);

    _posVec.set(x, 6.45, z);
    _mat4.compose(_posVec, _quat, _scaleVec);
    lampBulbInst.setMatrixAt(idx, _mat4);
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  lampPoleInst.computeBoundingSphere();
  lampBulbInst.computeBoundingSphere();
  cityGroup.add(lampPoleInst, lampBulbInst);
  disposables.push(lampPoleGeo, lampBulbGeo);

  // 12 Moving City Vehicles + Club Team Buses driving around the Ring Boulevard
  const cityVehicles: CityVehicle[] = [];
  const carChassisGeo = new RoundedBoxGeometry(2.1, 0.85, 4.4, 3, 0.24);
  const busChassisGeo = new RoundedBoxGeometry(2.6, 2.3, 9.2, 3, 0.24);
  const cabGeo = new RoundedBoxGeometry(1.8, 0.65, 2.2, 3, 0.24);
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10);
  const hubGeo = new THREE.CylinderGeometry(0.19,0.19,0.265,10);
  const carColors = [0xe2e8f0, 0x38bdf8, 0xf59e0b, 0xef4444, 0x10b981, 0x94a3b8];
  disposables.push(carChassisGeo, busChassisGeo, cabGeo, wheelGeo, hubGeo);

  for (let i = 0; i < 12; i++) {
    const isBus = i % 4 === 0;
    const vGroup = new THREE.Group();
    const vMat = new THREE.MeshStandardMaterial({
      color: isBus ? new THREE.Color(primaryColor || '#2E8B6D') : carColors[i % carColors.length],
      roughness: 0.32,
      metalness: 0.6,
    });
    disposables.push(vMat);

    const body = new THREE.Mesh(isBus ? busChassisGeo : carChassisGeo, vMat);
    body.position.y = isBus ? 1.4 : 0.72;
    vGroup.add(body);

    if (!isBus) {
      const cabin = new THREE.Mesh(cabGeo, glassMat);
      cabin.position.set(0, 1.38, -0.2);
      vGroup.add(cabin);
      const roof = new THREE.Mesh(new RoundedBoxGeometry(1.55,0.12,1.5,2,0.06),vMat);
      roof.position.set(0,1.72,-0.26); vGroup.add(roof); disposables.push(roof.geometry);
      for (const side of [-1, 1]) {
        const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.16, 0.32, 2, 0.07), vMat);
        mirror.position.set(side * 1.02, 1.33, 0.45); vGroup.add(mirror); disposables.push(mirror.geometry);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.17, 0.07), new THREE.MeshStandardMaterial({ color: 0xc42b23, emissive: 0x4b0804 }));
        tail.position.set(side * 0.68, 0.88, -2.18); vGroup.add(tail); disposables.push(tail.geometry, tail.material);
      }
    } else {
      for (const side of [-1, 1]) {
        const windows = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85, 7.6), glassMat);
        windows.position.set(side * 1.3, 1.95, 0); vGroup.add(windows); disposables.push(windows.geometry);
      }
    }

    const headlight = new THREE.Mesh(new THREE.BoxGeometry(isBus ? 2.1 : 1.7, 0.2, 0.1), streetLampMaterial);
    headlight.position.set(0, 0.75, isBus ? 4.6 : 2.22);
    vGroup.add(headlight);
    disposables.push(headlight.geometry);

    [
      [-1.05, 0.36, isBus ? 3.1 : 1.35],
      [1.05, 0.36, isBus ? 3.1 : 1.35],
      [-1.05, 0.36, isBus ? -3.1 : -1.35],
      [1.05, 0.36, isBus ? -3.1 : -1.35],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, darkSteelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      vGroup.add(w);
      const hub = new THREE.Mesh(hubGeo,brushedSteelMat);
      hub.rotation.z = Math.PI/2; hub.position.set(wx,wy,wz); vGroup.add(hub);
    });

    root.add(vGroup);
    cityVehicles.push({
      group: vGroup,
      progress: i / 12,
      speed: isBus ? 0.015 : 0.022 + (i % 3) * 0.004,
      laneOffset: i % 2 === 0 ? 3.2 : -3.2,
    });
  }

  // ---------------------------------------------------------------------------
  // 9. FILTERED URBAN PARK TREES (Zero Overlaps Guaranteed via isProtectedCampusOrRoad!)
  // ---------------------------------------------------------------------------
  const treesInstanced = new THREE.Group();
  root.add(treesInstanced);

  const rawTreeCandidates: Array<[number, number]> = [];
  for (let gx = -220; gx <= 220; gx += 22) {
    for (let gz = -205; gz <= 180; gz += 22) {
      const jx = gx + ((Math.abs(gx + gz) * 13) % 7) - 3;
      const jz = gz + ((Math.abs(gx * 3 + gz) * 17) % 7) - 3;
      if (!isProtectedCampusOrRoad(jx, jz)) {
        rawTreeCandidates.push([jx, jz]);
      }
    }
  }

  const leafMaps = cityLeafTextures();
  const trunkGeo = new THREE.CylinderGeometry(0.65, 1, 1, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ map: leafMaps.bark, normalMap: leafMaps.barkNormal, roughness: 0.95 });
  const branches = new THREE.InstancedMesh(trunkGeo, trunkMat, rawTreeCandidates.length * 7);
  const leafGeo = new THREE.PlaneGeometry(1, 1, 2, 3);
  leafGeo.translate(0, 0.5, 0);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, Math.sin(lp.getY(i) * Math.PI) * 0.12 + lp.getX(i) ** 2 * 0.2);
  leafGeo.computeVertexNormals();
  const foliage = leafMaps.leaves.map(map => new THREE.InstancedMesh(leafGeo,
    new THREE.MeshStandardMaterial({ map, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.95 }), rawTreeCandidates.length * 12));
  const up = new THREE.Vector3(0,1,0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  const wood = (a: THREE.Vector3, b: THREE.Vector3, radius: number, index: number) => {
    const d=b.clone().sub(a), length=d.length();
    q.setFromUnitVectors(up,d.normalize());
    m.compose(a.clone().lerp(b,0.5),q,new THREE.Vector3(radius,length,radius)); branches.setMatrixAt(index,m);
  };
  rawTreeCandidates.forEach(([x,z],idx) => {
    const jitter=((idx*37)%100)/100, s=0.85+jitter*0.45;
    const base=new THREE.Vector3(x,0,z), fork=new THREE.Vector3(x+0.2*s,3.5*s,z);
    wood(base,fork,0.3*s,idx*7);
    for (let j=0;j<6;j++) {
      const a=j*2.399+idx, tip=new THREE.Vector3(x+Math.cos(a)*1.35*s,(4.4+j*0.32)*s,z+Math.sin(a)*1.35*s);
      wood(fork,tip,0.12*s,idx*7+j+1);
      for (let k=0;k<2;k++) {
        const dir=new THREE.Vector3(Math.cos(a+k)*0.45,1,Math.sin(a+k)*0.45).normalize();
        q.setFromUnitVectors(up,dir).multiply(new THREE.Quaternion().setFromAxisAngle(up,a+k*1.7));
        m.compose(tip,q,new THREE.Vector3(2.5*s,2.4*s,2.5*s));
        const n=j*2+k, mesh=foliage[n%2], slot=idx*6+Math.floor(n/2);
        mesh.setMatrixAt(slot,m);
        mesh.setColorAt(slot,new THREE.Color().setHSL(0.22+jitter*0.025,0.18,0.82));
      }
    }
  });
  foliage.forEach(mesh => { mesh.count = rawTreeCandidates.length * 6; mesh.castShadow=!isSoftwareGl; mesh.computeBoundingSphere(); });
  branches.castShadow=!isSoftwareGl; branches.computeBoundingSphere();
  treesInstanced.add(branches,...foliage);
  disposables.push(trunkGeo,trunkMat,leafGeo,...foliage.map(f=>f.material),...leafMaps.leaves,leafMaps.bark,leafMaps.barkNormal);

  // ---------------------------------------------------------------------------
  // 10. RAIN WEATHER PARTICLES (1600 particles)
  // ---------------------------------------------------------------------------
  const rainCount = 1600;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (((i * 73) % 240) - 120) * 1.1;
    rainPositions[i * 3 + 1] = ((i * 37) % 52) + 1;
    rainPositions[i * 3 + 2] = (((i * 97) % 220) - 110) * 1.1;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.34,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  rainPoints.frustumCulled = false;
  root.add(rainPoints);
  disposables.push(rainGeo, rainMat);

  // ---------------------------------------------------------------------------
  // 11. TACTICAL & SAFETY OVERLAYS
  // ---------------------------------------------------------------------------
  const gridOverlay = new THREE.Group();
  gridOverlay.position.copy(stadiumOrigin);
  gridOverlay.visible = false;
  const gridHelper = new THREE.GridHelper(110, 22, 0x2E8B6D, 0x334155);
  gridHelper.position.y = 0.05;
  (gridHelper.material as THREE.Material).polygonOffset = true;
  (gridHelper.material as THREE.Material).polygonOffsetFactor = -1;
  (gridHelper.material as THREE.Material).polygonOffsetUnits = -1;
  gridOverlay.add(gridHelper);
  root.add(gridOverlay);

  const tacticalZonesOverlay = new THREE.Group();
  tacticalZonesOverlay.position.copy(stadiumOrigin);
  tacticalZonesOverlay.visible = false;
  [0x5A9BE2, 0xC68A32, 0xC83246].forEach((col, idx) => {
    const zMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(35, 68), zMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(-35 + idx * 35, 0.08 + idx * 0.01, 0);
    tacticalZonesOverlay.add(plane);
    disposables.push(plane.geometry, zMat);
  });
  explodedTargets.push({ object: tacticalZonesOverlay, baseY: 0, liftY: 4.5 });
  root.add(tacticalZonesOverlay);

  const passLinesOverlay = new THREE.Group();
  passLinesOverlay.position.copy(stadiumOrigin);
  passLinesOverlay.visible = true;
  const passLinePositions = new Float32Array(6 * 2 * 3);
  const passGeo = new THREE.BufferGeometry();
  passGeo.setAttribute('position', new THREE.BufferAttribute(passLinePositions, 3));
  const passMat = new THREE.LineBasicMaterial({ color: 0x2E8B6D, transparent: true, opacity: 0.72 });
  const passLineSegments = new THREE.LineSegments(passGeo, passMat);
  passLinesOverlay.add(passLineSegments);
  root.add(passLinesOverlay);
  disposables.push(passGeo, passMat);

  const safetyOverlay = new THREE.Group();
  safetyOverlay.visible = false;
  const deaPoints: Array<[number, number]> = [
    [66, 18],
    [60, -28],
    [-8, 22],
    [26, 48],
    [-72, 46],
    [76, 44],
  ];
  const deaMat = new THREE.MeshStandardMaterial({
    color: 0x2E8B6D,
    emissive: 0x2E8B6D,
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });
  deaPoints.forEach(([dx, dz]) => {
    const deaPost = new THREE.Group();
    deaPost.position.set(dx, 0, dz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), brushedSteelMat);
    pole.position.y = 1.2;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.25), deaMat);
    sign.position.y = 2.6;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x2E8B6D, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    deaPost.add(pole, sign, halo);
    safetyOverlay.add(deaPost);
    disposables.push(pole.geometry, sign.geometry, halo.geometry);
  });
  disposables.push(deaMat);
  root.add(safetyOverlay);

  // ---------------------------------------------------------------------------
  // 12. INTERACTIVE ZONE BEACONS (Layer 1 Raycast Targets)
  // ---------------------------------------------------------------------------
  const beaconMeshes: ComplexWorldRefs['beaconMeshes'] = [];
  COMPLEX_ZONES.filter((z) => z.id !== 'general').forEach((zone) => {
    const g = new THREE.Group();
    g.position.set(zone.beaconPos[0], zone.beaconPos[1], zone.beaconPos[2]);

    const col = new THREE.Color(zone.accentColor);
    const gemMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.4,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), gemMat);
    const ringMat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.65, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.8;

    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.9, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.layers.enable(1);
    hitMesh.userData = { zoneId: zone.id };

    g.add(gem, ring, hitMesh);
    root.add(g);
    beaconMeshes.push({ zoneId: zone.id, group: g, hitMesh, ring });
    disposables.push(gem.geometry, gemMat, ring.geometry, ringMat, hitMesh.geometry);
  });

  // ---------------------------------------------------------------------------
  // 13. DESAFÍO TIRO LIBRE 3D (Aligned at STADIUM_Z = -26)
  // ---------------------------------------------------------------------------
  const challengeTargets: ChallengeTarget[] = [];
  const targetDefs = [
    { id: 't_center', pos: new THREE.Vector3(41, 1.35, STADIUM_Z), ampY: 0.18, ampZ: 2.2, freq: 1.4, phase: 0, pts: 100, col: 0x5A9BE2, r: 0.95 },
    { id: 't_top_l', pos: new THREE.Vector3(42.5, 2.05, STADIUM_Z - 2.8), ampY: 0.3, ampZ: 1.0, freq: 2.1, phase: 1.5, pts: 250, col: 0xC68A32, r: 0.76 },
    { id: 't_top_r', pos: new THREE.Vector3(42.5, 2.05, STADIUM_Z + 2.8), ampY: 0.3, ampZ: 1.0, freq: 2.3, phase: 3.1, pts: 500, col: 0xC83246, r: 0.66 },
  ];
  targetDefs.forEach((td) => {
    const tg = new THREE.Group();
    tg.position.copy(td.pos);
    tg.visible = false;
    const tMat = new THREE.MeshStandardMaterial({
      color: td.col,
      emissive: td.col,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(td.r, 0.1, 12, 28), tMat);
    ringMesh.rotation.y = Math.PI / 2;
    const coreMat = new THREE.MeshBasicMaterial({
      color: td.col,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(new THREE.CircleGeometry(td.r * 0.9, 24), coreMat);
    coreMesh.rotation.y = Math.PI / 2;
    tg.add(ringMesh, coreMesh);
    root.add(tg);
    challengeTargets.push({
      id: td.id,
      group: tg,
      ringMesh,
      coreMesh,
      basePos: td.pos.clone(),
      ampY: td.ampY,
      ampZ: td.ampZ,
      freq: td.freq,
      phase: td.phase,
      points: td.pts,
      radius: td.r + 0.42,
    });
    disposables.push(ringMesh.geometry, tMat, coreMesh.geometry, coreMat);
  });

  const challengeGK = createArticulatedPlayerRig(
    {
      id: 'challenge_gk',
      name: 'Arquero Rival',
      number: '1',
      roleLabel: 'ARQ',
      lineGroup: 'Arquero',
      team: 'B',
      visible: true,
      x: 50,
      z: 50,
      yawDeg: 0,
      heightScale: 1.04,
      keypoints: [],
    },
    {
      name: 'Rival',
      primaryColor: '#C68A32',
      secondaryColor: '#0f172a',
      shortsColor: '#0f172a',
      socksColor: '#C68A32',
      gkColor: '#C68A32',
      visible: true,
    },
    shadowTex
  );
  challengeGK.root.position.set(43.2, 0.03, STADIUM_Z);
  challengeGK.root.rotation.y = -Math.PI / 2;
  challengeGK.root.visible = false;
  root.add(challengeGK.root);

  const challengeWallGroup = new THREE.Group();
  challengeWallGroup.visible = false;
  [STADIUM_Z - 1.2, STADIUM_Z - 0.2, STADIUM_Z + 0.8].forEach((wz, idx) => {
    const dummy = createFieldObjectMesh(
      {
        id: `wall_${idx}`,
        kind: 'dummy',
        label: 'Barrera',
        x: 50,
        z: 50,
        rotationDeg: -90,
        scale: 1,
        color: '#C94040',
        visible: true,
      },
      netTex
    );
    dummy.position.set(27.5, 0.03, wz);
    dummy.rotation.y = -Math.PI / 2;
    challengeWallGroup.add(dummy);
  });
  root.add(challengeWallGroup);

  const challengeBall = create3DBallMesh('challenge_ball', futbolSpec, '#ffffff', shadowTex);
  challengeBall.position.set(18, 0.18, STADIUM_Z);
  challengeBall.visible = false;
  root.add(challengeBall);

  const reticleMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const challengeReticle = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.65, 24), reticleMat);
  challengeReticle.rotation.y = Math.PI / 2;
  challengeReticle.position.set(42.5, 1.5, STADIUM_Z);
  challengeReticle.visible = false;
  root.add(challengeReticle);
  disposables.push(challengeReticle.geometry, reticleMat);

  const previewSegments = 24;
  const challengePreviewPositions = new Float32Array(previewSegments * 3);
  const previewGeo = new THREE.BufferGeometry();
  previewGeo.setAttribute('position', new THREE.BufferAttribute(challengePreviewPositions, 3));
  const previewMat = new THREE.LineBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.55,
  });
  const challengePreviewLine = new THREE.Line(previewGeo, previewMat);
  challengePreviewLine.visible = false;
  challengePreviewLine.frustumCulled = false;
  root.add(challengePreviewLine);
  disposables.push(previewGeo, previewMat);

  const burstCount = 48;
  const hitBurstPositions = new Float32Array(burstCount * 3);
  const hitBurstVelocities = new Float32Array(burstCount * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(hitBurstPositions, 3));
  const burstMat = new THREE.PointsMaterial({
    color: 0xfacc15,
    size: 0.45,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const hitBurstPoints = new THREE.Points(burstGeo, burstMat);
  hitBurstPoints.visible = false;
  hitBurstPoints.frustumCulled = false;
  root.add(hitBurstPoints);
  disposables.push(burstGeo, burstMat);

  // ---------------------------------------------------------------------------
  // 14. 3D LASER MEASUREMENT LINE GROUP
  // ---------------------------------------------------------------------------
  const measureGroup = new THREE.Group();
  const ptGeo = new THREE.SphereGeometry(0.42, 14, 10);
  const ptMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.85 });
  const measurePointA = new THREE.Mesh(ptGeo, ptMat);
  const measurePointB = new THREE.Mesh(ptGeo, ptMat);
  const measureBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  measurePointA.visible = false;
  measurePointB.visible = false;
  measureBeam.visible = false;
  measureGroup.add(measurePointA, measurePointB, measureBeam);
  root.add(measureGroup);
  disposables.push(ptGeo, ptMat, measureBeam.geometry);

  return {
    root,
    skyMesh: sky.mesh,
    skyMaterial: sky.material,
    pitchMaterial,
    poolWaterMaterial,
    buildingWindowMaterial,
    streetLampMaterial,
    stadiumOrigin,
    pitchActors,
    agilityActors,
    gymActor,
    gymBarbellGroup,
    medHoloGroup,
    fountainWater,
    fountainSpray,
    heliMainRotor,
    heliTailRotor,
    swimmers,
    sprinters,
    cityVehicles,
    tennisBall,
    volleyball,
    tvBeaconMat,
    cornerFlags,
    crowdInstanced,
    crowdBaseTransforms: crowdTransforms,
    rondoBall,
    auxBall,
    challengeBall,
    challengeReticle,
    challengePreviewLine,
    challengePreviewPositions,
    challengeGK,
    challengeWallGroup,
    challengeTargets,
    hitBurstPoints,
    hitBurstPositions,
    hitBurstVelocities,
    hitBurstLife: { remaining: 0 },
    rainPoints,
    rainPositions,
    explodedTargets,
    floodlightCones,
    floodlightSpots,
    floodlightMaterials,
    beaconMeshes,
    actorHitMeshes,
    gridOverlay,
    tacticalZonesOverlay,
    passLinesOverlay,
    passLineSegments,
    passLinePositions,
    safetyOverlay,
    treesInstanced,
    measureGroup,
    measurePointA,
    measurePointB,
    measureBeam,
    disposables,
  };
}

export function triggerHitBurst(world: ComplexWorldRefs, origin: THREE.Vector3): void {
  const count = world.hitBurstPositions.length / 3;
  for (let i = 0; i < count; i++) {
    world.hitBurstPositions[i * 3] = origin.x;
    world.hitBurstPositions[i * 3 + 1] = origin.y;
    world.hitBurstPositions[i * 3 + 2] = origin.z;

    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = ((i * 1.618) % 1) * Math.PI - Math.PI / 2;
    const speed = 4 + (i % 5) * 2.2;
    world.hitBurstVelocities[i * 3] = Math.cos(theta) * Math.cos(phi) * speed;
    world.hitBurstVelocities[i * 3 + 1] = Math.abs(Math.sin(phi)) * speed + 2.5;
    world.hitBurstVelocities[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * speed;
  }
  world.hitBurstPoints.geometry.attributes.position.needsUpdate = true;
  world.hitBurstPoints.visible = true;
  world.hitBurstLife.remaining = 0.85;
}

export function updateMeasureBeamVisual(
  world: ComplexWorldRefs,
  pA: THREE.Vector3 | null,
  pB: THREE.Vector3 | null
): void {
  world.measurePointA.visible = Boolean(pA);
  if (pA) world.measurePointA.position.copy(pA).setY(pA.y + 0.35);

  world.measurePointB.visible = Boolean(pB);
  if (pB) world.measurePointB.position.copy(pB).setY(pB.y + 0.35);

  if (pA && pB) {
    _scratchA.copy(world.measurePointA.position);
    _scratchB.copy(world.measurePointB.position);
    const dist = _scratchA.distanceTo(_scratchB);
    if (dist > 0.05) {
      world.measureBeam.visible = true;
      world.measureBeam.position.addVectors(_scratchA, _scratchB).multiplyScalar(0.5);
      world.measureBeam.scale.set(1, dist, 1);
      _scratchDir.subVectors(_scratchB, _scratchA).normalize();
      world.measureBeam.quaternion.setFromUnitVectors(_upAxis, _scratchDir);
    }
  } else {
    world.measureBeam.visible = false;
  }
}

export function stepComplexWorldAnimations(
  world: ComplexWorldRefs,
  simTimeSec: number,
  clockSec: number,
  simSpeed: number,
  explodedMix: number,
  pitchDrill: PitchDrillId,
  selectedActorId: string | null,
  crowdCheerBoost: number,
  shotCurve: 'raso' | 'comba' | 'angulo',
  delta: number
): void {
  world.skyMaterial.uniforms.uTime.value = clockSec;

  for (let i = 0; i < world.explodedTargets.length; i++) {
    const et = world.explodedTargets[i];
    const targetY = et.baseY + et.liftY * explodedMix;
    et.object.position.y = THREE.MathUtils.damp(et.object.position.y, targetY, 6.5, delta);
  }

  for (let i = 0; i < world.beaconMeshes.length; i++) {
    const bm = world.beaconMeshes[i];
    bm.group.children[0].rotation.y = clockSec * 1.1 + i;
    bm.group.children[0].position.y = Math.sin(clockSec * 2.2 + i) * 0.35;
    const s = 1 + Math.sin(clockSec * 2.4 + i) * 0.1;
    bm.ring.scale.set(s, s, 1);
  }

  for (let i = 0; i < world.cornerFlags.length; i++) {
    world.cornerFlags[i].rotation.y = Math.sin(clockSec * 4.5 + i) * 0.32;
  }

  // Hologram, Fountain, Helicopter Rotors & TV Beacon
  world.medHoloGroup.rotation.y = clockSec * 0.9;
  world.medHoloGroup.position.y = 2.25 + Math.sin(clockSec * 2.2) * 0.15;
  world.fountainSpray.rotation.y = clockSec * 2.5;
  const fScale = 0.92 + Math.sin(clockSec * 6) * 0.08;
  world.fountainSpray.scale.set(fScale, 0.9 + Math.sin(clockSec * 5) * 0.12, fScale);
  world.heliMainRotor.rotation.y = clockSec * 14;
  world.heliTailRotor.rotation.x = clockSec * 22;
  world.tvBeaconMat.color.setHex(Math.sin(clockSec * 4) > 0 ? 0xef4444 : 0x7f1d1d);

  // Tennis & Volleyball Rally Arcs
  const tPhase = (simTimeSec * 0.9) % 2;
  const tDir = tPhase <= 1 ? tPhase : 2 - tPhase;
  world.tennisBall.position.set(-5.5 + Math.sin(simTimeSec * 0.5) * 2.2, 0.45 + Math.sin(tDir * Math.PI) * 1.85, -26 + (tDir - 0.5) * 20);
  const vPhase = (simTimeSec * 1.1) % 2;
  const vDir = vPhase <= 1 ? vPhase : 2 - vPhase;
  world.volleyball.position.set((vDir - 0.5) * 12, 1.5 + Math.sin(vDir * Math.PI) * 2.4, Math.sin(simTimeSec * 0.7) * 2.1);

  // Swimmers inside Open-Air Olympic Pool
  for (let i = 0; i < world.swimmers.length; i++) {
    const sw = world.swimmers[i];
    const span = sw.maxZ - sw.minZ;
    const cycle = (simTimeSec * sw.speed + sw.phase) % (span * 2);
    const goingSouth = cycle <= span;
    const z = goingSouth ? sw.minZ + cycle : sw.maxZ - (cycle - span);
    sw.group.position.set(sw.laneX, 0.42, z);
    sw.group.rotation.y = goingSouth ? 0 : Math.PI;
    sw.leftArm.rotation.x = simTimeSec * 6.5 + i;
    sw.rightArm.rotation.x = simTimeSec * 6.5 + i + Math.PI;
  }

  // Sprinters on Athletics Track
  for (let i = 0; i < world.sprinters.length; i++) {
    const sp = world.sprinters[i];
    const span = sp.maxX - sp.minX;
    const pos = ((simTimeSec * sp.speed + sp.phase) % span) + sp.minX;
    sp.rig.root.position.set(pos, 0.1, sp.laneZ);
    applyPlayerPose(sp.rig, 'esprintar', simTimeSec * 10 + i, simSpeed > 0 ? 7.5 : 0, simTimeSec);
  }

  // City Vehicles Driving around Perimeter Avenue Loop (X: ±112, Z: -90..110)
  const minX = -112;
  const maxX = 112;
  const minZ = -90;
  const maxZ = 110;
  const sideW = maxX - minX;
  const sideD = maxZ - minZ;
  const perim = 2 * (sideW + sideD);
  for (let i = 0; i < world.cityVehicles.length; i++) {
    const cv = world.cityVehicles[i];
    const p = (cv.progress + simTimeSec * cv.speed) % 1;
    let d = p * perim;
    let vx = 0;
    let vz = 0;
    let rotY = 0;
    if (d < sideW) {
      vx = minX + d;
      vz = minZ + cv.laneOffset;
      rotY = Math.PI / 2;
    } else if (d < sideW + sideD) {
      d -= sideW;
      vx = maxX + cv.laneOffset;
      vz = minZ + d;
      rotY = 0;
    } else if (d < 2 * sideW + sideD) {
      d -= sideW + sideD;
      vx = maxX - d;
      vz = maxZ - cv.laneOffset;
      rotY = -Math.PI / 2;
    } else {
      d -= 2 * sideW + sideD;
      vx = minX - cv.laneOffset;
      vz = maxZ - d;
      rotY = Math.PI;
    }
    cv.group.position.set(vx, 0.03, vz);
    cv.group.rotation.y = rotY;
  }

  // Subtle Crowd Cheer Wave
  const cheerAmp = 0.04 + crowdCheerBoost * 0.28;
  const cheerSpeed = 2.4 + crowdCheerBoost * 8.0;
  for (let i = 0; i < world.crowdBaseTransforms.length; i++) {
    const ct = world.crowdBaseTransforms[i];
    const bob = Math.max(0, Math.sin(clockSec * cheerSpeed + ct.phase)) * cheerAmp;
    _posVec.set(ct.x, ct.y + bob, ct.z);
    _quat.setFromAxisAngle(_upAxis, ct.rotY);
    _scaleVec.setScalar(ct.scale);
    _mat4.compose(_posVec, _quat, _scaleVec);
    world.crowdInstanced.setMatrixAt(i, _mat4);
  }
  world.crowdInstanced.instanceMatrix.needsUpdate = true;

  // Rain Particle Simulation
  if (world.rainPoints.visible) {
    const rp = world.rainPositions;
    const fall = 38 * delta;
    for (let i = 0; i < rp.length; i += 3) {
      rp[i + 1] -= fall;
      rp[i] -= 4.5 * delta;
      if (rp[i + 1] < 0) {
        rp[i + 1] = 48;
        rp[i] = (((i * 73) % 240) - 120) * 1.1;
      }
    }
    world.rainPoints.geometry.attributes.position.needsUpdate = true;
  }

  // Hit Spark Particle Burst
  if (world.hitBurstLife.remaining > 0) {
    world.hitBurstLife.remaining = Math.max(0, world.hitBurstLife.remaining - delta);
    const bp = world.hitBurstPositions;
    const bv = world.hitBurstVelocities;
    for (let i = 0; i < bp.length; i += 3) {
      bv[i + 1] -= 12.5 * delta;
      bp[i] += bv[i] * delta;
      bp[i + 1] += bv[i + 1] * delta;
      bp[i + 2] += bv[i + 2] * delta;
    }
    world.hitBurstPoints.geometry.attributes.position.needsUpdate = true;
    if (world.hitBurstLife.remaining <= 0) world.hitBurstPoints.visible = false;
  }

  // Main Pitch Players
  const outerIndices = [1, 2, 3, 4, 5, 6];
  if (pitchDrill === 'rondo') {
    for (let i = 0; i < world.pitchActors.length; i++) {
      const actor = world.pitchActors[i];
      const isSelected = selectedActorId === actor.id;
      actor.rig.selectionRing.visible = isSelected;
      actor.rig.influenceRing.visible = isSelected;
      actor.visionCone.visible = isSelected;

      if (actor.kind === 'rondo_outer' || actor.kind === 'rondo_press') {
        actor.rig.root.visible = true;
        const ang = simTimeSec * actor.speed + actor.phaseOffset;
        const x = actor.center.x + Math.cos(ang) * actor.radiusX;
        const z = actor.center.z + Math.sin(ang) * actor.radiusZ;
        actor.basePos.set(x, 0.03, z);
        actor.rig.root.position.copy(actor.basePos);
        const tangentYaw = Math.atan2(
          Math.cos(ang) * actor.radiusZ * actor.speed,
          -Math.sin(ang) * actor.radiusX * actor.speed
        );
        actor.rig.root.rotation.y = Math.PI / 2 - tangentYaw;
        applyPlayerPose(
          actor.rig,
          actor.kind === 'rondo_outer' ? 'correr' : 'marcar',
          simTimeSec * 7.2 + i,
          simSpeed > 0 ? 4.4 : 0,
          simTimeSec
        );
      } else {
        const slot = FORMATION_SHAPES_3D['4-3-3'][i] || { x: 20, z: (i - 8) * 10 };
        actor.rig.root.visible = true;
        actor.basePos.set(Math.max(12, slot.x * 0.7), 0.03, slot.z);
        actor.rig.root.position.lerp(actor.basePos, Math.min(1, delta * 4.5));
        actor.rig.root.rotation.y = -Math.PI / 2;
        applyPlayerPose(actor.rig, 'quieto', simTimeSec, 0, simTimeSec);
      }
    }

    const passPeriod = 1.65;
    const passStep = Math.floor(simTimeSec / passPeriod);
    const passFrac = (simTimeSec % passPeriod) / passPeriod;
    const fromIdx = outerIndices[((passStep % 6) + 6) % 6];
    const toIdx = outerIndices[((passStep + 2) % 6 + 6) % 6];
    _scratchA.copy(world.pitchActors[fromIdx].basePos);
    _scratchB.copy(world.pitchActors[toIdx].basePos);
    world.rondoBall.position.lerpVectors(_scratchA, _scratchB, passFrac);
    world.rondoBall.position.y = 0.03 + Math.sin(passFrac * Math.PI) * 0.65;

    if (world.passLinesOverlay.visible) {
      const arr = world.passLinePositions;
      for (let i = 0; i < 6; i++) {
        const a = world.pitchActors[outerIndices[i]].basePos;
        const b = world.pitchActors[outerIndices[(i + 1) % 6]].basePos;
        const base = i * 6;
        arr[base] = a.x;
        arr[base + 1] = 0.16;
        arr[base + 2] = a.z;
        arr[base + 3] = b.x;
        arr[base + 4] = 0.16;
        arr[base + 5] = b.z;
      }
      world.passLineSegments.geometry.attributes.position.needsUpdate = true;
    }
  } else {
    const shape = FORMATION_SHAPES_3D[pitchDrill];
    const shiftX = Math.sin(simTimeSec * 0.7) * 4.5;
    const shiftZ = Math.cos(simTimeSec * 0.55) * 3.0;
    for (let i = 0; i < world.pitchActors.length; i++) {
      const actor = world.pitchActors[i];
      const isSelected = selectedActorId === actor.id;
      actor.rig.selectionRing.visible = isSelected;
      actor.rig.influenceRing.visible = isSelected;
      actor.visionCone.visible = isSelected;

      if (i < 11) {
        actor.rig.root.visible = true;
        const slot = shape[i];
        const tx = slot.x + (i === 0 ? 0 : shiftX);
        const tz = slot.z + (i === 0 ? 0 : shiftZ);
        actor.rig.root.position.x = THREE.MathUtils.damp(actor.rig.root.position.x, tx, 4.5, delta);
        actor.rig.root.position.y = 0.03;
        actor.rig.root.position.z = THREE.MathUtils.damp(actor.rig.root.position.z, tz, 4.5, delta);
        actor.basePos.copy(actor.rig.root.position);
        actor.rig.root.rotation.y = Math.PI / 2;
        applyPlayerPose(actor.rig, i === 0 ? 'quieto' : 'correr', simTimeSec * 4.8 + i, simSpeed > 0 ? 2.6 : 0, simTimeSec);
      } else {
        actor.rig.root.visible = false;
      }
    }

    const chain = [5, 6, 8, 9, 10, 7];
    const passPeriod = 1.8;
    const step = Math.floor(simTimeSec / passPeriod);
    const frac = (simTimeSec % passPeriod) / passPeriod;
    const a = world.pitchActors[chain[((step % 6) + 6) % 6]].basePos;
    const b = world.pitchActors[chain[((step + 1) % 6 + 6) % 6]].basePos;
    world.rondoBall.position.lerpVectors(a, b, frac);
    world.rondoBall.position.y = 0.03 + Math.sin(frac * Math.PI) * 0.5;

    if (world.passLinesOverlay.visible) {
      const arr = world.passLinePositions;
      for (let i = 0; i < 6; i++) {
        const pa = world.pitchActors[chain[i]].basePos;
        const pb = world.pitchActors[chain[(i + 1) % 6]].basePos;
        const base = i * 6;
        arr[base] = pa.x;
        arr[base + 1] = 0.16;
        arr[base + 2] = pa.z;
        arr[base + 3] = pb.x;
        arr[base + 4] = 0.16;
        arr[base + 5] = pb.z;
      }
      world.passLineSegments.geometry.attributes.position.needsUpdate = true;
    }
  }
  world.rondoBall.rotation.x += delta * 6 * simSpeed;
  world.rondoBall.rotation.z += delta * 4 * simSpeed;

  // Basketball Court Athletes + Ball
  for (let i = 0; i < world.agilityActors.length; i++) {
    const a = world.agilityActors[i];
    const isSelected = selectedActorId === a.id;
    a.rig.selectionRing.visible = isSelected;
    a.rig.influenceRing.visible = isSelected;
    a.visionCone.visible = isSelected;

    const ang = simTimeSec * a.speed + a.phaseOffset;
    const x = Math.cos(ang) * a.radiusX;
    const z = Math.sin(ang * 2) * (a.radiusZ * 0.65);
    a.basePos.set(x, 0.14, z);
    a.rig.root.position.copy(a.basePos);
    const vx = -Math.sin(ang) * a.radiusX * a.speed;
    const vz = Math.cos(ang * 2) * 2 * (a.radiusZ * 0.65) * a.speed;
    a.rig.root.rotation.y = Math.atan2(vx, vz);
    applyPlayerPose(a.rig, 'esprintar', simTimeSec * 8.4 + i, simSpeed > 0 ? 5.6 : 0, simTimeSec);
  }
  world.auxBall.position.set(
    world.agilityActors[0].basePos.x + 0.55,
    0.18 + Math.abs(Math.sin(simTimeSec * 6.5)) * 0.72,
    world.agilityActors[0].basePos.z + 0.35
  );

  // Gym Squat Athlete + VBT Barbell
  if (world.gymActor) {
    const sq = (Math.sin(simTimeSec * 2.5) + 1) * 0.5;
    const rig = world.gymActor.rig;
    rig.pelvis.position.y = 0.94 - sq * 0.34;
    rig.torsoPivot.rotation.x = 0.08 + sq * 0.24;
    rig.leftHipPivot.rotation.x = -sq * 0.88;
    rig.rightHipPivot.rotation.x = -sq * 0.88;
    rig.leftKneePivot.rotation.x = sq * 1.45;
    rig.rightKneePivot.rotation.x = sq * 1.45;
    rig.leftShoulderPivot.rotation.x = -0.5;
    rig.rightShoulderPivot.rotation.x = -0.5;
    world.gymBarbellGroup.position.y = 1.92 - sq * 0.38;
  }

  // Challenge Targets, GK & Preview Arc (STADIUM_Z = -26)
  for (let i = 0; i < world.challengeTargets.length; i++) {
    const ct = world.challengeTargets[i];
    if (!ct.group.visible) continue;
    ct.group.position.x = ct.basePos.x;
    ct.group.position.y = ct.basePos.y + Math.sin(clockSec * ct.freq + ct.phase) * ct.ampY;
    ct.group.position.z = ct.basePos.z + Math.cos(clockSec * ct.freq * 0.85 + ct.phase) * ct.ampZ;
    ct.ringMesh.rotation.z = clockSec * 1.6;
  }

  if (world.challengeGK.root.visible) {
    const gkZ = STADIUM_Z + Math.sin(clockSec * 2.15) * 2.65;
    world.challengeGK.root.position.set(43.2, 0.03, gkZ);
    applyPlayerPose(world.challengeGK, 'marcar', clockSec * 5.0, 2.2, clockSec);
  }

  if (world.challengePreviewLine.visible) {
    const startX = 18;
    const startY = 0.22;
    const startZ = STADIUM_Z;
    const endX = 41.8;
    const endY = Math.max(0.3, world.challengeReticle.position.y);
    const endZ = world.challengeReticle.position.z;
    const curveZ = shotCurve === 'comba' ? -3.4 : shotCurve === 'angulo' ? 2.2 : 0;
    const peakY = shotCurve === 'raso' ? 0.55 : shotCurve === 'angulo' ? 3.8 : 2.3;
    const arr = world.challengePreviewPositions;
    const segs = arr.length / 3;
    for (let i = 0; i < segs; i++) {
      const p = i / (segs - 1);
      arr[i * 3] = THREE.MathUtils.lerp(startX, endX, p);
      arr[i * 3 + 1] = THREE.MathUtils.lerp(startY, endY, p) + Math.sin(p * Math.PI) * peakY * 0.65;
      arr[i * 3 + 2] = THREE.MathUtils.lerp(startZ, endZ, p) + Math.sin(p * Math.PI) * curveZ;
    }
    world.challengePreviewLine.geometry.attributes.position.needsUpdate = true;
  }
}

export function disposeComplexWorld(world: ComplexWorldRefs): void {
  world.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => {
          if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
          m.dispose();
        });
      } else {
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
  world.disposables.forEach((d) => {
    try {
      d.dispose();
    } catch {
      // ignore double dispose
    }
  });
}
