import * as THREE from 'three';
import { FlavourSpec, FoilHole } from '../types/hookah';

export function createMahoganyTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#241611';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * size;
    const h = 2 + Math.random() * 5;
    const shade = 20 + Math.random() * 24;
    cCtx.fillStyle = `rgba(${shade + 22}, ${shade + 4}, ${shade - 4}, 0.45)`;
    cCtx.fillRect(0, y, size, h);

    const bVal = 110 + Math.random() * 35;
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(0, y, size, h * 0.6);
  }

  for (let p = 0; p < 4; p++) {
    const py = p * (size / 4);
    cCtx.fillStyle = 'rgba(10, 6, 4, 0.7)';
    cCtx.fillRect(0, py, size, 2);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, py, size, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

export interface TobaccoTextureTriple {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const tobaccoTextureCache = new Map<string, TobaccoTextureTriple>();
const MAX_TOBACCO_CACHE = 10;

export function getCachedTobaccoTextures(
  flavours: FlavourSpec[],
  maxAniso: number
): TobaccoTextureTriple {
  const key = flavours.map((f) => f.id).join(',');
  const existing = tobaccoTextureCache.get(key);
  if (existing) return existing;

  const created = createTobaccoTextures(flavours, maxAniso);
  if (tobaccoTextureCache.size >= MAX_TOBACCO_CACHE) {
    const oldestKey = tobaccoTextureCache.keys().next().value;
    if (oldestKey) {
      const oldest = tobaccoTextureCache.get(oldestKey);
      oldest?.map.dispose();
      oldest?.bumpMap.dispose();
      oldest?.roughnessMap.dispose();
      tobaccoTextureCache.delete(oldestKey);
    }
  }
  tobaccoTextureCache.set(key, created);
  return created;
}

export function disposeTobaccoTextureCache(): void {
  tobaccoTextureCache.forEach((tex) => {
    tex.map.dispose();
    tex.bumpMap.dispose();
    tex.roughnessMap.dispose();
  });
  tobaccoTextureCache.clear();
}

export function createTobaccoTextures(
  flavours: FlavourSpec[],
  maxAniso: number
): TobaccoTextureTriple {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const aCtx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rCtx = rough.getContext('2d')!;

  const primary = flavours[0];
  aCtx.fillStyle = primary.molassesColor;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, size, size);

  const avgGloss =
    flavours.reduce((acc, f) => acc + f.glossiness, 0) / Math.max(1, flavours.length);
  const baseRough = Math.round((1 - avgGloss * 0.78) * 255);
  rCtx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
  rCtx.fillRect(0, 0, size, size);

  aCtx.lineCap = 'round';
  bCtx.lineCap = 'round';

  // Shredded Virginia/Burley leaf fibers using direct transform (avoids 840 save/restore stack ops)
  for (let i = 0; i < 380; i++) {
    const flav = flavours[i % flavours.length];
    const x = Math.random() * size;
    const y = Math.random() * size;
    const angle = Math.random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const len = 10 + Math.random() * 20;
    const w = 2.2 + Math.random() * 3.4;

    aCtx.setTransform(cos, sin, -sin, cos, x, y);
    aCtx.beginPath();
    aCtx.moveTo(-len * 0.5, 0);
    aCtx.quadraticCurveTo(0, (Math.random() - 0.5) * 6, len * 0.5, 0);
    aCtx.strokeStyle = i % 3 === 0 ? flav.highlightColor : flav.baseColor;
    aCtx.lineWidth = w;
    aCtx.stroke();

    bCtx.setTransform(cos, sin, -sin, cos, x, y);
    bCtx.beginPath();
    bCtx.moveTo(-len * 0.5, 0);
    bCtx.lineTo(len * 0.5, 0);
    const bv = 135 + Math.round(Math.random() * 110);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = w;
    bCtx.stroke();
  }

  aCtx.setTransform(1, 0, 0, 1, 0, 0);
  bCtx.setTransform(1, 0, 0, 1, 0, 0);

  // Glossy molasses droplets
  rCtx.fillStyle = '#0c0c0c';
  for (let d = 0; d < 60; d++) {
    const dx = Math.random() * size;
    const dy = Math.random() * size;
    const dr = 2 + Math.random() * 5;
    rCtx.beginPath();
    rCtx.arc(dx, dy, dr, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

export function createFoilTextureSet(maxAniso: number): {
  albedoCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement;
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  updateFoil: (tension: number, holes: FoilHole[]) => void;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;

  // Pre-bake brushed silver aluminum base into an offscreen buffer once
  const baseAlbedo = document.createElement('canvas');
  baseAlbedo.width = size;
  baseAlbedo.height = size;
  const baCtx = baseAlbedo.getContext('2d')!;

  const grad = baCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#CBD5E1');
  grad.addColorStop(0.35, '#F8FAFC');
  grad.addColorStop(0.65, '#94A3B8');
  grad.addColorStop(1, '#E2E8F0');
  baCtx.fillStyle = grad;
  baCtx.fillRect(0, 0, size, size);

  baCtx.strokeStyle = 'rgba(255,255,255,0.18)';
  baCtx.lineWidth = 1;
  baCtx.beginPath();
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * size;
    baCtx.moveTo(0, y);
    baCtx.lineTo(size, y + 8);
  }
  baCtx.stroke();

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAniso;

  const aCtx = albedoCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  const updateFoil = (tension: number, holes: FoilHole[]) => {
    const cx = size / 2;
    const cy = size / 2;

    // Fast 1-blit copy from pre-baked brushed aluminum canvas
    aCtx.drawImage(baseAlbedo, 0, 0);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Tension wrinkle creases (disappear as tension -> 100)
    const wrinkleStrength = Math.max(0, (100 - tension) / 100);
    if (wrinkleStrength > 0.03) {
      aCtx.strokeStyle = `rgba(51, 65, 85, ${wrinkleStrength * 0.48})`;
      const bv = Math.round(128 - wrinkleStrength * 75);
      bCtx.strokeStyle = `rgb(${bv}, ${bv}, ${bv})`;
      aCtx.lineWidth = 2.5;
      bCtx.lineWidth = 4;

      aCtx.beginPath();
      bCtx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        const sx = cx + Math.cos(ang) * 28;
        const sy = cy + Math.sin(ang) * 28;
        const qx = cx + Math.cos(ang + 0.25) * 140;
        const qy = cy + Math.sin(ang + 0.25) * 140;
        const ex = cx + Math.cos(ang - 0.1) * 250;
        const ey = cy + Math.sin(ang - 0.1) * 250;
        aCtx.moveTo(sx, sy);
        aCtx.quadraticCurveTo(qx, qy, ex, ey);
        bCtx.moveTo(sx, sy);
        bCtx.quadraticCurveTo(qx, qy, ex, ey);
      }
      aCtx.stroke();
      bCtx.stroke();
    }

    // Unrestricted needle punctures with bright metallic rims & dark cores
    const bowlPixelR = size * 0.44;
    for (let i = 0; i < holes.length; i++) {
      const h = holes[i];
      const px = cx + h.x * bowlPixelR;
      const py = cy + h.y * bowlPixelR;
      const pr = Math.max(2.6, h.radius * 1.45);

      aCtx.beginPath();
      aCtx.arc(px, py, pr + 2.2, 0, Math.PI * 2);
      aCtx.fillStyle = '#FFFFFF';
      aCtx.fill();

      aCtx.beginPath();
      aCtx.arc(px, py, pr, 0, Math.PI * 2);
      aCtx.fillStyle = '#09090B';
      aCtx.fill();

      bCtx.beginPath();
      bCtx.arc(px, py, pr + 2.6, 0, Math.PI * 2);
      bCtx.fillStyle = '#EAEAEA';
      bCtx.fill();

      bCtx.beginPath();
      bCtx.arc(px, py, pr, 0, Math.PI * 2);
      bCtx.fillStyle = '#080808';
      bCtx.fill();
    }

    map.needsUpdate = true;
    bumpMap.needsUpdate = true;
  };

  updateFoil(100, []);
  return { albedoCanvas, bumpCanvas, map, bumpMap, updateFoil };
}

export function createSmokeCloudTexture(variant = 0): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const puffSets = [
    // Variant 0: Billowy multi-lobe cumulus puff
    [
      { x: 128, y: 128, r: 118, a: 0.50 },
      { x: 98, y: 112, r: 78, a: 0.42 },
      { x: 156, y: 116, r: 74, a: 0.40 },
      { x: 118, y: 154, r: 80, a: 0.36 },
      { x: 148, y: 148, r: 72, a: 0.34 },
    ],
    // Variant 1: Elongated swirling vapor curl
    [
      { x: 124, y: 128, r: 108, a: 0.44 },
      { x: 84, y: 138, r: 76, a: 0.38 },
      { x: 162, y: 106, r: 78, a: 0.38 },
      { x: 134, y: 90, r: 64, a: 0.30 },
      { x: 106, y: 164, r: 66, a: 0.28 },
    ],
    // Variant 2: Feathered airy dispersion wisp
    [
      { x: 128, y: 128, r: 114, a: 0.42 },
      { x: 104, y: 98, r: 72, a: 0.34 },
      { x: 160, y: 138, r: 76, a: 0.35 },
      { x: 96, y: 152, r: 68, a: 0.32 },
      { x: 148, y: 96, r: 62, a: 0.28 },
    ],
  ];

  const puffs = puffSets[variant % puffSets.length];
  puffs.forEach((p) => {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(255,255,255,${p.a})`);
    grad.addColorStop(0.42, `rgba(248,250,252,${p.a * 0.56})`);
    grad.addColorStop(0.75, `rgba(241,245,249,${p.a * 0.16})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokeCloudTextureSet(): THREE.CanvasTexture[] {
  return [
    createSmokeCloudTexture(0),
    createSmokeCloudTexture(1),
    createSmokeCloudTexture(2),
  ];
}

export function createDarkMarbleTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Deep obsidian / Nero Marquina slate base
  const baseGrad = cCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#101014');
  baseGrad.addColorStop(0.5, '#16151B');
  baseGrad.addColorStop(1, '#0D0D11');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, size, size);

  // Subtle mineral mottling
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 34;
    const g = cCtx.createRadialGradient(x, y, 0, x, y, r);
    const v = 16 + Math.round(Math.random() * 14);
    g.addColorStop(0, `rgba(${v + 4}, ${v + 2}, ${v + 8}, 0.16)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Delicate organic quartz/gold-slate veins
  cCtx.lineCap = 'round';
  bCtx.lineCap = 'round';
  for (let v = 0; v < 14; v++) {
    let x = Math.random() * size;
    let y = Math.random() * size;
    let angle = (Math.random() - 0.5) * 1.1;
    const isWarmVein = v % 4 === 0;
    cCtx.strokeStyle = isWarmVein
      ? 'rgba(217, 170, 99, 0.14)'
      : 'rgba(180, 188, 205, 0.11)';
    cCtx.lineWidth = 0.8 + Math.random() * 1.6;
    bCtx.strokeStyle = 'rgba(115, 115, 115, 0.35)';
    bCtx.lineWidth = 1.2;

    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      angle += (Math.random() - 0.5) * 0.55;
      x += Math.cos(angle) * 28;
      y += Math.sin(angle) * 24;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1.5);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1.5);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

export function createDarkStoneWallTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#0D0C10';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#3A3A3A';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + 3;
      const by = r * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;

      const shade = 16 + Math.round(Math.random() * 14);
      cCtx.fillStyle = `rgb(${shade}, ${shade - 1}, ${shade + 4})`;
      cCtx.fillRect(bx, by, bw, bh);

      const bVal = 128 + Math.round((Math.random() - 0.5) * 44);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(bx, by, bw, bh);

      // Subtle slate striations inside each block
      for (let s = 0; s < 5; s++) {
        const sy = by + Math.random() * bh;
        cCtx.fillStyle = 'rgba(255, 255, 255, 0.028)';
        cCtx.fillRect(bx + 2, sy, bw - 4, 1.5);
        bCtx.fillStyle = 'rgba(200, 200, 200, 0.14)';
        bCtx.fillRect(bx + 2, sy, bw - 4, 1.5);
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4.5, 2.5);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4.5, 2.5);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

export function createBokehOrbTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.62, 'rgba(255, 248, 225, 0.34)');
  grad.addColorStop(0.78, 'rgba(255, 240, 200, 0.72)');
  grad.addColorStop(0.9, 'rgba(255, 230, 180, 0.15)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cx, cx, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface HookahSurfaceDetailTextures {
  metalRoughness: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  hammeredBump: THREE.CanvasTexture;
  ceramicRoughness: THREE.CanvasTexture;
  ceramicBump: THREE.CanvasTexture;
  hoseRoughness: THREE.CanvasTexture;
  hoseBump: THREE.CanvasTexture;
  glassRoughness: THREE.CanvasTexture;
}

let cachedHookahSurfaceDetails: HookahSurfaceDetailTextures | null = null;

export function getHookahSurfaceDetailTextures(maxAniso: number): HookahSurfaceDetailTextures {
  if (cachedHookahSurfaceDetails) return cachedHookahSurfaceDetails;

  const configureDataMap = (
    canvas: HTMLCanvasElement,
    repeatX: number,
    repeatY: number
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    return tex;
  };

  // 1. Machined / Brushed & Micro-Scratched Metal (512x512)
  const mSize = 512;
  const mRoughCanvas = document.createElement('canvas');
  mRoughCanvas.width = mSize;
  mRoughCanvas.height = mSize;
  const mrCtx = mRoughCanvas.getContext('2d')!;

  const mBumpCanvas = document.createElement('canvas');
  mBumpCanvas.width = mSize;
  mBumpCanvas.height = mSize;
  const mbCtx = mBumpCanvas.getContext('2d')!;

  mrCtx.fillStyle = '#D4D4D4';
  mrCtx.fillRect(0, 0, mSize, mSize);
  mbCtx.fillStyle = '#808080';
  mbCtx.fillRect(0, 0, mSize, mSize);

  // Subtle lathe-turned circumferential brushing
  for (let i = 0; i < 420; i++) {
    const y = Math.random() * mSize;
    const vRough = 185 + Math.round(Math.random() * 68);
    const vBump = 112 + Math.round(Math.random() * 34);
    mrCtx.fillStyle = `rgba(${vRough},${vRough},${vRough},0.42)`;
    mrCtx.fillRect(0, y, mSize, 1 + Math.random() * 1.6);
    mbCtx.fillStyle = `rgba(${vBump},${vBump},${vBump},0.45)`;
    mbCtx.fillRect(0, y, mSize, 1);
  }

  // Organic fine micro-scratches & handling smudges
  mrCtx.lineCap = 'round';
  mbCtx.lineCap = 'round';
  for (let s = 0; s < 110; s++) {
    const x1 = Math.random() * mSize;
    const y1 = Math.random() * mSize;
    const len = 14 + Math.random() * 52;
    const ang = (Math.random() - 0.5) * 1.4;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    mrCtx.strokeStyle = s % 3 === 0 ? 'rgba(248,248,248,0.45)' : 'rgba(160,160,160,0.35)';
    mrCtx.lineWidth = 0.7 + Math.random() * 0.9;
    mrCtx.beginPath();
    mrCtx.moveTo(x1, y1);
    mrCtx.lineTo(x2, y2);
    mrCtx.stroke();

    mbCtx.strokeStyle = 'rgba(72,72,72,0.48)';
    mbCtx.lineWidth = 0.8;
    mbCtx.beginPath();
    mbCtx.moveTo(x1, y1);
    mbCtx.lineTo(x2, y2);
    mbCtx.stroke();
  }

  // 2. Hand-Hammered Artisan Brass Dimples (256x256)
  const hSize = 256;
  const hCanvas = document.createElement('canvas');
  hCanvas.width = hSize;
  hCanvas.height = hSize;
  const hCtx = hCanvas.getContext('2d')!;
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, hSize, hSize);
  for (let d = 0; d < 260; d++) {
    const dx = Math.random() * hSize;
    const dy = Math.random() * hSize;
    const dr = 5 + Math.random() * 11;
    const g = hCtx.createRadialGradient(dx, dy, 0, dx, dy, dr);
    g.addColorStop(0, 'rgba(62,62,62,0.55)');
    g.addColorStop(0.7, 'rgba(130,130,130,0.22)');
    g.addColorStop(1, 'rgba(165,165,165,0)');
    hCtx.fillStyle = g;
    hCtx.beginPath();
    hCtx.arc(dx, dy, dr, 0, Math.PI * 2);
    hCtx.fill();
  }

  // 3. Ceramic Clay Grain & Kiln-Glaze Hairline Crazing (256x256)
  const cSize = 256;
  const cRoughCanvas = document.createElement('canvas');
  cRoughCanvas.width = cSize;
  cRoughCanvas.height = cSize;
  const crCtx = cRoughCanvas.getContext('2d')!;

  const cBumpCanvas = document.createElement('canvas');
  cBumpCanvas.width = cSize;
  cBumpCanvas.height = cSize;
  const cbCtx = cBumpCanvas.getContext('2d')!;

  crCtx.fillStyle = '#D8D8D8';
  crCtx.fillRect(0, 0, cSize, cSize);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, cSize, cSize);

  // Subtle clay mineral pores & glaze speckles
  for (let p = 0; p < 550; p++) {
    const px = Math.random() * cSize;
    const py = Math.random() * cSize;
    const pr = 0.7 + Math.random() * 1.9;
    const rv = 170 + Math.round(Math.random() * 80);
    const bv = p % 2 === 0 ? 96 : 155;
    crCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    crCtx.fillRect(px, py, pr, pr);
    cbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.48)`;
    cbCtx.fillRect(px, py, pr, pr);
  }
  // Fine glaze crazing lines
  crCtx.strokeStyle = 'rgba(245,245,245,0.42)';
  cbCtx.strokeStyle = 'rgba(65,65,65,0.35)';
  crCtx.lineWidth = 0.75;
  cbCtx.lineWidth = 0.75;
  for (let c = 0; c < 36; c++) {
    let cx = Math.random() * cSize;
    let cy = Math.random() * cSize;
    let ang = Math.random() * Math.PI * 2;
    crCtx.beginPath();
    cbCtx.beginPath();
    crCtx.moveTo(cx, cy);
    cbCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      ang += (Math.random() - 0.5) * 1.15;
      cx += Math.cos(ang) * 16;
      cy += Math.sin(ang) * 16;
      crCtx.lineTo(cx, cy);
      cbCtx.lineTo(cx, cy);
    }
    crCtx.stroke();
    cbCtx.stroke();
  }

  // 4. Braided / Soft-Touch Silicone Hose Weave (256x256)
  const sSize = 256;
  const sRoughCanvas = document.createElement('canvas');
  sRoughCanvas.width = sSize;
  sRoughCanvas.height = sSize;
  const srCtx = sRoughCanvas.getContext('2d')!;

  const sBumpCanvas = document.createElement('canvas');
  sBumpCanvas.width = sSize;
  sBumpCanvas.height = sSize;
  const sbCtx = sBumpCanvas.getContext('2d')!;

  srCtx.fillStyle = '#D6D6D6';
  srCtx.fillRect(0, 0, sSize, sSize);
  sbCtx.fillStyle = '#7A7A7A';
  sbCtx.fillRect(0, 0, sSize, sSize);

  const step = 16;
  sbCtx.lineWidth = 4;
  srCtx.lineWidth = 3;
  for (let i = -sSize; i < sSize * 2; i += step) {
    sbCtx.strokeStyle = 'rgba(175,175,175,0.5)';
    sbCtx.beginPath();
    sbCtx.moveTo(i, 0);
    sbCtx.lineTo(i + sSize, sSize);
    sbCtx.moveTo(i + sSize, 0);
    sbCtx.lineTo(i, sSize);
    sbCtx.stroke();

    srCtx.strokeStyle = 'rgba(245,245,245,0.28)';
    srCtx.beginPath();
    srCtx.moveTo(i, 0);
    srCtx.lineTo(i + sSize, sSize);
    srCtx.stroke();
  }

  // 5. Hand-Blown Glass Micro-Imperfection Roughness (256x256)
  const gSize = 256;
  const gCanvas = document.createElement('canvas');
  gCanvas.width = gSize;
  gCanvas.height = gSize;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#CFCFCF';
  gCtx.fillRect(0, 0, gSize, gSize);
  for (let i = 0; i < 64; i++) {
    const gx = Math.random() * gSize;
    const gy = Math.random() * gSize;
    const gr = 14 + Math.random() * 28;
    const gg = gCtx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    const val = i % 2 === 0 ? 250 : 175;
    gg.addColorStop(0, `rgba(${val},${val},${val},0.35)`);
    gg.addColorStop(1, 'rgba(207,207,207,0)');
    gCtx.fillStyle = gg;
    gCtx.beginPath();
    gCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    gCtx.fill();
  }

  cachedHookahSurfaceDetails = {
    metalRoughness: configureDataMap(mRoughCanvas, 2, 2),
    metalBump: configureDataMap(mBumpCanvas, 2, 2),
    hammeredBump: configureDataMap(hCanvas, 3, 3),
    ceramicRoughness: configureDataMap(cRoughCanvas, 2, 2),
    ceramicBump: configureDataMap(cBumpCanvas, 2, 2),
    hoseRoughness: configureDataMap(sRoughCanvas, 12, 2),
    hoseBump: configureDataMap(sBumpCanvas, 12, 2),
    glassRoughness: configureDataMap(gCanvas, 2, 2),
  };

  return cachedHookahSurfaceDetails;
}

export function disposeHookahSurfaceDetailTextures(): void {
  if (!cachedHookahSurfaceDetails) return;
  cachedHookahSurfaceDetails.metalRoughness.dispose();
  cachedHookahSurfaceDetails.metalBump.dispose();
  cachedHookahSurfaceDetails.hammeredBump.dispose();
  cachedHookahSurfaceDetails.ceramicRoughness.dispose();
  cachedHookahSurfaceDetails.ceramicBump.dispose();
  cachedHookahSurfaceDetails.hoseRoughness.dispose();
  cachedHookahSurfaceDetails.hoseBump.dispose();
  cachedHookahSurfaceDetails.glassRoughness.dispose();
  cachedHookahSurfaceDetails = null;
}

export function createPersianRugTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#4A0F14';
  ctx.fillRect(0, 0, size, size);

  // Outer gold & navy borders
  ctx.strokeStyle = '#C9963A';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 22;
  ctx.strokeRect(44, 44, size - 88, size - 88);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 64, size - 128, size - 128);

  // Geometric Arabesque medallions
  const cx = size / 2;
  const cy = size / 2;
  for (let r = 160; r >= 36; r -= 32) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((r / 32) * (Math.PI / 8));
    ctx.fillStyle = r % 64 === 0 ? '#7F1D1D' : '#1E1B4B';
    ctx.strokeStyle = '#D4943A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Subtle woven fiber grain
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createMashrabiyaTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#24160E';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#D4943A';
  ctx.lineWidth = 3.5;
  const cell = 64;
  for (let gx = 0; gx <= size; gx += cell) {
    for (let gy = 0; gy <= size; gy += cell) {
      ctx.beginPath();
      ctx.arc(gx, gy, cell * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(gx - cell * 0.5, gy);
      ctx.lineTo(gx, gy - cell * 0.5);
      ctx.lineTo(gx + cell * 0.5, gy);
      ctx.lineTo(gx, gy + cell * 0.5);
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRooftopDeckTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#1E1A18';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const planks = 8;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * plankH;
    const tone = 26 + Math.round(Math.random() * 14);
    ctx.fillStyle = `rgb(${tone + 6}, ${tone + 1}, ${tone - 3})`;
    ctx.fillRect(0, y + 2, size, plankH - 4);
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, y, size, 3);

    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y, size, 3);
    for (let s = 0; s < 14; s++) {
      const sy = y + 4 + Math.random() * (plankH - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, sy, size, 1.2);
      bCtx.fillStyle = 'rgba(165,165,165,0.22)';
      bCtx.fillRect(0, sy, size, 1.2);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 4);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 4);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}



