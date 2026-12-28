import * as THREE from 'three';
import type { SportFieldSpec, StadiumConfig } from './tacticalArenaUtils';

// A repeatable seed keeps the pitch identical while editing and reopening a play.
function randomSource(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createGrassPitch(spec: SportFieldSpec, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1328;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width, h = canvas.height;
  const rand = randomSource(41819);
  // Interpolated fields at several scales give the turf patches without a visible tile.
  const noise = (cols: number, rows: number) => {
    const values = Float32Array.from({ length: (cols + 1) * (rows + 1) }, () => rand());
    return (x: number, y: number) => {
      const gx = x * cols, gy = y * rows;
      const ix = Math.min(cols - 1, Math.floor(gx)), iy = Math.min(rows - 1, Math.floor(gy));
      const fx = gx - ix, fy = gy - iy, i = iy * (cols + 1) + ix;
      return (values[i] * (1 - fx) + values[i + 1] * fx) * (1 - fy) +
        (values[i + cols + 1] * (1 - fx) + values[i + cols + 2] * fx) * fy;
    };
  };
  const broad = noise(18, 12), medium = noise(95, 62), fine = noise(380, 246);
  const pixels = ctx.createImageData(w, h);
  const data = pixels.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const stripe = Math.floor(u * 18) % 2 ? 1 : -1;
      const cross = Math.floor(v * 8) % 2 ? 1.5 : -1.5;
      const variation = (broad(u, v) - 0.5) * 20 + (medium(u, v) - 0.5) * 13 +
        (fine(u, v) - 0.5) * 9 + (rand() - 0.5) * 12 + stripe * 5 + cross;
      const i = (y * w + x) * 4;
      data[i] = 79 + variation * 0.85;
      data[i + 1] = 125 + variation;
      data[i + 2] = 48 + variation * 0.62;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const l = spec.lengthM, b = spec.widthM;
  ctx.setTransform(w / l, 0, 0, h / b, 0, 0);
  // Small patches of worn soil around the goal mouths and center spot.
  for (const [x, z, radius] of [[0.7, b / 2, 2.8], [l - 0.7, b / 2, 2.8], [l / 2, b / 2, 1.05]]) {
    const wear = ctx.createRadialGradient(x, z, 0, x, z, radius);
    wear.addColorStop(0, 'rgba(133,106,62,0.46)');
    wear.addColorStop(0.55, 'rgba(119,106,59,0.17)');
    wear.addColorStop(1, 'rgba(119,106,59,0)');
    ctx.fillStyle = wear;
    ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  // Short strokes catch the light like individual blades at close range.
  for (const color of ['rgba(164,181,85,0.22)', 'rgba(35,70,27,0.23)', 'rgba(118,157,61,0.25)']) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    for (let i = 0; i < 23000; i++) {
      const x = rand() * l, z = rand() * b;
      ctx.moveTo(x, z);
      ctx.lineTo(x + (rand() - 0.5) * 0.11, z + 0.035 + rand() * 0.10);
    }
    ctx.stroke();
  }
  // Regulation markings in meters, independent of texture aspect ratio.
  ctx.strokeStyle = 'rgba(239,241,220,0.94)';
  ctx.fillStyle = 'rgba(239,241,220,0.94)';
  ctx.lineWidth = 0.12;
  ctx.lineJoin = 'round';
  const line = (x1: number, z1: number, x2: number, z2: number) => {
    ctx.beginPath(); ctx.moveTo(x1, z1); ctx.lineTo(x2, z2); ctx.stroke();
  };
  const dot = (x: number, z: number) => {
    ctx.beginPath(); ctx.arc(x, z, 0.15, 0, Math.PI * 2); ctx.fill();
  };
  ctx.strokeRect(0.07, 0.07, l - 0.14, b - 0.14);
  line(l / 2, 0, l / 2, b);
  ctx.beginPath(); ctx.arc(l / 2, b / 2, 9.15, 0, Math.PI * 2); ctx.stroke();
  dot(l / 2, b / 2);
  for (const side of [0, 1]) {
    const x = side ? l : 0;
    ctx.strokeRect(side ? l - 16.5 : 0, (b - 40.32) / 2, 16.5, 40.32);
    ctx.strokeRect(side ? l - 5.5 : 0, (b - 18.32) / 2, 5.5, 18.32);
    const spot = side ? l - 11 : 11;
    dot(spot, b / 2);
    const angle = Math.acos(5.5 / 9.15);
    ctx.beginPath();
    ctx.arc(spot, b / 2, 9.15, side ? Math.PI - angle : -angle, side ? Math.PI + angle : angle);
    ctx.stroke();
    for (const z of [0, b]) {
      ctx.beginPath();
      const start = side ? (z ? Math.PI : Math.PI / 2) : (z ? -Math.PI / 2 : 0);
      ctx.arc(x, z, 1, start, start + Math.PI / 2); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy || 4);
  return tex;
}

export function createGrassRelief(length: number, width: number) {
  const size = 256, rand = randomSource(8417);
  const heights = Float32Array.from({ length: size * size }, () => rand());
  const normal = new Uint8Array(size * size * 4), rough = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const dx = (sample(x - 1, y) - sample(x + 1, y)) * 0.55;
    const dy = (sample(x, y - 1) - sample(x, y + 1)) * 0.55;
    const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    normal.set([128 + dx * inv * 127, 128 + dy * inv * 127, 128 + inv * 127, 255], i);
    const r = 190 + sample(x, y) * 55;
    rough.set([r, r, r, 255], i);
  }
  const make = (data: Uint8Array) => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(length / 3, width / 3);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  };
  return { normal: make(normal), roughness: make(rough) };
}

export function createLandscapeTexture() {
  const size = 256, rand = randomSource(319);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = (rand() - 0.5) * 19 + Math.sin(x * Math.PI / 32) * Math.cos(y * Math.PI / 32) * 5;
    const i = (y * size + x) * 4;
    data.set([75 + n * 0.7, 98 + n, 52 + n * 0.6, 255], i);
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(45, 40);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function addGrassBlades(parent: THREE.Group, length: number, width: number, quality: StadiumConfig['quality']) {
  if (quality === 'rendimiento') return;
  const rand = randomSource(6381);
  const vertices: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, x = Math.cos(a) * 0.018, z = Math.sin(a) * 0.018;
    vertices.push(x - 0.009, 0, z, x + 0.009, 0, z, x * 1.7, 0.045 + rand() * 0.025, z * 1.7);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const count = quality === 'alta' ? 8500 : 2800;
  const blades = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 1, side: THREE.DoubleSide,
  }), count);
  const dummy = new THREE.Object3D();
  const colors = ['#547c35', '#658b40', '#719447', '#497431'].map(c => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    dummy.position.set((rand() - 0.5) * (length - 0.3), 0.002, (rand() - 0.5) * (width - 0.3));
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.scale.setScalar(0.65 + rand() * 0.55);
    dummy.updateMatrix();
    blades.setMatrixAt(i, dummy.matrix);
    blades.setColorAt(i, colors[Math.floor(rand() * colors.length)]);
  }
  blades.receiveShadow = true;
  parent.add(blades);
}

type Instance = { position: THREE.Vector3; scale: THREE.Vector3; rotation?: THREE.Quaternion; color?: THREE.Color };

function addInstances(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, items: Instance[]) {
  if (!items.length) { geometry.dispose(); material.dispose(); return; }
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const matrix = new THREE.Matrix4(), identity = new THREE.Quaternion();
  items.forEach((item, i) => {
    matrix.compose(item.position, item.rotation || identity, item.scale);
    mesh.setMatrixAt(i, matrix);
    if (item.color) mesh.setColorAt(i, item.color);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function segment(a: THREE.Vector3, b: THREE.Vector3, radius: number): Instance {
  const direction = b.clone().sub(a);
  const length = direction.length();
  return {
    position: a.clone().add(b).multiplyScalar(0.5), scale: vec(radius, length, radius),
    rotation: new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), direction.normalize()),
  };
}

// Thin cylindrical strands remain visible from every camera angle.
export function addFootballNet(parent: THREE.Group, width: number, height: number, depth: number) {
  const strands: Instance[] = [];
  const add = (a: THREE.Vector3, b: THREE.Vector3) => strands.push(segment(a, b, 0.009));
  const nx = Math.ceil(width / 0.2), ny = Math.ceil(height / 0.2), nd = Math.ceil(depth / 0.2);
  for (let i = 0; i <= nx; i++) {
    const x = -width / 2 + width * i / nx;
    add(vec(x, 0, -depth), vec(x, height, -depth));
    add(vec(x, height, 0), vec(x, height, -depth));
  }
  for (let i = 0; i <= ny; i++) {
    const y = height * i / ny;
    add(vec(-width / 2, y, -depth), vec(width / 2, y, -depth));
    for (const x of [-width / 2, width / 2]) add(vec(x, y, 0), vec(x, y, -depth));
  }
  for (let i = 0; i <= nd; i++) {
    const z = -depth * i / nd;
    add(vec(-width / 2, height, z), vec(width / 2, height, z));
    for (const x of [-width / 2, width / 2]) add(vec(x, 0, z), vec(x, height, z));
  }
  addInstances(parent, new THREE.CylinderGeometry(1, 1, 1, 5),
    new THREE.MeshStandardMaterial({ color: '#e6e5d8', roughness: 0.9 }), strands);
}

export function addFootballCorners(parent: THREE.Group, length: number, width: number) {
  const poleMat = new THREE.MeshStandardMaterial({ color: '#e7e5d8', roughness: 0.55 });
  const flagMat = new THREE.MeshStandardMaterial({ color: '#f4b33d', side: THREE.DoubleSide, roughness: 0.8 });
  const poleGeo = new THREE.CylinderGeometry(0.025, 0.03, 1.55, 8);
  const flagGeo = new THREE.PlaneGeometry(0.48, 0.29, 8, 3);
  const pos = flagGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 0.24;
    pos.setZ(i, Math.sin(x * 13) * x * 0.13);
  }
  flagGeo.computeVertexNormals();
  for (const x of [-length / 2, length / 2]) for (const z of [-width / 2, width / 2]) {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 0.775, z); pole.castShadow = true;
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(x + 0.24, 1.34, z); flag.castShadow = true;
    parent.add(pole, flag);
  }
}

export function addTrainingGround(parent: THREE.Group, spec: SportFieldSpec, stadium: StadiumConfig) {
  const rand = randomSource(16293), l = spec.lengthM / 2, w = spec.widthM / 2;
  const edgeX = l + 4.5, edgeZ = w + 4.5;
  const concrete = new THREE.MeshStandardMaterial({ color: '#62665e', roughness: 0.94 });
  const slabs = [
    [2 * edgeX, 0.16, 4.5, 0, -0.075, -w - 2.25], [2 * edgeX, 0.16, 4.5, 0, -0.075, w + 2.25],
    [4.5, 0.16, 2 * w, -l - 2.25, -0.075, 0], [4.5, 0.16, 2 * w, l + 2.25, -0.075, 0],
  ];
  for (const [a, b, c, x, y, z] of slabs) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), concrete);
    slab.position.set(x, y, z); slab.receiveShadow = true; parent.add(slab);
  }
  // Expansion joints in the concrete walkway.
  const joints: number[] = [];
  for (let x = -l; x <= l; x += 3) for (const s of [-1, 1]) {
    joints.push(x, 0.008, s * w, x, 0.008, s * edgeZ);
  }
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute('position', new THREE.Float32BufferAttribute(joints, 3));
  parent.add(new THREE.LineSegments(jointGeo, new THREE.LineBasicMaterial({ color: '#42473e', transparent: true, opacity: 0.6 })));

  const rails: Instance[] = [];
  const rail = (a: THREE.Vector3, b: THREE.Vector3, r: number) => rails.push(segment(a, b, r));
  const fenceSide = (a: THREE.Vector3, b: THREE.Vector3, posts: number) => {
    for (let i = 0; i <= posts; i++) {
      const p = a.clone().lerp(b, i / posts);
      rail(vec(p.x, 0, p.z), vec(p.x, 1.5, p.z), 0.055);
    }
    for (const y of [0.25, 0.85, 1.45]) rail(vec(a.x, y, a.z), vec(b.x, y, b.z), 0.027);
  };
  for (const s of [-1, 1]) {
    fenceSide(vec(-edgeX, 0, s * edgeZ), vec(edgeX, 0, s * edgeZ), Math.ceil(edgeX * 2 / 3));
    fenceSide(vec(s * edgeX, 0, -edgeZ), vec(s * edgeX, 0, edgeZ), Math.ceil(edgeZ * 2 / 3));
  }
  addInstances(parent, new THREE.CylinderGeometry(1, 1, 1, 7),
    new THREE.MeshStandardMaterial({ color: '#35443d', metalness: 0.55, roughness: 0.52 }), rails);

  // Individual bucket seats and frames in two covered dugouts.
  const frameMat = new THREE.MeshStandardMaterial({ color: '#333d42', metalness: 0.62, roughness: 0.42 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#335b82', roughness: 0.66 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#aabbbd', transparent: true, opacity: 0.26, roughness: 0.18, side: THREE.DoubleSide });
  const frameGeo = new THREE.BoxGeometry(1, 1, 1);
  const seatGeo = new THREE.BoxGeometry(0.48, 0.1, 0.48);
  const backGeo = new THREE.BoxGeometry(0.48, 0.48, 0.09);
  const roofGeo = new THREE.BoxGeometry(5.5, 0.1, 1.65);
  const glassGeo = new THREE.BoxGeometry(5.5, 1.85, 0.06);
  for (const x of [-l * 0.34, l * 0.34]) {
    const bench = new THREE.Group(); bench.position.set(x, 0, w + 3.05);
    const roof = new THREE.Mesh(roofGeo, frameMat); roof.position.y = 2.05; roof.castShadow = true;
    const glass = new THREE.Mesh(glassGeo, glassMat); glass.position.set(0, 1.06, 0.78);
    bench.add(roof, glass);
    for (let i = 0; i < 9; i++) {
      const sx = (i - 4) * 0.56;
      const seat = new THREE.Mesh(seatGeo, seatMat); seat.position.set(sx, 0.55, 0.12);
      const back = new THREE.Mesh(backGeo, seatMat); back.position.set(sx, 0.82, 0.34); back.rotation.x = -0.12;
      bench.add(seat, back);
    }
    for (const sx of [-2.62, 2.62]) {
      const post = new THREE.Mesh(frameGeo, frameMat); post.scale.set(0.09, 2.05, 0.09);
      post.position.set(sx, 1.025, 0.72); post.castShadow = true; bench.add(post);
    }
    parent.add(bench);
  }

  addTrainingTrees(parent, edgeX, edgeZ, stadium.quality, rand);
}

// Curved, crossed sprays of photographed leaves grow from real branch segments.
// Instances share geometry and materials so the trees remain inexpensive to draw.
function addTrainingTrees(parent: THREE.Group, edgeX: number, edgeZ: number,
  quality: StadiumConfig['quality'], rand: () => number) {
  const loader = new THREE.TextureLoader();
  const load = (name: string, srgb = false) => {
    const texture = loader.load(`${import.meta.env.BASE_URL}assets/trees/${name}`);
    if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  };
  const bark = load('bark-color.jpg', true), normal = load('bark-normal.jpg'), rough = load('bark-roughness.jpg');
  for (const texture of [bark, normal, rough]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 2);
  }
  const wood: Instance[] = [], sprays: Instance[][] = [[], []];
  const shades = ['#e3edc9', '#ffffff', '#c5d9ac', '#d3e2b9'].map(c => new THREE.Color(c));
  const up = vec(0, 1, 0);
  const spray = (origin: THREE.Vector3, direction: THREE.Vector3, size: number) => {
    const rotation = new THREE.Quaternion().setFromUnitVectors(up, direction.clone().normalize());
    rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up, rand() * Math.PI * 2));
    sprays[Math.floor(rand() * 2)].push({ position: origin, rotation,
      scale: vec(size * (0.88 + rand() * 0.22), size, size),
      color: shades[Math.floor(rand() * shades.length)] });
  };
  const tree = (x: number, z: number) => {
    const h = 5.2 + rand() * 2.7, lean = (rand() - 0.5) * 0.65;
    const base = vec(x, 0, z), fork = vec(x + lean, h * 0.43, z + (rand() - 0.5) * 0.4);
    const top = vec(x + lean * 1.5, h * 0.76, z + (rand() - 0.5) * 0.5);
    wood.push(segment(base, fork, h * 0.043), segment(fork, top, h * 0.028));
    if (quality !== 'rendimiento') for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + rand() * 0.5;
      wood.push(segment(vec(x + Math.cos(a) * 0.52, 0.035, z + Math.sin(a) * 0.52),
        vec(x + lean * 0.15, h * 0.12, z), h * 0.018));
    }
    const count = quality === 'alta' ? 8 : quality === 'media' ? 6 : 4;
    const phase = rand() * Math.PI * 2;
    for (let j = 0; j < count; j++) {
      const angle = phase + j * 2.39996 + rand() * 0.35;
      const start = base.clone().lerp(top, 0.46 + (j / count) * 0.48);
      const reach = h * (0.18 + rand() * 0.12) * (1 - j / count * 0.28);
      const end = vec(start.x + Math.cos(angle) * reach, h * (0.65 + j / count * 0.17),
        start.z + Math.sin(angle) * reach);
      wood.push(segment(start, end, h * (0.013 + rand() * 0.004)));
      const twigs = quality === 'alta' ? 3 : 2;
      for (let k = 0; k < twigs; k++) {
        const a = angle + (k - (twigs - 1) / 2) * 0.85 + (rand() - 0.5) * 0.3;
        const tip = end.clone().add(vec(Math.cos(a) * h * 0.09, h * (0.04 + rand() * 0.055), Math.sin(a) * h * 0.09));
        wood.push(segment(end, tip, h * 0.006));
        const dir = vec(Math.cos(a) * 0.58, 0.65 + rand() * 0.25, Math.sin(a) * 0.58);
        spray(tip, dir, h * (0.23 + rand() * 0.08));
        if (quality === 'alta') spray(end.clone().lerp(tip, 0.5),
          vec(Math.cos(a + 0.8) * 0.7, 0.75, Math.sin(a + 0.8) * 0.7), h * (0.20 + rand() * 0.06));
      }
    }
    for (let j = 0; j < 3; j++) {
      const a = phase + j * 2.1;
      spray(top.clone(), vec(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35), h * 0.24);
    }
  };
  const stride = quality === 'alta' ? 5.4 : quality === 'media' ? 8 : 12;
  for (let x = -edgeX; x <= edgeX; x += stride) tree(x + rand(), -edgeZ - 5 - rand() * 2);
  for (const s of [-1, 1]) for (let z = -edgeZ; z <= edgeZ; z += stride) tree(s * (edgeX + 6 + rand() * 2), z);
  addInstances(parent, new THREE.CylinderGeometry(0.62, 1, 1, 7),
    new THREE.MeshStandardMaterial({ map: bark, normalMap: normal, roughnessMap: rough, roughness: 1 }), wood);
  sprays.forEach((items, index) => {
    const geometry = new THREE.PlaneGeometry(1, 1, 3, 3);
    geometry.translate(0, 0.5, 0);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.sin(y * Math.PI) * 0.12 + x * x * 0.32);
    }
    geometry.computeVertexNormals();
    addInstances(parent, geometry, new THREE.MeshStandardMaterial({
      map: load(`foliage-${index + 1}.png`, true), alphaTest: 0.38,
      side: THREE.DoubleSide, roughness: 0.92,
    }), items);
  });
}

export function addOutdoorSky(parent: THREE.Group, mode: StadiumConfig['lighting']) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      horizon: { value: new THREE.Color(mode === 'dia' ? '#c3d9e3' : mode === 'atardecer' ? '#e2a58b' : '#27374c') },
      zenith: { value: new THREE.Color(mode === 'dia' ? '#508ec3' : mode === 'atardecer' ? '#605781' : '#080f20') },
      sunStrength: { value: mode === 'dia' ? 1 : mode === 'atardecer' ? 0.65 : 0 },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = clip.xyww;
      }`,
    fragmentShader: `
      uniform vec3 horizon;
      uniform vec3 zenith;
      uniform float sunStrength;
      varying vec3 direction;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(direction);
        vec3 col = mix(horizon, zenith, smoothstep(-0.04, 0.8, d.y));
        vec2 p = d.xz / max(0.12, d.y) * 1.8;
        float clouds = noise(p)*0.65 + noise(p*2.1)*0.35;
        col = mix(col, vec3(0.85,0.87,0.86), smoothstep(0.58,0.84,clouds)*smoothstep(0.04,0.24,d.y)*0.32*sunStrength);
        float sun = max(dot(d, normalize(vec3(-38.0,64.0,29.0))), 0.0);
        col += vec3(1.0,0.82,0.56) * (pow(sun, 180.0)*0.5 + smoothstep(0.9994,0.9998,sun))*sunStrength;
        gl_FragColor = vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  parent.add(sky);
}

export function addTrainingFloodlights(parent: THREE.Group, length: number, width: number, night: boolean) {
  const metal = new THREE.MeshStandardMaterial({ color: '#424b4b', metalness: 0.7, roughness: 0.45 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#f1eee1', emissive: '#fff0d0', emissiveIntensity: night ? 2 : 0.1 });
  const mastGeo = new THREE.CylinderGeometry(0.10, 0.20, 12, 9);
  const headGeo = new THREE.BoxGeometry(1.8, 0.55, 0.32);
  for (const x of [-length * 0.37, length * 0.37]) for (const s of [-1, 1]) {
    const z = s * (width / 2 + 7);
    const mast = new THREE.Mesh(mastGeo, metal); mast.position.set(x, 6, z); parent.add(mast);
    const head = new THREE.Mesh(headGeo, lamp); head.position.set(x, 12, z);
    head.rotation.y = s > 0 ? 0 : Math.PI; head.rotation.x = 0.35; parent.add(head);
    if (night) {
      const light = new THREE.SpotLight('#fff1d4', 11000, Math.max(length, width) * 1.3, Math.PI / 3.5, 0.75, 2);
      light.position.set(x, 11.8, z);
      light.target.position.set(x * 0.65, 0, 0);
      parent.add(light, light.target);
    }
  }
}

// Release generated GPU resources when a scene is rebuilt. Shared textures are retained.
export function disposeTacticalGroup(group: THREE.Object3D, extras: Array<{ dispose: () => void }> = [], shared: Array<{ dispose: () => void }> = []) {
  const resources = new Set<{ dispose: () => void }>(extras);
  const protectedTextures = new Set(shared);
  group.traverse(obj => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) resources.add(obj.geometry);
    if (obj instanceof THREE.InstancedMesh) resources.add(obj);
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        resources.add(mat);
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture && !protectedTextures.has(value)) resources.add(value);
        }
      }
    }
  });
  resources.forEach(resource => {
    if (!protectedTextures.has(resource)) resource.dispose();
  });
}
