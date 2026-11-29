export type StageId = 1 | 2 | 3 | 4 | 5 | 6;

export type HookahId =
  | 'khalil-mamoon'
  | 'matte-cnc'
  | 'bohemian-crystal'
  | 'acrylic-cube';

export type BowlId =
  | 'egyptian-clay'
  | 'glazed-phunnel'
  | 'silicone-vortex'
  | 'stoneware';

export type FlavourId =
  | 'double-apple'
  | 'mint-lemon'
  | 'blueberry-muffin'
  | 'watermelon-chill'
  | 'grape-mint'
  | 'pan-raas';

export type CoalPlacementMode = 'edge' | 'balanced' | 'center';

export interface HookahSpec {
  id: HookahId;
  name: string;
  subtitle: string;
  height: string;
  drawStyle: string;
  aestheticMatch: string;
  bestBowlId: BowlId;
  accentColor: string;
  baseWaterColor: string;
  description: string;
}

export interface BowlSpec {
  id: BowlId;
  name: string;
  material: string;
  holeStyle: string;
  heatProfile: string;
  capacityGrams: number;
  description: string;
  primaryColor: string;
  rimColor: string;
}

export interface FlavourSpec {
  id: FlavourId;
  name: string;
  notes: string;
  baseColor: string;
  highlightColor: string;
  molassesColor: string;
  smokeRgb: [number, number, number];
  cooling: number; // 0 to 10
  sweetness: number; // 0 to 10
}

export interface FoilHole {
  x: number; // normalized -1..1 relative to bowl radius
  y: number; // normalized -1..1 relative to bowl radius
  radius: number;
}

export interface CoalState {
  id: number;
  location: 'box' | 'burner' | 'bowl';
  heat: number; // 0..100
  flipped: boolean;
  burnerSlot: number; // 0..2
  bowlAngle: number; // radians around perimeter
}

export interface CraftBreakdown {
  pairingScore: number; // /25
  packScore: number; // /25
  foilScore: number; // /25
  coalScore: number; // /25
  totalScore: number; // /100
  grade: string;
}

export interface HookahSessionState {
  stage: StageId;
  selectedHookahId: HookahId | null;
  waterFilled: boolean;
  iceCubesAdded: boolean;
  selectedBowlId: BowlId | null;
  selectedFlavours: FlavourId[];
  tobaccoFillPercent: number; // 0..115
  tobaccoPinches: Array<{
    flavourId: FlavourId;
    x: number;
    y: number;
    angle: number;
    scale: number;
  }>;
  foilApplied: boolean;
  foilTension: number; // 0..100
  foilHoles: FoilHole[];
  coals: CoalState[];
  coalPlacementMode: CoalPlacementMode;
  sessionPuffs: number;
  bowlHeat: number; // 0..100
  staleSmoke: number; // 0..100
}
