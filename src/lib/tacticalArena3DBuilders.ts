import * as THREE from 'three';
import { addFootballCorners, addFootballNet, addGrassBlades, addOutdoorSky, addTrainingFloodlights, addTrainingGround, createGrassPitch, createGrassRelief, createLandscapeTexture } from './tacticalPitchDetails';
import {
  FieldObjectKind,
  PlayerActionType,
  SPORT_FIELD_SPECS,
  SportFieldSpec,
  StadiumConfig,
  TacticalArenaProject,
  TacticalFieldObject,
  TacticalPlayer,
  TacticalSportId,
  TeamUniformConfig,
  fieldPercentToMeters,
} from './tacticalArenaUtils';

// Reusable scratch objects to prevent per-frame GC churn
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Generates crisp procedural pitch/court CanvasTexture with turf/hardwood patterns & regulation markings.
 */
export function createSportSurfaceTexture(
  spec: SportFieldSpec,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const padX = 96;
  const padY = 72;
  const fw = w - padX * 2;
  const fh = h - padY * 2;

  // Outer apron
  ctx.fillStyle =
    spec.surfaceType === 'hardwood'
      ? '#1d2738'
      : spec.surfaceType === 'clay'
      ? '#7c3219'
      : spec.surfaceType === 'turf'
      ? '#075985'
      : spec.surfaceType === 'synthetic'
      ? '#0f2942'
      : '#164521';
  ctx.fillRect(0, 0, w, h);

  // Inner playing area base
  ctx.fillStyle = spec.primaryFieldColor;
  ctx.fillRect(padX, padY, fw, fh);

  if (spec.surfaceType === 'grass') {
    const numStripes = 18;
    const sw = fw / numStripes;
    for (let i = 0; i < numStripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? spec.primaryFieldColor : spec.secondaryFieldColor;
      ctx.fillRect(padX + i * sw, padY, sw + 1, fh);
    }
    // Subtle cross-cut pattern
    const numH = 8;
    const sh = fh / numH;
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let j = 0; j < numH; j++) {
      if (j % 2 === 0) ctx.fillRect(padX, padY + j * sh, fw, sh);
    }
    // Fine organic turf speckle
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let n = 0; n < 3200; n++) {
      const rx = ((n * 7919) % w);
      const ry = ((n * 6271) % h);
      ctx.fillRect(rx, ry, 2, 2);
    }
  } else if (spec.surfaceType === 'hardwood') {
    // Hardwood planks
    const plankH = 16;
    for (let y = padY; y < padY + fh; y += plankH) {
      ctx.fillStyle = (Math.floor(y / plankH) % 2 === 0) ? '#c6884d' : '#b7793f';
      ctx.fillRect(padX, y, fw, plankH - 1);
      ctx.fillStyle = 'rgba(60,30,10,0.18)';
      ctx.fillRect(padX, y + plankH - 1, fw, 1);
    }
  }

  // Regulation Pitch / Court Lines
  ctx.strokeStyle = spec.lineColor;
  ctx.fillStyle = spec.lineColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(padX, padY, fw, fh);

  const cx = w / 2;
  const cy = h / 2;

  if (spec.id === 'futbol' || spec.id === 'futsal' || spec.id === 'hockey') {
    // Halfway line + center circle
    ctx.beginPath();
    ctx.moveTo(cx, padY);
    ctx.lineTo(cx, padY + fh);
    ctx.stroke();

    const circR = spec.id === 'futbol' ? fh * 0.135 : fh * 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, circR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    if (spec.id === 'futbol') {
      // Penalty boxes
      const penW = fw * (16.5 / spec.lengthM);
      const penH = fh * (40.32 / spec.widthM);
      const goalW = fw * (5.5 / spec.lengthM);
      const goalH = fh * (18.32 / spec.widthM);
      const penSpotOffset = fw * (11 / spec.lengthM);
      const arcR = fw * (9.15 / spec.lengthM);

      // Left box
      ctx.strokeRect(padX, cy - penH / 2, penW, penH);
      ctx.strokeRect(padX, cy - goalH / 2, goalW, goalH);
      ctx.beginPath();
      ctx.arc(padX + penSpotOffset, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(padX + penSpotOffset, cy, arcR, -0.64, 0.64);
      ctx.stroke();

      // Right box
      ctx.strokeRect(padX + fw - penW, cy - penH / 2, penW, penH);
      ctx.strokeRect(padX + fw - goalW, cy - goalH / 2, goalW, goalH);
      ctx.beginPath();
      ctx.arc(padX + fw - penSpotOffset, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(padX + fw - penSpotOffset, cy, arcR, Math.PI - 0.64, Math.PI + 0.64);
      ctx.stroke();

      // Corner arcs
      const cR = 24;
      [
        [padX, padY, 0, Math.PI / 2],
        [padX + fw, padY, Math.PI / 2, Math.PI],
        [padX + fw, padY + fh, Math.PI, Math.PI * 1.5],
        [padX, padY + fh, Math.PI * 1.5, Math.PI * 2],
      ].forEach(([ax, ay, a0, a1]) => {
        ctx.beginPath();
        ctx.arc(ax, ay, cR, a0, a1);
        ctx.stroke();
      });
    } else {
      // Semicircle shooting/penalty D for futsal / hockey
      const dR = fh * 0.34;
      ctx.beginPath();
      ctx.arc(padX, cy, dR, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(padX + fw, cy, dR, Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
    }
  } else if (spec.id === 'basquet') {
    // Center line & circle
    ctx.beginPath();
    ctx.moveTo(cx, padY);
    ctx.lineTo(cx, padY + fh);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, fh * 0.14, 0, Math.PI * 2);
    ctx.stroke();

    // Paint lanes & 3-point arcs
    const keyW = fw * 0.2;
    const keyH = fh * 0.34;
    ctx.fillStyle = 'rgba(29, 78, 216, 0.45)';
    ctx.fillRect(padX, cy - keyH / 2, keyW, keyH);
    ctx.strokeRect(padX, cy - keyH / 2, keyW, keyH);
    ctx.fillRect(padX + fw - keyW, cy - keyH / 2, keyW, keyH);
    ctx.strokeRect(padX + fw - keyW, cy - keyH / 2, keyW, keyH);

    const threeR = fh * 0.43;
    ctx.beginPath();
    ctx.arc(padX + fw * 0.055, cy, threeR, -Math.PI / 2.2, Math.PI / 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + fw * 0.945, cy, threeR, Math.PI - Math.PI / 2.2, Math.PI + Math.PI / 2.2);
    ctx.stroke();
  } else if (spec.id === 'handball') {
    ctx.beginPath();
    ctx.moveTo(cx, padY);
    ctx.lineTo(cx, padY + fh);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX, cy, fh * 0.32, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + fw, cy, fh * 0.32, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.arc(padX, cy, fh * 0.46, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + fw, cy, fh * 0.46, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (spec.id === 'voley') {
    ctx.beginPath();
    ctx.moveTo(cx, padY);
    ctx.lineTo(cx, padY + fh);
    ctx.stroke();
    const attX = fw * (3 / 18);
    ctx.beginPath();
    ctx.moveTo(cx - attX, padY);
    ctx.lineTo(cx - attX, padY + fh);
    ctx.moveTo(cx + attX, padY);
    ctx.lineTo(cx + attX, padY + fh);
    ctx.stroke();
  } else if (spec.id === 'rugby') {
    [0.08, 0.22, 0.4, 0.5, 0.6, 0.78, 0.92].forEach((r, idx) => {
      ctx.setLineDash(idx === 2 || idx === 4 ? [16, 14] : []);
      ctx.beginPath();
      ctx.moveTo(padX + fw * r, padY);
      ctx.lineTo(padX + fw * r, padY + fh);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  } else if (spec.id === 'tenis') {
    const innerPadY = fh * 0.125;
    ctx.strokeRect(padX, padY + innerPadY, fw, fh - innerPadY * 2);
    ctx.beginPath();
    ctx.moveTo(cx, padY);
    ctx.lineTo(cx, padY + fh);
    ctx.moveTo(padX + fw * 0.23, padY + innerPadY);
    ctx.lineTo(padX + fw * 0.23, padY + fh - innerPadY);
    ctx.moveTo(padX + fw * 0.77, padY + innerPadY);
    ctx.lineTo(padX + fw * 0.77, padY + fh - innerPadY);
    ctx.moveTo(padX + fw * 0.23, cy);
    ctx.lineTo(padX + fw * 0.77, cy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 4);
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGoalNetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.lineWidth = 2;
  const step = 16;
  for (let i = 0; i <= 128; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPerimeterBannerTexture(
  clubName: string,
  initials: string,
  accentColor: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, 1024, 128);

  // Top & bottom modern accent trim
  ctx.fillStyle = accentColor || '#C83246';
  ctx.fillRect(0, 0, 1024, 6);
  ctx.fillRect(0, 122, 1024, 6);

  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SPORTPRO', 36, 66);

  ctx.fillStyle = accentColor || '#C83246';
  ctx.fillRect(350, 28, 8, 72);

  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`${initials} · ${clubName.toUpperCase()}`, 388, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createScoreboardTexture(
  clubName: string,
  initials: string,
  stadiumName: string,
  accentColor: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(1, '#121826');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = accentColor || '#C83246';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 484);

  // SP giant emblem
  ctx.font = '900 italic 170px system-ui, sans-serif';
  ctx.fillStyle = accentColor || '#C83246';
  ctx.textAlign = 'center';
  ctx.fillText('SP', 512, 235);

  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(stadiumName.toUpperCase(), 512, 330);

  ctx.font = '600 28px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`${initials} · ${clubName} · TACTICAL ARENA 3D`, 512, 395);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createJerseyNumberTexture(
  numberStr: string,
  shirtColor: string,
  trimColor: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Base jersey color
  ctx.fillStyle = shirtColor;
  ctx.fillRect(0, 0, 512, 512);

  // Side panels and a fine knit retain the team's chosen shirt color.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  for (const x of [0, 240, 496]) ctx.fillRect(x, 30, 16, 460);
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let y = 32; y < 490; y += 4) ctx.fillRect(0, y, 512, 1);

  // Subtle fabric fold / shadow gradient from shoulders to waist
  const shadeGrad = ctx.createLinearGradient(0, 0, 0, 512);
  shadeGrad.addColorStop(0, 'rgba(255,255,255,0.14)');
  shadeGrad.addColorStop(0.55, 'rgba(0,0,0,0.02)');
  shadeGrad.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Collar & bottom hem trim
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, 0, 512, 30);
  ctx.fillRect(0, 490, 512, 22);

  // LatheGeometry with phiStart = -PI/2 maps u increasing right-to-left when viewed externally,
  // so we mirror X around each text anchor to render numbers crisp and left-to-right.
  const drawMirroredNumber = (cx: number, cy: number, fontPx: number, strokePx: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(-1, 1);
    ctx.font = `900 ${fontPx}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = strokePx;
    ctx.strokeText(numberStr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(numberStr, 0, 0);
    ctx.restore();
  };

  // Front chest number (u = 0.25 -> x = 128) & Back large number (u = 0.75 -> x = 384)
  drawMirroredNumber(128, 252, 84, 7);
  drawMirroredNumber(384, 245, 162, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShortsFabricTexture(shortsColor: string, trimColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = shortsColor;
  ctx.fillRect(0, 0, 256, 256);

  // Side sporty stripe (u = 0 / 0.5 -> x = 0, 128)
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, 0, 10, 256);
  ctx.fillRect(122, 0, 12, 256);
  ctx.fillRect(246, 0, 10, 256);

  // Soft fabric crease shadows
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0.16)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSocksTexture(socksColor: string, trimColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = socksColor;
  ctx.fillRect(0, 0, 128, 128);
  // Top ribbed cuff bands
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, 6, 128, 10);
  ctx.fillRect(0, 22, 128, 5);
  // Subtle ribbing
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = 0; y < 128; y += 6) {
    ctx.fillRect(0, y, 128, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCleatTexture(accentColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  // Dynamic side panels & sole trim
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(20, 90);
  ctx.lineTo(190, 40);
  ctx.lineTo(220, 70);
  ctx.lineTo(60, 110);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 104, 256, 24);
  ctx.fillRect(72, 16, 86, 22); // laces area
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAthleteFaceTexture(skinHex: string, hairHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle facial warmth & cheek/jaw shading
  const faceX = 128; // u = 0.25 (+Z front on phiStart = -PI/2)
  const cheekGrad = ctx.createRadialGradient(faceX, 134, 18, faceX, 134, 96);
  cheekGrad.addColorStop(0, 'rgba(255,215,195,0.22)');
  cheekGrad.addColorStop(0.7, 'rgba(0,0,0,0.03)');
  cheekGrad.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = cheekGrad;
  ctx.fillRect(faceX - 110, 20, 220, 220);

  // Back of head / nape hair fade (x = 384)
  ctx.fillStyle = hairHex;
  ctx.fillRect(240, 0, 272, 150);
  ctx.fillRect(0, 0, 52, 130);

  // Eyebrows
  ctx.strokeStyle = hairHex;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(faceX - 38, 104);
  ctx.quadraticCurveTo(faceX - 24, 98, faceX - 10, 104);
  ctx.moveTo(faceX + 10, 104);
  ctx.quadraticCurveTo(faceX + 24, 98, faceX + 38, 104);
  ctx.stroke();

  // Eyes (natural athletic gaze)
  [-24, 24].forEach((ox) => {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(faceX + ox, 118, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2f2f';
    ctx.beginPath();
    ctx.arc(faceX + ox, 118, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(faceX + ox, 118, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Subtle nose bridge shadow
  ctx.fillStyle = 'rgba(120, 65, 45, 0.28)';
  ctx.beginPath();
  ctx.ellipse(faceX, 142, 7, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Natural athletic mouth / lips
  ctx.strokeStyle = 'rgba(135, 68, 56, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(faceX - 15, 174);
  ctx.quadraticCurveTo(faceX, 178, faceX + 15, 174);
  ctx.stroke();

  // Subtle jaw / stubble contour
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.beginPath();
  ctx.ellipse(faceX, 198, 42, 24, 0, 0, Math.PI);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlayerLabelSprite(
  numberStr: string,
  nameStr: string,
  badgeColor: string
): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 84;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 84);

  ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 296, 60, 12);
  ctx.fill();

  ctx.strokeStyle = badgeColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(18, 18, 52, 48, 8);
  ctx.fill();

  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberStr, 44, 43);

  ctx.font = '700 23px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f1f5f9';
  const cleanName = nameStr.length > 15 ? nameStr.slice(0, 14) + '…' : nameStr;
  ctx.fillText(cleanName, 82, 43);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.3, 0.62, 1);
  sprite.position.set(0, 2.38, 0);
  sprite.renderOrder = 20;
  return sprite;
}

export interface ArticulatedPlayerRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftHipPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightHipPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  leftShoulderPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  selectionRing: THREE.Mesh;
  influenceRing: THREE.Mesh;
  labelSprite: THREE.Sprite;
  jerseyMaterial: THREE.MeshStandardMaterial;
}

const SKIN_TONES = ['#e2ad8d', '#d49a74', '#c18259', '#995f3c', '#f0bfa0'];
const HAIR_TONES = ['#4a3121', '#231915', '#7b5332', '#171515', '#614126'];

/**
 * Builds a high-detail sculpted anatomical 3D football athlete rig (~1.84m tall, grounded at y = 0).
 * Uses LatheGeometry musculature, spherical joint caps, tailored shorts, ribbed socks, cleats, and textured face/hair.
 */
export function createArticulatedPlayerRig(
  player: TacticalPlayer,
  teamUniform: TeamUniformConfig,
  shadowTexture: THREE.CanvasTexture
): ArticulatedPlayerRig {
  const root = new THREE.Group();
  root.userData = { entityType: 'player', entityId: player.id };

  const numSeed = Number.parseInt(player.number, 10) || 7;
  const isGK = player.lineGroup === 'Arquero';
  const jerseyColor =
    player.colorOverride ||
    (player.team === 'neutral' ? '#C68A32' : isGK ? teamUniform.gkColor : teamUniform.primaryColor);
  const trimColor = teamUniform.secondaryColor || '#ffffff';
  const shortsColor = player.team === 'neutral' ? '#0f172a' : teamUniform.shortsColor;
  const socksColor = player.team === 'neutral' ? '#C68A32' : isGK ? teamUniform.gkColor : teamUniform.socksColor;
  const skinColor = SKIN_TONES[numSeed % SKIN_TONES.length];
  const hairColor = HAIR_TONES[(numSeed * 3) % HAIR_TONES.length];

  // Contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  // Tactical Selection Ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: player.team === 'A' ? '#ffffff' : player.team === 'B' ? '#C83246' : '#C68A32',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const selectionRing = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.7, 32), ringMat);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  root.add(selectionRing);

  // Tactical Influence Zone Ring
  const infMat = new THREE.MeshBasicMaterial({
    color: jerseyColor,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const influenceRing = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), infMat);
  influenceRing.rotation.x = -Math.PI / 2;
  influenceRing.position.y = 0.025;
  influenceRing.visible = false;
  root.add(influenceRing);

  // Rich PBR Materials & Textures
  const jerseyTex = createJerseyNumberTexture(player.number, jerseyColor, trimColor);
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.65,
    metalness: 0.04,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: jerseyColor,
    roughness: 0.64,
    metalness: 0.04,
  });
  const shortsTex = createShortsFabricTexture(shortsColor, jerseyColor);
  const shortsMat = new THREE.MeshStandardMaterial({
    map: shortsTex,
    roughness: 0.72,
    metalness: 0.02,
  });
  const socksTex = createSocksTexture(socksColor, trimColor);
  const socksMat = new THREE.MeshStandardMaterial({
    map: socksTex,
    roughness: 0.78,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.56,
    metalness: 0.02,
  });
  const faceTex = createAthleteFaceTexture(skinColor, hairColor);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.54,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.86,
  });
  const cleatTex = createCleatTexture(jerseyColor);
  const cleatMat = new THREE.MeshStandardMaterial({
    map: cleatTex,
    roughness: 0.36,
    metalness: 0.15,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.6,
  });

  // Pelvis center at y = 0.96m (natural athletic leg-to-torso ratio)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  // Sculpted Shorts Pelvis Waistband + Hip Bowl
  const pelvisGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.09),
      new THREE.Vector2(0.145, -0.07),
      new THREE.Vector2(0.175, 0.0),
      new THREE.Vector2(0.162, 0.10),
    ],
    18,
    -Math.PI / 2,
    Math.PI * 2
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeom, shortsMat);
  pelvisMesh.scale.set(1.08, 1, 0.78);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Shared Anatomical Leg Geometries (grounded cleanly at y = 0)
  const shortsLegGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.108, -0.25),
      new THREE.Vector2(0.106, -0.14),
      new THREE.Vector2(0.102, 0.0),
      new THREE.Vector2(0.0, 0.03),
    ],
    16,
    -Math.PI / 2,
    Math.PI * 2
  );
  const thighGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.064, -0.42), // knee top
      new THREE.Vector2(0.078, -0.31), // vastus medialis sweep
      new THREE.Vector2(0.089, -0.18), // muscular quad peak
      new THREE.Vector2(0.094, -0.04),
    ],
    16
  );
  const calfBareGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.060, -0.10),
      new THREE.Vector2(0.063, -0.02),
      new THREE.Vector2(0.056, 0.0),
    ],
    14
  );
  const sockGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.046, -0.40), // ankle
      new THREE.Vector2(0.052, -0.32), // Achilles
      new THREE.Vector2(0.069, -0.20), // gastrocnemius calf muscle
      new THREE.Vector2(0.066, -0.08), // sock cuff top
    ],
    16
  );

  const makeLeg = (sideSign: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(sideSign * 0.102, -0.02, 0);
    pelvis.add(hipPivot);

    // Tailored loose shorts leg
    const shortsLeg = new THREE.Mesh(shortsLegGeom, shortsMat);
    shortsLeg.scale.set(1, 1, 1.04);
    shortsLeg.castShadow = true;
    hipPivot.add(shortsLeg);

    // Muscular Thigh protruding from shorts
    const thigh = new THREE.Mesh(thighGeom, skinMat);
    thigh.scale.set(0.96, 1, 1.06);
    thigh.castShadow = true;
    hipPivot.add(thigh);

    // Knee Pivot + Rounded Patella Joint Sphere (prevents cracks on 100° flexion)
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    hipPivot.add(kneePivot);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.063, 12, 10), skinMat);
    kneeCap.castShadow = true;
    kneePivot.add(kneeCap);

    // Upper bare knee-shin transition + high ribbed football sock
    const bareKnee = new THREE.Mesh(calfBareGeom, skinMat);
    bareKnee.castShadow = true;
    kneePivot.add(bareKnee);

    const sock = new THREE.Mesh(sockGeom, socksMat);
    sock.castShadow = true;
    kneePivot.add(sock);

    // Ankle Pivot + Sculpted Football Cleat (sole rests flush at y = -0.94 from pelvis)
    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.42, 0);
    kneePivot.add(anklePivot);

    const ankleJoint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), socksMat);
    anklePivot.add(ankleJoint);

    const cleatGroup = new THREE.Group();
    // Heel & midfoot body
    const bootBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 6, 10), cleatMat);
    bootBody.rotation.x = Math.PI / 2;
    bootBody.scale.set(1.04, 1, 0.78);
    bootBody.position.set(0, -0.042, 0.055);
    bootBody.castShadow = true;
    // Toe box taper
    const toeBox = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), cleatMat);
    toeBox.scale.set(0.98, 0.62, 1.35);
    toeBox.position.set(0, -0.052, 0.125);
    toeBox.castShadow = true;
    // Dark cleat studs strip
    const solePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.092, 0.018, 0.24),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 })
    );
    solePlate.position.set(0, -0.082, 0.062);

    cleatGroup.add(bootBody, toeBox, solePlate);
    anklePivot.add(cleatGroup);

    return { hipPivot, kneePivot, anklePivot };
  };

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Torso Pivot (Anatomical V-Taper Athletic Jersey)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.07, 0);
  pelvis.add(torsoPivot);

  const torsoGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.155, 0.02), // tucked waist
      new THREE.Vector2(0.168, 0.14), // abs / obliques
      new THREE.Vector2(0.205, 0.31), // ribcage
      new THREE.Vector2(0.222, 0.43), // broad chest / lats
      new THREE.Vector2(0.192, 0.50), // trapezius / shoulder slope
      new THREE.Vector2(0.095, 0.54), // collar opening
    ],
    22,
    -Math.PI / 2,
    Math.PI * 2
  );
  const torsoMesh = new THREE.Mesh(torsoGeom, jerseyMat);
  torsoMesh.scale.set(1.16, 1, 0.74);
  torsoMesh.castShadow = true;
  torsoPivot.add(torsoMesh);

  // Ribbed Collar Ring
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.02, 8, 18), collarMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.scale.set(1.12, 0.92, 1);
  collarRing.position.set(0, 0.535, 0.01);
  torsoPivot.add(collarRing);

  // Sculpted Neck, Jawed Head, Nose, Ears & Layered Hair
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.54, 0.01);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.11, 12), skinMat);
  neck.position.set(0, 0.045, 0);
  neck.rotation.x = 0.08;
  headPivot.add(neck);

  // Sculpted cranial + jaw profile via LatheGeometry (chin taper -> cheekbones -> cranium)
  const headGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.075), // chin bottom
      new THREE.Vector2(0.078, 0.105), // jawline
      new THREE.Vector2(0.118, 0.165), // cheeks
      new THREE.Vector2(0.126, 0.225), // brow / temples
      new THREE.Vector2(0.115, 0.285), // upper forehead
      new THREE.Vector2(0.068, 0.325), // crown
      new THREE.Vector2(0.0, 0.335),
    ],
    22,
    -Math.PI / 2,
    Math.PI * 2
  );
  const headMesh = new THREE.Mesh(headGeom, faceMat);
  headMesh.scale.set(0.95, 1, 1.08);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // Subtle nose bridge (+Z) + Ears (±X) for realistic 3/4 & side profile
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.058, 6), skinMat);
  nose.rotation.x = Math.PI * 0.34;
  nose.position.set(0, 0.185, 0.132);
  headPivot.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), skinMat);
    ear.scale.set(0.45, 1.15, 0.75);
    ear.position.set(side * 0.118, 0.195, -0.005);
    headPivot.add(ear);
  });

  // Layered 3D Athletic Hair (top volume + textured front wave + side/back fade)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.129, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(0.97, 0.94, 1.1);
  hairCap.position.set(0, 0.225, -0.015);
  hairCap.rotation.x = -0.24;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  const hairFront = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), hairMat);
  hairFront.scale.set(0.095, 0.035, 0.065);
  hairFront.position.set(0, 0.295, 0.055);
  hairFront.rotation.x = -0.22;
  headPivot.add(hairFront);

  // Anatomical Arms with Rounded Deltoid Caps, Sleeve Cuff, Muscular Forearm & Clenched Fist
  const sleeveGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.068, -0.17),
      new THREE.Vector2(0.072, -0.08),
      new THREE.Vector2(0.078, 0.0),
      new THREE.Vector2(0.0, 0.04),
    ],
    14
  );
  const upperArmGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.046, -0.29),
      new THREE.Vector2(0.056, -0.21),
      new THREE.Vector2(0.058, -0.14),
    ],
    12
  );
  const forearmGeom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.033, -0.24), // wrist
      new THREE.Vector2(0.044, -0.12), // brachioradialis muscle
      new THREE.Vector2(0.047, -0.01), // elbow
    ],
    12
  );

  const makeArm = (sideSign: number) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sideSign * 0.265, 0.455, 0);
    torsoPivot.add(shoulderPivot);

    // Deltoid sleeve cap
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), sleeveMat);
    shoulderCap.castShadow = true;
    shoulderPivot.add(shoulderCap);

    const sleeve = new THREE.Mesh(sleeveGeom, sleeveMat);
    sleeve.castShadow = true;
    shoulderPivot.add(sleeve);

    const upperArm = new THREE.Mesh(upperArmGeom, skinMat);
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.29, 0);
    shoulderPivot.add(elbowPivot);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
    elbowPivot.add(elbowCap);

    const forearm = new THREE.Mesh(forearmGeom, skinMat);
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    // Sculpted Athletic Hand / Fist
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.255, 0.008);
    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.035, 4, 8), skinMat);
    palm.castShadow = true;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.025, 4, 6), skinMat);
    thumb.position.set(-sideSign * 0.022, 0.005, 0.024);
    thumb.rotation.x = 0.4;
    handGroup.add(palm, thumb);
    elbowPivot.add(handGroup);

    return { shoulderPivot, elbowPivot };
  };

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Floating Label Sprite
  const badgeColor =
    player.team === 'A' ? '#2563eb' : player.team === 'B' ? '#dc2626' : '#ca8a04';
  const labelSprite = createPlayerLabelSprite(player.number, player.name, badgeColor);
  root.add(labelSprite);

  const scale = player.heightScale || 1;
  root.scale.setScalar(scale);

  return {
    root,
    pelvis,
    torsoPivot,
    headPivot,
    leftHipPivot: leftLeg.hipPivot,
    leftKneePivot: leftLeg.kneePivot,
    leftAnklePivot: leftLeg.anklePivot,
    rightHipPivot: rightLeg.hipPivot,
    rightKneePivot: rightLeg.kneePivot,
    rightAnklePivot: rightLeg.anklePivot,
    leftShoulderPivot: leftArm.shoulderPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightShoulderPivot: rightArm.shoulderPivot,
    rightElbowPivot: rightArm.elbowPivot,
    selectionRing,
    influenceRing,
    labelSprite,
    jerseyMaterial: jerseyMat,
  };
}

/**
 * Animates articulated player rig joints deterministically based on action + stride phase + speed.
 */
export function applyPlayerPose(
  rig: ArticulatedPlayerRig,
  action: PlayerActionType,
  movePhase: number,
  speedMps: number,
  clockSec: number
): void {
  const s = Math.sin(movePhase);
  const c = Math.cos(movePhase);
  const absS = Math.abs(s);

  // Reset base transforms
  rig.pelvis.position.set(0, 0.95, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.torsoPivot.rotation.set(0, 0, 0);
  rig.headPivot.rotation.set(0, 0, 0);
  rig.leftShoulderPivot.rotation.set(0, 0, 0);
  rig.rightShoulderPivot.rotation.set(0, 0, 0);
  rig.leftAnklePivot.rotation.set(0, 0, 0);
  rig.rightAnklePivot.rotation.set(0, 0, 0);

  if (action === 'saltar') {
    const jumpPulse = Math.max(0, Math.sin(clockSec * 5.2));
    rig.pelvis.position.y = 0.95 + jumpPulse * 0.72;
    rig.torsoPivot.rotation.x = -0.08;
    rig.leftHipPivot.rotation.x = -0.58 * jumpPulse;
    rig.leftKneePivot.rotation.x = 0.98 * jumpPulse;
    rig.rightHipPivot.rotation.x = -0.35 * jumpPulse;
    rig.rightKneePivot.rotation.x = 0.78 * jumpPulse;
    rig.leftAnklePivot.rotation.x = 0.35 * jumpPulse;
    rig.rightAnklePivot.rotation.x = 0.35 * jumpPulse;
    rig.leftShoulderPivot.rotation.x = -2.25 * jumpPulse;
    rig.rightShoulderPivot.rotation.x = -2.25 * jumpPulse;
    rig.leftElbowPivot.rotation.x = -0.55;
    rig.rightElbowPivot.rotation.x = -0.55;
    return;
  }

  if (action === 'patear' || action === 'pasar') {
    const kickWave = Math.sin(clockSec * 6.5);
    const follow = action === 'patear' ? 1.18 : 0.78;
    rig.pelvis.position.y = 0.91;
    rig.torsoPivot.rotation.x = 0.18;
    rig.torsoPivot.rotation.y = -0.28 * kickWave;
    rig.headPivot.rotation.x = -0.12;
    // Plant leg
    rig.leftHipPivot.rotation.x = -0.24;
    rig.leftKneePivot.rotation.x = 0.34;
    // Kicking leg
    rig.rightHipPivot.rotation.x = -follow * Math.max(-0.52, kickWave);
    rig.rightKneePivot.rotation.x = kickWave < 0 ? 0.95 : 0.16;
    rig.rightAnklePivot.rotation.x = 0.42;
    // Dynamic counter arms
    rig.leftShoulderPivot.rotation.x = -0.78;
    rig.leftShoulderPivot.rotation.z = 0.52;
    rig.rightShoulderPivot.rotation.x = 0.48;
    rig.rightShoulderPivot.rotation.z = -0.38;
    rig.leftElbowPivot.rotation.x = -0.85;
    rig.rightElbowPivot.rotation.x = -0.72;
    return;
  }

  if (action === 'marcar') {
    rig.pelvis.position.y = 0.82 + absS * 0.03;
    rig.torsoPivot.rotation.x = 0.28;
    rig.headPivot.rotation.x = -0.18;
    rig.leftHipPivot.rotation.x = -0.48 + s * 0.25;
    rig.leftKneePivot.rotation.x = 0.78;
    rig.rightHipPivot.rotation.x = -0.48 - s * 0.25;
    rig.rightKneePivot.rotation.x = 0.78;
    rig.leftShoulderPivot.rotation.z = 0.58;
    rig.rightShoulderPivot.rotation.z = -0.58;
    rig.leftElbowPivot.rotation.x = -1.15;
    rig.rightElbowPivot.rotation.x = -1.15;
    return;
  }

  if (speedMps > 0.25 || ['caminar', 'correr', 'esprintar', 'conducir', 'desmarcarse'].includes(action)) {
    const isSprint = action === 'esprintar' || speedMps > 5.8;
    const isRun = isSprint || action === 'correr' || action === 'desmarcarse' || speedMps > 2.4;
    const strideAmp = isSprint ? 0.94 : isRun ? 0.76 : 0.42;
    const kneeAmp = isSprint ? 1.28 : isRun ? 1.02 : 0.46;
    const armAmp = isSprint ? 0.98 : isRun ? 0.78 : 0.36;

    // Athletic forward sprint lean + counter-stabilized gaze + crisp knee-drive
    rig.pelvis.position.y = 0.91 + absS * (isRun ? 0.08 : 0.035);
    rig.torsoPivot.rotation.x = isSprint ? 0.28 : isRun ? 0.2 : 0.07;
    rig.torsoPivot.rotation.y = s * 0.14;
    rig.headPivot.rotation.x = isSprint ? -0.2 : isRun ? -0.14 : -0.05;

    rig.leftHipPivot.rotation.x = s * strideAmp;
    rig.rightHipPivot.rotation.x = -s * strideAmp;
    rig.leftKneePivot.rotation.x = Math.max(0.12, -c * kneeAmp + 0.36);
    rig.rightKneePivot.rotation.x = Math.max(0.12, c * kneeAmp + 0.36);
    rig.leftAnklePivot.rotation.x = Math.max(-0.25, c * 0.32);
    rig.rightAnklePivot.rotation.x = Math.max(-0.25, -c * 0.32);

    rig.leftShoulderPivot.rotation.x = -s * armAmp;
    rig.rightShoulderPivot.rotation.x = s * armAmp;
    rig.leftShoulderPivot.rotation.z = 0.18;
    rig.rightShoulderPivot.rotation.z = -0.18;
    rig.leftElbowPivot.rotation.x = isRun ? -1.35 : -0.5;
    rig.rightElbowPivot.rotation.x = isRun ? -1.35 : -0.5;
    return;
  }

  // Quieto / Recibir / Girar athletic ready stance
  const breath = Math.sin(clockSec * 2.4) * 0.014;
  rig.pelvis.position.y = 0.93 + breath;
  rig.torsoPivot.rotation.x = 0.08;
  rig.torsoPivot.rotation.y = action === 'girar' ? Math.sin(clockSec * 3.5) * 0.45 : 0;
  rig.headPivot.rotation.x = -0.05;
  rig.leftHipPivot.rotation.x = -0.1;
  rig.rightHipPivot.rotation.x = 0.08;
  rig.leftKneePivot.rotation.x = 0.18;
  rig.rightKneePivot.rotation.x = 0.14;
  rig.leftShoulderPivot.rotation.z = 0.16;
  rig.rightShoulderPivot.rotation.z = -0.16;
  rig.leftShoulderPivot.rotation.x = -0.12;
  rig.rightShoulderPivot.rotation.x = -0.12;
  rig.leftElbowPivot.rotation.x = -0.55;
  rig.rightElbowPivot.rotation.x = -0.55;
}

/**
 * Creates a composite 3D ball with sport-accurate pattern & contact shadow.
 */
export function create3DBallMesh(
  id: string,
  spec: SportFieldSpec,
  color: string,
  shadowTexture: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  group.userData = { entityType: 'ball', entityId: id };

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const baseFill =
    spec.ballKind === 'basketball'
      ? '#d96b1f'
      : spec.ballKind === 'tennis'
      ? '#a3e635'
      : color || '#f8fafc';
  ctx.fillStyle = baseFill;
  ctx.fillRect(0, 0, 512, 256);

  if (spec.ballKind === 'soccer') {
    const drawPentagon = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#0f172a';
    const cols = 6;
    const rows = 3;
    for (let r = 0; r <= rows; r++) {
      const cy = (r + 0.25) * (256 / rows);
      const offsetX = r % 2 === 0 ? 0 : 512 / (cols * 2);
      for (let col = -1; col <= cols; col++) {
        const cx = col * (512 / cols) + offsetX;
        drawPentagon(cx, cy, 20);
        // Subtle hexagonal panel seam lines
        ctx.beginPath();
        ctx.arc(cx, cy, 36, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (spec.ballKind === 'basketball') {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(512, 128);
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 256);
    ctx.stroke();
  } else if (spec.ballKind === 'volleyball') {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 512, 76);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 180, 512, 76);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geom =
    spec.ballKind === 'rugby'
      ? new THREE.SphereGeometry(spec.ballRadiusM, 20, 16)
      : new THREE.SphereGeometry(spec.ballRadiusM, 24, 18);
  if (spec.ballKind === 'rugby') geom.scale(1.4, 0.9, 0.9);

  const mesh = new THREE.Mesh(
    geom,
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.08 })
  );
  mesh.castShadow = true;
  mesh.name = 'ballSphere';
  group.add(mesh);

  // Invisible hit-proxy so selecting/dragging a 1:1 regulation ball from stadium camera stays effortless
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(0.28, spec.ballRadiusM * 2.4), 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitProxy.position.y = Math.max(0.22, spec.ballRadiusM);
  hitProxy.name = 'ballHitProxy';
  group.add(hitProxy);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.ballRadiusM * 3.8, spec.ballRadiusM * 3.8),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.62, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.name = 'ballShadow';
  group.add(shadow);

  return group;
}

/**
 * Builds composite multi-part 3D training / tactical equipment grounded at y = 0.
 */
export function createFieldObjectMesh(
  obj: TacticalFieldObject,
  goalNetTexture: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  group.userData = { entityType: 'object', entityId: obj.id };
  const matPrimary = new THREE.MeshStandardMaterial({ color: obj.color || '#f97316', roughness: 0.48, metalness: 0.1 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 });
  const matWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.15 });

  const kind: FieldObjectKind = obj.kind;
  if (kind === 'cono') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), matPrimary);
    base.position.y = 0.025;
    base.castShadow = true;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 14), matPrimary);
    cone.position.y = 0.28;
    cone.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.11, 14), matWhite);
    stripe.position.y = 0.32;
    group.add(base, cone, stripe);
  } else if (kind === 'valla') {
    const footL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.44), matDark);
    footL.position.set(-0.55, 0.02, 0);
    const footR = footL.clone();
    footR.position.x = 0.55;
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 8), matPrimary);
    postL.position.set(-0.55, 0.26, 0);
    postL.castShadow = true;
    const postR = postL.clone();
    postR.position.x = 0.55;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.18, 10), matWhite);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.52;
    bar.castShadow = true;
    group.add(footL, footR, postL, postR, bar);
  } else if (kind === 'escalera') {
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 4.2), matDark);
    railL.position.set(-0.26, 0.015, 0);
    const railR = railL.clone();
    railR.position.x = 0.26;
    group.add(railL, railR);
    for (let i = -3; i <= 3; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.06), matPrimary);
      rung.position.set(0, 0.02, i * 0.58);
      group.add(rung);
    }
  } else if (kind === 'aro') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 24), matPrimary);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    ring.castShadow = true;
    group.add(ring);
  } else if (kind === 'pica') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 14), matDark);
    base.position.y = 0.05;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.68, 10), matPrimary);
    pole.position.y = 0.88;
    pole.castShadow = true;
    group.add(base, pole);
  } else if (kind === 'dummy' || kind === 'maniqui') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.08, 16), matDark);
    base.position.y = 0.04;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), matDark);
    stem.position.y = 0.42;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.16), matPrimary);
    torso.position.y = 1.12;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), matPrimary);
    head.position.y = 1.62;
    head.castShadow = true;
    group.add(base, stem, torso, head);
  } else if (kind === 'barrera') {
    const sled = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.09, 0.55), matDark);
    sled.position.y = 0.045;
    group.add(sled);
    for (let i = 0; i < 4; i++) {
      const ox = -0.82 + i * 0.55;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.38, 0.15), matPrimary);
      body.position.set(ox, 0.76, 0);
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), matPrimary);
      head.position.set(ox, 1.6, 0);
      head.castShadow = true;
      group.add(body, head);
    }
  } else if (kind === 'porteria' || kind === 'miniporteria') {
    const isMini = kind === 'miniporteria';
    const gw = isMini ? 1.8 : 7.32;
    const gh = isMini ? 1.15 : 2.44;
    const gd = isMini ? 0.9 : 2.0;
    const r = isMini ? 0.035 : 0.065;

    const postL = new THREE.Mesh(new THREE.CylinderGeometry(r, r, gh, 10), matWhite);
    postL.position.set(-gw / 2, gh / 2, 0);
    postL.castShadow = true;
    const postR = postL.clone();
    postR.position.x = gw / 2;

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, gw + r * 2, 10), matWhite);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, gh, 0);
    crossbar.castShadow = true;

    // Ground back frame & stanchions
    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, gw, 8), matWhite);
    backBar.rotation.z = Math.PI / 2;
    backBar.position.set(0, r, -gd);

    const netMat = new THREE.MeshBasicMaterial({
      map: goalNetTexture,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), netMat);
    backNet.position.set(0, gh / 2, -gd * 0.92);
    const topNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), netMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(0, gh, -gd / 2);

    group.add(postL, postR, crossbar, backBar, backNet, topNet);
  }

  group.scale.setScalar(obj.scale || 1);
  group.rotation.y = (obj.rotationDeg * Math.PI) / 180;
  return group;
}

/**
 * Builds goalposts / hoops / nets cleanly on both ends of the active sport pitch.
 */
function buildSportGoalsAndEquipment(
  parent: THREE.Group,
  spec: SportFieldSpec,
  goalNetTexture: THREE.CanvasTexture
): void {
  const halfL = spec.lengthM / 2;
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.25 });
  const netMat = new THREE.MeshBasicMaterial({
    map: goalNetTexture,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  if (spec.id === 'futbol' || spec.id === 'futsal' || spec.id === 'handball' || spec.id === 'hockey') {
    const gw = spec.id === 'futbol' ? 7.32 : spec.id === 'hockey' ? 3.66 : 3.0;
    const gh = spec.id === 'futbol' ? 2.44 : spec.id === 'hockey' ? 2.14 : 2.0;
    const gd = spec.id === 'futbol' ? 2.2 : 1.25;
    const r = spec.id === 'futbol' ? 0.08 : 0.055;

    [-1, 1].forEach((side) => {
      const g = new THREE.Group();
      g.position.set(side * halfL, 0, 0);
      g.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

      const pL = new THREE.Mesh(new THREE.CylinderGeometry(r, r, gh, 12), whiteMat);
      pL.position.set(-gw / 2, gh / 2, 0);
      pL.castShadow = true;
      const pR = pL.clone();
      pR.position.x = gw / 2;

      const cross = new THREE.Mesh(new THREE.CylinderGeometry(r, r, gw + r * 2, 12), whiteMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, gh, 0);
      cross.castShadow = true;

      const backBottom = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, gw, 8), whiteMat);
      backBottom.rotation.z = Math.PI / 2;
      backBottom.position.set(0, r, -gd);

      const sideArmL = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, gd, 8), whiteMat);
      sideArmL.rotation.x = Math.PI / 2;
      sideArmL.position.set(-gw / 2, r, -gd / 2);
      const sideArmR = sideArmL.clone();
      sideArmR.position.x = gw / 2;

      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), netMat);
      backNet.position.set(0, gh / 2, -gd);
      const topNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), netMat);
      topNet.rotation.x = Math.PI / 2;
      topNet.position.set(0, gh, -gd / 2);
      const sideNetL = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh), netMat);
      sideNetL.rotation.y = Math.PI / 2;
      sideNetL.position.set(-gw / 2, gh / 2, -gd / 2);
      const sideNetR = sideNetL.clone();
      sideNetR.position.x = gw / 2;

      g.add(pL, pR, cross, backBottom, sideArmL, sideArmR);
      if (spec.id === 'futbol') addFootballNet(g, gw, gh, gd);
      else g.add(backNet, topNet, sideNetL, sideNetR);
      parent.add(g);
    });
  } else if (spec.id === 'basquet') {
    const rimMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35, metalness: 0.4 });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.45, roughness: 0.1 });

    [-1, 1].forEach((side) => {
      const hoop = new THREE.Group();
      hoop.position.set(side * (halfL + 1.1), 0, 0);
      hoop.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;

      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.3, 0.32), poleMat);
      stanchion.position.set(0, 1.65, -0.5);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.8), poleMat);
      arm.position.set(0, 3.25, 0.35);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 0.06), glassMat);
      board.position.set(0, 3.35, 1.2);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 20), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 3.05, 1.48);

      hoop.add(stanchion, arm, board, rim);
      parent.add(hoop);
    });
  } else if (spec.id === 'voley' || spec.id === 'tenis') {
    const netH = spec.id === 'voley' ? 2.43 : 1.07;
    const poleH = spec.id === 'voley' ? 2.55 : 1.12;
    const halfW = spec.widthM / 2 + 0.5;
    [-1, 1].forEach((zSide) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, poleH, 10), whiteMat);
      pole.position.set(0, poleH / 2, zSide * halfW);
      parent.add(pole);
    });
    const centerNet = new THREE.Mesh(new THREE.PlaneGeometry(spec.widthM + 0.8, 0.95), netMat);
    centerNet.rotation.y = Math.PI / 2;
    centerNet.position.set(0, netH - 0.45, 0);
    parent.add(centerNet);
  } else if (spec.id === 'rugby') {
    [-1, 1].forEach((side) => {
      const x = side * halfL * 0.84;
      [-2.8, 2.8].forEach((z) => {
        const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6.2, 10), whiteMat);
        upright.position.set(x, 3.1, z);
        parent.add(upright);
      });
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.6, 10), whiteMat);
      cross.rotation.x = Math.PI / 2;
      cross.position.set(x, 3.0, 0);
      parent.add(cross);
    });
  }
}

/**
 * Builds the complete 3D stadium / complex / gym environment around the pitch.
 */
export function buildStadiumEnvironment(
  stadium: StadiumConfig,
  spec: SportFieldSpec,
  maxAnisotropy: number
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const halfL = spec.lengthM / 2;
  const halfW = spec.widthM / 2;
  const apronMarginX = spec.lengthM > 60 ? 11 : 6;
  const apronMarginZ = spec.widthM > 40 ? 9 : 5;

  // Pitch + Apron ground plane
  const football = spec.id === 'futbol';
  const pitchTex = football ? createGrassPitch(spec, maxAnisotropy) : createSportSurfaceTexture(spec, maxAnisotropy);
  disposables.push(pitchTex);
  const pitchGeom = new THREE.PlaneGeometry(spec.lengthM + (football ? 0 : apronMarginX), spec.widthM + (football ? 0 : apronMarginZ));
  const relief = football ? createGrassRelief(spec.lengthM, spec.widthM) : null;
  if (relief) disposables.push(relief.normal, relief.roughness);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    normalMap: relief?.normal || null,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: relief?.roughness || null,
    roughness: spec.surfaceType === 'hardwood' ? 0.38 : football ? 1 : 0.86,
    metalness: spec.surfaceType === 'hardwood' ? 0.08 : 0,
  });
  const pitchMesh = new THREE.Mesh(pitchGeom, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.receiveShadow = true;
  pitchMesh.name = 'pitchGround';
  group.add(pitchMesh);
  disposables.push(pitchGeom, pitchMat);
  const trainingGround = football && ['cancha_entrenamiento', 'cancha_reducida', 'campo_abierto'].includes(stadium.environment);
  if (trainingGround) addTrainingGround(group, spec, stadium);
  if (football) addFootballCorners(group, spec.lengthM, spec.widthM);
  if (football) addGrassBlades(group, spec.lengthM, spec.widthM, stadium.quality);
  if (football && stadium.environment !== 'gimnasio_cubierto') {
    addOutdoorSky(group, stadium.lighting);
    if (trainingGround && (stadium.showFloodlights || stadium.lighting === 'noche')) {
      addTrainingFloodlights(group, spec.lengthM, spec.widthM, stadium.lighting === 'noche');
    }
  }

  // Outer Stadium Concrete/Landscape Floor
  const floorGeom = new THREE.PlaneGeometry(360, 320);
  const landscape = trainingGround ? createLandscapeTexture() : null;
  if (landscape) disposables.push(landscape);
  const floorMat = new THREE.MeshStandardMaterial({
    map: landscape,
    color: trainingGround ? '#ffffff' : stadium.environment === 'campo_abierto' || stadium.environment === 'cancha_entrenamiento' ? '#16351c' : '#343a36',
    roughness: 0.94,
  });
  const floorMesh = new THREE.Mesh(floorGeom, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = trainingGround ? -0.18 : -0.04;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  disposables.push(floorGeom, floorMat);

  // Goals / Hoops / Nets
  const goalNetTex = createGoalNetTexture();
  disposables.push(goalNetTex);
  buildSportGoalsAndEquipment(group, spec, goalNetTex);

  const standOffsetL = halfL + apronMarginX * 0.65 + 2.2;
  const standOffsetW = halfW + apronMarginZ * 0.65 + 2.2;

  // Perimeter LED Boards
  if ((stadium.showPerimeterAds || trainingGround) && stadium.environment !== 'campo_abierto') {
    const bannerTex = createPerimeterBannerTexture(
      stadium.clubName,
      stadium.crestInitials,
      stadium.accentColor
    );
    disposables.push(bannerTex);
    const adMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: bannerTex,
      emissiveIntensity: stadium.showPerimeterAds ? (stadium.lighting === 'noche' ? 0.45 : 0.15) : 0,
      roughness: stadium.showPerimeterAds ? 0.4 : 0.8,
    });
    const adH = 1.05;
    if (trainingGround) {
      const panelGeo = new THREE.BoxGeometry(5.8, adH, 0.16);
      const count = Math.floor(spec.lengthM / 6);
      for (let i = 0; i < count; i++) {
        const panel = new THREE.Mesh(panelGeo, adMat);
        panel.position.set((i - (count - 1) / 2) * 6, adH / 2, -halfW - 4.35);
        panel.castShadow = true;
        group.add(panel);
      }
      for (const x of [-halfL * 0.75, 0, halfL * 0.75]) {
        const panel = new THREE.Mesh(panelGeo, adMat);
        panel.position.set(x, adH / 2, halfW + 4.35);
        panel.rotation.y = Math.PI;
        group.add(panel);
      }
      for (const s of [-1, 1]) {
        const endCount = Math.floor(spec.widthM / 6);
        for (let i = 0; i < endCount; i++) {
          const panel = new THREE.Mesh(panelGeo, adMat);
          panel.rotation.y = Math.PI / 2;
          panel.position.set(s * (halfL + 4.35), adH / 2, (i - (endCount - 1) / 2) * 6);
          group.add(panel);
        }
      }
    } else {
    const adNorth = new THREE.Mesh(new THREE.BoxGeometry(spec.lengthM + 4, adH, 0.35), adMat);
    adNorth.position.set(0, adH / 2, -standOffsetW + 1.2);
    const adSouth = adNorth.clone();
    adSouth.position.z = standOffsetW - 1.2;
    const adWest = new THREE.Mesh(new THREE.BoxGeometry(0.35, adH, spec.widthM + 4), adMat);
    adWest.position.set(-standOffsetL + 1.2, adH / 2, 0);
    const adEast = adWest.clone();
    adEast.position.x = standOffsetL - 1.2;
    group.add(adNorth, adSouth, adWest, adEast);
    }
  }

  // Team Dugout Benches (along bottom sideline)
  const benchMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const glassBenchMat = new THREE.MeshStandardMaterial({ color: '#64748b', transparent: true, opacity: 0.35 });
  if (!trainingGround) [-1, 1].forEach((side) => {
    const dugout = new THREE.Group();
    dugout.position.set(side * (spec.lengthM * 0.16), 0, standOffsetW - 2.3);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 1.7), benchMat);
    roof.position.set(0, 2.15, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.1, 0.1), glassBenchMat);
    back.position.set(0, 1.05, 0.8);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 0.55), benchMat);
    seat.position.set(0, 0.45, 0.25);
    dugout.add(roof, back, seat);
    group.add(dugout);
  });

  // Stadium Stands + Crowd + Floodlights OR Indoor Gym OR Training Complex
  if (stadium.environment === 'estadio_profesional' || stadium.environment === 'complejo_deportivo') {
    const isFull = stadium.environment === 'estadio_profesional';
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.85 });
    const facadeMat = new THREE.MeshStandardMaterial({ color: '#0f141e', roughness: 0.72, metalness: 0.25 });
    const tierCount = isFull ? 10 : 5;
    const tierDepth = isFull ? 1.45 : 1.25;
    const tierHeight = isFull ? 0.95 : 0.75;

    const buildStandSide = (
      span: number,
      distFromCenter: number,
      rotY: number,
      skipEndRoof = false
    ) => {
      const stand = new THREE.Group();
      stand.rotation.y = rotY;

      for (let t = 0; t < tierCount; t++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(span, tierHeight * (t + 1), tierDepth),
          concreteMat
        );
        step.position.set(0, (tierHeight * (t + 1)) / 2, -distFromCenter - t * tierDepth);
        step.receiveShadow = true;
        stand.add(step);
      }

      // Outer stadium shell wall
      const totalD = tierCount * tierDepth;
      const totalH = tierCount * tierHeight + 2.5;
      const outerWall = new THREE.Mesh(new THREE.BoxGeometry(span + 4, totalH, 1.8), facadeMat);
      outerWall.position.set(0, totalH / 2, -distFromCenter - totalD - 0.8);
      stand.add(outerWall);

      // Cantilevered Stadium Roof Canopy
      if (isFull && !skipEndRoof) {
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(span + 4, 0.8, totalD * 0.95),
          facadeMat
        );
        canopy.position.set(0, totalH + 4.5, -distFromCenter - totalD * 0.5);
        canopy.rotation.x = 0.08;
        stand.add(canopy);
      }

      group.add(stand);
    };

    buildStandSide(spec.lengthM + 16, standOffsetW + 1.5, 0);
    buildStandSide(spec.lengthM + 16, standOffsetW + 1.5, Math.PI);
    if (isFull) {
      buildStandSide(spec.widthM + 14, standOffsetL + 1.5, Math.PI / 2);
      buildStandSide(spec.widthM + 14, standOffsetL + 1.5, -Math.PI / 2);
    }

    // Instanced Stadium Seats / Spectators (Single Draw Call!)
    if (stadium.showCrowd && stadium.quality !== 'rendimiento') {
      const seatStride = stadium.quality === 'alta' ? 1.55 : 2.5;
      const seatGeom = new THREE.BoxGeometry(0.65, 0.55, 0.55);
      const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.72 });
      const transforms: Array<{ x: number; y: number; z: number; color: THREE.Color }> = [];
      const palette = [
        new THREE.Color(stadium.accentColor || '#C83246'),
        new THREE.Color('#3B7DDD'),
        new THREE.Color('#f8fafc'),
        new THREE.Color('#334155'),
        new THREE.Color('#C68A32'),
      ];

      const populateSide = (span: number, dist: number, isZAxis: boolean, dir: number) => {
        const cols = Math.floor(span / seatStride);
        for (let t = 0; t < tierCount; t++) {
          const y = tierHeight * (t + 1) + 0.28;
          const d = (dist + t * tierDepth) * dir;
          for (let c = 0; c < cols; c++) {
            const along = -span / 2 + c * seatStride + seatStride * 0.5;
            const colIdx = ((c * 31 + t * 17) % palette.length);
            transforms.push({
              x: isZAxis ? along : d,
              y,
              z: isZAxis ? d : along,
              color: palette[colIdx],
            });
          }
        }
      };

      populateSide(spec.lengthM + 10, standOffsetW + 1.5, true, -1);
      populateSide(spec.lengthM + 10, standOffsetW + 1.5, true, 1);
      if (isFull) {
        populateSide(spec.widthM + 10, standOffsetL + 1.5, false, -1);
        populateSide(spec.widthM + 10, standOffsetL + 1.5, false, 1);
      }

      const instSeats = new THREE.InstancedMesh(seatGeom, seatMat, transforms.length);
      instSeats.frustumCulled = false;
      const dummy = new THREE.Object3D();
      transforms.forEach((tr, idx) => {
        dummy.position.set(tr.x, tr.y, tr.z);
        dummy.updateMatrix();
        instSeats.setMatrixAt(idx, dummy.matrix);
        instSeats.setColorAt(idx, tr.color);
      });
      instSeats.instanceMatrix.needsUpdate = true;
      if (instSeats.instanceColor) instSeats.instanceColor.needsUpdate = true;
      group.add(instSeats);
      disposables.push(seatGeom, seatMat);
    }

    // Scoreboard above North Stand
    if (stadium.showScoreboard) {
      const sbTex = createScoreboardTexture(
        stadium.clubName,
        stadium.crestInitials,
        stadium.stadiumName,
        stadium.accentColor
      );
      disposables.push(sbTex);
      const sbBoard = new THREE.Mesh(
        new THREE.BoxGeometry(22, 10, 1.4),
        new THREE.MeshStandardMaterial({
          map: sbTex,
          emissive: new THREE.Color('#ffffff'),
          emissiveMap: sbTex,
          emissiveIntensity: 0.55,
          roughness: 0.35,
        })
      );
      sbBoard.position.set(0, tierCount * tierHeight + 9.5, -standOffsetW - tierCount * tierDepth + 1.5);
      group.add(sbBoard);
    }

    // 4 Corner Floodlight Towers
    if (stadium.showFloodlights) {
      const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.45 });
      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: new THREE.Color('#fffbeb'),
        emissiveIntensity: stadium.lighting === 'noche' ? 2.4 : 0.4,
      });
      [
        [-standOffsetL - 12, -standOffsetW - 12],
        [standOffsetL + 12, -standOffsetW - 12],
        [-standOffsetL - 12, standOffsetW + 12],
        [standOffsetL + 12, standOffsetW + 12],
      ].forEach(([tx, tz]) => {
        const tower = new THREE.Group();
        tower.position.set(tx, 0, tz);
        tower.lookAt(0, 0, 0);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 34, 8), towerMat);
        mast.position.y = 17;
        const head = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 0.8), bulbMat);
        head.position.set(0, 34, 0.4);
        tower.add(mast, head);
        group.add(tower);
      });
    }
  } else if (stadium.environment === 'gimnasio_cubierto') {
    // Indoor Sports Hall Walls, Roof Trusses & LED Beams
    const wallMat = new THREE.MeshStandardMaterial({ color: '#141b29', roughness: 0.82 });
    const wallH = 12;
    const wSpanX = spec.lengthM + 14;
    const wSpanZ = spec.widthM + 12;

    const wN = new THREE.Mesh(new THREE.BoxGeometry(wSpanX, wallH, 0.8), wallMat);
    wN.position.set(0, wallH / 2, -wSpanZ / 2);
    const wS = wN.clone();
    wS.position.z = wSpanZ / 2;
    const wW = new THREE.Mesh(new THREE.BoxGeometry(0.8, wallH, wSpanZ), wallMat);
    wW.position.set(-wSpanX / 2, wallH / 2, 0);
    const wE = wW.clone();
    wE.position.x = wSpanX / 2;
    group.add(wN, wS, wW, wE);

    // Overhead lighting trusses
    const trussMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.4 });
    const stripMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#e0f2fe'),
      emissiveIntensity: 1.5,
    });
    for (let x = -wSpanX * 0.35; x <= wSpanX * 0.35; x += wSpanX * 0.175) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, wSpanZ), trussMat);
      beam.position.set(x, wallH - 0.5, 0);
      const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, wSpanZ * 0.82), stripMat);
      lightStrip.position.set(x, wallH - 0.85, 0);
      group.add(beam, lightStrip);
    }

    if (stadium.showScoreboard) {
      const sbTex = createScoreboardTexture(
        stadium.clubName,
        stadium.crestInitials,
        stadium.stadiumName,
        stadium.accentColor
      );
      disposables.push(sbTex);
      const sb = new THREE.Mesh(
        new THREE.BoxGeometry(10, 4.5, 0.6),
        new THREE.MeshStandardMaterial({ map: sbTex, emissive: '#ffffff', emissiveMap: sbTex, emissiveIntensity: 0.4 })
      );
      sb.position.set(0, 7.5, -wSpanZ / 2 + 0.6);
      group.add(sb);
    }
  } else if (stadium.environment === 'cancha_entrenamiento' || stadium.environment === 'cancha_reducida') {
    if (trainingGround) return { group, disposables };
    // Low training pitch perimeter fence & posts + distant trees
    const postMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.4 });
    const railMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
    const railN = new THREE.Mesh(new THREE.BoxGeometry(spec.lengthM + 10, 1.3, 0.2), railMat);
    railN.position.set(0, 0.65, -standOffsetW + 0.5);
    const railS = railN.clone();
    railS.position.z = standOffsetW - 0.5;
    group.add(railN, railS);

    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.9 });
    const treeFoliageMat = new THREE.MeshStandardMaterial({ color: '#1b4322', roughness: 0.88 });
    for (let i = -5; i <= 5; i++) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 3.2, 6), treeTrunkMat);
      trunk.position.set(i * 12, 1.6, -standOffsetW - 8);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 8), treeFoliageMat);
      crown.position.set(i * 12, 4.3, -standOffsetW - 8);
      group.add(trunk, crown);
    }
    disposables.push(postMat, railMat, treeTrunkMat, treeFoliageMat);
  }

  return { group, disposables };
}

/**
 * Builds/updates 3D trajectories (player paths + ball curves), tactical zones & arrows cleanly on pitch.
 */
export function buildTacticalOverlaysGroup(
  project: TacticalArenaProject,
  spec: SportFieldSpec
): THREE.Group {
  const overlays = new THREE.Group();

  // 1. Zones
  if (project.layers.zones) {
    for (const z of project.zones) {
      if (!z.visible || z.points.length < 2) continue;
      const p0 = fieldPercentToMeters(z.points[0].x, z.points[0].z, project.sportId);
      const p1 = fieldPercentToMeters(z.points[1].x, z.points[1].z, project.sportId);
      const mat = new THREE.MeshBasicMaterial({
        color: z.color || '#5A9BE2',
        transparent: true,
        opacity: z.opacity ?? 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

      if (z.kind === 'circle') {
        const r = Math.max(1.5, Math.hypot(p1.xM - p0.xM, p1.zM - p0.zM));
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 36), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(p0.xM, 0.035, p0.zM);
        overlays.add(mesh);

        const border = new THREE.Mesh(
          new THREE.RingGeometry(r - 0.16, r, 36),
          new THREE.MeshBasicMaterial({ color: z.color || '#5A9BE2', side: THREE.DoubleSide, depthWrite: false })
        );
        border.rotation.x = -Math.PI / 2;
        border.position.set(p0.xM, 0.04, p0.zM);
        overlays.add(border);
      } else {
        const w = Math.max(2, Math.abs(p1.xM - p0.xM));
        const d = Math.max(2, Math.abs(p1.zM - p0.zM));
        const cx = (p0.xM + p1.xM) / 2;
        const cz = (p0.zM + p1.zM) / 2;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(cx, 0.035, cz);
        overlays.add(mesh);

        const edges = new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d));
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: z.color || '#5A9BE2' })
        );
        line.rotation.x = -Math.PI / 2;
        line.position.set(cx, 0.045, cz);
        overlays.add(line);
      }
    }
  }

  // 2. Player movement trajectories from Keypoints
  if (project.layers.trajectories) {
    for (const pl of project.players) {
      if (!pl.visible) continue;
      if (pl.team === 'A' && !project.teams.A.visible) continue;
      if (pl.team === 'B' && !project.teams.B.visible) continue;
      const kps = [...(pl.keypoints || [])].sort((a, b) => a.timeSec - b.timeSec);
      if (kps.length < 2) continue;

      const pts: THREE.Vector3[] = [];
      for (const k of kps) {
        const m = fieldPercentToMeters(k.x, k.z, project.sportId);
        if (pts.length === 0 || pts[pts.length - 1].distanceTo(_v1.set(m.xM, 0.07, m.zM)) > 0.25) {
          pts.push(new THREE.Vector3(m.xM, 0.07, m.zM));
        }
      }
      if (pts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, Math.max(12, pts.length * 10), 0.08, 6, false),
          new THREE.MeshBasicMaterial({
            color: pl.team === 'A' ? '#5A9BE2' : pl.team === 'B' ? '#C83246' : '#C68A32',
            transparent: true,
            opacity: 0.78,
          })
        );
        overlays.add(tube);

        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        const dir = _v2.subVectors(last, prev).normalize();
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.65, 8),
          new THREE.MeshBasicMaterial({
            color: pl.team === 'A' ? '#5A9BE2' : pl.team === 'B' ? '#C83246' : '#C68A32',
          })
        );
        cone.position.copy(last);
        cone.quaternion.setFromUnitVectors(_up, dir);
        overlays.add(cone);
      }
    }

    // Ball Trajectory Arcs
    for (const b of project.balls) {
      if (!b.visible) continue;
      const kps = [...(b.keypoints || [])].sort((a, c) => a.timeSec - c.timeSec);
      for (let i = 0; i < kps.length - 1; i++) {
        const k1 = kps[i];
        const k2 = kps[i + 1];
        const m1 = fieldPercentToMeters(k1.x, k1.z, project.sportId);
        const m2 = fieldPercentToMeters(k2.x, k2.z, project.sportId);
        const distM = Math.hypot(m2.xM - m1.xM, m2.zM - m1.zM);
        if (distM < 0.4) continue;

        let arcH = 0.08;
        if (k2.style === 'elevado') arcH = Math.min(6.2, Math.max(1.8, distM * 0.16));
        else if (k2.style === 'remate') arcH = Math.min(3.1, Math.max(0.9, distM * 0.09));
        else if (k2.style === 'pase') arcH = Math.min(1.1, distM * 0.035);

        const groundClampY = (rawY?: number, style?: string) => {
          if (!rawY || rawY <= 0) return spec.ballRadiusM;
          if (rawY <= 0.32 && (!style || style === 'suelo' || style === 'pase' || style === 'conduccion')) {
            return spec.ballRadiusM;
          }
          return Math.max(spec.ballRadiusM, rawY);
        };
        const baseY1 = groundClampY(k1.y, k1.style);
        const baseY2 = groundClampY(k2.y, k2.style);
        const arcPts: THREE.Vector3[] = [];
        for (let s = 0; s <= 16; s++) {
          const u = s / 16;
          const x = m1.xM + (m2.xM - m1.xM) * u;
          const z = m1.zM + (m2.zM - m1.zM) * u;
          const y = baseY1 + (baseY2 - baseY1) * u + 4 * u * (1 - u) * arcH;
          arcPts.push(new THREE.Vector3(x, y, z));
        }
        const curve = new THREE.CatmullRomCurve3(arcPts);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 20, 0.065, 6, false),
          new THREE.MeshBasicMaterial({
            color: k2.style === 'remate' ? '#C83246' : '#ffffff',
            transparent: true,
            opacity: 0.88,
          })
        );
        overlays.add(tube);
      }
    }
  }

  // 3. Tactical Strokes (Arrows, Lines, Freehand, Indications)
  if (project.layers.indications) {
    for (const st of project.strokes) {
      if (!st.visible || st.points.length < 2) continue;
      const pts = st.points.map((pt) => {
        const m = fieldPercentToMeters(pt.x, pt.z, project.sportId);
        return new THREE.Vector3(m.xM, 0.09, m.zM);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = st.kind === 'shot' ? 0.12 : 0.085;
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, Math.max(10, pts.length * 8), radius, 6, false),
        new THREE.MeshBasicMaterial({ color: st.color || '#ffffff' })
      );
      overlays.add(tube);

      if (st.kind === 'arrow' || st.kind === 'dashed' || st.kind === 'shot' || st.kind === 'dribble') {
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        const dir = _v2.subVectors(last, prev).normalize();
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.72, 8),
          new THREE.MeshBasicMaterial({ color: st.color || '#ffffff' })
        );
        cone.position.copy(last);
        cone.quaternion.setFromUnitVectors(_up, dir);
        overlays.add(cone);
      }
    }
  }

  // 4. Programmed Distance Lines between ball & active Team A players
  if (project.layers.distances && project.balls[0]) {
    const bm = fieldPercentToMeters(project.balls[0].x, project.balls[0].z, project.sportId);
    const bPos = new THREE.Vector3(bm.xM, 0.12, bm.zM);
    const lineMat = new THREE.LineBasicMaterial({ color: '#2B8499', transparent: true, opacity: 0.5 });
    for (const pl of project.players.filter((p) => p.visible && p.team === 'A').slice(0, 6)) {
      const pm = fieldPercentToMeters(pl.x, pl.z, project.sportId);
      const g = new THREE.BufferGeometry().setFromPoints([bPos, new THREE.Vector3(pm.xM, 0.12, pm.zM)]);
      overlays.add(new THREE.Line(g, lineMat));
    }
  }

  return overlays;
}
