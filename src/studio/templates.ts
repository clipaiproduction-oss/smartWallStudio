import * as THREE from 'three';
import type {
  ActiveSceneContext,
  FloorStyle,
  MaterialFinish,
  TemplateId,
  TemplateMetadata,
} from './types';
import type { StudioTexturePack } from './textures';
import { applyFloorStyle, createMaterialForFinish } from './materials';
import {
  buildAccentChair,
  buildAreaRug,
  buildArtFrame,
  buildBookshelf,
  buildCoffeeTable,
  buildFloorLamp,
  buildOlivePlant,
  buildOttoman,
  buildSideTable,
  buildSofa3Seat,
  createRoundedBox,
  registerFurniture,
  resetFurnitureIdCounter,
} from './furnitureFactory';

const STANDARD_CAMERAS = [
  { id: 'overview', label: 'المخطط', position: [10.8, 11.5, 14.0] as [number, number, number], target: [-2.0, 0.8, 2.0] as [number, number, number], showRoof: false },
  { id: 'living', label: 'المعيشة', position: [4.6, 2.25, 3.3] as [number, number, number], target: [-1.0, 1.35, -1.2] as [number, number, number], showRoof: true },
  { id: 'dining', label: 'المطبخ', position: [-2.2, 3.1, 4.8] as [number, number, number], target: [-6.5, 1.0, -0.2] as [number, number, number], showRoof: false },
  { id: 'bedroom', label: 'النوم', position: [3.8, 2.8, 8.8] as [number, number, number], target: [-0.5, 1.0, 5.5] as [number, number, number], showRoof: false },
  { id: 'bath', label: 'الحمام', position: [-5.2, 3.2, 9.8] as [number, number, number], target: [-6.8, 1.0, 6.5] as [number, number, number], showRoof: false },
];

const STUDIO_CAMERAS = [
  { id: 'overview', label: 'المخطط', position: [8.8, 9.8, 10.6] as [number, number, number], target: [-1.5, 0.8, 1.2] as [number, number, number], showRoof: false },
  { id: 'living', label: 'المعيشة', position: [3.8, 2.1, 3.6] as [number, number, number], target: [-1.2, 1.1, -0.8] as [number, number, number], showRoof: true },
  { id: 'dining', label: 'المطبخ', position: [-1.8, 2.6, 4.2] as [number, number, number], target: [-5.2, 1.0, -0.8] as [number, number, number], showRoof: false },
  { id: 'bedroom', label: 'ركن النوم', position: [3.2, 2.5, 6.4] as [number, number, number], target: [-0.2, 0.9, 3.5] as [number, number, number], showRoof: false },
  { id: 'bath', label: 'الحمام', position: [-3.4, 2.8, 7.2] as [number, number, number], target: [-5.2, 1.0, 4.2] as [number, number, number], showRoof: false },
];

export const TEMPLATES: TemplateMetadata[] = [
  {
    id: 'warm_modern',
    nameAr: 'المودرن الدافئ',
    nameEn: 'Warm Modern Villa',
    styleTag: 'Open-Plan Villa',
    description: 'فيلا مفتوحة بتجاليد خشب الجوز، إضاءة LED مخفية، وأثاث بوكليه كريمي دافئ.',
    palette: ['#45352e', '#f4efe8', '#d49a4c'],
    defaultFloor: 'walnut',
    defaultWallHex: '#45352e',
    defaultMood: 'golden',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'neoclassic',
    nameAr: 'النيوكلاسيك الفاخر',
    nameEn: 'Modern Neoclassic',
    styleTag: 'Boiserie & Brass',
    description: 'بانوهات جدارية كلاسيكية (Boiserie)، ثريا كريستال، ولمسات ذهبية مصقولة.',
    palette: ['#efe8dc', '#c9a65b', '#6d6259'],
    defaultFloor: 'marble_light',
    defaultWallHex: '#efe8dc',
    defaultMood: 'daylight',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'chic_boho',
    nameAr: 'البوهيمي العصري',
    nameEn: 'Chic Boho',
    styleTag: 'Natural & Earthy',
    description: 'خشب بلوط فاتح، نباتات داخلية كثيفة، وسجاد منسوج بلمسات التيراكوتا الدافئة.',
    palette: ['#d9cfc1', '#b56345', '#566343'],
    defaultFloor: 'oak',
    defaultWallHex: '#dfd5c7',
    defaultMood: 'golden',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'industrial_loft',
    nameAr: 'الطراز الصناعي',
    nameEn: 'Industrial Loft',
    styleTag: 'Brick & Steel',
    description: 'جدران طوب أحمر مكشوفة، أرضيات خرسانية، جسور فولاذ سوداء، ونوافذ مصنع واسعة.',
    palette: ['#7e3f32', '#262322', '#b58b63'],
    defaultFloor: 'concrete',
    defaultWallHex: '#7e3f32',
    defaultMood: 'daylight',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'japandi',
    nameAr: 'المينيماليست الياباني',
    nameEn: 'Japandi Minimalist',
    styleTag: 'Zen & Shoji',
    description: 'أثاث منخفض الارتفاع، فواصل شوجي اليابانية الخشبية، وإضاءة هادئة متوازنة.',
    palette: ['#d6cec2', '#bfa07a', '#3e4a3d'],
    defaultFloor: 'oak',
    defaultWallHex: '#e2dbd0',
    defaultMood: 'daylight',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'scandinavian',
    nameAr: 'السكندنافي المشرق',
    nameEn: 'Bright Scandinavian',
    styleTag: 'Nordic Daylight',
    description: 'جدران بيضاء نقية، خشب بتولا أشقر، وأقمشة باستيل مريحة مع ضوء نهاري ساطع.',
    palette: ['#f4f4f2', '#9ba898', '#c4a682'],
    defaultFloor: 'oak',
    defaultWallHex: '#f4f4f2',
    defaultMood: 'daylight',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'art_deco',
    nameAr: 'آرت ديكو الفاخر',
    nameEn: 'Art Deco Glam',
    styleTag: 'Emerald & Gold',
    description: 'مخمل زمردي وكحلي عميق، تطعيمات نحاسية هندسية، ورخام أسود بعروق ذهبية.',
    palette: ['#1e5245', '#d4af37', '#1a1b1f'],
    defaultFloor: 'marble_dark',
    defaultWallHex: '#1b262c',
    defaultMood: 'night',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'modern_coastal',
    nameAr: 'الساحلي الحديث',
    nameEn: 'Modern Coastal',
    styleTag: 'Breezy & Sunlit',
    description: 'خشب أبيض مغسول، درجات الأزرق المحيطي، وستائر كتان شفافة مشمسة.',
    palette: ['#f3f1ed', '#6e94aa', '#d9ceb8'],
    defaultFloor: 'whitewash',
    defaultWallHex: '#f2f0ec',
    defaultMood: 'daylight',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'dark_luxury',
    nameAr: 'الفخامة الداكنة',
    nameEn: 'Dark Luxury Moody',
    styleTag: 'Nero & Walnut',
    description: 'رخام نيرو ماركينا أسود، شرائح جوز مضاءة، وإضاءات كوف عنبرية درامية.',
    palette: ['#181718', '#4b3629', '#e59f4a'],
    defaultFloor: 'marble_dark',
    defaultWallHex: '#222021',
    defaultMood: 'night',
    cameraPresets: STANDARD_CAMERAS,
  },
  {
    id: 'compact_studio',
    nameAr: 'الاستوديو الذكي',
    nameEn: 'Smart Compact Studio',
    styleTag: 'Modular Urban',
    description: 'شقة ذكية متعددة الوظائف بفواصل خشبية متحركة وتوزيع معماري موفر للمساحة.',
    palette: ['#d9cfc1', '#364966', '#4b3629'],
    defaultFloor: 'oak',
    defaultWallHex: '#dfd7cc',
    defaultMood: 'golden',
    cameraPresets: STUDIO_CAMERAS,
  },
];

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    }
  });
  while (root.children.length > 0) {
    root.remove(root.children[0]);
  }
}

function addLedStrip(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colorHex: number,
  isAccent: boolean,
  parent: THREE.Object3D,
  ctx: ActiveSceneContext
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  if (isAccent) {
    ctx.accentStripMeshes.push(mesh);
  } else {
    ctx.warmStripMeshes.push(mesh);
  }
  return mesh;
}

function createWoodSlatsPanel(
  startX: number,
  width: number,
  count: number,
  mat: THREE.Material,
  parent: THREE.Object3D,
  z = -3.02
): void {
  const slatW = (width / count) * 0.58;
  const step = width / count;
  for (let i = 0; i < count; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(slatW, 4.9, 0.08), mat);
    slat.position.set(startX + i * step, 2.45, z);
    slat.castShadow = true;
    slat.receiveShadow = true;
    parent.add(slat);
  }
}

function createBoiserieMoldings(
  wallZ: number,
  moldingMat: THREE.Material,
  parent: THREE.Object3D
): void {
  const centers = [-5.8, -1.4, 2.6];
  centers.forEach((cx) => {
    const frameW = 2.6;
    const frameH = 3.2;
    const cy = 2.55;
    const barThick = 0.06;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, barThick, 0.05), moldingMat);
    topBar.position.set(cx, cy + frameH / 2, wallZ);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, barThick, 0.05), moldingMat);
    botBar.position.set(cx, cy - frameH / 2, wallZ);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, frameH, 0.05), moldingMat);
    leftBar.position.set(cx - frameW / 2, cy, wallZ);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, frameH, 0.05), moldingMat);
    rightBar.position.set(cx + frameW / 2, cy, wallZ);
    parent.add(topBar, botBar, leftBar, rightBar);
  });
}

function createShojiScreen(
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  frameMat: THREE.Material,
  paperMat: THREE.Material,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const paper = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, height - 0.08, 0.02), paperMat);
  g.add(paper);

  for (let i = 0; i <= 4; i++) {
    const vx = -width / 2 + (i * width) / 4;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, height, 0.045), frameMat);
    bar.position.x = vx;
    g.add(bar);
  }
  for (let j = 0; j <= 5; j++) {
    const hy = -height / 2 + (j * height) / 5;
    const hbar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, 0.045), frameMat);
    hbar.position.y = hy;
    g.add(hbar);
  }
  parent.add(g);
}

function createChandelier(
  x: number,
  y: number,
  z: number,
  style: 'organic' | 'crystal' | 'industrial' | 'lantern' | 'deco',
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 1.35, 8),
    new THREE.MeshBasicMaterial({ color: '#1a1a1a' })
  );
  cord.position.y = 0.68;
  g.add(cord);

  if (style === 'crystal' || style === 'deco') {
    const ringMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', metalness: 0.92, roughness: 0.18 });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#fffaf0',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
    });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.03, 12, 36), ringMat);
    ring1.rotation.x = Math.PI / 2;
    g.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 12, 28), ringMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = -0.25;
    g.add(ring2);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), crystalMat);
      drop.scale.set(0.7, 2.2, 0.7);
      drop.position.set(Math.cos(a) * 0.68, -0.14, Math.sin(a) * 0.68);
      g.add(drop);
    }
  } else if (style === 'industrial') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#222222', metalness: 0.75, roughness: 0.35 });
    const dome = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.38, 24, 1, true), steelMat);
    dome.material.side = THREE.DoubleSide;
    g.add(dome);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#ffd999' })
    );
    bulb.position.y = -0.12;
    g.add(bulb);
  } else if (style === 'lantern') {
    const paperMat = new THREE.MeshStandardMaterial({
      color: '#fbf3e6',
      emissive: '#ffbd69',
      emissiveIntensity: 0.35,
      roughness: 0.85,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 18), paperMat);
    sphere.scale.y = 0.72;
    g.add(sphere);
  } else {
    // Organic Petal Shade from reference
    const shadeGeo = new THREE.CylinderGeometry(0.15, 0.95, 0.22, 48, 4, true);
    const posAttr = shadeGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const angle = Math.atan2(vz, vx);
      const radius = Math.sqrt(vx * vx + vz * vz);
      posAttr.setY(i, posAttr.getY(i) + Math.sin(angle * 7) * 0.045 * radius);
    }
    shadeGeo.computeVertexNormals();
    const shade = new THREE.Mesh(
      shadeGeo,
      new THREE.MeshStandardMaterial({ color: '#fbf8f3', roughness: 0.6, side: THREE.DoubleSide })
    );
    shade.castShadow = true;
    g.add(shade);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshBasicMaterial({ color: '#fff3d6' })
    );
    bulb.position.y = -0.08;
    g.add(bulb);
  }

  parent.add(g);
}

// ---------- SHARED OPEN-PLAN HOME BUILDER (PARAMETERIZED FOR 9 FULL-SCALE TEMPLATES + COMPACT STUDIO) ----------

interface StyleProfile {
  wallMain: string;
  wallSecondary: string;
  woodColor: string;
  cabinetColor: string;
  sofaColor: string;
  sofaFinish: MaterialFinish;
  accentColor: string;
  accentFinish: MaterialFinish;
  pillowColors: [string, string, string];
  rugColor: string;
  tableColor: string;
  tableFinish: MaterialFinish;
  floorStyle: FloorStyle;
  artVariant: 'abstract' | 'geometric' | 'botanical';
  chandelier: 'organic' | 'crystal' | 'industrial' | 'lantern' | 'deco';
  hasBrickBackWall?: boolean;
  hasBoiserie?: boolean;
  hasShoji?: boolean;
  hasSteelBeams?: boolean;
  hasBrassInlays?: boolean;
  hasWoodSlats?: boolean;
  extraPlants?: boolean;
  isCompactStudio?: boolean;
}

const STYLE_PROFILES: Record<TemplateId, StyleProfile> = {
  warm_modern: {
    wallMain: '#45352e',
    wallSecondary: '#d9cfc1',
    woodColor: '#523b2e',
    cabinetColor: '#4b3629',
    sofaColor: '#f4efe8',
    sofaFinish: 'fabric',
    accentColor: '#f4efe8',
    accentFinish: 'fabric',
    pillowColors: ['#364966', '#566343', '#b59272'],
    rugColor: '#cfc3b4',
    tableColor: '#4b3629',
    tableFinish: 'wood',
    floorStyle: 'walnut',
    artVariant: 'abstract',
    chandelier: 'organic',
    hasWoodSlats: true,
  },
  neoclassic: {
    wallMain: '#efe8dc',
    wallSecondary: '#e6ded0',
    woodColor: '#c9b8a3',
    cabinetColor: '#d9cfc0',
    sofaColor: '#f5f1ea',
    sofaFinish: 'velvet',
    accentColor: '#364966',
    accentFinish: 'velvet',
    pillowColors: ['#c9a65b', '#364966', '#e6ded0'],
    rugColor: '#e6dfd4',
    tableColor: '#f4f0e8',
    tableFinish: 'marble',
    floorStyle: 'marble_light',
    artVariant: 'abstract',
    chandelier: 'crystal',
    hasBoiserie: true,
  },
  chic_boho: {
    wallMain: '#dfd5c7',
    wallSecondary: '#ece4d7',
    woodColor: '#bfa07a',
    cabinetColor: '#b58e62',
    sofaColor: '#f2ebe0',
    sofaFinish: 'fabric',
    accentColor: '#b56345',
    accentFinish: 'fabric',
    pillowColors: ['#b56345', '#566343', '#d6a56d'],
    rugColor: '#d4b89c',
    tableColor: '#bfa07a',
    tableFinish: 'wood',
    floorStyle: 'oak',
    artVariant: 'botanical',
    chandelier: 'lantern',
    extraPlants: true,
  },
  industrial_loft: {
    wallMain: '#7e3f32',
    wallSecondary: '#4a4a48',
    woodColor: '#4a3528',
    cabinetColor: '#2a2624',
    sofaColor: '#9e6238',
    sofaFinish: 'leather',
    accentColor: '#302e2d',
    accentFinish: 'leather',
    pillowColors: ['#2a2624', '#7e3f32', '#b58b63'],
    rugColor: '#7a756f',
    tableColor: '#3a2c24',
    tableFinish: 'wood',
    floorStyle: 'concrete',
    artVariant: 'geometric',
    chandelier: 'industrial',
    hasBrickBackWall: true,
    hasSteelBeams: true,
  },
  japandi: {
    wallMain: '#e2dbd0',
    wallSecondary: '#eae4da',
    woodColor: '#bfa07a',
    cabinetColor: '#b89b74',
    sofaColor: '#ebe5db',
    sofaFinish: 'fabric',
    accentColor: '#6d7565',
    accentFinish: 'fabric',
    pillowColors: ['#6d7565', '#9e8f7b', '#d9d1c5'],
    rugColor: '#d9d0c3',
    tableColor: '#bfa07a',
    tableFinish: 'wood',
    floorStyle: 'oak',
    artVariant: 'botanical',
    chandelier: 'lantern',
    hasShoji: true,
  },
  scandinavian: {
    wallMain: '#f4f4f2',
    wallSecondary: '#eceef0',
    woodColor: '#d6be9c',
    cabinetColor: '#e8e4dc',
    sofaColor: '#f6f5f2',
    sofaFinish: 'fabric',
    accentColor: '#8ba395',
    accentFinish: 'fabric',
    pillowColors: ['#8ba395', '#8ca4b5', '#dcd6cc'],
    rugColor: '#e5e2dc',
    tableColor: '#d6be9c',
    tableFinish: 'wood',
    floorStyle: 'oak',
    artVariant: 'botanical',
    chandelier: 'organic',
  },
  art_deco: {
    wallMain: '#1b262c',
    wallSecondary: '#222b30',
    woodColor: '#3b2920',
    cabinetColor: '#232024',
    sofaColor: '#1e5245',
    sofaFinish: 'velvet',
    accentColor: '#283d59',
    accentFinish: 'velvet',
    pillowColors: ['#d4af37', '#1e5245', '#f2e8d5'],
    rugColor: '#292d33',
    tableColor: '#1c1c20',
    tableFinish: 'marble',
    floorStyle: 'marble_dark',
    artVariant: 'geometric',
    chandelier: 'deco',
    hasBrassInlays: true,
    hasWoodSlats: true,
  },
  modern_coastal: {
    wallMain: '#f2f0ec',
    wallSecondary: '#e7edf0',
    woodColor: '#d4cabd',
    cabinetColor: '#d9d0c3',
    sofaColor: '#f7f5f0',
    sofaFinish: 'fabric',
    accentColor: '#6e94aa',
    accentFinish: 'fabric',
    pillowColors: ['#6e94aa', '#a4bec9', '#e2d7c5'],
    rugColor: '#e2d8c9',
    tableColor: '#d4cabd',
    tableFinish: 'wood',
    floorStyle: 'whitewash',
    artVariant: 'abstract',
    chandelier: 'organic',
  },
  dark_luxury: {
    wallMain: '#222021',
    wallSecondary: '#2d2a29',
    woodColor: '#3d2b21',
    cabinetColor: '#26211e',
    sofaColor: '#323030',
    sofaFinish: 'fabric',
    accentColor: '#9c663b',
    accentFinish: 'leather',
    pillowColors: ['#9c663b', '#4b3629', '#b8afa4'],
    rugColor: '#3b3734',
    tableColor: '#19191b',
    tableFinish: 'marble',
    floorStyle: 'marble_dark',
    artVariant: 'geometric',
    chandelier: 'deco',
    hasWoodSlats: true,
  },
  compact_studio: {
    wallMain: '#dfd7cc',
    wallSecondary: '#ebe5dc',
    woodColor: '#6e503c',
    cabinetColor: '#523c2e',
    sofaColor: '#f2ece3',
    sofaFinish: 'fabric',
    accentColor: '#364966',
    accentFinish: 'velvet',
    pillowColors: ['#364966', '#b56345', '#d9cfc1'],
    rugColor: '#cfc5b8',
    tableColor: '#523c2e',
    tableFinish: 'wood',
    floorStyle: 'oak',
    artVariant: 'abstract',
    chandelier: 'organic',
    hasWoodSlats: true,
    isCompactStudio: true,
  },
};

export function buildTemplateIntoScene(
  templateId: TemplateId,
  ctx: ActiveSceneContext,
  textures: StudioTexturePack
): void {
  resetFurnitureIdCounter();
  disposeObjectTree(ctx.architectureGroup);
  disposeObjectTree(ctx.roofGroup);
  disposeObjectTree(ctx.furnitureGroup);

  ctx.interactiveItems.length = 0;
  ctx.warmStripLights.forEach((l) => ctx.scene.remove(l));
  ctx.warmStripLights.length = 0;
  ctx.accentStripLights.forEach((l) => ctx.scene.remove(l));
  ctx.accentStripLights.length = 0;
  if (ctx.pendantLight) {
    ctx.scene.remove(ctx.pendantLight);
    ctx.pendantLight = null;
  }
  ctx.warmStripMeshes.length = 0;
  ctx.accentStripMeshes.length = 0;
  ctx.floorMeshes.length = 0;
  ctx.wallMeshes.length = 0;

  const p = STYLE_PROFILES[templateId] || STYLE_PROFILES.warm_modern;
  const arch = ctx.architectureGroup;
  const roof = ctx.roofGroup;
  const furn = ctx.furnitureGroup;

  const darkWallMat = new THREE.MeshStandardMaterial({
    color: p.wallMain,
    roughness: p.hasBrickBackWall ? 0.88 : 0.76,
    map: p.hasBrickBackWall ? textures.brick.map : null,
    bumpMap: p.hasBrickBackWall ? textures.brick.bumpMap : null,
    bumpScale: p.hasBrickBackWall ? 0.04 : 0,
  });

  const secWallMat = new THREE.MeshStandardMaterial({ color: p.wallSecondary, roughness: 0.8 });
  const slatWoodMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    color: p.woodColor,
    roughness: 0.62,
  });
  const cabinetWoodMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    color: p.cabinetColor,
    roughness: 0.45,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: '#f2ece4', roughness: 0.85 });
  const mainFloorMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  const wetMarbleMat = new THREE.MeshStandardMaterial({
    map: p.floorStyle === 'marble_dark' ? textures.marbleDark.map : textures.marbleLight.map,
    roughness: 0.22,
    metalness: 0.05,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#262322', roughness: 0.4 });
  const upholsteryMat = createMaterialForFinish(p.sofaColor, p.sofaFinish, textures);

  // ---------- FLOORS ----------
  const floorW = p.isCompactStudio ? 12.2 : 15.5;
  const floorD = p.isCompactStudio ? 11.2 : 15.5;
  const floorX = p.isCompactStudio ? -1.4 : -1.8;
  const floorZ = p.isCompactStudio ? 1.0 : 1.8;

  const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(floorW, floorD), mainFloorMat);
  mainFloor.position.set(floorX, 0, floorZ);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.receiveShadow = true;
  arch.add(mainFloor);
  ctx.floorMeshes.push(mainFloor);

  // Apply chosen template floor finish
  applyFloorStyle(ctx.floorMeshes, p.floorStyle, textures);

  if (!p.isCompactStudio) {
    const kitchenFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.2), wetMarbleMat);
    kitchenFloor.position.set(-6.0, 0.008, -0.2);
    kitchenFloor.rotation.x = -Math.PI / 2;
    kitchenFloor.receiveShadow = true;
    arch.add(kitchenFloor);

    const bathFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 5.2), wetMarbleMat);
    bathFloor.position.set(-6.8, 0.008, 6.5);
    bathFloor.rotation.x = -Math.PI / 2;
    bathFloor.receiveShadow = true;
    arch.add(bathFloor);
  } else {
    const bathFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), wetMarbleMat);
    bathFloor.position.set(-5.2, 0.008, 4.2);
    bathFloor.rotation.x = -Math.PI / 2;
    bathFloor.receiveShadow = true;
    arch.add(bathFloor);
  }

  // Brass geometric floor inlays for Art Deco
  if (p.hasBrassInlays) {
    const brassMat = new THREE.MeshPhysicalMaterial({ color: '#d4af37', metalness: 0.92, roughness: 0.18 });
    const inlay1 = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.42, 48), brassMat);
    inlay1.rotation.x = -Math.PI / 2;
    inlay1.position.set(-0.4, 0.012, 0.2);
    arch.add(inlay1);
  }

  // ---------- WALLS ----------
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(floorW, 5.2, 0.3), darkWallMat);
  backWall.position.set(floorX, 2.6, -3.2);
  backWall.receiveShadow = true;
  if (p.hasBrickBackWall) backWall.userData.preserveWallMaterial = true;
  arch.add(backWall);
  ctx.wallMeshes.push(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.2, p.isCompactStudio ? 10.2 : 13.0), secWallMat);
  leftWall.position.set(p.isCompactStudio ? -7.4 : -9.4, 2.6, p.isCompactStudio ? 1.8 : 3.2);
  leftWall.receiveShadow = true;
  arch.add(leftWall);
  ctx.wallMeshes.push(leftWall);

  if (!p.isCompactStudio) {
    const dividerWall1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 5.2, 0.25), secWallMat);
    dividerWall1.position.set(-6.4, 2.6, 3.8);
    dividerWall1.castShadow = true;
    dividerWall1.receiveShadow = true;
    arch.add(dividerWall1);
    ctx.wallMeshes.push(dividerWall1);

    const dividerWall2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.2, 0.25), darkWallMat);
    dividerWall2.position.set(1.2, 2.6, 3.8);
    dividerWall2.castShadow = true;
    dividerWall2.receiveShadow = true;
    arch.add(dividerWall2);
    ctx.wallMeshes.push(dividerWall2);

    const bathDividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5.2, 5.5), secWallMat);
    bathDividerWall.position.set(-4.3, 2.6, 6.6);
    bathDividerWall.castShadow = true;
    bathDividerWall.receiveShadow = true;
    arch.add(bathDividerWall);
    ctx.wallMeshes.push(bathDividerWall);

    // Architectural pillars in Living Room
    const pillarGeo = new THREE.BoxGeometry(0.75, 5.2, 0.75);
    const pillarL = new THREE.Mesh(pillarGeo, darkWallMat);
    pillarL.position.set(-3.2, 2.6, -2.85);
    pillarL.castShadow = true;
    pillarL.receiveShadow = true;
    arch.add(pillarL);

    const pillarR = new THREE.Mesh(pillarGeo, darkWallMat);
    pillarR.position.set(0.4, 2.6, -2.85);
    pillarR.castShadow = true;
    pillarR.receiveShadow = true;
    arch.add(pillarR);
  } else {
    // Smart Compact Studio modular slatted room divider
    createWoodSlatsPanel(-2.0, 2.4, 16, slatWoodMat, arch, 1.9);
    const bathWallCompact = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.2, 4.0), secWallMat);
    bathWallCompact.position.set(-3.1, 2.6, 4.3);
    bathWallCompact.castShadow = true;
    arch.add(bathWallCompact);
    ctx.wallMeshes.push(bathWallCompact);

    const bathFrontWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 0.22), secWallMat);
    bathFrontWall.position.set(-5.2, 2.6, 2.3);
    bathFrontWall.castShadow = true;
    arch.add(bathFrontWall);
    ctx.wallMeshes.push(bathFrontWall);
  }

  // Architectural wall treatments per style
  if (p.hasWoodSlats && !p.isCompactStudio) {
    createWoodSlatsPanel(-5.2, 1.55, 16, slatWoodMat, arch);
    createWoodSlatsPanel(0.85, 1.45, 15, slatWoodMat, arch);
  }

  if (p.hasBoiserie) {
    const moldingMat = new THREE.MeshStandardMaterial({ color: '#fbf7ef', roughness: 0.65 });
    createBoiserieMoldings(-3.03, moldingMat, arch);
  }

  if (p.hasShoji) {
    const shojiFrameMat = new THREE.MeshStandardMaterial({ color: '#b59469', roughness: 0.6 });
    const shojiPaperMat = new THREE.MeshStandardMaterial({
      color: '#fbf7ef',
      roughness: 0.9,
      transparent: true,
      opacity: 0.85,
    });
    createShojiScreen(-4.4, 2.5, -2.95, 1.5, 4.7, shojiFrameMat, shojiPaperMat, arch);
    createShojiScreen(1.6, 2.5, -2.95, 1.5, 4.7, shojiFrameMat, shojiPaperMat, arch);
  }

  if (p.hasSteelBeams) {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#1f1f20', metalness: 0.78, roughness: 0.32 });
    for (const bx of [-6.0, -1.5, 3.0]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.2, 0.22), steelMat);
      col.position.set(bx, 2.6, -2.95);
      col.castShadow = true;
      arch.add(col);

      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 12.0), steelMat);
      beam.position.set(bx, 4.95, 2.5);
      roof.add(beam);
    }
  }

  // LED Strip Accents
  addLedStrip(-3.6, 2.5, -3.03, 0.04, 4.8, 0.04, 0xffaa44, false, arch, ctx);
  addLedStrip(0.8, 2.5, -3.03, 0.04, 4.8, 0.04, 0xffaa44, false, arch, ctx);
  addLedStrip(-1.4, 4.65, -2.95, 2.8, 0.05, 0.08, 0x88ccff, true, arch, ctx);

  // ---------- CEILING & CHANDELIER (ROOF GROUP) ----------
  const ceilingMain = new THREE.Mesh(new THREE.BoxGeometry(floorW, 0.3, p.isCompactStudio ? 10.5 : 13.5), ceilingMat);
  ceilingMain.position.set(floorX, 5.25, p.isCompactStudio ? 1.5 : 3.0);
  roof.add(ceilingMain);

  const coveCenter = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.24, 6.2),
    new THREE.MeshStandardMaterial({ color: '#f7f3ed', roughness: 0.8 })
  );
  coveCenter.position.set(0.3, 4.95, 0.4);
  coveCenter.castShadow = true;
  roof.add(coveCenter);

  addLedStrip(0.3, 5.05, -2.7, 6.1, 0.04, 0.05, 0xffaa44, false, roof, ctx);
  addLedStrip(0.3, 5.05, 3.5, 6.1, 0.04, 0.05, 0xffaa44, false, roof, ctx);
  addLedStrip(-2.75, 5.05, 0.4, 0.05, 0.04, 6.1, 0xffaa44, false, roof, ctx);
  addLedStrip(3.35, 5.05, 0.4, 0.05, 0.04, 6.1, 0xffaa44, false, roof, ctx);

  createChandelier(1.6, 3.68, -0.3, p.chandelier, roof);

  // ---------- LARGE WINDOW & CURTAINS ----------
  const windowGroup = new THREE.Group();
  windowGroup.position.set(p.isCompactStudio ? 4.5 : 5.8, 2.5, -0.5);
  windowGroup.rotation.y = -Math.PI / 2;

  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 4.9),
    new THREE.MeshBasicMaterial({ color: '#fffaf0' })
  );
  windowGroup.add(windowGlow);

  const frameMat = new THREE.MeshStandardMaterial({ color: '#262220', roughness: 0.4, metalness: 0.35 });
  const vBarCount = p.hasSteelBeams ? 3 : 1;
  for (let i = 0; i < vBarCount; i++) {
    const vx = vBarCount === 1 ? 0 : -1.5 + i * 1.5;
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.9, 0.1), frameMat);
    vBar.position.set(vx, 0, 0.05);
    windowGroup.add(vBar);
  }
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 0.1), frameMat);
  hBar.position.set(0, -0.5, 0.05);
  windowGroup.add(hBar);

  if (!p.hasSteelBeams) {
    const curtainMat = new THREE.MeshStandardMaterial({
      color: '#f2ebe1',
      roughness: 0.9,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });
    [-1.8, 1.8].forEach((offsetX) => {
      const cGeo = new THREE.PlaneGeometry(1.4, 4.85, 22, 1);
      const pos = cGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setZ(i, Math.sin(pos.getX(i) * 18) * 0.06);
      }
      cGeo.computeVertexNormals();
      const curtain = new THREE.Mesh(cGeo, curtainMat);
      curtain.position.set(offsetX, 0, 0.18);
      windowGroup.add(curtain);
    });
  }
  arch.add(windowGroup);

  // ---------- LIVING ROOM FURNITURE ----------
  const livingRug = buildAreaRug(p.rugColor, 'fabric', textures, p.isCompactStudio ? 4.4 : 5.6, p.isCompactStudio ? 3.6 : 4.4);
  livingRug.position.set(-0.4, 0, 0.2);
  furn.add(livingRug);
  registerFurniture(livingRug, 'سجادة غرفة المعيشة', 'المعيشة', 'area_rug', p.rugColor, 'fabric', ctx.interactiveItems);

  const artBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 2.14, 0.04),
    new THREE.MeshBasicMaterial({ color: '#ffb35c' })
  );
  artBack.position.set(-1.4, 2.55, -3.02);
  arch.add(artBack);
  ctx.warmStripMeshes.push(artBack);

  const wallArt = buildArtFrame('#262322', 'wood', textures, p.artVariant, 1.62, 2.02);
  wallArt.position.set(-1.4, 1.54, -2.96);
  furn.add(wallArt);
  registerFurniture(wallArt, 'اللوحة الجدارية الفنية', 'المعيشة', 'art_frame', '#262322', 'wood', ctx.interactiveItems);

  const floatingConsole = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.34, 0.42),
    createMaterialForFinish(p.cabinetColor, 'wood', textures)
  );
  floatingConsole.position.set(-1.4, 1.15, -2.84);
  floatingConsole.castShadow = true;
  floatingConsole.userData.materialRole = 'primary';
  furn.add(floatingConsole);
  registerFurniture(floatingConsole, 'وحدة التلفاز العائمة', 'المعيشة', 'coffee_table', p.cabinetColor, 'wood', ctx.interactiveItems);
  addLedStrip(-1.4, 0.96, -2.85, 2.5, 0.03, 0.04, 0xffaa44, false, arch, ctx);

  // Floating decorative shelves
  for (let s = 0; s < 3; s++) {
    const sy = 1.65 + s * 0.65;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.35), cabinetWoodMat);
    shelf.position.set(1.55, sy, -2.86);
    shelf.castShadow = true;
    arch.add(shelf);
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? '#d9cfc1' : '#5c4d42', roughness: 0.4 })
    );
    vase.position.set(1.25 + s * 0.25, sy + 0.11, -2.85);
    arch.add(vase);
  }

  const sofa = buildSofa3Seat(p.sofaColor, p.sofaFinish, textures, p.pillowColors);
  sofa.position.set(-1.1, 0, -1.55);
  furn.add(sofa);
  registerFurniture(sofa, 'الكنبة الرئيسية (3 مقاعد)', 'المعيشة', 'sofa_3seat', p.sofaColor, p.sofaFinish, ctx.interactiveItems);

  const coffeeTable = buildCoffeeTable(p.tableColor, p.tableFinish, textures);
  coffeeTable.position.set(-0.35, 0, 0.25);
  coffeeTable.rotation.y = -0.12;
  furn.add(coffeeTable);
  registerFurniture(coffeeTable, 'طاولة القهوة المصممة', 'المعيشة', 'coffee_table', p.tableColor, p.tableFinish, ctx.interactiveItems);

  const accentChair = buildAccentChair(p.accentColor, p.accentFinish, textures);
  accentChair.position.set(1.6, 0, 1.65);
  accentChair.rotation.y = -0.65;
  furn.add(accentChair);
  registerFurniture(accentChair, 'كرسي الاسترخاء المفرد', 'المعيشة', 'accent_chair', p.accentColor, p.accentFinish, ctx.interactiveItems);

  const oliveTree = buildOlivePlant('#8f7a68', 'marble', textures);
  oliveTree.position.set(-3.65, 0, -0.95);
  furn.add(oliveTree);
  registerFurniture(oliveTree, 'شجرة الزيتون الديكورية', 'المعيشة', 'olive_plant', '#8f7a68', 'marble', ctx.interactiveItems);

  const floorLamp = buildFloorLamp(p.chandelier === 'deco' ? '#d4af37' : '#262322', 'metal', textures);
  floorLamp.position.set(2.3, 0, -1.7);
  floorLamp.rotation.y = -0.5;
  furn.add(floorLamp);
  registerFurniture(floorLamp, 'مصباح القوس الأرضي', 'المعيشة', 'floor_lamp', p.chandelier === 'deco' ? '#d4af37' : '#262322', 'metal', ctx.interactiveItems);

  if (p.extraPlants) {
    const bohoPlant = buildOlivePlant('#b56345', 'marble', textures);
    bohoPlant.position.set(2.5, 0, 0.9);
    bohoPlant.scale.setScalar(0.8);
    furn.add(bohoPlant);
    registerFurniture(bohoPlant, 'نبتة ركن بوهيمية', 'المعيشة', 'olive_plant', '#b56345', 'marble', ctx.interactiveItems);

    const bohoOttoman = buildOttoman('#b56345', 'fabric', textures);
    bohoOttoman.position.set(-2.2, 0, 1.45);
    furn.add(bohoOttoman);
    registerFurniture(bohoOttoman, 'بوف منسوج يدوي', 'المعيشة', 'ottoman', '#b56345', 'fabric', ctx.interactiveItems);
  }

  // ---------- KITCHEN & DINING ----------
  const kitchenXOffset = p.isCompactStudio ? 2.0 : 0;
  const tallCab = new THREE.Mesh(new THREE.BoxGeometry(p.isCompactStudio ? 2.5 : 3.6, 2.8, 0.65), cabinetWoodMat);
  tallCab.position.set(-7.3 + kitchenXOffset, 1.4, -2.7);
  tallCab.castShadow = true;
  tallCab.receiveShadow = true;
  arch.add(tallCab);

  if (!p.isCompactStudio) {
    const backCounter = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 3.8), cabinetWoodMat);
    backCounter.position.set(-8.85, 0.45, -0.5);
    backCounter.castShadow = true;
    arch.add(backCounter);

    const backTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 3.85), wetMarbleMat);
    backTop.position.set(-8.85, 0.93, -0.5);
    arch.add(backTop);

    const upperCab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 3.6), darkWallMat);
    upperCab.position.set(-9.0, 2.25, -0.5);
    arch.add(upperCab);
    addLedStrip(-8.78, 1.81, -0.5, 0.04, 0.02, 3.5, 0xffaa44, false, arch, ctx);
  }

  // Kitchen Island
  const islandGroup = new THREE.Group();
  islandGroup.position.set(-7.0 + kitchenXOffset, 0, -0.35);
  const islandMat = createMaterialForFinish('#2a2624', 'marble', textures);
  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.88, p.isCompactStudio ? 2.0 : 2.6), darkStoneMat);
  islandBase.position.y = 0.44;
  islandBase.castShadow = true;
  islandBase.userData.materialRole = 'preserve';
  islandGroup.add(islandBase);

  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, p.isCompactStudio ? 2.2 : 2.8), islandMat);
  islandTop.position.set(0.05, 0.91, 0);
  islandTop.castShadow = true;
  islandTop.userData.materialRole = 'primary';
  islandGroup.add(islandTop);
  furn.add(islandGroup);
  registerFurniture(islandGroup, 'جزيرة المطبخ الرخامية', 'المطبخ', 'coffee_table', '#f5f2ed', 'marble', ctx.interactiveItems);

  // Bar stools
  const stoolCount = p.isCompactStudio ? 2 : 3;
  for (let b = 0; b < stoolCount; b++) {
    const stool = new THREE.Group();
    stool.position.set(-6.15 + kitchenXOffset, 0, -1.05 + b * 0.85);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.15, 0.62, 14), darkStoneMat);
    leg.position.y = 0.31;
    leg.userData.materialRole = 'preserve';
    stool.add(leg);

    const seat = createRoundedBox(0.38, 0.1, 0.38, 0.04, upholsteryMat.clone());
    seat.position.y = 0.65;
    seat.userData.materialRole = 'primary';
    stool.add(seat);

    furn.add(stool);
    registerFurniture(stool, `كرسي بار (${b + 1})`, 'المطبخ', 'accent_chair', p.sofaColor, p.sofaFinish, ctx.interactiveItems);
  }

  // Dining Table & Chairs (for non-compact or tucked neatly)
  if (!p.isCompactStudio) {
    const diningSet = new THREE.Group();
    diningSet.position.set(-5.0, 0, 1.85);
    const dMat = createMaterialForFinish(p.tableColor, p.tableFinish, textures);
    const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 2.4), dMat);
    dTop.position.y = 0.76;
    dTop.castShadow = true;
    dTop.receiveShadow = true;
    dTop.userData.materialRole = 'primary';
    diningSet.add(dTop);

    [-0.65, 0.65].forEach((pz) => {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.73, 0.16), darkStoneMat);
      ped.position.set(0, 0.365, pz);
      ped.userData.materialRole = 'preserve';
      diningSet.add(ped);
    });

    for (let side = -1; side <= 1; side += 2) {
      for (let c = 0; c < 3; c++) {
        const cz = -0.75 + c * 0.75;
        const cx = side * 0.75;
        const seat = createRoundedBox(0.44, 0.08, 0.44, 0.03, upholsteryMat.clone());
        seat.position.set(cx, 0.46, cz);
        seat.userData.materialRole = 'preserve';
        const back = createRoundedBox(0.08, 0.42, 0.44, 0.03, upholsteryMat.clone());
        back.position.set(cx + side * 0.2, 0.68, cz);
        back.userData.materialRole = 'preserve';
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.17, 0.43, 12), darkStoneMat);
        leg.position.set(cx, 0.215, cz);
        leg.userData.materialRole = 'preserve';
        diningSet.add(seat, back, leg);
      }
    }
    furn.add(diningSet);
    registerFurniture(diningSet, 'طاولة الطعام والكراسي', 'المطبخ', 'coffee_table', p.tableColor, p.tableFinish, ctx.interactiveItems);
  }

  // ---------- MASTER BEDROOM ----------
  const bedZoneZ = p.isCompactStudio ? 4.0 : 5.25;
  const bedZoneX = p.isCompactStudio ? 1.1 : 0.5;

  const bedRug = buildAreaRug('#e5ddd2', 'fabric', textures, 3.6, 3.2);
  bedRug.position.set(bedZoneX, 0, bedZoneZ + 0.8);
  furn.add(bedRug);
  registerFurniture(bedRug, 'سجادة غرفة النوم', 'النوم', 'area_rug', '#e5ddd2', 'fabric', ctx.interactiveItems);

  const headboardPanel = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.2, 0.14),
    slatWoodMat
  );
  headboardPanel.position.set(bedZoneX, 1.1, bedZoneZ - 1.22);
  headboardPanel.castShadow = true;
  arch.add(headboardPanel);
  addLedStrip(bedZoneX, 2.22, bedZoneZ - 1.2, 3.25, 0.04, 0.04, 0xffaa44, false, arch, ctx);

  const bedGroup = new THREE.Group();
  bedGroup.position.set(bedZoneX, 0, bedZoneZ);
  const bedFrameMat = createMaterialForFinish(p.wallMain, 'wood', textures);
  const bedFrame = createRoundedBox(2.05, 0.3, 2.3, 0.05, bedFrameMat);
  bedFrame.position.y = 0.17;
  bedFrame.userData.materialRole = 'preserve';
  bedGroup.add(bedFrame);

  const mattress = createRoundedBox(1.92, 0.25, 2.16, 0.06, upholsteryMat.clone());
  mattress.position.y = 0.43;
  mattress.userData.materialRole = 'preserve';
  bedGroup.add(mattress);

  const duvetMat = createMaterialForFinish(p.accentColor, p.accentFinish, textures);
  const duvet = createRoundedBox(1.98, 0.27, 1.42, 0.07, duvetMat);
  duvet.position.set(0, 0.45, 0.38);
  duvet.userData.materialRole = 'primary';
  bedGroup.add(duvet);

  for (const px of [-0.45, 0.45]) {
    const pil = createRoundedBox(0.72, 0.17, 0.44, 0.06, upholsteryMat.clone());
    pil.position.set(px, 0.63, -0.8);
    pil.rotation.x = 0.25;
    pil.userData.materialRole = 'preserve';
    bedGroup.add(pil);
  }
  furn.add(bedGroup);
  registerFurniture(bedGroup, 'السرير الرئيسي المزدوج', 'النوم', 'sofa_3seat', p.accentColor, p.accentFinish, ctx.interactiveItems);

  // Nightstands
  [-1.4, 1.4].forEach((dx, idx) => {
    const ns = buildSideTable(p.cabinetColor, 'wood', textures);
    ns.position.set(bedZoneX + dx, 0, bedZoneZ - 0.85);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.2, 18),
      new THREE.MeshStandardMaterial({ color: '#fff0d4', emissive: '#ffaa44', emissiveIntensity: 0.42 })
    );
    shade.position.y = 0.68;
    shade.userData.materialRole = 'emissive';
    ns.add(shade);
    furn.add(ns);
    registerFurniture(ns, `كومودينو وأباجورة (${idx + 1})`, 'النوم', 'side_table', p.cabinetColor, 'wood', ctx.interactiveItems);
  });

  if (!p.isCompactStudio) {
    const wardrobe = buildBookshelf(p.cabinetColor, 'wood', textures);
    wardrobe.position.set(-3.8, 0, 6.4);
    wardrobe.rotation.y = Math.PI / 2;
    furn.add(wardrobe);
    registerFurniture(wardrobe, 'خزانة الملابس والأرفف', 'النوم', 'bookshelf', p.cabinetColor, 'wood', ctx.interactiveItems);
  }

  // ---------- LUXURY BATHROOM ----------
  const tubX = p.isCompactStudio ? -5.8 : -7.9;
  const tubZ = p.isCompactStudio ? 4.8 : 7.8;
  const tubMat = createMaterialForFinish('#faf8f5', 'marble', textures);
  const tub = new THREE.Group();
  tub.position.set(tubX, 0, tubZ);
  const tubBody = createRoundedBox(1.7, 0.56, 0.82, 0.22, tubMat);
  tubBody.position.y = 0.28;
  tubBody.userData.materialRole = 'primary';
  tub.add(tubBody);
  furn.add(tub);
  registerFurniture(tub, 'حوض الاستحمام (البانيو)', 'الحمام', 'side_table', '#faf8f5', 'marble', ctx.interactiveItems);

  const showerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 2.3, 1.5),
    new THREE.MeshStandardMaterial({ color: '#dbe9f4', transparent: true, opacity: 0.35, roughness: 0.1 })
  );
  showerGlass.position.set(p.isCompactStudio ? -5.2 : -7.5, 1.15, p.isCompactStudio ? 3.2 : 5.0);
  arch.add(showerGlass);

  const vanityX = p.isCompactStudio ? -3.65 : -4.75;
  const vanityZ = p.isCompactStudio ? 4.3 : 6.2;
  const vanity = new THREE.Group();
  vanity.position.set(vanityX, 0, vanityZ);
  const vCab = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.45, 1.5),
    createMaterialForFinish(p.cabinetColor, 'wood', textures)
  );
  vCab.position.y = 0.65;
  vCab.castShadow = true;
  vCab.userData.materialRole = 'primary';
  vanity.add(vCab);

  const vTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 1.55), wetMarbleMat);
  vTop.position.y = 0.9;
  vTop.userData.materialRole = 'preserve';
  vanity.add(vTop);

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.14, 22), tubMat);
  basin.position.y = 0.98;
  basin.userData.materialRole = 'preserve';
  vanity.add(basin);
  furn.add(vanity);
  registerFurniture(vanity, 'وحدة المغسلة الرخامية', 'الحمام', 'side_table', p.cabinetColor, 'wood', ctx.interactiveItems);

  // Backlit round mirror
  const mirrorGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.03, 30),
    new THREE.MeshBasicMaterial({ color: '#ffd28a' })
  );
  mirrorGlow.rotation.z = Math.PI / 2;
  mirrorGlow.position.set(vanityX + 0.3, 1.75, vanityZ);
  arch.add(mirrorGlow);

  const mirrorGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.04, 30),
    new THREE.MeshStandardMaterial({ color: '#e6eef5', metalness: 0.92, roughness: 0.05 })
  );
  mirrorGlass.rotation.z = Math.PI / 2;
  mirrorGlass.position.set(vanityX + 0.29, 1.75, vanityZ);
  arch.add(mirrorGlass);

  // ---------- ROOM POINT LIGHTS ----------
  const glowCoords: [number, number, number, number][] = [
    [-3.5, 2.5, -2.2, 0.85],
    [-1.4, 2.7, -2.2, 0.8],
    [1.4, 2.5, -2.2, 0.85],
    [0.2, 4.4, 0.2, 0.7],
    [-6.5, 2.6, 0.5, 0.9],
    [bedZoneX, 2.4, bedZoneZ, 0.85],
    [tubX + 1.0, 2.4, tubZ - 1.0, 0.8],
  ];
  glowCoords.forEach(([gx, gy, gz, intensity]) => {
    const pl = new THREE.PointLight(0xffa64d, intensity, 8.0);
    pl.position.set(gx, gy, gz);
    ctx.scene.add(pl);
    ctx.warmStripLights.push(pl);
  });

  const bluePl = new THREE.PointLight(0x66b3ff, 0.42, 4.5);
  bluePl.position.set(-1.4, 4.4, -2.4);
  ctx.scene.add(bluePl);
  ctx.accentStripLights.push(bluePl);

  const pendantPl = new THREE.PointLight(0xffb86c, 1.1, 9.5);
  pendantPl.position.set(1.6, 3.4, -0.3);
  ctx.scene.add(pendantPl);
  ctx.pendantLight = pendantPl;
}
