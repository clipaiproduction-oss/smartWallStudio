import * as THREE from 'three';
import type {
  ActiveSceneContext,
  CameraPreset,
  ReconstructedItemType,
  ReconstructedRoomBlueprint,
} from './types';
import type { StudioTexturePack } from './textures';
import { applyFloorStyle, createMaterialForFinish } from './materials';
import {
  buildAccentChair,
  buildAreaRug,
  buildArtFrame,
  buildBathtub,
  buildBed,
  buildBookshelf,
  buildCoffeeTable,
  buildDiningSet,
  buildFloorLamp,
  buildOlivePlant,
  buildOttoman,
  buildSideTable,
  buildSofa3Seat,
  buildTvConsole,
  buildVanity,
  buildWardrobe,
  registerFurniture,
  resetFurnitureIdCounter,
} from './furnitureFactory';
import { disposeObjectTree } from './templates';

function instantiateDetectedItem(
  type: ReconstructedItemType,
  colorHex: string,
  finish: ReconstructedRoomBlueprint['items'][number]['finish'],
  textures: StudioTexturePack
): THREE.Group {
  switch (type) {
    case 'bed_king':
      return buildBed(colorHex, finish, textures, false);
    case 'bed_single':
      return buildBed(colorHex, finish, textures, true);
    case 'sofa_3seat':
      return buildSofa3Seat(colorHex, finish, textures);
    case 'accent_chair':
      return buildAccentChair(colorHex, finish, textures);
    case 'coffee_table':
      return buildCoffeeTable(colorHex, finish, textures);
    case 'side_table':
      return buildSideTable(colorHex, finish, textures);
    case 'wardrobe':
      return buildWardrobe(colorHex, finish, textures);
    case 'bookshelf':
      return buildBookshelf(colorHex, finish, textures);
    case 'tv_console':
      return buildTvConsole(colorHex, finish, textures);
    case 'area_rug':
      return buildAreaRug(colorHex, 'fabric', textures, 2.8, 2.2);
    case 'art_frame':
      return buildArtFrame(colorHex, finish, textures, 'abstract', 1.25, 1.55);
    case 'floor_lamp':
      return buildFloorLamp(colorHex, finish, textures);
    case 'olive_plant':
      return buildOlivePlant(colorHex, finish, textures);
    case 'ottoman':
      return buildOttoman(colorHex, finish, textures);
    case 'vanity':
      return buildVanity(colorHex, finish, textures);
    case 'bathtub':
      return buildBathtub(colorHex, finish, textures);
    case 'dining_set':
      return buildDiningSet(colorHex, finish, textures);
    default:
      return buildAccentChair(colorHex, finish, textures);
  }
}

export function getReconstructedCameraPresets(bp: ReconstructedRoomBlueprint): CameraPreset[] {
  const w = bp.widthMeters;
  const d = bp.depthMeters;
  const h = bp.heightMeters;
  return [
    {
      id: 'overview',
      label: 'منظور الغرفة',
      position: [w * 0.72, h * 1.15, d * 1.08],
      target: [0, h * 0.32, 0],
      showRoof: false,
    },
    {
      id: 'front',
      label: 'واجهة مباشرة',
      position: [0, h * 0.56, d * 1.12],
      target: [0, h * 0.34, -d * 0.15],
      showRoof: true,
    },
    {
      id: 'corner_left',
      label: 'زاوية يسار',
      position: [-w * 0.42, h * 0.62, d * 0.78],
      target: [w * 0.1, h * 0.32, -d * 0.15],
      showRoof: true,
    },
    {
      id: 'corner_right',
      label: 'زاوية يمين',
      position: [w * 0.42, h * 0.62, d * 0.78],
      target: [-w * 0.1, h * 0.32, -d * 0.15],
      showRoof: true,
    },
    {
      id: 'top',
      label: 'مخطط علوي',
      position: [0.01, Math.max(w, d) * 1.45, 0.8],
      target: [0, 0, 0],
      showRoof: false,
    },
  ];
}

export function buildReconstructedRoomIntoScene(
  bp: ReconstructedRoomBlueprint,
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

  const w = THREE.MathUtils.clamp(bp.widthMeters || 5.2, 3.0, 14.0);
  const d = THREE.MathUtils.clamp(bp.depthMeters || 4.8, 3.0, 14.0);
  const h = THREE.MathUtils.clamp(bp.heightMeters || 3.1, 2.5, 4.8);

  const arch = ctx.architectureGroup;
  const roof = ctx.roofGroup;
  const furn = ctx.furnitureGroup;

  const wallMat = new THREE.MeshStandardMaterial({
    color: bp.wallColorHex || '#e6dfd4',
    roughness: 0.78,
  });
  const accentWallMat = new THREE.MeshStandardMaterial({
    color: bp.accentWallColorHex || bp.wallColorHex || '#45352e',
    roughness: 0.74,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: '#f3eee6', roughness: 0.6 });
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });

  // Main Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  arch.add(floor);
  ctx.floorMeshes.push(floor);
  applyFloorStyle(ctx.floorMeshes, bp.floorStyle || 'oak', textures);

  // Back wall (-Z), Left wall (-X), Right wall (+X) — Front (+Z) remains cutaway open for viewing
  const wallThick = 0.22;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallThick * 2, h, wallThick), accentWallMat);
  backWall.position.set(0, h / 2, -d / 2 - wallThick / 2);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  arch.add(backWall);
  ctx.wallMeshes.push(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, h, d), wallMat);
  leftWall.position.set(-w / 2 - wallThick / 2, h / 2, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  arch.add(leftWall);
  ctx.wallMeshes.push(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, h, d), wallMat);
  rightWall.position.set(w / 2 + wallThick / 2, h / 2, 0);
  rightWall.receiveShadow = true;
  rightWall.castShadow = true;
  arch.add(rightWall);
  ctx.wallMeshes.push(rightWall);

  // Architectural Baseboards
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.03), baseboardMat);
  baseBack.position.set(0, 0.05, -d / 2 + 0.015);
  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, d), baseboardMat);
  baseLeft.position.set(-w / 2 + 0.015, 0.05, 0);
  const baseRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, d), baseboardMat);
  baseRight.position.set(w / 2 - 0.015, 0.05, 0);
  arch.add(baseBack, baseLeft, baseRight);

  // Window with Sheer Curtains
  if (bp.hasWindow) {
    const winW = Math.min(2.6, (bp.windowWall === 'back' ? w : d) * 0.45);
    const winH = h * 0.66;
    const winGroup = new THREE.Group();
    if (bp.windowWall === 'left') {
      winGroup.position.set(-w / 2 + 0.03, h * 0.54, 0);
      winGroup.rotation.y = Math.PI / 2;
    } else if (bp.windowWall === 'right') {
      winGroup.position.set(w / 2 - 0.03, h * 0.54, 0);
      winGroup.rotation.y = -Math.PI / 2;
    } else {
      winGroup.position.set(0, h * 0.54, -d / 2 + 0.03);
    }

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(winW, winH),
      new THREE.MeshBasicMaterial({ color: '#fffaf2' })
    );
    winGroup.add(glow);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#242120', roughness: 0.4 });
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.06), frameMat);
    winGroup.add(mullion);

    const curtainMat = new THREE.MeshStandardMaterial({
      color: '#f2ece2',
      roughness: 0.9,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    for (const cx of [-winW * 0.36, winW * 0.36]) {
      const curt = new THREE.Mesh(new THREE.PlaneGeometry(winW * 0.32, winH + 0.35), curtainMat);
      curt.position.set(cx, -0.1, 0.08);
      winGroup.add(curt);
    }
    arch.add(winGroup);
  }

  // Ceiling + Cove Strip + Pendant Lamp
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(w + wallThick * 2, 0.22, d + wallThick),
    new THREE.MeshStandardMaterial({ color: '#f4efe7', roughness: 0.85 })
  );
  ceiling.position.set(0, h + 0.11, -wallThick / 2);
  roof.add(ceiling);

  const cove = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.65, 0.12, d * 0.65),
    new THREE.MeshStandardMaterial({ color: '#faf6ef', roughness: 0.8 })
  );
  cove.position.set(0, h - 0.06, 0);
  roof.add(cove);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
  const ledBack = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.03, 0.04), ledMat);
  ledBack.position.set(0, h - 0.03, -d * 0.325);
  roof.add(ledBack);
  ctx.warmStripMeshes.push(ledBack);

  const pendant = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.36, 0.18, 24),
    createMaterialForFinish('#f4efe8', 'fabric', textures)
  );
  pendant.position.set(0, h - 0.52, 0);
  roof.add(pendant);

  // Room Point Lights
  const mainPl = new THREE.PointLight(0xffb86c, 1.05, Math.max(w, d) * 2.2);
  mainPl.position.set(0, h - 0.65, 0);
  ctx.scene.add(mainPl);
  ctx.pendantLight = mainPl;

  const fillPl = new THREE.PointLight(0xffa64d, 0.75, Math.max(w, d) * 1.8);
  fillPl.position.set(0, h * 0.65, -d * 0.25);
  ctx.scene.add(fillPl);
  ctx.warmStripLights.push(fillPl);

  // Spawn & Register Every Detected Item
  const roomLabel = bp.roomTypeAr || 'الغرفة المحللة';
  (bp.items || []).forEach((itemSpec) => {
    const obj = instantiateDetectedItem(
      itemSpec.type,
      itemSpec.colorHex || '#f4efe8',
      itemSpec.finish || 'fabric',
      textures
    );

    const sx = THREE.MathUtils.clamp(itemSpec.widthScale || 1, 0.55, 1.85);
    const sy = THREE.MathUtils.clamp(itemSpec.heightScale || 1, 0.65, 1.6);
    const sz = THREE.MathUtils.clamp(itemSpec.depthScale || 1, 0.55, 1.85);
    obj.scale.set(sx, sy, sz);

    const margin = itemSpec.type === 'art_frame' ? 0.08 : 0.35;
    const clampedX = THREE.MathUtils.clamp(itemSpec.x || 0, -w / 2 + margin, w / 2 - margin);
    const clampedZ = THREE.MathUtils.clamp(itemSpec.z || 0, -d / 2 + margin, d / 2 - margin);
    const yPos = itemSpec.type === 'art_frame' ? h * 0.38 : 0;

    obj.position.set(clampedX, yPos, clampedZ);
    obj.rotation.y = THREE.MathUtils.degToRad(itemSpec.rotationDeg || 0);

    furn.add(obj);
    registerFurniture(
      obj,
      itemSpec.nameAr || 'عنصر أثاث',
      roomLabel,
      itemSpec.type,
      itemSpec.colorHex || '#f4efe8',
      itemSpec.finish || 'fabric',
      ctx.interactiveItems,
      true
    );
  });
}
