import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import {
  FacilityAssetRecord,
  FacilityDoorSpec,
  FacilityLayoutConfig,
  FacilityRecord,
  TimeOfDayPreset,
} from '../types/facilitiesPro';
import {
  createAsphaltNormalMap,
  createAsphaltRoughnessMap,
  createAthleticsTrackTexture,
  createBarkTexture,
  createBuildingFacadeNormalMap,
  createBuildingFacadeTexture,
  createChainLinkTexture,
  createDiamondTexture,
  createFootballPitchTexture,
  createGrassGroundTexture,
  createGrassNormalMap,
  createGymFloorTexture,
  createHockeyPitchTexture,
  createIndoorCourtTexture,
  createPalmFrondTexture,
  createParkingLotTexture,
  createPaverNormalMap,
  createPaverRoughnessMap,
  createPaverWalkwayTexture,
  createPoolNormalMap,
  createPoolTilesTexture,
  createPoolWaterTexture,
  createRoadAsphaltTexture,
  createSmartScreenTexture,
  createSportProSignTexture,
} from './facilities3DTextures';

export interface WallColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  kind: 'wall' | 'door' | 'prop' | 'fence' | 'water';
  doorId?: string;
  facilityId?: string;
}

export interface DoorRuntime {
  id: string;
  facilityId: string;
  facilityName: string;
  label: string;
  worldX: number;
  worldZ: number;
  isOpen: boolean;
  openProgress: number; // 0..1
  leftLeaf: THREE.Object3D;
  rightLeaf?: THREE.Object3D;
  colliderIndex: number;
}

export interface WorldClickTarget {
  mesh: THREE.Object3D;
  facilityId: string;
  assetId?: string;
  doorId?: string;
}

export interface BuiltComplexWorld {
  root: THREE.Group;
  colliders: WallColliderBox[];
  doors: DoorRuntime[];
  clickTargets: WorldClickTarget[];
  facilityBounds: Array<{
    facility: FacilityRecord;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    centerX: number;
    centerZ: number;
    entryX: number;
    entryZ: number;
  }>;
  setTimeOfDay: (mode: TimeOfDayPreset) => void;
  setSelectedFacility: (facilityId: string | null) => void;
  toggleDoor: (doorId: string, forceState?: boolean) => boolean;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function getFacilityCenterXZ(fac: FacilityRecord): { cx: number; cz: number } {
  return { cx: fac.location3D.x, cz: fac.location3D.z };
}

function buildSkyAndAtmosphere(
  sceneRoot: THREE.Group,
  timeOfDay: TimeOfDayPreset,
  shadowMapRes = 1536
) {
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const ctx = skyCanvas.getContext('2d')!;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;

  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 20), skyMat);
  sceneRoot.add(skyDome);

  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xfff7ed,
    fog: false,
  });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 18, 14), sunDiscMat);
  sceneRoot.add(sunDisc);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.28,
    fog: false,
    depthWrite: false,
  });
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(26, 18, 14), haloMat);
  sceneRoot.add(sunHalo);

  // Night Starfield
  const starCount = 380;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = Math.acos(0.15 + ((i * 29) % 100) / 118);
    const r = 470;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 2.2,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const starPoints = new THREE.Points(starGeom, starMat);
  sceneRoot.add(starPoints);

  // Soft Volumetric Clouds
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const cloudClusters: Array<{ group: THREE.Group; speed: number }> = [];
  for (let i = 0; i < 20; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(6.5 + (p % 2) * 3.8, 12, 9),
        cloudMat
      );
      m.scale.set(2.1, 0.44, 1.25);
      m.position.set((p - 1.2) * 8.2, (p % 2) * 1.4, ((i + p) % 3) * 2.8);
      cg.add(m);
    }
    const bx = -250 + ((i * 37) % 500);
    const bz = -230 + ((i * 71) % 460);
    cg.position.set(bx, 90 + (i % 4) * 11, bz);
    cloudsGroup.add(cg);
    cloudClusters.push({ group: cg, speed: 1.0 + (i % 4) * 0.35 });
  }
  sceneRoot.add(cloudsGroup);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x223826, 0.96);
  sceneRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff7ed, 2.55);
  sunLight.position.set(92, 118, 66);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(shadowMapRes, shadowMapRes);
  sunLight.shadow.camera.near = 15;
  sunLight.shadow.camera.far = 370;
  sunLight.shadow.camera.left = -148;
  sunLight.shadow.camera.right = 148;
  sunLight.shadow.camera.top = 124;
  sunLight.shadow.camera.bottom = -124;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.025;
  sunLight.shadow.radius = 2.4;
  sceneRoot.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.56);
  fillLight.position.set(-95, 52, -74);
  sceneRoot.add(fillLight);

  const applyTime = (mode: TimeOfDayPreset) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (mode === 'day') {
      grad.addColorStop(0, '#1d4ed8');
      grad.addColorStop(0.4, '#3b82f6');
      grad.addColorStop(0.75, '#93c5fd');
      grad.addColorStop(1, '#e0f2fe');
      hemiLight.color.set('#e0f2fe');
      hemiLight.groundColor.set('#273e2b');
      hemiLight.intensity = 0.96;
      sunLight.color.set('#fffaf0');
      sunLight.intensity = 2.55;
      sunLight.position.set(92, 118, 66);
      sunDisc.position.set(240, 260, 175);
      sunDiscMat.color.set('#fffbeb');
      haloMat.color.set('#fde68a');
      haloMat.opacity = 0.26;
      fillLight.intensity = 0.56;
      cloudMat.color.set('#ffffff');
      cloudMat.opacity = 0.72;
      starMat.opacity = 0;
    } else if (mode === 'sunset') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.36, '#581c87');
      grad.addColorStop(0.66, '#be123c');
      grad.addColorStop(0.86, '#f97316');
      grad.addColorStop(1, '#fde047');
      hemiLight.color.set('#fda4af');
      hemiLight.groundColor.set('#1f1624');
      hemiLight.intensity = 0.72;
      sunLight.color.set('#fb923c');
      sunLight.intensity = 2.25;
      sunLight.position.set(-130, 38, 52);
      sunDisc.position.set(-340, 74, 130);
      sunDiscMat.color.set('#fbbf24');
      haloMat.color.set('#f97316');
      haloMat.opacity = 0.44;
      fillLight.intensity = 0.44;
      cloudMat.color.set('#fdba74');
      cloudMat.opacity = 0.6;
      starMat.opacity = 0.25;
    } else {
      grad.addColorStop(0, '#020617');
      grad.addColorStop(0.55, '#0b1120');
      grad.addColorStop(1, '#1e1b4b');
      hemiLight.color.set('#38bdf8');
      hemiLight.groundColor.set('#090d16');
      hemiLight.intensity = 0.44;
      sunLight.color.set('#93c5fd');
      sunLight.intensity = 0.88;
      sunLight.position.set(-65, 110, -60);
      sunDisc.position.set(-180, 250, -165);
      sunDiscMat.color.set('#e2e8f0');
      haloMat.color.set('#93c5fd');
      haloMat.opacity = 0.22;
      fillLight.intensity = 0.3;
      cloudMat.color.set('#1e293b');
      cloudMat.opacity = 0.34;
      starMat.opacity = 0.92;
    }
    sunHalo.position.copy(sunDisc.position);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
    skyTex.needsUpdate = true;
  };

  applyTime(timeOfDay);

  return {
    applyTime,
    updateClouds: (dt: number) => {
      cloudClusters.forEach((c) => {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 260) c.group.position.x = -260;
      });
    },
  };
}

/**
 * Shared Botanical Helpers — organic branching trees & feathered curved palms
 */
function createOrganicBranchingTree(params: {
  barkMat: THREE.Material;
  leafMats: THREE.Material[];
  stoneMat: THREE.Material;
  soilMat: THREE.Material;
  shrubMat: THREE.Material;
  flowerMat: THREE.Material;
  withPlanterRing?: boolean;
  seed?: number;
}): THREE.Group {
  const { barkMat, leafMats, stoneMat, soilMat, shrubMat, flowerMat, withPlanterRing = true, seed = 1 } = params;
  const tree = new THREE.Group();

  if (withPlanterRing) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 0.32, 20, 1, true), stoneMat);
    ring.position.y = 0.16;
    ring.castShadow = true;
    ring.receiveShadow = true;
    tree.add(ring);

    const ringCap = new THREE.Mesh(new THREE.RingGeometry(1.98, 2.42, 20), stoneMat);
    ringCap.rotation.x = -Math.PI / 2;
    ringCap.position.y = 0.32;
    tree.add(ringCap);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.24, 18), soilMat);
    soil.position.y = 0.12;
    soil.receiveShadow = true;
    tree.add(soil);

    // Flowering shrub ring inside tree planter (matches Image 1!)
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2 + seed * 0.4;
      const r = 1.45 + (s % 2) * 0.2;
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42 + (s % 3) * 0.08, 1),
        s % 3 === 0 ? flowerMat : shrubMat
      );
      bush.scale.set(1.2, 0.72, 1.15);
      bush.position.set(Math.cos(a) * r, 0.44, Math.sin(a) * r);
      bush.castShadow = true;
      tree.add(bush);
    }
  }

  // Main furrowed bark trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 3.6, 10), barkMat);
  trunk.position.y = 1.8;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 4 Primary angled structural limbs supporting natural layered foliage lobes
  const branchAngles = [0.2, 1.85, 3.35, 4.95];
  branchAngles.forEach((ang, idx) => {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 2.2, 7), barkMat);
    limb.position.set(Math.cos(ang) * 0.65, 3.45 + (idx % 2) * 0.25, Math.sin(ang) * 0.65);
    limb.rotation.z = -Math.cos(ang) * 0.62;
    limb.rotation.x = Math.sin(ang) * 0.62;
    limb.castShadow = true;
    tree.add(limb);

    const cx = Math.cos(ang) * 1.55;
    const cz = Math.sin(ang) * 1.55;
    const cy = 4.65 + (idx % 2) * 0.45;
    const lobe = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.55 + (idx % 2) * 0.25, 1),
      leafMats[idx % leafMats.length]
    );
    lobe.scale.set(1.18, 0.84, 1.12);
    lobe.position.set(cx, cy, cz);
    lobe.rotation.set(idx * 0.5, ang, idx * 0.3);
    lobe.castShadow = true;
    lobe.receiveShadow = true;
    tree.add(lobe);
  });

  // Upper crown cluster
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), leafMats[0]);
  crown.scale.set(1.15, 0.88, 1.15);
  crown.position.set(0, 5.55, 0);
  crown.castShadow = true;
  crown.receiveShadow = true;
  tree.add(crown);

  return tree;
}

function createCurvedFeatheredPalm(params: {
  palmBarkMat: THREE.Material;
  frondMat: THREE.Material;
  stoneMat: THREE.Material;
  soilMat: THREE.Material;
  shrubMat: THREE.Material;
  seed?: number;
}): THREE.Group {
  const { palmBarkMat, frondMat, stoneMat, soilMat, shrubMat, seed = 0 } = params;
  const palm = new THREE.Group();

  // Architectural square stone planter bed with mulch & accent shrubs
  const curb = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.36, 2.3), stoneMat);
  curb.position.y = 0.18;
  curb.castShadow = true;
  curb.receiveShadow = true;
  palm.add(curb);

  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 1.9), soilMat);
  soil.position.y = 0.19;
  palm.add(soil);

  [
    [-0.65, -0.65],
    [0.65, -0.65],
    [-0.65, 0.65],
    [0.65, 0.65],
  ].forEach(([sx, sz]) => {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), shrubMat);
    tuft.position.set(sx, 0.45, sz);
    palm.add(tuft);
  });

  // Gently curving segmented trunk via CatmullRomCurve3 + TubeGeometry
  const leanX = Math.sin(seed * 1.7) * 0.45;
  const leanZ = Math.cos(seed * 1.3) * 0.35;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.25, 0),
    new THREE.Vector3(leanX * 0.35, 3.0, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.78, 6.0, leanZ * 0.78),
    new THREE.Vector3(leanX, 8.6, leanZ),
  ]);
  const trunkGeom = new THREE.TubeGeometry(curve, 12, 0.23, 9, false);
  const trunk = new THREE.Mesh(trunkGeom, palmBarkMat);
  trunk.castShadow = true;
  palm.add(trunk);

  // Crown shaft bulge
  const crownTop = new THREE.Vector3(leanX, 8.6, leanZ);
  const crownHub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 8), shrubMat);
  crownHub.position.copy(crownTop);
  palm.add(crownHub);

  // 14 Arched pinnate palm fronds built from bent plane strips with feathered alpha texture
  const frondBaseGeom = new THREE.PlaneGeometry(1.35, 3.8, 2, 6);
  const posAttr = frondBaseGeom.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i); // -1.9 to +1.9
    const t = (py + 1.9) / 3.8; // 0 base -> 1 tip
    // Shift origin to base & arch downward at tip
    posAttr.setY(i, t * 3.8);
    posAttr.setZ(i, -Math.pow(t, 1.9) * 1.25);
  }
  frondBaseGeom.computeVertexNormals();

  for (let tier = 0; tier < 2; tier++) {
    const count = tier === 0 ? 8 : 6;
    for (let i = 0; i < count; i++) {
      const frond = new THREE.Mesh(frondBaseGeom, frondMat);
      frond.position.set(crownTop.x, crownTop.y + 0.25 + tier * 0.22, crownTop.z);
      const yaw = (i / count) * Math.PI * 2 + tier * 0.42 + seed * 0.3;
      const pitch = tier === 0 ? 1.18 : 0.78;
      frond.rotation.order = 'YXZ';
      frond.rotation.y = yaw;
      frond.rotation.x = pitch;
      frond.castShadow = true;
      palm.add(frond);
    }
  }

  return palm;
}

function buildSurroundingDistrict(
  root: THREE.Group,
  worldWidthM: number,
  worldDepthM: number,
  grassTex: THREE.CanvasTexture,
  grassNrm: THREE.CanvasTexture,
  anisotropy: number
) {
  const outerGroundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    normalMap: grassNrm,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: '#2c6131',
    roughness: 0.9,
    metalness: 0.02,
  });
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(880, 760), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Textured perimeter avenues with dashed yellow centerlines & asphalt sheen
  const roadTex = createRoadAsphaltTexture(anisotropy);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    normalMap: createAsphaltNormalMap(anisotropy),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: createAsphaltRoughnessMap(anisotropy),
    roughness: 0.88,
    metalness: 0.06,
  });

  const hw = worldWidthM / 2 + 12;
  const hd = worldDepthM / 2 + 12;
  [
    { x: 0, z: hd, w: worldWidthM + 64, d: 14, rot: 0 },
    { x: 0, z: -hd, w: worldWidthM + 64, d: 14, rot: 0 },
    { x: -hw, z: 0, w: worldDepthM + 64, d: 14, rot: Math.PI / 2 },
    { x: hw, z: 0, w: worldDepthM + 64, d: 14, rot: Math.PI / 2 },
  ].forEach((r) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = r.rot;
    road.position.set(r.x, -0.025, r.z);
    road.receiveShadow = true;
    root.add(road);
  });

  // Instanced Horizon Forest Tree Belt & Avenue Boulevard Trees (replaces bare grey boxes!)
  const barkMat = new THREE.MeshStandardMaterial({
    map: createBarkTexture(false, anisotropy),
    roughness: 0.92,
  });
  const canopyMatA = new THREE.MeshStandardMaterial({ color: '#1b5e2a', roughness: 0.82 });
  const canopyMatB = new THREE.MeshStandardMaterial({ color: '#277234', roughness: 0.8 });

  const treeCoords: Array<[number, number, number]> = [];
  // Avenue tree boulevards flanking West/East/North/South perimeter roads
  for (let x = -hw - 16; x <= hw + 16; x += 18) {
    treeCoords.push([x, -hd - 12, 1.0 + (Math.abs(x) % 3) * 0.14]);
    treeCoords.push([x, hd + 12, 1.05 + (Math.abs(x) % 2) * 0.16]);
  }
  for (let z = -hd; z <= hd; z += 18) {
    treeCoords.push([-hw - 12, z, 1.05 + (Math.abs(z) % 3) * 0.14]);
    treeCoords.push([hw + 12, z, 1.0 + (Math.abs(z) % 2) * 0.16]);
  }
  // Dense outer treeline park ring so horizon looks lush & photorealistic in panoramic & eye-level shots
  for (let i = 0; i < 84; i++) {
    const ang = (i / 84) * Math.PI * 2;
    const rx = (hw + 48 + (i % 4) * 20) * Math.cos(ang);
    const rz = (hd + 44 + ((i + 2) % 4) * 18) * Math.sin(ang);
    treeCoords.push([rx, rz, 1.35 + (i % 4) * 0.25]);
  }

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.28, 0.45, 4.2, 7),
    barkMat,
    treeCoords.length
  );
  const canopyInstA = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(2.65, 1),
    canopyMatA,
    treeCoords.length
  );
  const canopyInstB = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(2.1, 1),
    canopyMatB,
    treeCoords.length
  );
  const dummy = new THREE.Object3D();

  treeCoords.forEach(([x, z, sc], idx) => {
    dummy.position.set(x, 2.1 * sc, z);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = idx * 0.85;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, 5.4 * sc, z);
    dummy.scale.set(sc * 1.15, sc * 0.85, sc * 1.1);
    dummy.updateMatrix();
    canopyInstA.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x + 0.9 * sc, 4.8 * sc, z - 0.7 * sc);
    dummy.scale.set(sc * 0.95, sc * 0.82, sc * 0.95);
    dummy.updateMatrix();
    canopyInstB.setMatrixAt(idx, dummy.matrix);
  });
  trunkInst.castShadow = true;
  canopyInstA.castShadow = true;
  canopyInstA.receiveShadow = true;
  canopyInstB.castShadow = true;
  canopyInstB.receiveShadow = true;
  root.add(trunkInst, canopyInstA, canopyInstB);

  // Subtle distant city skyline silhouettes far beyond the trees
  const skylineGeom = new THREE.BoxGeometry(16, 1, 14);
  const skylineMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });
  const skyline = new THREE.InstancedMesh(skylineGeom, skylineMat, 28);
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + 0.12;
    const dist = 290 + (i % 3) * 28;
    const h = 14 + (i % 6) * 8;
    dummy.position.set(Math.cos(ang) * dist, h / 2, Math.sin(ang) * dist);
    dummy.scale.set(1 + (i % 3) * 0.6, h, 1 + (i % 2) * 0.5);
    dummy.rotation.y = -ang;
    dummy.updateMatrix();
    skyline.setMatrixAt(i, dummy.matrix);
  }
  root.add(skyline);
}

function buildPerimeterFenceAndGate(
  root: THREE.Group,
  colliders: WallColliderBox[],
  worldWidthM: number,
  worldDepthM: number,
  emissiveSignMaterials: THREE.MeshStandardMaterial[],
  chainLinkMat: THREE.Material
) {
  const hw = worldWidthM / 2;
  const hd = worldDepthM / 2;
  const postMat = new THREE.MeshStandardMaterial({ color: '#181f2c', metalness: 0.78, roughness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#C83246',
    emissive: '#B63A4E',
    emissiveIntensity: 0.75,
  });
  emissiveSignMaterials.push(accentMat);

  const gateSpan = 16;
  [-gateSpan / 2 - 0.7, gateSpan / 2 + 0.7].forEach((gx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 1.4), postMat);
    pillar.position.set(gx, 2.3, hd);
    pillar.castShadow = true;
    root.add(pillar);
  });
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(gateSpan + 2.8, 0.9, 1.4), postMat);
  archBeam.position.set(0, 4.75, hd);
  archBeam.castShadow = true;
  root.add(archBeam);
  const archStrip = new THREE.Mesh(new THREE.BoxGeometry(gateSpan + 2.4, 0.16, 1.46), accentMat);
  archStrip.position.set(0, 4.32, hd);
  root.add(archStrip);

  colliders.push(
    { minX: -hw, maxX: hw, minZ: -hd - 0.6, maxZ: -hd + 0.6, minY: 0, maxY: 3, kind: 'fence' },
    { minX: -hw - 0.6, maxX: -hw + 0.6, minZ: -hd, maxZ: hd, minY: 0, maxY: 3, kind: 'fence' },
    { minX: hw - 0.6, maxX: hw + 0.6, minZ: -hd, maxZ: hd, minY: 0, maxY: 3, kind: 'fence' },
    { minX: -hw, maxX: -gateSpan / 2, minZ: hd - 0.6, maxZ: hd + 0.6, minY: 0, maxY: 3, kind: 'fence' },
    { minX: gateSpan / 2, maxX: hw, minZ: hd - 0.6, maxZ: hd + 0.6, minY: 0, maxY: 3, kind: 'fence' }
  );

  const railSegments = [
    { x: 0, z: -hd, w: worldWidthM, d: 0.18 },
    { x: -hw, z: 0, w: 0.18, d: worldDepthM },
    { x: hw, z: 0, w: 0.18, d: worldDepthM },
    { x: (-hw - gateSpan / 2) / 2, z: hd, w: hw - gateSpan / 2, d: 0.18 },
    { x: (hw + gateSpan / 2) / 2, z: hd, w: hw - gateSpan / 2, d: 0.18 },
  ];
  railSegments.forEach((seg) => {
    const wallBase = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.45, seg.d), postMat);
    wallBase.position.set(seg.x, 0.225, seg.z);
    wallBase.castShadow = true;
    root.add(wallBase);

    const meshWall = new THREE.Mesh(
      new THREE.BoxGeometry(seg.w, 1.85, Math.max(0.06, seg.d * 0.3)),
      chainLinkMat
    );
    meshWall.position.set(seg.x, 1.38, seg.z);
    root.add(meshWall);
  });
}

function buildChainLinkPitchFence(params: {
  parent: THREE.Group;
  w: number;
  d: number;
  height: number;
  chainLinkMat: THREE.Material;
  postMat: THREE.Material;
  openSouthGate?: boolean;
}) {
  const { parent, w, d, height, chainLinkMat, postMat, openSouthGate = true } = params;
  const hw = w / 2 + 0.65;
  const hd = d / 2 + 0.65;
  const postGeom = new THREE.CylinderGeometry(0.055, 0.065, height + 0.15, 8);
  const railH = 0.06;

  const addSideFence = (
    x1: number,
    z1: number,
    x2: number,
    z2: number
  ) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(z2 - z1, x2 - x1);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;

    const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(len, height), chainLinkMat);
    meshPanel.position.set(mx, height / 2, mz);
    meshPanel.rotation.y = -angle;
    parent.add(meshPanel);

    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(railH * 0.6, railH * 0.6, len, 6), postMat);
    topRail.rotation.z = Math.PI / 2;
    topRail.rotation.y = -angle;
    topRail.position.set(mx, height, mz);
    parent.add(topRail);

    const steps = Math.max(2, Math.round(len / 5.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = new THREE.Mesh(postGeom, postMat);
      p.position.set(x1 + (x2 - x1) * t, height / 2, z1 + (z2 - z1) * t);
      p.castShadow = true;
      parent.add(p);
    }
  };

  addSideFence(-hw, -hd, hw, -hd);
  addSideFence(hw, -hd, hw, hd);
  addSideFence(-hw, -hd, -hw, hd);
  if (openSouthGate) {
    addSideFence(-hw, hd, -3.5, hd);
    addSideFence(3.5, hd, hw, hd);
  } else {
    addSideFence(-hw, hd, hw, hd);
  }
}

function buildFootballGoal(w = 6.2, h = 2.25, d = 1.65): THREE.Group {
  const goal = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.48, roughness: 0.22 });
  const netMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    transparent: true,
    opacity: 0.36,
    wireframe: true,
    side: THREE.DoubleSide,
  });

  const postGeom = new THREE.CylinderGeometry(0.06, 0.06, h, 12);
  [-w / 2, w / 2].forEach((pz) => {
    const p = new THREE.Mesh(postGeom, postMat);
    p.position.set(0, h / 2, pz);
    p.castShadow = true;
    goal.add(p);

    const groundBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, d, 8), postMat);
    groundBar.rotation.z = Math.PI / 2;
    groundBar.position.set(-d / 2, 0.04, pz);
    goal.add(groundBar);

    const topSupp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, d, 8), postMat);
    topSupp.rotation.z = Math.PI / 2;
    topSupp.position.set(-d / 2, h, pz);
    goal.add(topSupp);

    const backVert = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 8), postMat);
    backVert.position.set(-d, h / 2, pz);
    goal.add(backVert);
  });

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, w, 12), postMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, h, 0);
  bar.castShadow = true;
  goal.add(bar);

  const backCross = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, w, 8), postMat);
  backCross.rotation.x = Math.PI / 2;
  backCross.position.set(-d, 0.04, 0);
  goal.add(backCross);

  const net = new THREE.Mesh(new THREE.BoxGeometry(d, h * 0.96, w), netMat);
  net.position.set(-d / 2, h * 0.48, 0);
  goal.add(net);

  return goal;
}

function buildRealisticCarMesh(
  bodyColor: string,
  emissiveTaillights: THREE.MeshStandardMaterial[],
  isSuv = false
): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: 0.74,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    metalness: 0.25,
    roughness: 0.05,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.18 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.55,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#ef4444',
    emissiveIntensity: 0.55,
  });
  emissiveTaillights.push(headMat, tailMat);

  // Sculpted Extruded Wedge Profile (Hood -> Raked Windshield -> Cabin Roof -> Trunk)
  const hScale = isSuv ? 1.16 : 1.0;
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-2.12, 0.26);
  sideShape.lineTo(2.14, 0.26);
  sideShape.lineTo(2.18, 0.62 * hScale);
  sideShape.lineTo(1.75, 0.82 * hScale); // hood front
  sideShape.lineTo(0.86, 0.9 * hScale);  // windshield cowl
  sideShape.lineTo(0.28, 1.4 * hScale);  // roof front
  sideShape.lineTo(isSuv ? -1.48 : -1.02, 1.38 * hScale); // roof rear
  sideShape.lineTo(isSuv ? -1.96 : -1.68, 0.95 * hScale); // rear glass
  sideShape.lineTo(-2.14, 0.86 * hScale); // trunk lip
  sideShape.closePath();

  const bodyGeom = new THREE.ExtrudeGeometry(sideShape, {
    depth: 1.82,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  bodyGeom.translate(0, 0, -0.91);
  const bodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  car.add(bodyMesh);

  // Dark greenhouse side & windshield glazing wrap
  const glassMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isSuv ? 2.65 : 2.28, 0.44 * hScale, 1.88),
    glassMat
  );
  glassMesh.position.set(isSuv ? -0.45 : -0.32, 1.13 * hScale, 0);
  car.add(glassMesh);

  // Lower rocker skirt & bumper trim
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.14, 1.86), trimMat);
  skirt.position.set(0, 0.24, 0);
  car.add(skirt);

  // Side mirrors
  [-0.98, 0.98].forEach((mz) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.16), bodyMat);
    mirror.position.set(0.65, 0.96 * hScale, mz);
    car.add(mirror);
  });

  // 4 Tires + 5-spoke metallic rims
  const tireGeom = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18);
  tireGeom.rotateX(Math.PI / 2);
  const rimGeom = new THREE.CylinderGeometry(0.21, 0.21, 0.255, 10);
  rimGeom.rotateX(Math.PI / 2);
  [
    [-1.32, -0.88],
    [1.32, -0.88],
    [-1.32, 0.88],
    [1.32, 0.88],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(tireGeom, tireMat);
    tire.position.set(wx, 0.34, wz);
    tire.castShadow = true;
    car.add(tire);
    const rim = new THREE.Mesh(rimGeom, rimMat);
    rim.position.set(wx, 0.34, wz);
    car.add(rim);
  });

  // Headlights, Front Grille & LED Taillights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.88), trimMat);
  grille.position.set(2.2, 0.56, 0);
  car.add(grille);

  [-0.66, 0.66].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.3), headMat);
    hl.position.set(2.19, 0.65, lz);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.34), tailMat);
    tl.position.set(-2.18, 0.72, lz);
    car.add(tl);
  });

  return car;
}

function buildWalkableBuilding(params: {
  fac: FacilityRecord;
  colliders: WallColliderBox[];
  doors: DoorRuntime[];
  clickTargets: WorldClickTarget[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  interiorLights: THREE.PointLight[];
  shrubMat: THREE.Material;
  anisotropy: number;
}): THREE.Group {
  const {
    fac,
    colliders,
    doors,
    clickTargets,
    emissiveSignMaterials,
    interiorLights,
    shrubMat,
    anisotropy,
  } = params;
  const g = new THREE.Group();
  const w = fac.location2D.width;
  const d = fac.location2D.height;
  const h = Math.max(4.4, fac.dimensions.heightM);
  const { cx, cz } = getFacilityCenterXZ(fac);
  g.position.set(cx, 0, cz);
  g.rotation.y = fac.location3D.rotY;

  const isGym = fac.type === 'gimnasio' || fac.type === 'musculacion';
  const isArena = fac.type === 'basquet' || fac.type === 'futsal' || fac.type === 'voley';
  const isPoolHall = fac.type === 'piscina_semi';
  const isMedical = fac.type === 'consultorio';
  const isVestuarios = fac.type === 'vestuarios' || fac.type === 'duchas';
  const isRecepcion = fac.type === 'recepcion' || fac.type === 'oficinas' || fac.type === 'sala_reuniones';

  // Concrete Plinth Base
  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#2c3340',
    roughness: 0.78,
    metalness: 0.08,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.2, d + 1.1), plinthMat);
  plinth.position.y = 0.06;
  plinth.receiveShadow = true;
  g.add(plinth);

  // High-Fidelity Interior Floors
  let floorMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  if (isGym) {
    floorMat = new THREE.MeshStandardMaterial({
      map: createGymFloorTexture(anisotropy),
      roughness: 0.65,
      metalness: 0.08,
    });
  } else if (isArena) {
    floorMat = new THREE.MeshPhysicalMaterial({
      map: createIndoorCourtTexture(fac.type as 'basquet' | 'futsal' | 'voley', anisotropy),
      roughness: 0.25,
      metalness: 0.05,
      clearcoat: fac.type === 'basquet' ? 0.85 : 0.3,
      clearcoatRoughness: 0.12,
    });
  } else {
    floorMat = new THREE.MeshStandardMaterial({
      color: isMedical ? '#dbeafe' : isVestuarios ? '#475569' : '#1e293b',
      roughness: 0.38,
      metalness: 0.14,
    });
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), floorMat);
  floor.position.y = 0.14;
  floor.receiveShadow = true;
  g.add(floor);
  clickTargets.push({ mesh: floor, facilityId: fac.id });

  // Architectural Composite Cladding + Light-Grey Concrete Pilasters + Crimson LED Fascia
  const wallColor = fac.model3D.wallColor || '#191f2a';
  const wallMat = new THREE.MeshStandardMaterial({
    map: createBuildingFacadeTexture(wallColor, fac.model3D.accentColor || '#C83246', anisotropy),
    normalMap: createBuildingFacadeNormalMap(anisotropy),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.44,
    metalness: 0.32,
  });
  const concreteColMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.72,
    metalness: 0.08,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: '#0d1118',
    metalness: 0.62,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#C83246',
    emissive: '#B63A4E',
    emissiveIntensity: 0.95,
    roughness: 0.22,
  });
  emissiveSignMaterials.push(trimMat);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.12,
    clearcoat: 1.0,
    envMapIntensity: 1.65,
  });
  const metalFrameMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.86,
    roughness: 0.2,
  });

  const wallThick = 0.36;
  const hw = w / 2;
  const hd = d / 2;

  const worldPt = (lx: number, lz: number) => {
    const cos = Math.cos(fac.location3D.rotY);
    const sin = Math.sin(fac.location3D.rotY);
    return {
      wx: cx + lx * cos + lz * sin,
      wz: cz - lx * sin + lz * cos,
    };
  };

  const addWallCollider = (
    lx1: number,
    lx2: number,
    lz1: number,
    lz2: number,
    kind: 'wall' | 'door' | 'prop' = 'wall',
    doorId?: string
  ) => {
    const p1 = worldPt(lx1, lz1);
    const p2 = worldPt(lx2, lz2);
    const pad = 0.25;
    colliders.push({
      minX: Math.min(p1.wx, p2.wx) - pad,
      maxX: Math.max(p1.wx, p2.wx) + pad,
      minZ: Math.min(p1.wz, p2.wz) - pad,
      maxZ: Math.max(p1.wz, p2.wz) + pad,
      minY: 0,
      maxY: h,
      kind,
      doorId,
      facilityId: fac.id,
    });
    return colliders.length - 1;
  };

  const wallSides: Array<'north' | 'south' | 'east' | 'west'> = ['north', 'south', 'east', 'west'];
  wallSides.forEach((side) => {
    const isHorizontal = side === 'north' || side === 'south';
    const span = isHorizontal ? w : d;
    const wallDoors = (fac.model3D.doors || []).filter((dr) => dr.wall === side);
    const isGlassCurtain =
      ((isGym || isRecepcion || isVestuarios || isArena) && side === 'north') ||
      (isMedical && (side === 'west' || side === 'north'));

    const makeSegmentMesh = (segStart: number, segEnd: number, yStart = 0, segH = h) => {
      const len = segEnd - segStart;
      if (len <= 0.15) return;
      const mid = (segStart + segEnd) / 2 - span / 2;
      const useCurtain = isGlassCurtain && yStart === 0 && segH > 2;
      const glassHeight = Math.min(segH, 3.6);
      const headerHeight = segH - glassHeight;

      if (useCurtain) {
        const zPos = side === 'north' ? -hd : hd;
        const xPos = side === 'west' ? -hw : hw;

        // Glazed curtain window pane
        const gGeom = isHorizontal
          ? new THREE.BoxGeometry(len, glassHeight, 0.14)
          : new THREE.BoxGeometry(0.14, glassHeight, len);
        const gMesh = new THREE.Mesh(gGeom, glassMat);
        gMesh.position.set(isHorizontal ? mid : xPos, glassHeight / 2 + 0.16, isHorizontal ? zPos : mid);
        gMesh.receiveShadow = true;
        g.add(gMesh);
        clickTargets.push({ mesh: gMesh, facilityId: fac.id });

        // Upper black/obsidian architectural fascia band above curtain glass
        if (headerHeight > 0.25) {
          const fGeom = isHorizontal
            ? new THREE.BoxGeometry(len, headerHeight, wallThick + 0.18)
            : new THREE.BoxGeometry(wallThick + 0.18, headerHeight, len);
          const fMesh = new THREE.Mesh(fGeom, obsidianMat);
          fMesh.position.set(
            isHorizontal ? mid : xPos,
            glassHeight + headerHeight / 2,
            isHorizontal ? zPos : mid
          );
          fMesh.castShadow = true;
          g.add(fMesh);
        }

        // Sleek vertical mullions & horizontal transom bars
        if (len > 2.2) {
          const mullions = Math.max(2, Math.floor(len / 2.8));
          for (let m = 0; m <= mullions; m++) {
            const mOff = mid - len / 2 + (len * m) / mullions;
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, glassHeight, 0.26), metalFrameMat);
            post.position.set(isHorizontal ? mOff : xPos, glassHeight / 2 + 0.16, isHorizontal ? zPos : mOff);
            post.castShadow = true;
            g.add(post);
          }
          // Mid horizontal aluminum transom bar
          const transomGeom = isHorizontal
            ? new THREE.BoxGeometry(len, 0.08, 0.22)
            : new THREE.BoxGeometry(0.22, 0.08, len);
          const transom = new THREE.Mesh(transomGeom, metalFrameMat);
          transom.position.set(isHorizontal ? mid : xPos, 2.55, isHorizontal ? zPos : mid);
          g.add(transom);
        }

        // Exterior rectangular concrete planter troughs along glazed storefronts (Image 1!)
        if (isHorizontal && len > 5 && side === 'north') {
          const planters = Math.max(1, Math.floor(len / 5.5));
          for (let p = 0; p < planters; p++) {
            const px = mid - len / 2 + ((p + 0.5) * len) / planters;
            const pot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.85), concreteColMat);
            pot.position.set(px, 0.34, zPos - 0.85);
            pot.castShadow = true;
            pot.receiveShadow = true;
            g.add(pot);
            for (let b = -1; b <= 1; b++) {
              const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), shrubMat);
              plant.scale.set(1.15, 0.95, 1.0);
              plant.position.set(px + b * 0.65, 0.78, zPos - 0.85);
              plant.castShadow = true;
              g.add(plant);
            }
          }
        }
      } else {
        const geom = isHorizontal
          ? new THREE.BoxGeometry(len, segH, wallThick)
          : new THREE.BoxGeometry(wallThick, segH, len);
        const mesh = new THREE.Mesh(geom, wallMat);
        if (isHorizontal) {
          const zPos = side === 'north' ? -hd : hd;
          mesh.position.set(mid, yStart + segH / 2, zPos);
        } else {
          const xPos = side === 'west' ? -hw : hw;
          mesh.position.set(xPos, yStart + segH / 2, mid);
        }
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        g.add(mesh);
        clickTargets.push({ mesh, facilityId: fac.id });
      }

      if (yStart === 0) {
        if (isHorizontal) {
          const zPos = side === 'north' ? -hd : hd;
          addWallCollider(mid - len / 2, mid + len / 2, zPos - wallThick / 2, zPos + wallThick / 2);
        } else {
          const xPos = side === 'west' ? -hw : hw;
          addWallCollider(xPos - wallThick / 2, xPos + wallThick / 2, mid - len / 2, mid + len / 2);
        }
      }
    };

    if (wallDoors.length === 0) {
      makeSegmentMesh(0, span);
      return;
    }

    const sortedDoors = [...wallDoors].sort((a, b) => a.offsetRatio - b.offsetRatio);
    let cursor = 0;

    sortedDoors.forEach((doorSpec: FacilityDoorSpec, dIdx) => {
      const doorCenter = doorSpec.offsetRatio * span;
      const dHalf = doorSpec.widthM / 2;
      const dStart = Math.max(0.8, doorCenter - dHalf);
      const dEnd = Math.min(span - 0.8, doorCenter + dHalf);
      const doorH = Math.min(h - 0.85, doorSpec.heightM || 2.9);

      makeSegmentMesh(cursor, dStart);
      makeSegmentMesh(dStart, dEnd, doorH, h - doorH);

      const doorLocalMid = (dStart + dEnd) / 2 - span / 2;
      const doorPivotGroup = new THREE.Group();
      const leafWidth = (dEnd - dStart) / 2 - 0.04;
      const leftPivot = new THREE.Group();
      const rightPivot = new THREE.Group();

      const leafMat = new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.45,
        roughness: 0.06,
        metalness: 0.25,
        clearcoat: 1.0,
      });

      const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, doorH - 0.12, 0.08), leafMat);
      leftPanel.position.set(leafWidth / 2, doorH / 2, 0);
      leftPivot.add(leftPanel);
      const handleL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), trimMat);
      handleL.position.set(leafWidth - 0.12, 1.15, 0.06);
      leftPivot.add(handleL);

      const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, doorH - 0.12, 0.08), leafMat);
      rightPanel.position.set(-leafWidth / 2, doorH / 2, 0);
      rightPivot.add(rightPanel);
      const handleR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), trimMat);
      handleR.position.set(-(leafWidth - 0.12), 1.15, 0.06);
      rightPivot.add(handleR);

      leftPivot.position.set(-(dEnd - dStart) / 2, 0, 0);
      rightPivot.position.set((dEnd - dStart) / 2, 0, 0);
      doorPivotGroup.add(leftPivot, rightPivot);

      const lintelAccent = new THREE.Mesh(
        new THREE.BoxGeometry(dEnd - dStart + 0.4, 0.16, wallThick + 0.24),
        trimMat
      );
      lintelAccent.position.set(0, doorH + 0.06, 0);
      doorPivotGroup.add(lintelAccent);

      if (dIdx === 0) {
        const canopyGlass = new THREE.Mesh(
          new THREE.BoxGeometry(dEnd - dStart + 2.4, 0.1, 2.2),
          glassMat
        );
        canopyGlass.position.set(0, doorH + 0.34, 1.15);
        doorPivotGroup.add(canopyGlass);
        const canopyBeam = new THREE.Mesh(
          new THREE.BoxGeometry(dEnd - dStart + 2.46, 0.08, 0.1),
          metalFrameMat
        );
        canopyBeam.position.set(0, doorH + 0.34, 2.2);
        doorPivotGroup.add(canopyBeam);
      }

      let worldDoorPos: { wx: number; wz: number };
      let colIdx: number;
      if (isHorizontal) {
        const zPos = side === 'north' ? -hd : hd;
        doorPivotGroup.position.set(doorLocalMid, 0.16, zPos);
        if (side === 'north') doorPivotGroup.rotation.y = Math.PI;
        worldDoorPos = worldPt(doorLocalMid, zPos);
        colIdx = addWallCollider(
          doorLocalMid - (dEnd - dStart) / 2,
          doorLocalMid + (dEnd - dStart) / 2,
          zPos - 0.18,
          zPos + 0.18,
          'door',
          doorSpec.id
        );
      } else {
        const xPos = side === 'west' ? -hw : hw;
        doorPivotGroup.position.set(xPos, 0.16, doorLocalMid);
        doorPivotGroup.rotation.y = side === 'east' ? Math.PI / 2 : -Math.PI / 2;
        worldDoorPos = worldPt(xPos, doorLocalMid);
        colIdx = addWallCollider(
          xPos - 0.18,
          xPos + 0.18,
          doorLocalMid - (dEnd - dStart) / 2,
          doorLocalMid + (dEnd - dStart) / 2,
          'door',
          doorSpec.id
        );
      }
      g.add(doorPivotGroup);
      clickTargets.push({ mesh: doorPivotGroup, facilityId: fac.id, doorId: doorSpec.id });

      const initialOpen = Boolean(doorSpec.isOpen);
      if (initialOpen) {
        colliders[colIdx].maxY = -1;
        leftPivot.rotation.y = -Math.PI * 0.48;
        rightPivot.rotation.y = Math.PI * 0.48;
      }

      doors.push({
        id: doorSpec.id,
        facilityId: fac.id,
        facilityName: fac.name,
        label: doorSpec.label,
        worldX: worldDoorPos.wx,
        worldZ: worldDoorPos.wz,
        isOpen: initialOpen,
        openProgress: initialOpen ? 1 : 0,
        leftLeaf: leftPivot,
        rightLeaf: rightPivot,
        colliderIndex: colIdx,
      });

      cursor = dEnd;
    });

    makeSegmentMesh(cursor, span);
  });

  // Exterior Concrete Architectural Pilaster Columns on corners & North Promenade facade
  [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, h + 0.35, 0.95), concreteColMat);
    col.position.set(px, (h + 0.35) / 2, pz);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
  });

  // Projecting Obsidian Canopy Fascia + Glowing Neon-Crimson Soffit Trim Strip
  if (fac.model3D.hasRoof) {
    const overhang = isGym || isRecepcion ? 1.8 : 1.4;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + overhang, 0.44, d + overhang),
      obsidianMat
    );
    roof.position.y = h + 0.22;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // Bold upper architectural crown fascia on Gym/Reception facing promenade
    if (isGym || isRecepcion) {
      const upperFascia = new THREE.Mesh(
        new THREE.BoxGeometry(w + overhang + 0.1, 1.45, 0.45),
        obsidianMat
      );
      upperFascia.position.set(0, h + 0.95, -hd - overhang / 2 + 0.2);
      upperFascia.castShadow = true;
      g.add(upperFascia);
    }

    // Continuous Crimson LED Underglow Fascia Strip
    const fasciaGlow = new THREE.Mesh(
      new THREE.BoxGeometry(w + overhang + 0.14, 0.15, d + overhang + 0.14),
      trimMat
    );
    fasciaGlow.position.y = h - 0.03;
    g.add(fasciaGlow);

    if (isArena || isPoolHall) {
      const trussCount = Math.max(4, Math.floor(w / 6.5));
      for (let t = 0; t < trussCount; t++) {
        const tx = -hw + 2 + ((w - 4) * t) / Math.max(1, trussCount - 1);
        const truss = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, d - 0.8), metalFrameMat);
        truss.position.set(tx, h - 0.35, 0);
        g.add(truss);
      }
    }

    // Rooftop Solar Panels & HVAC Equipment
    const solarMat = new THREE.MeshPhysicalMaterial({
      color: '#0f2747',
      metalness: 0.78,
      roughness: 0.14,
      clearcoat: 0.9,
    });
    const solarCols = Math.max(2, Math.floor(w / 10));
    for (let s = 0; s < solarCols; s++) {
      const sx = -hw + 4 + ((w - 8) * s) / Math.max(1, solarCols - 1);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.5), solarMat);
      panel.position.set(sx, h + 0.65, -d * 0.16);
      panel.rotation.x = 0.22;
      panel.castShadow = true;
      g.add(panel);
    }

    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.05, 2.2),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.55, roughness: 0.45 })
    );
    hvac.position.set(hw - 4.2, h + 0.92, d * 0.22);
    hvac.castShadow = true;
    g.add(hvac);
  }

  // Interior Warm Architectural Lighting
  const ceilingLight = new THREE.PointLight(isMedical ? 0xe0f2fe : 0xfff5f5, 1.65, Math.max(w, d) * 1.5, 1.2);
  ceilingLight.position.set(0, h - 0.7, 0);
  g.add(ceilingLight);
  interiorLights.push(ceilingLight);

  // Overhead LED Linear Light Strips inside Gym & Arenas
  if (isGym || isArena || isRecepcion) {
    const stripMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#f8fafc',
      emissiveIntensity: 0.9,
    });
    emissiveSignMaterials.push(stripMat);
    const barCount = Math.max(2, Math.floor(w / 9));
    for (let b = 0; b < barCount; b++) {
      const bx = -hw + 4 + ((w - 8) * b) / Math.max(1, barCount - 1);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, d * 0.65), stripMat);
      bar.position.set(bx, h - 0.16, 0);
      g.add(bar);
    }
  }

  // Rich Photorealistic Interiors
  if (isGym) {
    const rackSteel = metalFrameMat;
    const plateRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.2 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.92, roughness: 0.14 });
    const padMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.65 });

    // 4 Power Squat Racks + Barbells + Olympic Plates + Weight Benches
    for (let i = 0; i < 4; i++) {
      const rx = -hw + 4.8 + i * 6.8;
      const rz = -hd + 3.8;
      const rack = new THREE.Group();
      [
        [-0.68, -0.68],
        [0.68, -0.68],
        [-0.68, 0.68],
        [0.68, 0.68],
      ].forEach(([px, pz]) => {
        const upright = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), rackSteel);
        upright.position.set(px, 1.2, pz);
        upright.castShadow = true;
        rack.add(upright);
      });
      const pullup = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.38, 8), rackSteel);
      pullup.rotation.z = Math.PI / 2;
      pullup.position.set(0, 2.34, 0.62);
      rack.add(pullup);

      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.25, 10), chromeMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 1.44, 0.36);
      rack.add(bar);
      [-0.9, 0.9].forEach((ox) => {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 16), plateRed);
        plate.rotation.z = Math.PI / 2;
        plate.position.set(ox, 1.44, 0.36);
        rack.add(plate);
      });

      // Adjustable workout bench
      const benchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 1.25), rackSteel);
      benchFrame.position.set(0, 0.22, 0.15);
      rack.add(benchFrame);
      const benchPad = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 1.3), padMat);
      benchPad.position.set(0, 0.44, 0.15);
      rack.add(benchPad);

      rack.position.set(rx, 0.22, rz);
      g.add(rack);
    }

    // 2 Dual-Pulley Functional Cable Crossover Machines (clearly visible through front curtain glass!)
    [-w * 0.24, w * 0.22].forEach((cxCable) => {
      const cable = new THREE.Group();
      [-1.55, 1.55].forEach((dx) => {
        const stackTower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.35, 0.65), rackSteel);
        stackTower.position.set(dx, 1.18, 0);
        stackTower.castShadow = true;
        cable.add(stackTower);
        const weightCol = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.55, 0.42), plateRed);
        weightCol.position.set(dx, 0.95, 0);
        cable.add(weightCol);
      });
      const topArch = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.16, 0.24), rackSteel);
      topArch.position.set(0, 2.35, 0);
      cable.add(topArch);
      cable.position.set(cxCable, 0.22, 0.2);
      g.add(cable);
    });

    // Tiered Dumbbell Rack with Chrome Dumbbells
    const dbRack = new THREE.Group();
    const dbStand = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.88, 0.65), rackSteel);
    dbStand.position.y = 0.44;
    dbRack.add(dbStand);
    for (let db = 0; db < 7; db++) {
      const dx = -1.65 + db * 0.55;
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 10), chromeMat);
      bell.position.set(dx, 0.94, 0);
      dbRack.add(bell);
    }
    dbRack.position.set(0, 0.22, -hd + 2.1);
    g.add(dbRack);

    // Cardio Treadmills & Spin Bikes along South/Side Zones
    for (let i = 0; i < 6; i++) {
      const tx = -hw + 4.4 + i * 3.1;
      const tz = hd - 3.6;
      const tread = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 1.95), rackSteel);
      deck.position.y = 0.12;
      tread.add(deck);
      const consolePost = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.28, 0.26), rackSteel);
      consolePost.position.set(0, 0.72, -0.78);
      tread.add(consolePost);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.06), trimMat);
      screen.position.set(0, 1.28, -0.64);
      tread.add(screen);
      tread.position.set(tx, 0.22, tz);
      g.add(tread);
    }

    const smartScreenTex = createSmartScreenTexture('SMART GYM VBT · EN VIVO', anisotropy);
    const screenMat = new THREE.MeshStandardMaterial({
      map: smartScreenTex,
      emissiveMap: smartScreenTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.7,
    });
    emissiveSignMaterials.push(screenMat);
    const gymScreen = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 0.12), screenMat);
    gymScreen.position.set(w * 0.2, 2.55, hd - 0.3);
    gymScreen.rotation.y = Math.PI;
    g.add(gymScreen);

    const mirror = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.45, 2.2),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.95, roughness: 0.05 })
    );
    mirror.position.set(-w * 0.22, 1.48, hd - 0.24);
    mirror.rotation.y = Math.PI;
    g.add(mirror);
  } else if (fac.type === 'basquet') {
    const glassBoardMat = new THREE.MeshPhysicalMaterial({
      color: '#e2e8f0',
      transparent: true,
      opacity: 0.48,
      roughness: 0.06,
      clearcoat: 1.0,
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#f97316', metalness: 0.58, roughness: 0.26 });
    const netMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', wireframe: true, transparent: true, opacity: 0.7 });
    [-1, 1].forEach((dir) => {
      const hoop = new THREE.Group();
      const basePad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.9), trimMat);
      basePad.position.set(dir * (hw - 1.5), 0.55, 0);
      hoop.add(basePad);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.35, 0.28), metalFrameMat);
      pole.position.set(dir * (hw - 1.8), 1.85, 0);
      hoop.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.22), metalFrameMat);
      arm.position.set(dir * (hw - 2.3), 3.32, 0);
      hoop.add(arm);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 1.85), glassBoardMat);
      board.position.set(dir * (hw - 2.85), 3.32, 0);
      hoop.add(board);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 10, 20), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(dir * (hw - 3.2), 3.05, 0);
      hoop.add(rim);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.13, 0.42, 10, 1, true), netMat);
      net.position.set(dir * (hw - 3.2), 2.82, 0);
      hoop.add(net);
      g.add(hoop);
    });

    // Modular Indoor Side Bleacher Risers (Instanced crimson seats)
    const riserMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72 });
    const seatGeom = new THREE.BoxGeometry(0.46, 0.36, 0.42);
    const seatInst = new THREE.InstancedMesh(seatGeom, new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 }), 48);
    const sDummy = new THREE.Object3D();
    let si = 0;
    [-1, 1].forEach((side) => {
      for (let tier = 0; tier < 2; tier++) {
        const riser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.45, 0.85), riserMat);
        riser.position.set(0, 0.42 + tier * 0.45, side * (hd - 1.2 - (1 - tier) * 0.85));
        g.add(riser);
        for (let c = 0; c < 12; c++) {
          if (si >= 48) break;
          sDummy.position.set(-w * 0.25 + c * ((w * 0.5) / 11), 0.76 + tier * 0.45, riser.position.z);
          sDummy.updateMatrix();
          seatInst.setMatrixAt(si++, sDummy.matrix);
        }
      }
    });
    g.add(seatInst);
  } else if (fac.type === 'voley') {
    [-hd + 2.2, hd - 2.2].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 10), trimMat);
      pole.position.set(0, 1.35, pz);
      g.add(pole);
    });
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(d - 4.4, 1.05),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', wireframe: true, transparent: true, opacity: 0.68 })
    );
    net.rotation.y = Math.PI / 2;
    net.position.set(0, 1.95, 0);
    g.add(net);
    const topTape = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, d - 4.4), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    topTape.position.set(0, 2.48, 0);
    g.add(topTape);
  } else if (fac.type === 'futsal') {
    [-1, 1].forEach((dir) => {
      const goal = buildFootballGoal(3.2, 2.0, 1.0);
      goal.position.set(dir * (hw - 2.2), 0.22, 0);
      if (dir === -1) goal.rotation.y = Math.PI;
      g.add(goal);
    });
  } else if (isVestuarios) {
    const lockerMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.35 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.58 });
    for (let i = 0; i < 8; i++) {
      const lx = -hw + 2.6 + i * 2.4;
      const locker = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.65), lockerMat);
      locker.position.set(lx, 1.25, -hd + 1.4);
      locker.castShadow = true;
      g.add(locker);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.45, 0.72), woodMat);
    bench.position.set(0, 0.44, 0);
    bench.castShadow = true;
    g.add(bench);
    // Frosted shower stalls along rear wall
    for (let sh = 0; sh < 4; sh++) {
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 1.8), glassMat);
      divider.position.set(-hw + 3 + sh * 2.8, 1.2, hd - 1.1);
      g.add(divider);
    }
  } else if (isRecepcion || isMedical) {
    const deskMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35 });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.08, 1.15), deskMat);
    desk.position.set(0, 0.76, isMedical ? -1.4 : 0.4);
    desk.castShadow = true;
    g.add(desk);
    const deskAccent = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.12, 1.18), trimMat);
    deskAccent.position.set(0, 0.8, desk.position.z);
    g.add(deskAccent);

    if (isMedical) {
      // Physio treatment table
      const plinthBed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.82), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 }));
      plinthBed.position.set(4.2, 0.58, 1.6);
      plinthBed.castShadow = true;
      g.add(plinthBed);
    }

    const screenTex = createSmartScreenTexture(
      isMedical ? 'DIAGNÓSTICO & REHAB PRO' : 'SPORTPRO ACCESS CONTROL',
      anisotropy
    );
    const tvMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.7,
    });
    emissiveSignMaterials.push(tvMat);
    const tv = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.65, 0.1), tvMat);
    tv.position.set(0, 2.35, hd - 0.32);
    tv.rotation.y = Math.PI;
    g.add(tv);
  }

  return g;
}

function buildOutdoorFacility(params: {
  fac: FacilityRecord;
  colliders: WallColliderBox[];
  clickTargets: WorldClickTarget[];
  poolWaterMaterials: THREE.MeshPhysicalMaterial[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  chainLinkMat: THREE.Material;
  barkMat: THREE.Material;
  leafMats: THREE.Material[];
  stoneMat: THREE.Material;
  soilMat: THREE.Material;
  shrubMat: THREE.Material;
  flowerMat: THREE.Material;
  anisotropy: number;
}): THREE.Group {
  const {
    fac,
    colliders,
    clickTargets,
    poolWaterMaterials,
    emissiveSignMaterials,
    chainLinkMat,
    barkMat,
    leafMats,
    stoneMat,
    soilMat,
    shrubMat,
    flowerMat,
    anisotropy,
  } = params;
  const g = new THREE.Group();
  const w = fac.location2D.width;
  const d = fac.location2D.height;
  const { cx, cz } = getFacilityCenterXZ(fac);
  g.position.set(cx, 0, cz);
  g.rotation.y = fac.location3D.rotY;

  const turfNrm = createGrassNormalMap(anisotropy);
  const fencePostMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.82, roughness: 0.25 });

  if (fac.type.startsWith('futbol_')) {
    const tex = createFootballPitchTexture(
      fac.type as 'futbol_11' | 'futbol_9' | 'futbol_7' | 'futbol_5' | 'futbol_3',
      anisotropy
    );
    const pitchMat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: turfNrm,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.84,
      metalness: 0.02,
    });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.025;
    pitch.receiveShadow = true;
    g.add(pitch);
    clickTargets.push({ mesh: pitch, facilityId: fac.id });

    // Chain-link sports mesh fence surrounding field perimeter (Image 1 & 2!)
    buildChainLinkPitchFence({
      parent: g,
      w,
      d,
      height: fac.type === 'futbol_11' ? 3.2 : 3.6,
      chainLinkMat,
      postMat: fencePostMat,
      openSouthGate: true,
    });

    const gw = fac.type === 'futbol_11' ? 7.3 : fac.type === 'futbol_7' ? 6.0 : 3.2;
    const gh = fac.type === 'futbol_11' ? 2.44 : 2.05;
    [-1, 1].forEach((dir) => {
      const goal = buildFootballGoal(gw, gh, 1.65);
      goal.position.set(dir * (w / 2 - 2.3), 0.025, 0);
      if (dir === -1) goal.rotation.y = Math.PI;
      g.add(goal);
    });

    // Corner Flags
    const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
    const flagClothMat = new THREE.MeshStandardMaterial({ color: '#ef4444', side: THREE.DoubleSide });
    [
      [-w / 2 + 2.2, -d / 2 + 2.0],
      [w / 2 - 2.2, -d / 2 + 2.0],
      [-w / 2 + 2.2, d / 2 - 2.0],
      [w / 2 - 2.2, d / 2 - 2.0],
    ].forEach(([fx, fz]) => {
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), flagPoleMat);
      fp.position.set(fx, 0.68, fz);
      g.add(fp);
      const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), flagClothMat);
      pennant.position.set(fx + 0.21, 1.2, fz);
      g.add(pennant);
    });

    // Crimson & Dark-Glass Team Dugout Shelters along touchline (Image 1!)
    const benchMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.48 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.34 });
    const seatMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.38 });
    const smokedGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#1e293b',
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
      clearcoat: 1.0,
    });
    [-7.2, 7.2].forEach((bx) => {
      const dugoutZ = d / 2 - 0.6;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.05, 0.12), smokedGlassMat);
      frame.position.set(bx, 1.05, dugoutZ + 0.55);
      g.add(frame);

      const top = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 1.35), canopyMat);
      top.position.set(bx, 2.1, dugoutZ);
      top.castShadow = true;
      g.add(top);

      const baseBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 1.15), benchMat);
      baseBar.position.set(bx, 0.1, dugoutZ);
      g.add(baseBar);

      [-2.4, 0, 2.4].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.05, 0.1), benchMat);
        post.position.set(bx + px, 1.05, dugoutZ + 0.52);
        g.add(post);
      });

      for (let s = -2; s <= 2; s++) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.44), seatMat);
        seat.position.set(bx + s * 0.85, 0.52, dugoutZ + 0.1);
        g.add(seat);
      }
    });
  } else if (fac.type === 'hockey') {
    const tex = createHockeyPitchTexture(anisotropy);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: turfNrm,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.72,
      metalness: 0.04,
    });
    const field = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    field.rotation.x = -Math.PI / 2;
    field.position.y = 0.025;
    field.receiveShadow = true;
    g.add(field);
    clickTargets.push({ mesh: field, facilityId: fac.id });

    buildChainLinkPitchFence({
      parent: g,
      w,
      d,
      height: 3.0,
      chainLinkMat,
      postMat: fencePostMat,
      openSouthGate: true,
    });

    [-1, 1].forEach((dir) => {
      const goal = buildFootballGoal(3.66, 2.14, 1.2);
      goal.position.set(dir * (w / 2 - 2.2), 0.025, 0);
      if (dir === -1) goal.rotation.y = Math.PI;
      g.add(goal);
    });
  } else if (fac.type === 'softbol' || fac.type === 'beisbol') {
    const tex = createDiamondTexture(anisotropy);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: turfNrm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.85,
      metalness: 0.02,
    });
    const diamond = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    diamond.rotation.x = -Math.PI / 2;
    diamond.position.y = 0.025;
    diamond.receiveShadow = true;
    g.add(diamond);
    clickTargets.push({ mesh: diamond, facilityId: fac.id });

    // 3D Raised Pitcher's Mound + Bases + Backstop Mesh Screen
    const clayMat = new THREE.MeshStandardMaterial({ color: '#b9693b', roughness: 0.9 });
    const baseMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.3, 0.24, 16), clayMat);
    mound.position.set(-w * 0.16, 0.14, d * 0.16);
    g.add(mound);
    const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.6), baseMat);
    rubber.position.set(-w * 0.16, 0.28, d * 0.16);
    rubber.rotation.y = Math.PI / 4;
    g.add(rubber);

    [
      [-w * 0.34, d * 0.34], // Home
      [w * 0.06, d * 0.34],  // 1st
      [w * 0.06, -d * 0.06], // 2nd
      [-w * 0.34, -d * 0.06], // 3rd
    ].forEach(([bx, bz]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.45), baseMat);
      b.position.set(bx, 0.06, bz);
      g.add(b);
    });

    const backstop = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.2, 4.4, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      chainLinkMat
    );
    backstop.position.set(-w / 2 + 5.5, 2.2, d / 2 - 5.5);
    g.add(backstop);

    // Yellow Foul Poles
    const foulMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });
    [
      [-w / 2 + 2.2, -d / 2 + 2.2],
      [w / 2 - 2.2, d / 2 - 2.2],
    ].forEach(([fx, fz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 8), foulMat);
      pole.position.set(fx, 3.1, fz);
      pole.castShadow = true;
      g.add(pole);
    });
  } else if (fac.type.startsWith('piscina')) {
    // True Sunken Olympic Pool Basin with Coping Deck + Mosaic Bottom + Caustic Physical Water
    const deckMat = new THREE.MeshStandardMaterial({
      map: createPaverWalkwayTexture(anisotropy),
      normalMap: createPaverNormalMap(anisotropy),
      color: '#cbd5e1',
      roughness: 0.58,
    });
    const pw = w - 5.2;
    const pd = d - 5.2;
    const apronW = (w - pw) / 2;
    const apronD = (d - pd) / 2;

    // 4 Surrounding Raised Stone Apron Slabs forming real open water basin
    [
      { x: 0, z: -pd / 2 - apronD / 2, bw: w, bd: apronD },
      { x: 0, z: pd / 2 + apronD / 2, bw: w, bd: apronD },
      { x: -pw / 2 - apronW / 2, z: 0, bw: apronW, bd: pd },
      { x: pw / 2 + apronW / 2, z: 0, bw: apronW, bd: pd },
    ].forEach((bar) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bar.bw, 0.36, bar.bd), deckMat);
      slab.position.set(bar.x, 0.18, bar.z);
      slab.receiveShadow = true;
      slab.castShadow = true;
      g.add(slab);
      clickTargets.push({ mesh: slab, facilityId: fac.id });
    });

    // Sunken Tiled Pool Floor
    const tileMat = new THREE.MeshStandardMaterial({
      map: createPoolTilesTexture(anisotropy),
      roughness: 0.28,
      metalness: 0.08,
    });
    const basinFloor = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), tileMat);
    basinFloor.rotation.x = -Math.PI / 2;
    basinFloor.position.y = 0.05;
    basinFloor.receiveShadow = true;
    g.add(basinFloor);
    clickTargets.push({ mesh: basinFloor, facilityId: fac.id });

    // Translucent Shimmering Water Sheet above Basin Floor
    const waterTex = createPoolWaterTexture(anisotropy);
    const waterNrm = createPoolNormalMap(anisotropy);
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: waterTex,
      normalMap: waterNrm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: '#38bdf8',
      roughness: 0.07,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.72,
      envMapIntensity: 1.65,
    });
    poolWaterMaterials.push(waterMat);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.31;
    g.add(water);

    // 8 Segmented Racing Lane Buoys + Starting Blocks + Stainless Ladders + Lifeguard Chair
    const lanes = Math.min(8, Math.max(4, Math.floor(pd / 2.6)));
    const buoyGeom = new THREE.CylinderGeometry(0.065, 0.065, 0.22, 8);
    buoyGeom.rotateZ(Math.PI / 2);
    const segsPerLane = 24;
    const totalBuoys = Math.max(0, (lanes - 1) * segsPerLane);
    if (totalBuoys > 0) {
      const buoyMat = new THREE.MeshStandardMaterial({ roughness: 0.28 });
      const buoys = new THREE.InstancedMesh(buoyGeom, buoyMat, totalBuoys);
      const bDummy = new THREE.Object3D();
      const bColor = new THREE.Color();
      let bi = 0;
      for (let l = 1; l < lanes; l++) {
        const lz = -pd / 2 + (pd * l) / lanes;
        for (let s = 0; s < segsPerLane; s++) {
          const bx = -pw / 2 + 0.5 + ((pw - 1) * s) / Math.max(1, segsPerLane - 1);
          bDummy.position.set(bx, 0.32, lz);
          bDummy.updateMatrix();
          buoys.setMatrixAt(bi, bDummy.matrix);
          const nearEnd = s < 3 || s >= segsPerLane - 3;
          bColor.set(nearEnd ? '#ef4444' : s % 2 === 0 ? '#f8fafc' : '#0284c7');
          buoys.setColorAt(bi, bColor);
          bi++;
        }
      }
      if (buoys.instanceColor) buoys.instanceColor.needsUpdate = true;
      g.add(buoys);
    }

    const blockMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.92, roughness: 0.12 });
    for (let l = 0; l < lanes; l++) {
      const lz = -pd / 2 + (pd * (l + 0.5)) / lanes;
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.56), blockMat);
      block.position.set(-pw / 2 - 0.44, 0.62, lz);
      block.castShadow = true;
      g.add(block);
    }
    [-pw * 0.35, pw * 0.35].forEach((lx) => {
      const ladder = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 14, Math.PI), chromeMat);
      ladder.position.set(lx, 0.65, -pd / 2 - 0.12);
      g.add(ladder);
    });

    // Lifeguard chair + Sun Umbrellas
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.9, 0.75), blockMat);
    chair.position.set(0, 1.3, -pd / 2 - 1.2);
    chair.castShadow = true;
    g.add(chair);

    const umbrellaMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.52, side: THREE.DoubleSide });
    [-w * 0.28, 0, w * 0.28].forEach((ux) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8), chromeMat);
      pole.position.set(ux, 1.5, d / 2 - 1.15);
      g.add(pole);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.55, 8), umbrellaMat);
      shade.position.set(ux, 2.7, d / 2 - 1.15);
      shade.castShadow = true;
      g.add(shade);
    });

    colliders.push({
      minX: cx - pw / 2 + 0.5,
      maxX: cx + pw / 2 - 0.5,
      minZ: cz - pd / 2 + 0.5,
      maxZ: cz + pd / 2 - 0.5,
      minY: 0,
      maxY: 2.2,
      kind: 'water',
      facilityId: fac.id,
    });
  } else if (fac.type === 'estacionamiento') {
    const lotMat = new THREE.MeshStandardMaterial({
      map: createParkingLotTexture(anisotropy),
      normalMap: createAsphaltNormalMap(anisotropy),
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: createAsphaltRoughnessMap(anisotropy),
      roughness: 0.88,
      metalness: 0.08,
    });
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lotMat);
    lot.rotation.x = -Math.PI / 2;
    lot.position.y = 0.025;
    lot.receiveShadow = true;
    g.add(lot);
    clickTargets.push({ mesh: lot, facilityId: fac.id });

    // Perimeter raised concrete curbs + Landscaped Shrub/Tree Median Islands (Image 2!)
    const islandZPositions = [-d * 0.26, d * 0.24];
    islandZPositions.forEach((iz, idx) => {
      const curbBox = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.26, 5.4), stoneMat);
      curbBox.position.set(-w * 0.28, 0.13, iz);
      curbBox.castShadow = true;
      curbBox.receiveShadow = true;
      g.add(curbBox);

      const soilBed = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 4.9), soilMat);
      soilBed.position.set(-w * 0.28, 0.14, iz);
      g.add(soilBed);

      const tree = createOrganicBranchingTree({
        barkMat,
        leafMats,
        stoneMat,
        soilMat,
        shrubMat,
        flowerMat,
        withPlanterRing: false,
        seed: idx + 3,
      });
      tree.scale.setScalar(0.75);
      tree.position.set(-w * 0.28, 0.16, iz);
      g.add(tree);

      [-1.5, 1.5].forEach((sz) => {
        const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), shrubMat);
        shrub.scale.set(1.3, 0.7, 1.2);
        shrub.position.set(-w * 0.28, 0.42, iz + sz);
        shrub.castShadow = true;
        g.add(shrub);
      });

      colliders.push({
        minX: cx - w * 0.28 - 1.6,
        maxX: cx - w * 0.28 + 1.6,
        minZ: cz + iz - 2.7,
        maxZ: cz + iz + 2.7,
        minY: 0,
        maxY: 3,
        kind: 'prop',
      });
    });

    // Wheel-stop concrete bumpers per bay
    const bumperGeom = new THREE.BoxGeometry(0.18, 0.14, 1.65);
    const bumpers = new THREE.InstancedMesh(bumperGeom, stoneMat, 36);
    const bmDummy = new THREE.Object3D();
    let bi = 0;

    // Realistic Sculpted Cars (Sedans & SUVs) parked neatly
    const carColors = ['#f1f5f9', '#334155', '#991b1b', '#1e3a8a', '#94a3b8', '#111827'];
    const rows = Math.max(2, Math.floor((d - 12) / 7.5));
    for (let r = 0; r < rows; r++) {
      const czLocal = -d / 2 + 8 + r * 7.5;
      const hitsIsland = islandZPositions.some((iz) => Math.abs(czLocal - iz) < 4.4);
      [-w * 0.29, w * 0.29].forEach((cxLocal, sideIdx) => {
        if (sideIdx === 0 && hitsIsland) return;
        if (bi < 36) {
          bmDummy.position.set(cxLocal + (sideIdx === 0 ? -1.8 : 1.8), 0.08, czLocal);
          bmDummy.rotation.y = Math.PI / 2;
          bmDummy.updateMatrix();
          bumpers.setMatrixAt(bi++, bmDummy.matrix);
        }
        if ((r * 3 + sideIdx) % 5 !== 1 && (r + sideIdx) % 2 === 0) {
          const car = buildRealisticCarMesh(
            carColors[(r + sideIdx) % carColors.length],
            emissiveSignMaterials,
            (r + sideIdx) % 3 === 0
          );
          car.position.set(cxLocal, 0.02, czLocal);
          if (sideIdx === 1) car.rotation.y = Math.PI;
          g.add(car);
          colliders.push({
            minX: cx + cxLocal - 2.2,
            maxX: cx + cxLocal + 2.2,
            minZ: cz + czLocal - 1.0,
            maxZ: cz + czLocal + 1.0,
            minY: 0,
            maxY: 1.8,
            kind: 'prop',
          });
        }
      });
    }
    bumpers.count = bi;
    g.add(bumpers);
  } else if (fac.type === 'tribunas') {
    // True Architectural Stadium Stand with Stepped Risers, Stairways, Instanced Bucket Seats & Steel Roof Trusses
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
    const stairStripeMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.75, roughness: 0.28 });
    const roofMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.34 });
    const fasciaMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.36 });

    const tiers = 6;
    const tierD = d / tiers;
    const seatCols = 32;
    const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.36 });
    const seatBackGeom = new THREE.BoxGeometry(0.48, 0.42, 0.14);
    const seatInst = new THREE.InstancedMesh(seatBackGeom, seatMat, tiers * seatCols);
    const sDummy = new THREE.Object3D();
    const sColor = new THREE.Color();
    let si = 0;

    for (let t = 0; t < tiers; t++) {
      const yStep = 0.3 + t * 0.58;
      const zStep = -d / 2 + (t + 0.5) * tierD;
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, tierD), concreteMat);
      step.position.set(0, yStep, zStep);
      step.castShadow = true;
      step.receiveShadow = true;
      g.add(step);

      for (let c = 0; c < seatCols; c++) {
        // Leave 2 central concrete aisle stairs clear!
        if (c === 10 || c === 21) continue;
        const sx = -w / 2 + 1.5 + ((w - 3.0) * c) / (seatCols - 1);
        sDummy.position.set(sx, yStep + 0.46, zStep + 0.15);
        sDummy.updateMatrix();
        seatInst.setMatrixAt(si, sDummy.matrix);
        sColor.set((t + c) % 7 === 0 ? '#1e293b' : '#dc2626');
        seatInst.setColorAt(si, sColor);
        si++;
      }
    }
    seatInst.count = si;
    if (seatInst.instanceColor) seatInst.instanceColor.needsUpdate = true;
    seatInst.castShadow = true;
    g.add(seatInst);

    // 2 Yellow-nosings concrete stair aisles
    [-w * 0.18, w * 0.18].forEach((ax) => {
      for (let t = 0; t < tiers; t++) {
        const nosing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.22), stairStripeMat);
        nosing.position.set(ax, 0.6 + t * 0.58, -d / 2 + (t + 0.12) * tierD);
        g.add(nosing);
      }
    });

    // Rear Cantilevered Steel Support Columns & Ribbed Canopy Roof
    const roofH = tiers * 0.58 + 2.7;
    const ribCount = 6;
    for (let r = 0; r < ribCount; r++) {
      const rx = -w / 2 + 1.8 + ((w - 3.6) * r) / (ribCount - 1);
      const rearCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, roofH + 0.6, 0.32), steelMat);
      rearCol.position.set(rx, (roofH + 0.6) / 2, d / 2 - 0.3);
      rearCol.castShadow = true;
      g.add(rearCol);

      const trussBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, d + 1.4), steelMat);
      trussBeam.position.set(rx, roofH - 0.18, -0.2);
      trussBeam.rotation.x = 0.06;
      g.add(trussBeam);
    }

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.24, d + 1.6), roofMetalMat);
    canopy.position.set(0, roofH + 0.05, -0.2);
    canopy.rotation.x = 0.06;
    canopy.castShadow = true;
    g.add(canopy);

    const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(w + 1.24, 0.28, 0.18), fasciaMat);
    frontFascia.position.set(0, roofH - 0.12, -d / 2 - 0.92);
    g.add(frontFascia);

    clickTargets.push({ mesh: g, facilityId: fac.id });
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      minY: 0,
      maxY: 5,
      kind: 'wall',
      facilityId: fac.id,
    });
  } else if (fac.type === 'pista_atletismo') {
    const mat = new THREE.MeshStandardMaterial({
      map: createAthleticsTrackTexture(anisotropy),
      roughness: 0.76,
    });
    const track = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.025;
    track.receiveShadow = true;
    g.add(track);
    clickTargets.push({ mesh: track, facilityId: fac.id });
  } else if (fac.type === 'recreativo') {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.14, d),
      new THREE.MeshStandardMaterial({ color: '#1b5e2e', normalMap: turfNrm, roughness: 0.85 })
    );
    deck.position.y = 0.07;
    deck.receiveShadow = true;
    g.add(deck);
    clickTargets.push({ mesh: deck, facilityId: fac.id });

    // Travertine Patio + Slatted Timber Pergola + Quincho Grill + Picnic Tables
    const patio = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.16, d * 0.72),
      new THREE.MeshStandardMaterial({
        map: createPaverWalkwayTexture(anisotropy),
        normalMap: createPaverNormalMap(anisotropy),
        color: '#cbd5e1',
        roughness: 0.65,
      })
    );
    patio.position.set(0, 0.09, 0);
    patio.receiveShadow = true;
    g.add(patio);

    const wood = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.64 });
    const steel = new THREE.MeshStandardMaterial({ color: '#18181b', metalness: 0.72, roughness: 0.3 });
    [-6.8, 0, 6.8].forEach((px) => {
      [-d * 0.3, d * 0.3].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.05, 0.2), steel);
        post.position.set(px, 1.55, pz);
        post.castShadow = true;
        g.add(post);
      });
    });

    // Individual slatted rafters casting crisp light/shadow stripes
    for (let sx = -7.2; sx <= 7.2; sx += 0.9) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, d * 0.66), wood);
      slat.position.set(sx, 3.12, 0);
      slat.castShadow = true;
      g.add(slat);
    }

    // Stainless Quincho BBQ Station + 2 Picnic Tables
    const bbq = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 0.95), steel);
    bbq.position.set(-4.8, 0.65, -d * 0.22);
    bbq.castShadow = true;
    g.add(bbq);

    [-2.5, 3.5].forEach((tx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.76, 1.25), wood);
      table.position.set(tx, 0.5, 0.8);
      table.castShadow = true;
      g.add(table);
    });
  } else {
    const mat = new THREE.MeshStandardMaterial({
      color: fac.location2D.color || '#334155',
      roughness: 0.78,
    });
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = 0.025;
    slab.receiveShadow = true;
    g.add(slab);
    clickTargets.push({ mesh: slab, facilityId: fac.id });
  }

  return g;
}

function buildCampusAssets(params: {
  root: THREE.Group;
  assets: FacilityAssetRecord[];
  colliders: WallColliderBox[];
  clickTargets: WorldClickTarget[];
  floodLights: THREE.SpotLight[];
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  barkMat: THREE.Material;
  palmBarkMat: THREE.Material;
  frondMat: THREE.Material;
  leafMats: THREE.Material[];
  stoneMat: THREE.Material;
  soilMat: THREE.Material;
  shrubMat: THREE.Material;
  flowerMat: THREE.Material;
  anisotropy: number;
}) {
  const {
    root,
    assets,
    colliders,
    clickTargets,
    floodLights,
    emissiveSignMaterials,
    barkMat,
    palmBarkMat,
    frondMat,
    leafMats,
    stoneMat,
    soilMat,
    shrubMat,
    flowerMat,
    anisotropy,
  } = params;

  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.78, roughness: 0.26 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fde047',
    emissiveIntensity: 0.45,
  });
  emissiveSignMaterials.push(bulbMat);

  assets.forEach((asset, idx) => {
    const pos = asset.position;
    if (asset.assetType === 'palmera') {
      const palm = createCurvedFeatheredPalm({
        palmBarkMat,
        frondMat,
        stoneMat,
        soilMat,
        shrubMat,
        seed: idx + 1,
      });
      palm.position.set(pos.x, pos.y, pos.z);
      palm.scale.set(asset.scale.x, asset.scale.y, asset.scale.z);
      root.add(palm);
      colliders.push({
        minX: pos.x - 0.95,
        maxX: pos.x + 0.95,
        minZ: pos.z - 0.95,
        maxZ: pos.z + 0.95,
        minY: 0,
        maxY: 4,
        kind: 'prop',
      });
    } else if (asset.assetType === 'arbol') {
      const tree = createOrganicBranchingTree({
        barkMat,
        leafMats,
        stoneMat,
        soilMat,
        shrubMat,
        flowerMat,
        withPlanterRing: true,
        seed: idx + 2,
      });
      tree.position.set(pos.x, pos.y, pos.z);
      tree.scale.set(asset.scale.x, asset.scale.y, asset.scale.z);
      root.add(tree);
      colliders.push({
        minX: pos.x - 0.65,
        maxX: pos.x + 0.65,
        minZ: pos.z - 0.65,
        maxZ: pos.z + 0.65,
        minY: 0,
        maxY: 4,
        kind: 'prop',
      });
    } else if (asset.assetType === 'torre_luz') {
      const tower = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.7, 8), stoneMat);
      base.position.y = 0.35;
      tower.add(base);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 13.2, 10), poleMat);
      mast.position.y = 6.6;
      mast.castShadow = true;
      tower.add(mast);
      const head = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 0.48), poleMat);
      head.position.set(0, 13.2, 0);
      tower.add(head);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.7, 0.14), bulbMat);
      bank.position.set(0, 13.15, 0.25);
      tower.add(bank);
      tower.position.set(pos.x, pos.y, pos.z);
      tower.rotation.y = asset.rotation.y;
      root.add(tower);

      const spot = new THREE.SpotLight(0xfffbeb, 0, 86, Math.PI * 0.38, 0.45, 1.05);
      spot.position.set(pos.x, 12.8, pos.z);
      spot.target.position.set(
        pos.x + Math.sin(asset.rotation.y) * 18,
        0,
        pos.z + Math.cos(asset.rotation.y) * 18
      );
      root.add(spot, spot.target);
      floodLights.push(spot);
    } else if (asset.assetType === 'cartel_sportpro') {
      const signTex = createSportProSignTexture('SPORTPRO', anisotropy);
      const backingMat = new THREE.MeshStandardMaterial({ color: '#080b12', metalness: 0.65, roughness: 0.28 });
      const frontMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });
      emissiveSignMaterials.push(frontMat);

      const signGroup = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(13.8, 2.35, 0.34), backingMat);
      box.castShadow = true;
      signGroup.add(box);
      const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 2.2), frontMat);
      frontFace.position.z = 0.18;
      signGroup.add(frontFace);
      const backFace = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 2.2), frontMat);
      backFace.position.z = -0.18;
      backFace.rotation.y = Math.PI;
      signGroup.add(backFace);

      signGroup.position.set(pos.x, pos.y + 0.55, pos.z - 0.55);
      signGroup.rotation.y = asset.rotation.y;
      root.add(signGroup);
      clickTargets.push({ mesh: signGroup, facilityId: asset.facilityId, assetId: asset.id });
    } else if (asset.assetType === 'custom_glb' && asset.modelUrl) {
      const loader = new GLTFLoader();
      const draco = new DRACOLoader();
      draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      loader.setDRACOLoader(draco);
      loader
        .loadAsync(asset.modelUrl)
        .then((gltf) => {
          const obj = gltf.scene;
          obj.position.set(pos.x, pos.y, pos.z);
          obj.rotation.set(asset.rotation.x, asset.rotation.y, asset.rotation.z);
          obj.scale.set(asset.scale.x, asset.scale.y, asset.scale.z);
          obj.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          root.add(obj);
          clickTargets.push({ mesh: obj, facilityId: asset.facilityId, assetId: asset.id });
          draco.dispose();
        })
        .catch(() => {
          draco.dispose();
        });
    } else if (asset.assetType === 'banco_suplentes' || asset.assetType === 'mobiliario') {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.72, 0.92),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48 })
      );
      bench.position.set(pos.x, 0.36, pos.z);
      bench.rotation.y = asset.rotation.y;
      bench.castShadow = true;
      root.add(bench);
      clickTargets.push({ mesh: bench, facilityId: asset.facilityId, assetId: asset.id });
    }
  });
}

function buildCampusBollardsHedgesAndPeople(params: {
  root: THREE.Group;
  layout: FacilityLayoutConfig;
  emissiveSignMaterials: THREE.MeshStandardMaterial[];
  stoneMat: THREE.Material;
  shrubMat: THREE.Material;
  flowerMat: THREE.Material;
}) {
  const { root, layout, emissiveSignMaterials, stoneMat, shrubMat, flowerMat } = params;
  const mainPlaza = layout.paths[0];
  const halfW = layout.worldWidthM / 2;
  const halfD = layout.worldDepthM / 2;
  const poleMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.78, roughness: 0.24 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fecdd3',
    emissive: '#fb7185',
    emissiveIntensity: 0.92,
  });
  const lampHeadGlow = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 0.65,
  });
  emissiveSignMaterials.push(glowMat, lampHeadGlow);

  if (mainPlaza) {
    const startX = mainPlaza.x - halfW + 6;
    const endX = mainPlaza.x + mainPlaza.width - halfW - 6;
    const zTop = mainPlaza.y - halfD + 0.5;
    const zBot = mainPlaza.y + mainPlaza.height - halfD - 0.5;

    // Concrete perimeter kerb strips + Flowering shrub beds along North edge of Promenade
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(mainPlaza.width, 0.16, 0.35), stoneMat);
    kerb.position.set(mainPlaza.x + mainPlaza.width / 2 - halfW, 0.08, zTop - 0.35);
    kerb.receiveShadow = true;
    root.add(kerb);

    // Instanced Promenade Hedge Planter Boxes + Evergreen/Flowering Shrubs (Image 1!)
    const hedgeCount = 24;
    const shrubInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.48, 1), shrubMat, hedgeCount * 2);
    const flowerInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.28, 0), flowerMat, hedgeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < hedgeCount; i++) {
      const hx = startX + ((endX - startX) * i) / (hedgeCount - 1);
      dummy.position.set(hx, 0.36, zTop - 1.15);
      dummy.scale.set(1.8, 0.72, 1.0);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(hx + 0.6, 0.34, zTop - 1.35);
      dummy.scale.set(1.4, 0.68, 0.9);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(hedgeCount + i, dummy.matrix);

      dummy.position.set(hx - 0.4, 0.52, zTop - 1.05);
      dummy.scale.set(1.1, 0.8, 1.1);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
    }
    shrubInst.castShadow = true;
    shrubInst.receiveShadow = true;
    root.add(shrubInst, flowerInst);

    // LED Bollards & Tall Matte-Black Street Lamps along Promenade
    for (let bx = startX; bx <= endX; bx += 20) {
      [zTop, zBot].forEach((bz, sideIdx) => {
        const b = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 8), poleMat);
        post.position.y = 0.525;
        post.castShadow = true;
        b.add(post);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8), glowMat);
        ring.position.y = 0.92;
        b.add(ring);
        b.position.set(bx, 0, bz);
        root.add(b);

        if (sideIdx === 0 && Math.round(bx) % 40 === 0) {
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 5.2, 8), poleMat);
          lamp.position.set(bx + 4, 2.6, bz - 1.6);
          lamp.castShadow = true;
          root.add(lamp);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.1), poleMat);
          arm.position.set(bx + 4, 5.18, bz - 1.1);
          root.add(arm);
          const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.35), lampHeadGlow);
          lantern.position.set(bx + 4, 5.12, bz - 0.65);
          root.add(lantern);
        }
      });
    }
  }

  // Ambient Athletes strolling/jogging along campus promenade
  const ambientRunners: Array<{
    group: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    baseZ: number;
    minX: number;
    maxX: number;
    speed: number;
    phaseOffset: number;
  }> = [];

  const shirtColors = ['#C83246', '#1e293b', '#3B7DDD', '#2E8B6D', '#0f172a'];
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d49a73', roughness: 0.65 });
  const shortMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.75 });

  for (let i = 0; i < 6; i++) {
    const walker = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColors[i % shirtColors.length], roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.44, 6, 10), shirtMat);
    torso.position.y = 1.24;
    torso.castShadow = true;
    walker.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), skinMat);
    head.position.y = 1.68;
    head.castShadow = true;
    walker.add(head);

    const legGeom = new THREE.CapsuleGeometry(0.065, 0.62, 5, 8);
    const leftLeg = new THREE.Mesh(legGeom, shortMat);
    leftLeg.position.set(-0.09, 0.46, 0);
    leftLeg.castShadow = true;
    walker.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeom, shortMat);
    rightLeg.position.set(0.09, 0.46, 0);
    rightLeg.castShadow = true;
    walker.add(rightLeg);

    const pz = mainPlaza
      ? mainPlaza.y - halfD + mainPlaza.height * (0.28 + (i % 3) * 0.22)
      : -12 + (i % 3) * 2.2;
    const minX = -halfW * 0.52;
    const maxX = halfW * 0.52;
    walker.position.set(-34 + i * 14, 0, pz);
    root.add(walker);

    ambientRunners.push({
      group: walker,
      leftLeg,
      rightLeg,
      baseZ: pz,
      minX,
      maxX,
      speed: 1.45 + (i % 3) * 0.42,
      phaseOffset: i * 1.9,
    });
  }

  return ambientRunners;
}

export function buildFacilitiesComplexWorld(params: {
  facilities: FacilityRecord[];
  assets: FacilityAssetRecord[];
  layout: FacilityLayoutConfig;
  anisotropy: number;
}): BuiltComplexWorld {
  const { facilities, assets, layout, anisotropy } = params;
  const root = new THREE.Group();
  root.name = 'SportPro_Complex_3D_World';

  const colliders: WallColliderBox[] = [];
  const doors: DoorRuntime[] = [];
  const clickTargets: WorldClickTarget[] = [];
  const poolWaterMaterials: THREE.MeshPhysicalMaterial[] = [];
  const floodLights: THREE.SpotLight[] = [];
  const interiorLights: THREE.PointLight[] = [];
  const emissiveSignMaterials: THREE.MeshStandardMaterial[] = [];

  const grassTex = createGrassGroundTexture(anisotropy);
  const grassNrm = createGrassNormalMap(anisotropy);
  const paverTex = createPaverWalkwayTexture(anisotropy);
  const paverNrm = createPaverNormalMap(anisotropy);
  const paverRgh = createPaverRoughnessMap(anisotropy);

  // Shared Botanical & Hardscape PBR Materials
  const chainLinkMat = new THREE.MeshStandardMaterial({
    map: createChainLinkTexture(anisotropy),
    transparent: true,
    alphaTest: 0.16,
    side: THREE.DoubleSide,
    roughness: 0.45,
    metalness: 0.55,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    map: createBarkTexture(false, anisotropy),
    roughness: 0.92,
  });
  const palmBarkMat = new THREE.MeshStandardMaterial({
    map: createBarkTexture(true, anisotropy),
    roughness: 0.9,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    map: createPalmFrondTexture(anisotropy),
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#1e6b31', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#2b7d3b', roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ color: '#398a42', roughness: 0.74 }),
  ];
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.76,
    metalness: 0.06,
  });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#3f2e21', roughness: 0.96 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#226f32', roughness: 0.82 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });

  const shadowRes =
    layout.environment3D.quality === 'baja'
      ? 1024
      : layout.environment3D.quality === 'ultra'
      ? 2048
      : 1536;
  const sky = buildSkyAndAtmosphere(root, layout.environment3D.timeOfDay, shadowRes);
  buildSurroundingDistrict(root, layout.worldWidthM, layout.worldDepthM, grassTex, grassNrm, anisotropy);

  // Main Campus Grass Lawn
  const campusFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(layout.worldWidthM, layout.worldDepthM),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      normalMap: grassNrm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  campusFloor.rotation.x = -Math.PI / 2;
  campusFloor.position.y = 0;
  campusFloor.receiveShadow = true;
  root.add(campusFloor);

  // Walkways, Plazas & Internal Roads (Stone Pavers w/ Roughness + Normal Maps OR Wet-Sheen Road Asphalt)
  const halfW = layout.worldWidthM / 2;
  const halfD = layout.worldDepthM / 2;
  const roadTex = createRoadAsphaltTexture(anisotropy);
  const roadNrm = createAsphaltNormalMap(anisotropy);
  const roadRgh = createAsphaltRoughnessMap(anisotropy);

  layout.paths.forEach((p) => {
    const isRoad = p.kind === 'road';
    const mat = new THREE.MeshStandardMaterial({
      map: isRoad ? roadTex : paverTex,
      normalMap: isRoad ? roadNrm : paverNrm,
      normalScale: new THREE.Vector2(isRoad ? 0.38 : 0.62, isRoad ? 0.38 : 0.62),
      roughnessMap: isRoad ? roadRgh : paverRgh,
      color: isRoad ? '#ffffff' : '#cfd6e0',
      roughness: isRoad ? 0.88 : 0.72,
      metalness: 0.06,
    });
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(p.width, p.height), mat);
    slab.rotation.x = -Math.PI / 2;
    slab.position.set(p.x + p.width / 2 - halfW, 0.015, p.y + p.height / 2 - halfD);
    slab.receiveShadow = true;
    root.add(slab);
  });

  if (layout.perimeterFence) {
    buildPerimeterFenceAndGate(
      root,
      colliders,
      layout.worldWidthM,
      layout.worldDepthM,
      emissiveSignMaterials,
      chainLinkMat
    );
  }

  const facilityBounds: BuiltComplexWorld['facilityBounds'] = [];

  facilities.forEach((fac) => {
    const hw = fac.location2D.width / 2;
    const hd = fac.location2D.height / 2;
    const cx = fac.location3D.x;
    const cz = fac.location3D.z;

    let entryX = cx;
    let entryZ = cz + hd + 2.5;
    if (fac.model3D.doors && fac.model3D.doors.length > 0) {
      const mainDoor = fac.model3D.doors[0];
      if (mainDoor.wall === 'north') entryZ = cz - hd - 2.2;
      else if (mainDoor.wall === 'south') entryZ = cz + hd + 2.2;
      else if (mainDoor.wall === 'west') entryX = cx - hw - 2.2;
      else entryX = cx + hw + 2.2;
    }

    facilityBounds.push({
      facility: fac,
      minX: cx - hw,
      maxX: cx + hw,
      minZ: cz - hd,
      maxZ: cz + hd,
      centerX: cx,
      centerZ: cz,
      entryX,
      entryZ,
    });

    if (fac.model3D.walkableInterior) {
      const building = buildWalkableBuilding({
        fac,
        colliders,
        doors,
        clickTargets,
        emissiveSignMaterials,
        interiorLights,
        shrubMat,
        anisotropy,
      });
      root.add(building);
    } else {
      const outdoor = buildOutdoorFacility({
        fac,
        colliders,
        clickTargets,
        poolWaterMaterials,
        emissiveSignMaterials,
        chainLinkMat,
        barkMat,
        leafMats,
        stoneMat,
        soilMat,
        shrubMat,
        flowerMat,
        anisotropy,
      });
      root.add(outdoor);
    }
  });

  buildCampusAssets({
    root,
    assets,
    colliders,
    clickTargets,
    floodLights,
    emissiveSignMaterials,
    barkMat,
    palmBarkMat,
    frondMat,
    leafMats,
    stoneMat,
    soilMat,
    shrubMat,
    flowerMat,
    anisotropy,
  });

  const ambientRunners = buildCampusBollardsHedgesAndPeople({
    root,
    layout,
    emissiveSignMaterials,
    stoneMat,
    shrubMat,
    flowerMat,
  });

  const selectionOutline = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      color: 0xC83246,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  selectionOutline.rotation.x = -Math.PI / 2;
  selectionOutline.position.y = 0.045;
  selectionOutline.visible = false;
  root.add(selectionOutline);

  const applyFloodlights = (mode: TimeOfDayPreset) => {
    const floodIntensity = mode === 'night' ? 120 : mode === 'sunset' ? 56 : 0;
    const interiorIntensity = mode === 'night' ? 2.8 : mode === 'sunset' ? 2.1 : 1.55;
    floodLights.forEach((l) => {
      l.intensity = floodIntensity;
    });
    interiorLights.forEach((l) => {
      l.intensity = interiorIntensity;
    });
    emissiveSignMaterials.forEach((m) => {
      m.emissiveIntensity = mode === 'night' ? 1.55 : mode === 'sunset' ? 1.15 : 0.72;
    });
  };
  applyFloodlights(layout.environment3D.timeOfDay);

  const setTimeOfDay = (mode: TimeOfDayPreset) => {
    sky.applyTime(mode);
    applyFloodlights(mode);
  };

  const setSelectedFacility = (facilityId: string | null) => {
    const match = facilityId ? facilities.find((f) => f.id === facilityId) : undefined;
    if (!match) {
      selectionOutline.visible = false;
      return;
    }
    selectionOutline.visible = true;
    selectionOutline.position.set(match.location3D.x, 0.045, match.location3D.z);
    selectionOutline.scale.set(match.location2D.width + 1.4, match.location2D.height + 1.4, 1);
    selectionOutline.rotation.z = -match.location3D.rotY;
  };

  const toggleDoor = (doorId: string, forceState?: boolean): boolean => {
    const d = doors.find((dr) => dr.id === doorId);
    if (!d) return false;
    d.isOpen = forceState !== undefined ? forceState : !d.isOpen;
    if (d.colliderIndex >= 0 && colliders[d.colliderIndex]) {
      colliders[d.colliderIndex].maxY = d.isOpen ? -1 : 4;
    }
    return d.isOpen;
  };

  const update = (dt: number, elapsed: number) => {
    sky.updateClouds(dt);

    poolWaterMaterials.forEach((mat) => {
      if (mat.map) {
        mat.map.offset.x = (elapsed * 0.028) % 1;
        mat.map.offset.y = (elapsed * 0.016) % 1;
      }
      if (mat.normalMap) {
        mat.normalMap.offset.x = (-elapsed * 0.036) % 1;
        mat.normalMap.offset.y = (elapsed * 0.024) % 1;
      }
    });

    const doorLerp = 1 - Math.exp(-8 * dt);
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      const target = d.isOpen ? 1 : 0;
      if (Math.abs(d.openProgress - target) > 0.005) {
        d.openProgress += (target - d.openProgress) * doorLerp;
        const angle = d.openProgress * Math.PI * 0.48;
        d.leftLeaf.rotation.y = -angle;
        if (d.rightLeaf) d.rightLeaf.rotation.y = angle;
      }
    }

    ambientRunners.forEach((ar) => {
      const span = ar.maxX - ar.minX;
      const t = (elapsed * ar.speed + ar.phaseOffset * 10) % (span * 2);
      const goingRight = t < span;
      const x = goingRight ? ar.minX + t : ar.maxX - (t - span);
      ar.group.position.x = x;
      ar.group.position.z = ar.baseZ;
      ar.group.rotation.y = goingRight ? Math.PI / 2 : -Math.PI / 2;
      const stride = Math.sin(elapsed * ar.speed * 3.8 + ar.phaseOffset) * 0.48;
      ar.leftLeg.rotation.x = stride;
      ar.rightLeg.rotation.x = -stride;
    });

    if (selectionOutline.visible) {
      const mat = selectionOutline.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.16 + Math.sin(elapsed * 3.5) * 0.08;
    }
  };

  const dispose = () => {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => mat.dispose());
      }
    });
  };

  return {
    root,
    colliders,
    doors,
    clickTargets,
    facilityBounds,
    setTimeOfDay,
    setSelectedFacility,
    toggleDoor,
    update,
    dispose,
  };
}

export function findWalkPathXZ(params: {
  startX: number;
  startZ: number;
  goalX: number;
  goalZ: number;
  colliders: WallColliderBox[];
  worldWidthM: number;
  worldDepthM: number;
}): Array<{ x: number; z: number }> {
  const { startX, startZ, goalX, goalZ, colliders, worldWidthM, worldDepthM } = params;
  const cellSize = 3;
  const cols = Math.max(12, Math.ceil(worldWidthM / cellSize));
  const rows = Math.max(12, Math.ceil(worldDepthM / cellSize));
  const halfW = worldWidthM / 2;
  const halfD = worldDepthM / 2;

  const toGrid = (wx: number, wz: number): [number, number] => [
    THREE.MathUtils.clamp(Math.floor((wx + halfW) / cellSize), 0, cols - 1),
    THREE.MathUtils.clamp(Math.floor((wz + halfD) / cellSize), 0, rows - 1),
  ];
  const toWorld = (gx: number, gz: number) => ({
    x: -halfW + (gx + 0.5) * cellSize,
    z: -halfD + (gz + 0.5) * cellSize,
  });

  const [sx, sz] = toGrid(startX, startZ);
  const [tx, tz] = toGrid(goalX, goalZ);

  const isBlocked = (gx: number, gz: number): boolean => {
    if (gx === sx && gz === sz) return false;
    if (gx === tx && gz === tz) return false;
    const p = toWorld(gx, gz);
    return colliders.some(
      (c) =>
        c.maxY > 0.4 &&
        c.kind !== 'door' &&
        p.x >= c.minX - 0.6 &&
        p.x <= c.maxX + 0.6 &&
        p.z >= c.minZ - 0.6 &&
        p.z <= c.maxZ + 0.6
    );
  };

  const key = (gx: number, gz: number) => `${gx},${gz}`;
  const open: Array<{ gx: number; gz: number; g: number; f: number }> = [
    { gx: sx, gz: sz, g: 0, f: Math.hypot(tx - sx, tz - sz) },
  ];
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[key(sx, sz), 0]]);
  const closed = new Set<string>();

  let iterations = 0;
  while (open.length > 0 && iterations < 2400) {
    iterations++;
    open.sort((a, b) => a.f - b.f);
    const curr = open.shift()!;
    const ck = key(curr.gx, curr.gz);
    if (curr.gx === tx && curr.gz === tz) {
      const path: Array<{ x: number; z: number }> = [];
      let trace: string | undefined = ck;
      while (trace && trace !== key(sx, sz)) {
        const [px, pz] = trace.split(',').map(Number);
        path.unshift(toWorld(px, pz));
        trace = cameFrom.get(trace);
      }
      path.push({ x: goalX, z: goalZ });
      return path;
    }
    closed.add(ck);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (dx === 0 && dz === 0) continue;
        const nx = curr.gx + dx;
        const nz = curr.gz + dz;
        if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
        const nk = key(nx, nz);
        if (closed.has(nk) || isBlocked(nx, nz)) continue;

        const tentative = curr.g + (dx !== 0 && dz !== 0 ? 1.414 : 1);
        if (tentative < (gScore.get(nk) ?? Infinity)) {
          cameFrom.set(nk, ck);
          gScore.set(nk, tentative);
          open.push({
            gx: nx,
            gz: nz,
            g: tentative,
            f: tentative + Math.hypot(tx - nx, tz - nz),
          });
        }
      }
    }
  }

  return [{ x: goalX, z: goalZ }];
}
