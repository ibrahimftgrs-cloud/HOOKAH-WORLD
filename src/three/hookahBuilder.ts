import * as THREE from 'three';
import { BowlSpec, CoalSpec, HookahCustomization, HookahSpec, HoseStyleId } from '../types/hookah';
import { HOSE_STYLE_OPTIONS, STEM_FINISH_OPTIONS } from '../data/loungeData';
import { getHookahSurfaceDetailTextures } from './proceduralTextures';

export interface WaterBubbleParticle {
  baseR: number;
  angle: number;
  speed: number;
  offset: number;
  scale: number;
  wobbleFreq: number;
  wobbleAmp: number;
  isMicro: boolean;
}

export interface BuiltHookahRefs {
  group: THREE.Group;
  bowlMountY: number;
  waterMesh: THREE.Mesh;
  waterBaseScaleY: number;
  waterFloorY: number;
  waterSurfaceY: number;
  waterBaseRadius: number;
  meniscusMesh?: THREE.Mesh;
  bubblesGroup: THREE.Group;
  bubblesInstanced: THREE.InstancedMesh;
  bubbleParticles: WaterBubbleParticle[];
  hoseTube: THREE.Mesh;
  mouthpieceGroup: THREE.Group;
  mouthpieceBasePos: THREE.Vector3;
  purgeOrigins: THREE.Vector3[];
  ledLight?: THREE.PointLight;
  glassMaterial: THREE.MeshPhysicalMaterial;
  metalMaterials: THREE.MeshPhysicalMaterial[];
}

export const HOSE_FLEX_UNIFORM = { value: new THREE.Vector3(0, 0, 0) };
export const WATER_WAVE_UNIFORM = {
  uTime: { value: 0 },
  uAgitation: { value: 0 },
};

const SHARED_BUBBLE_GEO = new THREE.SphereGeometry(0.02, 8, 8);
const SHARED_BUBBLE_MAT = new THREE.MeshPhysicalMaterial({
  color: 0xe8f7ff,
  roughness: 0.08,
  metalness: 0.05,
  clearcoat: 1.0,
  transparent: true,
  opacity: 0.72,
});
const SHARED_GROMMET_MAT = new THREE.MeshStandardMaterial({
  color: 0x16161a,
  roughness: 0.86,
  metalness: 0.02,
});
const SHARED_HOLE_MAT = new THREE.MeshBasicMaterial({ color: 0x050507 });

const SHARED_CONTACT_SHADOW_GEO = new THREE.CircleGeometry(0.68, 28);
const SHARED_CONTACT_SHADOW_MAT = (() => {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
})();

const sharedHoseMaterials = new Map<HoseStyleId, THREE.MeshPhysicalMaterial>();

function getSharedHoseMaterial(
  maxAniso: number,
  hoseStyle: HoseStyleId = 'classic-black'
): THREE.MeshPhysicalMaterial {
  const existing = sharedHoseMaterials.get(hoseStyle);
  if (existing) return existing;

  const details = getHookahSurfaceDetailTextures(maxAniso);
  SHARED_BUILDER_RESOURCES.add(details.hoseRoughness);
  SHARED_BUILDER_RESOURCES.add(details.hoseBump);

  const styleOpt =
    HOSE_STYLE_OPTIONS.find((s) => s.id === hoseStyle) ?? HOSE_STYLE_OPTIONS[0];

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(styleOpt.color),
    roughness: styleOpt.roughness,
    metalness: hoseStyle === 'gold-braid' ? 0.28 : 0.04,
    roughnessMap: details.hoseRoughness,
    bumpMap: details.hoseBump,
    bumpScale: 0.0045,
    sheen: 0.45,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(styleOpt.sheen),
  });

  // Flex upper hose end seamlessly with mouthpiece movement in Stage 6 at zero CPU cost
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMouthpieceDelta = HOSE_FLEX_UNIFORM;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uMouthpieceDelta;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float hoseFlexWeight = smoothstep(0.42, 1.0, uv.x);
        transformed += uMouthpieceDelta * hoseFlexWeight;`
      );
  };

  sharedHoseMaterials.set(hoseStyle, mat);
  SHARED_BUILDER_RESOURCES.add(mat);
  return mat;
}

// Reusable shared sub-geometries for hookah & bowl details
const SHARED_RING_SEAL_GEO = new THREE.TorusGeometry(0.215, 0.016, 10, 28);
const SHARED_HOSE_SPRING_GEO = new THREE.TorusGeometry(0.044, 0.006, 6, 16);
const SHARED_PORT_FERRULE_GEO = new THREE.CylinderGeometry(0.042, 0.05, 0.06, 14);
const SHARED_GROMMET_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.048, -0.045),
    new THREE.Vector2(0.072, -0.045),
    new THREE.Vector2(0.074, -0.012),
    new THREE.Vector2(0.068, 0.015),
    new THREE.Vector2(0.071, 0.032),
    new THREE.Vector2(0.058, 0.048),
    new THREE.Vector2(0.044, 0.048),
  ],
  18
);
const SHARED_HANDLE_FERRULE_GEO = new THREE.CylinderGeometry(0.042, 0.045, 0.05, 16);
const SHARED_HANDLE_GRIP_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.042, 0.03),
    new THREE.Vector2(0.031, 0.14),
    new THREE.Vector2(0.038, 0.34),
    new THREE.Vector2(0.043, 0.45),
    new THREE.Vector2(0.032, 0.51),
    new THREE.Vector2(0.028, 0.55),
  ],
  16
);
const SHARED_HANDLE_TIP_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.026, 0.04),
    new THREE.Vector2(0.018, 0.095),
    new THREE.Vector2(0.022, 0.118),
    new THREE.Vector2(0.015, 0.125),
    new THREE.Vector2(0.009, 0.11),
  ],
  16
);
const SHARED_HANDLE_BORE_GEO = new THREE.CylinderGeometry(0.01, 0.01, 0.022, 10);
const SHARED_HANDLE_RING_GEO = new THREE.TorusGeometry(0.039, 0.0055, 8, 18);
const SHARED_WATER_MENISCUS_GEO = new THREE.TorusGeometry(0.405, 0.009, 8, 28);
const SHARED_TERRACOTTA_FOOT_MAT = new THREE.MeshStandardMaterial({
  color: '#8C5239',
  roughness: 0.88,
  metalness: 0.02,
});

export const SHARED_BUILDER_RESOURCES = new Set<unknown>([
  SHARED_BUBBLE_GEO,
  SHARED_BUBBLE_MAT,
  SHARED_GROMMET_MAT,
  SHARED_HOLE_MAT,
  SHARED_CONTACT_SHADOW_GEO,
  SHARED_CONTACT_SHADOW_MAT,
  SHARED_CONTACT_SHADOW_MAT.map,
  SHARED_RING_SEAL_GEO,
  SHARED_HOSE_SPRING_GEO,
  SHARED_PORT_FERRULE_GEO,
  SHARED_GROMMET_GEO,
  SHARED_HANDLE_FERRULE_GEO,
  SHARED_HANDLE_GRIP_GEO,
  SHARED_HANDLE_TIP_GEO,
  SHARED_HANDLE_BORE_GEO,
  SHARED_HANDLE_RING_GEO,
  SHARED_WATER_MENISCUS_GEO,
  SHARED_TERRACOTTA_FOOT_MAT,
]);

function registerSurfaceDetailsAsShared(maxAniso: number) {
  const details = getHookahSurfaceDetailTextures(maxAniso);
  SHARED_BUILDER_RESOURCES.add(details.metalRoughness);
  SHARED_BUILDER_RESOURCES.add(details.metalBump);
  SHARED_BUILDER_RESOURCES.add(details.hammeredBump);
  SHARED_BUILDER_RESOURCES.add(details.ceramicRoughness);
  SHARED_BUILDER_RESOURCES.add(details.ceramicBump);
  SHARED_BUILDER_RESOURCES.add(details.hoseRoughness);
  SHARED_BUILDER_RESOURCES.add(details.hoseBump);
  SHARED_BUILDER_RESOURCES.add(details.glassRoughness);
  return details;
}

function freezeStatic(obj: THREE.Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

export function buildHookahMesh(
  spec: HookahSpec,
  isSoftwareGl: boolean,
  includeHose = true,
  lowPowerGlass = false,
  maxAniso = 4,
  customization?: HookahCustomization,
  allowTransmission = false,
  allowAnisotropy = false
): BuiltHookahRefs {
  const group = new THREE.Group();
  group.name = `hookah-${spec.id}`;
  const skipTransmission = isSoftwareGl || lowPowerGlass || !allowTransmission;
  const useAnisotropy = allowAnisotropy && !isSoftwareGl && !lowPowerGlass;
  const details = registerSurfaceDetailsAsShared(maxAniso);
  const hoseMat = getSharedHoseMaterial(maxAniso, customization?.hoseStyle ?? 'classic-black');

  const isHammered =
    spec.silhouette === 'traditional-tall' || spec.silhouette === 'bronze-totem';
  const isWood = spec.silhouette === 'wood-crystal';
  const isMatte = spec.silhouette === 'matte-purge';

  const stemFinishOpt =
    customization && customization.stemFinish !== 'default'
      ? STEM_FINISH_OPTIONS.find((f) => f.id === customization.stemFinish)
      : undefined;

  const stemMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(stemFinishOpt ? stemFinishOpt.swatch : spec.stemColor),
    metalness: stemFinishOpt ? stemFinishOpt.metalness : isWood ? 0.16 : isMatte ? 0.65 : 0.94,
    roughness: stemFinishOpt ? stemFinishOpt.roughness : isMatte ? 0.44 : isWood ? 0.48 : 0.19,
    roughnessMap: details.metalRoughness,
    bumpMap: isHammered ? details.hammeredBump : details.metalBump,
    bumpScale: isHammered ? 0.0045 : 0.0022,
    clearcoat: isWood ? 0.58 : isMatte ? 0.15 : 0.36,
    clearcoatRoughness: isWood ? 0.28 : 0.12,
    anisotropy: useAnisotropy ? (isWood ? 0.15 : 0.78) : 0,
    envMapIntensity: 1.38,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.accentColor),
    metalness: 0.92,
    roughness: 0.18,
    roughnessMap: details.metalRoughness,
    bumpMap: details.metalBump,
    bumpScale: 0.0018,
    clearcoat: 0.35,
    clearcoatRoughness: 0.1,
    anisotropy: useAnisotropy ? 0.72 : 0,
    envMapIntensity: 1.35,
  });

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.sleeveColor ?? spec.accentColor),
    metalness: spec.silhouette === 'resin-sleeve' ? 0.08 : isWood ? 0.06 : 0.38,
    roughness: isWood ? 0.46 : spec.silhouette === 'resin-sleeve' ? 0.14 : 0.24,
    roughnessMap: details.metalRoughness,
    bumpMap: details.metalBump,
    bumpScale: isWood ? 0.003 : 0.0014,
    clearcoat: spec.silhouette === 'resin-sleeve' ? 1.0 : isWood ? 0.55 : 0.42,
    clearcoatRoughness: spec.silhouette === 'resin-sleeve' ? 0.04 : 0.18,
    envMapIntensity: 1.25,
  });

  const glassColor = new THREE.Color(spec.glassColor);
  const attenuationColor = glassColor.clone().lerp(new THREE.Color('#FFFFFF'), 0.42);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: glassColor,
    metalness: 0.0,
    roughness: 0.055,
    roughnessMap: details.glassRoughness,
    transmission: skipTransmission ? 0 : 0.92,
    transparent: true,
    opacity: skipTransmission ? 0.34 : 1.0,
    ior: 1.52,
    thickness: 0.85,
    attenuationColor,
    attenuationDistance: 1.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    specularIntensity: 1.0,
    envMapIntensity: skipTransmission ? 1.7 : 1.48,
    iridescence: skipTransmission ? 0.16 : 0.06,
    iridescenceIOR: 1.33,
    depthWrite: false,
  });

  const isCube = spec.silhouette === 'acrylic-cube' || spec.silhouette === 'magnetic-cube';
  const isTower = spec.silhouette === 'square-tower';
  const isTripod = spec.silhouette === 'tripod-carbine';
  const isLotus = spec.silhouette === 'lotus-futuristic';
  const waterTopLocalY = isCube ? 0.21 : isTower ? 0.28 : isTripod ? 0.22 : 0.55;

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.ledColor ?? '#7DD3FC'),
    metalness: 0.0,
    roughness: 0.055,
    transparent: true,
    opacity: 0.52,
    ior: 1.333,
    clearcoat: 0.95,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.42,
    depthWrite: false,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = WATER_WAVE_UNIFORM.uTime;
    shader.uniforms.uAgitation = WATER_WAVE_UNIFORM.uAgitation;
    shader.uniforms.uWaterTopY = { value: waterTopLocalY };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uAgitation;
        uniform float uWaterTopY;
        varying float vWaterSurfaceFactor;
        varying vec3 vWaterLocalPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float surfaceMask = smoothstep(uWaterTopY - 0.08, uWaterTopY, position.y);
        float rDist = length(position.xz);
        float waveA = sin(rDist * 26.0 - uTime * (4.2 + uAgitation * 8.5));
        float waveB = cos(position.x * 16.0 + position.z * 14.0 + uTime * (3.1 + uAgitation * 5.0));
        float amp = 0.0022 + uAgitation * 0.011;
        transformed.y += surfaceMask * (waveA * 0.65 + waveB * 0.35) * amp;
        vWaterSurfaceFactor = surfaceMask;
        vWaterLocalPos = position;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uAgitation;
        varying float vWaterSurfaceFactor;
        varying vec3 vWaterLocalPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float rFrag = length(vWaterLocalPos.xz);
        float caustic = 0.5 + 0.5 * sin(rFrag * 24.0 - uTime * (3.4 + uAgitation * 6.5) + vWaterLocalPos.x * 10.0);
        float causticBoost = pow(caustic, 3.0) * (0.04 + uAgitation * 0.16) * (0.4 + 0.6 * vWaterSurfaceFactor);
        diffuseColor.rgb += vec3(0.22, 0.34, 0.42) * causticBoost;`
      );
  };

  // Grounding contact shadow directly on top of the velvet mat (y = 0.017)
  const contactShadow = new THREE.Mesh(SHARED_CONTACT_SHADOW_GEO, SHARED_CONTACT_SHADOW_MAT);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.017;
  group.add(contactShadow);

  let vaseTopY = 1.05;
  let trayY = 2.35;
  let bowlMountY = 2.52;
  let waterFloorY = 0.1;
  let waterSurfaceY = 0.54;
  let waterBaseRadius = 0.38;
  let meniscusMesh: THREE.Mesh | undefined;

  // 1. Glass Base + Internal Water + Bubbles
  let waterMesh: THREE.Mesh;
  const bubblesGroup = new THREE.Group();

  if (isCube) {
    vaseTopY = 0.85;
    trayY = 1.35;
    bowlMountY = 1.48;
    waterFloorY = 0.09;
    waterSurfaceY = 0.46;
    waterBaseRadius = 0.34;

    const cubeGeo = new THREE.BoxGeometry(0.95, 0.82, 0.95);
    const cubeMesh = new THREE.Mesh(cubeGeo, glassMat);
    cubeMesh.position.y = 0.43;
    cubeMesh.renderOrder = 2;
    group.add(cubeMesh);

    const frameGeo = new THREE.BoxGeometry(0.98, 0.07, 0.98);
    const topDeck = new THREE.Mesh(frameGeo, stemMat);
    topDeck.position.y = 0.84;
    group.add(topDeck);

    const bottomPad = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.98), accentMat);
    bottomPad.position.y = 0.036;
    group.add(bottomPad);

    const waterGeo = new THREE.BoxGeometry(0.86, 0.42, 0.86, 8, 2, 8);
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 0.26;
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  } else if (isTower) {
    vaseTopY = 1.1;
    trayY = 2.15;
    bowlMountY = 2.32;
    waterFloorY = 0.1;
    waterSurfaceY = 0.6;
    waterBaseRadius = 0.33;

    const baseGeo = new THREE.BoxGeometry(0.9, 1.08, 0.9);
    const baseMesh = new THREE.Mesh(baseGeo, glassMat);
    baseMesh.position.y = 0.56;
    baseMesh.renderOrder = 2;
    group.add(baseMesh);

    const pillarGeo = new THREE.BoxGeometry(0.08, 1.12, 0.08);
    [
      [-0.43, -0.43],
      [0.43, -0.43],
      [-0.43, 0.43],
      [0.43, 0.43],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pillarGeo, stemMat);
      p.position.set(px, 0.57, pz);
      group.add(p);
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.96), accentMat);
    deck.position.y = 1.12;
    group.add(deck);

    waterMesh = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.82, 8, 2, 8), waterMat);
    waterMesh.position.y = 0.33;
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  } else if (isTripod) {
    vaseTopY = 1.35;
    trayY = 2.45;
    bowlMountY = 2.62;
    waterFloorY = 0.58;
    waterSurfaceY = 0.97;
    waterBaseRadius = 0.21;

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 1.44, 12), stemMat);
      leg.position.set(Math.cos(a) * 0.35, 0.69, Math.sin(a) * 0.35);
      leg.rotation.z = Math.cos(a) * 0.28;
      leg.rotation.x = -Math.sin(a) * 0.28;
      group.add(leg);

      // Rubber tripod foot pad seated flush at y = 0.018
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.03, 10), SHARED_GROMMET_MAT);
      foot.position.set(Math.cos(a) * 0.54, 0.032, Math.sin(a) * 0.54);
      group.add(foot);
    }

    const coreVase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.85, 24), glassMat);
    coreVase.position.y = 0.95;
    coreVase.renderOrder = 2;
    group.add(coreVase);

    waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.44, 24, 4), waterMat);
    waterMesh.position.y = 0.76;
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  } else {
    // Refined Lathe Vase Profile with Thick Crystal Base Heel & Rolled Glass Neck Lip
    const isBell =
      spec.silhouette === 'traditional-tall' ||
      spec.silhouette === 'pear-tall' ||
      spec.silhouette === 'bronze-totem';

    const pts: THREE.Vector2[] = isLotus
      ? [
          new THREE.Vector2(0.0, 0.018),
          new THREE.Vector2(0.55, 0.022),
          new THREE.Vector2(0.59, 0.065),
          new THREE.Vector2(0.66, 0.36),
          new THREE.Vector2(0.47, 0.76),
          new THREE.Vector2(0.255, 1.01),
          new THREE.Vector2(0.272, 1.045),
          new THREE.Vector2(0.24, 1.06),
        ]
      : isBell
      ? [
          new THREE.Vector2(0.0, 0.018),
          new THREE.Vector2(0.46, 0.022),
          new THREE.Vector2(0.5, 0.065),
          new THREE.Vector2(0.56, 0.32),
          new THREE.Vector2(0.45, 0.66),
          new THREE.Vector2(0.26, 0.94),
          new THREE.Vector2(0.235, 1.08),
          new THREE.Vector2(0.252, 1.115),
          new THREE.Vector2(0.222, 1.125),
        ]
      : [
          new THREE.Vector2(0.0, 0.018),
          new THREE.Vector2(0.43, 0.022),
          new THREE.Vector2(0.48, 0.065),
          new THREE.Vector2(0.62, 0.38),
          new THREE.Vector2(0.42, 0.78),
          new THREE.Vector2(0.235, 1.035),
          new THREE.Vector2(0.252, 1.072),
          new THREE.Vector2(0.222, 1.085),
        ];

    const segs = spec.silhouette === 'wood-crystal' || spec.silhouette === 'cage-crystal' ? 14 : 32;
    const vaseGeo = new THREE.LatheGeometry(pts, segs);
    const vaseMesh = new THREE.Mesh(vaseGeo, glassMat);
    vaseMesh.renderOrder = 2;
    vaseMesh.castShadow = false;
    group.add(vaseMesh);

    // Thick Glass Base Heel Refractive Ring
    const heelRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.45, 0.045, segs),
      glassMat
    );
    heelRing.position.y = 0.04;
    heelRing.renderOrder = 2;
    group.add(heelRing);

    if (spec.silhouette === 'cage-crystal') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 8), accentMat);
        bar.position.set(Math.cos(a) * 0.56, 0.42, Math.sin(a) * 0.56);
        group.add(bar);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 8, 28), accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.78;
      group.add(ring);
    }

    if (isLotus) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 6), accentMat);
        petal.position.set(Math.cos(a) * 0.58, 0.36, Math.sin(a) * 0.58);
        petal.rotation.z = Math.cos(a) * 0.35;
        petal.rotation.x = -Math.sin(a) * 0.35;
        group.add(petal);
      }
    }

    vaseTopY = isBell ? 1.12 : 1.08;
    const isShort = spec.silhouette === 'compact-steel' || spec.silhouette === 'cage-crystal';
    trayY = isShort ? 1.75 : isBell ? 2.52 : 2.26;
    bowlMountY = trayY + 0.16;

    const waterPts = [
      new THREE.Vector2(0.0, 0.065),
      new THREE.Vector2(0.43, 0.072),
      new THREE.Vector2(0.51, 0.34),
      new THREE.Vector2(0.41, 0.55),
      new THREE.Vector2(0.22, 0.55),
      new THREE.Vector2(0.0, 0.55),
    ];
    waterMesh = new THREE.Mesh(new THREE.LatheGeometry(waterPts, 24), waterMat);
    waterMesh.renderOrder = 1;
    group.add(waterMesh);

    // Subtle specular meniscus highlight ring on top of water surface
    meniscusMesh = new THREE.Mesh(SHARED_WATER_MENISCUS_GEO, SHARED_BUBBLE_MAT);
    meniscusMesh.rotation.x = Math.PI / 2;
    meniscusMesh.position.y = 0.548;
    waterMesh.add(meniscusMesh);
  }

  // Rising Buoyant Water Bubbles inside Vase (single InstancedMesh draw call)
  const bubbleCount = lowPowerGlass ? 18 : 34;
  const bubblesInstanced = new THREE.InstancedMesh(
    SHARED_BUBBLE_GEO,
    SHARED_BUBBLE_MAT,
    bubbleCount
  );
  bubblesInstanced.frustumCulled = false;
  const bubbleParticles: WaterBubbleParticle[] = [];
  const dummyMat = new THREE.Matrix4();
  for (let i = 0; i < bubbleCount; i++) {
    const isMicro = i < (lowPowerGlass ? 5 : 8);
    const a = (i / bubbleCount) * Math.PI * 2 + (i % 3) * 0.45;
    const baseR = isMicro
      ? waterBaseRadius * (0.35 + ((i * 19) % 10) * 0.055)
      : Math.min(waterBaseRadius * 0.85, 0.055 + (i % 5) * 0.048);
    const particle: WaterBubbleParticle = {
      baseR,
      angle: a,
      speed: isMicro ? 0.18 + (i % 3) * 0.08 : 0.72 + (i % 5) * 0.24,
      offset: i * 0.27,
      scale: isMicro ? 0.38 + (i % 3) * 0.12 : 0.65 + (i % 4) * 0.28,
      wobbleFreq: 3.2 + (i % 4) * 1.4,
      wobbleAmp: isMicro ? 0.012 : 0.028 + (i % 3) * 0.01,
      isMicro,
    };
    bubbleParticles.push(particle);
    dummyMat.makeScale(0, 0, 0);
    bubblesInstanced.setMatrixAt(i, dummyMat);
  }
  bubblesInstanced.instanceMatrix.needsUpdate = true;
  bubblesGroup.add(bubblesInstanced);
  bubblesGroup.visible = true;
  group.add(bubblesGroup);

  // Optional Base LED Light
  let ledLight: THREE.PointLight | undefined;
  if (spec.ledColor) {
    ledLight = new THREE.PointLight(new THREE.Color(spec.ledColor), 1.4, 2.8);
    ledLight.position.set(0, 0.35, 0);
    group.add(ledLight);
  }

  // 2. Submerged Downstem + Machined Slotted Diffuser
  const downstem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, vaseTopY + 0.02, 16),
    stemMat
  );
  downstem.position.y = vaseTopY * 0.55;
  group.add(downstem);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.11, 16), accentMat);
  diffuser.position.y = 0.16;
  group.add(diffuser);

  const diffuserRing = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.008, 6, 16), stemMat);
  diffuserRing.rotation.x = Math.PI / 2;
  diffuserRing.position.y = 0.16;
  group.add(diffuserRing);

  // 3. Vase Neck Seal Gasket + Sculpted Heart / Hub + Purge & Hose Ports
  if (!isCube && !isTower && !isTripod) {
    const neckSeal = new THREE.Mesh(SHARED_RING_SEAL_GEO, SHARED_GROMMET_MAT);
    neckSeal.rotation.x = Math.PI / 2;
    neckSeal.position.y = vaseTopY - 0.01;
    group.add(neckSeal);

    const neckCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.252, 0.045, 24),
      accentMat
    );
    neckCollar.position.y = vaseTopY + 0.005;
    group.add(neckCollar);
  }

  const hubPts = [
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.242, 0.0),
    new THREE.Vector2(0.252, 0.035),
    new THREE.Vector2(0.245, 0.145),
    new THREE.Vector2(0.195, 0.185),
    new THREE.Vector2(0.068, 0.195),
  ];
  const hub = new THREE.Mesh(new THREE.LatheGeometry(hubPts, 24), stemMat);
  hub.position.y = vaseTopY + 0.01;
  hub.castShadow = true;
  group.add(hub);

  const purgeOrigins = [
    new THREE.Vector3(-0.24, vaseTopY + 0.1, 0),
    new THREE.Vector3(0.24, vaseTopY + 0.1, 0),
  ];

  // Seated Hose Port Boss + Knurled Ferrule Collar
  const hosePort = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.16, 14), accentMat);
  hosePort.rotation.z = -Math.PI / 3;
  hosePort.position.set(0.21, vaseTopY + 0.105, 0);
  group.add(hosePort);

  const portFerrule = new THREE.Mesh(SHARED_PORT_FERRULE_GEO, stemMat);
  portFerrule.rotation.z = -Math.PI / 3;
  portFerrule.position.set(0.255, vaseTopY + 0.13, 0);
  group.add(portFerrule);

  // Purge Valve Chamber + Machined Cap
  const purgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.13, 14), accentMat);
  purgeCap.rotation.z = Math.PI / 3;
  purgeCap.position.set(-0.21, vaseTopY + 0.105, 0);
  group.add(purgeCap);

  // 4. Sculpted Vertical Stem (unique silhouette accents per model, zero gaps)
  const stemStartY = vaseTopY + 0.2;
  const stemHeight = Math.max(0.25, trayY - stemStartY);
  const stemCenterY = stemStartY + stemHeight / 2;

  const coreShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.062, stemHeight, 20),
    stemMat
  );
  coreShaft.position.y = stemCenterY;
  coreShaft.castShadow = true;
  group.add(coreShaft);

  // Lower stem transition collar
  const stemBaseCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.088, 0.055, 20),
    accentMat
  );
  stemBaseCollar.position.y = stemStartY + 0.02;
  group.add(stemBaseCollar);

  if (spec.silhouette === 'traditional-tall' || spec.silhouette === 'pear-tall') {
    const bulbCount = spec.silhouette === 'pear-tall' ? 2 : 3;
    for (let i = 0; i < bulbCount; i++) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.135 - i * 0.014, 20, 16),
        spec.silhouette === 'pear-tall' ? sleeveMat : stemMat
      );
      bulb.scale.set(1, 1.28, 1);
      bulb.position.y = vaseTopY + 0.38 + i * (stemHeight / bulbCount);
      bulb.castShadow = true;
      group.add(bulb);

      const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.011, 8, 20), accentMat);
      trimRing.rotation.x = Math.PI / 2;
      trimRing.position.y = bulb.position.y - 0.15;
      group.add(trimRing);
    }
  } else if (
    spec.silhouette === 'wood-crystal' ||
    spec.silhouette === 'resin-sleeve' ||
    spec.silhouette === 'matte-purge'
  ) {
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.122, stemHeight * 0.8, 24),
      sleeveMat
    );
    sleeve.position.y = stemCenterY;
    sleeve.castShadow = true;
    group.add(sleeve);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.017, 12, 24), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = trayY - 0.11;
    group.add(collar);
  } else if (spec.silhouette === 'bronze-totem') {
    const totem = new THREE.Mesh(new THREE.TorusKnotGeometry(0.11, 0.032, 48, 10), accentMat);
    totem.position.y = stemCenterY;
    group.add(totem);
  } else if (spec.silhouette === 'german-steel' || spec.silhouette === 'compact-steel') {
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.038, 24), accentMat);
      fin.position.y = stemCenterY - 0.14 + i * 0.14;
      group.add(fin);
    }
  }

  // 5. Tray Support Shoulder + Rolled-Lip Ash Tray + Tapered Bowl Port + Silicone Grommet
  const trayShoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.072, 0.045, 20),
    accentMat
  );
  trayShoulder.position.y = trayY - 0.018;
  group.add(trayShoulder);

  const trayPts = [
    new THREE.Vector2(0.055, 0),
    new THREE.Vector2(0.32, 0.012),
    new THREE.Vector2(0.455, 0.055),
    new THREE.Vector2(0.472, 0.068),
    new THREE.Vector2(0.455, 0.076),
    new THREE.Vector2(0.435, 0.062),
    new THREE.Vector2(0.3, 0.026),
    new THREE.Vector2(0.055, 0.022),
  ];
  const trayMesh = new THREE.Mesh(new THREE.LatheGeometry(trayPts, 32), stemMat);
  trayMesh.position.y = trayY;
  trayMesh.castShadow = true;
  trayMesh.receiveShadow = true;
  group.add(trayMesh);

  const portNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.14, 18), stemMat);
  portNeck.position.y = trayY + 0.075;
  group.add(portNeck);

  const grommet = new THREE.Mesh(SHARED_GROMMET_GEO, SHARED_GROMMET_MAT);
  grommet.position.y = bowlMountY - 0.02;
  group.add(grommet);

  // 6. Braided/Soft-Touch Silicone Hose + Anti-Kink Spring + Multi-Part Ergonomic Mouthpiece
  let hoseTube = new THREE.Mesh();
  const mouthpieceGroup = new THREE.Group();
  const mouthpieceBasePos = new THREE.Vector3(0.55, 0.65, 1.15);

  if (includeHose) {
    // Anti-kink steel spring rings wrapping the hose exit at the hub port
    for (let s = 0; s < 3; s++) {
      const springRing = new THREE.Mesh(SHARED_HOSE_SPRING_GEO, accentMat);
      springRing.position.set(0.28 + s * 0.036, vaseTopY + 0.12 - s * 0.01, 0.015 + s * 0.014);
      springRing.rotation.y = -0.35;
      springRing.rotation.z = Math.PI / 2 - 0.3;
      group.add(springRing);
    }

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.25, vaseTopY + 0.125, 0),
      new THREE.Vector3(0.75, vaseTopY + 0.05, 0.35),
      new THREE.Vector3(0.95, 0.24, 0.65),
      new THREE.Vector3(0.65, 0.18, 1.04),
      new THREE.Vector3(0.55, 0.65, 1.15),
    ]);
    hoseTube = new THREE.Mesh(
      new THREE.TubeGeometry(hoseCurve, 32, 0.035, 12, false),
      hoseMat
    );
    hoseTube.castShadow = true;
    group.add(hoseTube);

    // Multi-part ergonomic mouthpiece handle (customizable finish)
    const mpFinish = customization?.mouthpieceFinish ?? 'match-stem';
    const mpGripMat =
      mpFinish === 'match-stem'
        ? accentMat
        : new THREE.MeshPhysicalMaterial({
            color:
              mpFinish === 'carbon-black'
                ? '#18181B'
                : mpFinish === 'royal-gold'
                ? '#EAB308'
                : '#EA580C',
            metalness: mpFinish === 'amber-acrylic' ? 0.08 : mpFinish === 'royal-gold' ? 0.94 : 0.42,
            roughness: mpFinish === 'amber-acrylic' ? 0.12 : mpFinish === 'royal-gold' ? 0.18 : 0.46,
            clearcoat: mpFinish === 'amber-acrylic' ? 1.0 : 0.38,
            envMapIntensity: 1.32,
          });
    const mpTipMat = mpFinish === 'royal-gold' ? mpGripMat : stemMat;

    const bottomFerrule = new THREE.Mesh(SHARED_HANDLE_FERRULE_GEO, mpTipMat);
    bottomFerrule.position.y = 0.015;
    mouthpieceGroup.add(bottomFerrule);

    const handleGrip = new THREE.Mesh(SHARED_HANDLE_GRIP_GEO, mpGripMat);
    handleGrip.position.y = 0.02;
    handleGrip.castShadow = true;
    mouthpieceGroup.add(handleGrip);

    const gripRingLow = new THREE.Mesh(SHARED_HANDLE_RING_GEO, mpTipMat);
    gripRingLow.rotation.x = Math.PI / 2;
    gripRingLow.position.y = 0.06;
    mouthpieceGroup.add(gripRingLow);

    const gripRingHigh = new THREE.Mesh(SHARED_HANDLE_RING_GEO, mpTipMat);
    gripRingHigh.rotation.x = Math.PI / 2;
    gripRingHigh.position.y = 0.48;
    mouthpieceGroup.add(gripRingHigh);

    const handleTip = new THREE.Mesh(SHARED_HANDLE_TIP_GEO, mpTipMat);
    handleTip.position.y = 0.56;
    mouthpieceGroup.add(handleTip);

    const tipBore = new THREE.Mesh(SHARED_HANDLE_BORE_GEO, SHARED_HOLE_MAT);
    tipBore.position.y = 0.678;
    mouthpieceGroup.add(tipBore);

    mouthpieceGroup.position.copy(mouthpieceBasePos);
    mouthpieceGroup.rotation.set(0.35, 0, -0.15);
    group.add(mouthpieceGroup);
  }

  // Freeze static sub-meshes to skip redundant per-frame matrix recomputation
  group.children.forEach((child) => {
    if (
      child !== waterMesh &&
      child !== bubblesGroup &&
      child !== mouthpieceGroup
    ) {
      freezeStatic(child);
    }
  });

  return {
    group,
    bowlMountY,
    waterMesh,
    waterBaseScaleY: 1,
    waterFloorY,
    waterSurfaceY,
    waterBaseRadius,
    meniscusMesh,
    bubblesGroup,
    bubblesInstanced,
    bubbleParticles,
    hoseTube,
    mouthpieceGroup,
    mouthpieceBasePos,
    purgeOrigins,
    ledLight,
    glassMaterial: glassMat,
    metalMaterials: [stemMat, accentMat],
  };
}

export function buildBowlMesh(
  spec: BowlSpec,
  isSoftwareGl: boolean,
  lowPowerGlass = false,
  maxAniso = 4,
  allowTransmission = false
): {
  group: THREE.Group;
  tobaccoBedY: number;
  foilY: number;
} {
  const group = new THREE.Group();
  group.name = `bowl-${spec.id}`;
  const skipTransmission = isSoftwareGl || lowPowerGlass || !allowTransmission;
  const details = registerSurfaceDetailsAsShared(maxAniso);

  const isRawClay = spec.id === 'egyptian-clay' || spec.id === 'solaris-mercury';
  const isGlazedPhunnel =
    spec.id === 'oblako-phunnel-m' ||
    spec.id === 'hookahjohn-harmony' ||
    spec.id === 'alpaca-rook';

  const bodyMat = spec.isGlass
    ? new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#E2E8F0'),
        roughness: 0.06,
        roughnessMap: details.glassRoughness,
        transmission: skipTransmission ? 0 : 0.88,
        transparent: true,
        opacity: skipTransmission ? 0.5 : 1,
        ior: 1.48,
        thickness: 0.35,
        clearcoat: 1.0,
        envMapIntensity: 1.45,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.primaryColor),
        roughness: isRawClay ? 0.84 : spec.id === 'silicone-vortex' ? 0.65 : 0.22,
        roughnessMap: details.ceramicRoughness,
        bumpMap: details.ceramicBump,
        bumpScale: isRawClay ? 0.005 : 0.0022,
        metalness: 0.04,
        clearcoat: isGlazedPhunnel ? 0.92 : isRawClay ? 0.04 : 0.25,
        clearcoatRoughness: isGlazedPhunnel ? 0.07 : 0.35,
        envMapIntensity: isGlazedPhunnel ? 1.25 : 0.85,
      });

  const rimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.rimColor),
    roughness: isRawClay ? 0.72 : 0.2,
    roughnessMap: details.ceramicRoughness,
    bumpMap: details.ceramicBump,
    bumpScale: 0.002,
    metalness: 0.08,
    clearcoat: isRawClay ? 0.12 : 0.88,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.2,
  });

  // Refined Ergonomic Bowl Profile (recessed grommet socket + hand-thrown belly + foil rim lip)
  const pts = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.122, 0.032),
    new THREE.Vector2(0.092, 0.145),
    new THREE.Vector2(0.195, 0.22),
    new THREE.Vector2(0.278, 0.295),
    new THREE.Vector2(0.304, 0.415),
    new THREE.Vector2(0.285, 0.442),
    new THREE.Vector2(0.258, 0.435),
    new THREE.Vector2(0.242, 0.405),
    new THREE.Vector2(0.215, 0.285),
    new THREE.Vector2(0.062, 0.228),
  ];

  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), bodyMat);
  cup.castShadow = true;
  cup.receiveShadow = true;
  group.add(cup);

  // Raw Unglazed Terracotta Lower Foot Accent on Glazed Ceramic Phunnel Bowls
  if (isGlazedPhunnel) {
    const footPts = [
      new THREE.Vector2(0.07, 0.0),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.126, 0.034),
      new THREE.Vector2(0.102, 0.105),
      new THREE.Vector2(0.085, 0.105),
    ];
    const footMesh = new THREE.Mesh(
      new THREE.LatheGeometry(footPts, 24),
      SHARED_TERRACOTTA_FOOT_MAT
    );
    group.add(footMesh);
  }

  // Decorative Glaze Rim Band + Subtle Foil Grip Lip
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.276, 0.02, 12, 32), rimMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.425;
  group.add(rimTorus);

  // Interior Sculpted Spire for Phunnel/Vortex or Recessed Airway Holes for Egyptian/Solaris
  if (spec.isPhunnel) {
    const spirePts = [
      new THREE.Vector2(0.072, 0.0),
      new THREE.Vector2(0.064, 0.07),
      new THREE.Vector2(0.056, 0.155),
      new THREE.Vector2(0.044, 0.172),
      new THREE.Vector2(0.03, 0.165),
      new THREE.Vector2(0.028, 0.06),
    ];
    const spire = new THREE.Mesh(new THREE.LatheGeometry(spirePts, 20), rimMat);
    spire.position.y = 0.225;
    group.add(spire);

    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.165, 14),
      SHARED_HOLE_MAT
    );
    hole.position.y = 0.305;
    group.add(hole);

    // Signature Alpaca Rook 4-notch airflow channels across spire crown
    if (spec.id === 'alpaca-rook') {
      const notchGeo = new THREE.BoxGeometry(0.016, 0.022, 0.095);
      const n1 = new THREE.Mesh(notchGeo, SHARED_HOLE_MAT);
      n1.position.y = 0.392;
      const n2 = new THREE.Mesh(notchGeo, SHARED_HOLE_MAT);
      n2.position.y = 0.392;
      n2.rotation.y = Math.PI / 2;
      group.add(n1, n2);
    }
  } else {
    const holeGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.035, 10);
    const coords = [
      [0, 0],
      [0.088, 0.058],
      [-0.088, 0.058],
      [0.058, -0.088],
      [-0.058, -0.088],
    ];
    coords.forEach(([hx, hz]) => {
      const hMesh = new THREE.Mesh(holeGeo, SHARED_HOLE_MAT);
      hMesh.position.set(hx, 0.232, hz);
      group.add(hMesh);
    });
  }

  group.children.forEach((child) => freezeStatic(child));

  return {
    group,
    tobaccoBedY: 0.29,
    foilY: 0.435,
  };
}

export function createCoalShaderMaterial(spec: CoalSpec): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 0 }, // 0..1
      uBowlHeat: { value: 0.5 }, // 0..1 ambient bowl heat modulation
      uInhale: { value: 0 }, // 0..1
      uAsh: { value: 0 }, // 0..1
      uAshRate: { value: spec.ashRate },
      uSilver: { value: spec.isSilverCoated ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uHeat;
      uniform float uBowlHeat;
      uniform float uInhale;
      uniform float uAsh;
      uniform float uAshRate;
      uniform float uSilver;

      varying vec3 vLocalPos;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm2(vec2 p) {
        return noise(p) * 0.65 + noise(p * 2.15 + 7.3) * 0.35;
      }

      void main() {
        vec2 sampleCoord = vLocalPos.xz * 34.0 + vec2(vLocalPos.y * 19.0, -vLocalPos.y * 13.0);
        float grain = fbm2(sampleCoord * 1.4);
        float fissureRaw = noise(sampleCoord * 0.85 + vec2(uTime * 0.04, -uTime * 0.03));
        float crack = smoothstep(0.52, 0.84, fissureRaw);

        // Base compressed coconut / natural wood / silver-coated charcoal
        vec3 coldCoal = mix(vec3(0.065, 0.06, 0.058), vec3(0.70, 0.74, 0.78), uSilver * 0.84);
        coldCoal *= (0.72 + grain * 0.42);

        // Bottom-up ignition progression + gentle thermal convection breathing
        float heightNorm = clamp((vLocalPos.y + 0.055) / 0.11, 0.0, 1.0);
        float heatFront = smoothstep(heightNorm - 0.24, heightNorm + 0.16, uHeat * 1.2);
        float thermal = clamp(uHeat * (0.78 + uBowlHeat * 0.24) + uInhale * 0.28, 0.0, 1.25);

        // Physically inspired blackbody temperature curve:
        // dark cherry -> bright ember orange -> incandescent amber-white on oxygen draw
        float breath = 0.88 + sin(uTime * 3.6 + grain * 6.28) * 0.12;
        vec3 emberCherry = vec3(0.52, 0.05, 0.01);
        vec3 emberOrange = vec3(0.98, 0.38, 0.04);
        vec3 emberAmber = vec3(1.0, 0.66, 0.16);
        vec3 emberWhiteHot = vec3(1.0, 0.92, 0.56);

        float tCurve = clamp(thermal * breath, 0.0, 1.2);
        vec3 glowCol = mix(emberCherry, emberOrange, smoothstep(0.18, 0.65, tCurve));
        glowCol = mix(glowCol, emberAmber, smoothstep(0.65, 1.05, tCurve));
        glowCol = mix(glowCol, emberWhiteHot, clamp((uInhale * 0.78 + max(0.0, tCurve - 0.9)) * crack, 0.0, 0.92));

        vec3 col = mix(coldCoal, glowCol, heatFront * (0.58 + 0.42 * crack));

        // Layered flaky ash crust across outer ridges; fissures glow cleanly beneath
        float ashNoise = fbm2(sampleCoord * 1.8 + 3.1);
        float ashMask = clamp(uAsh * uAshRate * (0.35 + ashNoise * 0.72) * (1.0 - uInhale * 0.52), 0.0, 0.82);
        vec3 ashCol = mix(vec3(0.62, 0.61, 0.60), vec3(0.84, 0.83, 0.81), ashNoise);
        col = mix(col, ashCol, ashMask * (1.0 - crack * 0.74));

        // Subtle directional shading + Fresnel rim ember bleed
        vec3 viewDir = normalize(-vViewPos);
        vec3 nrm = normalize(vNormal);
        float light = max(0.32, dot(nrm, normalize(vec3(0.4, 0.9, 0.5))));
        float rim = pow(1.0 - max(0.0, dot(nrm, viewDir)), 2.5);
        vec3 rimGlow = emberOrange * rim * heatFront * (0.24 + uInhale * 0.45);

        vec3 finalCol = col * mix(light, 1.26, heatFront * 0.78) + rimGlow;
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

export function buildCoalPieceMesh(spec: CoalSpec): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
} {
  let geo: THREE.BufferGeometry;

  switch (spec.shape) {
    case 'cube-xl':
      geo = new THREE.BoxGeometry(0.118, 0.118, 0.118, 2, 2, 2);
      break;
    case 'rect-silver':
      geo = new THREE.BoxGeometry(0.115, 0.072, 0.088, 2, 2, 2);
      break;
    case 'flat':
      geo = new THREE.BoxGeometry(0.105, 0.056, 0.105, 2, 2, 2);
      break;
    case 'disc':
      geo = new THREE.CylinderGeometry(0.072, 0.075, 0.042, 20);
      break;
    case 'disc-xl':
      geo = new THREE.CylinderGeometry(0.088, 0.092, 0.048, 22);
      break;
    case 'hex':
      geo = new THREE.CylinderGeometry(0.06, 0.06, 0.125, 6);
      break;
    case 'quarter': {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.absarc(0, 0, 0.125, 0, Math.PI * 0.52, false);
      shape.lineTo(0, 0);
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      geo.center();
      geo.rotateX(Math.PI / 2);
      break;
    }
    case 'lump': {
      geo = new THREE.IcosahedronGeometry(0.074, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const jitter = 0.8 + ((i * 37) % 10) * 0.045;
        pos.setXYZ(i, vx * jitter, vy * 0.72 * jitter, vz * jitter);
      }
      geo.computeVertexNormals();
      break;
    }
    case 'cube':
    default:
      geo = new THREE.BoxGeometry(0.1, 0.1, 0.1, 2, 2, 2);
      break;
  }

  const material = createCoalShaderMaterial(spec);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return { mesh, material };
}
