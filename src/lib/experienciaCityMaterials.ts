import * as THREE from 'three';

// Tileable microstructure shared by the city surfaces.
export function citySurface(kind: 'grass' | 'water' | 'stone', repeat: [number, number]) {
  const n = 256, canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d')!, image = ctx.createImageData(n, n);
  let seed = 7381;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const base = kind === 'grass' ? [75, 111, 48] : kind === 'water' ? [44, 133, 151] : [114, 117, 113];
  const heights = new Float32Array(n*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=x/n*Math.PI*2, v=y/n*Math.PI*2;
    const wave = Math.sin(u*5+Math.sin(v*3)*1.4)*0.45 + Math.cos(v*9+u*3)*0.28 + Math.sin(u*17-v*13)*0.15;
    const grain = rand()-0.5;
    const h = kind === 'water' ? wave : wave*0.32 + grain*0.9;
    heights[y*n+x] = h;
    const shade = h * (kind === 'water' ? 17 : 32);
    const i=(y*n+x)*4;
    image.data.set([base[0]+shade,base[1]+shade,base[2]+shade*0.8,255],i);
  }
  ctx.putImageData(image,0,0);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const normalData = new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const dx=heights[y*n+(x+1)%n]-heights[y*n+(x+n-1)%n];
    const dy=heights[((y+1)%n)*n+x]-heights[((y+n-1)%n)*n+x];
    const normal = new THREE.Vector3(-dx,-dy,1).normalize();
    normalData.set([(normal.x*.5+.5)*255,(normal.y*.5+.5)*255,(normal.z*.5+.5)*255,255],(y*n+x)*4);
  }
  const normal = new THREE.DataTexture(normalData,n,n,THREE.RGBAFormat);
  normal.needsUpdate = true; normal.generateMipmaps = true; normal.minFilter = THREE.LinearMipmapLinearFilter;
  for (const t of [map,normal]) { t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy=4; }
  return { map, normal };
}

export function cityLeafTextures() {
  const loader = new THREE.TextureLoader();
  const load = (name: string, color: boolean) => {
    const t=loader.load(`${import.meta.env.BASE_URL}assets/trees/${name}`);
    if (color) t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=4; return t;
  };
  return { leaves: [load('foliage-1.png',true),load('foliage-2.png',true)], bark: load('bark-color.jpg',true), barkNormal: load('bark-normal.jpg',false) };
}
