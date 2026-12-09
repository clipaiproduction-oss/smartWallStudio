import * as THREE from 'three';
import type { FloorStyle, MaterialFinish } from './types';
import type { StudioTexturePack } from './textures';

export interface DesignerPaletteColor {
  name: string;
  hex: string;
}

export const DESIGNER_PALETTE: DesignerPaletteColor[] = [
  { name: 'كريمي بوكليه', hex: '#f4efe8' },
  { name: 'خشب جوزي', hex: '#4b3629' },
  { name: 'بلوط طبيعي', hex: '#bfa07a' },
  { name: 'أزرق كحلي', hex: '#2e415c' },
  { name: 'أخضر زمردي', hex: '#1e5245' },
  { name: 'أخضر زيتوني', hex: '#566343' },
  { name: 'تيراكوتا دافئ', hex: '#b56345' },
  { name: 'جملي جلدي', hex: '#b58b63' },
  { name: 'رمادي رملي', hex: '#9e978e' },
  { name: 'أسود فحمي', hex: '#262322' },
];

export const WALL_PALETTE: DesignerPaletteColor[] = [
  { name: 'إسبريسو داكن', hex: '#45352e' },
  { name: 'بيج دافئ', hex: '#d9cfc1' },
  { name: 'كريمي كلاسيك', hex: '#efe8dc' },
  { name: 'أبيض سكندنافي', hex: '#f4f4f2' },
  { name: 'أخضر سيج هادئ', hex: '#9ba898' },
  { name: 'أزرق ساحلي', hex: '#8aa4b5' },
  { name: 'فحمي فخم', hex: '#222224' },
];

export const FINISH_LABELS: Record<MaterialFinish, string> = {
  fabric: 'قماش بوكليه مطفي',
  velvet: 'مخمل فاخر (Velvet)',
  leather: 'جلد طبيعي (Leather)',
  marble: 'رخام لامع (Marble)',
  wood: 'خشب طبيعي (Wood)',
  metal: 'معدن مصقول (Metal)',
};

export const FLOOR_LABELS: Record<FloorStyle, string> = {
  walnut: 'باركيه جوزي',
  oak: 'باركيه بلوط فاتح',
  marble_light: 'رخام كالاكاتا أبيض',
  marble_dark: 'رخام نيرو ماركينا',
  concrete: 'خرسانة صناعية',
  whitewash: 'خشب ساحلي أبيض',
};

export function createMaterialForFinish(
  hexColor: string,
  finish: MaterialFinish,
  textures: StudioTexturePack
): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  const color = new THREE.Color(hexColor);

  switch (finish) {
    case 'velvet':
      return new THREE.MeshPhysicalMaterial({
        color,
        map: textures.velvet.map,
        bumpMap: textures.velvet.bumpMap,
        bumpScale: 0.015,
        roughness: 0.78,
        metalness: 0.0,
        sheen: 0.9,
        sheenRoughness: 0.45,
        sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.35),
      });

    case 'leather':
      return new THREE.MeshPhysicalMaterial({
        color,
        map: textures.leather.map,
        bumpMap: textures.leather.bumpMap,
        bumpScale: 0.012,
        roughnessMap: textures.leather.roughnessMap,
        roughness: 0.44,
        metalness: 0.04,
        clearcoat: 0.18,
        clearcoatRoughness: 0.45,
      });

    case 'marble':
      return new THREE.MeshPhysicalMaterial({
        color,
        map: textures.marbleLight.map,
        bumpMap: textures.marbleLight.bumpMap,
        bumpScale: 0.004,
        roughnessMap: textures.marbleLight.roughnessMap,
        roughness: 0.18,
        metalness: 0.04,
        clearcoat: 0.75,
        clearcoatRoughness: 0.14,
      });

    case 'wood':
      return new THREE.MeshStandardMaterial({
        color,
        map: textures.walnut.map,
        bumpMap: textures.walnut.bumpMap,
        bumpScale: 0.014,
        roughnessMap: textures.walnut.roughnessMap,
        roughness: 0.54,
        metalness: 0.02,
      });

    case 'metal':
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.22,
        metalness: 0.92,
        anisotropy: 0.75,
        clearcoat: 0.2,
      });

    case 'fabric':
    default:
      return new THREE.MeshStandardMaterial({
        color,
        map: textures.boucle.map,
        bumpMap: textures.boucle.bumpMap,
        bumpScale: 0.018,
        roughnessMap: textures.boucle.roughnessMap,
        roughness: 0.9,
        metalness: 0.0,
      });
  }
}

export function applyColorToFurniture(item: THREE.Object3D, hexColor: string): void {
  const targetColor = new THREE.Color(hexColor);
  item.userData.colorHex = hexColor;
  item.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const role = mesh.userData.materialRole as string | undefined;
      if (role === 'glass' || role === 'emissive' || role === 'foliage' || role === 'preserve') {
        return;
      }
      if (role && role !== 'primary') {
        return;
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m && 'color' in m && m.color instanceof THREE.Color) {
          m.color.copy(targetColor);
        }
      });
    }
  });
}

export function applyFinishToFurniture(
  item: THREE.Object3D,
  finish: MaterialFinish,
  textures: StudioTexturePack
): void {
  const hexColor = (item.userData.colorHex as string) || '#f4efe8';
  item.userData.finish = finish;

  item.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const role = mesh.userData.materialRole as string | undefined;
      if (role === 'glass' || role === 'emissive' || role === 'foliage' || role === 'preserve') {
        return;
      }
      if (role && role !== 'primary') {
        return;
      }
      const oldMat = mesh.material;
      const newMat = createMaterialForFinish(hexColor, finish, textures);
      mesh.material = newMat;
      if (Array.isArray(oldMat)) {
        oldMat.forEach((m) => m.dispose());
      } else if (oldMat) {
        oldMat.dispose();
      }
    }
  });
}

export function applyFloorStyle(
  floorMeshes: THREE.Mesh[],
  style: FloorStyle,
  textures: StudioTexturePack
): void {
  let set = textures.walnut;
  let color = '#8b7360';
  let roughness = 0.56;
  let metalness = 0.02;

  switch (style) {
    case 'oak':
      set = textures.oak;
      color = '#d9c4a6';
      roughness = 0.58;
      break;
    case 'marble_light':
      set = textures.marbleLight;
      color = '#f7f4ef';
      roughness = 0.2;
      metalness = 0.05;
      break;
    case 'marble_dark':
      set = textures.marbleDark;
      color = '#ffffff';
      roughness = 0.16;
      metalness = 0.06;
      break;
    case 'concrete':
      set = textures.concrete;
      color = '#9b9c98';
      roughness = 0.78;
      break;
    case 'whitewash':
      set = textures.whitewash;
      color = '#ebe6de';
      roughness = 0.64;
      break;
    case 'walnut':
    default:
      set = textures.walnut;
      color = '#7d6b5d';
      roughness = 0.55;
      break;
  }

  floorMeshes.forEach((mesh) => {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat) return;
    mat.map = set.map;
    mat.bumpMap = set.bumpMap;
    mat.bumpScale = 0.015;
    mat.roughnessMap = set.roughnessMap;
    mat.color.set(color);
    mat.roughness = roughness;
    mat.metalness = metalness;
    mat.needsUpdate = true;
  });
}

export function applyWallColor(wallMeshes: THREE.Mesh[], hexColor: string): void {
  wallMeshes.forEach((mesh) => {
    if (mesh.userData.preserveWallMaterial) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat && mat.color) {
      mat.color.set(hexColor);
      mat.needsUpdate = true;
    }
  });
}
