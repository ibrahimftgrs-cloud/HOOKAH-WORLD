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

  // Plank seams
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

export function createTobaccoTextures(
  flavours: FlavourSpec[],
  maxAniso: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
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
  // Dark = glossy wet molasses
  const avgGloss =
    flavours.reduce((acc, f) => acc + f.glossiness, 0) / Math.max(1, flavours.length);
  const baseRough = Math.round((1 - avgGloss * 0.78) * 255);
  rCtx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
  rCtx.fillRect(0, 0, size, size);

  // Shredded Virginia/Burley leaf fibers + wet molasses juice pools
  for (let i = 0; i < 420; i++) {
    const flav = flavours[i % flavours.length];
    const x = Math.random() * size;
    const y = Math.random() * size;
    const angle = Math.random() * Math.PI * 2;
    const len = 10 + Math.random() * 20;
    const w = 2.2 + Math.random() * 3.4;

    aCtx.save();
    aCtx.translate(x, y);
    aCtx.rotate(angle);
    aCtx.beginPath();
    aCtx.moveTo(-len * 0.5, 0);
    aCtx.quadraticCurveTo(0, (Math.random() - 0.5) * 6, len * 0.5, 0);
    aCtx.strokeStyle = i % 3 === 0 ? flav.highlightColor : flav.baseColor;
    aCtx.lineWidth = w;
    aCtx.lineCap = 'round';
    aCtx.stroke();
    aCtx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(angle);
    bCtx.beginPath();
    bCtx.moveTo(-len * 0.5, 0);
    bCtx.lineTo(len * 0.5, 0);
    const bv = 135 + Math.round(Math.random() * 110);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = w;
    bCtx.lineCap = 'round';
    bCtx.stroke();
    bCtx.restore();
  }

  // Glossy molasses droplets
  for (let d = 0; d < 65; d++) {
    const dx = Math.random() * size;
    const dy = Math.random() * size;
    const dr = 2 + Math.random() * 5;
    rCtx.beginPath();
    rCtx.arc(dx, dy, dr, 0, Math.PI * 2);
    rCtx.fillStyle = '#0c0c0c';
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

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAniso;

  const updateFoil = (tension: number, holes: FoilHole[]) => {
    const aCtx = albedoCanvas.getContext('2d')!;
    const bCtx = bumpCanvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    // Brushed silver metallic foil base
    const grad = aCtx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#CBD5E1');
    grad.addColorStop(0.35, '#F8FAFC');
    grad.addColorStop(0.65, '#94A3B8');
    grad.addColorStop(1, '#E2E8F0');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Fine brushed aluminum micro-lines
    aCtx.strokeStyle = 'rgba(255,255,255,0.18)';
    aCtx.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const y = (i / 90) * size;
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(size, y + 8);
      aCtx.stroke();
    }

    // Tension wrinkle creases (disappear as tension -> 100)
    const wrinkleStrength = Math.max(0, (100 - tension) / 100);
    if (wrinkleStrength > 0.03) {
      aCtx.strokeStyle = `rgba(51, 65, 85, ${wrinkleStrength * 0.48})`;
      bCtx.strokeStyle = `rgb(${Math.round(128 - wrinkleStrength * 75)}, ${Math.round(
        128 - wrinkleStrength * 75
      )}, ${Math.round(128 - wrinkleStrength * 75)})`;
      aCtx.lineWidth = 2.5;
      bCtx.lineWidth = 4;
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        aCtx.beginPath();
        aCtx.moveTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
        aCtx.quadraticCurveTo(
          cx + Math.cos(ang + 0.25) * 140,
          cy + Math.sin(ang + 0.25) * 140,
          cx + Math.cos(ang - 0.1) * 250,
          cy + Math.sin(ang - 0.1) * 250
        );
        aCtx.stroke();

        bCtx.beginPath();
        bCtx.moveTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
        bCtx.quadraticCurveTo(
          cx + Math.cos(ang + 0.25) * 140,
          cy + Math.sin(ang + 0.25) * 140,
          cx + Math.cos(ang - 0.1) * 250,
          cy + Math.sin(ang - 0.1) * 250
        );
        bCtx.stroke();
      }
    }

    // Unrestricted needle punctures with bright metallic rims & dark cores
    const bowlPixelR = size * 0.44;
    holes.forEach((h) => {
      const px = cx + h.x * bowlPixelR;
      const py = cy + h.y * bowlPixelR;
      const pr = Math.max(2.6, h.radius * 1.45);

      // Raised bright rim
      aCtx.beginPath();
      aCtx.arc(px, py, pr + 2.2, 0, Math.PI * 2);
      aCtx.fillStyle = '#FFFFFF';
      aCtx.fill();

      // Dark puncture cavity
      aCtx.beginPath();
      aCtx.arc(px, py, pr, 0, Math.PI * 2);
      aCtx.fillStyle = '#09090B';
      aCtx.fill();

      // Bump map dimple + raised collar
      bCtx.beginPath();
      bCtx.arc(px, py, pr + 2.6, 0, Math.PI * 2);
      bCtx.fillStyle = '#EAEAEA';
      bCtx.fill();

      bCtx.beginPath();
      bCtx.arc(px, py, pr, 0, Math.PI * 2);
      bCtx.fillStyle = '#080808';
      bCtx.fill();
    });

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

  // Multi-lobed soft billowing puff gradient so smoke sprites overlap seamlessly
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
