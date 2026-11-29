import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOWLS, COALS, FLAVOURS, HOOKAHS, VASE_LED_OPTIONS, VASE_TINT_OPTIONS } from '../data/loungeData';
import {
  BowlId,
  CoalPieceState,
  CoalTypeId,
  EnginePerfMetrics,
  FoilHole,
  HookahId,
  HookahSessionState,
  LoungeEnvironmentId,
  LoungeThemeId,
  QualityPresetId,
  StageId,
  TimeOfDayId,
} from '../types/hookah';
import {
  buildBowlMesh,
  buildCoalPieceMesh,
  buildHookahMesh,
  BuiltHookahRefs,
  HOSE_FLEX_UNIFORM,
  SHARED_BUILDER_RESOURCES,
  WATER_WAVE_UNIFORM,
} from './hookahBuilder';
import {
  createSecondaryEnvironmentsRig,
  SecondaryEnvironmentsRig,
} from './loungeEnvironments';
import {
  createBokehOrbTexture,
  createDarkMarbleTextures,
  createDarkStoneWallTextures,
  createFoilTextureSet,
  createMahoganyTextures,
  createSmokeCloudTextureSet,
  disposeHookahSurfaceDetailTextures,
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
  aspect: number;
  rotSpeed: number;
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

export type HookahInspectView = 'full' | 'base' | 'stem' | 'hose' | 'bowl';

export interface EngineCallbacks {
  onFoilPoke?: (hole: FoilHole) => void;
  onBowlClickInStage3?: (nx: number, ny: number) => void;
  onSelectBowlInTray?: (bowlId: BowlId) => void;
  onInspectViewChange?: (view: HookahInspectView) => void;
  onVaseClick?: () => void;
  onCoalClickInStage5?: (coalId: number) => void;
  onBowlCoalTapInStage6?: () => void;
  onMouthpieceInhaleStart?: () => void;
  onMouthpieceInhaleEnd?: () => void;
  onThunder?: () => void;
  onPerfMetrics?: (metrics: EnginePerfMetrics) => void;
}

export class HookahLoungeEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private isLowTier: boolean;
  private effectTier: 'low' | 'medium' | 'high';
  private qualityPreset: QualityPresetId = 'auto';
  private maxAniso: number;
  private basePixelRatio: number;
  private currentPixelRatio: number;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private isPageHidden = false;
  private contextLost = false;

  // Adaptive performance, shadow throttling & telemetry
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
  private frameRing = new Float64Array(120);
  private frameScratch = new Float64Array(120);
  private frameRingIdx = 0;
  private frameRingCount = 0;
  private lastPerfEmitMs = 0;
  private lastLoopTickMs = 0;
  private perfListeners = new Set<(metrics: EnginePerfMetrics) => void>();
  private calmBubblesZeroed = false;
  private allowAnisotropy = false;

  // Camera interpolation & close-up inspection state
  private camTargetPos = new THREE.Vector3(0, 2.2, 4.4);
  private camTargetLook = new THREE.Vector3(0, 1.35, 0);
  private camTransitionActive = true;
  private inspectSpinEnabled = true;
  private activeInspectView: HookahInspectView = 'full';

  // Environment props, venue groups & atmosphere targets
  private modernLuxuryBackGroup = new THREE.Group();
  private edisonPendantsGroup = new THREE.Group();
  private lanternsGroup = new THREE.Group();
  private envRig: SecondaryEnvironmentsRig | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private neonStripMesh: THREE.Mesh | null = null;
  private underCounterGlowMat: THREE.MeshBasicMaterial | null = null;
  private kickplateLedMat: THREE.MeshBasicMaterial | null = null;
  private shelfLedMat: THREE.MeshBasicMaterial | null = null;
  private shelfWashMat: THREE.MeshBasicMaterial | null = null;
  private displayBaseGlowMat: THREE.MeshBasicMaterial | null = null;
  private wallEmblemLedMat: THREE.MeshBasicMaterial | null = null;
  private backWallMesh: THREE.Mesh | null = null;
  private loungeFloorMat: THREE.MeshStandardMaterial | null = null;
  private lanterns: Array<{
    group: THREE.Group;
    bodyMat: THREE.MeshStandardMaterial;
    beam: THREE.Mesh;
    beamMat: THREE.MeshBasicMaterial;
    phase: number;
  }> = [];
  private lanternMainLight: THREE.PointLight | null = null;
  private edisonPendants: Array<{
    group: THREE.Group;
    filamentMat: THREE.MeshBasicMaterial;
    haloMat: THREE.SpriteMaterial;
    phase: number;
  }> = [];
  private bokehSprites: Array<{
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    baseOpacity: number;
    phase: number;
    baseY: number;
  }> = [];
  private bokehTex: THREE.CanvasTexture | null = null;
  private loungeTexturesToDispose: THREE.Texture[] = [];
  private dustPoints: THREE.Points | null = null;
  private starPoints: THREE.Points | null = null;
  private currentTheme: LoungeThemeId | null = null;
  private currentEnvironment: LoungeEnvironmentId | null = null;
  private currentTimeOfDay: TimeOfDayId | null = null;
  private currentCustomizationKey = '';
  private mouthpieceHoldActive = false;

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
  private bowlCoalLight: THREE.PointLight | null = null;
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
  private smokeTextures: THREE.CanvasTexture[];

  // Interaction
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private callbacks: EngineCallbacks;

  // Latest synced session snapshot & physical effect envelopes
  private state: HookahSessionState;
  private isInhaling = false;
  private inhaleIntensity = 0;
  private waterFillAnim = 1;
  private waterSplashEnergy = 0;
  private waterAgitation = 0;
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
    this.effectTier =
      this.isSoftwareGl || this.isLowTier
        ? 'low'
        : hwThreads >= 8 && (devMem === undefined || devMem >= 8)
        ? 'high'
        : 'medium';

    this.basePixelRatio = this.isSoftwareGl
      ? 1
      : this.isLowTier
      ? Math.min(window.devicePixelRatio || 1, 1.15)
      : Math.min(window.devicePixelRatio || 1, 1.5);
    this.currentPixelRatio = this.basePixelRatio;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isLowTier,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.transmissionResolutionScale = 0.25;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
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
    this.controls.dampingFactor = 0.055;
    this.controls.rotateSpeed = 0.75;
    this.controls.zoomSpeed = 0.85;
    this.controls.panSpeed = 0.65;
    this.controls.minPolarAngle = 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 0.48;
    this.controls.maxDistance = 7.8;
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
    this.smokeTextures = createSmokeCloudTextureSet();

    this.buildLoungeEnvironment();
    this.buildStageProps();
    this.initSmokePool();
    this.initORingPool();
    this.initSparkPool();
    this.initAshPool();

    if (this.effectTier !== 'low') {
      this.bowlCoalLight = new THREE.PointLight('#FF6B1A', 0, 1.85);
      this.bowlCoalLight.position.set(0, 2.75, 0);
      this.scene.add(this.bowlCoalLight);
    }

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
    // 3-Point + Warm/Cool Majlis Lighting Rig (foreground workbench brighter than backdrop)
    this.hemiLight = new THREE.HemisphereLight('#93C5FD', '#291711', 0.65);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FDE68A', 1.88);
    this.keyLight.position.set(3.5, 6.2, 4.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isLowTier ? 512 : 768;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 11.5;
    const d = 2.15;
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

    // Shared Architectural Lounge Materials
    const { map: woodMap, bumpMap: woodBump } = createMahoganyTextures(this.maxAniso);
    const { map: marbleMap, bumpMap: marbleBump } = createDarkMarbleTextures(this.maxAniso);
    const { map: stoneMap, bumpMap: stoneBump } = createDarkStoneWallTextures(this.maxAniso);
    this.bokehTex = createBokehOrbTexture();
    this.loungeTexturesToDispose.push(
      woodMap,
      woodBump,
      marbleMap,
      marbleBump,
      stoneMap,
      stoneBump,
      this.bokehTex
    );

    const walnutMat = new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.012,
      roughness: 0.36,
      metalness: 0.08,
    });
    const slateSlatMat = new THREE.MeshStandardMaterial({
      color: '#171519',
      roughness: 0.72,
      metalness: 0.08,
    });
    const marbleTopMat = new THREE.MeshStandardMaterial({
      map: marbleMap,
      bumpMap: marbleBump,
      bumpScale: 0.006,
      roughness: 0.25,
      metalness: 0.1,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#D4943A',
      metalness: 0.88,
      roughness: 0.24,
    });
    const matteBlackMat = new THREE.MeshStandardMaterial({
      color: '#121216',
      metalness: 0.45,
      roughness: 0.48,
    });
    const stoneWallMat = new THREE.MeshStandardMaterial({
      color: '#D4D0DC',
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.04,
    });

    this.scene.add(this.modernLuxuryBackGroup);
    this.scene.add(this.lanternsGroup);
    this.scene.add(this.edisonPendantsGroup);

    this.buildBarCounterArchitecture(walnutMat, marbleTopMat, brassMat, matteBlackMat);
    this.buildBackBarWallAndShelves(walnutMat, slateSlatMat, brassMat, stoneWallMat);
    this.buildShelfDisplayProps(brassMat, matteBlackMat, walnutMat);
    this.buildHangingLanternsAndEdisons(brassMat);
    this.buildCornerPlantersAndWallArt(brassMat, matteBlackMat, walnutMat);
    this.buildBackWallBokehAndDust();

    this.envRig = createSecondaryEnvironmentsRig(
      this.scene,
      this.smokeTextures[0],
      this.maxAniso,
      this.isLowTier,
      brassMat,
      walnutMat,
      matteBlackMat
    );
  }

  private freezeStatic(mesh: THREE.Object3D): void {
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
  }

  private buildBarCounterArchitecture(
    walnutMat: THREE.MeshStandardMaterial,
    marbleTopMat: THREE.MeshStandardMaterial,
    brassMat: THREE.MeshStandardMaterial,
    matteBlackMat: THREE.MeshStandardMaterial
  ): void {
    // 1. Polished Dark Marble / Slate Countertop (Top surface strictly at y = 0)
    const marbleSlab = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.08, 5.2), marbleTopMat);
    marbleSlab.position.set(0, -0.04, 0.45);
    marbleSlab.receiveShadow = true;
    this.freezeStatic(marbleSlab);
    this.scene.add(marbleSlab);

    // Beveled Dark Walnut Sub-Apron & Overhang Molding
    const walnutMolding = new THREE.Mesh(new THREE.BoxGeometry(11.24, 0.09, 5.04), walnutMat);
    walnutMolding.position.set(0, -0.125, 0.43);
    this.freezeStatic(walnutMolding);
    this.scene.add(walnutMolding);

    // Recessed Lower Mahogany Bar Apron Body
    const apronBody = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.94, 4.72), walnutMat);
    apronBody.position.set(0, -0.63, 0.35);
    this.freezeStatic(apronBody);
    this.scene.add(apronBody);

    // Brushed Brass Perimeter Bullnose Inlay Rail
    const frontBrassRail = new THREE.Mesh(new THREE.BoxGeometry(11.44, 0.032, 0.05), brassMat);
    frontBrassRail.position.set(0, -0.016, 3.05);
    this.freezeStatic(frontBrassRail);
    this.scene.add(frontBrassRail);

    const lowerBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(11.26, 0.024, 0.04), brassMat);
    lowerBrassTrim.position.set(0, -0.165, 2.95);
    this.freezeStatic(lowerBrassTrim);
    this.scene.add(lowerBrassTrim);

    // Instanced Vertical Brass Fluting Ribs across Counter Front
    const fluteCount = 15;
    const fluteGeo = new THREE.BoxGeometry(0.025, 0.86, 0.03);
    const fluteInst = new THREE.InstancedMesh(fluteGeo, brassMat, fluteCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < fluteCount; i++) {
      const fx = -5.0 + (i / (fluteCount - 1)) * 10.0;
      dummy.position.set(fx, -0.63, 2.72);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fluteInst.setMatrixAt(i, dummy.matrix);
    }
    fluteInst.instanceMatrix.needsUpdate = true;
    this.freezeStatic(fluteInst);
    this.scene.add(fluteInst);

    // Recessed Under-Counter LED Strip (warm amber / electric-violet, themed dynamically)
    this.neonStripMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10.9, 0.028, 0.045),
      new THREE.MeshBasicMaterial({ color: '#7C3AED' })
    );
    this.neonStripMesh.position.set(0, -0.185, 2.86);
    this.freezeStatic(this.neonStripMesh);
    this.scene.add(this.neonStripMesh);

    // Soft Under-Counter Wash Plane casting subtle glow onto the counter front & trim
    this.underCounterGlowMat = new THREE.MeshBasicMaterial({
      color: '#7C3AED',
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const underWash = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 0.42), this.underCounterGlowMat);
    underWash.position.set(0, -0.36, 2.75);
    underWash.rotation.x = -0.22;
    this.freezeStatic(underWash);
    this.scene.add(underWash);

    // Recessed Kickplate LED & Slate Lounge Floor (y = -1.10)
    this.loungeFloorMat = new THREE.MeshStandardMaterial({
      color: '#0D0C10',
      roughness: 0.42,
      metalness: 0.15,
    });
    const loungeFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), this.loungeFloorMat);
    loungeFloor.rotation.x = -Math.PI / 2;
    loungeFloor.position.set(0, -1.1, 0.2);
    this.freezeStatic(loungeFloor);
    this.scene.add(loungeFloor);

    this.kickplateLedMat = new THREE.MeshBasicMaterial({ color: '#D97706' });
    const kickLed = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.024, 0.04), this.kickplateLedMat);
    kickLed.position.set(0, -1.07, 2.73);
    this.freezeStatic(kickLed);
    this.scene.add(kickLed);

    const floorGlowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 1.35),
      this.underCounterGlowMat
    );
    floorGlowPlane.rotation.x = -Math.PI / 2;
    floorGlowPlane.position.set(0, -1.095, 3.35);
    this.freezeStatic(floorGlowPlane);
    this.scene.add(floorGlowPlane);

    // Subtle Brass Corner Bar Footrest / Base Plinths
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.82, 0.07, 4.74), matteBlackMat);
    plinth.position.set(0, -1.065, 0.35);
    this.freezeStatic(plinth);
    this.scene.add(plinth);

    // Velvet Prep Mat under Central Hookah (kept crisp for foreground silhouette)
    const matMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.98, 0.016, 40),
      new THREE.MeshStandardMaterial({ color: '#141218', roughness: 0.88 })
    );
    matMesh.position.set(0, 0.008, 0);
    matMesh.receiveShadow = true;
    this.freezeStatic(matMesh);
    this.scene.add(matMesh);

    const matGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.01, 8, 48), brassMat);
    matGoldRing.rotation.x = Math.PI / 2;
    matGoldRing.position.set(0, 0.016, 0);
    this.freezeStatic(matGoldRing);
    this.scene.add(matGoldRing);
  }

  private buildBackBarWallAndShelves(
    walnutMat: THREE.MeshStandardMaterial,
    slateSlatMat: THREE.MeshStandardMaterial,
    brassMat: THREE.MeshStandardMaterial,
    stoneWallMat: THREE.MeshStandardMaterial
  ): void {
    // Architectural Textured Charcoal Stone Feature Wall
    this.backWallMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 9.5), stoneWallMat);
    this.backWallMesh.position.set(0, 3.25, -3.52);
    this.freezeStatic(this.backWallMesh);
    this.modernLuxuryBackGroup.add(this.backWallMesh);

    // Smoked Obsidian Back-Bar Mirror Panels inside Slim Brass Frames
    const smokedMirrorMat = new THREE.MeshStandardMaterial({
      color: '#0A0A0F',
      metalness: 0.78,
      roughness: 0.1,
    });
    [-2.3, 0, 2.3].forEach((mx) => {
      const mirrorPane = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 3.65), smokedMirrorMat);
      mirrorPane.position.set(mx, 2.55, -3.46);
      this.freezeStatic(mirrorPane);
      this.modernLuxuryBackGroup.add(mirrorPane);

      // Slim vertical brass dividers framing each mirror bay
      const frameV1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 3.74, 0.05), brassMat);
      frameV1.position.set(mx - 1.04, 2.55, -3.44);
      this.freezeStatic(frameV1);
      this.modernLuxuryBackGroup.add(frameV1);

      const frameV2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 3.74, 0.05), brassMat);
      frameV2.position.set(mx + 1.04, 2.55, -3.44);
      this.freezeStatic(frameV2);
      this.modernLuxuryBackGroup.add(frameV2);
    });

    // Top & Bottom Horizontal Architectural Brass Moldings
    const topCornice = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.14), brassMat);
    topCornice.position.set(0, 4.44, -3.42);
    this.freezeStatic(topCornice);
    this.modernLuxuryBackGroup.add(topCornice);

    const lowerDado = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.05, 0.12), brassMat);
    lowerDado.position.set(0, 0.72, -3.42);
    this.freezeStatic(lowerDado);
    this.modernLuxuryBackGroup.add(lowerDado);

    // Charcoal-Matte Vertical Wood Slat Panels flanking the Mirror Bay (1 InstancedMesh!)
    const slatsPerSide = 22;
    const slatGeo = new THREE.BoxGeometry(0.065, 5.2, 0.08);
    const slatInst = new THREE.InstancedMesh(slatGeo, slateSlatMat, slatsPerSide * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let side = -1; side <= 1; side += 2) {
      for (let s = 0; s < slatsPerSide; s++) {
        const sx = side * (3.62 + s * 0.115);
        dummy.position.set(sx, 2.55, -3.44);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        slatInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    slatInst.instanceMatrix.needsUpdate = true;
    this.freezeStatic(slatInst);
    this.modernLuxuryBackGroup.add(slatInst);

    // Subtle Moorish Arch Silhouette Accent Framing the Center Bay
    const centerArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.035, 10, 36, Math.PI),
      brassMat
    );
    centerArch.position.set(0, 3.85, -3.42);
    this.freezeStatic(centerArch);
    this.modernLuxuryBackGroup.add(centerArch);

    // 3-Tier Thick Dark-Wood Floating Shelves with Concealed Warm-Gold Backlit LED Strips
    this.shelfLedMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    this.shelfWashMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const shelfHeights = [1.56, 2.42, 3.28];
    const shelfGeo = new THREE.BoxGeometry(6.95, 0.085, 0.56);
    const shelfTrimGeo = new THREE.BoxGeometry(6.96, 0.018, 0.024);
    const shelfLedGeo = new THREE.BoxGeometry(6.8, 0.022, 0.025);
    const shelfWashGeo = new THREE.PlaneGeometry(6.9, 0.52);

    shelfHeights.forEach((sy) => {
      const shelf = new THREE.Mesh(shelfGeo, walnutMat);
      shelf.position.set(0, sy, -3.14);
      this.freezeStatic(shelf);
      this.modernLuxuryBackGroup.add(shelf);

      // Front brass shelf edge trim
      const edgeTrim = new THREE.Mesh(shelfTrimGeo, brassMat);
      edgeTrim.position.set(0, sy, -2.855);
      this.freezeStatic(edgeTrim);
      this.modernLuxuryBackGroup.add(edgeTrim);

      // Concealed rear warm-gold LED strip
      const ledStrip = new THREE.Mesh(shelfLedGeo, this.shelfLedMat!);
      ledStrip.position.set(0, sy + 0.048, -3.4);
      this.freezeStatic(ledStrip);
      this.modernLuxuryBackGroup.add(ledStrip);

      // Soft wall-wash backlight halo above shelf
      const wash = new THREE.Mesh(shelfWashGeo, this.shelfWashMat!);
      wash.position.set(0, sy + 0.28, -3.445);
      this.freezeStatic(wash);
      this.modernLuxuryBackGroup.add(wash);
    });
  }

  private buildShelfDisplayProps(
    brassMat: THREE.MeshStandardMaterial,
    matteBlackMat: THREE.MeshStandardMaterial,
    walnutMat: THREE.MeshStandardMaterial
  ): void {
    // Shared materials for shelf props (low draw calls, zero shadow overhead)
    const crystalGlassMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.84,
    });
    const glowingCrystalMat = new THREE.MeshStandardMaterial({
      color: '#312E81',
      emissive: '#4338CA',
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    this.displayBaseGlowMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });

    // Shared display hookah geometries
    const bellBaseGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.115, 0.0),
        new THREE.Vector2(0.125, 0.06),
        new THREE.Vector2(0.08, 0.17),
        new THREE.Vector2(0.036, 0.25),
      ],
      16
    );
    const modernBaseGeo = new THREE.CylinderGeometry(0.075, 0.11, 0.23, 16);
    const stemGeo = new THREE.CylinderGeometry(0.02, 0.026, 0.36, 10);
    const sleeveGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.24, 12);
    const trayGeo = new THREE.CylinderGeometry(0.105, 0.065, 0.018, 16);
    const miniBowlGeo = new THREE.CylinderGeometry(0.042, 0.022, 0.075, 12);
    const glowRingGeo = new THREE.TorusGeometry(0.095, 0.008, 6, 18);

    // 1. 8 Scaled 3D Display Hookahs arranged neatly across the 3 floating shelves
    const displayHookahs: Array<{
      x: number;
      y: number;
      z: number;
      style: 'km-brass' | 'alpha-black' | 'crystal-glow';
      scale: number;
    }> = [
      // Bottom shelf (y = 1.605)
      { x: -2.85, y: 1.605, z: -3.12, style: 'km-brass', scale: 1.05 },
      { x: -1.45, y: 1.605, z: -3.15, style: 'crystal-glow', scale: 0.96 },
      { x: 1.55, y: 1.605, z: -3.14, style: 'alpha-black', scale: 1.0 },
      { x: 2.9, y: 1.605, z: -3.12, style: 'km-brass', scale: 1.05 },
      // Middle shelf (y = 2.465)
      { x: -2.55, y: 2.465, z: -3.14, style: 'alpha-black', scale: 0.96 },
      { x: 2.45, y: 2.465, z: -3.14, style: 'crystal-glow', scale: 0.98 },
      // Top shelf (y = 3.325)
      { x: -1.95, y: 3.325, z: -3.15, style: 'km-brass', scale: 1.02 },
      { x: 2.05, y: 3.325, z: -3.15, style: 'alpha-black', scale: 0.95 },
    ];

    displayHookahs.forEach((dh) => {
      const grp = new THREE.Group();
      grp.position.set(dh.x, dh.y, dh.z);
      grp.scale.setScalar(dh.scale);

      const baseMat =
        dh.style === 'crystal-glow' ? glowingCrystalMat : crystalGlassMat;
      const baseMesh = new THREE.Mesh(
        dh.style === 'alpha-black' ? modernBaseGeo : bellBaseGeo,
        baseMat
      );
      grp.add(baseMesh);

      if (dh.style === 'crystal-glow') {
        const ring = new THREE.Mesh(glowRingGeo, this.displayBaseGlowMat!);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.025;
        grp.add(ring);
      }

      const stemMat = dh.style === 'alpha-black' ? matteBlackMat : brassMat;
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.42;
      grp.add(stem);

      if (dh.style === 'alpha-black') {
        const sleeve = new THREE.Mesh(sleeveGeo, matteBlackMat);
        sleeve.position.y = 0.39;
        grp.add(sleeve);
      }

      const tray = new THREE.Mesh(trayGeo, brassMat);
      tray.position.y = 0.57;
      grp.add(tray);

      const bowl = new THREE.Mesh(
        miniBowlGeo,
        dh.style === 'km-brass' ? walnutMat : matteBlackMat
      );
      bowl.position.y = 0.63;
      grp.add(bowl);

      grp.traverse((c) => this.freezeStatic(c));
      this.freezeStatic(grp);
      this.modernLuxuryBackGroup.add(grp);
    });

    // 2. Stacked Luxury Shisha Flavour Tins & Apothecary Jars (InstancedMesh)
    const tinGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.075, 16);
    const tinMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      metalness: 0.72,
      roughness: 0.28,
    });
    const tinPlacements: Array<[number, number, number, string]> = [
      // Bottom shelf cluster (left-center)
      [-2.18, 1.64, -3.08, '#D97706'],
      [-2.18, 1.716, -3.08, '#991B1B'],
      [-2.18, 1.792, -3.08, '#D97706'],
      [-1.98, 1.64, -3.12, '#065F46'],
      [-1.98, 1.716, -3.12, '#1E293B'],
      // Middle shelf clusters
      [-1.65, 2.5, -3.1, '#991B1B'],
      [-1.65, 2.576, -3.1, '#D97706'],
      [-1.44, 2.5, -3.14, '#1E293B'],
      [1.65, 2.5, -3.1, '#065F46'],
      [1.65, 2.576, -3.1, '#D97706'],
      [1.86, 2.5, -3.13, '#7C2D12'],
      // Top shelf stacks
      [-2.68, 3.36, -3.1, '#D97706'],
      [-2.68, 3.436, -3.1, '#991B1B'],
      [-2.48, 3.36, -3.13, '#065F46'],
      [2.68, 3.36, -3.1, '#1E293B'],
      [2.68, 3.436, -3.1, '#D97706'],
    ];

    const tinInst = new THREE.InstancedMesh(tinGeo, tinMat, tinPlacements.length);
    const dummy = new THREE.Object3D();
    const colorTmp = new THREE.Color();
    tinPlacements.forEach(([x, y, z, hex], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tinInst.setMatrixAt(i, dummy.matrix);
      tinInst.setColorAt(i, colorTmp.set(hex));
    });
    tinInst.instanceMatrix.needsUpdate = true;
    if (tinInst.instanceColor) tinInst.instanceColor.needsUpdate = true;
    this.freezeStatic(tinInst);
    this.modernLuxuryBackGroup.add(tinInst);

    // Dark-Amber Molasses Apothecary Jars + Brass Lids (InstancedMesh)
    const jarGeo = new THREE.CylinderGeometry(0.068, 0.074, 0.19, 14);
    const jarMat = new THREE.MeshStandardMaterial({
      color: '#78350F',
      roughness: 0.16,
      metalness: 0.15,
      transparent: true,
      opacity: 0.9,
    });
    const lidGeo = new THREE.CylinderGeometry(0.056, 0.058, 0.032, 12);
    const jarCoords: Array<[number, number, number]> = [
      [-0.85, 2.56, -3.12],
      [-0.66, 2.56, -3.15],
      [0.82, 2.56, -3.12],
      [1.02, 2.56, -3.15],
      [-0.72, 3.42, -3.12],
      [-0.52, 3.42, -3.14],
      [0.62, 3.42, -3.12],
      [0.82, 3.42, -3.14],
    ];
    const jarInst = new THREE.InstancedMesh(jarGeo, jarMat, jarCoords.length);
    const lidInst = new THREE.InstancedMesh(lidGeo, brassMat, jarCoords.length);
    jarCoords.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      jarInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 0.105, z);
      dummy.updateMatrix();
      lidInst.setMatrixAt(i, dummy.matrix);
    });
    jarInst.instanceMatrix.needsUpdate = true;
    lidInst.instanceMatrix.needsUpdate = true;
    this.freezeStatic(jarInst);
    this.freezeStatic(lidInst);
    this.modernLuxuryBackGroup.add(jarInst, lidInst);

    // 3. Ceramic Chillam Bowls on Brass Stands (InstancedMesh)
    const ceramicBowlGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.02, 0.0),
        new THREE.Vector2(0.025, 0.045),
        new THREE.Vector2(0.062, 0.105),
        new THREE.Vector2(0.056, 0.115),
        new THREE.Vector2(0.018, 0.075),
      ],
      14
    );
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.25,
      metalness: 0.08,
    });
    const standGeo = new THREE.CylinderGeometry(0.036, 0.046, 0.032, 12);
    const bowlStandCoords: Array<[number, number, number, string]> = [
      [-0.55, 1.605, -3.08, '#9A3412'],
      [-0.32, 1.605, -3.12, '#0F766E'],
      [-0.08, 1.605, -3.08, '#1E293B'],
      [0.24, 1.605, -3.11, '#B45309'],
      [0.52, 1.605, -3.08, '#7F1D1D'],
      [-0.14, 2.465, -3.1, '#B45309'],
      [0.14, 2.465, -3.1, '#1E293B'],
      [0.42, 2.465, -3.12, '#0F766E'],
    ];
    const cBowlInst = new THREE.InstancedMesh(ceramicBowlGeo, ceramicMat, bowlStandCoords.length);
    const cStandInst = new THREE.InstancedMesh(standGeo, brassMat, bowlStandCoords.length);
    bowlStandCoords.forEach(([x, y, z, hex], i) => {
      dummy.position.set(x, y + 0.016, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cStandInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 0.032, z);
      dummy.updateMatrix();
      cBowlInst.setMatrixAt(i, dummy.matrix);
      cBowlInst.setColorAt(i, colorTmp.set(hex));
    });
    cStandInst.instanceMatrix.needsUpdate = true;
    cBowlInst.instanceMatrix.needsUpdate = true;
    if (cBowlInst.instanceColor) cBowlInst.instanceColor.needsUpdate = true;
    this.freezeStatic(cStandInst);
    this.freezeStatic(cBowlInst);
    this.modernLuxuryBackGroup.add(cStandInst, cBowlInst);

    // 4. Moroccan Brass Teapots & Glass Tea Cups
    const teapotBodyGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.08, 0.0),
        new THREE.Vector2(0.115, 0.075),
        new THREE.Vector2(0.075, 0.155),
        new THREE.Vector2(0.052, 0.18),
        new THREE.Vector2(0.065, 0.21),
        new THREE.Vector2(0.015, 0.265),
      ],
      16
    );
    const teaGlassMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#92400E',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      transparent: true,
      opacity: 0.85,
    });
    const teaCupGeo = new THREE.CylinderGeometry(0.028, 0.021, 0.068, 10);
    const servingTrayGeo = new THREE.CylinderGeometry(0.21, 0.19, 0.014, 18);

    [
      { x: 0.96, y: 1.605, z: -3.08, rotY: -0.35 },
      { x: -0.1, y: 3.325, z: -3.1, rotY: 0.3 },
    ].forEach((tp) => {
      const teaSet = new THREE.Group();
      teaSet.position.set(tp.x, tp.y, tp.z);
      teaSet.rotation.y = tp.rotY;

      const tray = new THREE.Mesh(servingTrayGeo, brassMat);
      tray.position.y = 0.007;
      teaSet.add(tray);

      const pot = new THREE.Mesh(teapotBodyGeo, brassMat);
      pot.position.set(-0.04, 0.014, 0);
      teaSet.add(pot);

      const spout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.018, 0.14, 8),
        brassMat
      );
      spout.position.set(0.075, 0.125, 0);
      spout.rotation.z = -0.68;
      teaSet.add(spout);

      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.008, 6, 14, Math.PI),
        brassMat
      );
      handle.position.set(-0.125, 0.115, 0);
      handle.rotation.z = Math.PI / 2;
      teaSet.add(handle);

      [
        [0.09, 0.048, 0.08],
        [0.12, 0.048, -0.05],
      ].forEach(([cx, cy, cz]) => {
        const cup = new THREE.Mesh(teaCupGeo, teaGlassMat);
        cup.position.set(cx, cy, cz);
        teaSet.add(cup);
      });

      teaSet.traverse((c) => this.freezeStatic(c));
      this.freezeStatic(teaSet);
      this.modernLuxuryBackGroup.add(teaSet);
    });

    // 5. Coiled Braided Leather Hoses Hanging on Brass Wall Hooks
    const leatherMat = new THREE.MeshStandardMaterial({
      color: '#3B2314',
      roughness: 0.74,
      metalness: 0.08,
    });
    const hoseLoopGeo = new THREE.TorusGeometry(0.16, 0.022, 8, 22);
    const hoseTipGeo = new THREE.CylinderGeometry(0.014, 0.02, 0.24, 10);
    const hookPegGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.08, 8);

    [
      { x: -3.52, y: 2.65, z: -3.32 },
      { x: -3.52, y: 1.95, z: -3.32 },
      { x: 3.52, y: 2.65, z: -3.32 },
      { x: 3.52, y: 1.95, z: -3.32 },
    ].forEach((hk, i) => {
      const hoseGrp = new THREE.Group();
      hoseGrp.position.set(hk.x, hk.y, hk.z);

      const peg = new THREE.Mesh(hookPegGeo, brassMat);
      peg.rotation.x = Math.PI / 2;
      hoseGrp.add(peg);

      const coil1 = new THREE.Mesh(hoseLoopGeo, leatherMat);
      coil1.position.set(0, -0.15, 0.025);
      hoseGrp.add(coil1);

      const coil2 = new THREE.Mesh(hoseLoopGeo, leatherMat);
      coil2.position.set(0.015, -0.16, 0.05);
      coil2.rotation.y = 0.08;
      hoseGrp.add(coil2);

      const tip = new THREE.Mesh(hoseTipGeo, brassMat);
      tip.position.set(i % 2 === 0 ? 0.14 : -0.14, -0.22, 0.04);
      tip.rotation.z = i % 2 === 0 ? -0.15 : 0.15;
      hoseGrp.add(tip);

      hoseGrp.traverse((c) => this.freezeStatic(c));
      this.freezeStatic(hoseGrp);
      this.modernLuxuryBackGroup.add(hoseGrp);
    });
  }

  private buildHangingLanternsAndEdisons(brassMat: THREE.MeshStandardMaterial): void {
    // 4 Ornate Pierced-Brass Moroccan Lanterns with Flickering Warm PointLights
    const lanternPositions = [
      new THREE.Vector3(-2.55, 3.88, -1.45),
      new THREE.Vector3(2.45, 4.02, -1.52),
      new THREE.Vector3(-0.85, 4.42, -2.25),
      new THREE.Vector3(1.05, 4.35, -2.18),
    ];

    const chainGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.5, 6);
    const bodyGeo = new THREE.CylinderGeometry(0.17, 0.135, 0.42, 6);
    const filigreeRingGeo = new THREE.TorusGeometry(0.165, 0.014, 6, 6);
    const capGeo = new THREE.ConeGeometry(0.21, 0.22, 6);
    const tailGeo = new THREE.ConeGeometry(0.11, 0.14, 6);
    const beamGeo = new THREE.ConeGeometry(1.1, 3.1, 18, 1, true);

    lanternPositions.forEach((pos, idx) => {
      const lGroup = new THREE.Group();
      lGroup.position.copy(pos);

      const chain = new THREE.Mesh(chainGeo, brassMat);
      chain.position.y = 0.72;
      lGroup.add(chain);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: '#D97706',
        emissiveIntensity: 1.55,
        roughness: 0.28,
        transparent: true,
        opacity: 0.9,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      lGroup.add(body);

      // Pierced-brass filigree frame bands
      [-0.14, 0, 0.14].forEach((ry) => {
        const band = new THREE.Mesh(filigreeRingGeo, brassMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = ry;
        lGroup.add(band);
      });

      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.y = 0.31;
      lGroup.add(cap);

      const tail = new THREE.Mesh(tailGeo, brassMat);
      tail.rotation.x = Math.PI;
      tail.position.y = -0.27;
      lGroup.add(tail);

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.032,
        side: THREE.FrontSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = -1.62;
      beam.visible = this.effectTier !== 'low';
      lGroup.add(beam);

      this.lanternsGroup.add(lGroup);
      this.lanterns.push({ group: lGroup, bodyMat, beam, beamMat, phase: idx * 1.7 });
    });

    // Single shared warm PointLight for all 4 hanging lanterns (eliminates 3 extra per-pixel lights)
    this.lanternMainLight = new THREE.PointLight('#F59E0B', 1.45, 9.5);
    this.lanternMainLight.position.set(0, 3.85, -1.85);
    this.lanternMainLight.visible = this.effectTier !== 'low';
    this.lanternsGroup.add(this.lanternMainLight);

    // 3 Staggered Warm Edison Glass Globe Pendants (7 total hanging fixtures, 0 extra PointLights)
    const edisonPositions = [
      new THREE.Vector3(-1.55, 3.72, -1.95),
      new THREE.Vector3(1.65, 3.85, -1.92),
      new THREE.Vector3(-3.35, 3.55, -2.08),
    ];
    const edisonCordGeo = new THREE.CylinderGeometry(0.008, 0.008, 1.7, 6);
    const edisonSocketGeo = new THREE.CylinderGeometry(0.035, 0.042, 0.09, 10);
    const edisonGlassGeo = new THREE.SphereGeometry(0.115, 16, 12);
    const edisonFilamentGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6);
    const edisonGlassMat = new THREE.MeshStandardMaterial({
      color: '#FDE68A',
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.36,
    });

    edisonPositions.forEach((pos, idx) => {
      const eGroup = new THREE.Group();
      eGroup.position.copy(pos);

      const cord = new THREE.Mesh(edisonCordGeo, brassMat);
      cord.position.y = 0.88;
      eGroup.add(cord);

      const socket = new THREE.Mesh(edisonSocketGeo, brassMat);
      socket.position.y = 0.12;
      eGroup.add(socket);

      const glass = new THREE.Mesh(edisonGlassGeo, edisonGlassMat);
      eGroup.add(glass);

      const filamentMat = new THREE.MeshBasicMaterial({ color: '#FBBF24' });
      const filament = new THREE.Mesh(edisonFilamentGeo, filamentMat);
      eGroup.add(filament);

      const haloMat = new THREE.SpriteMaterial({
        map: this.bokehTex!,
        color: '#F59E0B',
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(0.62, 0.62, 1);
      eGroup.add(halo);

      this.edisonPendantsGroup.add(eGroup);
      this.edisonPendants.push({
        group: eGroup,
        filamentMat,
        haloMat,
        phase: idx * 2.1 + 0.9,
      });
    });
  }

  private buildCornerPlantersAndWallArt(
    brassMat: THREE.MeshStandardMaterial,
    matteBlackMat: THREE.MeshStandardMaterial,
    walnutMat: THREE.MeshStandardMaterial
  ): void {
    // Lush Monstera / Palm Planters Flanking Both Sides of the Lounge Bar
    const potGeo = new THREE.CylinderGeometry(0.38, 0.28, 0.62, 18);
    const potRimGeo = new THREE.TorusGeometry(0.38, 0.02, 8, 22);
    const frondGeo = new THREE.ConeGeometry(0.14, 0.85, 5);
    frondGeo.scale(1.0, 1.0, 0.18);
    frondGeo.translate(0, 0.42, 0);

    const frondMat = new THREE.MeshStandardMaterial({
      color: '#114232',
      roughness: 0.52,
      metalness: 0.06,
    });

    const planterCoords: Array<[number, number, number]> = [
      [-4.65, 0.0, -2.05],
      [4.65, 0.0, -2.05],
    ];
    const frondsPerPot = 14;
    const frondInst = new THREE.InstancedMesh(
      frondGeo,
      frondMat,
      planterCoords.length * frondsPerPot
    );
    const dummy = new THREE.Object3D();
    let frondIdx = 0;

    planterCoords.forEach(([px, py, pz]) => {
      const pot = new THREE.Mesh(potGeo, matteBlackMat);
      pot.position.set(px, py + 0.31, pz);
      this.freezeStatic(pot);
      this.modernLuxuryBackGroup.add(pot);

      const rim = new THREE.Mesh(potRimGeo, brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, py + 0.61, pz);
      this.freezeStatic(rim);
      this.modernLuxuryBackGroup.add(rim);

      for (let f = 0; f < frondsPerPot; f++) {
        const ring = f < 6 ? 0 : 1;
        const angle = (f / (ring === 0 ? 6 : 8)) * Math.PI * 2 + ring * 0.4;
        const tilt = ring === 0 ? 0.38 : 0.72;
        const scale = ring === 0 ? 1.05 : 0.92 + (f % 3) * 0.14;
        dummy.position.set(px, py + 0.56, pz);
        dummy.rotation.set(0, angle, tilt);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        frondInst.setMatrixAt(frondIdx++, dummy.matrix);
      }
    });
    frondInst.instanceMatrix.needsUpdate = true;
    this.freezeStatic(frondInst);
    this.modernLuxuryBackGroup.add(frondInst);

    // Framed Minimalist Neon / Gold Lounge Emblems on Angled Side Walls
    this.wallEmblemLedMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const frameBackGeo = new THREE.BoxGeometry(1.18, 1.48, 0.05);
    const frameTopGeo = new THREE.BoxGeometry(1.24, 0.045, 0.08);
    const frameSideGeo = new THREE.BoxGeometry(0.045, 1.54, 0.08);
    const emblemOuterGeo = new THREE.TorusGeometry(0.32, 0.018, 8, 32);
    const emblemInnerGeo = new THREE.TorusGeometry(0.18, 0.014, 6, 4);

    [
      { x: -5.35, y: 2.35, z: -1.75, rotY: 0.42 },
      { x: 5.35, y: 2.35, z: -1.75, rotY: -0.42 },
    ].forEach((art) => {
      const artGrp = new THREE.Group();
      artGrp.position.set(art.x, art.y, art.z);
      artGrp.rotation.y = art.rotY;

      const back = new THREE.Mesh(frameBackGeo, walnutMat);
      artGrp.add(back);

      const topBar = new THREE.Mesh(frameTopGeo, brassMat);
      topBar.position.set(0, 0.75, 0.02);
      const botBar = new THREE.Mesh(frameTopGeo, brassMat);
      botBar.position.set(0, -0.75, 0.02);
      const leftBar = new THREE.Mesh(frameSideGeo, brassMat);
      leftBar.position.set(-0.6, 0, 0.02);
      const rightBar = new THREE.Mesh(frameSideGeo, brassMat);
      rightBar.position.set(0.6, 0, 0.02);
      artGrp.add(topBar, botBar, leftBar, rightBar);

      const outerNeon = new THREE.Mesh(emblemOuterGeo, this.wallEmblemLedMat!);
      outerNeon.position.z = 0.04;
      artGrp.add(outerNeon);

      const innerDiamond = new THREE.Mesh(emblemInnerGeo, this.wallEmblemLedMat!);
      innerDiamond.position.z = 0.045;
      artGrp.add(innerDiamond);

      artGrp.traverse((c) => this.freezeStatic(c));
      this.freezeStatic(artGrp);
      this.modernLuxuryBackGroup.add(artGrp);
    });
  }

  private buildBackWallBokehAndDust(): void {
    // Soft Distant Warm Light Orbs / Bokeh Reflections across Smoked Back-Wall Mirrors
    const bokehCount = this.isLowTier ? 10 : 18;
    for (let i = 0; i < bokehCount; i++) {
      const baseOpacity = 0.14 + Math.random() * 0.18;
      const mat = new THREE.SpriteMaterial({
        map: this.bokehTex!,
        color: '#F59E0B',
        transparent: true,
        opacity: baseOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const bx = (Math.random() - 0.5) * 6.4;
      const by = 1.35 + Math.random() * 2.75;
      const bz = -3.38 + Math.random() * 0.06;
      const s = 0.24 + Math.random() * 0.42;
      sprite.position.set(bx, by, bz);
      sprite.scale.set(s, s, 1);
      this.modernLuxuryBackGroup.add(sprite);
      this.bokehSprites.push({
        sprite,
        mat,
        baseOpacity,
        phase: Math.random() * Math.PI * 2,
        baseY: by,
      });
    }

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
      const { group: bGroup } = buildBowlMesh(bSpec, this.isSoftwareGl, true, this.maxAniso, false);
      bGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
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
    const count = this.effectTier === 'low' ? 80 : this.effectTier === 'medium' ? 110 : 140;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTextures[i % this.smokeTextures.length],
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
        aspect: 1.0,
        rotSpeed: 0.2,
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
      this.underCounterGlowMat?.color.set('#06B6D4');
      this.kickplateLedMat?.color.set('#7C3AED');
      this.shelfLedMat?.color.set('#22D3EE');
      this.shelfWashMat?.color.set('#06B6D4');
      this.displayBaseGlowMat?.color.set('#22D3EE');
      this.wallEmblemLedMat?.color.set('#06B6D4');
      if (this.backWallMesh) {
        (this.backWallMesh.material as THREE.MeshStandardMaterial).color.set('#8B95B8');
      }
      this.lanterns.forEach((l) => {
        l.bodyMat.color.set('#A855F7');
        l.bodyMat.emissive.set('#7C3AED');
        l.beamMat.color.set('#38BDF8');
      });
      this.lanternMainLight?.color.set('#A855F7');
      this.edisonPendants.forEach((e) => {
        e.filamentMat.color.set('#67E8F9');
        e.haloMat.color.set('#22D3EE');
      });
      this.bokehSprites.forEach((b, i) => {
        b.mat.color.set(i % 2 === 0 ? '#22D3EE' : '#A855F7');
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
        this.keyLight.intensity = 1.55;
      }
      if (this.rimLight) {
        this.rimLight.color.set('#EA580C');
        this.rimLight.intensity = 0.85;
      }
      if (this.neonStripMesh) {
        (this.neonStripMesh.material as THREE.MeshBasicMaterial).color.set('#D97706');
      }
      this.underCounterGlowMat?.color.set('#EA580C');
      this.kickplateLedMat?.color.set('#B45309');
      this.shelfLedMat?.color.set('#FB923C');
      this.shelfWashMat?.color.set('#EA580C');
      this.displayBaseGlowMat?.color.set('#FB923C');
      this.wallEmblemLedMat?.color.set('#FB923C');
      if (this.backWallMesh) {
        (this.backWallMesh.material as THREE.MeshStandardMaterial).color.set('#A6968E');
      }
      this.lanterns.forEach((l) => {
        l.bodyMat.color.set('#FB923C');
        l.bodyMat.emissive.set('#EA580C');
        l.beamMat.color.set('#FDBA74');
      });
      this.lanternMainLight?.color.set('#FB923C');
      this.edisonPendants.forEach((e) => {
        e.filamentMat.color.set('#FDBA74');
        e.haloMat.color.set('#EA580C');
      });
      this.bokehSprites.forEach((b) => {
        b.mat.color.set('#FDBA74');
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
        this.keyLight.intensity = 1.88;
      }
      if (this.rimLight) {
        this.rimLight.color.set('#8B5CF6');
        this.rimLight.intensity = 0.95;
      }
      if (this.neonStripMesh) {
        (this.neonStripMesh.material as THREE.MeshBasicMaterial).color.set('#7C3AED');
      }
      this.underCounterGlowMat?.color.set('#7C3AED');
      this.kickplateLedMat?.color.set('#D97706');
      this.shelfLedMat?.color.set('#F59E0B');
      this.shelfWashMat?.color.set('#F59E0B');
      this.displayBaseGlowMat?.color.set('#F59E0B');
      this.wallEmblemLedMat?.color.set('#F59E0B');
      if (this.backWallMesh) {
        (this.backWallMesh.material as THREE.MeshStandardMaterial).color.set('#D4D0DC');
      }
      this.lanterns.forEach((l) => {
        l.bodyMat.color.set('#F59E0B');
        l.bodyMat.emissive.set('#D97706');
        l.beamMat.color.set('#F59E0B');
      });
      this.lanternMainLight?.color.set('#F59E0B');
      this.edisonPendants.forEach((e) => {
        e.filamentMat.color.set('#FBBF24');
        e.haloMat.color.set('#F59E0B');
      });
      this.bokehSprites.forEach((b, i) => {
        b.mat.color.set(i % 4 === 0 ? '#A855F7' : '#F59E0B');
      });
      if (this.dustPoints) {
        (this.dustPoints.material as THREE.PointsMaterial).color.set('#FDE68A');
      }
    }
  }

  private applyEnvironmentAndAtmosphere(
    theme: LoungeThemeId,
    env: LoungeEnvironmentId,
    timeOfDay: TimeOfDayId,
    hazeDensity: number
  ): void {
    this.currentTheme = theme;
    this.currentEnvironment = env;
    this.currentTimeOfDay = timeOfDay;

    this.modernLuxuryBackGroup.visible = env === 'modern-luxury';
    this.edisonPendantsGroup.visible = env === 'modern-luxury';
    this.lanternsGroup.visible = env !== 'city-rooftop';
    if (this.lanternMainLight) {
      this.lanternMainLight.visible = this.lanternsGroup.visible && this.effectTier !== 'low';
    }
    this.envRig?.setEnvironment(env);

    this.applyLoungeTheme(theme);

    // Coordinate Time of Day + Haze Fog over Base Theme
    const hazeFrac = THREE.MathUtils.clamp(hazeDensity / 100, 0, 1);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.density = 0.028 + hazeFrac * 0.058;

    if (timeOfDay === 'sunset') {
      (this.scene.background as THREE.Color).set(env === 'city-rooftop' ? '#2B1620' : '#160D12');
      fog.color.set('#2B1618');
      this.hemiLight?.color.set('#FDBA74');
      this.hemiLight?.groundColor.set('#3A1A14');
      if (this.keyLight) {
        this.keyLight.color.set('#FB923C');
        this.keyLight.intensity = 2.05;
        this.keyLight.position.set(5.2, 3.8, 3.6);
      }
      if (this.rimLight) {
        this.rimLight.color.set('#C084FC');
        this.rimLight.intensity = 1.15;
      }
    } else if (timeOfDay === 'sunrise') {
      (this.scene.background as THREE.Color).set(env === 'city-rooftop' ? '#1E2540' : '#12131E');
      fog.color.set('#22243A');
      this.hemiLight?.color.set('#FDE68A');
      this.hemiLight?.groundColor.set('#291D2B');
      if (this.keyLight) {
        this.keyLight.color.set('#FCD34D');
        this.keyLight.intensity = 2.1;
        this.keyLight.position.set(-4.8, 4.2, 4.0);
      }
    } else if (timeOfDay === 'day') {
      (this.scene.background as THREE.Color).set(env === 'city-rooftop' ? '#3B6CB8' : '#181A22');
      fog.color.set(env === 'city-rooftop' ? '#6088C2' : '#1D202A');
      this.hemiLight?.color.set('#E0F2FE');
      this.hemiLight?.groundColor.set('#3F3128');
      if (this.keyLight) {
        this.keyLight.color.set('#FFFBEB');
        this.keyLight.intensity = 2.35;
        this.keyLight.position.set(3.2, 7.2, 4.5);
      }
    } else if (this.keyLight) {
      this.keyLight.position.set(3.5, 6.2, 4.2);
    }

    if (this.starPoints) {
      this.starPoints.visible =
        timeOfDay === 'night' && (theme === 'candlelight-rooftop' || env === 'city-rooftop');
    }
    this.shadowDirty = true;
  }

  public syncState(next: HookahSessionState): void {
    const prevStage = this.state.stage;
    const prevHookah = this.state.selectedHookahId;
    const prevCameraMode = this.state.cameraMode;
    const prevIce = this.state.iceCubesAdded;
    const prevMint = this.state.mintLemonAdded;
    const prevTint = this.state.waterTint;
    const prevWater = this.state.waterFilled;
    const prevHaze = this.state.hazeDensity;
    this.state = next;

    // Apply lounge theme, 3D venue environment, time of day & haze
    if (
      this.currentTheme !== next.loungeTheme ||
      this.currentEnvironment !== next.loungeEnvironment ||
      this.currentTimeOfDay !== next.timeOfDay ||
      prevHaze !== next.hazeDensity
    ) {
      this.applyEnvironmentAndAtmosphere(
        next.loungeTheme,
        next.loungeEnvironment,
        next.timeOfDay,
        next.hazeDensity
      );
    }

    const customKey = `${next.customization.stemFinish}:${next.customization.hoseStyle}:${next.customization.mouthpieceFinish}`;
    // Rebuild hookah only when model or workshop customization changes
    if (this.currentHookahId !== next.selectedHookahId || this.currentCustomizationKey !== customKey) {
      this.currentCustomizationKey = customKey;
      this.rebuildHookah(next.selectedHookahId, next.customization);
      if (prevHookah !== next.selectedHookahId) {
        this.waterFillAnim = 0.05;
        this.triggerWaterSplash(0.88);
      }
    }

    if (
      prevIce !== next.iceCubesAdded ||
      prevMint !== next.mintLemonAdded ||
      prevTint !== next.waterTint ||
      (!prevWater && next.waterFilled)
    ) {
      this.triggerWaterSplash(0.75);
    }

    // Update vase infusions (Ice, Mint & Lemon, RGB LED Puck, Water Tint)
    this.iceGroup.visible = next.iceCubesAdded && next.waterFilled;
    this.botanicalsGroup.visible = next.mintLemonAdded && next.waterFilled;
    if (this.hookahRefs) {
      this.hookahRefs.bubblesGroup.visible = next.waterFilled;
    }

    const ledOpt = VASE_LED_OPTIONS.find((o) => o.id === next.ledPuckColor);
    const ledOn = next.ledPuckColor !== 'none' && Boolean(ledOpt);
    this.ledPuckGroup.visible = ledOn;
    if (ledOn && ledOpt) {
      this.ledPuckRingMat?.color.set(ledOpt.hex);
      if (this.ledPuckLight) {
        this.ledPuckLight.visible = true;
        this.ledPuckLight.color.set(ledOpt.hex);
        this.ledPuckLight.intensity = 2.4;
      }
    } else if (this.ledPuckLight) {
      this.ledPuckLight.visible = false;
      this.ledPuckLight.intensity = 0;
    }
    if (this.hookahRefs?.ledLight) {
      this.hookahRefs.ledLight.visible = this.effectTier !== 'low' && !ledOn;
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

    // Update camera choreography on stage or cameraMode change
    if (prevStage !== next.stage || prevCameraMode !== next.cameraMode || !this.currentHookahId) {
      this.activeInspectView = 'full';
      this.callbacks.onInspectViewChange?.('full');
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

  private rebuildHookah(
    hookahId: HookahId,
    customization?: HookahSessionState['customization']
  ): void {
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
    HOSE_FLEX_UNIFORM.value.set(0, 0, 0);
    this.calmBubblesZeroed = false;
    this.hookahRefs = buildHookahMesh(
      spec,
      this.isSoftwareGl,
      true,
      this.isLowTier,
      this.maxAniso,
      customization,
      false,
      this.allowAnisotropy
    );
    if (this.hookahRefs.ledLight) {
      const ledOn = this.state.ledPuckColor !== 'none';
      this.hookahRefs.ledLight.visible = this.effectTier !== 'low' && !ledOn;
    }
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
    const { group, tobaccoBedY, foilY } = buildBowlMesh(
      spec,
      this.isSoftwareGl,
      this.isLowTier,
      this.maxAniso,
      false
    );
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
      mesh.userData = { coalId: i };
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

  public subscribePerfMetrics(listener: (metrics: EnginePerfMetrics) => void): () => void {
    this.perfListeners.add(listener);
    return () => {
      this.perfListeners.delete(listener);
    };
  }

  private syncTierSideEffects(): void {
    const isLow = this.effectTier === 'low';
    if (this.lanternMainLight) {
      this.lanternMainLight.visible = this.lanternsGroup.visible && !isLow;
    }
    for (let i = 0; i < this.lanterns.length; i++) {
      this.lanterns[i].beam.visible = !isLow;
    }
    if (this.hookahRefs) {
      if (this.hookahRefs.ledLight) {
        this.hookahRefs.ledLight.visible = !isLow && this.state.ledPuckColor === 'none';
      }
      const targetAniso = this.allowAnisotropy && !isLow ? 0.72 : 0;
      for (let i = 0; i < this.hookahRefs.metalMaterials.length; i++) {
        this.hookahRefs.metalMaterials[i].anisotropy = targetAniso;
      }
    }
    if (this.dustPoints) {
      this.dustPoints.visible = !isLow;
    }
  }

  public setQualityPreset(preset: QualityPresetId): void {
    this.qualityPreset = preset;
    if (preset === 'low') {
      this.effectTier = 'low';
      this.allowAnisotropy = false;
      this.currentPixelRatio = Math.min(this.basePixelRatio, 0.9);
      this.shadowNeedsThrottle = true;
      this.renderer.shadowMap.enabled = false;
    } else if (preset === 'medium') {
      this.effectTier = 'medium';
      this.allowAnisotropy = false;
      this.currentPixelRatio = Math.min(this.basePixelRatio, 1.2);
      this.shadowNeedsThrottle = false;
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    } else if (preset === 'high') {
      this.effectTier = 'high';
      this.allowAnisotropy = !this.isSoftwareGl && !this.isLowTier;
      this.currentPixelRatio = this.basePixelRatio;
      this.shadowNeedsThrottle = false;
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    } else {
      this.effectTier = this.isSoftwareGl || this.isLowTier ? 'low' : 'high';
      this.allowAnisotropy = false;
      this.currentPixelRatio = this.basePixelRatio;
      this.shadowNeedsThrottle = false;
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isLowTier;
    }

    if (this.effectTier !== 'low' && !this.bowlCoalLight) {
      this.bowlCoalLight = new THREE.PointLight('#FF6B1A', 0, 1.85);
      this.bowlCoalLight.position.set(0, 2.75, 0);
      this.bowlCoalLight.visible = false;
      this.scene.add(this.bowlCoalLight);
    }

    this.syncTierSideEffects();
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.shadowDirty = true;
  }

  public setCameraForStage(stage: StageId): void {
    this.camTransitionActive = true;
    if (this.state.cameraMode === 'first-person' && (stage === 1 || stage === 6)) {
      this.controls.minDistance = 0.25;
      this.camTargetPos.set(0.14, 1.62, 2.15);
      this.camTargetLook.set(0.02, 1.38, 0.0);
      return;
    }

    this.controls.minDistance = 0.48;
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

  public setInspectSpin(enabled: boolean): void {
    this.inspectSpinEnabled = enabled;
  }

  public setInspectView(view: HookahInspectView): void {
    this.activeInspectView = view;
    this.camTransitionActive = true;

    switch (view) {
      case 'base':
        this.camTargetPos.set(0.44, 0.76, 1.56);
        this.camTargetLook.set(0, 0.48, 0);
        break;
      case 'stem':
        this.camTargetPos.set(-0.46, Math.max(1.22, this.bowlMountY * 0.65), 1.48);
        this.camTargetLook.set(0, Math.max(1.05, this.bowlMountY * 0.56), 0);
        break;
      case 'hose':
        this.camTargetPos.set(1.12, 0.88, 2.04);
        this.camTargetLook.set(0.58, 0.72, 0.92);
        break;
      case 'bowl':
        this.camTargetPos.set(0.38, this.bowlMountY + 0.64, 1.06);
        this.camTargetLook.set(0, this.bowlMountY + 0.28, 0);
        break;
      case 'full':
      default:
        this.setCameraForStage(this.state.stage);
        break;
    }
  }

  public triggerWaterSplash(strength = 0.75): void {
    this.waterSplashEnergy = Math.min(1, Math.max(this.waterSplashEnergy, strength));
  }

  public setInhaling(active: boolean): void {
    this.isInhaling = active;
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

    const tierScale = this.effectTier === 'low' ? 0.62 : this.effectTier === 'medium' ? 0.85 : 1.0;
    const spawnCount = Math.max(
      8,
      Math.round(heatCountBase * (0.72 + intensity * 0.34) * tierScale)
    );
    const baseMaxLife = h <= 0.35 ? 1.45 : h <= 0.75 ? 2.05 : 2.25;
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
      p.maxLife = baseMaxLife + Math.random() * (h <= 0.35 ? 0.65 : 1.15);
      p.opacityFactor = (0.86 + Math.random() * 0.2) * (0.82 + intensity * 0.22);
      p.baseScale = initScaleBase + Math.random() * 0.16;
      p.growRate = 0.64 + Math.random() * 0.42;
      p.aspect = 0.86 + Math.random() * 0.36;
      p.rotSpeed = (Math.random() - 0.5) * 0.56;
      p.baseR = baseR;
      p.baseG = baseG;
      p.baseB = baseB;

      // Launch from lifted right-hand mouthpiece and sweep into the right/upper-right lounge air
      p.sprite.position.set(
        0.58 + spreadIdx * 0.35 + (Math.random() - 0.5) * 0.16,
        1.15 + (Math.random() - 0.5) * 0.24,
        1.12 + (Math.random() - 0.5) * 0.28
      );
      p.sideDrift = 1.02 + Math.random() * 0.65;
      p.vx = 1.85 + Math.random() * 1.15;
      p.vy = 0.52 + Math.random() * 0.65;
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
    this.triggerWaterSplash(0.68);
    let spawned = 0;
    const origins = this.hookahRefs.purgeOrigins;
    const maxPurge = this.effectTier === 'low' ? 18 : 28;

    for (let i = 0; i < this.smokePool.length && spawned < maxPurge; i++) {
      const p = this.smokePool[i];
      if (p.active) continue;
      const origin = origins[spawned % origins.length];
      const dirX = origin.x < 0 ? -1 : 1;

      p.active = true;
      p.isAmbient = false;
      p.isPurge = true;
      p.life = 0;
      p.maxLife = 1.2 + Math.random() * 0.55;
      p.opacityFactor = 0.44;
      p.baseScale = 0.18 + Math.random() * 0.14;
      p.growRate = 0.85;
      p.aspect = 0.9 + Math.random() * 0.26;
      p.rotSpeed = dirX * (0.35 + Math.random() * 0.3);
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
      p.maxLife = 1.5 + Math.random() * 0.7;
      p.opacityFactor = 0.24;
      p.baseScale = 0.11;
      p.growRate = 0.36;
      p.aspect = 0.88 + Math.random() * 0.3;
      p.rotSpeed = (Math.random() - 0.5) * 0.35;
      p.baseR = 0.95;
      p.baseG = 0.93;
      p.baseB = 0.90;
      p.sideDrift = 0.12;
      p.sprite.position.set(
        (Math.random() - 0.5) * 0.14,
        this.bowlMountY + this.bowlFoilY + 0.1,
        (Math.random() - 0.5) * 0.14
      );
      p.vx = (Math.random() - 0.5) * 0.12;
      p.vy = 0.4 + Math.random() * 0.22;
      p.vz = (Math.random() - 0.5) * 0.12;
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

      // Stage 1: Clicking directly on the hookah glass base splashes water
      if (this.state.stage === 1 && this.hookahRefs) {
        const vaseHits = this.raycaster.intersectObject(this.hookahRefs.waterMesh, false);
        if (vaseHits.length > 0) {
          this.triggerWaterSplash(0.95);
          this.callbacks.onVaseClick?.();
          return;
        }
      }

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

      // Stage 5: Click coals directly in 3D to transfer/flip
      if (this.state.stage === 5 && this.coalMeshes.length > 0) {
        const coalObjs = this.coalMeshes.filter((c) => c.mesh.visible).map((c) => c.mesh);
        const hits = this.raycaster.intersectObjects(coalObjs, false);
        if (hits.length > 0 && hits[0].object.userData?.coalId) {
          this.callbacks.onCoalClickInStage5?.(Number(hits[0].object.userData.coalId));
          return;
        }
      }

      // Stage 6: Click/hold 3D mouthpiece to inhale, or click bowl coals to tap ash
      if (this.state.stage === 6) {
        if (this.hookahRefs) {
          const mpHits = this.raycaster.intersectObject(this.hookahRefs.mouthpieceGroup, true);
          if (mpHits.length > 0) {
            this.mouthpieceHoldActive = true;
            this.controls.enabled = false;
            this.callbacks.onMouthpieceInhaleStart?.();
            return;
          }
        }
        const coalObjs = this.coalMeshes.filter((c) => c.mesh.visible).map((c) => c.mesh);
        const bowlHits = this.raycaster.intersectObjects(
          [...coalObjs, this.bowlContainer],
          true
        );
        if (bowlHits.length > 0) {
          this.callbacks.onBowlCoalTapInStage6?.();
          return;
        }
      }
    };

    const onPointerUp = () => {
      if (this.mouthpieceHoldActive) {
        this.mouthpieceHoldActive = false;
        this.controls.enabled = true;
        this.callbacks.onMouthpieceInhaleEnd?.();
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
        this.lastLoopTickMs = 0;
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
      this.lastLoopTickMs = 0;
      this.startLoop();
    };

    const onDoubleClick = (e: MouseEvent) => {
      if (this.state.stage !== 1 && this.state.stage !== 6) return;
      const rect = dom.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);

      const hits = this.raycaster.intersectObject(this.hookahGroupContainer, true);
      if (hits.length === 0) {
        if (this.activeInspectView !== 'full') {
          this.setInspectView('full');
          this.callbacks.onInspectViewChange?.('full');
        }
        return;
      }

      const pt = hits[0].point;
      let nextView: HookahInspectView;
      if (pt.y >= this.bowlMountY + 0.04) {
        nextView = 'bowl';
      } else if (pt.z > 0.42 || pt.x > 0.34) {
        nextView = 'hose';
      } else if (pt.y <= Math.max(0.82, this.bowlMountY * 0.44)) {
        nextView = 'base';
      } else {
        nextView = 'stem';
      }

      if (this.activeInspectView === nextView) {
        nextView = 'full';
      }
      this.setInspectView(nextView);
      this.callbacks.onInspectViewChange?.(nextView);
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('dblclick', onDoubleClick);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Store cleanup
    this.cleanupListeners = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('dblclick', onDoubleClick);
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
      if (this.lastLoopTickMs > 0) {
        const frameDelta = now - this.lastLoopTickMs;
        if (frameDelta > 0 && frameDelta < 500) {
          this.frameRing[this.frameRingIdx] = frameDelta;
          this.frameRingIdx = (this.frameRingIdx + 1) % 120;
          if (this.frameRingCount < 120) this.frameRingCount++;
        }
      }
      this.lastLoopTickMs = now;

      const hasPerfConsumers = Boolean(this.callbacks.onPerfMetrics) || this.perfListeners.size > 0;
      if (hasPerfConsumers && now - this.lastPerfEmitMs >= 500 && this.frameRingCount > 0) {
        this.lastPerfEmitMs = now;
        const len = this.frameRingCount;
        let sum = 0;
        for (let i = 0; i < len; i++) {
          const val = this.frameRing[i];
          sum += val;
          this.frameScratch[i] = val;
        }
        const avgFrameMs = sum / len;
        // Sort only the populated view in-place (zero allocation)
        const view = this.frameScratch.subarray(0, len);
        view.sort();
        const p95Idx = Math.max(0, Math.min(len - 1, Math.floor(len * 0.95)));
        const onePctIdx = Math.max(0, Math.min(len - 1, Math.floor(len * 0.99)));
        const frameP95Ms = view[p95Idx] || avgFrameMs;
        const onePercentFrameMs = view[onePctIdx] || avgFrameMs;
        const memInfo = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory;
        const memoryMb =
          memInfo && typeof memInfo.usedJSHeapSize === 'number'
            ? Math.round(memInfo.usedJSHeapSize / (1024 * 1024))
            : null;
        const metrics: EnginePerfMetrics = {
          fps: Math.round(1000 / Math.max(1, avgFrameMs)),
          avgFrameMs: Number(avgFrameMs.toFixed(1)),
          frameP95Ms: Number(frameP95Ms.toFixed(1)),
          onePercentLowFps: Math.round(1000 / Math.max(1, onePercentFrameMs)),
          memoryMb,
          drawCalls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
          activeTier: this.effectTier,
          pixelRatio: this.currentPixelRatio,
        };
        this.callbacks.onPerfMetrics?.(metrics);
        if (this.perfListeners.size > 0) {
          this.perfListeners.forEach((fn) => fn(metrics));
        }
      }

      if (!this.isSoftwareGl && this.qualityPreset === 'auto') {
        if (this.fpsLastCheckMs === 0) {
          this.fpsLastCheckMs = now;
          this.fpsFrameCount = 0;
        } else {
          this.fpsFrameCount++;
          const elapsedMs = now - this.fpsLastCheckMs;
          if (elapsedMs >= 750) {
            const realFps = (this.fpsFrameCount * 1000) / elapsedMs;
            this.fpsLastCheckMs = now;
            this.fpsFrameCount = 0;

            if (realFps < 55) {
              this.fpsLowStreak++;
              this.fpsHighStreak = 0;
              if (this.fpsLowStreak >= 2) {
                if (this.effectTier === 'high') {
                  this.effectTier = 'medium';
                  this.allowAnisotropy = false;
                  this.syncTierSideEffects();
                } else if (this.currentPixelRatio > 0.75) {
                  this.currentPixelRatio = Math.max(
                    0.75,
                    Number((this.currentPixelRatio - 0.15).toFixed(2))
                  );
                  this.renderer.setPixelRatio(this.currentPixelRatio);
                } else if (this.effectTier === 'medium') {
                  this.effectTier = 'low';
                  this.shadowNeedsThrottle = true;
                  this.renderer.shadowMap.enabled = false;
                  this.syncTierSideEffects();
                }
                this.fpsLowStreak = 0;
              }
            } else if (realFps >= 58) {
              this.fpsLowStreak = 0;
              this.fpsHighStreak++;
              if (this.fpsHighStreak >= 6 && this.currentPixelRatio < this.basePixelRatio) {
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
        const highSpinRefresh =
          this.qualityPreset === 'high' &&
          (this.state.stage === 1 || this.state.stage === 2) &&
          this.shadowFrameCounter % 10 === 0;
        if (this.shadowDirty || highSpinRefresh) {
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

    // Lantern & Edison Pendant Sway + Warm Flicker (only when visible)
    if (this.lanternsGroup.visible) {
      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        l.group.rotation.z = Math.sin(elapsed * 0.7 + l.phase) * 0.035;
      }
      if (this.lanternMainLight && this.lanternMainLight.visible) {
        this.lanternMainLight.intensity = 1.42 + Math.sin(elapsed * 4.5) * 0.12;
      }
    }
    if (this.edisonPendantsGroup.visible) {
      for (let i = 0; i < this.edisonPendants.length; i++) {
        const e = this.edisonPendants[i];
        e.group.rotation.z = Math.sin(elapsed * 0.65 + e.phase) * 0.028;
        e.haloMat.opacity = 0.4 + Math.sin(elapsed * 3.8 + e.phase) * 0.06;
      }
    }

    // Gentle Back-Wall Bokeh Reflection Shimmer & Dust Drift (only when visible)
    if (this.modernLuxuryBackGroup.visible) {
      for (let i = 0; i < this.bokehSprites.length; i++) {
        const b = this.bokehSprites[i];
        b.mat.opacity = b.baseOpacity * (0.82 + Math.sin(elapsed * 1.15 + b.phase) * 0.18);
        b.sprite.position.y = b.baseY + Math.sin(elapsed * 0.45 + b.phase) * 0.025;
      }
    }
    if (this.dustPoints && this.dustPoints.visible) {
      this.dustPoints.rotation.y = elapsed * 0.018;
    }

    // Update Secondary Environments, Weather Rain & Volumetric Room Haze
    this.envRig?.update(
      dt,
      elapsed,
      this.state.loungeEnvironment,
      this.state.loungeTheme,
      this.state.timeOfDay,
      this.state.weatherMode,
      this.state.hazeDensity,
      this.effectTier,
      this.callbacks.onThunder
    );

    // Stage 1: 360° Showcase Rotation + Water Fill Rise
    if (this.hookahRefs) {
      if (this.state.stage === 1 && this.inspectSpinEnabled && this.state.cameraMode !== 'first-person') {
        this.hookahRefs.group.rotation.y =
          (this.hookahRefs.group.rotation.y + dt * 0.42) % (Math.PI * 2);
      } else if (
        (this.state.stage !== 1 || this.activeInspectView === 'hose' || this.state.cameraMode === 'first-person') &&
        Math.abs(this.hookahRefs.group.rotation.y) > 0.0005
      ) {
        const nearestZero =
          Math.round(this.hookahRefs.group.rotation.y / (Math.PI * 2)) * Math.PI * 2;
        this.hookahRefs.group.rotation.y = THREE.MathUtils.damp(
          this.hookahRefs.group.rotation.y,
          nearestZero,
          5.2,
          dt
        );
      }

      // Water Fill Animation + Wave & Caustic Uniforms
      const targetWater = this.state.waterFilled ? 1 : 0.02;
      if (Math.abs(this.waterFillAnim - targetWater) > 0.001) {
        this.waterFillAnim = THREE.MathUtils.damp(this.waterFillAnim, targetWater, 4.2, dt);
        this.hookahRefs.waterMesh.scale.y = this.waterFillAnim;
      }

      // Inhale intensity + Water Splash agitation envelope
      const targetInhale = this.isInhaling ? 1 : 0;
      if (this.isInhaling || this.inhaleIntensity > 0.001) {
        this.inhaleIntensity = THREE.MathUtils.damp(this.inhaleIntensity, targetInhale, 7.5, dt);
      }
      this.waterSplashEnergy = THREE.MathUtils.damp(this.waterSplashEnergy, 0, 1.65, dt);
      const targetAgitation = Math.min(1, this.inhaleIntensity * 0.96 + this.waterSplashEnergy);
      this.waterAgitation = THREE.MathUtils.damp(this.waterAgitation, targetAgitation, 6.2, dt);

      WATER_WAVE_UNIFORM.uTime.value = elapsed;
      WATER_WAVE_UNIFORM.uAgitation.value = this.waterAgitation;

      if (this.hookahRefs.meniscusMesh) {
        const mScale = 1 + Math.sin(elapsed * 5.2) * (0.005 + this.waterAgitation * 0.018);
        this.hookahRefs.meniscusMesh.scale.set(mScale, mScale, 1);
      }

      // Swaying Hose & Lifted Mouthpiece in Stage 6 (Third-Person or First-Person POV)
      if (this.state.stage === 6) {
        if (this.state.cameraMode === 'first-person') {
          this.hookahRefs.mouthpieceGroup.position.x = THREE.MathUtils.lerp(
            0.42,
            0.22,
            this.inhaleIntensity
          ) + Math.sin(elapsed * 1.2) * 0.018;
          this.hookahRefs.mouthpieceGroup.position.y =
            0.96 + this.inhaleIntensity * 0.34 + Math.cos(elapsed * 1.1) * 0.015;
          this.hookahRefs.mouthpieceGroup.position.z = THREE.MathUtils.lerp(
            1.22,
            1.48,
            this.inhaleIntensity
          );
        } else {
          this.hookahRefs.mouthpieceGroup.position.x = 0.45 + Math.sin(elapsed * 1.4) * 0.03;
          this.hookahRefs.mouthpieceGroup.position.y =
            0.95 + this.inhaleIntensity * 0.25 + Math.cos(elapsed * 1.1) * 0.02;
          this.hookahRefs.mouthpieceGroup.position.z = this.hookahRefs.mouthpieceBasePos.z;
        }
        HOSE_FLEX_UNIFORM.value
          .copy(this.hookahRefs.mouthpieceGroup.position)
          .sub(this.hookahRefs.mouthpieceBasePos);
      } else {
        this.hookahRefs.mouthpieceGroup.position.copy(this.hookahRefs.mouthpieceBasePos);
        HOSE_FLEX_UNIFORM.value.set(0, 0, 0);
      }

      // Instanced Buoyant Water Bubbles (direct matrix array write — zero Quaternion/Euler overhead)
      if (this.hookahRefs.bubblesGroup.visible) {
        const { bubblesInstanced, bubbleParticles, waterFloorY, waterSurfaceY } = this.hookahRefs;
        const heightSpan = Math.max(0.18, (waterSurfaceY - waterFloorY) * this.waterFillAnim);
        const speedBoost = 0.65 + this.waterAgitation * 1.55;
        const plumeStrength = THREE.MathUtils.smoothstep(this.waterAgitation, 0.02, 0.24);
        const isCalm = plumeStrength <= 0.01;
        const matArr = bubblesInstanced.instanceMatrix.array as Float32Array;

        for (let i = 0; i < bubbleParticles.length; i++) {
          const bp = bubbleParticles[i];
          const baseIdx = i * 16;
          if (!bp.isMicro && isCalm) {
            if (!this.calmBubblesZeroed) {
              matArr[baseIdx] = 0;
              matArr[baseIdx + 5] = 0;
              matArr[baseIdx + 10] = 0;
            }
            continue;
          }

          const rawProg = elapsed * bp.speed * (bp.isMicro ? 1.0 : speedBoost) + bp.offset;
          const progress = rawProg - Math.floor(rawProg);
          const cy = waterFloorY + progress * heightSpan;
          const spreadR = bp.baseR * (bp.isMicro ? 1.0 : 0.45 + progress * 0.85);
          const wobble = Math.sin(elapsed * bp.wobbleFreq + bp.offset * 5.0) * bp.wobbleAmp;
          const swirlAngle = bp.angle + elapsed * (bp.isMicro ? 0.32 : 1.85);

          const popIn = progress * 6.0;
          const popOut = (1 - progress) * 5.5;
          const popEnvelope = (popIn < 1 ? popIn : 1) * (popOut < 1 ? popOut : 1);
          const s =
            bp.scale *
            (0.75 + progress * 0.35) *
            popEnvelope *
            (bp.isMicro ? 1.0 : plumeStrength);

          matArr[baseIdx] = s;
          matArr[baseIdx + 5] = s;
          matArr[baseIdx + 10] = s;
          matArr[baseIdx + 12] = Math.cos(swirlAngle) * spreadR + wobble;
          matArr[baseIdx + 13] = cy;
          matArr[baseIdx + 14] = Math.sin(swirlAngle) * spreadR + wobble * 0.7;
        }
        this.calmBubblesZeroed = isCalm;
        bubblesInstanced.instanceMatrix.needsUpdate = true;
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

    // Smoothly track bowlHeat (0%–100%) every frame for continuous coal, smoke & O-ring interpolation
    const targetHeatNorm = normalizeBowlHeat(this.state.bowlHeat);
    this.smoothedHeatNorm = THREE.MathUtils.damp(this.smoothedHeatNorm, targetHeatNorm, 6.0, dt);
    const h = this.smoothedHeatNorm;
    const heatOpacity = sampleHeatOpacity(h);
    const heatScaleMult = sampleHeatScaleMult(h);
    const heatGrowMult = sampleHeatGrowMult(h);
    const heatMaxScale = 1.35 + h * 1.55;
    const emberBlend = sampleHeatEmberBlend(h);

    // Stage 5 & 6: Update Coal Shader Uniforms + Dynamic Ember PointLights + Sparks on Burner
    let hasBurnerCoals = false;
    let burnerHeatSum = 0;
    let burnerCount = 0;
    let bowlCoalsCount = 0;
    let bowlCoalHeatSum = 0;
    const coals = this.state.coals;
    for (let i = 0; i < coals.length; i++) {
      const c = coals[i];
      if (c.location === 'burner') {
        hasBurnerCoals = true;
        burnerHeatSum += c.heat / 100;
        burnerCount++;
      } else if (c.location === 'bowl') {
        bowlCoalsCount++;
        bowlCoalHeatSum += c.heat / 100;
      }
    }

    const avgBurnerHeat = burnerCount > 0 ? burnerHeatSum / burnerCount : 0;
    const avgBowlCoalHeat = bowlCoalsCount > 0 ? bowlCoalHeatSum / bowlCoalsCount : 0;

    if (this.burnerLight) {
      const burnerActive = this.state.stage === 5;
      this.burnerLight.visible = burnerActive;
      if (burnerActive) {
        this.burnerLight.intensity =
          1.55 + avgBurnerHeat * 1.05 + Math.sin(elapsed * 6.5) * 0.22;
      }
    }

    if (this.bowlCoalLight) {
      const coalLightActive = bowlCoalsCount > 0 && this.effectTier !== 'low';
      this.bowlCoalLight.visible = coalLightActive;
      if (coalLightActive) {
        this.bowlCoalLight.position.set(0, this.bowlMountY + this.bowlFoilY + 0.14, 0);
        const flicker = 0.92 + Math.sin(elapsed * 7.2) * 0.08;
        this.bowlCoalLight.intensity =
          (0.28 + avgBowlCoalHeat * 0.65 + h * 0.45 + this.inhaleIntensity * 1.15) * flicker;
        this.bowlCoalLight.color.setRGB(
          1.0,
          THREE.MathUtils.lerp(0.28, 0.56, Math.min(1, h * 0.6 + this.inhaleIntensity * 0.5)),
          THREE.MathUtils.lerp(0.06, 0.16, this.inhaleIntensity)
        );
      }
    }

    for (let i = 0; i < this.coalMeshes.length; i++) {
      const cm = this.coalMeshes[i];
      cm.material.uniforms.uTime.value = elapsed;
      cm.material.uniforms.uInhale.value = this.inhaleIntensity;
      cm.material.uniforms.uBowlHeat.value = h;
    }

    if (this.state.stage === 5 && hasBurnerCoals && Math.random() < (this.effectTier === 'low' ? 0.2 : 0.36)) {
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

    // Subtle wispy heat trail when coals sit on the bowl (scales with bowlHeat & effect tier)
    const wispChance =
      ((this.isInhaling ? 0.34 : 0.08) + h * 0.24) *
      (this.effectTier === 'low' ? 0.55 : this.effectTier === 'medium' ? 0.82 : 1.0);
    if (bowlCoalsCount > 0 && Math.random() < wispChance) {
      this.spawnAmbientBowlWisp();
    }

    // Lounge Ambient Air Draft (gentle coherent drift across room)
    const airDraftX = Math.sin(elapsed * 0.38) * 0.14;
    const airDraftZ = Math.cos(elapsed * 0.29) * 0.10;

    // Precompute exponential damp factors once per frame (saves ~400 Math.exp calls/frame)
    const dampVx = 1 - Math.exp(-2.1 * dt);
    const dampVy = 1 - Math.exp(-1.6 * dt);
    const dampVz = 1 - Math.exp(-1.9 * dt);
    const targetVyBase = 0.54 + h * 0.16;
    const inhaleDownDraft = -this.inhaleIntensity * 0.18;
    const applyEmberTint = emberBlend > 0.001;

    // Stage 6 & Ambient Side-Plume Volumetric Smoke Physics (Pooled, Airflow & Heat-Reactive)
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

      // Layered curl turbulence + ambient room airflow + gentle upward buoyancy
      const pos = p.sprite.position;
      const curlX = Math.sin(elapsed * 1.45 + p.seed + pos.y * 1.8) * 0.32 + airDraftX;
      const curlZ = Math.cos(elapsed * 1.15 + p.seed + pos.x * 1.5) * 0.24 + airDraftZ;
      const targetVy = p.isAmbient ? targetVyBase + inhaleDownDraft : targetVyBase;

      p.vx += (p.sideDrift + curlX - p.vx) * dampVx;
      p.vy += (targetVy - p.vy) * dampVy;
      p.vz += (curlZ - p.vz) * dampVz;

      pos.x += p.vx * dt;
      pos.y += p.vy * dt;
      pos.z += p.vz * dt;

      const invSqrtAspect = 1 / Math.sqrt(p.aspect);
      if (p.isAmbient || p.isPurge) {
        p.baseScale = Math.min(1.45, p.baseScale + p.growRate * dt);
        p.sprite.scale.set(p.baseScale * p.aspect, p.baseScale * invSqrtAspect, 1);
      } else {
        p.baseScale = Math.min(heatMaxScale, p.baseScale + p.growRate * heatGrowMult * dt);
        const effScale = p.baseScale * heatScaleMult;
        p.sprite.scale.set(effScale * p.aspect, effScale * invSqrtAspect, 1);
      }

      const oneMinusT = 1 - t;
      const fadeIn = t * 7.5 < 1 ? t * 7.5 : 1;
      const fadeOut = oneMinusT * (1.28 - 0.28 * t);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      const targetPeakAlpha = p.isPurge
        ? 0.34
        : p.isAmbient
        ? Math.min(0.24, heatOpacity * p.opacityFactor)
        : Math.min(0.92, heatOpacity * p.opacityFactor);
      mat.opacity = targetPeakAlpha * fadeIn * fadeOut;
      if (applyEmberTint && !p.isPurge) {
        mat.color.setRGB(
          p.baseR + (0.76 - p.baseR) * emberBlend,
          p.baseG + (0.69 - p.baseG) * emberBlend,
          p.baseB + (0.64 - p.baseB) * emberBlend
        );
      }
      mat.rotation += dt * p.rotSpeed;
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
    const dampRingVx = 1 - Math.exp(-1.2 * dt);
    const dampRingVy = 1 - Math.exp(-1.4 * dt);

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

      ring.vx += (1.05 - ring.vx) * dampRingVx;
      ring.vy += (0.45 - ring.vy) * dampRingVy;
      ring.mesh.position.x += ring.vx * dt;
      ring.mesh.position.y += ring.vy * dt;
      ring.mesh.position.z += ring.vz * dt;

      ring.scale = 0.52 + t * (1.55 + h * 1.15);
      ring.mesh.scale.setScalar(ring.scale);
      ring.mesh.rotation.z += ring.spin * dt;
      ring.mesh.rotation.x += 0.18 * dt;

      const oneMinusT = 1 - t;
      const fadeIn = t * 9.0 < 1 ? t * 9.0 : 1;
      const fadeOut = oneMinusT * (1.25 - 0.25 * t);
      const uniforms = ring.material.uniforms;
      uniforms.uTubeScale.value = oRingTubeScale;
      uniforms.uSoftness.value = oRingSoftness;
      uniforms.uOpacity.value = oRingTargetOpacity * fadeIn * fadeOut;
      if (applyEmberTint) {
        uniforms.uColor.value.setRGB(
          ring.baseR + (0.76 - ring.baseR) * emberBlend,
          ring.baseG + (0.69 - ring.baseG) * emberBlend,
          ring.baseB + (0.64 - ring.baseB) * emberBlend
        );
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.controls.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        obj.material.dispose();
      }
    });

    this.loungeTexturesToDispose.forEach((tex) => tex.dispose());
    this.loungeTexturesToDispose = [];
    this.envRig?.dispose();
    this.envRig = null;
    this.foilTexSet.map.dispose();
    this.foilTexSet.bumpMap.dispose();
    this.smokeTextures.forEach((tex) => tex.dispose());
    this.smokeTextures = [];
    disposeTobaccoTextureCache();
    disposeHookahSurfaceDetailTextures();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
