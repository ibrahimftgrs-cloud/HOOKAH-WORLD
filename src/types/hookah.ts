export type StageId = 1 | 2 | 3 | 4 | 5 | 6;

export type GameMode = 'free' | 'career';

export type LoungeThemeId = 'royal-gold' | 'midnight-neon' | 'candlelight-rooftop';

export type LedPuckColor = 'none' | 'cyan' | 'violet' | 'amber' | 'emerald';

export type WaterTintId = 'clear' | 'rosewater' | 'berry' | 'citrus';

export type HookahId =
  | 'khalil-kamanja'
  | 'khalil-double-pear'
  | 'steamulation-ultimate'
  | 'steamulation-pro-mini'
  | 'wookah-nox'
  | 'wookah-chameleon'
  | 'alpha-x'
  | 'alpha-beat'
  | 'moze-breeze-two'
  | 'moze-varity'
  | 'regal-prince'
  | 'shishabucks-micro'
  | 'shishabucks-one'
  | 'hoob-sub-atom'
  | 'hoob-go-pro'
  | 'aeon-edition-4'
  | 'maklaud-dao'
  | 'starbuzz-carbine'
  | 'el-badia-c7'
  | 'mya-qt'
  | 'amotion-flashbang'
  | 'kaloud-krysalis';

export type HookahSilhouette =
  | 'traditional-tall'
  | 'pear-tall'
  | 'german-steel'
  | 'compact-steel'
  | 'wood-crystal'
  | 'matte-purge'
  | 'resin-sleeve'
  | 'acrylic-cube'
  | 'square-tower'
  | 'magnetic-cube'
  | 'bronze-totem'
  | 'tripod-carbine'
  | 'cage-crystal'
  | 'lotus-futuristic';

export type BowlId =
  | 'egyptian-clay'
  | 'alpaca-rook'
  | 'hookahjohn-harmony'
  | 'kaloud-vitria'
  | 'oblako-phunnel-m'
  | 'solaris-mercury'
  | 'quasar-raas'
  | 'silicone-vortex';

export type FlavourId =
  | 'af-double-apple'
  | 'af-grape-mint'
  | 'af-magic-love'
  | 'ad-love-66'
  | 'ad-lady-killer'
  | 'ad-hawaii'
  | 'sb-blue-mist'
  | 'sb-pirates-cave'
  | 'sb-code-69'
  | 'tg-cane-mint'
  | 'tg-kashmir-peach'
  | 'ds-supernova'
  | 'ds-falling-star'
  | 'mh-pinkman'
  | 'fm-white-gummi'
  | 'fm-ambrosia'
  | 'az-pan-raas'
  | 'mz-lemon-mint'
  | 'sr-istanbul-nights'
  | 'es-watermelon-lit'
  | 'tr-twice-ice'
  | 'hz-what-a-mint'
  | 'bb-shock-currant'
  | 'nk-zaghloul';

export type FlavourBrandId =
  | 'al-fakher'
  | 'adalya'
  | 'starbuzz'
  | 'tangiers'
  | 'darkside'
  | 'musthave'
  | 'fumari'
  | 'afzal'
  | 'mazaya'
  | 'serbetli'
  | 'eternal-smoke'
  | 'trifecta'
  | 'haze'
  | 'blackburn'
  | 'nakhla';

export type CoalTypeId =
  | 'coconut-25'
  | 'king-27'
  | 'silver-japanese'
  | 'quicklight-33'
  | 'jumbo-40'
  | 'coconut-flats'
  | 'hex-logs'
  | 'hmd-quarter'
  | 'cocourth-pure'
  | 'titanium-cube'
  | 'alfakher-cube'
  | 'lemonwood-lump';

export type CoalShape =
  | 'cube'
  | 'cube-xl'
  | 'rect-silver'
  | 'disc'
  | 'disc-xl'
  | 'flat'
  | 'hex'
  | 'quarter'
  | 'lump';

export type CoalPlacementMode = 'edge' | 'balanced' | 'center';

export type HookahStyleCategory =
  | 'traditional-brass'
  | 'german-steel'
  | 'russian-modern'
  | 'exotic-wood'
  | 'compact-led';

export type FlavourProfileTag =
  | 'fruity'
  | 'icy-mint'
  | 'dark-leaf'
  | 'citrus'
  | 'anise-classic'
  | 'sweet-candy'
  | 'spiced-floral';

export type HeatTargetLevel = 'low' | 'medium' | 'high';

export interface HookahSpec {
  id: HookahId;
  brand: string;
  model: string;
  origin: string;
  height: string;
  drawStyle: string;
  materialLabel: string;
  silhouette: HookahSilhouette;
  stemColor: string;
  accentColor: string;
  sleeveColor?: string;
  glassColor: string;
  ledColor?: string;
  bestBowlIds: BowlId[];
  description: string;
}

export interface BowlSpec {
  id: BowlId;
  name: string;
  material: string;
  holeStyle: string;
  heatProfile: string;
  capacityGrams: number;
  isPhunnel: boolean;
  isGlass?: boolean;
  primaryColor: string;
  rimColor: string;
  description: string;
}

export interface FlavourSpec {
  id: FlavourId;
  brandId: FlavourBrandId;
  brandName: string;
  origin: string;
  name: string;
  cutType: 'Blonde Leaf' | 'Dark Leaf' | 'Boiled Dark' | 'Traditional';
  notes: string;
  baseColor: string;
  highlightColor: string;
  molassesColor: string;
  glossiness: number;
  smokeRgb: [number, number, number];
}

export interface CoalSpec {
  id: CoalTypeId;
  name: string;
  tier: string;
  dimensions: string;
  shape: CoalShape;
  pieceCount: number;
  heatPower: number; // 1..10
  ashRate: number; // 0.3..1.0
  isQuickLight?: boolean;
  isSilverCoated?: boolean;
  description: string;
}

export interface FoilHole {
  x: number; // -1..1 normalized on bowl surface
  y: number; // -1..1 normalized on bowl surface
  radius: number;
}

export interface CoalPieceState {
  id: number;
  location: 'rack' | 'burner' | 'bowl';
  heat: number; // 0..100
  flipped: boolean;
  ashLevel: number; // 0..1
  burnerSlot: number;
}

export interface TobaccoClump {
  flavourId: FlavourId;
  x: number;
  y: number;
  z: number;
  scale: number;
}

export interface SecretMixRecipe {
  id: string;
  name: string;
  flavours: FlavourId[];
  clue: string;
  profile: string;
  description: string;
}

export interface CustomMixRecipe {
  id: string;
  name: string;
  flavours: FlavourId[];
  createdAt: number;
}

export interface VipOrderTicket {
  id: string;
  guestName: string;
  guestTitle: string;
  avatarColor: string;
  avatarInitials: string;
  cravingText: string;
  pipeStyle: HookahStyleCategory;
  pipeStyleLabel: string;
  preferPhunnel: boolean | null; // true = Phunnel, false = Traditional Multi-Hole, null = Best Match
  bowlLabel: string;
  requiredSecretMixId?: string;
  requiredFlavourTags: FlavourProfileTag[];
  flavourLabel: string;
  heatTarget: HeatTargetLevel;
  heatLabel: string;
  preferIceOrMintVase: boolean;
  baseTip: number;
  patienceSeconds: number;
}

export interface OrderEvaluationResult {
  stars: number; // 1..5
  totalTip: number;
  xpEarned: number;
  breakdown: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
  guestQuote: string;
}

export interface CareerProgress {
  cash: number;
  reputationXp: number;
  totalStars: number;
  ordersServed: number;
}

export type LoungeEnvironmentId = 'modern-luxury' | 'arabic-majlis' | 'city-rooftop';

export type CameraMode = 'third-person' | 'first-person';

export type TimeOfDayId = 'night' | 'sunset' | 'sunrise' | 'day';

export type WeatherModeId = 'clear' | 'rain' | 'storm';

export type QualityPresetId = 'auto' | 'low' | 'medium' | 'high';

export type StemFinishId =
  | 'default'
  | 'brushed-gold'
  | 'obsidian-matte'
  | 'chrome-steel'
  | 'rose-copper'
  | 'emerald-anodized';

export type HoseStyleId =
  | 'classic-black'
  | 'royal-crimson'
  | 'midnight-navy'
  | 'sand-leather'
  | 'emerald-velvet'
  | 'gold-braid';

export type MouthpieceFinishId = 'match-stem' | 'carbon-black' | 'royal-gold' | 'amber-acrylic';

export interface HookahCustomization {
  stemFinish: StemFinishId;
  hoseStyle: HoseStyleId;
  mouthpieceFinish: MouthpieceFinishId;
}

export interface SavedSetupPreset {
  id: string;
  name: string;
  hookahId: HookahId;
  bowlId: BowlId;
  flavours: FlavourId[];
  coalTypeId: CoalTypeId;
  iceCubesAdded: boolean;
  mintLemonAdded: boolean;
  ledPuckColor: LedPuckColor;
  waterTint: WaterTintId;
  environment: LoungeEnvironmentId;
  loungeTheme: LoungeThemeId;
  customization: HookahCustomization;
  createdAt: number;
}

export interface AchievementSpec {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardXp: number;
}

export interface DailyChallengeItem {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  completed: boolean;
  rewardCash: number;
  rewardXp: number;
  metric: 'puffs' | 'orings' | 'orders' | 'mixes' | 'rooftop-rain';
}

export interface AudioSettings {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
}

export interface EnginePerfMetrics {
  fps: number;
  avgFrameMs: number;
  frameP95Ms: number;
  onePercentLowFps: number;
  memoryMb: number | null;
  drawCalls: number;
  triangles: number;
  activeTier: 'low' | 'medium' | 'high';
  pixelRatio: number;
}

export interface HookahSessionState {
  stage: StageId;
  selectedHookahId: HookahId;
  waterFilled: boolean;
  iceCubesAdded: boolean;
  mintLemonAdded: boolean;
  ledPuckColor: LedPuckColor;
  waterTint: WaterTintId;
  selectedBowlId: BowlId;
  selectedFlavours: FlavourId[];
  tobaccoFillPercent: number;
  tobaccoClumps: TobaccoClump[];
  foilApplied: boolean;
  foilTension: number;
  foilHoles: FoilHole[];
  selectedCoalTypeId: CoalTypeId;
  coals: CoalPieceState[];
  coalPlacementMode: CoalPlacementMode;
  sessionPuffs: number;
  bowlHeat: number;
  loungeTheme: LoungeThemeId;
  loungeEnvironment: LoungeEnvironmentId;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDayId;
  weatherMode: WeatherModeId;
  hazeDensity: number; // 0..100
  customization: HookahCustomization;
  oRingCount: number;
  oRingStreak: number;
}
