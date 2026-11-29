import * as THREE from 'three';
import { BowlSpec, CoalSpec, HookahSpec } from '../types/hookah';

export interface BuiltHookahRefs {
  group: THREE.Group;
  bowlMountY: number;
  waterMesh: THREE.Mesh;
  waterBaseScaleY: number;
  bubblesGroup: THREE.Group;
  hoseTube: THREE.Mesh;
  mouthpieceGroup: THREE.Group;
  purgeOrigins: THREE.Vector3[];
  ledLight?: THREE.PointLight;
}

const SHARED_BUBBLE_GEO = new THREE.SphereGeometry(0.022, 8, 8);
const SHARED_BUBBLE_MAT = new THREE.MeshStandardMaterial({
  color: 0xe0f2fe,
  roughness: 0.1,
  transparent: true,
  opacity: 0.72,
});
const SHARED_GROMMET_MAT = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
const SHARED_HOSE_MAT = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
const SHARED_HOLE_MAT = new THREE.MeshBasicMaterial({ color: 0x050505 });

export const SHARED_BUILDER_RESOURCES = new Set<unknown>([
  SHARED_BUBBLE_GEO,
  SHARED_BUBBLE_MAT,
  SHARED_GROMMET_MAT,
  SHARED_HOSE_MAT,
  SHARED_HOLE_MAT,
]);

function freezeStatic(obj: THREE.Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

export function buildHookahMesh(
  spec: HookahSpec,
  isSoftwareGl: boolean,
  includeHose = true,
  lowPowerGlass = false
): BuiltHookahRefs {
  const group = new THREE.Group();
  group.name = `hookah-${spec.id}`;
  const skipTransmission = isSoftwareGl || lowPowerGlass;

  const stemMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.stemColor),
    metalness: spec.silhouette === 'wood-crystal' ? 0.15 : 0.88,
    roughness: spec.silhouette === 'matte-purge' ? 0.45 : spec.silhouette === 'wood-crystal' ? 0.52 : 0.18,
    clearcoat: spec.silhouette === 'wood-crystal' ? 0.6 : 0.25,
    anisotropy: 0.65,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentColor),
    metalness: 0.85,
    roughness: 0.22,
  });

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.sleeveColor ?? spec.accentColor),
    metalness: spec.silhouette === 'resin-sleeve' ? 0.1 : 0.35,
    roughness: spec.silhouette === 'wood-crystal' ? 0.48 : 0.22,
    clearcoat: spec.silhouette === 'resin-sleeve' ? 0.9 : 0.4,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.glassColor),
    metalness: 0.0,
    roughness: 0.06,
    transmission: skipTransmission ? 0 : 0.9,
    transparent: true,
    opacity: skipTransmission ? 0.36 : 1.0,
    ior: 1.52,
    thickness: 0.8,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.ledColor ?? '#7DD3FC'),
    metalness: 0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.48,
    ior: 1.33,
    depthWrite: false,
  });

  const isCube = spec.silhouette === 'acrylic-cube' || spec.silhouette === 'magnetic-cube';
  const isTower = spec.silhouette === 'square-tower';
  const isTripod = spec.silhouette === 'tripod-carbine';
  const isLotus = spec.silhouette === 'lotus-futuristic';

  let vaseTopY = 1.05;
  let trayY = 2.35;
  let bowlMountY = 2.52;

  // 1. Glass Base + Internal Water + Bubbles
  let waterMesh: THREE.Mesh;
  const bubblesGroup = new THREE.Group();

  if (isCube) {
    vaseTopY = 0.85;
    trayY = 1.35;
    bowlMountY = 1.48;

    const cubeGeo = new THREE.BoxGeometry(0.95, 0.82, 0.95);
    const cubeMesh = new THREE.Mesh(cubeGeo, glassMat);
    cubeMesh.position.y = 0.42;
    cubeMesh.renderOrder = 2;
    group.add(cubeMesh);

    const frameGeo = new THREE.BoxGeometry(0.98, 0.07, 0.98);
    const topDeck = new THREE.Mesh(frameGeo, stemMat);
    topDeck.position.y = 0.84;
    group.add(topDeck);

    const bottomPad = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.98), accentMat);
    bottomPad.position.y = 0.02;
    group.add(bottomPad);

    const waterGeo = new THREE.BoxGeometry(0.86, 0.42, 0.86);
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 0.25;
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  } else if (isTower) {
    vaseTopY = 1.1;
    trayY = 2.15;
    bowlMountY = 2.32;

    const baseGeo = new THREE.BoxGeometry(0.9, 1.08, 0.9);
    const baseMesh = new THREE.Mesh(baseGeo, glassMat);
    baseMesh.position.y = 0.55;
    baseMesh.renderOrder = 2;
    group.add(baseMesh);

    // Architectural square corner pillars
    const pillarGeo = new THREE.BoxGeometry(0.08, 1.12, 0.08);
    [
      [-0.43, -0.43],
      [0.43, -0.43],
      [-0.43, 0.43],
      [0.43, 0.43],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pillarGeo, stemMat);
      p.position.set(px, 0.56, pz);
      group.add(p);
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.96), accentMat);
    deck.position.y = 1.12;
    group.add(deck);

    waterMesh = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.82), waterMat);
    waterMesh.position.y = 0.32;
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  } else if (isTripod) {
    vaseTopY = 1.35;
    trayY = 2.45;
    bowlMountY = 2.62;

    // 3 tactical tripod legs
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 1.45, 12), stemMat);
      leg.position.set(Math.cos(a) * 0.35, 0.68, Math.sin(a) * 0.35);
      leg.rotation.z = Math.cos(a) * 0.28;
      leg.rotation.x = -Math.sin(a) * 0.28;
      group.add(leg);
    }

    const coreVase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.85, 24), glassMat);
    coreVase.position.y = 0.95;
    coreVase.renderOrder = 2;
    group.add(coreVase);

    waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.44, 20), waterMat);
    waterMesh.position.y = 0.76;
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  } else {
    // Lathe Vase Profile (Bell, Cut Crystal, Wide German Bell, Teardrop, Lotus)
    const isBell =
      spec.silhouette === 'traditional-tall' ||
      spec.silhouette === 'pear-tall' ||
      spec.silhouette === 'bronze-totem';
    const isLotusShape = isLotus;

    const pts: THREE.Vector2[] = isLotusShape
      ? [
          new THREE.Vector2(0.0, 0.02),
          new THREE.Vector2(0.56, 0.04),
          new THREE.Vector2(0.66, 0.35),
          new THREE.Vector2(0.48, 0.75),
          new THREE.Vector2(0.24, 1.05),
        ]
      : isBell
      ? [
          new THREE.Vector2(0.0, 0.02),
          new THREE.Vector2(0.48, 0.04),
          new THREE.Vector2(0.56, 0.32),
          new THREE.Vector2(0.45, 0.66),
          new THREE.Vector2(0.25, 0.94),
          new THREE.Vector2(0.22, 1.12),
        ]
      : [
          new THREE.Vector2(0.0, 0.02),
          new THREE.Vector2(0.44, 0.04),
          new THREE.Vector2(0.62, 0.38),
          new THREE.Vector2(0.42, 0.78),
          new THREE.Vector2(0.22, 1.08),
        ];

    const segs = spec.silhouette === 'wood-crystal' || spec.silhouette === 'cage-crystal' ? 12 : 32;
    const vaseGeo = new THREE.LatheGeometry(pts, segs);
    const vaseMesh = new THREE.Mesh(vaseGeo, glassMat);
    vaseMesh.renderOrder = 2;
    vaseMesh.castShadow = true;
    group.add(vaseMesh);

    if (spec.silhouette === 'cage-crystal') {
      // MYA QT chrome wire cage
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

    if (isLotusShape) {
      // Kaloud Krysalis gold lotus petals cradling glass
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
      new THREE.Vector2(0.0, 0.05),
      new THREE.Vector2(0.43, 0.06),
      new THREE.Vector2(0.51, 0.34),
      new THREE.Vector2(0.41, 0.55),
      new THREE.Vector2(0.0, 0.55),
    ];
    waterMesh = new THREE.Mesh(new THREE.LatheGeometry(waterPts, 24), waterMat);
    waterMesh.renderOrder = 1;
    group.add(waterMesh);
  }

  // Rising Water Bubbles inside Vase (reuses shared geometry & material)
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(SHARED_BUBBLE_GEO, SHARED_BUBBLE_MAT);
    const a = (i / 16) * Math.PI * 2;
    const r = 0.08 + (i % 3) * 0.09;
    b.position.set(Math.cos(a) * r, 0.12 + (i % 5) * 0.09, Math.sin(a) * r);
    b.userData = { baseR: r, angle: a, speed: 0.8 + (i % 4) * 0.35, offset: i * 0.37 };
    bubblesGroup.add(b);
  }
  bubblesGroup.visible = false;
  group.add(bubblesGroup);

  // Optional Base LED Light
  let ledLight: THREE.PointLight | undefined;
  if (spec.ledColor) {
    ledLight = new THREE.PointLight(new THREE.Color(spec.ledColor), 1.4, 2.8);
    ledLight.position.set(0, 0.35, 0);
    group.add(ledLight);
  }

  // 2. Submerged Downstem + Diffuser
  const downstem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, vaseTopY + 0.15, 16),
    stemMat
  );
  downstem.position.y = vaseTopY * 0.52;
  group.add(downstem);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.1, 16), accentMat);
  diffuser.position.y = 0.15;
  group.add(diffuser);

  // 3. Heart / Hub + Purge Valves
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.18, 24), stemMat);
  hub.position.y = vaseTopY + 0.08;
  hub.castShadow = true;
  group.add(hub);

  const purgeOrigins = [
    new THREE.Vector3(-0.24, vaseTopY + 0.1, 0),
    new THREE.Vector3(0.24, vaseTopY + 0.1, 0),
  ];

  // Purge valve port & hose adapter
  const hosePort = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 12), accentMat);
  hosePort.rotation.z = -Math.PI / 3;
  hosePort.position.set(0.22, vaseTopY + 0.1, 0);
  group.add(hosePort);

  const purgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.12, 12), accentMat);
  purgeCap.rotation.z = Math.PI / 3;
  purgeCap.position.set(-0.22, vaseTopY + 0.1, 0);
  group.add(purgeCap);

  // 4. Sculpted Vertical Stem (unique silhouette accents per model!)
  const stemHeight = trayY - (vaseTopY + 0.15);
  const stemCenterY = vaseTopY + 0.15 + stemHeight / 2;

  const coreShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, stemHeight, 20),
    stemMat
  );
  coreShaft.position.y = stemCenterY;
  coreShaft.castShadow = true;
  group.add(coreShaft);

  if (spec.silhouette === 'traditional-tall' || spec.silhouette === 'pear-tall') {
    const bulbCount = spec.silhouette === 'pear-tall' ? 2 : 3;
    for (let i = 0; i < bulbCount; i++) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 - i * 0.015, 20, 16),
        spec.silhouette === 'pear-tall' ? sleeveMat : stemMat
      );
      bulb.scale.set(1, 1.3, 1);
      bulb.position.y = vaseTopY + 0.35 + i * (stemHeight / bulbCount);
      bulb.castShadow = true;
      group.add(bulb);
    }
  } else if (
    spec.silhouette === 'wood-crystal' ||
    spec.silhouette === 'resin-sleeve' ||
    spec.silhouette === 'matte-purge'
  ) {
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.125, stemHeight * 0.78, 24),
      sleeveMat
    );
    sleeve.position.y = stemCenterY;
    sleeve.castShadow = true;
    group.add(sleeve);

    // Purge ring collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 12, 24), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = trayY - 0.12;
    group.add(collar);
  } else if (spec.silhouette === 'bronze-totem') {
    const totem = new THREE.Mesh(new THREE.TorusKnotGeometry(0.11, 0.032, 48, 10), accentMat);
    totem.position.y = stemCenterY;
    group.add(totem);
  } else if (spec.silhouette === 'german-steel' || spec.silhouette === 'compact-steel') {
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 24), accentMat);
      fin.position.y = stemCenterY - 0.15 + i * 0.15;
      group.add(fin);
    }
  }

  // 5. Ash Tray (LatheGeometry with raised lip)
  const trayPts = [
    new THREE.Vector2(0.05, 0),
    new THREE.Vector2(0.32, 0.01),
    new THREE.Vector2(0.46, 0.055),
    new THREE.Vector2(0.47, 0.07),
    new THREE.Vector2(0.44, 0.06),
    new THREE.Vector2(0.3, 0.025),
    new THREE.Vector2(0.05, 0.02),
  ];
  const trayMesh = new THREE.Mesh(new THREE.LatheGeometry(trayPts, 32), stemMat);
  trayMesh.position.y = trayY;
  trayMesh.castShadow = true;
  trayMesh.receiveShadow = true;
  group.add(trayMesh);

  // Upper Bowl Port + Black Silicone Grommet
  const portNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.14, 16), stemMat);
  portNeck.position.y = trayY + 0.08;
  group.add(portNeck);

  const grommet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.072, 0.09, 16),
    SHARED_GROMMET_MAT
  );
  grommet.position.y = bowlMountY - 0.02;
  group.add(grommet);

  // 6. Flexible Silicone Hose + Ornate Mouthpiece Handle
  let hoseTube = new THREE.Mesh();
  const mouthpieceGroup = new THREE.Group();

  if (includeHose) {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.25, vaseTopY + 0.11, 0),
      new THREE.Vector3(0.75, vaseTopY + 0.05, 0.35),
      new THREE.Vector3(0.95, 0.25, 0.65),
      new THREE.Vector3(0.65, 0.18, 1.05),
      new THREE.Vector3(0.55, 0.65, 1.15),
    ]);
    hoseTube = new THREE.Mesh(
      new THREE.TubeGeometry(hoseCurve, 28, 0.036, 10, false),
      SHARED_HOSE_MAT
    );
    hoseTube.castShadow = true;
    group.add(hoseTube);

    const handleShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.038, 0.58, 14),
      accentMat
    );
    handleShaft.position.y = 0.26;
    mouthpieceGroup.add(handleShaft);

    const handleTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.026, 0.12, 12),
      stemMat
    );
    handleTip.position.y = 0.6;
    mouthpieceGroup.add(handleTip);

    mouthpieceGroup.position.set(0.55, 0.65, 1.15);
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
    bubblesGroup,
    hoseTube,
    mouthpieceGroup,
    purgeOrigins,
    ledLight,
  };
}

export function buildBowlMesh(
  spec: BowlSpec,
  isSoftwareGl: boolean,
  lowPowerGlass = false
): {
  group: THREE.Group;
  tobaccoBedY: number;
  foilY: number;
} {
  const group = new THREE.Group();
  group.name = `bowl-${spec.id}`;
  const skipTransmission = isSoftwareGl || lowPowerGlass;

  const bodyMat = spec.isGlass
    ? new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#E2E8F0'),
        roughness: 0.08,
        transmission: skipTransmission ? 0 : 0.85,
        transparent: true,
        opacity: skipTransmission ? 0.55 : 1,
        ior: 1.48,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.primaryColor),
        roughness: spec.id === 'egyptian-clay' || spec.id === 'solaris-mercury' ? 0.82 : 0.28,
        metalness: 0.05,
        clearcoat: spec.id === 'oblako-phunnel-m' || spec.id === 'hookahjohn-harmony' ? 0.85 : 0.1,
      });

  const rimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.rimColor),
    roughness: 0.24,
    metalness: 0.1,
    clearcoat: 0.75,
  });

  // Lathe Cup Profile (Outer + Inner Bowl Cavity)
  const pts = [
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.09, 0.14),
    new THREE.Vector2(0.27, 0.28),
    new THREE.Vector2(0.3, 0.42),
    new THREE.Vector2(0.28, 0.44),
    new THREE.Vector2(0.245, 0.42),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.06, 0.23),
  ];

  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), bodyMat);
  cup.castShadow = true;
  cup.receiveShadow = true;
  group.add(cup);

  // Decorative Glaze Rim Band
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.022, 12, 32), rimMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.425;
  group.add(rimTorus);

  // Interior Spire for Phunnel/Vortex or 5/7 Holes for Egyptian/Solaris
  if (spec.isPhunnel) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.17, 20), rimMat);
    spire.position.y = 0.31;
    group.add(spire);

    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.18, 14),
      SHARED_HOLE_MAT
    );
    hole.position.y = 0.315;
    group.add(hole);
  } else {
    const holeGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10);
    const coords = [
      [0, 0],
      [0.09, 0.06],
      [-0.09, 0.06],
      [0.06, -0.09],
      [-0.06, -0.09],
    ];
    coords.forEach(([hx, hz]) => {
      const hMesh = new THREE.Mesh(holeGeo, SHARED_HOLE_MAT);
      hMesh.position.set(hx, 0.24, hz);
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
      uInhale: { value: 0 }, // 0..1
      uAsh: { value: 0 }, // 0..1
      uAshRate: { value: spec.ashRate },
      uSilver: { value: spec.isSilverCoated ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vNormal;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uHeat;
      uniform float uInhale;
      uniform float uAsh;
      uniform float uAshRate;
      uniform float uSilver;

      varying vec3 vLocalPos;
      varying vec3 vNormal;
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

      void main() {
        float n = noise(vLocalPos.xz * 48.0 + vLocalPos.y * 22.0);
        float crack = smoothstep(0.55, 0.85, noise(vLocalPos.xz * 26.0 + vec2(uTime * 0.08)));

        // Base charcoal / silver color
        vec3 baseCol = mix(vec3(0.08, 0.075, 0.07), vec3(0.68, 0.72, 0.76), uSilver * 0.82);
        baseCol *= (0.78 + n * 0.35);

        // Bottom-up ignition progression
        float heightNorm = clamp((vLocalPos.y + 0.055) / 0.11, 0.0, 1.0);
        float heatFront = smoothstep(heightNorm - 0.25, heightNorm + 0.15, uHeat * 1.18);

        // Glowing ember gradient (deep cherry -> orange -> fiery yellow on inhale)
        float pulse = 0.88 + sin(uTime * 4.5 + n * 6.0) * 0.12;
        vec3 emberLow = vec3(0.75, 0.12, 0.02);
        vec3 emberHot = vec3(1.0, 0.45, 0.06);
        vec3 emberFlare = vec3(1.0, 0.86, 0.36);

        vec3 glowCol = mix(emberLow, emberHot, clamp(uHeat * pulse, 0.0, 1.0));
        glowCol = mix(glowCol, emberFlare, uInhale * 0.72 * crack);

        vec3 col = mix(baseCol, glowCol, heatFront * (0.65 + 0.35 * crack));

        // Realistic light-grey ash crust when hot/burning
        float ashMask = clamp(uAsh * uAshRate * (0.4 + n * 0.6) * (1.0 - uInhale * 0.65), 0.0, 0.78);
        vec3 ashCol = vec3(0.76, 0.75, 0.73);
        col = mix(col, ashCol, ashMask * (1.0 - crack * 0.65));

        // Subtle directional shading
        float light = max(0.35, dot(vNormal, normalize(vec3(0.4, 0.9, 0.5))));
        vec3 finalCol = col * mix(light, 1.2, heatFront * 0.75);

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
