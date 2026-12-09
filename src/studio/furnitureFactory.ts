import * as THREE from 'three';
import type { CatalogDefinition, CatalogItemType, MaterialFinish } from './types';
import type { StudioTexturePack } from './textures';
import { createMaterialForFinish } from './materials';

export const CATALOG_ITEMS: CatalogDefinition[] = [
  {
    type: 'accent_chair',
    nameAr: 'كرسي استرخاء عصري',
    nameEn: 'Accent Armchair',
    defaultRoom: 'المعيشة',
    defaultColor: '#f4efe8',
    defaultFinish: 'fabric',
    dimsHint: '0.88 × 0.88 × 0.84 م',
  },
  {
    type: 'floor_lamp',
    nameAr: 'مصباح أرضي قوسي',
    nameEn: 'Arc Floor Lamp',
    defaultRoom: 'المعيشة',
    defaultColor: '#d4af37',
    defaultFinish: 'metal',
    dimsHint: '0.55 × 0.90 × 1.95 م',
  },
  {
    type: 'olive_plant',
    nameAr: 'شجرة زيتون ديكورية',
    nameEn: 'Olive Tree Planter',
    defaultRoom: 'المعيشة',
    defaultColor: '#8f7a68',
    defaultFinish: 'marble',
    dimsHint: '0.95 × 0.95 × 2.25 م',
  },
  {
    type: 'coffee_table',
    nameAr: 'طاولة قهوة منخفضة',
    nameEn: 'Low Coffee Table',
    defaultRoom: 'المعيشة',
    defaultColor: '#4b3629',
    defaultFinish: 'wood',
    dimsHint: '1.75 × 1.05 × 0.38 م',
  },
  {
    type: 'area_rug',
    nameAr: 'سجادة بوكليه فاخرة',
    nameEn: 'Woven Area Rug',
    defaultRoom: 'المعيشة',
    defaultColor: '#d6cbbd',
    defaultFinish: 'fabric',
    dimsHint: '3.60 × 2.60 × 0.03 م',
  },
  {
    type: 'art_frame',
    nameAr: 'لوحة جدارية مؤطرة',
    nameEn: 'Gallery Art Frame',
    defaultRoom: 'المعيشة',
    defaultColor: '#262322',
    defaultFinish: 'wood',
    dimsHint: '1.30 × 0.08 × 1.65 م',
  },
  {
    type: 'bookshelf',
    nameAr: 'مكتبة عرض معمارية',
    nameEn: 'Architectural Shelving',
    defaultRoom: 'المعيشة',
    defaultColor: '#4b3629',
    defaultFinish: 'wood',
    dimsHint: '1.40 × 0.38 × 2.00 م',
  },
  {
    type: 'side_table',
    nameAr: 'طاولة جانبية مضلعة',
    nameEn: 'Fluted Side Table',
    defaultRoom: 'النوم',
    defaultColor: '#bfa07a',
    defaultFinish: 'wood',
    dimsHint: '0.48 × 0.48 × 0.54 م',
  },
  {
    type: 'ottoman',
    nameAr: 'بوف دائري مبطن',
    nameEn: 'Round Ottoman Pouf',
    defaultRoom: 'المعيشة',
    defaultColor: '#566343',
    defaultFinish: 'velvet',
    dimsHint: '0.72 × 0.72 × 0.42 م',
  },
];

let idCounter = 1;

export function resetFurnitureIdCounter(): void {
  idCounter = 1;
}

export function createRoundedBox(
  width: number,
  height: number,
  depth: number,
  radius: number,
  material: THREE.Material
): THREE.Mesh {
  const r = Math.min(radius, width * 0.45, height * 0.45, depth * 0.45);
  const shape = new THREE.Shape();
  const eps = 0.0001;
  const effR = Math.max(eps, r - eps);
  shape.absarc(eps, eps, eps, -Math.PI / 2, -Math.PI, true);
  shape.absarc(eps, height - effR * 2, eps, Math.PI, Math.PI / 2, true);
  shape.absarc(width - effR * 2, height - effR * 2, eps, Math.PI / 2, 0, true);
  shape.absarc(width - effR * 2, eps, eps, 0, -Math.PI / 2, true);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - r * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
  });
  geometry.center();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function registerFurniture(
  object3D: THREE.Object3D,
  name: string,
  roomName: string,
  catalogType: string,
  colorHex: string,
  finish: MaterialFinish,
  interactiveItems: THREE.Object3D[],
  isAddedItem = false,
  forcedId?: string
): THREE.Object3D {
  const id = forcedId || `item_${idCounter++}_${Math.floor(Math.random() * 1000)}`;
  object3D.userData.isFurnitureRoot = true;
  object3D.userData.furnitureName = name;
  object3D.userData.roomName = roomName;
  object3D.userData.catalogType = catalogType;
  object3D.userData.colorHex = colorHex;
  object3D.userData.finish = finish;
  object3D.userData.id = id;
  object3D.userData.isAddedItem = isAddedItem;

  // Ensure each registered piece owns independent material instances for isolated editing
  object3D.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => m.clone());
      } else if (mesh.material) {
        mesh.material = mesh.material.clone();
      }
    }
  });

  interactiveItems.push(object3D);
  return object3D;
}

const _box = new THREE.Box3();
const _size = new THREE.Vector3();

export function computeItemDimensions(object3D: THREE.Object3D): { w: number; d: number; h: number } {
  object3D.updateMatrixWorld(true);
  _box.setFromObject(object3D);
  _box.getSize(_size);
  return {
    w: Number(_size.x.toFixed(2)),
    d: Number(_size.z.toFixed(2)),
    h: Number(_size.y.toFixed(2)),
  };
}

// ---------- COMPOSITE FURNITURE BUILDERS ----------

export function buildSofa3Seat(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack,
  pillowColors: [string, string, string] = ['#364966', '#566343', '#b59272']
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = createMaterialForFinish(hexColor, finish, textures);
  const legMat = new THREE.MeshStandardMaterial({ color: '#26211e', roughness: 0.4, metalness: 0.35 });

  // 4 tapered feet grounded at y=0
  for (const lx of [-1.62, 1.62]) {
    for (const lz of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.08, 10), legMat);
      leg.position.set(lx, 0.04, lz);
      leg.userData.materialRole = 'preserve';
      leg.castShadow = true;
      group.add(leg);
    }
  }

  const base = createRoundedBox(3.7, 0.22, 1.05, 0.05, mainMat);
  base.position.set(0, 0.19, 0);
  base.userData.materialRole = 'primary';
  group.add(base);

  for (let i = 0; i < 3; i++) {
    const seat = createRoundedBox(1.12, 0.24, 0.96, 0.07, mainMat);
    seat.position.set(-1.14 + i * 1.14, 0.41, 0.03);
    seat.userData.materialRole = 'primary';
    group.add(seat);
  }

  const backrest = createRoundedBox(3.7, 0.54, 0.28, 0.08, mainMat);
  backrest.position.set(0, 0.65, -0.38);
  backrest.userData.materialRole = 'primary';
  group.add(backrest);

  const armL = createRoundedBox(0.32, 0.5, 1.05, 0.08, mainMat);
  armL.position.set(-1.72, 0.49, 0);
  armL.userData.materialRole = 'primary';
  group.add(armL);

  const armR = createRoundedBox(0.32, 0.5, 1.05, 0.08, mainMat);
  armR.position.set(1.72, 0.49, 0);
  armR.userData.materialRole = 'primary';
  group.add(armR);

  const pillowSpecs: [number, number, number, number, number, string][] = [
    [-1.32, 0.68, -0.15, 0.25, 0.08, pillowColors[0]],
    [-0.92, 0.66, -0.12, 0.15, -0.05, pillowColors[1]],
    [0.38, 0.66, -0.12, -0.1, 0.04, pillowColors[1]],
    [0.82, 0.68, -0.15, -0.18, -0.06, pillowColors[2]],
    [1.25, 0.68, -0.14, -0.28, 0.07, pillowColors[0]],
  ];

  pillowSpecs.forEach(([x, y, z, ry, rz, col]) => {
    const pMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
    const p = createRoundedBox(0.42, 0.4, 0.14, 0.06, pMat);
    p.position.set(x, y, z);
    p.rotation.set(-0.22, ry, rz);
    p.userData.materialRole = 'preserve';
    group.add(p);
  });

  return group;
}

export function buildAccentChair(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = createMaterialForFinish(hexColor, finish, textures);
  const legMat = new THREE.MeshStandardMaterial({ color: '#382a21', roughness: 0.5, metalness: 0.15 });

  for (const lx of [-0.32, 0.32]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.22, 12), legMat);
      leg.position.set(lx, 0.11, lz);
      leg.userData.materialRole = 'preserve';
      leg.castShadow = true;
      group.add(leg);
    }
  }

  const seat = createRoundedBox(0.88, 0.26, 0.88, 0.07, mainMat);
  seat.position.set(0, 0.34, 0);
  seat.userData.materialRole = 'primary';
  group.add(seat);

  const back = createRoundedBox(0.88, 0.48, 0.22, 0.07, mainMat);
  back.position.set(0, 0.6, -0.33);
  back.userData.materialRole = 'primary';
  group.add(back);

  const armL = createRoundedBox(0.2, 0.4, 0.84, 0.06, mainMat);
  armL.position.set(-0.36, 0.45, 0);
  armL.userData.materialRole = 'primary';
  group.add(armL);

  const armR = createRoundedBox(0.2, 0.4, 0.84, 0.06, mainMat);
  armR.position.set(0.36, 0.45, 0);
  armR.userData.materialRole = 'primary';
  group.add(armR);

  return group;
}

export function buildCoffeeTable(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = createMaterialForFinish(hexColor, finish, textures);

  const top = createRoundedBox(1.75, 0.07, 1.05, 0.02, mainMat);
  top.position.y = 0.35;
  top.userData.materialRole = 'primary';
  group.add(top);

  const legGeo = new THREE.BoxGeometry(0.14, 0.32, 0.75);
  const leg1 = new THREE.Mesh(legGeo, mainMat);
  leg1.position.set(-0.48, 0.16, 0);
  leg1.castShadow = true;
  leg1.receiveShadow = true;
  leg1.userData.materialRole = 'primary';
  group.add(leg1);

  const leg2 = new THREE.Mesh(legGeo, mainMat);
  leg2.position.set(0.48, 0.16, 0);
  leg2.castShadow = true;
  leg2.receiveShadow = true;
  leg2.userData.materialRole = 'primary';
  group.add(leg2);

  // Decorative vase, tray & book
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, 0.32, 20),
    new THREE.MeshStandardMaterial({ color: '#353b2c', roughness: 0.35 })
  );
  vase.position.set(0.45, 0.54, -0.2);
  vase.castShadow = true;
  vase.userData.materialRole = 'preserve';
  group.add(vase);

  const branchMat = new THREE.MeshStandardMaterial({ color: '#3d2e22', roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#5c6e46', roughness: 0.7 });
  for (let b = 0; b < 6; b++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.011, 0.58, 6), branchMat);
    branch.position.set(0.45 + Math.sin(b) * 0.07, 0.84, -0.2 + Math.cos(b) * 0.07);
    branch.rotation.set((b - 2.5) * 0.14, b, (b - 2.5) * 0.12);
    branch.userData.materialRole = 'foliage';
    group.add(branch);

    for (let l = 0; l < 3; l++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), leafMat);
      leaf.scale.set(1.5, 0.38, 0.8);
      leaf.position.set(
        branch.position.x + Math.sin(l + b) * 0.1,
        0.74 + l * 0.1,
        branch.position.z + Math.cos(l) * 0.1
      );
      leaf.userData.materialRole = 'foliage';
      group.add(leaf);
    }
  }

  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.17, 0.025, 24),
    new THREE.MeshStandardMaterial({ color: '#d8cfc2', roughness: 0.5 })
  );
  tray.position.set(0.04, 0.4, 0.06);
  tray.userData.materialRole = 'preserve';
  group.add(tray);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.04, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: '#b8aa96', roughness: 0.4 })
  );
  cup.position.set(0.04, 0.44, 0.06);
  cup.userData.materialRole = 'preserve';
  group.add(cup);

  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.045, 0.28),
    new THREE.MeshStandardMaterial({ color: '#e8e2d8', roughness: 0.6 })
  );
  book.position.set(-0.42, 0.405, 0.12);
  book.userData.materialRole = 'preserve';
  group.add(book);

  return group;
}

export function buildOlivePlant(
  potColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const potMat = createMaterialForFinish(potColor, finish, textures);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.44, 24), potMat);
  pot.position.y = 0.22;
  pot.castShadow = true;
  pot.receiveShadow = true;
  pot.userData.materialRole = 'primary';
  group.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.03, 20),
    new THREE.MeshStandardMaterial({ color: '#3b2d23', roughness: 0.95 })
  );
  soil.position.y = 0.42;
  soil.userData.materialRole = 'preserve';
  group.add(soil);

  const branchMat = new THREE.MeshStandardMaterial({ color: '#473628', roughness: 0.82 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.046, 1.55, 10), branchMat);
  trunk.position.y = 1.15;
  trunk.castShadow = true;
  trunk.userData.materialRole = 'preserve';
  group.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: '#566644', roughness: 0.65 });
  // Use InstancedMesh for foliage clusters for optimal GPU draw calls
  const leafCount = 96;
  const leafGeo = new THREE.SphereGeometry(0.048, 6, 5);
  const instancedLeaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < leafCount; i++) {
    const r = 0.14 + ((i * 37) % 100) / 100 * 0.48;
    const theta = (i * 2.39996) % (Math.PI * 2);
    const h = 1.3 + ((i * 53) % 100) / 100 * 1.05;
    dummy.position.set(Math.cos(theta) * r, h, Math.sin(theta) * r);
    dummy.rotation.set((i % 5) * 0.3, theta, (i % 3) * 0.4);
    dummy.scale.set(1.8, 0.36, 0.72);
    dummy.updateMatrix();
    instancedLeaves.setMatrixAt(i, dummy.matrix);
  }
  instancedLeaves.instanceMatrix.needsUpdate = true;
  instancedLeaves.computeBoundingSphere();
  instancedLeaves.castShadow = true;
  instancedLeaves.userData.materialRole = 'foliage';
  group.add(instancedLeaves);

  return group;
}

export function buildFloorLamp(
  metalColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const metalMat = createMaterialForFinish(metalColor, finish, textures);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 24), metalMat);
  base.position.y = 0.02;
  base.castShadow = true;
  base.userData.materialRole = 'primary';
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.55, 14), metalMat);
  pole.position.set(0, 0.8, -0.1);
  pole.castShadow = true;
  pole.userData.materialRole = 'primary';
  group.add(pole);

  // Curved arc arm via TubeGeometry
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 1.55, -0.1),
    new THREE.Vector3(0, 2.02, 0.15),
    new THREE.Vector3(0, 1.82, 0.45)
  );
  const armGeo = new THREE.TubeGeometry(curve, 18, 0.016, 10, false);
  const arm = new THREE.Mesh(armGeo, metalMat);
  arm.castShadow = true;
  arm.userData.materialRole = 'primary';
  group.add(arm);

  const shadeMat = new THREE.MeshStandardMaterial({
    color: '#faf4ea',
    roughness: 0.7,
    emissive: '#ffb866',
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.24, 24, 1, true), shadeMat);
  shade.position.set(0, 1.72, 0.45);
  shade.castShadow = true;
  shade.userData.materialRole = 'emissive';
  group.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 14, 14),
    new THREE.MeshBasicMaterial({ color: '#fff2cf' })
  );
  bulb.position.set(0, 1.72, 0.45);
  bulb.userData.materialRole = 'emissive';
  group.add(bulb);

  return group;
}

export function buildAreaRug(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack,
  width = 4.2,
  depth = 3.0
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: hexColor,
    map: textures.carpet.map,
    bumpMap: textures.carpet.bumpMap,
    bumpScale: 0.025,
    roughness: 0.96,
  });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(width, 0.028, depth), mat);
  rug.position.y = 0.014;
  rug.receiveShadow = true;
  rug.userData.materialRole = 'primary';
  group.add(rug);
  return group;
}

export function buildArtFrame(
  frameColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack,
  artVariant: 'abstract' | 'geometric' | 'botanical' = 'abstract',
  width = 1.4,
  height = 1.8
): THREE.Group {
  const group = new THREE.Group();
  const frameMat = createMaterialForFinish(frameColor, finish, textures);

  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.05), frameMat);
  frameOuter.position.y = height / 2 + 0.04;
  frameOuter.castShadow = true;
  frameOuter.userData.materialRole = 'primary';
  group.add(frameOuter);

  const artTex =
    artVariant === 'geometric'
      ? textures.artGeometric
      : artVariant === 'botanical'
      ? textures.artBotanical
      : textures.artAbstract;

  const canvasMesh = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.02, height - 0.02, 0.062),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.82 })
  );
  canvasMesh.position.y = height / 2 + 0.04;
  canvasMesh.userData.materialRole = 'preserve';
  group.add(canvasMesh);

  return group;
}

export function buildBookshelf(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = createMaterialForFinish(hexColor, finish, textures);

  // Two vertical sides + 5 horizontal shelves
  for (const sx of [-0.66, 0.66]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.98, 0.36), mainMat);
    side.position.set(sx, 0.99, 0);
    side.castShadow = true;
    side.receiveShadow = true;
    side.userData.materialRole = 'primary';
    group.add(side);
  }

  const shelfHeights = [0.08, 0.54, 1.0, 1.46, 1.94];
  shelfHeights.forEach((sy, idx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 0.36), mainMat);
    shelf.position.set(0, sy, 0);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    shelf.userData.materialRole = 'primary';
    group.add(shelf);

    if (idx > 0 && idx < 4) {
      const book1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.22, 0.22),
        new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? '#e5ddd2' : '#4a5568', roughness: 0.7 })
      );
      book1.position.set(-0.32 + idx * 0.12, sy + 0.13, 0);
      book1.userData.materialRole = 'preserve';
      group.add(book1);

      const vase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.075, 0.18, 16),
        new THREE.MeshStandardMaterial({ color: '#c49b6c', roughness: 0.4 })
      );
      vase.position.set(0.32 - idx * 0.08, sy + 0.11, 0);
      vase.userData.materialRole = 'preserve';
      group.add(vase);
    }
  });

  return group;
}

export function buildSideTable(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mat = createMaterialForFinish(hexColor, finish, textures);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.46, 20), mat);
  plinth.position.y = 0.23;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  plinth.userData.materialRole = 'primary';
  group.add(plinth);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24), mat);
  top.position.y = 0.48;
  top.castShadow = true;
  top.userData.materialRole = 'primary';
  group.add(top);

  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.08, 14),
    new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 0.6 })
  );
  candle.position.y = 0.54;
  candle.userData.materialRole = 'preserve';
  group.add(candle);

  return group;
}

export function buildOttoman(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mat = createMaterialForFinish(hexColor, finish, textures);
  const brassMat = new THREE.MeshPhysicalMaterial({ color: '#c8a253', metalness: 0.9, roughness: 0.22 });

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 28), brassMat);
  ring.position.y = 0.03;
  ring.userData.materialRole = 'preserve';
  group.add(ring);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 28), mat);
  body.position.y = 0.23;
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData.materialRole = 'primary';
  group.add(body);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.28), mat);
  cap.scale.y = 0.32;
  cap.position.y = 0.34;
  cap.castShadow = true;
  cap.userData.materialRole = 'primary';
  group.add(cap);

  return group;
}

export function buildBed(
  duvetColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack,
  isSingle = false
): THREE.Group {
  const group = new THREE.Group();
  const width = isSingle ? 1.15 : 1.95;
  const depth = 2.15;

  const frameMat = createMaterialForFinish('#3d2f27', 'wood', textures);
  const sheetMat = createMaterialForFinish('#f4efe8', 'fabric', textures);
  const duvetMat = createMaterialForFinish(duvetColor, finish, textures);

  const headboard = createRoundedBox(width + 0.14, 1.12, 0.12, 0.03, frameMat);
  headboard.position.set(0, 0.56, -depth / 2 + 0.06);
  headboard.userData.materialRole = 'preserve';
  group.add(headboard);

  const frame = createRoundedBox(width + 0.1, 0.28, depth, 0.04, frameMat);
  frame.position.set(0, 0.16, 0);
  frame.userData.materialRole = 'preserve';
  group.add(frame);

  const mattress = createRoundedBox(width - 0.04, 0.24, depth - 0.12, 0.05, sheetMat);
  mattress.position.set(0, 0.4, 0.02);
  mattress.userData.materialRole = 'preserve';
  group.add(mattress);

  const duvet = createRoundedBox(width + 0.02, 0.26, depth * 0.64, 0.06, duvetMat);
  duvet.position.set(0, 0.42, depth * 0.17);
  duvet.userData.materialRole = 'primary';
  group.add(duvet);

  const pillowOffsets = isSingle ? [0] : [-width * 0.24, width * 0.24];
  pillowOffsets.forEach((px) => {
    const pil = createRoundedBox(isSingle ? 0.62 : 0.68, 0.16, 0.42, 0.05, sheetMat);
    pil.position.set(px, 0.59, -depth / 2 + 0.38);
    pil.rotation.x = 0.24;
    pil.userData.materialRole = 'preserve';
    group.add(pil);
  });

  return group;
}

export function buildWardrobe(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = createMaterialForFinish(hexColor, finish, textures);
  const handleMat = new THREE.MeshPhysicalMaterial({ color: '#c8a253', metalness: 0.9, roughness: 0.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.25, 0.6), mainMat);
  body.position.y = 1.125;
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData.materialRole = 'primary';
  group.add(body);

  for (const dx of [-0.44, 0.44]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.14, 0.03), mainMat);
    door.position.set(dx, 1.12, 0.31);
    door.castShadow = true;
    door.userData.materialRole = 'primary';
    group.add(door);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 10), handleMat);
    handle.position.set(dx > 0 ? dx - 0.34 : dx + 0.34, 1.15, 0.34);
    handle.userData.materialRole = 'preserve';
    group.add(handle);
  }

  return group;
}

export function buildTvConsole(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mat = createMaterialForFinish(hexColor, finish, textures);
  const legMat = new THREE.MeshStandardMaterial({ color: '#242120', roughness: 0.4, metalness: 0.5 });

  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.16, 10), legMat);
      leg.position.set(lx, 0.08, lz);
      leg.userData.materialRole = 'preserve';
      group.add(leg);
    }
  }

  const cab = createRoundedBox(2.2, 0.36, 0.44, 0.025, mat);
  cab.position.y = 0.34;
  cab.userData.materialRole = 'primary';
  group.add(cab);

  const screenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.84, 0.04),
    new THREE.MeshStandardMaterial({ color: '#161618', roughness: 0.25, metalness: 0.4 })
  );
  screenFrame.position.set(0, 1.05, -0.05);
  screenFrame.castShadow = true;
  screenFrame.userData.materialRole = 'preserve';
  group.add(screenFrame);

  return group;
}

export function buildVanity(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mat = createMaterialForFinish(hexColor, finish, textures);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: '#e6eef5', metalness: 0.92, roughness: 0.06 });

  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.52), mat);
  desk.position.y = 0.75;
  desk.castShadow = true;
  desk.userData.materialRole = 'primary';
  group.add(desk);

  for (const lx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.46), mat);
    leg.position.set(lx, 0.37, 0);
    leg.castShadow = true;
    leg.userData.materialRole = 'primary';
    group.add(leg);
  }

  const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 28), mirrorMat);
  mirror.rotation.x = Math.PI / 2;
  mirror.position.set(0, 1.25, -0.22);
  mirror.userData.materialRole = 'preserve';
  group.add(mirror);

  return group;
}

export function buildBathtub(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const mat = createMaterialForFinish(hexColor, finish, textures);
  const body = createRoundedBox(1.7, 0.56, 0.82, 0.22, mat);
  body.position.y = 0.28;
  body.userData.materialRole = 'primary';
  group.add(body);
  return group;
}

export function buildDiningSet(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.Group {
  const group = new THREE.Group();
  const tableMat = createMaterialForFinish(hexColor, finish, textures);
  const chairMat = createMaterialForFinish('#f4efe8', 'fabric', textures);
  const legMat = new THREE.MeshStandardMaterial({ color: '#262322', roughness: 0.4 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 1.05), tableMat);
  top.position.y = 0.76;
  top.castShadow = true;
  top.userData.materialRole = 'primary';
  group.add(top);

  for (const px of [-0.6, 0.6]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.73, 0.6), legMat);
    ped.position.set(px, 0.365, 0);
    ped.userData.materialRole = 'preserve';
    group.add(ped);
  }

  for (const side of [-1, 1]) {
    for (const cx of [-0.48, 0.48]) {
      const cz = side * 0.72;
      const seat = createRoundedBox(0.42, 0.07, 0.42, 0.03, chairMat);
      seat.position.set(cx, 0.45, cz);
      seat.userData.materialRole = 'preserve';
      const back = createRoundedBox(0.42, 0.4, 0.07, 0.03, chairMat);
      back.position.set(cx, 0.66, cz + side * 0.18);
      back.userData.materialRole = 'preserve';
      const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.15, 0.42, 12), legMat);
      cLeg.position.set(cx, 0.21, cz);
      cLeg.userData.materialRole = 'preserve';
      group.add(seat, back, cLeg);
    }
  }

  return group;
}

export function spawnCatalogItem(
  type: CatalogItemType,
  textures: StudioTexturePack,
  overrides?: {
    colorHex?: string;
    finish?: MaterialFinish;
    name?: string;
    room?: string;
    isAddedItem?: boolean;
  }
): { group: THREE.Group; def: CatalogDefinition; colorHex: string; finish: MaterialFinish } {
  const def = CATALOG_ITEMS.find((c) => c.type === type) || CATALOG_ITEMS[0];
  const colorHex = overrides?.colorHex || def.defaultColor;
  const finish = overrides?.finish || def.defaultFinish;

  let group: THREE.Group;
  switch (type) {
    case 'floor_lamp':
      group = buildFloorLamp(colorHex, finish, textures);
      break;
    case 'olive_plant':
      group = buildOlivePlant(colorHex, finish, textures);
      break;
    case 'coffee_table':
      group = buildCoffeeTable(colorHex, finish, textures);
      break;
    case 'area_rug':
      group = buildAreaRug(colorHex, finish, textures);
      break;
    case 'art_frame':
      group = buildArtFrame(colorHex, finish, textures, 'abstract');
      break;
    case 'bookshelf':
      group = buildBookshelf(colorHex, finish, textures);
      break;
    case 'side_table':
      group = buildSideTable(colorHex, finish, textures);
      break;
    case 'ottoman':
      group = buildOttoman(colorHex, finish, textures);
      break;
    case 'accent_chair':
    default:
      group = buildAccentChair(colorHex, finish, textures);
      break;
  }

  return { group, def, colorHex, finish };
}
