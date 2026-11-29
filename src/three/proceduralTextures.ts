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

export function createSmokeCloudTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const puffs = [
    { x: 128, y: 128, r: 118, a: 0.52 },
    { x: 102, y: 114, r: 78, a: 0.42 },
    { x: 154, y: 118, r: 74, a: 0.4 },
    { x: 120, y: 152, r: 80, a: 0.36 },
    { x: 146, y: 146, r: 72, a: 0.34 },
  ];

  puffs.forEach((p) => {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(255,255,255,${p.a})`);
    grad.addColorStop(0.42, `rgba(248,250,252,${p.a * 0.55})`);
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
