import * as THREE from 'three';
import type { TransformControls } from 'three/addons/controls/TransformControls.js';
import type {
  FloorStyle,
  FurnitureSnapshot,
  LightingMood,
  MaterialFinish,
  ProjectSaveData,
  ReconstructedRoomBlueprint,
  TemplateId,
} from './types';
import { computeItemDimensions } from './furnitureFactory';
import { FINISH_LABELS } from './materials';

export function buildFurnitureSnapshots(items: THREE.Object3D[]): FurnitureSnapshot[] {
  return items.map((obj) => {
    const dims = computeItemDimensions(obj);
    return {
      id: String(obj.userData.id || ''),
      name: String(obj.userData.furnitureName || 'عنصر'),
      room: String(obj.userData.roomName || 'عام'),
      catalogType: String(obj.userData.catalogType || 'accent_chair'),
      colorHex: String(obj.userData.colorHex || '#f4efe8'),
      finish: (obj.userData.finish as MaterialFinish) || 'fabric',
      visible: obj.visible,
      dimensions: dims,
      position: [
        Number(obj.position.x.toFixed(3)),
        Number(obj.position.y.toFixed(3)),
        Number(obj.position.z.toFixed(3)),
      ],
      rotationY: Number(obj.rotation.y.toFixed(4)),
      scale: [
        Number(obj.scale.x.toFixed(3)),
        Number(obj.scale.y.toFixed(3)),
        Number(obj.scale.z.toFixed(3)),
      ],
      isAddedItem: Boolean(obj.userData.isAddedItem),
    };
  });
}

export function exportCleanSnapshotPng(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  transformControls: TransformControls,
  selectionBox: THREE.BoxHelper,
  gridHelper: THREE.GridHelper,
  selectedItem: THREE.Object3D | null,
  isSoftwareGl: boolean
): void {
  const prevWidth = renderer.domElement.clientWidth || window.innerWidth;
  const prevHeight = renderer.domElement.clientHeight || window.innerHeight;
  const prevGridVis = gridHelper.visible;
  const prevBoxVis = selectionBox.visible;

  transformControls.detach();
  selectionBox.visible = false;
  gridHelper.visible = false;

  const targetW = isSoftwareGl ? 1920 : 2560;
  const targetH = Math.round((targetW * prevHeight) / Math.max(1, prevWidth));

  camera.aspect = targetW / targetH;
  camera.updateProjectionMatrix();
  renderer.setSize(targetW, targetH, false);
  renderer.render(scene, camera);

  const dataUrl = renderer.domElement.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `interior-studio-4k-${Date.now()}.png`;
  link.href = dataUrl;
  link.click();

  // Restore viewport dimensions & gizmo state
  camera.aspect = prevWidth / Math.max(1, prevHeight);
  camera.updateProjectionMatrix();
  renderer.setSize(prevWidth, prevHeight, false);
  gridHelper.visible = prevGridVis;
  if (selectedItem && selectedItem.visible) {
    transformControls.attach(selectedItem);
    selectionBox.setFromObject(selectedItem);
    selectionBox.visible = prevBoxVis;
  }
  renderer.render(scene, camera);
}

export function exportBomCsv(items: THREE.Object3D[], templateNameAr: string): void {
  const snapshots = buildFurnitureSnapshots(items).filter((i) => i.visible);
  const headers = [
    '#',
    'اسم القطعة',
    'الغرفة',
    'العرض (م)',
    'العمق (م)',
    'الارتفاع (م)',
    'الخامة',
    'كود اللون (HEX)',
    'الموقع X (م)',
    'الموقع Z (م)',
  ];

  const rows = snapshots.map((item, idx) => [
    String(idx + 1),
    `"${item.name.replace(/"/g, '""')}"`,
    `"${item.room.replace(/"/g, '""')}"`,
    item.dimensions.w.toFixed(2),
    item.dimensions.d.toFixed(2),
    item.dimensions.h.toFixed(2),
    `"${FINISH_LABELS[item.finish] || item.finish}"`,
    item.colorHex.toUpperCase(),
    item.position[0].toFixed(2),
    item.position[2].toFixed(2),
  ]);

  const csvContent =
    '\uFEFF' +
    `# جدول حصر الكميات والمواصفات — ${templateNameAr}\n` +
    [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `BOM-Spec-Sheet-${Date.now()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadProjectJson(params: {
  templateId: TemplateId;
  lightingMood: LightingMood;
  lightsOn: boolean;
  roofVisible: boolean;
  floorStyle: FloorStyle;
  wallColorHex: string;
  items: THREE.Object3D[];
  reconstructedBlueprint?: ReconstructedRoomBlueprint | null;
}): void {
  const payload: ProjectSaveData = {
    version: 2,
    savedAt: new Date().toISOString(),
    templateId: params.templateId,
    lightingMood: params.lightingMood,
    lightsOn: params.lightsOn,
    roofVisible: params.roofVisible,
    floorStyle: params.floorStyle,
    wallColorHex: params.wallColorHex,
    items: buildFurnitureSnapshots(params.items),
    reconstructedBlueprint: params.reconstructedBlueprint || null,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `interior-project-${params.reconstructedBlueprint ? 'photo3d' : params.templateId}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
