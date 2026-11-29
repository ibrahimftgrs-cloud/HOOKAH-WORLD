import { BowlSpec, CraftBreakdown, FlavourSpec, HookahSessionState, HookahSpec } from '../types/hookah';

export const STAGE_METADATA = [
  { id: 1 as const, short: 'Hookah', title: 'Lounge Selection', hint: 'Select a pipe and fill the base' },
  { id: 2 as const, short: 'Chillam', title: 'Bowl Pairing', hint: 'Pair a chillam onto the stem grommet' },
  { id: 3 as const, short: 'Flavour', title: 'Shisha Packing', hint: 'Mix up to 2 flavours to an airy pack' },
  { id: 4 as const, short: 'Foil', title: 'Foil & Piercing', hint: 'Stretch foil taut and pierce airflow holes' },
  { id: 5 as const, short: 'Coals', title: 'Coconut Coals', hint: 'Ignite 3 coconut cubes and place on bowl' },
  { id: 6 as const, short: 'Smoke', title: 'Lounge Session', hint: 'Inhale deeply and manage bowl heat' },
];

export const HOOKAHS: HookahSpec[] = [
  {
    id: 'khalil-mamoon',
    name: 'Traditional Brass Khalil Mamoon',
    subtitle: 'Hand-Etched Egyptian Brass',
    height: '32 in',
    drawStyle: 'Classic Restricted',
    aestheticMatch: 'Ornate Majlis Heritage',
    bestBowlId: 'egyptian-clay',
    accentColor: '#D97706',
    baseWaterColor: 'rgba(148, 197, 230, 0.34)',
    description: 'Tall hand-hammered brass downstem with bell-cut glass base for deep, resonant pulls.',
  },
  {
    id: 'matte-cnc',
    name: 'Modern Matte-Black CNC',
    subtitle: 'Anodized Aerospace Aluminum',
    height: '21 in',
    drawStyle: 'Wide Open Diffused',
    aestheticMatch: 'Minimalist Dark Lounge',
    bestBowlId: 'glazed-phunnel',
    accentColor: '#94A3B8',
    baseWaterColor: 'rgba(165, 180, 202, 0.28)',
    description: 'Precision-milled matte aluminum core with whisper-quiet diffuser and smoked teardrop vase.',
  },
  {
    id: 'bohemian-crystal',
    name: 'Royal Bohemian Crystal',
    subtitle: 'Cut Crystal & Silver Filigree',
    height: '28 in',
    drawStyle: 'Balanced Smooth',
    aestheticMatch: 'Upscale Velvet Gallery',
    bestBowlId: 'stoneware',
    accentColor: '#38BDF8',
    baseWaterColor: 'rgba(125, 211, 252, 0.34)',
    description: 'Faceted Bohemian lead-free crystal vase crowned with sterling-finish heart and sculpted tray.',
  },
  {
    id: 'acrylic-cube',
    name: 'Compact Acrylic Cube',
    subtitle: 'Tabletop Smoked Acrylic',
    height: '11 in',
    drawStyle: 'Punchy Direct',
    aestheticMatch: 'Modern Neon Counter',
    bestBowlId: 'silicone-vortex',
    accentColor: '#7C3AED',
    baseWaterColor: 'rgba(167, 139, 250, 0.32)',
    description: 'Low-profile travel cube with violet under-lighting and quick, cloud-dense chamber response.',
  },
];

export const BOWLS: BowlSpec[] = [
  {
    id: 'egyptian-clay',
    name: 'Classic Egyptian Clay',
    material: 'Raw Terracotta Clay',
    holeStyle: '5-Hole Base',
    heatProfile: 'Fast & Earthy',
    capacityGrams: 22,
    description: 'Deep unglazed terracotta chillam with traditional multi-hole base for bold, classic tobacco warmth.',
    primaryColor: '#A15235',
    rimColor: '#C26D4A',
  },
  {
    id: 'glazed-phunnel',
    name: 'Glazed Phunnel Bowl',
    material: 'Vitreous Ceramic',
    holeStyle: 'Central Spire',
    heatProfile: 'Even & Juicy',
    capacityGrams: 18,
    description: 'Single raised spire retains molasses inside the trench so flavour stays vibrant for over an hour.',
    primaryColor: '#1E293B',
    rimColor: '#D97706',
  },
  {
    id: 'silicone-vortex',
    name: 'Silicone Vortex Bowl',
    material: 'Platinum Silicone',
    holeStyle: '4-Port Raised Cone',
    heatProfile: 'Forgiving & Cool',
    capacityGrams: 20,
    description: 'Elevated central cone with side ports prevents juice drips and delivers effortless airflow.',
    primaryColor: '#312E81',
    rimColor: '#6366F1',
  },
  {
    id: 'stoneware',
    name: 'Handmade Stoneware',
    material: 'Kiln-Fired Basalt',
    holeStyle: '7-Hole Crown',
    heatProfile: 'Heavy Thermal Mass',
    capacityGrams: 24,
    description: 'Thick artisanal stoneware walls stabilize heat spikes for velvety, long-lasting clouds.',
    primaryColor: '#44403C',
    rimColor: '#A8A29E',
  },
];

export const FLAVOURS: FlavourSpec[] = [
  {
    id: 'double-apple',
    name: 'Double Apple',
    notes: 'Sweet Red Apple · Star Anise',
    baseColor: '#7F1D1D',
    highlightColor: '#DC2626',
    molassesColor: '#450A0A',
    smokeRgb: [255, 228, 218],
    cooling: 2,
    sweetness: 8,
  },
  {
    id: 'mint-lemon',
    name: 'Mint & Lemon',
    notes: 'Icy Spearmint · Zesty Citrus',
    baseColor: '#3F6212',
    highlightColor: '#84CC16',
    molassesColor: '#1A2E05',
    smokeRgb: [224, 250, 234],
    cooling: 9,
    sweetness: 5,
  },
  {
    id: 'blueberry-muffin',
    name: 'Blueberry Muffin',
    notes: 'Wild Berry · Warm Vanilla Crust',
    baseColor: '#4C1D95',
    highlightColor: '#8B5CF6',
    molassesColor: '#2E1065',
    smokeRgb: [232, 224, 255],
    cooling: 1,
    sweetness: 9,
  },
  {
    id: 'watermelon-chill',
    name: 'Watermelon Chill',
    notes: 'Ruby Melon · Frost Menthol',
    baseColor: '#9F1239',
    highlightColor: '#FB7185',
    molassesColor: '#4C0519',
    smokeRgb: [255, 222, 232],
    cooling: 7,
    sweetness: 8,
  },
  {
    id: 'grape-mint',
    name: 'Grape & Mint',
    notes: 'Concord Grape · Garden Mint',
    baseColor: '#581C87',
    highlightColor: '#A855F7',
    molassesColor: '#3B0764',
    smokeRgb: [238, 226, 252],
    cooling: 6,
    sweetness: 7,
  },
  {
    id: 'pan-raas',
    name: 'Pan Raas / Spiced Rose',
    notes: 'Betel Leaf · Rosewater · Cardamom',
    baseColor: '#9A3412',
    highlightColor: '#F59E0B',
    molassesColor: '#431407',
    smokeRgb: [255, 238, 214],
    cooling: 5,
    sweetness: 6,
  },
];

export function evaluateHolePattern(holes: Array<{ x: number; y: number }>, isPhunnel: boolean): {
  score: number;
  status: 'Sparse' | 'Optimal' | 'Over-pierced' | 'Center Torn';
  message: string;
} {
  const count = holes.length;
  if (count === 0) {
    return { score: 0, status: 'Sparse', message: 'Pierce 15–25 evenly spaced holes across the foil.' };
  }

  // Check for center tearing (too many holes clustered near r < 0.25)
  const centerCluster = holes.filter((h) => Math.hypot(h.x, h.y) < 0.24).length;
  if (centerCluster >= 6) {
    return {
      score: 12,
      status: 'Center Torn',
      message: 'Center is over-perforated — coals may drop ash or restrict balanced draw.',
    };
  }

  // Check spatial spread across 4 quadrants
  const quadrants = new Set(
    holes.map((h) => `${h.x >= 0 ? 'R' : 'L'}${h.y >= 0 ? 'B' : 'T'}`)
  ).size;

  if (count < 15) {
    return {
      score: Math.round((count / 15) * 16),
      status: 'Sparse',
      message: `${15 - count} more hole${15 - count === 1 ? '' : 's'} needed for smooth airflow.`,
    };
  }

  if (count > 28) {
    return {
      score: 16,
      status: 'Over-pierced',
      message: 'Too many holes — draw may feel airy with reduced heat retention.',
    };
  }

  // Ideal range 15..25
  const baseScore = count <= 25 ? 21 : 19;
  const spreadBonus = quadrants >= 4 ? 4 : quadrants;
  const phunnelPenalty = isPhunnel && centerCluster > 2 ? 2 : 0;
  const finalScore = Math.min(25, Math.max(10, baseScore + spreadBonus - phunnelPenalty));

  return {
    score: finalScore,
    status: 'Optimal',
    message: 'Balanced concentric airflow ready for red-hot coals.',
  };
}

export function calculateCraftScore(state: HookahSessionState): CraftBreakdown {
  const hookah = HOOKAHS.find((h) => h.id === state.selectedHookahId);
  const bowl = BOWLS.find((b) => b.id === state.selectedBowlId);

  // 1. Pairing Score (max 25)
  let pairingScore = 16;
  if (hookah && bowl) {
    pairingScore = hookah.bestBowlId === bowl.id ? 25 : 19;
  }
  if (state.iceCubesAdded) {
    pairingScore = Math.min(25, pairingScore + 2);
  }

  // 2. Pack Score (max 25)
  const fill = state.tobaccoFillPercent;
  let packScore = 0;
  if (fill >= 85 && fill <= 95) {
    packScore = 25;
  } else if (fill >= 75 && fill < 85) {
    packScore = 20;
  } else if (fill > 95 && fill <= 105) {
    packScore = 16;
  } else if (fill > 105) {
    packScore = 10;
  } else {
    packScore = Math.max(5, Math.round((fill / 85) * 20));
  }

  // 3. Foil Score (max 25)
  const isPhunnel = state.selectedBowlId === 'glazed-phunnel' || state.selectedBowlId === 'silicone-vortex';
  const foilEval = evaluateHolePattern(state.foilHoles, isPhunnel);
  const tensionFactor = state.foilTension >= 85 ? 1 : 0.8;
  const foilScore = Math.round(foilEval.score * tensionFactor);

  // 4. Coal Score (max 25)
  const bowlCoals = state.coals.filter((c) => c.location === 'bowl');
  const flippedCount = bowlCoals.filter((c) => c.flipped).length;
  const avgHeat =
    bowlCoals.length > 0
      ? bowlCoals.reduce((acc, c) => acc + c.heat, 0) / bowlCoals.length
      : 0;
  let coalScore = Math.round((avgHeat / 100) * 18) + flippedCount * 2;
  if (state.coalPlacementMode === 'balanced') {
    coalScore += 1;
  } else if (state.coalPlacementMode === 'center' && state.bowlHeat > 88) {
    coalScore -= 3;
  }
  coalScore = Math.max(0, Math.min(25, coalScore));

  const totalScore = Math.min(100, pairingScore + packScore + foilScore + coalScore);
  let grade = 'Apprentice Mixer';
  if (totalScore >= 94) grade = 'Grand Majlis Master';
  else if (totalScore >= 85) grade = 'Master Shisha Crafter';
  else if (totalScore >= 72) grade = 'Lounge Artisan';

  return {
    pairingScore,
    packScore,
    foilScore,
    coalScore,
    totalScore,
    grade,
  };
}
