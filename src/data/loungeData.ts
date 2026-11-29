import { BowlSpec, CoalSpec, FlavourSpec, HookahSpec } from '../types/hookah';

export const STAGE_METADATA = [
  { id: 1 as const, short: 'Hookahs', title: '3D Lounge Shelf', hint: 'Inspect 22 authentic 3D hookahs and fill the base' },
  { id: 2 as const, short: 'Chillams', title: 'Chillam Pairing', hint: 'Snap one of 8 authentic bowls onto the stem grommet' },
  { id: 3 as const, short: 'Flavours', title: 'Shisha Mixing', hint: 'Mix up to 3 world-famous flavours with wet 3D cut texture' },
  { id: 4 as const, short: 'Foil', title: 'Foil & Piercing', hint: 'Crimp foil tight and pierce freely with the 3D needle' },
  { id: 5 as const, short: 'Coals', title: '12 Coal Grades', hint: 'Ignite your chosen charcoal grade and place with tongs' },
  { id: 6 as const, short: 'Session', title: 'VIP Lounge Puff', hint: 'Fast-inhale for rich side-plume volumetric clouds' },
];

export const HOOKAHS: HookahSpec[] = [
  {
    id: 'khalil-kamanja',
    brand: 'Khalil Mamoon',
    model: 'Kamanja Gold',
    origin: 'Egypt',
    height: '31 in',
    drawStyle: 'Classic Restricted',
    materialLabel: 'Hand-Hammered Brass',
    silhouette: 'traditional-tall',
    stemColor: '#D97706',
    accentColor: '#FDE68A',
    glassColor: '#B8D8EB',
    bestBowlIds: ['egyptian-clay', 'solaris-mercury'],
    description: 'Traditional Egyptian hand-hammered brass column with bell-cut glass base.',
  },
  {
    id: 'khalil-double-pear',
    brand: 'Khalil Mamoon',
    model: 'Double Pear',
    origin: 'Egypt',
    height: '34 in',
    drawStyle: 'Traditional Open-Bell',
    materialLabel: 'Brass & Gloss Pear',
    silhouette: 'pear-tall',
    stemColor: '#CA8A04',
    accentColor: '#7F1D1D',
    sleeveColor: '#991B1B',
    glassColor: '#CBD5E1',
    bestBowlIds: ['egyptian-clay', 'hookahjohn-harmony'],
    description: 'Iconic tall twin-pear brass stem prized in classic Cairo lounges.',
  },
  {
    id: 'steamulation-ultimate',
    brand: 'Steamulation',
    model: 'Ultimate Gen II',
    origin: 'Germany',
    height: '20 in',
    drawStyle: '360° Precision Diffused',
    materialLabel: 'V2A Stainless Steel',
    silhouette: 'german-steel',
    stemColor: '#E2E8F0',
    accentColor: '#94A3B8',
    glassColor: '#D4E4F4',
    bestBowlIds: ['alpaca-rook', 'oblako-phunnel-m'],
    description: 'German-engineered V2A surgical steel with 360° purge and crystal vase.',
  },
  {
    id: 'steamulation-pro-mini',
    brand: 'Steamulation',
    model: 'Pro X Mini',
    origin: 'Germany',
    height: '15 in',
    drawStyle: 'Crisp Compact Draw',
    materialLabel: 'Brushed Steel & Crystal',
    silhouette: 'compact-steel',
    stemColor: '#CBD5E1',
    accentColor: '#F59E0B',
    glassColor: '#BAE6FD',
    bestBowlIds: ['kaloud-vitria', 'alpaca-rook'],
    description: 'Compact luxury brushed steel tower with ultra-responsive draw control.',
  },
  {
    id: 'wookah-nox',
    brand: 'Wookah',
    model: 'Nox Oak & Crystal',
    origin: 'Poland',
    height: '25 in',
    drawStyle: 'Balanced Velvet Draw',
    materialLabel: 'Charred Oak & Crystal',
    silhouette: 'wood-crystal',
    stemColor: '#292524',
    accentColor: '#D6D3D1',
    sleeveColor: '#1C1917',
    glassColor: '#E0F2FE',
    bestBowlIds: ['oblako-phunnel-m', 'solaris-mercury'],
    description: 'Polish charred dark hardwood sleeve paired with hand-cut lead-free crystal.',
  },
  {
    id: 'wookah-chameleon',
    brand: 'Wookah',
    model: 'Chameleon Edition',
    origin: 'Poland',
    height: '25 in',
    drawStyle: 'Silky Smooth',
    materialLabel: 'Iridescent Wood & Crystal',
    silhouette: 'wood-crystal',
    stemColor: '#4C1D95',
    accentColor: '#38BDF8',
    sleeveColor: '#312E81',
    glassColor: '#DDD6FE',
    bestBowlIds: ['kaloud-vitria', 'hookahjohn-harmony'],
    description: 'Colour-shifting anodized exotic timber with hand-blown fluted crystal.',
  },
  {
    id: 'alpha-x',
    brand: 'Alpha Hookah',
    model: 'Model X',
    origin: 'Russia',
    height: '17 in',
    drawStyle: 'Effortless Vertical Purge',
    materialLabel: 'Anodized Matte Black',
    silhouette: 'matte-purge',
    stemColor: '#18181B',
    accentColor: '#DC2626',
    sleeveColor: '#27272A',
    glassColor: '#475569',
    bestBowlIds: ['oblako-phunnel-m', 'alpaca-rook'],
    description: 'Iconic Russian matte-black aluminum stem with vertical ring purge slits.',
  },
  {
    id: 'alpha-beat',
    brand: 'Alpha Hookah',
    model: 'Beat',
    origin: 'Russia',
    height: '13 in',
    drawStyle: 'Punchy Tabletop',
    materialLabel: 'Steel & Frosted Glass',
    silhouette: 'compact-steel',
    stemColor: '#3F3F46',
    accentColor: '#F59E0B',
    glassColor: '#94A3B8',
    bestBowlIds: ['solaris-mercury', 'silicone-vortex'],
    description: 'Street-inspired compact stainless steel frame with frosted vase.',
  },
  {
    id: 'moze-breeze-two',
    brand: 'Moze',
    model: 'Breeze Two',
    origin: 'Germany',
    height: '16 in',
    drawStyle: 'Modular Blow-Off',
    materialLabel: 'Acrylic Resin & Steel',
    silhouette: 'resin-sleeve',
    stemColor: '#CBD5E1',
    accentColor: '#0EA5E9',
    sleeveColor: '#0284C7',
    glassColor: '#BAE6FD',
    bestBowlIds: ['alpaca-rook', 'oblako-phunnel-m'],
    description: 'German modular epoxy-resin sleeve with signature under-tray purge.',
  },
  {
    id: 'moze-varity',
    brand: 'Moze',
    model: 'Varity Lounge',
    origin: 'Germany',
    height: '21 in',
    drawStyle: 'Tunable Multi-Port',
    materialLabel: 'Multi-Tone Steel & Fluted Glass',
    silhouette: 'german-steel',
    stemColor: '#64748B',
    accentColor: '#F59E0B',
    sleeveColor: '#B45309',
    glassColor: '#CBD5E1',
    bestBowlIds: ['hookahjohn-harmony', 'quasar-raas'],
    description: 'Precision stainless core with gold-accented fluted vase and adjustable height.',
  },
  {
    id: 'regal-prince',
    brand: 'Regal',
    model: 'Prince Redwood',
    origin: 'USA',
    height: '24 in',
    drawStyle: 'Classic Open California',
    materialLabel: 'Lathed Redwood & Aerospace Alloy',
    silhouette: 'wood-crystal',
    stemColor: '#7C2D12',
    accentColor: '#94A3B8',
    sleeveColor: '#9A3412',
    glassColor: '#D6D3D1',
    bestBowlIds: ['hookahjohn-harmony', 'alpaca-rook'],
    description: 'California hand-lathed redwood body crowned with aerospace anodized aluminum.',
  },
  {
    id: 'shishabucks-micro',
    brand: 'Shishabucks',
    model: 'Cloud|Micro',
    origin: 'Canada',
    height: '8 in',
    drawStyle: 'Open Cube Diffused',
    materialLabel: 'CNC Aluminum & Acrylic Cube',
    silhouette: 'acrylic-cube',
    stemColor: '#1E293B',
    accentColor: '#7C3AED',
    glassColor: '#A78BFA',
    ledColor: '#7C3AED',
    bestBowlIds: ['kaloud-vitria', 'silicone-vortex'],
    description: 'Minimalist CNC aluminum deck atop an LED-illuminated smoked acrylic cube.',
  },
  {
    id: 'shishabucks-one',
    brand: 'Shishabucks',
    model: 'Cloud|One',
    origin: 'Canada',
    height: '21 in',
    drawStyle: 'Wide Architectural Flow',
    materialLabel: 'Anodized Square Tower',
    silhouette: 'square-tower',
    stemColor: '#0F172A',
    accentColor: '#38BDF8',
    glassColor: '#93C5FD',
    ledColor: '#38BDF8',
    bestBowlIds: ['kaloud-vitria', 'quasar-raas'],
    description: 'Architectural square anodized tower with four-corner purge and LED base.',
  },
  {
    id: 'hoob-sub-atom',
    brand: 'Hoob',
    model: 'Sub Atom',
    origin: 'Russia',
    height: '7.5 in',
    drawStyle: 'Whisper Magnetic',
    materialLabel: 'Brushed Steel Magnetic Cube',
    silhouette: 'magnetic-cube',
    stemColor: '#E2E8F0',
    accentColor: '#94A3B8',
    glassColor: '#CBD5E1',
    ledColor: '#6366F1',
    bestBowlIds: ['silicone-vortex', 'oblako-phunnel-m'],
    description: 'Ultra-clean magnetic lock brushed steel cube with precision internal diffuser.',
  },
  {
    id: 'hoob-go-pro',
    brand: 'Hoob',
    model: 'Go Pro Gold',
    origin: 'Russia',
    height: '20 in',
    drawStyle: 'Balanced Surgical',
    materialLabel: 'Gold-Plated Precision Column',
    silhouette: 'german-steel',
    stemColor: '#F59E0B',
    accentColor: '#FEF3C7',
    glassColor: '#FDE68A',
    bestBowlIds: ['alpaca-rook', 'quasar-raas'],
    description: 'Scandinavian-minimalist gold-anodized precision column with crystal bell.',
  },
  {
    id: 'aeon-edition-4',
    brand: 'Aeon',
    model: 'Edition 4 Lounge',
    origin: 'Germany',
    height: '21 in',
    drawStyle: 'Silent German Draw',
    materialLabel: 'Heavy V2A Steel & Wide Bell',
    silhouette: 'german-steel',
    stemColor: '#F1F5F9',
    accentColor: '#64748B',
    glassColor: '#E2E8F0',
    bestBowlIds: ['oblako-phunnel-m', 'hookahjohn-harmony'],
    description: 'Heavy-gauge German V2A stainless steel with iconic wide-bell glass silhouette.',
  },
  {
    id: 'maklaud-dao',
    brand: 'Maklaud',
    model: 'Runner D-Dao',
    origin: 'Russia',
    height: '23 in',
    drawStyle: 'Dense Artisanal',
    materialLabel: 'Cast-Bronze Totem Stem',
    silhouette: 'bronze-totem',
    stemColor: '#78350F',
    accentColor: '#D97706',
    sleeveColor: '#92400E',
    glassColor: '#94A3B8',
    bestBowlIds: ['solaris-mercury', 'egyptian-clay'],
    description: 'Sculptural cast-bronze totem ring forged around an aircraft-grade core.',
  },
  {
    id: 'starbuzz-carbine',
    brand: 'Starbuzz',
    model: 'Carbine 2.0',
    origin: 'USA',
    height: '27 in',
    drawStyle: '360° Rotating Tactical',
    materialLabel: 'Tripod Stand & LED Core',
    silhouette: 'tripod-carbine',
    stemColor: '#18181B',
    accentColor: '#EF4444',
    glassColor: '#FCA5A5',
    ledColor: '#EF4444',
    bestBowlIds: ['silicone-vortex', 'kaloud-vitria'],
    description: 'Tactical tripod chassis with 360-degree rotating shaft and red LED core.',
  },
  {
    id: 'el-badia-c7',
    brand: 'El-Badia',
    model: 'C7 V2',
    origin: 'France',
    height: '20 in',
    drawStyle: 'Smooth Parisian Lounge',
    materialLabel: 'Matte Anodized Column',
    silhouette: 'matte-purge',
    stemColor: '#334155',
    accentColor: '#F59E0B',
    sleeveColor: '#1E293B',
    glassColor: '#CBD5E1',
    bestBowlIds: ['quasar-raas', 'alpaca-rook'],
    description: 'French modern anodized aluminum column with integrated click-lock glass.',
  },
  {
    id: 'mya-qt',
    brand: 'MYA',
    model: 'QT Crystal',
    origin: 'Lebanon / USA',
    height: '14 in',
    drawStyle: 'Classic Snappy',
    materialLabel: 'Chrome Cage & Cut Glass',
    silhouette: 'cage-crystal',
    stemColor: '#E2E8F0',
    accentColor: '#94A3B8',
    glassColor: '#7DD3FC',
    bestBowlIds: ['egyptian-clay', 'silicone-vortex'],
    description: 'Timeless compact diamond-cut vase nestled inside its chrome wire stand.',
  },
  {
    id: 'amotion-flashbang',
    brand: 'Amotion',
    model: 'Flash Bang',
    origin: 'Germany',
    height: '16 in',
    drawStyle: 'Tactical Multi-Purge',
    materialLabel: 'Vibrant Tactical Polymer & Steel',
    silhouette: 'matte-purge',
    stemColor: '#0F172A',
    accentColor: '#10B981',
    sleeveColor: '#059669',
    glassColor: '#6EE7B7',
    bestBowlIds: ['oblako-phunnel-m', 'alpaca-rook'],
    description: 'Tactical German street stem with 30-hole top sleeve purge and vibrant trim.',
  },
  {
    id: 'kaloud-krysalis',
    brand: 'Kaloud',
    model: 'Krysalis Eltheria',
    origin: 'USA',
    height: '17 in',
    drawStyle: 'Sculptural Dual-Filter',
    materialLabel: 'Lotus Cradle & Hand-Blown Glass',
    silhouette: 'lotus-futuristic',
    stemColor: '#1C1917',
    accentColor: '#F59E0B',
    sleeveColor: '#D97706',
    glassColor: '#FDE68A',
    ledColor: '#F59E0B',
    bestBowlIds: ['kaloud-vitria', 'quasar-raas'],
    description: 'Futuristic sculptural lotus-cradle hookah blending illuminated glass & brass.',
  },
];

export const BOWLS: BowlSpec[] = [
  {
    id: 'egyptian-clay',
    name: 'Classic Egyptian Clay Bowl',
    material: 'Unglazed Terracotta',
    holeStyle: '5-Hole Traditional',
    heatProfile: 'Fast Earthy Heat',
    capacityGrams: 22,
    isPhunnel: false,
    primaryColor: '#A15235',
    rimColor: '#C87250',
    description: 'Deep raw terracotta cup with five bottom holes for classic double-apple intensity.',
  },
  {
    id: 'alpaca-rook',
    name: 'Alpaca Rook Phunnel',
    material: 'High-Fire Stoneware',
    holeStyle: 'Notched Central Spire',
    heatProfile: 'Balanced & Crisp',
    capacityGrams: 18,
    isPhunnel: true,
    primaryColor: '#1E293B',
    rimColor: '#38BDF8',
    description: 'Hand-thrown American stoneware phunnel with four-notch spire preventing foil drag.',
  },
  {
    id: 'hookahjohn-harmony',
    name: 'HookahJohn Harmony Bowl',
    material: 'Glazed Clay',
    holeStyle: 'Wide Shallow Phunnel',
    heatProfile: 'Steady Long Session',
    capacityGrams: 24,
    isPhunnel: true,
    primaryColor: '#7C2D12',
    rimColor: '#F59E0B',
    description: 'Wide glazed clay trench engineered for dense clouds and rich molasses retention.',
  },
  {
    id: 'kaloud-vitria',
    name: 'Kaloud Samsaris Vitria',
    material: 'Borosilicate Glass & Silicone',
    holeStyle: 'Segmented Swirl Spire',
    heatProfile: 'Pure Clean Flavour',
    capacityGrams: 19,
    isPhunnel: true,
    isGlass: true,
    primaryColor: '#27272A',
    rimColor: '#94A3B8',
    description: 'Hybrid laboratory-grade glass chamber cradled in heat-safe matte black silicone.',
  },
  {
    id: 'oblako-phunnel-m',
    name: 'OBLAKO Phunnel M',
    material: 'Milk-Fired Clay & Glaze',
    holeStyle: 'Classic Central Phunnel',
    heatProfile: 'Punchy & Juicy',
    capacityGrams: 20,
    isPhunnel: true,
    primaryColor: '#78350F',
    rimColor: '#F8FAFC',
    description: 'Russian milk-fired earthenware dipped in glossy ceramic glaze for effortless pulls.',
  },
  {
    id: 'solaris-mercury',
    name: 'Solaris Mercury Clay',
    material: 'Thick Russian Clay',
    holeStyle: '7-Hole Straight Wall',
    heatProfile: 'Deep Dark-Leaf Heat',
    capacityGrams: 21,
    isPhunnel: false,
    primaryColor: '#44403C',
    rimColor: '#A8A29E',
    description: 'Straight-wall dense Russian clay pot tuned for dark-leaf tobacco thermal stability.',
  },
  {
    id: 'quasar-raas',
    name: 'Quasar Raas Thermal Glass',
    material: 'Thermal Borosilicate Glass',
    holeStyle: 'Raised Glass Ring',
    heatProfile: 'Ultra-Pure Convection',
    capacityGrams: 18,
    isPhunnel: true,
    isGlass: true,
    primaryColor: '#0F172A',
    rimColor: '#E2E8F0',
    description: 'French borosilicate thermal bowl offering spotless clarity and pure aroma.',
  },
  {
    id: 'silicone-vortex',
    name: 'Silicone Vortex Bowl',
    material: 'Matte Platinum Silicone',
    holeStyle: '4-Port Raised Cone',
    heatProfile: 'Forgiving & Cool',
    capacityGrams: 20,
    isPhunnel: true,
    primaryColor: '#18181B',
    rimColor: '#6366F1',
    description: 'Unbreakable matte black silicone with raised side-port cone for zero-burn sessions.',
  },
];

export const FLAVOURS: FlavourSpec[] = [
  {
    id: 'af-double-apple',
    brandId: 'al-fakher',
    brandName: 'Al Fakher',
    origin: 'UAE',
    name: 'Double Apple',
    cutType: 'Blonde Leaf',
    notes: 'Red & Green Apple · Sweet Anise',
    baseColor: '#7F1D1D',
    highlightColor: '#DC2626',
    molassesColor: '#450A0A',
    glossiness: 0.85,
    smokeRgb: [255, 226, 216],
  },
  {
    id: 'af-grape-mint',
    brandId: 'al-fakher',
    brandName: 'Al Fakher',
    origin: 'UAE',
    name: 'Grape Mint',
    cutType: 'Blonde Leaf',
    notes: 'Dark Plum Grape · Emerald Mint',
    baseColor: '#4C1D95',
    highlightColor: '#10B981',
    molassesColor: '#2E1065',
    glossiness: 0.82,
    smokeRgb: [236, 224, 255],
  },
  {
    id: 'af-magic-love',
    brandId: 'al-fakher',
    brandName: 'Al Fakher',
    origin: 'UAE',
    name: 'Magic Love',
    cutType: 'Blonde Leaf',
    notes: 'Passionfruit · Sweet Melon · Spice',
    baseColor: '#B45309',
    highlightColor: '#F59E0B',
    molassesColor: '#78350F',
    glossiness: 0.86,
    smokeRgb: [255, 238, 208],
  },
  {
    id: 'ad-love-66',
    brandId: 'adalya',
    brandName: 'Adalya',
    origin: 'Turkey',
    name: 'Love 66',
    cutType: 'Blonde Leaf',
    notes: 'Ruby Passionfruit · Watermelon · Mint',
    baseColor: '#BE185D',
    highlightColor: '#FB7185',
    molassesColor: '#831843',
    glossiness: 0.9,
    smokeRgb: [255, 218, 234],
  },
  {
    id: 'ad-lady-killer',
    brandId: 'adalya',
    brandName: 'Adalya',
    origin: 'Turkey',
    name: 'Lady Killer',
    cutType: 'Blonde Leaf',
    notes: 'Sweet Mango · Wild Berry · Ice',
    baseColor: '#9F1239',
    highlightColor: '#F97316',
    molassesColor: '#4C0519',
    glossiness: 0.88,
    smokeRgb: [255, 226, 224],
  },
  {
    id: 'ad-hawaii',
    brandId: 'adalya',
    brandName: 'Adalya',
    origin: 'Turkey',
    name: 'Hawaii',
    cutType: 'Blonde Leaf',
    notes: 'Golden Pineapple · Mango · Mint',
    baseColor: '#CA8A04',
    highlightColor: '#FACC15',
    molassesColor: '#713F12',
    glossiness: 0.9,
    smokeRgb: [255, 246, 205],
  },
  {
    id: 'sb-blue-mist',
    brandId: 'starbuzz',
    brandName: 'Starbuzz',
    origin: 'USA',
    name: 'Blue Mist',
    cutType: 'Blonde Leaf',
    notes: 'Juicy Blueberry · Cool Frost Mist',
    baseColor: '#1E3A8A',
    highlightColor: '#38BDF8',
    molassesColor: '#172554',
    glossiness: 0.92,
    smokeRgb: [212, 236, 255],
  },
  {
    id: 'sb-pirates-cave',
    brandId: 'starbuzz',
    brandName: 'Starbuzz',
    origin: 'USA',
    name: 'Pirates Cave',
    cutType: 'Blonde Leaf',
    notes: 'Electric Lime · Sweet Citrus Zest',
    baseColor: '#3F6212',
    highlightColor: '#A3E635',
    molassesColor: '#1A2E05',
    glossiness: 0.9,
    smokeRgb: [228, 255, 214],
  },
  {
    id: 'sb-code-69',
    brandId: 'starbuzz',
    brandName: 'Starbuzz',
    origin: 'USA',
    name: 'Code 69',
    cutType: 'Blonde Leaf',
    notes: 'Cherry Cola · Vanilla Fruit Fizz',
    baseColor: '#991B1B',
    highlightColor: '#EF4444',
    molassesColor: '#450A0A',
    glossiness: 0.88,
    smokeRgb: [255, 220, 220],
  },
  {
    id: 'tg-cane-mint',
    brandId: 'tangiers',
    brandName: 'Tangiers',
    origin: 'USA',
    name: 'Cane Mint',
    cutType: 'Dark Leaf',
    notes: 'Dense Burley · Candy Cane Peppermint',
    baseColor: '#171717',
    highlightColor: '#10B981',
    molassesColor: '#09090B',
    glossiness: 0.68,
    smokeRgb: [216, 252, 240],
  },
  {
    id: 'tg-kashmir-peach',
    brandId: 'tangiers',
    brandName: 'Tangiers',
    origin: 'USA',
    name: 'Kashmir Peach',
    cutType: 'Dark Leaf',
    notes: 'Espresso Burley · Spiced Floral Peach',
    baseColor: '#292524',
    highlightColor: '#B45309',
    molassesColor: '#141110',
    glossiness: 0.65,
    smokeRgb: [248, 230, 214],
  },
  {
    id: 'ds-supernova',
    brandId: 'darkside',
    brandName: 'Darkside',
    origin: 'Russia',
    name: 'Supernova',
    cutType: 'Boiled Dark',
    notes: 'Boiled Leaf · Pure Arctic Menthol',
    baseColor: '#0F172A',
    highlightColor: '#38BDF8',
    molassesColor: '#020617',
    glossiness: 0.78,
    smokeRgb: [214, 244, 255],
  },
  {
    id: 'ds-falling-star',
    brandId: 'darkside',
    brandName: 'Darkside',
    origin: 'Russia',
    name: 'Falling Star',
    cutType: 'Boiled Dark',
    notes: 'Dark Leaf · Mango & Passionfruit',
    baseColor: '#271A14',
    highlightColor: '#F59E0B',
    molassesColor: '#120B08',
    glossiness: 0.8,
    smokeRgb: [252, 234, 210],
  },
  {
    id: 'mh-pinkman',
    brandId: 'musthave',
    brandName: 'MustHave',
    origin: 'Russia',
    name: 'Pinkman',
    cutType: 'Boiled Dark',
    notes: 'Pink Grapefruit · Raspberry · Strawberry',
    baseColor: '#3B0764',
    highlightColor: '#F43F5E',
    molassesColor: '#1E0436',
    glossiness: 0.86,
    smokeRgb: [255, 222, 236],
  },
  {
    id: 'fm-white-gummi',
    brandId: 'fumari',
    brandName: 'Fumari',
    origin: 'USA',
    name: 'White Gummi Bear',
    cutType: 'Blonde Leaf',
    notes: 'Syrupy Pineapple · Sweet Citrus Candy',
    baseColor: '#D97706',
    highlightColor: '#FDE047',
    molassesColor: '#92400E',
    glossiness: 0.96,
    smokeRgb: [255, 248, 218],
  },
  {
    id: 'fm-ambrosia',
    brandId: 'fumari',
    brandName: 'Fumari',
    origin: 'USA',
    name: 'Ambrosia',
    cutType: 'Blonde Leaf',
    notes: 'Honeydew Melon · Rich Golden Nectar',
    baseColor: '#B45309',
    highlightColor: '#FBBF24',
    molassesColor: '#78350F',
    glossiness: 0.95,
    smokeRgb: [255, 242, 210],
  },
  {
    id: 'az-pan-raas',
    brandId: 'afzal',
    brandName: 'Afzal',
    origin: 'India',
    name: 'Pan Raas',
    cutType: 'Traditional',
    notes: 'Betel Leaf · Rosewater · Cardamom',
    baseColor: '#6B1D2F',
    highlightColor: '#F59E0B',
    molassesColor: '#380915',
    glossiness: 0.76,
    smokeRgb: [255, 228, 220],
  },
  {
    id: 'mz-lemon-mint',
    brandId: 'mazaya',
    brandName: 'Mazaya',
    origin: 'Jordan',
    name: 'Lemon Mint',
    cutType: 'Blonde Leaf',
    notes: 'Zesty Golden Lemon · Crisp Mint',
    baseColor: '#65A30D',
    highlightColor: '#FACC15',
    molassesColor: '#365314',
    glossiness: 0.84,
    smokeRgb: [236, 254, 218],
  },
  {
    id: 'sr-istanbul-nights',
    brandId: 'serbetli',
    brandName: 'Serbetli',
    origin: 'Turkey',
    name: 'Istanbul Nights',
    cutType: 'Blonde Leaf',
    notes: 'Honeyed Strawberry · Raspberry · Peach',
    baseColor: '#9A3412',
    highlightColor: '#FB7185',
    molassesColor: '#431407',
    glossiness: 0.92,
    smokeRgb: [255, 228, 224],
  },
  {
    id: 'es-watermelon-lit',
    brandId: 'eternal-smoke',
    brandName: 'Eternal Smoke',
    origin: 'USA',
    name: 'Watermelon Lit',
    cutType: 'Blonde Leaf',
    notes: 'Scarlet Watermelon · Freezing Mint',
    baseColor: '#BE123C',
    highlightColor: '#FB7185',
    molassesColor: '#4C0519',
    glossiness: 0.88,
    smokeRgb: [255, 220, 228],
  },
  {
    id: 'tr-twice-ice',
    brandId: 'trifecta',
    brandName: 'Trifecta',
    origin: 'USA',
    name: 'Twice the Ice',
    cutType: 'Blonde Leaf',
    notes: 'Dark-Emerald Double Peppermint Frost',
    baseColor: '#065F46',
    highlightColor: '#34D399',
    molassesColor: '#022C22',
    glossiness: 0.82,
    smokeRgb: [216, 255, 242],
  },
  {
    id: 'hz-what-a-mint',
    brandId: 'haze',
    brandName: 'Haze',
    origin: 'USA / Poland',
    name: 'What-A-Mint',
    cutType: 'Blonde Leaf',
    notes: 'Creamy Sweet Spearmint Leaf',
    baseColor: '#15803D',
    highlightColor: '#86EFAC',
    molassesColor: '#052E16',
    glossiness: 0.85,
    smokeRgb: [224, 255, 232],
  },
  {
    id: 'bb-shock-currant',
    brandId: 'blackburn',
    brandName: 'Blackburn',
    origin: 'Russia',
    name: 'Shock Currant',
    cutType: 'Boiled Dark',
    notes: 'Pitch-Black Tart Sour Blackcurrant',
    baseColor: '#1E1B4B',
    highlightColor: '#A855F7',
    molassesColor: '#09090B',
    glossiness: 0.8,
    smokeRgb: [232, 220, 255],
  },
  {
    id: 'nk-zaghloul',
    brandId: 'nakhla',
    brandName: 'Nakhla',
    origin: 'Egypt',
    name: 'Zaghloul',
    cutType: 'Traditional',
    notes: 'Dry-Cured Black Molasses · Pure Leaf',
    baseColor: '#1C1917',
    highlightColor: '#78350F',
    molassesColor: '#0C0A09',
    glossiness: 0.42,
    smokeRgb: [235, 226, 218],
  },
];

export const COALS: CoalSpec[] = [
  {
    id: 'coconut-25',
    name: 'Standard Coconut Cubes',
    tier: 'Premium Natural',
    dimensions: '25 × 25 × 25 mm',
    shape: 'cube',
    pieceCount: 3,
    heatPower: 7.5,
    ashRate: 0.45,
    description: 'Sharp-edged dark coconut shell cubes offering steady, clean heat.',
  },
  {
    id: 'king-27',
    name: 'King-Size Coconut Cubes',
    tier: 'Lounge Pro',
    dimensions: '27 × 27 × 27 mm XXL',
    shape: 'cube-xl',
    pieceCount: 3,
    heatPower: 9.2,
    ashRate: 0.42,
    description: 'Extra-large coconut cubes engineered for dense, massive lounge clouds.',
  },
  {
    id: 'silver-japanese',
    name: 'Silver Cubic Coals',
    tier: 'Artisanal Low-Heat',
    dimensions: 'Japanese Silver-Coated',
    shape: 'rect-silver',
    pieceCount: 3,
    heatPower: 5.5,
    ashRate: 0.35,
    isSilverCoated: true,
    description: 'Metallic silver-coated rectangular briquettes for delicate dark-leaf heat.',
  },
  {
    id: 'quicklight-33',
    name: 'Round Quick-Light Discs',
    tier: 'Classic Instant',
    dimensions: '33 mm Concave Disc',
    shape: 'disc',
    pieceCount: 2,
    heatPower: 6.8,
    ashRate: 0.9,
    isQuickLight: true,
    description: 'Concave instant-light discs that spark rapidly on contact with coils.',
  },
  {
    id: 'jumbo-40',
    name: 'Jumbo Round Coal Discs',
    tier: 'Heavy Quick-Light',
    dimensions: '40 mm Wide Disc',
    shape: 'disc-xl',
    pieceCount: 2,
    heatPower: 8.5,
    ashRate: 0.95,
    isQuickLight: true,
    description: 'Wide quick-light discs delivering strong initial burst heat.',
  },
  {
    id: 'coconut-flats',
    name: 'Coconut Flats',
    tier: 'Precision Heat',
    dimensions: '25 × 25 × 15 mm',
    shape: 'flat',
    pieceCount: 3,
    heatPower: 6.4,
    ashRate: 0.48,
    description: 'Slim rectangular coconut bars allowing fine edge-to-center heat tuning.',
  },
  {
    id: 'hex-logs',
    name: 'Hexagonal Coconut Logs',
    tier: 'Long-Session',
    dimensions: '6-Sided Hollow Core',
    shape: 'hex',
    pieceCount: 3,
    heatPower: 8.0,
    ashRate: 0.5,
    description: 'Six-sided hollow-core charcoal cylinders for extended burn duration.',
  },
  {
    id: 'hmd-quarter',
    name: 'Quarter-Circle HMD Coals',
    tier: 'Lotus-Cut',
    dimensions: 'Curved Wedge Cut',
    shape: 'quarter',
    pieceCount: 3,
    heatPower: 7.8,
    ashRate: 0.44,
    description: 'Curved wedge coconut coals contoured cleanly around round chillam rims.',
  },
  {
    id: 'cocourth-pure',
    name: 'CocoUrth Ultra-Pure Cubes',
    tier: 'Competition Grade',
    dimensions: '25 mm Ultra-Dense',
    shape: 'cube',
    pieceCount: 3,
    heatPower: 8.2,
    ashRate: 0.3,
    description: 'Zero-odor compressed coconut shells with minimal white ash buildup.',
  },
  {
    id: 'titanium-cube',
    name: 'Titanium Cube Coals',
    tier: 'High-Density',
    dimensions: '26 mm Dense Cube',
    shape: 'cube',
    pieceCount: 3,
    heatPower: 8.4,
    ashRate: 0.36,
    description: 'High-density coconut cubes prized for stubborn heat retention.',
  },
  {
    id: 'alfakher-cube',
    name: 'Al Fakher Natural Cubes',
    tier: 'Traditional Lounge',
    dimensions: '25 mm Lounge Cube',
    shape: 'cube',
    pieceCount: 3,
    heatPower: 7.3,
    ashRate: 0.5,
    description: 'Balanced medium-high coconut cubes tuned for everyday Arabic shisha.',
  },
  {
    id: 'lemonwood-lump',
    name: 'Lemonwood Natural Lump',
    tier: 'Heritage Middle Eastern',
    dimensions: 'Organic Hand-Broken',
    shape: 'lump',
    pieceCount: 3,
    heatPower: 6.9,
    ashRate: 0.78,
    description: 'Irregular natural citrus-wood lump charcoal with authentic crackle & aroma.',
  },
];

// Unrestricted evaluation: never limits hole count, gives helpful feedback only
export function describeHolePattern(count: number): string {
  if (count === 0) return 'Click anywhere on the taut foil to pierce holes freely.';
  if (count < 10) return `${count} hole${count === 1 ? '' : 's'} pierced — free-form light draw.`;
  if (count <= 32) return `${count} holes pierced — balanced lounge airflow.`;
  return `${count} holes pierced — ultra-open airflow!`;
}

export const VASE_LED_OPTIONS: Array<{
  id: 'none' | 'cyan' | 'violet' | 'amber' | 'emerald';
  label: string;
  hex: string;
}> = [
  { id: 'none', label: 'Off', hex: '#3F3F46' },
  { id: 'cyan', label: 'Cyan', hex: '#06B6D4' },
  { id: 'violet', label: 'Violet', hex: '#8B5CF6' },
  { id: 'amber', label: 'Amber', hex: '#F59E0B' },
  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
];

export const VASE_TINT_OPTIONS: Array<{
  id: 'clear' | 'rosewater' | 'berry' | 'citrus';
  label: string;
  hex: string;
  opacity: number;
}> = [
  { id: 'clear', label: 'Clear Spring', hex: '#7DD3FC', opacity: 0.46 },
  { id: 'rosewater', label: 'Rosewater', hex: '#FDA4AF', opacity: 0.56 },
  { id: 'berry', label: 'Hibiscus Berry', hex: '#C084FC', opacity: 0.58 },
  { id: 'citrus', label: 'Lime Nectar', hex: '#A3E635', opacity: 0.54 },
];

export const LOUNGE_THEMES: Array<{
  id: 'royal-gold' | 'midnight-neon' | 'candlelight-rooftop';
  name: string;
  short: string;
  swatch: string;
}> = [
  { id: 'royal-gold', name: 'Royal Gold Majlis', short: 'Gold Majlis', swatch: '#F59E0B' },
  { id: 'midnight-neon', name: 'Midnight Neon Lounge', short: 'Midnight Neon', swatch: '#06B6D4' },
  { id: 'candlelight-rooftop', name: 'Candlelight Rooftop', short: 'Candlelight', swatch: '#FB923C' },
];

export const SECRET_MIXES: import('../types/hookah').SecretMixRecipe[] = [
  {
    id: 'cairo-midnight',
    name: 'Cairo Midnight',
    flavours: ['af-double-apple', 'tg-cane-mint'],
    clue: 'Classic Egyptian anise apple cooled by intense dark-leaf peppermint.',
    profile: 'Anise · Deep Mint',
    description: 'Old-world Cairo tea-house staple upgraded with crisp Cane Mint bite.',
  },
  {
    id: 'neon-berry-rush',
    name: 'Neon Berry Rush',
    flavours: ['ad-love-66', 'sb-blue-mist'],
    clue: 'Turkish passionfruit melon swirled into iconic frosty blueberry mist.',
    profile: 'Fruity · Icy Mist',
    description: 'Sweet nightclub cloud-chaser bursting with blueberry and passionfruit.',
  },
  {
    id: 'royal-majlis',
    name: 'Royal Majlis',
    flavours: ['az-pan-raas', 'mz-lemon-mint'],
    clue: 'Aromatic spiced betel rosewater lifted by zesty Jordanian lemon mint.',
    profile: 'Spiced · Bright Citrus',
    description: 'House signature blend balancing cardamom floral spice with sharp citrus.',
  },
  {
    id: 'arctic-melon',
    name: 'Arctic Melon',
    flavours: ['ds-supernova', 'es-watermelon-lit'],
    clue: 'Pure Russian arctic menthol layered over scarlet freezing watermelon.',
    profile: 'Sub-Zero · Watermelon',
    description: 'Brain-freeze crispness wrapped in lush summer watermelon clouds.',
  },
  {
    id: 'candy-cloud',
    name: 'Candy Cloud',
    flavours: ['mh-pinkman', 'fm-white-gummi'],
    clue: 'Dark-leaf berry grapefruit paired with syrupy pineapple gummy candy.',
    profile: 'Berry · Sweet Candy',
    description: 'Thick velvety sweet-shop smoke with a tart pink grapefruit edge.',
  },
  {
    id: 'turkish-sunset',
    name: 'Turkish Sunset',
    flavours: ['sr-istanbul-nights', 'ad-lady-killer', 'tr-twice-ice'],
    clue: 'Honeyed Istanbul berries + mango-melon + double peppermint frost.',
    profile: '3-Way Berry · Ice',
    description: 'Bosphorus evening lounge trio combining layered red fruit and frost.',
  },
  {
    id: 'pirates-frost',
    name: "Pirate's Frost",
    flavours: ['sb-pirates-cave', 'hz-what-a-mint'],
    clue: 'Electric citrus lime zest smoothed out with creamy sweet spearmint.',
    profile: 'Electric Lime · Cream Mint',
    description: 'Refreshing key-lime soda fizz softened by silky spearmint leaf.',
  },
  {
    id: 'persian-orchard',
    name: 'Persian Orchard',
    flavours: ['tg-kashmir-peach', 'fm-ambrosia'],
    clue: 'Spiced espresso-burley peach sweetened with golden honeydew nectar.',
    profile: 'Spiced Peach · Nectar',
    description: 'Rich dark-leaf warmth mellowed by lush golden melon molasses.',
  },
  {
    id: 'midnight-currant',
    name: 'Midnight Currant',
    flavours: ['bb-shock-currant', 'ds-supernova'],
    clue: 'Tart pitch-black sour currant chilled with pure Russian menthol.',
    profile: 'Strong Dark · Tart Ice',
    description: 'High-heat Russian dark-leaf bomb with razor-sharp berry acidity.',
  },
  {
    id: 'tropics-on-ice',
    name: 'Tropics on Ice',
    flavours: ['ad-hawaii', 'tr-twice-ice'],
    clue: 'Golden pineapple & mango soaked in double peppermint frost.',
    profile: 'Tropical · Double Mint',
    description: 'Sunlit island fruit explosion finished with a bracing mint exhale.',
  },
  {
    id: 'cairo-heritage',
    name: 'Cairo Heritage',
    flavours: ['nk-zaghloul', 'af-double-apple'],
    clue: 'Traditional dry-cured black molasses packed beside classic red double apple.',
    profile: 'Traditional · Pure Leaf',
    description: 'Authentic heritage smoke with dense earthy tobacco backbone.',
  },
  {
    id: 'emerald-oasis',
    name: 'Emerald Oasis',
    flavours: ['af-grape-mint', 'mz-lemon-mint'],
    clue: 'Dark plum grape mint brightened with zesty golden lemon mint.',
    profile: 'Grape · Citrus Mint',
    description: 'Clean, endlessly puffable Mediterranean patio crowd-pleaser.',
  },
];

export function detectSecretMix(
  selectedFlavours: import('../types/hookah').FlavourId[]
): import('../types/hookah').SecretMixRecipe | null {
  if (selectedFlavours.length < 2) return null;
  // Prefer 3-flavour matches first, then 2-flavour matches
  const sorted = [...SECRET_MIXES].sort((a, b) => b.flavours.length - a.flavours.length);
  for (const recipe of sorted) {
    if (recipe.flavours.every((req) => selectedFlavours.includes(req))) {
      return recipe;
    }
  }
  return null;
}

export function computeSweetSpotRange(
  selectedFlavours: import('../types/hookah').FlavourId[],
  coalTypeId: import('../types/hookah').CoalTypeId
): { min: number; max: number; label: string } {
  const specs = selectedFlavours
    .map((id) => FLAVOURS.find((f) => f.id === id))
    .filter((f): f is FlavourSpec => Boolean(f));
  const darkCount = specs.filter(
    (s) => s.cutType === 'Dark Leaf' || s.cutType === 'Boiled Dark'
  ).length;
  const coalSpec = COALS.find((c) => c.id === coalTypeId);

  let min = 138;
  let max = 178;
  let label = 'Blonde Leaf Sweet Spot';

  if (darkCount > 0 && darkCount >= specs.length / 2) {
    min = 162;
    max = 204;
    label = 'Dark Leaf Heat Zone';
  } else if (darkCount > 0) {
    min = 150;
    max = 190;
    label = 'Hybrid Mix Zone';
  }

  if (coalSpec?.isSilverCoated) {
    min -= 8;
    max -= 8;
  }

  return { min, max, label };
}

export function getHookahStyleCategory(
  hookahId: import('../types/hookah').HookahId
): import('../types/hookah').HookahStyleCategory {
  switch (hookahId) {
    case 'khalil-kamanja':
    case 'khalil-double-pear':
    case 'maklaud-dao':
      return 'traditional-brass';
    case 'steamulation-ultimate':
    case 'steamulation-pro-mini':
    case 'aeon-edition-4':
    case 'moze-varity':
    case 'hoob-go-pro':
      return 'german-steel';
    case 'alpha-x':
    case 'alpha-beat':
    case 'moze-breeze-two':
    case 'el-badia-c7':
    case 'amotion-flashbang':
      return 'russian-modern';
    case 'wookah-nox':
    case 'wookah-chameleon':
    case 'regal-prince':
      return 'exotic-wood';
    default:
      return 'compact-led';
  }
}

export function getFlavourTags(
  flavourId: import('../types/hookah').FlavourId
): import('../types/hookah').FlavourProfileTag[] {
  const map: Record<
    import('../types/hookah').FlavourId,
    import('../types/hookah').FlavourProfileTag[]
  > = {
    'af-double-apple': ['anise-classic', 'fruity'],
    'af-grape-mint': ['fruity', 'icy-mint'],
    'af-magic-love': ['fruity', 'spiced-floral'],
    'ad-love-66': ['fruity', 'icy-mint'],
    'ad-lady-killer': ['fruity', 'icy-mint'],
    'ad-hawaii': ['fruity', 'icy-mint'],
    'sb-blue-mist': ['fruity', 'icy-mint'],
    'sb-pirates-cave': ['citrus', 'sweet-candy'],
    'sb-code-69': ['sweet-candy', 'fruity'],
    'tg-cane-mint': ['dark-leaf', 'icy-mint'],
    'tg-kashmir-peach': ['dark-leaf', 'spiced-floral', 'fruity'],
    'ds-supernova': ['dark-leaf', 'icy-mint'],
    'ds-falling-star': ['dark-leaf', 'fruity'],
    'mh-pinkman': ['dark-leaf', 'fruity', 'sweet-candy'],
    'fm-white-gummi': ['sweet-candy', 'citrus'],
    'fm-ambrosia': ['fruity', 'sweet-candy'],
    'az-pan-raas': ['spiced-floral', 'anise-classic'],
    'mz-lemon-mint': ['citrus', 'icy-mint'],
    'sr-istanbul-nights': ['fruity', 'sweet-candy'],
    'es-watermelon-lit': ['fruity', 'icy-mint'],
    'tr-twice-ice': ['icy-mint'],
    'hz-what-a-mint': ['icy-mint', 'sweet-candy'],
    'bb-shock-currant': ['dark-leaf', 'fruity'],
    'nk-zaghloul': ['dark-leaf', 'anise-classic'],
  };
  return map[flavourId] ?? ['fruity'];
}

const VIP_GUEST_TEMPLATES: Array<Omit<import('../types/hookah').VipOrderTicket, 'id'>> = [
  {
    guestName: 'Tariq Al-Mansoor',
    guestTitle: 'Cairo Heritage Patron',
    avatarColor: '#D97706',
    avatarInitials: 'TM',
    cravingText: 'Classic brass pipe with "Cairo Midnight" (Double Apple + Cane Mint) & chilled vase.',
    pipeStyle: 'traditional-brass',
    pipeStyleLabel: 'Traditional Brass Pipe',
    preferPhunnel: false,
    bowlLabel: 'Multi-Hole Clay Bowl',
    requiredSecretMixId: 'cairo-midnight',
    requiredFlavourTags: ['anise-classic', 'icy-mint'],
    flavourLabel: 'Cairo Midnight (Double Apple + Cane Mint)',
    heatTarget: 'medium',
    heatLabel: 'Medium Sweet-Spot Heat',
    preferIceOrMintVase: true,
    baseTip: 42,
    patienceSeconds: 210,
  },
  {
    guestName: 'Elena Volkov',
    guestTitle: 'VIP Lounge Regular',
    avatarColor: '#06B6D4',
    avatarInitials: 'EV',
    cravingText: 'Sleek Russian modern stem with a Phunnel bowl & "Neon Berry Rush" fruity-icy clouds.',
    pipeStyle: 'russian-modern',
    pipeStyleLabel: 'Russian Modern Pipe',
    preferPhunnel: true,
    bowlLabel: 'Phunnel Bowl',
    requiredSecretMixId: 'neon-berry-rush',
    requiredFlavourTags: ['fruity', 'icy-mint'],
    flavourLabel: 'Neon Berry Rush (Love 66 + Blue Mist)',
    heatTarget: 'low',
    heatLabel: 'Gentle Low-Medium Heat',
    preferIceOrMintVase: true,
    baseTip: 48,
    patienceSeconds: 200,
  },
  {
    guestName: 'Marcus Vance',
    guestTitle: 'Dark-Leaf Connoisseur',
    avatarColor: '#8B5CF6',
    avatarInitials: 'MV',
    cravingText: 'German precision stainless pipe packed with strong Dark Leaf + Icy Mint at higher heat.',
    pipeStyle: 'german-steel',
    pipeStyleLabel: 'German Precision Steel',
    preferPhunnel: true,
    bowlLabel: 'Phunnel Bowl',
    requiredFlavourTags: ['dark-leaf', 'icy-mint'],
    flavourLabel: 'Dark Leaf + Icy Mint Blend',
    heatTarget: 'high',
    heatLabel: 'Rich High Dark-Leaf Heat',
    preferIceOrMintVase: false,
    baseTip: 55,
    patienceSeconds: 220,
  },
  {
    guestName: 'Layla Haddad',
    guestTitle: 'Artisan Blend Collector',
    avatarColor: '#EC4899',
    avatarInitials: 'LH',
    cravingText: 'Exotic hardwood crystal hookah serving "Royal Majlis" (Pan Raas + Lemon Mint) with vase botanicals.',
    pipeStyle: 'exotic-wood',
    pipeStyleLabel: 'Exotic Wood & Crystal',
    preferPhunnel: null,
    bowlLabel: 'Best-Match Bowl',
    requiredSecretMixId: 'royal-majlis',
    requiredFlavourTags: ['spiced-floral', 'citrus'],
    flavourLabel: 'Royal Majlis (Pan Raas + Lemon Mint)',
    heatTarget: 'medium',
    heatLabel: 'Balanced Medium Heat',
    preferIceOrMintVase: true,
    baseTip: 58,
    patienceSeconds: 210,
  },
  {
    guestName: 'Devon Sterling',
    guestTitle: 'After-Hours DJ',
    avatarColor: '#10B981',
    avatarInitials: 'DS',
    cravingText: 'LED Cube / Tabletop hookah with Sweet Candy + Fruity clouds ("Candy Cloud" or similar).',
    pipeStyle: 'compact-led',
    pipeStyleLabel: 'Compact LED Cube',
    preferPhunnel: true,
    bowlLabel: 'Phunnel / Vortex Bowl',
    requiredFlavourTags: ['sweet-candy', 'fruity'],
    flavourLabel: 'Sweet Candy + Fruity Mix',
    heatTarget: 'low',
    heatLabel: 'Smooth Low-Medium Heat',
    preferIceOrMintVase: true,
    baseTip: 46,
    patienceSeconds: 195,
  },
  {
    guestName: 'Nadia Karim',
    guestTitle: 'Midnight Rooftop Host',
    avatarColor: '#F43F5E',
    avatarInitials: 'NK',
    cravingText: 'German steel or Russian stem pouring sub-zero "Arctic Melon" clouds over ice.',
    pipeStyle: 'german-steel',
    pipeStyleLabel: 'German Precision Steel',
    preferPhunnel: true,
    bowlLabel: 'Phunnel Bowl',
    requiredSecretMixId: 'arctic-melon',
    requiredFlavourTags: ['dark-leaf', 'fruity', 'icy-mint'],
    flavourLabel: 'Arctic Melon (Supernova + Watermelon Lit)',
    heatTarget: 'medium',
    heatLabel: 'Controlled Medium Heat',
    preferIceOrMintVase: true,
    baseTip: 62,
    patienceSeconds: 210,
  },
];

export function generateVipOrder(index: number): import('../types/hookah').VipOrderTicket {
  const tpl = VIP_GUEST_TEMPLATES[index % VIP_GUEST_TEMPLATES.length];
  return {
    ...tpl,
    id: `vip-${Date.now()}-${index}`,
  };
}

export function getOrderCriteriaStatus(
  session: import('../types/hookah').HookahSessionState,
  order: import('../types/hookah').VipOrderTicket
) {
  const hookahSpec = HOOKAHS.find((h) => h.id === session.selectedHookahId) ?? HOOKAHS[0];
  const bowlSpec = BOWLS.find((b) => b.id === session.selectedBowlId) ?? BOWLS[0];

  const pipeMatch = getHookahStyleCategory(session.selectedHookahId) === order.pipeStyle;

  const bowlMatch =
    order.preferPhunnel === null
      ? hookahSpec.bestBowlIds.includes(session.selectedBowlId)
      : bowlSpec.isPhunnel === order.preferPhunnel;

  const secret = detectSecretMix(session.selectedFlavours);
  const allTags = new Set(session.selectedFlavours.flatMap((id) => getFlavourTags(id)));
  const flavourMatch = order.requiredSecretMixId
    ? secret?.id === order.requiredSecretMixId
    : order.requiredFlavourTags.every((t) => allTags.has(t));

  const sweetSpot = computeSweetSpotRange(session.selectedFlavours, session.selectedCoalTypeId);
  const inSweetSpot = session.bowlHeat >= sweetSpot.min - 6 && session.bowlHeat <= sweetSpot.max + 6;
  const heatMatch =
    order.heatTarget === 'high'
      ? session.bowlHeat >= 158 && session.bowlHeat <= 215
      : order.heatTarget === 'low'
      ? session.bowlHeat >= 125 && session.bowlHeat <= 178
      : inSweetSpot;

  const vaseMatch = !order.preferIceOrMintVase || session.iceCubesAdded || session.mintLemonAdded || session.ledPuckColor !== 'none';

  return {
    pipeMatch,
    bowlMatch,
    flavourMatch,
    heatMatch,
    vaseMatch,
    sweetSpot,
  };
}

export function evaluateVipOrder(
  session: import('../types/hookah').HookahSessionState,
  order: import('../types/hookah').VipOrderTicket,
  patienceRatio: number
): import('../types/hookah').OrderEvaluationResult {
  const status = getOrderCriteriaStatus(session, order);
  let score = 0;
  if (status.pipeMatch) score += 1;
  if (status.bowlMatch) score += 1;
  if (status.flavourMatch) score += 1.5;
  if (status.heatMatch) score += 1;
  if (status.vaseMatch) score += 0.5;

  const stars = Math.max(1, Math.min(5, Math.round(score)));
  const patienceBonus = patienceRatio > 0.35 ? Math.round(order.baseTip * 0.25) : 0;
  const oRingBonus = Math.min(18, session.oRingCount * 3);
  const puffBonus = Math.min(12, session.sessionPuffs * 2);
  const totalTip = Math.round(order.baseTip * (0.4 + stars * 0.2)) + patienceBonus + oRingBonus + puffBonus;
  const xpEarned = stars * 35 + (status.flavourMatch ? 25 : 0) + oRingBonus;

  const quotes: Record<number, string> = {
    5: 'Absolute perfection — smooth draw, spotless heat, and unforgettable clouds.',
    4: 'Delicious session! Great heat balance and lovely presentation.',
    3: 'Solid smoke overall, though the blend or pipe differed slightly from my request.',
    2: 'Decent pull, but the flavour or bowl heat missed what I was craving.',
    1: 'Not quite what I ordered — keep an eye on the ticket and bowl temperature next round.',
  };

  return {
    stars,
    totalTip,
    xpEarned,
    breakdown: [
      {
        label: 'Hookah Style',
        passed: status.pipeMatch,
        detail: status.pipeMatch ? order.pipeStyleLabel : `Requested ${order.pipeStyleLabel}`,
      },
      {
        label: 'Chillam Pairing',
        passed: status.bowlMatch,
        detail: status.bowlMatch ? order.bowlLabel : `Preferred ${order.bowlLabel}`,
      },
      {
        label: 'Flavour Blend',
        passed: status.flavourMatch,
        detail: status.flavourMatch ? order.flavourLabel : `Craved ${order.flavourLabel}`,
      },
      {
        label: 'Heat Control',
        passed: status.heatMatch,
        detail: `${Math.round(session.bowlHeat)}°C (${order.heatLabel})`,
      },
      {
        label: 'Vase Infusion',
        passed: status.vaseMatch,
        detail: status.vaseMatch ? 'Chilled & Infused' : 'Missing Ice/Botanicals',
      },
    ],
    guestQuote: quotes[stars],
  };
}

export const LOUNGE_ENVIRONMENTS: Array<{
  id: import('../types/hookah').LoungeEnvironmentId;
  name: string;
  short: string;
  subtitle: string;
}> = [
  {
    id: 'modern-luxury',
    name: 'Modern Luxury Lounge',
    short: 'Luxury Bar',
    subtitle: 'Smoked mirror bar, brass shelving & moody booths',
  },
  {
    id: 'arabic-majlis',
    name: 'Traditional Arabic Majlis',
    short: 'Arabic Majlis',
    subtitle: 'Carved mashrabiya arches, Persian rugs & brass sconces',
  },
  {
    id: 'city-rooftop',
    name: 'Skyline City Rooftop',
    short: 'City Rooftop',
    subtitle: 'Panoramic skyline lights, pergola festoons & glass terrace',
  },
];

export const TIME_OF_DAY_OPTIONS: Array<{
  id: import('../types/hookah').TimeOfDayId;
  label: string;
  swatch: string;
}> = [
  { id: 'night', label: 'Midnight', swatch: '#1E1B4B' },
  { id: 'sunset', label: 'Sunset', swatch: '#EA580C' },
  { id: 'sunrise', label: 'Sunrise', swatch: '#F59E0B' },
  { id: 'day', label: 'Daylight', swatch: '#60A5FA' },
];

export const WEATHER_OPTIONS: Array<{
  id: import('../types/hookah').WeatherModeId;
  label: string;
}> = [
  { id: 'clear', label: 'Clear Air' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'storm', label: 'Night Storm' },
];

export const STEM_FINISH_OPTIONS: Array<{
  id: import('../types/hookah').StemFinishId;
  label: string;
  swatch: string;
  metalness: number;
  roughness: number;
  unlockXp: number;
}> = [
  { id: 'default', label: 'Factory Original', swatch: '#A1A1AA', metalness: 0.9, roughness: 0.2, unlockXp: 0 },
  { id: 'brushed-gold', label: '24K Brushed Gold', swatch: '#EAB308', metalness: 0.95, roughness: 0.18, unlockXp: 0 },
  { id: 'obsidian-matte', label: 'Matte Obsidian', swatch: '#18181B', metalness: 0.62, roughness: 0.45, unlockXp: 0 },
  { id: 'chrome-steel', label: 'Mirror Chrome', swatch: '#E2E8F0', metalness: 0.98, roughness: 0.1, unlockXp: 100 },
  { id: 'rose-copper', label: 'Rose Copper', swatch: '#D97757', metalness: 0.94, roughness: 0.19, unlockXp: 200 },
  { id: 'emerald-anodized', label: 'Emerald Anodized', swatch: '#10B981', metalness: 0.86, roughness: 0.22, unlockXp: 350 },
];

export const HOSE_STYLE_OPTIONS: Array<{
  id: import('../types/hookah').HoseStyleId;
  label: string;
  color: string;
  sheen: string;
  roughness: number;
}> = [
  { id: 'classic-black', label: 'Soft-Touch Black', color: '#19191F', sheen: '#3F3F46', roughness: 0.76 },
  { id: 'royal-crimson', label: 'Velvet Crimson', color: '#58121B', sheen: '#9F1239', roughness: 0.82 },
  { id: 'midnight-navy', label: 'Midnight Navy', color: '#13203C', sheen: '#3B82F6', roughness: 0.74 },
  { id: 'sand-leather', label: 'Camel Leather', color: '#6B4423', sheen: '#D97706', roughness: 0.68 },
  { id: 'emerald-velvet', label: 'Emerald Velvet', color: '#0B3B2E', sheen: '#10B981', roughness: 0.84 },
  { id: 'gold-braid', label: 'Champagne Gold', color: '#785A28', sheen: '#FDE68A', roughness: 0.56 },
];

export const MOUTHPIECE_FINISH_OPTIONS: Array<{
  id: import('../types/hookah').MouthpieceFinishId;
  label: string;
  swatch: string;
}> = [
  { id: 'match-stem', label: 'Match Stem', swatch: '#94A3B8' },
  { id: 'carbon-black', label: 'Matte Carbon', swatch: '#18181B' },
  { id: 'royal-gold', label: 'Royal Gold', swatch: '#F59E0B' },
  { id: 'amber-acrylic', label: 'Amber Resin', swatch: '#EA580C' },
];

export const ACHIEVEMENTS: import('../types/hookah').AchievementSpec[] = [
  { id: 'first-cloud', title: 'First Clouds', description: 'Take your first full puff in the lounge.', rewardCash: 15, rewardXp: 30 },
  { id: 'ring-master', title: 'O-Ring Virtuoso', description: 'Achieve a 3x O-Ring streak in a session.', rewardCash: 25, rewardXp: 50 },
  { id: 'secret-alchemist', title: 'Secret Alchemist', description: 'Discover 3 secret signature shisha mixes.', rewardCash: 40, rewardXp: 80 },
  { id: 'house-sommelier', title: 'House Sommelier', description: 'Save your first custom house blend recipe.', rewardCash: 20, rewardXp: 40 },
  { id: 'vip-host', title: 'VIP Host', description: 'Serve 3 VIP Lounge Career orders.', rewardCash: 50, rewardXp: 100 },
  { id: 'rainy-rooftop', title: 'Rain on the Terrace', description: 'Puff on the City Rooftop during Soft Rain or Storm.', rewardCash: 30, rewardXp: 60 },
  { id: 'majlis-tradition', title: 'Majlis Tradition', description: 'Enjoy a session inside the Traditional Arabic Majlis.', rewardCash: 25, rewardXp: 50 },
  { id: 'heat-whisperer', title: 'Heat Whisperer', description: 'Complete 15 puffs in a single session.', rewardCash: 35, rewardXp: 70 },
];

export function getPlayerRank(xp: number): { title: string; level: number; nextLevelXp: number } {
  const tiers = [
    { minXp: 0, title: 'Apprentice Packer' },
    { minXp: 120, title: 'Lounge Artisan' },
    { minXp: 320, title: 'Heat Master' },
    { minXp: 650, title: 'Majlis Alchemist' },
    { minXp: 1100, title: 'Grand Shisha Master' },
  ];
  let level = 1;
  let title = tiers[0].title;
  let nextLevelXp = tiers[1].minXp;
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].minXp) {
      level = i + 1;
      title = tiers[i].title;
      nextLevelXp = tiers[i + 1]?.minXp ?? tiers[i].minXp + 500;
    }
  }
  return { title, level, nextLevelXp };
}

export function generateDailyChallenges(dateKey: string): import('../types/hookah').DailyChallengeItem[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const puffGoal = 6 + (seed % 5) * 2;
  const ringGoal = 3 + ((seed >> 3) % 3) * 2;
  return [
    {
      id: `daily-puffs-${dateKey}`,
      title: 'Cloud Session',
      description: `Take ${puffGoal} deep puffs in Stage 6.`,
      target: puffGoal,
      progress: 0,
      completed: false,
      rewardCash: 35,
      rewardXp: 65,
      metric: 'puffs',
    },
    {
      id: `daily-orings-${dateKey}`,
      title: 'Ring Craftsman',
      description: `Blow ${ringGoal} smoke O-Rings.`,
      target: ringGoal,
      progress: 0,
      completed: false,
      rewardCash: 40,
      rewardXp: 75,
      metric: 'orings',
    },
    {
      id: `daily-rooftop-${dateKey}`,
      title: 'Stormy Skyline',
      description: 'Take a puff on the City Rooftop while raining.',
      target: 1,
      progress: 0,
      completed: false,
      rewardCash: 45,
      rewardXp: 85,
      metric: 'rooftop-rain',
    },
  ];
}


