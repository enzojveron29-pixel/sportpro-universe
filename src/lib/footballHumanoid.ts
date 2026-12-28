import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createPlayerLabelSprite } from './tacticalArena3DBuilders';
import type { PlayerActionType, TacticalPlayer, TeamUniformConfig } from './tacticalArenaUtils';

let assetPromise: Promise<GLTF> | undefined;
let asset: GLTF | undefined;
const sharedResources = new Set<{ dispose: () => void }>();

export function loadFootballHumanoid() {
  if (!assetPromise) {
    assetPromise = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/football/athlete.glb`).then(gltf => {
      asset = gltf;
      gltf.scene.traverse(obj => {
        if (!(obj instanceof THREE.Mesh)) return;
        sharedResources.add(obj.geometry);
        for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
          for (const value of Object.values(mat)) if (value instanceof THREE.Texture) sharedResources.add(value);
        }
      });
      return gltf;
    }).catch(error => { assetPromise = undefined; throw error; });
  }
  return assetPromise;
}

export function footballSharedResources() { return [...sharedResources]; }

export interface FootballHumanoidRig {
  kind: 'footballHumanoid';
  root: THREE.Group;
  selectionRing: THREE.Mesh;
  influenceRing: THREE.Mesh;
  labelSprite: THREE.Sprite;
  mixer: THREE.AnimationMixer;
  model: THREE.Object3D;
  actions: Record<string, THREE.AnimationAction>;
  weights: Record<string, number>;
  gaitOffsets: Record<string, number>;
  numberTexture: THREE.CanvasTexture;
  overrides: Array<{ bone: THREE.Object3D; rotation: THREE.Quaternion }>;
}

function numberTexture(number: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 178px system-ui, sans-serif';
  ctx.fillText(number.slice(0, 3), 128, 134, 220);
  return new THREE.CanvasTexture(canvas);
}

// Evaluate in the mesh's bind space so the uniform follows the skeleton.
const kitFunctions = `
  float shirtArea(vec3 p) {
    float x = abs(p.x);
    float neckline = mix(1.405, 1.48, smoothstep(0.06, 0.19, x));
    float torso = (1.0-smoothstep(0.19, 0.215, x)) * smoothstep(0.94,0.96,p.y)
      * (1.0-smoothstep(neckline,neckline+0.018,p.y));
    float sleeve = smoothstep(0.15,0.19,x) * (1.0-smoothstep(0.30,0.33,x))
      * smoothstep(1.19,1.21,p.y) * (1.0-smoothstep(1.44,1.47,p.y));
    return max(torso,sleeve);
  }
  float shortsArea(vec3 p) {
    return smoothstep(0.67,0.69,p.y) * (1.0-smoothstep(0.95,0.97,p.y))
      * (1.0-smoothstep(0.25,0.28,abs(p.x)));
  }
  float socksArea(vec3 p) {
    return smoothstep(0.13,0.15,p.y) * (1.0-smoothstep(0.49,0.51,p.y));
  }
`;

export type HumanoidStyle = 'sport' | 'civil' | 'swim';
export interface HumanoidAppearance { style?: HumanoidStyle; skinTint?: string }

function dressMaterial(source: THREE.MeshStandardMaterial, uniform: TeamUniformConfig, player: TacticalPlayer, tex: THREE.CanvasTexture, appearance: HumanoidAppearance = {}) {
  const mat = source.clone();
  const style = appearance.style || 'sport';
  const skinTint = new THREE.Color(appearance.skinTint || '#ffffff').lerp(new THREE.Color('#ffffff'), 0.55);
  const regions = style === 'sport' ? kitFunctions : style === 'civil'
    ? kitFunctions.replace('0.67,0.69', '0.13,0.15').replace('return smoothstep(0.13,0.15,p.y) * (1.0-smoothstep(0.49,0.51,p.y));', 'return 0.0;')
    : kitFunctions.replace('return max(torso,sleeve);', 'return 0.0;').replace('0.67,0.69', '0.70,0.72').replace('return smoothstep(0.13,0.15,p.y) * (1.0-smoothstep(0.49,0.51,p.y));', 'return 0.0;');
  const primary = new THREE.Color(player.colorOverride || (player.lineGroup === 'Arquero' ? uniform.gkColor : uniform.primaryColor));
  const trim = new THREE.Color(uniform.secondaryColor || '#ffffff');
  const shorts = new THREE.Color(uniform.shortsColor);
  const socks = new THREE.Color(player.lineGroup === 'Arquero' ? uniform.gkColor : uniform.socksColor);
  const striped = style === 'sport' && player.team === 'A' && player.lineGroup !== 'Arquero';
  const ink = new THREE.Color(striped || primary.r * 0.2126 + primary.g * 0.7152 + primary.b * 0.0722 > 0.42 ? '#15202b' : '#fffdf4');
  mat.metalness = 0;
  mat.roughness = 0.92;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      kitPrimary: { value: primary }, kitTrim: { value: trim }, kitShorts: { value: shorts },
      kitSocks: { value: socks }, kitInk: { value: ink }, kitNumber: { value: tex }, kitStriped: { value: striped ? 1 : 0 }, kitSkinTint: { value: skinTint },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vKitPosition;\n${regions}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vKitPosition = position;
        float cloth = max(max(shirtArea(position), shortsArea(position)), socksArea(position));
        float fold = sin(position.y*65.0 + position.x*19.0) * 0.0018;
        transformed += normal * cloth * (0.005 + fold);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vKitPosition;
        uniform vec3 kitPrimary, kitTrim, kitShorts, kitSocks, kitInk, kitSkinTint;
        uniform sampler2D kitNumber;
        uniform float kitStriped;
        ${regions}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 kp = vKitPosition;
        float shirt = shirtArea(kp), shorts = shortsArea(kp), socks = socksArea(kp);
        float shade = clamp(dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722))*0.65+0.68,0.62,1.2);
        float weave = sin(kp.y*950.0) * sin(kp.x*850.0);
        float detail = 1.0 - smoothstep(0.002, 0.014, length(fwidth(kp)));
        float fabric = shade * (1.0 + weave*0.035*detail);
        vec3 shirtCol = kitPrimary * fabric;
        float stripe = smoothstep(0.0,0.06,cos(kp.x*56.0));
        shirtCol = mix(shirtCol,kitTrim*fabric,stripe*kitStriped*0.88);
        float cuff = (1.0-smoothstep(1.205,1.222,kp.y))*smoothstep(0.19,0.23,abs(kp.x));
        float collarY = mix(1.405,1.48,smoothstep(0.06,0.19,abs(kp.x)));
        float collar = 1.0-smoothstep(0.009,0.025,abs(kp.y-collarY));
        shirtCol = mix(shirtCol,kitTrim* fabric,max(cuff,collar)*0.85);
        float isFront = step(0.0,kp.z);
        float nx = mix(-kp.x,kp.x,isFront);
        float numberScale = mix(0.24,0.15,isFront);
        float numberY = mix(1.25,1.26,isFront);
        vec2 nuv = vec2(nx / numberScale + 0.5, (kp.y-numberY)/numberScale + 0.5);
        float inBounds = step(0.0,nuv.x)*step(nuv.x,1.0)*step(0.0,nuv.y)*step(nuv.y,1.0);
        float decal = texture2D(kitNumber,clamp(nuv,0.0,1.0)).a * inBounds
          * smoothstep(0.025,0.055,abs(kp.z));
        shirtCol = mix(shirtCol,kitInk,decal);
        vec3 sockCol = kitSocks * fabric;
        float sockBand = smoothstep(0.44,0.45,kp.y)*(1.0-smoothstep(0.46,0.47,kp.y));
        sockCol = mix(sockCol,kitTrim*fabric,sockBand*0.8);
        diffuseColor.rgb = mix(diffuseColor.rgb,kitShorts*fabric,shorts);
        diffuseColor.rgb = mix(diffuseColor.rgb,sockCol,socks);
        diffuseColor.rgb = mix(diffuseColor.rgb,shirtCol,shirt);
        float boot = ${style === 'swim' ? '0.0' : '1.0-smoothstep(0.125,0.145,kp.y)'};
        vec3 bootCol = vec3(0.035,0.048,0.058) * (0.8 + shade*0.6);
        float sole = 1.0-smoothstep(0.025,0.042,kp.y);
        bootCol = mix(bootCol,kitTrim*0.55,sole);
        diffuseColor.rgb = mix(diffuseColor.rgb,bootCol,boot);
        diffuseColor.rgb *= mix(kitSkinTint, vec3(1.0), max(max(shirt, shorts), max(socks, boot)));
      `);
  };
  mat.customProgramCacheKey = () => `sportpro-human-kit-v2-${style}`;
  return mat;
}

export function createFootballHumanoid(player: TacticalPlayer, uniform: TeamUniformConfig, shadow: THREE.CanvasTexture, appearance: HumanoidAppearance = {}): FootballHumanoidRig | null {
  if (!asset) return null;
  const root = new THREE.Group();
  root.userData = { entityType: 'player', entityId: player.id };
  const model = clone(asset.scene);
  const tex = numberTexture(player.number);
  model.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return;
    const dress = (mat: THREE.Material) => mat instanceof THREE.MeshStandardMaterial ? dressMaterial(mat, uniform, player, tex, appearance) : mat.clone();
    obj.material = Array.isArray(obj.material) ? obj.material.map(dress) : dress(obj.material);
    obj.castShadow = true; obj.receiveShadow = true;
    // Selection uses the inexpensive, independent capsule below.
    obj.raycast = () => {};
  });
  root.add(model);
  // Studs follow the foot bones while the continuous skinned mesh supplies the boots.
  const studGeo = new THREE.CylinderGeometry(0.012, 0.009, 0.021, 6);
  const studMat = new THREE.MeshStandardMaterial({ color: '#303a40', roughness: 0.65 });
  for (const name of appearance.style === 'civil' || appearance.style === 'swim' ? [] : ['LeftFoot', 'RightFoot']) {
    const foot = model.getObjectByName(name);
    if (!foot) continue;
    const studs = new THREE.InstancedMesh(studGeo, studMat, 6);
    const matrix = new THREE.Matrix4();
    let i = 0;
    for (const z of [0.0, 0.08, 0.15]) for (const x of [-0.031, 0.031]) {
      matrix.makeTranslation(x, -0.105, z); studs.setMatrixAt(i++, matrix);
    }
    studs.castShadow = true; studs.raycast = () => {}; foot.add(studs);
  }
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadow, transparent: true, opacity: 0.62, depthWrite: false });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), shadowMat);
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.018; contact.raycast = () => {};
  root.add(contact);
  const selectionRing = new THREE.Mesh(new THREE.RingGeometry(0.53, 0.59, 40), new THREE.MeshBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false,
  }));
  selectionRing.rotation.x = -Math.PI / 2; selectionRing.position.y = 0.026; selectionRing.raycast = () => {};
  root.add(selectionRing);
  const influenceRing = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({
    color: player.colorOverride || uniform.primaryColor, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false,
  }));
  influenceRing.rotation.x = -Math.PI / 2; influenceRing.position.y = 0.023; influenceRing.raycast = () => {};
  influenceRing.visible = false; root.add(influenceRing);
  const labelSprite = createPlayerLabelSprite(player.number, player.name, player.team === 'B' ? '#dc2626' : '#2563eb');
  labelSprite.scale.set(1.45, 0.38, 1); labelSprite.position.y = 2.12;
  labelSprite.raycast = () => {}; root.add(labelSprite);
  const hit = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.22, 4, 8), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  hit.position.y = 0.91; root.add(hit);
  root.scale.setScalar(player.heightScale || 1);

  const mixer = new THREE.AnimationMixer(model);
  const actions: Record<string, THREE.AnimationAction> = {}, weights: Record<string, number> = {};
  const gaitOffsets: Record<string, number> = {};
  const hips = model.getObjectByName('Hips');
  for (const clip of asset.animations) {
    // Keep vertical weight shifts while tactical paths control horizontal travel.
    const tracks: THREE.KeyframeTrack[] = [];
    for (const track of clip.tracks) {
      if (!track.name.endsWith('.position')) { tracks.push(track); continue; }
      if (!hips || track.name !== 'Hips.position') continue;
      const fixed = track.clone();
      for (let i = 0; i < fixed.values.length; i += 3) {
        fixed.values[i] = hips.position.x; fixed.values[i + 2] = hips.position.z;
      }
      tracks.push(fixed);
    }
    const inPlace = new THREE.AnimationClip(clip.name, clip.duration, tracks);
    // Align the left leg's forward stride across walk, jog and sprint before blending.
    const thigh = tracks.find(t => t.name === 'LeftUpperLeg.quaternion');
    let bestForward = -Infinity, strideStart = 0;
    if (thigh && ['walk', 'jog', 'sprint'].includes(clip.name)) {
      for (let i = 0; i < thigh.times.length; i++) {
        const q = i * 4;
        const forward = -2 * (thigh.values[q + 1] * thigh.values[q + 2] + thigh.values[q + 3] * thigh.values[q]);
        if (forward > bestForward) { bestForward = forward; strideStart = thigh.times[i]; }
      }
    }
    gaitOffsets[clip.name] = strideStart;
    const action = mixer.clipAction(inPlace);
    weights[clip.name] = clip.name === 'idle-subtle' ? 1 : 0;
    action.setEffectiveWeight(weights[clip.name]).play();
    actions[clip.name] = action;
  }
  return { kind: 'footballHumanoid', root, model, selectionRing, influenceRing, labelSprite, mixer, actions, weights, gaitOffsets, numberTexture: tex, overrides: [] };
}

export function poseFootballHumanoid(rig: FootballHumanoidRig, action: PlayerActionType, phase: number, speed: number, clock: number, time: number, dt: number) {
  for (const item of rig.overrides) item.bone.quaternion.copy(item.rotation);
  rig.overrides.length = 0;
  const target = action === 'saltar' ? 'jump-2' : action === 'esprintar' || speed > 5.8 ? 'sprint'
    : action === 'correr' || action === 'desmarcarse' || speed > 2.4 ? 'jog'
    : action === 'caminar' || action === 'conducir' || speed > 0.25 ? 'walk' : 'idle-subtle';
  const blend = 1 - Math.exp(-Math.min(dt, 0.1) * 12);
  for (const [name, clipAction] of Object.entries(rig.actions)) {
    const desired = name === target ? 1 : 0;
    rig.weights[name] += (desired - rig.weights[name]) * blend;
    if (Math.abs(desired - rig.weights[name]) < 0.001) rig.weights[name] = desired;
    clipAction.setEffectiveWeight(rig.weights[name]);
    const duration = clipAction.getClip().duration;
    clipAction.time = (name === 'idle-subtle' ? clock : name === 'jump-2' ? time : phase / (2 * Math.PI) * duration + (rig.gaitOffsets[name] || 0)) % duration;
  }
  rig.mixer.update(0);
  const rotate = (name: string, x: number, y = 0) => {
    const bone = rig.model.getObjectByName(name);
    if (!bone) return;
    rig.overrides.push({ bone, rotation: bone.quaternion.clone() });
    bone.rotateX(x); bone.rotateY(y);
  };
  if (action === 'patear' || action === 'pasar') {
    const wave = Math.sin(time * 5.5);
    rotate('RightUpperLeg', -(action === 'patear' ? 0.95 : 0.62) * wave);
    rotate('RightLowerLeg', Math.max(0, -wave) * 0.65);
    rotate('Chest', 0.12, -0.16 * wave);
  } else if (action === 'girar' || action === 'recibir' || action === 'marcar') {
    rotate('Chest', action === 'marcar' ? 0.14 : 0.04, Math.sin(clock * 2.5) * 0.24);
  }
}

export function releaseFootballHumanoid(rig: FootballHumanoidRig) {
  rig.mixer.stopAllAction();
  rig.mixer.uncacheRoot(rig.model);
  rig.numberTexture.dispose();
}

// Apply a pose after the animation mixer. The next pose call restores these bones.
export function bendHumanoid(rig: FootballHumanoidRig, rotations: Array<[string, number, number?]>) {
  for (const [name, x, y = 0] of rotations) {
    const bone = rig.model.getObjectByName(name);
    if (!bone) continue;
    rig.overrides.push({ bone, rotation: bone.quaternion.clone() });
    bone.rotateX(x); bone.rotateY(y);
  }
}

export function disposeCityHumanoid(rig: FootballHumanoidRig) {
  rig.root.removeFromParent();
  releaseFootballHumanoid(rig);
  const materials = new Set<THREE.Material>();
  rig.root.traverse(obj => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(mat);
    }
  });
  materials.forEach(mat => mat.dispose());
}

// Bake a seated human into a single instanced mesh for the stadium stands.
export async function createSeatedCrowd(shadow: THREE.CanvasTexture, count: number) {
  const { MeshoptSimplifier } = await import('meshoptimizer');
  await MeshoptSimplifier.ready;
  const rig = createFootballHumanoid({ id: 'crowd', name: '', number: '', team: 'B', lineGroup: 'Mediocampistas',
    roleLabel: '', visible: true, x: 50, z: 50, yawDeg: 0, keypoints: [] },
    { name: '', primaryColor: '#ffffff', secondaryColor: '#ffffff', shortsColor: '#343e4b',
      socksColor: '#48535d', gkColor: '#ffffff', visible: true }, shadow, { style: 'civil' });
  if (!rig) return null;
  poseFootballHumanoid(rig, 'quieto', 0, 0, 0, 0, 1);
  bendHumanoid(rig, [['LeftUpperLeg', -1.35], ['RightUpperLeg', -1.35],
    ['LeftLowerLeg', 1.4], ['RightLowerLeg', 1.4], ['LeftUpperArm', -0.2], ['RightUpperArm', -0.2]]);
  rig.root.updateMatrixWorld(true);
  let body: THREE.SkinnedMesh | undefined;
  rig.model.traverse(obj => { if (obj instanceof THREE.SkinnedMesh) body = obj; });
  if (!body) { disposeCityHumanoid(rig); return null; }
  const skin = body as THREE.SkinnedMesh;
  skin.skeleton.update();
  const geometry = skin.geometry.clone();
  const bind = geometry.getAttribute('position');
  geometry.setAttribute('kitBind', bind.clone());
  const positions = new Float32Array(bind.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < bind.count; i++) {
    skin.getVertexPosition(i, p).applyMatrix4(skin.matrixWorld);
    positions.set([p.x, p.y - 1.35, p.z], i * 3);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.deleteAttribute('skinIndex'); geometry.deleteAttribute('skinWeight');
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(bind.count * 3).fill(1), 3));
  geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  const index = geometry.getIndex();
  if (index && MeshoptSimplifier.supported) {
    const indices = Uint32Array.from(index.array);
    const [reduced] = MeshoptSimplifier.simplify(indices, positions, 3, 2400, 0.035, ['Permissive']);
    geometry.setIndex(new THREE.BufferAttribute(reduced, 1));
  }
  const source = (Array.isArray(skin.material) ? skin.material[0] : skin.material) as THREE.MeshStandardMaterial;
  const material = source.clone();
  material.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 kitBind;')
      .replace('vKitPosition = position;', 'vKitPosition = kitBind;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '')
      .replace('vec3 shirtCol = kitPrimary * fabric;', 'vec3 shirtCol = vColor.rgb * fabric;');
  };
  material.customProgramCacheKey = () => 'sportpro-seated-crowd-v1';
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  return { mesh, dispose: () => { mesh.removeFromParent(); geometry.dispose(); material.dispose(); disposeCityHumanoid(rig); } };
}
