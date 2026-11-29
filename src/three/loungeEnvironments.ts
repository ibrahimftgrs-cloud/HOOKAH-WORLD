import * as THREE from 'three';
import {
  LoungeEnvironmentId,
  LoungeThemeId,
  TimeOfDayId,
  WeatherModeId,
} from '../types/hookah';
import {
  createMashrabiyaTexture,
  createPersianRugTexture,
  createRooftopDeckTextures,
} from './proceduralTextures';

export interface SecondaryEnvironmentsRig {
  arabicMajlisGroup: THREE.Group;
  cityRooftopGroup: THREE.Group;
  modernLuxuryExtraGroup: THREE.Group;
  rooftopSkyBackdropMat: THREE.ShaderMaterial;
  rooftopWindowMat: THREE.MeshBasicMaterial;
  rooftopGlassRainMat: THREE.ShaderMaterial;
  rooftopFestoonMat: THREE.MeshBasicMaterial;
  majlisBackglowMat: THREE.MeshBasicMaterial;
  majlisWallSconceLights: THREE.PointLight[];
  hazeSprites: Array<{
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    baseX: number;
    baseY: number;
    phase: number;
    baseOpacity: number;
  }>;
  rainLines: THREE.LineSegments;
  rainPositions: Float32Array;
  rainMaxCount: number;
  lightningLight: THREE.DirectionalLight;
  lightningFlash: number;
  nextLightningTimer: number;
  texturesToDispose: THREE.Texture[];
  setEnvironment: (env: LoungeEnvironmentId) => void;
  update: (
    dt: number,
    elapsed: number,
    env: LoungeEnvironmentId,
    theme: LoungeThemeId,
    timeOfDay: TimeOfDayId,
    weather: WeatherModeId,
    hazeDensity: number,
    effectTier: 'low' | 'medium' | 'high',
    onThunder?: () => void
  ) => void;
  dispose: () => void;
}

function freezeStatic(obj: THREE.Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

export function createSecondaryEnvironmentsRig(
  scene: THREE.Scene,
  smokeCloudTex: THREE.CanvasTexture,
  maxAniso: number,
  isLowTier: boolean,
  brassMat: THREE.MeshStandardMaterial,
  walnutMat: THREE.MeshStandardMaterial,
  matteBlackMat: THREE.MeshStandardMaterial
): SecondaryEnvironmentsRig {
  const texturesToDispose: THREE.Texture[] = [];

  // -------------------------------------------------------------------------
  // 1. Modern Luxury Lounge Extra Depth Props (VIP Velvet Booth Wings & Tables)
  // -------------------------------------------------------------------------
  const modernLuxuryExtraGroup = new THREE.Group();
  const velvetBoothMat = new THREE.MeshStandardMaterial({
    color: '#1E1624',
    roughness: 0.85,
    metalness: 0.04,
  });
  const candleGlowMat = new THREE.MeshBasicMaterial({ color: '#FBBF24' });

  [-4.95, 4.95].forEach((bx, sideIdx) => {
    const booth = new THREE.Group();
    booth.position.set(bx, -1.1, 0.75);
    booth.rotation.y = sideIdx === 0 ? 0.28 : -0.28;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 2.3), velvetBoothMat);
    seat.position.set(0, 0.25, 0);
    booth.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 2.3), velvetBoothMat);
    backrest.position.set(sideIdx === 0 ? -0.58 : 0.58, 0.56, 0);
    booth.add(backrest);

    // Side cocktail table with glowing votive candle
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18), brassMat);
    tableTop.position.set(sideIdx === 0 ? 0.95 : -0.95, 0.62, 0.35);
    booth.add(tableTop);

    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.16, 0.6, 12), matteBlackMat);
    tableLeg.position.set(sideIdx === 0 ? 0.95 : -0.95, 0.3, 0.35);
    booth.add(tableLeg);

    const votive = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 10), candleGlowMat);
    votive.position.set(sideIdx === 0 ? 0.95 : -0.95, 0.685, 0.35);
    booth.add(votive);

    booth.traverse(freezeStatic);
    freezeStatic(booth);
    modernLuxuryExtraGroup.add(booth);
  });
  scene.add(modernLuxuryExtraGroup);

  // -------------------------------------------------------------------------
  // 2. Traditional Arabic Majlis Environment
  // -------------------------------------------------------------------------
  const arabicMajlisGroup = new THREE.Group();
  arabicMajlisGroup.visible = false;

  const rugTex = createPersianRugTexture(maxAniso);
  const mashrabiyaTex = createMashrabiyaTexture(maxAniso);
  texturesToDispose.push(rugTex, mashrabiyaTex);

  // Warm Sandstone / Carved Plaster Back Wall
  const majlisWallMat = new THREE.MeshStandardMaterial({
    color: '#231610',
    roughness: 0.84,
    metalness: 0.04,
  });
  const majlisBackWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9.5), majlisWallMat);
  majlisBackWall.position.set(0, 3.25, -3.55);
  freezeStatic(majlisBackWall);
  arabicMajlisGroup.add(majlisBackWall);

  // Warm backlit amber panel behind Mashrabiya lattice arches
  const majlisBackglowMat = new THREE.MeshBasicMaterial({
    color: '#D97706',
    transparent: true,
    opacity: 0.38,
  });
  const mashrabiyaMat = new THREE.MeshStandardMaterial({
    map: mashrabiyaTex,
    roughness: 0.52,
    metalness: 0.32,
  });

  const archBayXs = [-3.2, 0, 3.2];
  archBayXs.forEach((ax) => {
    const glowBacking = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 3.65), majlisBackglowMat);
    glowBacking.position.set(ax, 2.45, -3.48);
    freezeStatic(glowBacking);
    arabicMajlisGroup.add(glowBacking);

    const lattice = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 3.55), mashrabiyaMat);
    lattice.position.set(ax, 2.45, -3.43);
    freezeStatic(lattice);
    arabicMajlisGroup.add(lattice);

    // Carved Cedar Columns & Pointed Moorish Arch Frame
    const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.7, 14), walnutMat);
    colL.position.set(ax - 1.18, 2.05, -3.34);
    const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.7, 14), walnutMat);
    colR.position.set(ax + 1.18, 2.05, -3.34);
    const archCurve = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.08, 10, 32, Math.PI),
      brassMat
    );
    archCurve.position.set(ax, 3.65, -3.34);
    freezeStatic(colL);
    freezeStatic(colR);
    freezeStatic(archCurve);
    arabicMajlisGroup.add(colL, colR, archCurve);
  });

  // Persian Woven Carpet on Floor & Velvet Prep Runner
  const persianRugMat = new THREE.MeshStandardMaterial({
    map: rugTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  const majlisFloorRug = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 9.5), persianRugMat);
  majlisFloorRug.rotation.x = -Math.PI / 2;
  majlisFloorRug.position.set(0, -1.08, 0.25);
  freezeStatic(majlisFloorRug);
  arabicMajlisGroup.add(majlisFloorRug);

  // Plush Crimson & Gold Velvet Majlis Bolsters / Floor Seating on Both Sides
  const crimsonVelvetMat = new THREE.MeshStandardMaterial({
    color: '#6D141B',
    roughness: 0.88,
    metalness: 0.03,
  });
  const goldBrocadeMat = new THREE.MeshStandardMaterial({
    color: '#B47B2B',
    roughness: 0.45,
    metalness: 0.42,
  });

  [-4.7, 4.7].forEach((mx, side) => {
    const sofa = new THREE.Group();
    sofa.position.set(mx, -1.08, 0.45);
    sofa.rotation.y = side === 0 ? 0.35 : -0.35;

    const cushionBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.38, 3.2), crimsonVelvetMat);
    cushionBase.position.y = 0.19;
    sofa.add(cushionBase);

    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 2.9, 12),
      goldBrocadeMat
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(side === 0 ? -0.58 : 0.58, 0.5, 0);
    sofa.add(bolster);

    // Ornate Brass Mabkhara Incense Burner on Majlis Side Table
    const sideTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.48, 12), walnutMat);
    sideTbl.position.set(side === 0 ? 1.05 : -1.05, 0.24, 0.65);
    sofa.add(sideTbl);

    const trayTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.03, 18), brassMat);
    trayTop.position.set(side === 0 ? 1.05 : -1.05, 0.49, 0.65);
    sofa.add(trayTop);

    const mabkhara = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.18, 10), brassMat);
    mabkhara.position.set(side === 0 ? 1.05 : -1.05, 0.59, 0.65);
    sofa.add(mabkhara);

    sofa.traverse(freezeStatic);
    freezeStatic(sofa);
    arabicMajlisGroup.add(sofa);
  });

  // Brass Wall Sconces with warm PointLight (single shared warm bounce for fast FPS)
  const majlisWallSconceLights: THREE.PointLight[] = [];
  [-1.6, 1.6].forEach((sx) => {
    const sconce = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 8), brassMat);
    sconce.position.set(sx, 2.65, -3.28);
    sconce.rotation.x = Math.PI;
    freezeStatic(sconce);
    arabicMajlisGroup.add(sconce);
  });
  const majlisCenterLight = new THREE.PointLight('#F59E0B', 1.75, 8.5);
  majlisCenterLight.position.set(0, 2.85, -2.5);
  arabicMajlisGroup.add(majlisCenterLight);
  majlisWallSconceLights.push(majlisCenterLight);

  scene.add(arabicMajlisGroup);

  // -------------------------------------------------------------------------
  // 3. Open-Air City Skyline Rooftop Environment
  // -------------------------------------------------------------------------
  const cityRooftopGroup = new THREE.Group();
  cityRooftopGroup.visible = false;

  // Sky Gradient Dome Backdrop Shader (adapts dynamically to Night / Sunset / Sunrise / Day!)
  const rooftopSkyBackdropMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#050816') },
      uMidColor: { value: new THREE.Color('#131A36') },
      uHorizonColor: { value: new THREE.Color('#272343') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.45, 0.68, h));
        col = mix(col, uTopColor, smoothstep(0.68, 0.96, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 16), rooftopSkyBackdropMat);
  freezeStatic(skyDome);
  cityRooftopGroup.add(skyDome);

  // Rooftop Timber Deck Floor
  const deckTex = createRooftopDeckTextures(maxAniso);
  texturesToDispose.push(deckTex.map, deckTex.bumpMap);
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex.map,
    bumpMap: deckTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.62,
    metalness: 0.06,
  });
  const rooftopDeck = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), deckMat);
  rooftopDeck.rotation.x = -Math.PI / 2;
  rooftopDeck.position.set(0, -1.09, 0.2);
  freezeStatic(rooftopDeck);
  cityRooftopGroup.add(rooftopDeck);

  // Distant City Skyline Skyscrapers (InstancedMesh) + Lit Windows (InstancedMesh)
  const buildingCount = 26;
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({
    color: '#0D111C',
    roughness: 0.72,
    metalness: 0.28,
  });
  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, buildingCount);
  const rooftopWindowMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
  const winGeo = new THREE.PlaneGeometry(0.11, 0.14);
  const maxWindows = 190;
  const winInst = new THREE.InstancedMesh(winGeo, rooftopWindowMat, maxWindows);

  const dummy = new THREE.Object3D();
  let winIdx = 0;
  for (let i = 0; i < buildingCount; i++) {
    const t = i / (buildingCount - 1);
    const bx = THREE.MathUtils.lerp(-14.5, 14.5, t) + ((i % 3) - 1) * 0.25;
    const bz = -7.8 - (i % 4) * 1.45;
    const bw = 0.85 + (i % 5) * 0.26;
    const bh = 3.2 + ((i * 37) % 11) * 0.55;
    dummy.position.set(bx, bh * 0.5 - 1.1, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(bw, bh, bw * 0.9);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(i, dummy.matrix);

    // Populate glowing facade windows on front face
    const rows = Math.min(4, Math.floor(bh / 1.1));
    const cols = 2;
    for (let r = 0; r < rows && winIdx < maxWindows; r++) {
      for (let c = 0; c < cols && winIdx < maxWindows; c++) {
        if ((i + r + c) % 3 === 0) continue;
        dummy.position.set(
          bx + (c - 0.5) * bw * 0.36,
          0.6 + r * 0.85,
          bz + bw * 0.455
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        winInst.setMatrixAt(winIdx++, dummy.matrix);
      }
    }
  }
  winInst.count = winIdx;
  bldgInst.instanceMatrix.needsUpdate = true;
  winInst.instanceMatrix.needsUpdate = true;
  freezeStatic(bldgInst);
  freezeStatic(winInst);
  cityRooftopGroup.add(bldgInst, winInst);

  // Tempered Glass Windscreen Balustrade with Custom GLSL Procedural Raindrops-on-Glass Shader
  const rooftopGlassRainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uRainIntensity: { value: 0 },
      uTint: { value: new THREE.Color('#7DD3FC') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRainIntensity;
      uniform vec3 uTint;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        // Subtle architectural tinted glass base
        float edgeGlow = smoothstep(0.92, 1.0, vUv.y) * 0.16;
        vec3 baseCol = uTint * (0.28 + edgeGlow);
        float alpha = 0.16 + edgeGlow * 0.5;

        if (uRainIntensity > 0.01) {
          vec2 uv = vUv * vec2(18.0, 5.5);
          vec2 id = floor(uv);
          vec2 gv = fract(uv) - 0.5;
          float n = hash21(id);
          float t = uTime * (1.2 + n * 1.4) + n * 6.28;
          float dropY = fract(t * 0.32) - 0.5;
          float wobbleX = sin(t * 2.0 + id.y) * 0.16;
          vec2 dropPos = vec2(wobbleX, -dropY);
          float d = length((gv - dropPos) * vec2(1.0, 0.55));
          float dropMask = smoothstep(0.16, 0.03, d);
          float trail = smoothstep(0.08, 0.01, abs(gv.x - wobbleX)) * smoothstep(dropPos.y, dropPos.y + 0.42, gv.y) * smoothstep(dropPos.y + 0.45, dropPos.y, gv.y);
          float streak = max(dropMask, trail * 0.55) * uRainIntensity;
          baseCol += vec3(0.75, 0.88, 1.0) * streak * 0.95;
          alpha += streak * 0.34;
        }

        gl_FragColor = vec4(baseCol, clamp(alpha, 0.0, 0.72));
      }
    `,
  });

  const balustradeGlass = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 2.2), rooftopGlassRainMat);
  balustradeGlass.position.set(0, 1.55, -3.45);
  freezeStatic(balustradeGlass);
  cityRooftopGroup.add(balustradeGlass);

  // Balustrade Steel Posts & Top Brass Handrail
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.06, 0.08), brassMat);
  railBar.position.set(0, 2.66, -3.45);
  freezeStatic(railBar);
  cityRooftopGroup.add(railBar);

  [-6.8, -3.4, 0, 3.4, 6.8].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.75, 0.07), matteBlackMat);
    post.position.set(px, 1.28, -3.45);
    freezeStatic(post);
    cityRooftopGroup.add(post);
  });

  // Overhead Timber & Steel Pergola Beams + Festoon Bulb String Lights (InstancedMesh)
  [-2.6, -0.8, 1.0].forEach((pz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.12, 0.14), walnutMat);
    beam.position.set(0, 4.55, pz);
    freezeStatic(beam);
    cityRooftopGroup.add(beam);
  });

  const rooftopFestoonMat = new THREE.MeshBasicMaterial({ color: '#FBBF24' });
  const bulbCount = 24;
  const bulbInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.048, 8, 8),
    rooftopFestoonMat,
    bulbCount
  );
  for (let b = 0; b < bulbCount; b++) {
    const bx = -5.5 + (b / (bulbCount - 1)) * 11.0;
    const row = b % 2 === 0 ? -2.2 : -1.0;
    const sag = Math.sin((b / (bulbCount - 1)) * Math.PI) * 0.25;
    dummy.position.set(bx, 4.46 - sag, row);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(b, dummy.matrix);
  }
  bulbInst.instanceMatrix.needsUpdate = true;
  freezeStatic(bulbInst);
  cityRooftopGroup.add(bulbInst);

  scene.add(cityRooftopGroup);

  // -------------------------------------------------------------------------
  // 4. Phase 5: Volumetric Room Haze Planes & Pooled Falling Rain Streaks
  // -------------------------------------------------------------------------
  const hazeSprites: SecondaryEnvironmentsRig['hazeSprites'] = [];
  const hazeCount = isLowTier ? 2 : 3;
  for (let i = 0; i < hazeCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeCloudTex,
      color: '#CBD5E1',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const bx = -2.6 + (i / (hazeCount - 1)) * 5.2;
    const by = 2.05 + (i % 2) * 0.55;
    sprite.position.set(bx, by, -1.85 - (i % 2) * 0.7);
    const sc = 2.6 + (i % 2) * 0.65;
    sprite.scale.set(sc * 1.35, sc * 0.78, 1);
    sprite.visible = false;
    scene.add(sprite);
    hazeSprites.push({
      sprite,
      mat,
      baseX: bx,
      baseY: by,
      phase: i * 1.65,
      baseOpacity: 0.055 + (i % 2) * 0.015,
    });
  }

  // Falling Rain Streaks (single LineSegments draw call)
  const rainMaxCount = isLowTier ? 140 : 280;
  const rainPositions = new Float32Array(rainMaxCount * 6);
  for (let i = 0; i < rainMaxCount; i++) {
    const rx = (Math.random() - 0.5) * 16;
    const ry = Math.random() * 7;
    const rz = -2.4 - Math.random() * 5.2;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.04;
    rainPositions[i * 6 + 4] = ry + 0.34;
    rainPositions[i * 6 + 5] = rz;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#BAE6FD',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  const lightningLight = new THREE.DirectionalLight('#E0F2FE', 0);
  lightningLight.position.set(-3, 7, -5);
  lightningLight.visible = false;
  scene.add(lightningLight);

  let lastSkyTime: TimeOfDayId | null = null;

  const rig: SecondaryEnvironmentsRig = {
    arabicMajlisGroup,
    cityRooftopGroup,
    modernLuxuryExtraGroup,
    rooftopSkyBackdropMat,
    rooftopWindowMat,
    rooftopGlassRainMat,
    rooftopFestoonMat,
    majlisBackglowMat,
    majlisWallSconceLights,
    hazeSprites,
    rainLines,
    rainPositions,
    rainMaxCount,
    lightningLight,
    lightningFlash: 0,
    nextLightningTimer: 4.5,
    texturesToDispose,

    setEnvironment(env: LoungeEnvironmentId) {
      modernLuxuryExtraGroup.visible = env === 'modern-luxury';
      arabicMajlisGroup.visible = env === 'arabic-majlis';
      cityRooftopGroup.visible = env === 'city-rooftop';
    },

    update(
      dt: number,
      elapsed: number,
      env: LoungeEnvironmentId,
      _theme: LoungeThemeId,
      timeOfDay: TimeOfDayId,
      weather: WeatherModeId,
      hazeDensity: number,
      effectTier: 'low' | 'medium' | 'high',
      onThunder?: () => void
    ) {
      // Sky Dome Colors for City Rooftop across TimeOfDay (dirty-checked)
      if (env === 'city-rooftop') {
        if (lastSkyTime !== timeOfDay) {
          lastSkyTime = timeOfDay;
          const u = rooftopSkyBackdropMat.uniforms;
          if (timeOfDay === 'sunset') {
            u.uTopColor.value.set('#1E1B4B');
            u.uMidColor.value.set('#7C2D12');
            u.uHorizonColor.value.set('#EA580C');
            rooftopWindowMat.color.set('#FDE68A');
          } else if (timeOfDay === 'sunrise') {
            u.uTopColor.value.set('#1E3A8A');
            u.uMidColor.value.set('#9D174D');
            u.uHorizonColor.value.set('#FBBF24');
            rooftopWindowMat.color.set('#FEF3C7');
          } else if (timeOfDay === 'day') {
            u.uTopColor.value.set('#1D4ED8');
            u.uMidColor.value.set('#3B82F6');
            u.uHorizonColor.value.set('#93C5FD');
            rooftopWindowMat.color.set('#BAE6FD');
          } else {
            u.uTopColor.value.set('#030612');
            u.uMidColor.value.set('#0E1630');
            u.uHorizonColor.value.set('#1F1D3A');
            rooftopWindowMat.color.set('#FDE68A');
          }
        }

        rooftopGlassRainMat.uniforms.uTime.value = elapsed;
        rooftopGlassRainMat.uniforms.uRainIntensity.value =
          weather === 'storm' ? 1.0 : weather === 'rain' ? 0.72 : 0.0;
      }

      // Volumetric Room Haze planes (disabled cleanly in low tier or low density)
      const hazeFrac = effectTier === 'low' ? 0 : THREE.MathUtils.clamp(hazeDensity / 100, 0, 1);
      for (let i = 0; i < hazeSprites.length; i++) {
        const hs = hazeSprites[i];
        if (hazeFrac <= 0.04) {
          if (hs.sprite.visible) hs.sprite.visible = false;
          continue;
        }
        hs.sprite.visible = true;
        hs.sprite.position.x = hs.baseX + Math.sin(elapsed * 0.25 + hs.phase) * 0.4;
        hs.sprite.position.y = hs.baseY + Math.cos(elapsed * 0.2 + hs.phase) * 0.14;
        hs.mat.opacity = hs.baseOpacity * hazeFrac * (0.75 + Math.sin(elapsed * 0.4 + hs.phase) * 0.25);
      }

      // Rain & Storm Animation
      const activeRain = weather !== 'clear';
      rainLines.visible = activeRain;
      if (activeRain) {
        const countScale = effectTier === 'low' ? 0.45 : effectTier === 'medium' ? 0.72 : 1.0;
        const activeCount = Math.floor(
          rainMaxCount * (weather === 'storm' ? 1.0 : 0.6) * countScale
        );
        rainGeo.setDrawRange(0, activeCount * 2);
        const speed = weather === 'storm' ? 12.5 : 8.5;
        const slant = weather === 'storm' ? -1.4 : -0.5;
        const streakLen = weather === 'storm' ? 0.46 : 0.32;

        for (let i = 0; i < activeCount; i++) {
          const idx = i * 6;
          rainPositions[idx] += slant * dt;
          rainPositions[idx + 1] -= speed * dt;
          if (rainPositions[idx + 1] < -1.1) {
            rainPositions[idx] = (Math.random() - 0.5) * 16;
            rainPositions[idx + 1] = 5.6 + Math.random() * 1.4;
          }
          rainPositions[idx + 3] = rainPositions[idx] - slant * 0.035;
          rainPositions[idx + 4] = rainPositions[idx + 1] + streakLen;
          rainPositions[idx + 5] = rainPositions[idx + 2];
        }
        (rainGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

        if (weather === 'storm') {
          rig.nextLightningTimer -= dt;
          if (rig.nextLightningTimer <= 0) {
            rig.lightningFlash = 2.4;
            rig.nextLightningTimer = 5.5 + Math.random() * 7.5;
            onThunder?.();
          }
        }
      }

      if (rig.lightningFlash > 0.01) {
        rig.lightningFlash = THREE.MathUtils.damp(rig.lightningFlash, 0, 8.5, dt);
        lightningLight.visible = true;
        lightningLight.intensity = rig.lightningFlash;
      } else if (lightningLight.visible) {
        lightningLight.intensity = 0;
        lightningLight.visible = false;
      }
    },

    dispose() {
      texturesToDispose.forEach((t) => t.dispose());
      texturesToDispose.length = 0;
    },
  };

  return rig;
}
