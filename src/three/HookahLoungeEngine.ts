import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOWLS, COALS, FLAVOURS, HOOKAHS, VASE_LED_OPTIONS, VASE_TINT_OPTIONS } from '../data/loungeData';
import {
  BowlId,
  CoalPieceState,
  CoalTypeId,
  FoilHole,
  HookahId,
  HookahSessionState,
  LoungeThemeId,
  StageId,
} from '../types/hookah';
import {
  buildBowlMesh,
  buildCoalPieceMesh,
  buildHookahMesh,
  BuiltHookahRefs,
  SHARED_BUILDER_RESOURCES,
} from './hookahBuilder';
import {
  createFoilTextureSet,
  createMahoganyTextures,
  createSmokeCloudTexture,
  disposeTobaccoTextureCache,
  getCachedTobaccoTextures,
} from './proceduralTextures';

const _tempColor = new THREE.Color();
const _burnerSlots = [
  new THREE.Vector3(-1.89, 0.265, 0.28),
  new THREE.Vector3(-1.61, 0.265, 0.28),
  new THREE.Vector3(-1.75, 0.265, 0.48),
  new THREE.Vector3(-1.75, 0.265, 0.16),
];

function normalizeBowlHeat(bowlHeat: number): number {
  return THREE.MathUtils.clamp((bowlHeat - 90) / 150, 0, 1);
}

// Smooth piecewise curves mapped to Bowl Temperature Gauge (0%–100%):
//   0%–35%  (Low Heat):       alpha 0.18–0.30, smaller scale, wispy curls
//   36%–75% (Sweet Spot):     alpha 0.55–0.75, fuller billowing volume
//   76%–100% (Overheating):   alpha 0.85–0.95, heavy plumes + warm grey-ember undertone
function sampleHeatOpacity(h: number): number {
  if (h <= 0.35) {
    return THREE.MathUtils.lerp(0.18, 0.30, h / 0.35);
  }
  if (h <= 0.42) {
    return THREE.MathUtils.lerp(0.30, 0.55, (h - 0.35) / 0.07);
  }
  if (h <= 0.75) {
    return THREE.MathUtils.lerp(0.55, 0.75, (h - 0.42) / 0.33);
  }
  if (h <= 0.82) {
    return THREE.MathUtils.lerp(0.75, 0.85, (h - 0.75) / 0.07);
  }
  return THREE.MathUtils.lerp(0.85, 0.95, (h - 0.82) / 0.18);
}

function sampleHeatScaleMult(h: number): number {
  if (h <= 0.35) {
    return THREE.MathUtils.lerp(0.62, 0.82, h / 0.35);
  }
  if (h <= 0.75) {
    return THREE.MathUtils.lerp(0.82, 1.22, (h - 0.35) / 0.40);
  }
  return THREE.MathUtils.lerp(1.22, 1.50, (h - 0.75) / 0.25);
}

function sampleHeatGrowMult(h: number): number {
  if (h <= 0.35) {
    return THREE.MathUtils.lerp(0.55, 0.78, h / 0.35);
  }
  if (h <= 0.75) {
    return THREE.MathUtils.lerp(0.78, 1.18, (h - 0.35) / 0.40);
  }
  return THREE.MathUtils.lerp(1.18, 1.48, (h - 0.75) / 0.25);
}

function sampleHeatORingTubeScale(h: number): number {
  if (h <= 0.35) {
    return THREE.MathUtils.lerp(0.52, 0.74, h / 0.35);
  }
  if (h <= 0.75) {
    return THREE.MathUtils.lerp(0.74, 1.24, (h - 0.35) / 0.40);
  }
  return THREE.MathUtils.lerp(1.24, 1.85, (h - 0.75) / 0.25);
}

function sampleHeatORingOpacity(h: number): number {
  if (h <= 0.35) {
    return THREE.MathUtils.lerp(0.18, 0.30, h / 0.35);
  }
  if (h <= 0.42) {
    return THREE.MathUtils.lerp(0.30, 0.58, (h - 0.35) / 0.07);
  }
  if (h <= 0.75) {
    return THREE.MathUtils.lerp(0.58, 0.78, (h - 0.42) / 0.33);
  }
  if (h <= 0.82) {
    return THREE.MathUtils.lerp(0.78, 0.86, (h - 0.75) / 0.07);
  }
  return THREE.MathUtils.lerp(0.86, 0.95, (h - 0.82) / 0.18);
}

function sampleHeatEmberBlend(h: number): number {
  return h <= 0.75 ? 0 : THREE.MathUtils.clamp((h - 0.75) / 0.25, 0, 1) * 0.38;
}

interface SmokeCloudUnit {
  sprite: THREE.Sprite;
  active: boolean;
  isAmbient: boolean;
  isPurge: boolean;
  vx: number;
  vy: number;
  vz: number;
  sideDrift: number;
  baseScale: number;
  growRate: number;
  life: number;
  maxLife: number;
  opacityFactor: number;
  baseR: number;
  baseG: number;
  baseB: number;
  seed: number;
}

interface EmberSpark {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SmokeORingUnit {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  life: number;
  maxLife: number;
  delay: number;
  spin: number;
  baseR: number;
  baseG: number;
  baseB: number;
}

export interface EngineCallbacks {
  onFoilPoke?: (hole: FoilHole) => void;
  onBowlClickInStage3?: (nx: number, ny: number) => void;
  onSelectBowlInTray?: (bowlId: BowlId) => void;
}

export class HookahLoungeEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private isLowTier: boolean;
  private maxAniso: number;
  private basePixelRatio: number;
  private currentPixelRatio: number;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private isPageHidden = false;
  private contextLost = false;

  // Adaptive performance & shadow throttling
  private fpsLastCheckMs = 0;
  private fpsFrameCount = 0;
  private fpsLowStreak = 0;
  private fpsHighStreak = 0;
  private shadowNeedsThrottle = false;
  private shadowFrameCounter = 0;
  private shadowDirty = true;
  private hoverNeedsRaycast = false;
  private lastFoilKey = '';
  private lastCoalSyncKey = '';

  // Camera interpolation state
  private camTargetPos = new THREE.Vector3(0, 2.2, 4.4);
  private camTargetLook = new THREE.Vector3(0, 1.35, 0);
  private camTransitionActive = true;

  // Environment props & theme targets
  private hemiLight: THREE.HemisphereLight | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private neonStripMesh: THREE.Mesh | null = null;
  private backWallMesh: THREE.Mesh | null = null;
  private lanterns: Array<{
    group: THREE.Group;
    bodyMat: THREE.MeshStandardMaterial;
    beamMat: THREE.MeshBasicMaterial;
    light: THREE.PointLight;
    phase: number;
  }> = [];
  private dustPoints: THREE.Points | null = null;
  private starPoints: THREE.Points | null = null;
  private currentTheme: LoungeThemeId | null = null;

  // Active Hookah, Bowl & Vase Infusions
  private hookahGroupContainer = new THREE.Group();
  private currentHookahId: HookahId | null = null;
  private hookahRefs: BuiltHookahRefs | null = null;
  private iceGroup = new THREE.Group();
  private botanicalsGroup = new THREE.Group();
  private ledPuckGroup = new THREE.Group();
  private ledPuckLight: THREE.PointLight | null = null;
  private ledPuckRingMat: THREE.MeshBasicMaterial | null = null;

  // Cached vase infusion geometries & materials
  private sharedIceGeo: THREE.BoxGeometry | null = null;
  private sharedIceMat: THREE.MeshPhysicalMaterial | null = null;
  private sharedLemonRindGeo: THREE.TorusGeometry | null = null;
  private sharedLemonPulpGeo: THREE.CylinderGeometry | null = null;
  private sharedLemonRindMat: THREE.MeshStandardMaterial | null = null;
  private sharedLemonPulpMat: THREE.MeshStandardMaterial | null = null;
  private sharedMintLeafGeo: THREE.CircleGeometry | null = null;
  private sharedMintLeafMat: THREE.MeshStandardMaterial | null = null;
  private sharedPuckGeo: THREE.CylinderGeometry | null = null;
  private sharedPuckMat: THREE.MeshStandardMaterial | null = null;
  private sharedPuckRingGeo: THREE.TorusGeometry | null = null;

  private bowlContainer = new THREE.Group();
  private currentBowlId: BowlId | null = null;
  private bowlMountY = 2.4;
  private bowlTobaccoBedY = 0.29;
  private bowlFoilY = 0.435;
  private bowlSnapOffset = 0;

  // Stage 2 rotating 8-bowl tray
  private trayGroup = new THREE.Group();
  private trayBowlGroups: Array<{ id: BowlId; group: THREE.Group }> = [];

  // Stage 3 Tobacco 3D mound
  private tobaccoGroup = new THREE.Group();
  private tobaccoMoundMesh: THREE.Mesh | null = null;
  private tobaccoMat: THREE.MeshStandardMaterial | null = null;
  private lastTobaccoKey = '';

  // Stage 4 Foil & 3D Stainless Needle
  private foilGroup = new THREE.Group();
  private foilTopMesh: THREE.Mesh | null = null;
  private foilSkirtMesh: THREE.Mesh | null = null;
  private foilTexSet: ReturnType<typeof createFoilTextureSet>;
  private needleGroup = new THREE.Group();
  private needlePlunge = 0;
  private foilHoverUv = new THREE.Vector2(0, 0);
  private foilCursorValid = false;

  // Stage 5 Electric Spiral Burner & 12-Type Coals & 3D Tongs
  private burnerGroup = new THREE.Group();
  private burnerCoilMesh: THREE.Mesh | null = null;
  private burnerLight: THREE.PointLight | null = null;
  private coalMeshes: Array<{
    id: number;
    mesh: THREE.Mesh;
    material: THREE.ShaderMaterial;
  }> = [];
  private currentCoalTypeId: CoalTypeId | null = null;
  private sparksPool: EmberSpark[] = [];

  // Stage 6 3D Tongs Ash-Tap + Ash Particles + Side-Plume Smoke & Torus O-Rings
  private tongsGroup = new THREE.Group();
  private tongsArmA: THREE.Mesh | null = null;
  private tongsArmB: THREE.Mesh | null = null;
  private tongsTapProgress = 0;
  private ashPool: EmberSpark[] = [];
  private smokeGroup = new THREE.Group();
  private smokePool: SmokeCloudUnit[] = [];
  private oRingPool: SmokeORingUnit[] = [];
  private smokeTex: THREE.CanvasTexture;

  // Interaction
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private callbacks: EngineCallbacks;

  // Latest synced session snapshot
  private state: HookahSessionState;
  private isInhaling = false;
  private inhaleIntensity = 0;
  private waterFillAnim = 1;
  private smoothedHeatNorm: number;

  constructor(
    container: HTMLElement,
    initialState: HookahSessionState,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.state = initialState;
    this.smoothedHeatNorm = normalizeBowlHeat(initialState.bowlHeat);
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const hasCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const hwThreads = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
    const devMem =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
        : undefined;
    this.isLowTier =
      hasCoarsePointer ||
      window.innerWidth < 768 ||
      hwThreads <= 4 ||
      (devMem !== undefined && devMem <= 4);

    this.basePixelRatio = this.isSoftwareGl
      ? 1
      : this.isLowTier
      ? Math.min(window.devicePixelRatio || 1, 1.25)
      : Math.min(window.devicePixelRatio || 1, 1.75);
    this.currentPixelRatio = this.basePixelRatio;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;
    this.renderer.setSize(width, height);
    this.maxAniso = Math.min(
      this.isLowTier ? 2 : 8,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.renderer.domElement.style.touchAction = 'none';

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09080B');
    this.scene.fog = new THREE.FogExp2('#09080B', 0.055);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);
    this.camera.position.copy(this.camTargetPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 0.7;
    this.controls.maxDistance = 8.5;
    this.controls.target.copy(this.camTargetLook);
    this.controls.addEventListener('start', () => {
      // Stop scripted transition if user manually grabs OrbitControls
      this.camTransitionActive = false;
    });

    // Studio Environment Reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.foilTexSet = createFoilTextureSet(this.maxAniso);
    this.smokeTex = createSmokeCloudTexture();

    this.buildLoungeEnvironment();
    this.buildStageProps();
    this.initSmokePool();
    this.initORingPool();
    this.initSparkPool();
    this.initAshPool();

    this.scene.add(this.hookahGroupContainer);
    this.scene.add(this.trayGroup);
    this.scene.add(this.burnerGroup);
    this.scene.add(this.smokeGroup);
    this.scene.add(this.needleGroup);
    this.scene.add(this.tongsGroup);

    this.syncState(initialState);
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.startLoop();
  }

  private buildLoungeEnvironment(): void {
    // 3-Point + Warm/Cool Majlis Lighting Rig
    this.hemiLight = new THREE.HemisphereLight('#93C5FD', '#291711', 0.65);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FDE68A', 1.85);
    this.keyLight.position.set(3.5, 6.2, 4.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isLowTier ? 512 : 1024;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 16;
    const d = 4.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#8B5CF6', 0.95);
    this.rimLight.position.set(-4.2, 3.8, -3.5);
    this.scene.add(this.rimLight);

    // Mahogany Lounge Bar Counter (Top surface at y = 0)
    const { map: woodMap, bumpMap: woodBump } = createMahoganyTextures(this.maxAniso);
    const barMat = new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.012,
      roughness: 0.34,
      metalness: 0.08,
    });
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(11, 0.24, 5.2), barMat);
    barCounter.position.set(0, -0.12, 0.4);
    barCounter.receiveShadow = true;
    barCounter.updateMatrix();
    barCounter.matrixAutoUpdate = false;
    this.scene.add(barCounter);

    // Brass Bar Rail Trim
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#D97706',
      metalness: 0.85,
      roughness: 0.25,
    });
    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(11.02, 0.04, 0.06), trimMat);
    frontTrim.position.set(0, -0.01, 3.0);
    frontTrim.updateMatrix();
    frontTrim.matrixAutoUpdate = false;
    this.scene.add(frontTrim);

    // Under-Bar Neon Glow Strip (themed dynamically)
    this.neonStripMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.03, 0.04),
      new THREE.MeshBasicMaterial({ color: '#7C3AED' })
    );
    this.neonStripMesh.position.set(0, -0.22, 2.98);
    this.neonStripMesh.updateMatrix();
    this.neonStripMesh.matrixAutoUpdate = false;
    this.scene.add(this.neonStripMesh);

    // Velvet Prep Mat under Central Hookah
    const matMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.98, 0.016, 40),
      new THREE.MeshStandardMaterial({ color: '#141218', roughness: 0.88 })
    );
    matMesh.position.set(0, 0.008, 0);
    matMesh.receiveShadow = true;
    matMesh.updateMatrix();
    matMesh.matrixAutoUpdate = false;
    this.scene.add(matMesh);

    const matGoldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.01, 8, 48),
      trimMat
    );
    matGoldRing.rotation.x = Math.PI / 2;
    matGoldRing.position.set(0, 0.016, 0);
    matGoldRing.updateMatrix();
    matGoldRing.matrixAutoUpdate = false;
    this.scene.add(matGoldRing);

    // Background Moorish Majlis Arches
    const wallMat = new THREE.MeshStandardMaterial({ color: '#120F12', roughness: 0.85 });
    this.backWallMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), wallMat);
    this.backWallMesh.position.set(0, 3.2, -3.4);
    this.backWallMesh.updateMatrix();
    this.backWallMesh.matrixAutoUpdate = false;
    this.scene.add(this.backWallMesh);

    [-3.2, 0, 3.2].forEach((ax) => {
      const archRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.3, 0.05, 10, 32, Math.PI),
        trimMat
      );
      archRing.position.set(ax, 2.2, -3.32);
      archRing.updateMatrix();
      archRing.matrixAutoUpdate = false;
      this.scene.add(archRing);
    });

    // Hanging Moroccan Brass Lanterns with Warm Flickering Glow
    const lanternPositions = [
      new THREE.Vector3(-2.4, 3.9, -1.3),
      new THREE.Vector3(2.3, 4.1, -1.4),
      new THREE.Vector3(-0.9, 4.5, -2.2),
      new THREE.Vector3(1.1, 4.4, -2.1),
    ];

    lanternPositions.forEach((pos, idx) => {
      const lGroup = new THREE.Group();
      lGroup.position.copy(pos);

      const chain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 1.4, 6),
        trimMat
      );
      chain.position.y = 0.7;
      lGroup.add(chain);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: '#D97706',
        emissiveIntensity: 1.5,
        roughness: 0.3,
        transparent: true,
        opacity: 0.88,
      });
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6),
        bodyMat
      );
      lGroup.add(body);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.22, 6), trimMat);
      cap.position.y = 0.31;
      lGroup.add(cap);

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.035,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 3.2, 18, 1, true),
        beamMat
      );
      beam.position.y = -1.65;
      lGroup.add(beam);

      const light = new THREE.PointLight('#F59E0B', 1.4, 6.5);
      light.position.set(0, -0.1, 0);
      lGroup.add(light);

      this.scene.add(lGroup);
      this.lanterns.push({ group: lGroup, bodyMat, beamMat, light, phase: idx * 1.7 });
    });

    // Floating Atmospheric Dust Motes
    const dustCount = this.isLowTier ? 70 : 120;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 8;
      dustPos[i * 3 + 1] = 0.3 + Math.random() * 4.2;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#FDE68A',
      size: 0.026,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);

    // Starry Backdrop Points for Candlelight Rooftop theme
    const starCount = this.isLowTier ? 110 : 180;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 18;
      starPos[i * 3 + 1] = 2.6 + Math.random() * 6.5;
      starPos[i * 3 + 2] = -3.1 - Math.random() * 2.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#FEF3C7',
      size: 0.045,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.starPoints.visible = false;
    this.scene.add(this.starPoints);
  }

  private buildStageProps(): void {
    // Stage 2: Rotating 3D Chillam Tray with all 8 Bowls
    const trayRadius = 1.08;
    const coasterGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.03, 20);
    const coasterMat = new THREE.MeshStandardMaterial({
      color: '#1F1B24',
      metalness: 0.4,
      roughness: 0.4,
    });
    BOWLS.forEach((bSpec, i) => {
      const ang = (i / BOWLS.length) * Math.PI * 2;
      const { group: bGroup } = buildBowlMesh(bSpec, this.isSoftwareGl, this.isLowTier);
      bGroup.scale.setScalar(0.68);
      bGroup.position.set(Math.cos(ang) * trayRadius, 0, Math.sin(ang) * trayRadius);
      bGroup.userData = { trayBowlId: bSpec.id };

      // Individual pedestal coaster
      const coaster = new THREE.Mesh(coasterGeo, coasterMat);
      coaster.position.y = -0.015;
      coaster.updateMatrix();
      coaster.matrixAutoUpdate = false;
      coaster.userData = { trayBowlId: bSpec.id };
      bGroup.add(coaster);

      this.trayGroup.add(bGroup);
      this.trayBowlGroups.push({ id: bSpec.id, group: bGroup });
    });
    this.trayGroup.visible = false;

    // Stage 3: Tobacco 3D Mound inside bowl
    const moundGeo = new THREE.SphereGeometry(0.225, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    moundGeo.scale(1, 0.42, 1);
    this.tobaccoMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.25,
      bumpScale: 0.025,
    });
    this.tobaccoMoundMesh = new THREE.Mesh(moundGeo, this.tobaccoMat);
    this.tobaccoGroup.add(this.tobaccoMoundMesh);

    // Stage 4: Foil Top Disc + Crimped Skirt + 3D Stainless Steel Needle
    const foilMat = new THREE.MeshStandardMaterial({
      map: this.foilTexSet.map,
      bumpMap: this.foilTexSet.bumpMap,
      bumpScale: 0.018,
      metalness: 0.92,
      roughness: 0.22,
    });
    this.foilTopMesh = new THREE.Mesh(new THREE.CircleGeometry(0.295, 40), foilMat);
    this.foilTopMesh.rotation.x = -Math.PI / 2;
    this.foilTopMesh.name = 'foil-surface';

    const skirtPts = [
      new THREE.Vector2(0.295, 0.0),
      new THREE.Vector2(0.305, -0.03),
      new THREE.Vector2(0.285, -0.1),
    ];
    this.foilSkirtMesh = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 40), foilMat);
    this.foilGroup.add(this.foilTopMesh);
    this.foilGroup.add(this.foilSkirtMesh);
    this.foilGroup.visible = false;

    // 3D Stainless Steel Poker / Needle
    const needleMat = new THREE.MeshStandardMaterial({
      color: '#F1F5F9',
      metalness: 0.95,
      roughness: 0.14,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.001, 0.36, 10), needleMat);
    shaft.position.y = 0.18;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.014, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.75, roughness: 0.25 })
    );
    handle.position.y = 0.44;
    this.needleGroup.add(shaft, handle);
    this.needleGroup.rotation.z = 0.14;
    this.needleGroup.visible = false;

    // Stage 5: Electric Spiral Coil Coal Burner Station (placed at x = -1.75, z = 0.4)
    this.burnerGroup.position.set(-1.75, 0, 0.35);

    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.5, 0.2, 28),
      new THREE.MeshStandardMaterial({ color: '#18181B', metalness: 0.65, roughness: 0.4 })
    );
    housing.position.y = 0.1;
    housing.castShadow = true;
    housing.receiveShadow = true;
    housing.updateMatrix();
    housing.matrixAutoUpdate = false;
    this.burnerGroup.add(housing);

    // Glowing Spiral Coil
    const coilPts: THREE.Vector3[] = [];
    for (let t = 0; t <= 90; t++) {
      const f = t / 90;
      const r = 0.06 + f * 0.28;
      const a = f * Math.PI * 6.5;
      coilPts.push(new THREE.Vector3(Math.cos(a) * r, 0.215, Math.sin(a) * r));
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPts);
    this.burnerCoilMesh = new THREE.Mesh(
      new THREE.TubeGeometry(coilCurve, 72, 0.016, 8, false),
      new THREE.MeshStandardMaterial({
        color: '#F97316',
        emissive: '#EA580C',
        emissiveIntensity: 2.6,
        roughness: 0.35,
      })
    );
    this.burnerCoilMesh.updateMatrix();
    this.burnerCoilMesh.matrixAutoUpdate = false;
    this.burnerGroup.add(this.burnerCoilMesh);

    this.burnerLight = new THREE.PointLight('#F97316', 2.2, 3.2);
    this.burnerLight.position.set(0, 0.45, 0);
    this.burnerGroup.add(this.burnerLight);

    // Charcoal Tray beside Burner
    const coalBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.05, 0.42),
      new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.7 })
    );
    coalBox.position.set(0, 0.025, 0.78);
    coalBox.updateMatrix();
    coalBox.matrixAutoUpdate = false;
    this.burnerGroup.add(coalBox);

    // 3D Stainless Steel Hookah Tongs for Ash Tapping
    const tongsMat = new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      metalness: 0.92,
      roughness: 0.18,
    });
    const tongsBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 10), tongsMat);
    tongsBridge.position.set(0, 0, 0.32);
    tongsBridge.rotation.z = Math.PI / 2;

    this.tongsArmA = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.65), tongsMat);
    this.tongsArmA.position.set(-0.026, 0, 0);
    this.tongsArmA.rotation.y = -0.05;

    this.tongsArmB = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.65), tongsMat);
    this.tongsArmB.position.set(0.026, 0, 0);
    this.tongsArmB.rotation.y = 0.05;

    this.tongsGroup.add(tongsBridge, this.tongsArmA, this.tongsArmB);
    this.tongsGroup.visible = false;
  }

  private initSmokePool(): void {
    const count = this.isLowTier ? 120 : 180;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.smokeGroup.add(sprite);
      this.smokePool.push({
        sprite,
        active: false,
        isAmbient: false,
        isPurge: false,
        vx: 0,
        vy: 0,
        vz: 0,
        sideDrift: 0,
        baseScale: 0.35,
        growRate: 0.85,
        life: 0,
        maxLife: 2.0,
        opacityFactor: 1.0,
        baseR: 0.96,
        baseG: 0.96,
        baseB: 0.98,
        seed: Math.random() * 100,
      });
    }
  }

  private initORingPool(): void {
    const geo = new THREE.TorusGeometry(0.11, 0.026, 14, 32);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTubeScale: { value: 1.0 },
          uOpacity: { value: 0.0 },
          uSoftness: { value: 0.75 },
          uColor: { value: new THREE.Color(0xf4f6fa) },
        },
        vertexShader: `
          uniform float uTubeScale;
          varying vec3 vViewNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 displaced = position + normal * (0.026 * (uTubeScale - 1.0));
            vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
            vViewPos = mvPos.xyz;
            vViewNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uSoftness;
          varying vec3 vViewNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(-vViewPos);
            float facing = clamp(dot(normalize(vViewNormal), viewDir), 0.0, 1.0);
            float alphaProfile = pow(facing, uSoftness);
            float finalAlpha = clamp(uOpacity * alphaProfile, 0.0, 0.96);
            gl_FragColor = vec4(uColor, finalAlpha);
          }
        `,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.smokeGroup.add(mesh);
      this.oRingPool.push({
        mesh,
        material: mat,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0.5,
        life: 0,
        maxLife: 2.2,
        delay: 0,
        spin: 0,
        baseR: 0.96,
        baseG: 0.96,
        baseB: 0.98,
      });
    }
  }

  private initSparkPool(): void {
    const geo = new THREE.SphereGeometry(0.011, 5, 5);
    const mat = new THREE.MeshBasicMaterial({ color: '#FDE047' });
    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.burnerGroup.add(mesh);
      this.sparksPool.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.7,
      });
    }
  }

  private initAshPool(): void {
    const geo = new THREE.SphereGeometry(0.012, 5, 5);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#FB923C' : '#9CA3AF',
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.ashPool.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.85,
      });
    }
  }

  private applyLoungeTheme(theme: LoungeThemeId): void {
    this.currentTheme = theme;
    if (this.starPoints) {
      this.starPoints.visible = theme === 'candlelight-rooftop';
    }

    if (theme === 'midnight-neon') {
      (this.scene.background as THREE.Color).set('#060712');
      (this.scene.fog as THREE.FogExp2).color.set('#060712');
      this.hemiLight?.color.set('#38BDF8');
      this.hemiLight?.groundColor.set('#1E1B4B');
      if (this.keyLight) {
        this.keyLight.color.set('#C4B5FD');
        this.keyLight.intensity = 1.65;
      }
      if (this.rimLight) {
        this.rimLight.color.set('#06B6D4');
        this.rimLight.intensity = 1.45;
      }
      if (this.neonStripMesh) {
        (this.neonStripMesh.material as THREE.MeshBasicMaterial).color.set('#06B6D4');
      }
      if (this.backWallMesh) {
        (this.backWallMesh.material as THREE.MeshStandardMaterial).color.set('#080916');
      }
      this.lanterns.forEach((l) => {
        l.bodyMat.color.set('#A855F7');
        l.bodyMat.emissive.set('#7C3AED');
        l.beamMat.color.set('#38BDF8');
        l.light.color.set('#A855F7');
      });
      if (this.dustPoints) {
        (this.dustPoints.material as THREE.PointsMaterial).color.set('#67E8F9');
      }
    } else if (theme === 'candlelight-rooftop') {
      (this.scene.background as THREE.Color).set('#070B19');
      (this.scene.fog as THREE.FogExp2).color.set('#070B19');
      this.hemiLight?.color.set('#818CF8');
      this.hemiLight?.groundColor.set('#27160F');
      if (this.keyLight) {
        this.keyLight.color.set('#FDBA74');
        this.keyLight.intensity = 1.5;
      }
      if (this.rimLight) {
        this.rimLight.color.set('#EA580C');
        this.rimLight.intensity = 0.85;
      }
      if (this.neonStripMesh) {
        (this.neonStripMesh.material as THREE.MeshBasicMaterial).color.set('#92400E');
      }
      if (this.backWallMesh) {
        (this.backWallMesh.material as THREE.MeshStandardMaterial).color.set('#070B19');
      }
      this.lanterns.forEach((l) => {
        l.bodyMat.color.set('#FB923C');
        l.bodyMat.emissive.set('#EA580C');
        l.beamMat.color.set('#FDBA74');
        l.light.color.set('#FB923C');
      });
      if (this.dustPoints) {
        (this.dustPoints.material as THREE.PointsMaterial).color.set('#FDBA74');
      }
    } else {
      // royal-gold
      (this.scene.background as THREE.Color).set('#09080B');
      (this.scene.fog as THREE.FogExp2).color.set('#09080B');
      this.hemiLight?.color.set('#93C5FD');
      this.hemiLight?.groundColor.set('#291711');
      if (this.keyLight) {
        this.keyLight.color.set('#FDE68A');
        this.keyLight.intensity = 1.85;
      }
      if (this.rimLight) {
        this.rimLight.color.set('#8B5CF6');
        this.rimLight.intensity = 0.95;
      }
      if (this.neonStripMesh) {
        (this.neonStripMesh.material as THREE.MeshBasicMaterial).color.set('#7C3AED');
      }
      if (this.backWallMesh) {
        (this.backWallMesh.material as THREE.MeshStandardMaterial).color.set('#120F12');
      }
      this.lanterns.forEach((l) => {
        l.bodyMat.color.set('#F59E0B');
        l.bodyMat.emissive.set('#D97706');
        l.beamMat.color.set('#F59E0B');
        l.light.color.set('#F59E0B');
      });
      if (this.dustPoints) {
        (this.dustPoints.material as THREE.PointsMaterial).color.set('#FDE68A');
      }
    }
  }

  public syncState(next: HookahSessionState): void {
    const prevStage = this.state.stage;
    const prevHookah = this.state.selectedHookahId;
    this.state = next;

    // Apply lounge theme if changed or uninitialized
    if (this.currentTheme !== next.loungeTheme) {
      this.applyLoungeTheme(next.loungeTheme);
    }

    // Rebuild hookah only when model changes
    if (this.currentHookahId !== next.selectedHookahId) {
      this.rebuildHookah(next.selectedHookahId);
      if (prevHookah !== next.selectedHookahId) {
        this.waterFillAnim = 0.05;
      }
    }

    // Update vase infusions (Ice, Mint & Lemon, RGB LED Puck, Water Tint)
    this.iceGroup.visible = next.iceCubesAdded && next.waterFilled;
    this.botanicalsGroup.visible = next.mintLemonAdded && next.waterFilled;

    const ledOpt = VASE_LED_OPTIONS.find((o) => o.id === next.ledPuckColor);
    const ledOn = next.ledPuckColor !== 'none' && Boolean(ledOpt);
    this.ledPuckGroup.visible = ledOn;
    if (ledOn && ledOpt) {
      this.ledPuckRingMat?.color.set(ledOpt.hex);
      if (this.ledPuckLight) {
        this.ledPuckLight.color.set(ledOpt.hex);
        this.ledPuckLight.intensity = 2.4;
      }
    } else if (this.ledPuckLight) {
      this.ledPuckLight.intensity = 0;
    }

    if (this.hookahRefs) {
      const tintOpt = VASE_TINT_OPTIONS.find((t) => t.id === next.waterTint) ?? VASE_TINT_OPTIONS[0];
      const wMat = this.hookahRefs.waterMesh.material as THREE.MeshPhysicalMaterial;
      if (next.waterTint === 'clear' && ledOn && ledOpt) {
        wMat.color.set(ledOpt.hex);
        wMat.opacity = 0.54;
      } else {
        wMat.color.set(tintOpt.hex);
        wMat.opacity = tintOpt.opacity;
      }
    }

    // Rebuild bowl only when bowl changes
    if (this.currentBowlId !== next.selectedBowlId) {
      this.rebuildBowl(next.selectedBowlId);
    }

    // Update Stage 2 Tray visibility
    this.trayGroup.visible = next.stage === 2;
    this.trayGroup.position.set(0, this.bowlMountY - 0.18, 0);

    // Update Stage 3 Tobacco Mound
    this.updateTobaccoMound(next);

    // Update Stage 4 Foil & Needle (only redraw canvas when foil state changed)
    this.foilGroup.visible = next.foilApplied || next.stage >= 4;
    if (next.foilApplied) {
      const foilKey = `${next.foilTension}:${next.foilHoles.length}`;
      if (foilKey !== this.lastFoilKey) {
        this.lastFoilKey = foilKey;
        this.foilTexSet.updateFoil(next.foilTension, next.foilHoles);
      }
    } else {
      this.lastFoilKey = '';
    }
    this.needleGroup.visible = next.stage === 4 && next.foilApplied && next.foilTension >= 95;
    if (!this.needleGroup.visible) {
      this.foilCursorValid = false;
      this.hoverNeedsRaycast = false;
    }

    // Update Stage 5 Coal Types & Coal Positions (dirty-checked)
    let coalsRebuilt = false;
    if (this.currentCoalTypeId !== next.selectedCoalTypeId) {
      this.rebuildCoalType(next.selectedCoalTypeId);
      coalsRebuilt = true;
    }
    let coalKey = `${next.stage}:${next.coalPlacementMode}:${this.bowlMountY.toFixed(3)}:${this.bowlFoilY.toFixed(3)}`;
    for (let i = 0; i < next.coals.length; i++) {
      const c = next.coals[i];
      coalKey += `|${c.id}:${c.location}:${Math.round(c.heat * 10)}:${Math.round(c.ashLevel * 100)}:${c.flipped ? 1 : 0}:${c.burnerSlot}`;
    }
    if (coalsRebuilt || coalKey !== this.lastCoalSyncKey) {
      this.lastCoalSyncKey = coalKey;
      this.updateCoalPositions(next);
      this.shadowDirty = true;
    }

    // Update camera choreography on stage change
    if (prevStage !== next.stage || !this.currentHookahId) {
      this.setCameraForStage(next.stage);
      this.shadowDirty = true;
    }
  }

  private ensureInfusionResources(): void {
    if (!this.sharedIceGeo) {
      this.sharedIceGeo = new THREE.BoxGeometry(0.105, 0.095, 0.105);
      this.sharedIceMat = new THREE.MeshPhysicalMaterial({
        color: '#E0F2FE',
        roughness: 0.1,
        transparent: true,
        opacity: 0.68,
      });
      this.sharedLemonRindGeo = new THREE.TorusGeometry(0.085, 0.015, 8, 18);
      this.sharedLemonPulpGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.018, 16);
      this.sharedLemonRindMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
      this.sharedLemonPulpMat = new THREE.MeshStandardMaterial({ color: '#FEF08A', roughness: 0.28 });
      this.sharedMintLeafGeo = new THREE.CircleGeometry(0.055, 10);
      this.sharedMintLeafGeo.scale(1.35, 0.72, 1);
      this.sharedMintLeafMat = new THREE.MeshStandardMaterial({
        color: '#10B981',
        roughness: 0.55,
        side: THREE.DoubleSide,
      });
      this.sharedPuckGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.035, 20);
      this.sharedPuckMat = new THREE.MeshStandardMaterial({
        color: '#18181B',
        metalness: 0.6,
        roughness: 0.3,
      });
      this.sharedPuckRingGeo = new THREE.TorusGeometry(0.11, 0.014, 8, 24);
    }
  }

  private isSharedResource(res: unknown): boolean {
    return (
      SHARED_BUILDER_RESOURCES.has(res) ||
      res === this.sharedIceGeo ||
      res === this.sharedIceMat ||
      res === this.sharedLemonRindGeo ||
      res === this.sharedLemonPulpGeo ||
      res === this.sharedLemonRindMat ||
      res === this.sharedLemonPulpMat ||
      res === this.sharedMintLeafGeo ||
      res === this.sharedMintLeafMat ||
      res === this.sharedPuckGeo ||
      res === this.sharedPuckMat ||
      res === this.sharedPuckRingGeo
    );
  }

  private disposeIsolatedSubtree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!this.isSharedResource(obj.geometry)) {
          obj.geometry.dispose();
        }
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if (!this.isSharedResource(m)) m.dispose();
          });
        } else if (!this.isSharedResource(obj.material)) {
          obj.material.dispose();
        }
      }
    });
  }

  private rebuildHookah(hookahId: HookahId): void {
    this.ensureInfusionResources();

    // Detach persistent containers before disposing replaced hookah meshes
    this.bowlContainer.removeFromParent();
    this.iceGroup.removeFromParent();
    this.botanicalsGroup.removeFromParent();
    this.ledPuckGroup.removeFromParent();

    while (this.hookahGroupContainer.children.length > 0) {
      const child = this.hookahGroupContainer.children[0];
      this.hookahGroupContainer.remove(child);
      this.disposeIsolatedSubtree(child);
    }

    const spec = HOOKAHS.find((h) => h.id === hookahId) ?? HOOKAHS[0];
    this.currentHookahId = spec.id;
    this.hookahRefs = buildHookahMesh(spec, this.isSoftwareGl, true, this.isLowTier);
    this.bowlMountY = this.hookahRefs.bowlMountY;
    this.shadowDirty = true;

    const waterBaseY = spec.silhouette === 'tripod-carbine' ? 0.8 : 0.43;

    // Ice cubes group inside vase (cached geometry & material)
    this.iceGroup.clear();
    [
      [-0.14, waterBaseY + 0.02, 0.08, 0.3],
      [0.14, waterBaseY + 0.04, -0.06, -0.4],
      [0.02, waterBaseY, 0.15, 0.2],
    ].forEach(([ix, iy, iz, rot], idx) => {
      const cube = new THREE.Mesh(this.sharedIceGeo!, this.sharedIceMat!);
      cube.position.set(ix, iy, iz);
      cube.rotation.set(rot, rot * 1.4, 0);
      cube.userData = { baseY: iy, phase: idx * 1.9 };
      this.iceGroup.add(cube);
    });
    this.hookahRefs.group.add(this.iceGroup);

    // Fresh Mint Leaves & Lemon Slices group inside vase (cached geometries & materials)
    this.botanicalsGroup.clear();
    const lemonCoords: Array<[number, number, number, number]> = [
      [-0.16, waterBaseY - 0.04, -0.1, 0.35],
      [0.16, waterBaseY + 0.03, 0.1, -0.42],
    ];
    lemonCoords.forEach(([lx, ly, lz, tilt], idx) => {
      const sliceGroup = new THREE.Group();
      const rind = new THREE.Mesh(this.sharedLemonRindGeo!, this.sharedLemonRindMat!);
      rind.rotation.x = Math.PI / 2;
      const pulp = new THREE.Mesh(this.sharedLemonPulpGeo!, this.sharedLemonPulpMat!);
      sliceGroup.add(rind, pulp);
      sliceGroup.position.set(lx, ly, lz);
      sliceGroup.rotation.set(tilt, idx * 1.2, tilt * 0.7);
      sliceGroup.userData = { baseY: ly, angle: idx * 2.4, radius: 0.17 };
      this.botanicalsGroup.add(sliceGroup);
    });

    [
      [0.12, waterBaseY - 0.06, -0.14],
      [-0.09, waterBaseY + 0.05, 0.16],
      [0.04, waterBaseY - 0.08, 0.18],
      [-0.18, waterBaseY - 0.02, 0.02],
    ].forEach(([mx, my, mz], idx) => {
      const leaf = new THREE.Mesh(this.sharedMintLeafGeo!, this.sharedMintLeafMat!);
      leaf.position.set(mx, my, mz);
      leaf.rotation.set(0.6 + idx * 0.3, idx * 1.1, 0.4);
      leaf.userData = { baseY: my, angle: idx * 1.6 + 0.8, radius: 0.16 };
      this.botanicalsGroup.add(leaf);
    });
    this.hookahRefs.group.add(this.botanicalsGroup);

    // Submersible RGB LED Puck at Vase Floor (build once if empty)
    if (this.ledPuckGroup.children.length === 0) {
      const puckBody = new THREE.Mesh(this.sharedPuckGeo!, this.sharedPuckMat!);
      this.ledPuckRingMat = new THREE.MeshBasicMaterial({ color: '#06B6D4' });
      const puckRing = new THREE.Mesh(this.sharedPuckRingGeo!, this.ledPuckRingMat);
      puckRing.rotation.x = Math.PI / 2;
      puckRing.position.y = 0.02;
      this.ledPuckLight = new THREE.PointLight('#06B6D4', 0, 2.4);
      this.ledPuckLight.position.y = 0.18;
      this.ledPuckGroup.add(puckBody, puckRing, this.ledPuckLight);
    }
    const puckY = spec.silhouette === 'tripod-carbine' ? 0.56 : 0.08;
    this.ledPuckGroup.position.set(0, puckY, 0);
    this.hookahRefs.group.add(this.ledPuckGroup);

    // Re-attach bowl container at new bowlMountY
    this.bowlContainer.position.set(0, this.bowlMountY, 0);
    this.hookahRefs.group.add(this.bowlContainer);

    this.hookahGroupContainer.add(this.hookahRefs.group);
  }

  private rebuildBowl(bowlId: BowlId): void {
    this.tobaccoGroup.removeFromParent();
    this.foilGroup.removeFromParent();

    while (this.bowlContainer.children.length > 0) {
      const child = this.bowlContainer.children[0];
      this.bowlContainer.remove(child);
      this.disposeIsolatedSubtree(child);
    }

    const spec = BOWLS.find((b) => b.id === bowlId) ?? BOWLS[0];
    this.currentBowlId = spec.id;
    const { group, tobaccoBedY, foilY } = buildBowlMesh(spec, this.isSoftwareGl, this.isLowTier);
    this.bowlTobaccoBedY = tobaccoBedY;
    this.bowlFoilY = foilY;
    this.bowlSnapOffset = 0.35;
    this.shadowDirty = true;

    this.bowlContainer.add(group);

    this.tobaccoGroup.position.set(0, this.bowlTobaccoBedY, 0);
    this.bowlContainer.add(this.tobaccoGroup);

    this.foilGroup.position.set(0, this.bowlFoilY, 0);
    this.bowlContainer.add(this.foilGroup);
  }

  private updateTobaccoMound(state: HookahSessionState): void {
    if (!this.tobaccoMoundMesh || !this.tobaccoMat) return;
    const fill = state.tobaccoFillPercent;
    this.tobaccoGroup.visible = fill > 0;
    const scaleFactor = Math.max(0.15, Math.min(1.18, fill / 90));
    this.tobaccoMoundMesh.scale.set(
      0.85 + scaleFactor * 0.2,
      scaleFactor * 1.05,
      0.85 + scaleFactor * 0.2
    );

    const key = state.selectedFlavours.join(',');
    if (key !== this.lastTobaccoKey) {
      this.lastTobaccoKey = key;
      const activeSpecs = state.selectedFlavours
        .map((id) => FLAVOURS.find((f) => f.id === id))
        .filter((f): f is NonNullable<typeof f> => Boolean(f));
      const flavoursToUse = activeSpecs.length > 0 ? activeSpecs : [FLAVOURS[0]];

      const tex = getCachedTobaccoTextures(flavoursToUse, this.maxAniso);
      this.tobaccoMat.map = tex.map;
      this.tobaccoMat.bumpMap = tex.bumpMap;
      this.tobaccoMat.roughnessMap = tex.roughnessMap;
      this.tobaccoMat.needsUpdate = true;
    }
  }

  private rebuildCoalType(coalTypeId: CoalTypeId): void {
    this.coalMeshes.forEach((c) => {
      c.mesh.parent?.remove(c.mesh);
      c.mesh.geometry.dispose();
      c.material.dispose();
    });
    this.coalMeshes = [];

    const spec = COALS.find((c) => c.id === coalTypeId) ?? COALS[0];
    this.currentCoalTypeId = spec.id;

    for (let i = 1; i <= spec.pieceCount; i++) {
      const { mesh, material } = buildCoalPieceMesh(spec);
      this.scene.add(mesh);
      this.coalMeshes.push({ id: i, mesh, material });
    }
  }

  private updateCoalPositions(state: HookahSessionState): void {
    const spreadR =
      state.coalPlacementMode === 'edge'
        ? 0.215
        : state.coalPlacementMode === 'center'
        ? 0.085
        : 0.155;

    const bowlCoals = state.coals.filter((c) => c.location === 'bowl');

    for (let idx = 0; idx < this.coalMeshes.length; idx++) {
      const cm = this.coalMeshes[idx];
      const cState: CoalPieceState | undefined = state.coals.find((c) => c.id === cm.id);
      if (!cState) {
        cm.mesh.visible = false;
        continue;
      }
      cm.mesh.visible = true;

      // Hide rack coals when not in Stage 5/6
      if (cState.location === 'rack') {
        cm.mesh.visible = state.stage === 5;
        cm.mesh.position.set(-1.95 + idx * 0.18, 0.09, 1.13);
        cm.mesh.rotation.set(0, idx * 0.4, 0);
      } else if (cState.location === 'burner') {
        cm.mesh.visible = state.stage === 5 || state.stage === 6;
        const slot = _burnerSlots[cState.burnerSlot % _burnerSlots.length];
        cm.mesh.position.copy(slot);
        cm.mesh.rotation.set(cState.flipped ? Math.PI : 0, idx * 0.3, 0);
      } else {
        // Placed on foil-wrapped chillam!
        const total = Math.max(1, bowlCoals.length);
        const bowlIdx = bowlCoals.findIndex((b) => b.id === cState.id);
        const ang = (Math.max(0, bowlIdx) / total) * Math.PI * 2 + 0.3;
        const cy = this.bowlMountY + this.bowlFoilY + 0.055;
        cm.mesh.position.set(Math.cos(ang) * spreadR, cy, Math.sin(ang) * spreadR);
        cm.mesh.rotation.set(0, -ang, 0);
      }

      cm.material.uniforms.uHeat.value = cState.heat / 100;
      cm.material.uniforms.uAsh.value = cState.ashLevel;
    }
  }

  public setCameraForStage(stage: StageId): void {
    this.camTransitionActive = true;
    switch (stage) {
      case 1:
        this.camTargetPos.set(0, 2.05, 4.15);
        this.camTargetLook.set(0, 1.3, 0);
        break;
      case 2:
        this.camTargetPos.set(0.25, this.bowlMountY + 0.85, 2.45);
        this.camTargetLook.set(0, this.bowlMountY + 0.1, 0);
        break;
      case 3:
        this.camTargetPos.set(0, this.bowlMountY + 1.38, 0.55);
        this.camTargetLook.set(0, this.bowlMountY + 0.34, 0);
        break;
      case 4:
        this.camTargetPos.set(0, this.bowlMountY + 1.32, 0.58);
        this.camTargetLook.set(0, this.bowlMountY + 0.42, 0);
        break;
      case 5:
        this.camTargetPos.set(-0.95, 1.85, 3.15);
        this.camTargetLook.set(-1.1, 0.85, 0.35);
        break;
      case 6:
        this.camTargetPos.set(0.28, 1.92, 3.55);
        this.camTargetLook.set(0.18, 1.42, 0.15);
        break;
    }
  }

  public setInhaling(active: boolean): void {
    this.isInhaling = active;
    if (this.hookahRefs) {
      this.hookahRefs.bubblesGroup.visible = active;
    }
  }

  public triggerExhaleClouds(intensity: number): void {
    const firstFlavourId = this.state.selectedFlavours[0];
    const firstFlavour = firstFlavourId
      ? FLAVOURS.find((f) => f.id === firstFlavourId)
      : undefined;

    let baseR = 0.96;
    let baseG = 0.965;
    let baseB = 0.98;
    if (firstFlavour) {
      const [r, g, b] = firstFlavour.smokeRgb;
      baseR = r / 255;
      baseG = g / 255;
      baseB = b / 255;
    }

    const h = this.smoothedHeatNorm;
    const emberBlend = sampleHeatEmberBlend(h);
    _tempColor.setRGB(
      THREE.MathUtils.lerp(baseR, 0.76, emberBlend),
      THREE.MathUtils.lerp(baseG, 0.69, emberBlend),
      THREE.MathUtils.lerp(baseB, 0.64, emberBlend)
    );

    const heatCountBase =
      h <= 0.35
        ? THREE.MathUtils.lerp(14, 24, h / 0.35)
        : h <= 0.75
        ? THREE.MathUtils.lerp(32, 54, (h - 0.35) / 0.40)
        : THREE.MathUtils.lerp(56, 74, (h - 0.75) / 0.25);

    const tierScale = this.isLowTier ? 0.68 : 1.0;
    const spawnCount = Math.max(
      8,
      Math.round(heatCountBase * (0.72 + intensity * 0.34) * tierScale)
    );
    const baseMaxLife = h <= 0.35 ? 1.35 : h <= 0.75 ? 1.95 : 2.15;
    const initScaleBase = h <= 0.35 ? 0.18 : h <= 0.75 ? 0.30 : 0.40;

    let spawned = 0;

    // Cohesive, heat-reactive right-side plume channel (keeps center 3D hookah & HUD crisp)
    for (let i = 0; i < this.smokePool.length && spawned < spawnCount; i++) {
      const p = this.smokePool[i];
      if (p.active) continue;

      const spreadIdx = spawned / spawnCount;
      p.active = true;
      p.isAmbient = false;
      p.isPurge = false;
      p.life = 0;
      p.maxLife = baseMaxLife + Math.random() * (h <= 0.35 ? 0.65 : 1.1);
      p.opacityFactor = (0.86 + Math.random() * 0.2) * (0.82 + intensity * 0.22);
      p.baseScale = initScaleBase + Math.random() * 0.16;
      p.growRate = 0.66 + Math.random() * 0.42;
      p.baseR = baseR;
      p.baseG = baseG;
      p.baseB = baseB;

      // Launch from lifted right-hand mouthpiece and sweep into the right/upper-right lounge air
      p.sprite.position.set(
        0.58 + spreadIdx * 0.35 + (Math.random() - 0.5) * 0.16,
        1.15 + (Math.random() - 0.5) * 0.24,
        1.12 + (Math.random() - 0.5) * 0.28
      );
      p.sideDrift = 1.05 + Math.random() * 0.65;
      p.vx = 1.85 + Math.random() * 1.15;
      p.vy = 0.55 + Math.random() * 0.65;
      p.vz = -0.35 + (Math.random() - 0.5) * 0.45;

      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.copy(_tempColor);
      mat.rotation = Math.random() * Math.PI * 2;
      p.sprite.visible = true;
      spawned++;
    }
  }

  public triggerPurgeClouds(): void {
    if (!this.hookahRefs) return;
    let spawned = 0;
    const origins = this.hookahRefs.purgeOrigins;

    for (let i = 0; i < this.smokePool.length && spawned < 28; i++) {
      const p = this.smokePool[i];
      if (p.active) continue;
      const origin = origins[spawned % origins.length];
      const dirX = origin.x < 0 ? -1 : 1;

      p.active = true;
      p.isAmbient = false;
      p.isPurge = true;
      p.life = 0;
      p.maxLife = 1.15 + Math.random() * 0.55;
      p.opacityFactor = 0.42;
      p.baseScale = 0.18 + Math.random() * 0.14;
      p.growRate = 0.85;
      p.baseR = 0.95;
      p.baseG = 0.97;
      p.baseB = 1.0;
      p.sideDrift = dirX * 0.85;
      p.sprite.position.set(origin.x, origin.y, origin.z);
      p.vx = dirX * (1.9 + Math.random() * 1.1);
      p.vy = 0.48 + Math.random() * 0.45;
      p.vz = (Math.random() - 0.5) * 0.6;

      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.setRGB(0.95, 0.97, 1.0);
      p.sprite.visible = true;
      spawned++;
    }
  }

  public triggerSmokeORings(): void {
    const firstFlavourId = this.state.selectedFlavours[0];
    const firstFlavour = firstFlavourId
      ? FLAVOURS.find((f) => f.id === firstFlavourId)
      : undefined;

    let baseR = 0.96;
    let baseG = 0.965;
    let baseB = 0.98;
    if (firstFlavour) {
      const [r, g, b] = firstFlavour.smokeRgb;
      baseR = r / 255;
      baseG = g / 255;
      baseB = b / 255;
    }

    const h = this.smoothedHeatNorm;
    const emberBlend = sampleHeatEmberBlend(h);
    _tempColor.setRGB(
      THREE.MathUtils.lerp(baseR, 0.76, emberBlend),
      THREE.MathUtils.lerp(baseG, 0.69, emberBlend),
      THREE.MathUtils.lerp(baseB, 0.64, emberBlend)
    );
    const tubeScale = sampleHeatORingTubeScale(h);
    const ringBaseLife = h <= 0.35 ? 1.55 : h <= 0.75 ? 2.55 : 2.35;

    let launched = 0;
    for (let i = 0; i < this.oRingPool.length && launched < 3; i++) {
      const ring = this.oRingPool[i];
      if (ring.active) continue;

      ring.active = true;
      ring.life = 0;
      ring.delay = launched * 0.16;
      ring.maxLife = ringBaseLife + launched * 0.22;
      ring.scale = 0.52;
      ring.baseR = baseR;
      ring.baseG = baseG;
      ring.baseB = baseB;
      ring.mesh.position.set(
        0.58 + launched * 0.08,
        1.16 + launched * 0.06,
        1.1
      );
      ring.mesh.rotation.set(0.15, -Math.PI * 0.38, 0);
      ring.vx = 1.65 + launched * 0.18;
      ring.vy = 0.36 + launched * 0.08;
      ring.vz = -0.25 + (Math.random() - 0.5) * 0.15;
      ring.spin = (launched % 2 === 0 ? 1 : -1) * 0.6;

      ring.material.uniforms.uTubeScale.value = tubeScale;
      ring.material.uniforms.uColor.value.copy(_tempColor);
      ring.material.uniforms.uOpacity.value = 0;
      ring.mesh.visible = false;
      launched++;
    }
  }

  public triggerAshTap(): void {
    this.tongsTapProgress = 1.0;
    this.tongsGroup.visible = true;

    let spawned = 0;
    const baseY = this.bowlMountY + this.bowlFoilY + 0.06;
    for (let i = 0; i < this.ashPool.length && spawned < 18; i++) {
      const a = this.ashPool[i];
      if (a.active) continue;
      a.active = true;
      a.life = 0;
      a.maxLife = 0.6 + Math.random() * 0.35;
      const ang = Math.random() * Math.PI * 2;
      const r = 0.12 + Math.random() * 0.12;
      a.mesh.position.set(Math.cos(ang) * r, baseY, Math.sin(ang) * r);
      a.vx = Math.cos(ang) * (0.45 + Math.random() * 0.35);
      a.vy = 0.18 + Math.random() * 0.25;
      a.vz = Math.sin(ang) * (0.45 + Math.random() * 0.35);
      a.mesh.visible = true;
      spawned++;
    }
  }

  private spawnAmbientBowlWisp(): void {
    for (let i = 0; i < this.smokePool.length; i++) {
      const p = this.smokePool[i];
      if (p.active) continue;
      p.active = true;
      p.isAmbient = true;
      p.isPurge = false;
      p.life = 0;
      p.maxLife = 1.45 + Math.random() * 0.65;
      p.opacityFactor = 0.22;
      p.baseScale = 0.11;
      p.growRate = 0.36;
      p.baseR = 0.95;
      p.baseG = 0.93;
      p.baseB = 0.90;
      p.sideDrift = 0.14;
      p.sprite.position.set(
        (Math.random() - 0.5) * 0.14,
        this.bowlMountY + this.bowlFoilY + 0.1,
        (Math.random() - 0.5) * 0.14
      );
      p.vx = (Math.random() - 0.5) * 0.14;
      p.vy = 0.42 + Math.random() * 0.2;
      p.vz = (Math.random() - 0.5) * 0.14;
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.setRGB(0.95, 0.93, 0.9);
      p.sprite.visible = true;
      break;
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const updateNdc = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.state.stage !== 4 || !this.foilTopMesh || !this.needleGroup.visible) {
        this.foilCursorValid = false;
        this.hoverNeedsRaycast = false;
        return;
      }
      updateNdc(e);
      this.hoverNeedsRaycast = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      updateNdc(e);
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);

      // Stage 2: Clicking a bowl on the 3D rotating tray
      if (this.state.stage === 2) {
        const hits = this.raycaster.intersectObjects(this.trayGroup.children, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData?.trayBowlId) {
            obj = obj.parent;
          }
          if (obj?.userData?.trayBowlId) {
            this.callbacks.onSelectBowlInTray?.(obj.userData.trayBowlId as BowlId);
            return;
          }
        }
      }

      // Stage 3: Clicking on the open chillam to drop tobacco clump
      if (this.state.stage === 3) {
        const hits = this.raycaster.intersectObject(this.bowlContainer, true);
        if (hits.length > 0) {
          const p = hits[0].point;
          const nx = THREE.MathUtils.clamp(p.x / 0.25, -0.85, 0.85);
          const ny = THREE.MathUtils.clamp(p.z / 0.25, -0.85, 0.85);
          this.callbacks.onBowlClickInStage3?.(nx, ny);
          return;
        }
      }

      // Stage 4: Unrestricted free-form needle piercing anywhere on foil
      if (this.state.stage === 4 && this.foilTopMesh && this.state.foilApplied && this.state.foilTension >= 95) {
        const hits = this.raycaster.intersectObject(this.foilTopMesh, false);
        if (hits.length > 0 && hits[0].uv) {
          const nx = hits[0].uv.x * 2 - 1;
          const ny = -(hits[0].uv.y * 2 - 1);
          if (Math.hypot(nx, ny) <= 0.94) {
            this.needlePlunge = 1.0;
            this.needleGroup.position.set(hits[0].point.x, hits[0].point.y + 0.01, hits[0].point.z);
            this.callbacks.onFoilPoke?.({
              x: nx,
              y: ny,
              radius: 2.2 + Math.random() * 0.7,
            });
          }
        }
      }
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || 960;
      const h = this.container.clientHeight || 540;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.shadowDirty = true;
    };

    const onVisibilityChange = () => {
      if (this.disposed) return;
      this.isPageHidden = document.hidden;
      if (this.isPageHidden) {
        cancelAnimationFrame(this.frameId);
        clearTimeout(this.frameId);
        this.frameId = 0;
      } else {
        // Discard accumulated hidden time so dt never spikes
        this.clock.getDelta();
        this.fpsLastCheckMs = 0;
        this.fpsFrameCount = 0;
        this.startLoop();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    };

    const onContextRestored = () => {
      if (this.disposed) return;
      this.contextLost = false;
      this.shadowDirty = true;
      this.renderer.shadowMap.needsUpdate = true;
      this.clock.getDelta();
      this.startLoop();
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Store cleanup
    this.cleanupListeners = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }

  private cleanupListeners: () => void = () => {};

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || this.isPageHidden || this.contextLost) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    if (this.disposed || this.isPageHidden || this.contextLost) return;

    const tick = (nowMs?: number) => {
      if (this.disposed || this.isPageHidden || this.contextLost) return;

      const now = nowMs ?? performance.now();
      if (!this.isSoftwareGl) {
        if (this.fpsLastCheckMs === 0) {
          this.fpsLastCheckMs = now;
          this.fpsFrameCount = 0;
        } else {
          this.fpsFrameCount++;
          const elapsedMs = now - this.fpsLastCheckMs;
          if (elapsedMs >= 1000) {
            const realFps = (this.fpsFrameCount * 1000) / elapsedMs;
            this.fpsLastCheckMs = now;
            this.fpsFrameCount = 0;

            if (realFps < 46) {
              this.fpsLowStreak++;
              this.fpsHighStreak = 0;
              if (this.fpsLowStreak >= 2) {
                if (this.currentPixelRatio > 0.85) {
                  this.currentPixelRatio = Math.max(
                    0.85,
                    Number((this.currentPixelRatio - 0.2).toFixed(2))
                  );
                  this.renderer.setPixelRatio(this.currentPixelRatio);
                }
                if (realFps < 38) {
                  this.shadowNeedsThrottle = true;
                }
                this.fpsLowStreak = 0;
              }
            } else if (realFps >= 57) {
              this.fpsLowStreak = 0;
              this.fpsHighStreak++;
              if (this.fpsHighStreak >= 5 && this.currentPixelRatio < this.basePixelRatio) {
                this.currentPixelRatio = Math.min(
                  this.basePixelRatio,
                  Number((this.currentPixelRatio + 0.1).toFixed(2))
                );
                this.renderer.setPixelRatio(this.currentPixelRatio);
                this.fpsHighStreak = 0;
              }
            } else {
              this.fpsLowStreak = 0;
              this.fpsHighStreak = 0;
            }
          }
        }
      }

      const dt = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.getElapsedTime();

      this.updateScene(dt, elapsed);

      if (!this.isSoftwareGl && this.renderer.shadowMap.enabled) {
        this.shadowFrameCounter++;
        const rotatingStage = this.state.stage === 1 || this.state.stage === 2;
        const stride = this.shadowNeedsThrottle ? 6 : 3;
        if (this.shadowDirty || (rotatingStage && this.shadowFrameCounter % stride === 0)) {
          this.renderer.shadowMap.needsUpdate = true;
          this.shadowDirty = false;
        }
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateScene(dt: number, elapsed: number): void {
    // Coalesced Stage 4 Foil Needle Hover Raycast (max 1x per frame)
    if (this.hoverNeedsRaycast && this.state.stage === 4 && this.foilTopMesh && this.needleGroup.visible) {
      this.hoverNeedsRaycast = false;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObject(this.foilTopMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        this.foilCursorValid = true;
        this.foilHoverUv.set(hits[0].uv.x * 2 - 1, -(hits[0].uv.y * 2 - 1));
        this.needleGroup.position.set(hits[0].point.x, hits[0].point.y + 0.04, hits[0].point.z);
      } else {
        this.foilCursorValid = false;
      }
    }

    // Smooth Camera Glide
    if (this.camTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camTargetPos.x, 4.8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camTargetPos.y, 4.8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camTargetPos.z, 4.8, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camTargetLook.x, 5.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camTargetLook.y, 5.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camTargetLook.z, 5.5, dt);

      if (this.camera.position.distanceTo(this.camTargetPos) < 0.015) {
        this.camTransitionActive = false;
      }
    }
    this.controls.update();

    // Lantern Sway & Warm Flicker
    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      l.group.rotation.z = Math.sin(elapsed * 0.7 + l.phase) * 0.035;
      l.light.intensity = 1.35 + Math.sin(elapsed * 4.5 + l.phase) * 0.14;
    }

    // Subtle Dust Drift
    if (this.dustPoints) {
      this.dustPoints.rotation.y = elapsed * 0.018;
    }

    // Stage 1: 360° Showcase Rotation + Water Fill Rise
    if (this.hookahRefs) {
      if (this.state.stage === 1) {
        this.hookahRefs.group.rotation.y += dt * 0.45;
      } else if (Math.abs(this.hookahRefs.group.rotation.y) > 0.0005) {
        this.hookahRefs.group.rotation.y = THREE.MathUtils.damp(
          this.hookahRefs.group.rotation.y,
          0,
          4.5,
          dt
        );
      }

      // Water Fill Animation
      const targetWater = this.state.waterFilled ? 1 : 0.02;
      if (Math.abs(this.waterFillAnim - targetWater) > 0.001) {
        this.waterFillAnim = THREE.MathUtils.damp(this.waterFillAnim, targetWater, 4.2, dt);
        this.hookahRefs.waterMesh.scale.y = this.waterFillAnim;
      }

      // Inhale intensity ramp
      const targetInhale = this.isInhaling ? 1 : 0;
      if (this.isInhaling || this.inhaleIntensity > 0.001) {
        this.inhaleIntensity = THREE.MathUtils.damp(this.inhaleIntensity, targetInhale, 7.5, dt);
      }

      // Swaying Hose & Lifted Mouthpiece in Stage 6
      if (this.state.stage === 6) {
        this.hookahRefs.mouthpieceGroup.position.x = 0.45 + Math.sin(elapsed * 1.4) * 0.03;
        this.hookahRefs.mouthpieceGroup.position.y =
          0.95 + this.inhaleIntensity * 0.25 + Math.cos(elapsed * 1.1) * 0.02;
      }

      // Vigorous Rising 3D Water Bubbles while inhaling
      if (this.hookahRefs.bubblesGroup.visible) {
        const bubbleChildren = this.hookahRefs.bubblesGroup.children;
        for (let i = 0; i < bubbleChildren.length; i++) {
          const b = bubbleChildren[i];
          const ud = b.userData as { baseR: number; angle: number; speed: number; offset: number };
          const cy = ((elapsed * ud.speed + ud.offset) % 0.44) + 0.1;
          b.position.y = cy;
          b.position.x = Math.cos(ud.angle + elapsed * 2) * ud.baseR;
          b.position.z = Math.sin(ud.angle + elapsed * 2) * ud.baseR;
        }
      }

      // Bobbing Ice Cubes & Swirling Botanicals (Mint & Lemon)
      if (this.iceGroup.visible) {
        const iceChildren = this.iceGroup.children;
        for (let i = 0; i < iceChildren.length; i++) {
          const c = iceChildren[i];
          const ud = c.userData as { baseY?: number; phase?: number };
          if (ud.baseY !== undefined) {
            c.position.y = ud.baseY + Math.sin(elapsed * 2.1 + (ud.phase ?? 0)) * 0.018;
            c.rotation.z += dt * 0.25;
          }
        }
      }
      if (this.botanicalsGroup.visible) {
        const botChildren = this.botanicalsGroup.children;
        for (let idx = 0; idx < botChildren.length; idx++) {
          const item = botChildren[idx];
          const ud = item.userData as { baseY?: number; angle?: number; radius?: number };
          const ang = (ud.angle ?? idx) + elapsed * (0.45 + this.inhaleIntensity * 1.4);
          const r = ud.radius ?? 0.16;
          item.position.x = Math.cos(ang) * r;
          item.position.z = Math.sin(ang) * r;
          item.position.y = (ud.baseY ?? 0.42) + Math.sin(elapsed * 1.9 + idx) * 0.022;
          item.rotation.y += dt * 0.55;
        }
      }
    }

    // Stage 2: Smoothly rotate 8-bowl tray & animate bowl snap onto grommet
    if (this.trayGroup.visible) {
      this.trayGroup.rotation.y += dt * 0.32;
      for (let i = 0; i < this.trayBowlGroups.length; i++) {
        this.trayBowlGroups[i].group.rotation.y -= dt * 0.5;
      }
    }
    if (this.bowlSnapOffset > 0.001) {
      this.bowlSnapOffset = THREE.MathUtils.damp(this.bowlSnapOffset, 0, 12, dt);
      this.bowlContainer.position.y = this.bowlMountY + this.bowlSnapOffset;
    }

    // Stage 4: Needle plunge spring back
    if (this.needlePlunge > 0.001) {
      this.needlePlunge = THREE.MathUtils.damp(this.needlePlunge, 0, 18, dt);
      if (this.foilCursorValid) {
        this.needleGroup.position.y =
          this.bowlMountY + this.bowlFoilY + 0.04 - this.needlePlunge * 0.055;
      }
    }

    // Stage 6: 3D Tongs Ash-Tap Animation + Falling Ash Particles
    if (this.tongsTapProgress > 0.002) {
      this.tongsTapProgress = THREE.MathUtils.damp(this.tongsTapProgress, 0, 5.2, dt);
      const wave = Math.sin(this.tongsTapProgress * Math.PI);
      const tapDip = Math.abs(Math.sin(this.tongsTapProgress * Math.PI * 3.0)) * 0.06;
      const targetY = this.bowlMountY + this.bowlFoilY + 0.28 - wave * 0.14 - tapDip;
      this.tongsGroup.position.set(0.32 * (1 - wave) + 0.16, targetY, 0.25);
      this.tongsGroup.rotation.set(0.28, -0.55, -0.15);
      if (this.tongsArmA && this.tongsArmB) {
        const pinch = Math.sin(this.tongsTapProgress * Math.PI * 3.0) * 0.03;
        this.tongsArmA.rotation.y = -0.05 + pinch;
        this.tongsArmB.rotation.y = 0.05 - pinch;
      }
      if (this.tongsTapProgress <= 0.02) {
        this.tongsTapProgress = 0;
        this.tongsGroup.visible = false;
      }
    }

    for (let i = 0; i < this.ashPool.length; i++) {
      const a = this.ashPool[i];
      if (!a.active) continue;
      a.life += dt;
      if (a.life >= a.maxLife) {
        a.active = false;
        a.mesh.visible = false;
        continue;
      }
      a.vy -= 1.8 * dt;
      a.mesh.position.x += a.vx * dt;
      a.mesh.position.y += a.vy * dt;
      a.mesh.position.z += a.vz * dt;
      const mat = a.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 1 - a.life / a.maxLife;
    }

    // Stage 5 & 6: Update Coal Shader Uniforms + Sparks on Burner (zero array allocations)
    let hasBurnerCoals = false;
    let bowlCoalsCount = 0;
    const coals = this.state.coals;
    for (let i = 0; i < coals.length; i++) {
      const loc = coals[i].location;
      if (loc === 'burner') hasBurnerCoals = true;
      else if (loc === 'bowl') bowlCoalsCount++;
    }

    if (this.burnerLight) {
      this.burnerLight.intensity =
        this.state.stage === 5 ? 2.2 + Math.sin(elapsed * 6) * 0.25 : 0.4;
    }

    for (let i = 0; i < this.coalMeshes.length; i++) {
      const cm = this.coalMeshes[i];
      cm.material.uniforms.uTime.value = elapsed;
      cm.material.uniforms.uInhale.value = this.inhaleIntensity;
    }

    if (this.state.stage === 5 && hasBurnerCoals && Math.random() < 0.35) {
      for (let i = 0; i < this.sparksPool.length; i++) {
        const sp = this.sparksPool[i];
        if (!sp.active) {
          sp.active = true;
          sp.life = 0;
          sp.maxLife = 0.55 + Math.random() * 0.5;
          sp.mesh.position.set(
            (Math.random() - 0.5) * 0.36,
            0.25,
            (Math.random() - 0.5) * 0.36
          );
          sp.vx = (Math.random() - 0.5) * 0.35;
          sp.vy = 0.55 + Math.random() * 0.55;
          sp.vz = (Math.random() - 0.5) * 0.35;
          sp.mesh.visible = true;
          break;
        }
      }
    }

    for (let i = 0; i < this.sparksPool.length; i++) {
      const sp = this.sparksPool[i];
      if (!sp.active) continue;
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      const s = 1 - sp.life / sp.maxLife;
      sp.mesh.scale.setScalar(s);
    }

    // Smoothly track bowlHeat (0%–100%) every frame for continuous smoke & O-ring interpolation
    const targetHeatNorm = normalizeBowlHeat(this.state.bowlHeat);
    this.smoothedHeatNorm = THREE.MathUtils.damp(this.smoothedHeatNorm, targetHeatNorm, 6.0, dt);
    const h = this.smoothedHeatNorm;
    const heatOpacity = sampleHeatOpacity(h);
    const heatScaleMult = sampleHeatScaleMult(h);
    const heatGrowMult = sampleHeatGrowMult(h);
    const heatMaxScale = 1.35 + h * 1.55;
    const emberBlend = sampleHeatEmberBlend(h);

    // Subtle wispy heat trail when coals sit on the bowl (scales with bowlHeat)
    const wispChance = (this.isInhaling ? 0.32 : 0.08) + h * 0.26;
    if (bowlCoalsCount > 0 && Math.random() < wispChance) {
      this.spawnAmbientBowlWisp();
    }

    // Stage 6 & Ambient Side-Plume Volumetric Smoke Physics (Pooled, Heat-Reactive)
    for (let i = 0; i < this.smokePool.length; i++) {
      const p = this.smokePool[i];
      if (!p.active) continue;

      p.life += dt;
      const t = p.life / p.maxLife;
      if (
        t >= 1 ||
        Math.abs(p.sprite.position.x) > 4.4 ||
        p.sprite.position.y > 4.6
      ) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }

      // Smooth side-drifting curl turbulence + gentle upward buoyancy
      const curlX = Math.sin(elapsed * 1.6 + p.seed + p.sprite.position.y * 1.9) * 0.34;
      const curlZ = Math.cos(elapsed * 1.2 + p.seed + p.sprite.position.x * 1.5) * 0.26;
      p.vx = THREE.MathUtils.damp(p.vx, p.sideDrift + curlX, 2.2, dt);
      p.vy = THREE.MathUtils.damp(p.vy, 0.56 + h * 0.16, 1.6, dt);
      p.vz = THREE.MathUtils.damp(p.vz, curlZ, 2.0, dt);

      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;

      if (p.isAmbient || p.isPurge) {
        p.baseScale = Math.min(1.45, p.baseScale + p.growRate * dt);
        p.sprite.scale.set(p.baseScale, p.baseScale, 1);
      } else {
        p.baseScale = Math.min(heatMaxScale, p.baseScale + p.growRate * heatGrowMult * dt);
        const effScale = p.baseScale * heatScaleMult;
        p.sprite.scale.set(effScale, effScale, 1);
      }

      const fadeIn = Math.min(1, t * 8.5);
      const fadeOut = Math.pow(1 - t, p.isAmbient ? 1.4 : 1.28);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      const targetPeakAlpha = p.isPurge
        ? 0.34
        : p.isAmbient
        ? Math.min(0.24, heatOpacity * p.opacityFactor)
        : Math.min(0.95, heatOpacity * p.opacityFactor);
      mat.opacity = targetPeakAlpha * fadeIn * fadeOut;
      if (!p.isPurge) {
        mat.color.setRGB(
          THREE.MathUtils.lerp(p.baseR, 0.76, emberBlend),
          THREE.MathUtils.lerp(p.baseG, 0.69, emberBlend),
          THREE.MathUtils.lerp(p.baseB, 0.64, emberBlend)
        );
      }
      mat.rotation += dt * 0.22 * (i % 2 === 0 ? 1 : -1);
    }

    // Stage 6: 3D Torus Smoke O-Rings drifting into Side-Plume Channel (Shader-Driven Thickness & Opacity)
    const oRingTubeScale = sampleHeatORingTubeScale(h);
    const oRingTargetOpacity = sampleHeatORingOpacity(h);
    const oRingSoftness =
      h <= 0.35
        ? THREE.MathUtils.lerp(1.35, 1.0, h / 0.35)
        : h <= 0.75
        ? THREE.MathUtils.lerp(1.0, 0.65, (h - 0.35) / 0.40)
        : THREE.MathUtils.lerp(0.65, 0.45, (h - 0.75) / 0.25);

    for (let i = 0; i < this.oRingPool.length; i++) {
      const ring = this.oRingPool[i];
      if (!ring.active) continue;

      if (ring.delay > 0) {
        ring.delay -= dt;
        continue;
      }
      ring.mesh.visible = true;
      ring.life += dt;
      const t = ring.life / ring.maxLife;
      if (t >= 1 || ring.mesh.position.x > 4.2) {
        ring.active = false;
        ring.mesh.visible = false;
        continue;
      }

      ring.vx = THREE.MathUtils.damp(ring.vx, 1.05, 1.2, dt);
      ring.vy = THREE.MathUtils.damp(ring.vy, 0.45, 1.4, dt);
      ring.mesh.position.x += ring.vx * dt;
      ring.mesh.position.y += ring.vy * dt;
      ring.mesh.position.z += ring.vz * dt;

      ring.scale = 0.52 + t * (1.55 + h * 1.15);
      ring.mesh.scale.setScalar(ring.scale);
      ring.mesh.rotation.z += ring.spin * dt;
      ring.mesh.rotation.x += 0.18 * dt;

      const fadeIn = Math.min(1, t * 9.0);
      const fadeOut = Math.pow(1 - t, 1.25);
      const uniforms = ring.material.uniforms;
      uniforms.uTubeScale.value = oRingTubeScale;
      uniforms.uSoftness.value = oRingSoftness;
      uniforms.uOpacity.value = oRingTargetOpacity * fadeIn * fadeOut;
      uniforms.uColor.value.setRGB(
        THREE.MathUtils.lerp(ring.baseR, 0.76, emberBlend),
        THREE.MathUtils.lerp(ring.baseG, 0.69, emberBlend),
        THREE.MathUtils.lerp(ring.baseB, 0.64, emberBlend)
      );
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.controls.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.foilTexSet.map.dispose();
    this.foilTexSet.bumpMap.dispose();
    this.smokeTex.dispose();
    disposeTobaccoTextureCache();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
