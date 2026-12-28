import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { createAthleteJerseyTexture, createFabricNormalMap } from './facilities3DTextures';

export type CharacterAnimState =
  | 'idle'
  | 'slow_walk'
  | 'walk'
  | 'run'
  | 'jump'
  | 'interact';

export type AthleteOutfitPreset = 'sportpro_pro' | 'coach_staff' | 'training_crimson' | 'aqua_blue';

export interface CharacterOutfitColors {
  label: string;
  jersey: string;
  accent: string;
  shorts: string;
  shoes: string;
  skin: string;
  hair: string;
}

export const ATHLETE_OUTFITS: Record<AthleteOutfitPreset, CharacterOutfitColors> = {
  sportpro_pro: {
    label: 'SportPro Oficial (Negro / Carmesí)',
    jersey: '#12161f',
    accent: '#C83246',
    shorts: '#0f131b',
    shoes: '#B63A4E',
    skin: '#d9a17c',
    hair: '#221b18',
  },
  coach_staff: {
    label: 'Cuerpo Técnico (Grafito / Blanco)',
    jersey: '#1e293b',
    accent: '#5A9BE2',
    shorts: '#0f172a',
    shoes: '#f8fafc',
    skin: '#cfa07e',
    hair: '#2a221d',
  },
  training_crimson: {
    label: 'Entrenamiento (Rojo / Negro)',
    jersey: '#991b1b',
    accent: '#f8fafc',
    shorts: '#111827',
    shoes: '#18181b',
    skin: '#c48d68',
    hair: '#171311',
  },
  aqua_blue: {
    label: 'Natación & Fitness (Azul / Cobalto)',
    jersey: '#0c4a6e',
    accent: '#2B8499',
    shorts: '#0f172a',
    shoes: '#0284c7',
    skin: '#e0ad8a',
    hair: '#3a2a1e',
  },
};

export interface AthleteRigController {
  group: THREE.Group;
  update: (params: {
    dt: number;
    horizontalSpeed: number;
    verticalVelocity: number;
    grounded: boolean;
    turningRate: number;
    isInteracting: boolean;
    firstPerson: boolean;
  }) => void;
  setOutfit: (preset: AthleteOutfitPreset) => void;
  loadCustomGlb: (urlOrBlob: string) => Promise<void>;
  dispose: () => void;
}

function makeLatheSegment(
  profile: Array<[number, number]>,
  segments: number,
  material: THREE.Material
): THREE.Mesh {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geom = new THREE.LatheGeometry(pts, segments);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSculptedHand(skinMat: THREE.Material, mirror: 1 | -1): THREE.Group {
  const hand = new THREE.Group();
  const palmGeom = new THREE.SphereGeometry(0.036, 12, 10);
  palmGeom.scale(0.85, 1.18, 0.55);
  const palm = new THREE.Mesh(palmGeom, skinMat);
  palm.position.y = -0.04;
  palm.castShadow = true;
  hand.add(palm);

  // Thumb
  const thumbGeom = new THREE.CapsuleGeometry(0.011, 0.03, 6, 8);
  const thumb = new THREE.Mesh(thumbGeom, skinMat);
  thumb.position.set(mirror * -0.025, -0.035, 0.015);
  thumb.rotation.z = mirror * 0.45;
  thumb.castShadow = true;
  hand.add(thumb);

  // 4 sculpted fingers
  [-0.018, -0.006, 0.006, 0.018].forEach((fx, idx) => {
    const fLen = idx === 1 || idx === 2 ? 0.042 : 0.034;
    const fGeom = new THREE.CapsuleGeometry(0.0085, fLen, 5, 6);
    const finger = new THREE.Mesh(fGeom, skinMat);
    finger.position.set(fx, -0.088 - (idx === 1 || idx === 2 ? 0.004 : 0), 0.004);
    finger.rotation.x = 0.14;
    finger.castShadow = true;
    hand.add(finger);
  });

  return hand;
}

function createSculptedSneaker(
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  outsoleMat: THREE.Material,
  accentMat: THREE.Material
): THREE.Group {
  const shoe = new THREE.Group();

  // Rubber tread outsole bottom
  const outsoleGeom = new THREE.BoxGeometry(0.098, 0.01, 0.254);
  const outsole = new THREE.Mesh(outsoleGeom, outsoleMat);
  outsole.position.set(0, 0.005, 0.045);
  outsole.receiveShadow = true;
  shoe.add(outsole);

  // Cushioned midsole profile
  const soleGeom = new THREE.BoxGeometry(0.095, 0.024, 0.248);
  const sole = new THREE.Mesh(soleGeom, soleMat);
  sole.position.set(0, 0.022, 0.045);
  sole.castShadow = true;
  sole.receiveShadow = true;
  shoe.add(sole);

  // Sculpted upper
  const upperGeom = new THREE.CapsuleGeometry(0.044, 0.135, 8, 12);
  upperGeom.rotateX(Math.PI / 2);
  upperGeom.scale(1.02, 0.78, 1.0);
  const upper = new THREE.Mesh(upperGeom, shoeMat);
  upper.position.set(0, 0.052, 0.048);
  upper.castShadow = true;
  shoe.add(upper);

  // Tongue & crisp shoelace ridges
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.02, 0.078), shoeMat);
  tongue.position.set(0, 0.072, 0.036);
  tongue.rotation.x = -0.32;
  shoe.add(tongue);

  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.042, 6), soleMat);
    lace.rotation.z = Math.PI / 2;
    lace.position.set(0, 0.074 - i * 0.006, 0.032 + i * 0.022);
    shoe.add(lace);
  }

  // Heel stabilizer accent
  const heelGeom = new THREE.CylinderGeometry(0.044, 0.047, 0.058, 12);
  const heel = new THREE.Mesh(heelGeom, accentMat);
  heel.position.set(0, 0.052, -0.038);
  heel.castShadow = true;
  shoe.add(heel);

  return shoe;
}

export function createAthleteCharacterRig(
  initialOutfit: AthleteOutfitPreset = 'sportpro_pro',
  anisotropy = 4
): AthleteRigController {
  const root = new THREE.Group();
  root.name = 'SportPro_Athlete_Avatar';

  const rigContainer = new THREE.Group();
  root.add(rigContainer);

  let customGlbRoot: THREE.Object3D | null = null;
  let glbMixer: THREE.AnimationMixer | null = null;
  const glbActions: Record<string, THREE.AnimationAction> = {};
  let activeGlbAction: THREE.AnimationAction | null = null;

  let colors = ATHLETE_OUTFITS[initialOutfit];

  const fabricNrm = createFabricNormalMap(anisotropy);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: colors.skin,
    roughness: 0.56,
    metalness: 0.02,
    sheen: 0.14,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#ffd7c2'),
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: colors.hair,
    roughness: 0.76,
    metalness: 0.06,
  });
  const jerseyMat = new THREE.MeshPhysicalMaterial({
    map: createAthleteJerseyTexture(colors.jersey, colors.accent, anisotropy),
    normalMap: fabricNrm,
    normalScale: new THREE.Vector2(0.44, 0.44),
    roughness: 0.72,
    metalness: 0.04,
    sheen: 0.45,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color('#ffffff'),
  });
  const shortsMat = new THREE.MeshPhysicalMaterial({
    color: colors.shorts,
    normalMap: fabricNrm,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.74,
    metalness: 0.04,
    sheen: 0.35,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#cbd5e1'),
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: colors.accent,
    roughness: 0.36,
    metalness: 0.18,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: colors.shoes,
    normalMap: fabricNrm,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.44,
    metalness: 0.12,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.52,
    metalness: 0.04,
  });
  const outsoleMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.85,
    metalness: 0.05,
  });
  const watchScreenMat = new THREE.MeshStandardMaterial({
    color: '#060b14',
    emissive: '#5A9BE2',
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.7,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.22 });
  const eyeIrisMat = new THREE.MeshStandardMaterial({ color: '#271e1a', roughness: 0.14 });

  // Soft contact shadow decal directly beneath avatar
  const shadowDiscGeom = new THREE.CircleGeometry(0.42, 24);
  shadowDiscGeom.rotateX(-Math.PI / 2);
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowDiscGeom, shadowDiscMat);
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // Pelvis / Hips (~0.95m height)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  rigContainer.add(pelvis);

  const pelvisMesh = makeLatheSegment(
    [
      [0.01, -0.14],
      [0.14, -0.09],
      [0.165, 0.0],
      [0.15, 0.08],
      [0.01, 0.09],
    ],
    18,
    shortsMat
  );
  pelvisMesh.scale.set(1.06, 1.0, 0.78);
  pelvis.add(pelvisMesh);

  // Spine & Torso
  const spine = new THREE.Group();
  spine.position.set(0, 0.07, 0);
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, 0.14, 0);
  spine.add(chest);

  // Anatomical sculpted torso (athletic V-taper + back musculature)
  const torsoMesh = makeLatheSegment(
    [
      [0.01, -0.15],
      [0.135, -0.13],
      [0.142, -0.02],
      [0.185, 0.12],
      [0.198, 0.22],
      [0.165, 0.28],
      [0.068, 0.32],
      [0.01, 0.33],
    ],
    22,
    jerseyMat
  );
  torsoMesh.scale.set(1.08, 1.0, 0.72);
  chest.add(torsoMesh);

  // Shoulder collar trim
  const collarGeom = new THREE.TorusGeometry(0.072, 0.012, 8, 18);
  collarGeom.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeom, accentMat);
  collar.position.set(0, 0.315, 0.01);
  chest.add(collar);

  // Neck & Detailed Sculpted Head
  const neck = new THREE.Group();
  neck.position.set(0, 0.31, 0.005);
  chest.add(neck);

  const neckMesh = makeLatheSegment(
    [
      [0.058, 0.0],
      [0.052, 0.055],
      [0.055, 0.11],
    ],
    14,
    skinMat
  );
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.11, 0.01);
  neck.add(head);

  // Cranium + sculpted jaw
  const craniumGeom = new THREE.SphereGeometry(0.112, 20, 18);
  craniumGeom.scale(0.86, 1.05, 0.96);
  const cranium = new THREE.Mesh(craniumGeom, skinMat);
  cranium.position.set(0, 0.095, 0);
  cranium.castShadow = true;
  head.add(cranium);

  const jawGeom = new THREE.SphereGeometry(0.088, 16, 14);
  jawGeom.scale(0.84, 0.85, 0.92);
  const jaw = new THREE.Mesh(jawGeom, skinMat);
  jaw.position.set(0, 0.045, 0.024);
  jaw.castShadow = true;
  head.add(jaw);

  // Nose bridge
  const noseGeom = new THREE.ConeGeometry(0.016, 0.042, 8);
  const nose = new THREE.Mesh(noseGeom, skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.086, 0.11);
  head.add(nose);

  // Ears
  [-1, 1].forEach((side) => {
    const earGeom = new THREE.SphereGeometry(0.022, 10, 8);
    earGeom.scale(0.45, 1.1, 0.72);
    const ear = new THREE.Mesh(earGeom, skinMat);
    ear.position.set(side * 0.098, 0.088, -0.005);
    head.add(ear);

    // Eyes
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), eyeWhiteMat);
    sclera.position.set(side * 0.036, 0.105, 0.092);
    head.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), eyeIrisMat);
    iris.position.set(side * 0.036, 0.105, 0.101);
    head.add(iris);

    // Eyebrows
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.007, 0.01), hairMat);
    brow.position.set(side * 0.036, 0.123, 0.096);
    brow.rotation.z = side * -0.08;
    head.add(brow);
  });

  // Athletic styled hair cap + textured top volume
  const hairCapGeom = new THREE.SphereGeometry(0.116, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
  hairCapGeom.scale(0.88, 1.04, 1.0);
  const hairCap = new THREE.Mesh(hairCapGeom, hairMat);
  hairCap.position.set(0, 0.104, -0.012);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  head.add(hairCap);

  const hairTopGeom = new THREE.CapsuleGeometry(0.056, 0.068, 6, 10);
  hairTopGeom.rotateX(Math.PI / 2);
  hairTopGeom.scale(1.15, 0.62, 1.05);
  const hairTop = new THREE.Mesh(hairTopGeom, hairMat);
  hairTop.position.set(0, 0.192, 0.016);
  hairTop.castShadow = true;
  head.add(hairTop);

  // Arms Builder (Left = -1, Right = +1)
  function buildArm(side: 1 | -1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.228, 0.255, 0);
    chest.add(shoulder);

    // Deltoid & short sleeve
    const sleeveMesh = makeLatheSegment(
      [
        [0.055, -0.15],
        [0.062, -0.06],
        [0.066, 0.0],
        [0.048, 0.055],
      ],
      14,
      jerseyMat
    );
    shoulder.add(sleeveMesh);

    const upperArm = makeLatheSegment(
      [
        [0.044, -0.28],
        [0.049, -0.18],
        [0.055, -0.12],
      ],
      14,
      skinMat
    );
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    shoulder.add(elbow);

    const forearm = makeLatheSegment(
      [
        [0.031, -0.24],
        [0.039, -0.14],
        [0.045, -0.04],
        [0.042, 0.0],
      ],
      14,
      skinMat
    );
    elbow.add(forearm);

    // Athletic smartwatch on left wrist / sweatband on right wrist
    if (side === -1) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.032, 0.022, 12), outsoleMat);
      strap.position.y = -0.21;
      elbow.add(strap);
      const watchFace = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.012), watchScreenMat);
      watchFace.position.set(0, -0.21, 0.032);
      elbow.add(watchFace);
    } else {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.034, 0.038, 12), accentMat);
      band.position.y = -0.215;
      elbow.add(band);
    }

    const hand = createSculptedHand(skinMat, side);
    hand.position.set(0, -0.245, 0);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs Builder (Left = -1, Right = +1)
  function buildLeg(side: 1 | -1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.102, -0.02, 0);
    pelvis.add(hip);

    // Shorts leg cuff
    const shortLeg = makeLatheSegment(
      [
        [0.072, -0.24],
        [0.084, -0.12],
        [0.092, 0.0],
        [0.07, 0.06],
      ],
      16,
      shortsMat
    );
    hip.add(shortLeg);

    // Sculpted thigh
    const thigh = makeLatheSegment(
      [
        [0.055, -0.43],
        [0.068, -0.31],
        [0.076, -0.21],
      ],
      16,
      skinMat
    );
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    // Sculpted calf + sock
    const calf = makeLatheSegment(
      [
        [0.038, -0.38],
        [0.043, -0.26],
        [0.058, -0.14],
        [0.054, -0.02],
        [0.051, 0.01],
      ],
      16,
      skinMat
    );
    knee.add(calf);

    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.038, 0.14, 14),
      soleMat
    );
    sock.position.y = -0.32;
    sock.castShadow = true;
    knee.add(sock);

    const sockStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0445, 0.044, 0.016, 14),
      accentMat
    );
    sockStripe.position.y = -0.265;
    knee.add(sockStripe);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.41, 0);
    knee.add(ankle);

    const shoe = createSculptedSneaker(shoeMat, soleMat, outsoleMat, accentMat);
    shoe.position.set(0, -0.07, 0);
    ankle.add(shoe);

    return { hip, knee, ankle };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Animation state variables
  let stridePhase = 0;
  let idleTime = 0;
  let interactTimer = 0;
  let runBlend = 0;
  let walkBlend = 0;

  const update: AthleteRigController['update'] = ({
    dt,
    horizontalSpeed,
    verticalVelocity,
    grounded,
    turningRate,
    isInteracting,
    firstPerson,
  }) => {
    // Hide own body meshes in strict 1st person view so head never clips near camera
    rigContainer.visible = !firstPerson;

    if (glbMixer && customGlbRoot) {
      glbMixer.update(dt);
      const targetClip =
        !grounded && glbActions.jump
          ? 'jump'
          : horizontalSpeed > 4.2 && glbActions.run
          ? 'run'
          : horizontalSpeed > 0.25 && glbActions.walk
          ? 'walk'
          : 'idle';
      const desired = glbActions[targetClip];
      if (desired && desired !== activeGlbAction) {
        desired.reset().fadeIn(0.18).play();
        activeGlbAction?.fadeOut(0.18);
        activeGlbAction = desired;
      }
      return;
    }

    idleTime += dt;
    if (isInteracting) {
      interactTimer = 0.48;
    } else if (interactTimer > 0) {
      interactTimer = Math.max(0, interactTimer - dt);
    }

    const moving = horizontalSpeed > 0.18;
    const targetWalk = moving ? Math.min(1, horizontalSpeed / 2.6) : 0;
    const targetRun = horizontalSpeed > 3.6 ? Math.min(1, (horizontalSpeed - 3.6) / 3.4) : 0;

    const blendWalk = 1 - Math.exp(-10 * dt);
    const blendRun = 1 - Math.exp(-8 * dt);
    walkBlend += (targetWalk - walkBlend) * blendWalk;
    runBlend += (targetRun - runBlend) * blendRun;

    // Zero foot-sliding: advance stride phase strictly proportional to horizontal speed!
    // Approximate stride length ~1.45m walking, ~2.35m running
    if (moving && grounded) {
      const strideLength = 1.38 + runBlend * 0.95;
      stridePhase += (horizontalSpeed / strideLength) * Math.PI * 2 * dt;
    }

    // Contact shadow shrinks subtly during jump height
    const jumpHeightFactor = grounded ? 1 : Math.max(0.45, 1 - Math.abs(verticalVelocity) * 0.04);
    shadowDisc.scale.setScalar(jumpHeightFactor);
    shadowDiscMat.opacity = 0.34 * jumpHeightFactor;

    if (!grounded) {
      // Airborne athletic jump pose
      const airLift = THREE.MathUtils.clamp(verticalVelocity * 0.08, -0.35, 0.35);
      pelvis.position.y = 0.94 + Math.max(0, airLift * 0.1);
      spine.rotation.x = 0.14;
      spine.rotation.y = 0;
      leftLeg.hip.rotation.x = -0.52 + airLift * 0.4;
      leftLeg.knee.rotation.x = 0.85;
      rightLeg.hip.rotation.x = 0.24 - airLift * 0.3;
      rightLeg.knee.rotation.x = 0.48;
      leftArm.shoulder.rotation.x = -0.75;
      leftArm.elbow.rotation.x = -0.65;
      rightArm.shoulder.rotation.x = -0.75;
      rightArm.elbow.rotation.x = -0.65;
      return;
    }

    // Ground locomotion blend (Idle -> Walk -> Run)
    const breath = Math.sin(idleTime * 2.1);
    const s = Math.sin(stridePhase);
    const c = Math.cos(stridePhase);

    const hipSwingAmp = walkBlend * (0.48 + runBlend * 0.46);
    const kneeAmp = walkBlend * (0.62 + runBlend * 0.58);
    const armSwingAmp = walkBlend * (0.42 + runBlend * 0.52);

    // Pelvis vertical bounce (2x stride freq) + pelvic twist + banking on turns
    const verticalBounce = walkBlend * (Math.abs(s) * (0.032 + runBlend * 0.042));
    pelvis.position.y = 0.94 + verticalBounce + (1 - walkBlend) * breath * 0.008;
    pelvis.rotation.y = s * 0.08 * walkBlend;
    pelvis.rotation.z = THREE.MathUtils.clamp(-turningRate * 0.055, -0.14, 0.14);

    // Forward athletic lean during walk/run + breathing chest
    spine.rotation.x = walkBlend * (0.08 + runBlend * 0.2) + (1 - walkBlend) * breath * 0.015;
    chest.rotation.y = -s * 0.11 * walkBlend;
    head.rotation.x = -spine.rotation.x * 0.55 + (1 - walkBlend) * Math.sin(idleTime * 0.9) * 0.03;
    head.rotation.y = (1 - walkBlend) * Math.sin(idleTime * 0.6) * 0.08;

    // Legs (right leg = +s, left leg = -s)
    rightLeg.hip.rotation.x = -s * hipSwingAmp;
    leftLeg.hip.rotation.x = s * hipSwingAmp;

    // Knee bends primarily on swing recovery phase
    rightLeg.knee.rotation.x =
      walkBlend * (0.12 + Math.max(0, c) * kneeAmp + Math.max(0, s) * 0.22);
    leftLeg.knee.rotation.x =
      walkBlend * (0.12 + Math.max(0, -c) * kneeAmp + Math.max(0, -s) * 0.22);

    rightLeg.ankle.rotation.x = walkBlend * (-c * 0.22);
    leftLeg.ankle.rotation.x = walkBlend * (c * 0.22);

    // Counter-swinging arms
    leftArm.shoulder.rotation.x = -s * armSwingAmp + (1 - walkBlend) * 0.04;
    leftArm.shoulder.rotation.z = -0.11 - runBlend * 0.06;
    leftArm.elbow.rotation.x = -(0.18 + walkBlend * (0.45 + runBlend * 0.65));

    if (interactTimer > 0) {
      // Natural door-open / interact reach gesture
      const reach = Math.sin((interactTimer / 0.48) * Math.PI);
      rightArm.shoulder.rotation.x = -reach * 1.15;
      rightArm.elbow.rotation.x = -0.35;
    } else {
      rightArm.shoulder.rotation.x = s * armSwingAmp + (1 - walkBlend) * 0.04;
      rightArm.shoulder.rotation.z = 0.11 + runBlend * 0.06;
      rightArm.elbow.rotation.x = -(0.18 + walkBlend * (0.45 + runBlend * 0.65));
    }
  };

  const setOutfit: AthleteRigController['setOutfit'] = (preset) => {
    colors = ATHLETE_OUTFITS[preset];
    skinMat.color.set(colors.skin);
    hairMat.color.set(colors.hair);
    jerseyMat.map = createAthleteJerseyTexture(colors.jersey, colors.accent, anisotropy);
    jerseyMat.needsUpdate = true;
    shortsMat.color.set(colors.shorts);
    accentMat.color.set(colors.accent);
    shoeMat.color.set(colors.shoes);
  };

  const loadCustomGlb: AthleteRigController['loadCustomGlb'] = async (urlOrBlob) => {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);

    const gltf = await loader.loadAsync(urlOrBlob);
    if (customGlbRoot) {
      rigContainer.remove(customGlbRoot);
    }
    // Hide procedural meshes when custom GLB loads
    pelvis.visible = false;
    customGlbRoot = gltf.scene;

    // Auto-normalize height to ~1.78m athletic human stature
    const box = new THREE.Box3().setFromObject(customGlbRoot);
    const height = Math.max(0.1, box.max.y - box.min.y);
    const scale = 1.78 / height;
    customGlbRoot.scale.setScalar(scale);
    customGlbRoot.position.y = -box.min.y * scale;
    customGlbRoot.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    rigContainer.add(customGlbRoot);

    if (gltf.animations && gltf.animations.length > 0) {
      glbMixer = new THREE.AnimationMixer(customGlbRoot);
      gltf.animations.forEach((clip) => {
        const lower = clip.name.toLowerCase();
        const action = glbMixer!.clipAction(clip);
        if (lower.includes('idle') || lower.includes('stand')) glbActions.idle = action;
        else if (lower.includes('run') || lower.includes('sprint')) glbActions.run = action;
        else if (lower.includes('walk')) glbActions.walk = action;
        else if (lower.includes('jump')) glbActions.jump = action;
        else if (!glbActions.idle) glbActions.idle = action;
      });
      if (glbActions.idle) {
        glbActions.idle.play();
        activeGlbAction = glbActions.idle;
      }
    }
    draco.dispose();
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
    group: root,
    update,
    setOutfit,
    loadCustomGlb,
    dispose,
  };
}
