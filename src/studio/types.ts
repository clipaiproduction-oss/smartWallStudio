import type * as THREE from 'three';

export type TemplateId =
  | 'warm_modern'
  | 'neoclassic'
  | 'chic_boho'
  | 'industrial_loft'
  | 'japandi'
  | 'scandinavian'
  | 'art_deco'
  | 'modern_coastal'
  | 'dark_luxury'
  | 'compact_studio';

export type LightingMood = 'daylight' | 'golden' | 'night';

export type MaterialFinish = 'fabric' | 'velvet' | 'leather' | 'marble' | 'wood' | 'metal';

export type FloorStyle = 'walnut' | 'oak' | 'marble_light' | 'marble_dark' | 'concrete' | 'whitewash';

export type TransformMode = 'translate' | 'rotate' | 'scale';

export type SnapStep = 0 | 0.1 | 0.25;

export type CatalogItemType =
  | 'accent_chair'
  | 'floor_lamp'
  | 'olive_plant'
  | 'coffee_table'
  | 'area_rug'
  | 'art_frame'
  | 'bookshelf'
  | 'side_table'
  | 'ottoman';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  showRoof: boolean;
}

export interface TemplateMetadata {
  id: TemplateId;
  nameAr: string;
  nameEn: string;
  styleTag: string;
  description: string;
  palette: [string, string, string];
  defaultFloor: FloorStyle;
  defaultWallHex: string;
  defaultMood: LightingMood;
  cameraPresets: CameraPreset[];
}

export interface FurnitureSnapshot {
  id: string;
  name: string;
  room: string;
  catalogType: string;
  colorHex: string;
  finish: MaterialFinish;
  visible: boolean;
  dimensions: { w: number; d: number; h: number };
  position: [number, number, number];
  rotationY: number;
  scale: [number, number, number];
  isAddedItem?: boolean;
}

export type StudioSection = 'studio' | 'photo3d';

export type ApiProvider = 'gemini' | 'openrouter';

export interface ProviderModelOption {
  id: string;
  label: string;
  tier: 'free' | 'paid';
  supportsVision: boolean;
  supportsPrompt: boolean;
}

export interface ProviderPreferences {
  activeProvider: ApiProvider;
  geminiModel: string;
  openrouterModel: string;
  customPrompt: string;
}

export type ReconstructedItemType =
  | 'bed_king'
  | 'bed_single'
  | 'sofa_3seat'
  | 'accent_chair'
  | 'coffee_table'
  | 'side_table'
  | 'wardrobe'
  | 'bookshelf'
  | 'tv_console'
  | 'area_rug'
  | 'art_frame'
  | 'floor_lamp'
  | 'olive_plant'
  | 'ottoman'
  | 'vanity'
  | 'bathtub'
  | 'dining_set';

export interface ReconstructedBlueprintItem {
  type: ReconstructedItemType;
  nameAr: string;
  x: number;
  z: number;
  rotationDeg: number;
  widthScale: number;
  depthScale: number;
  heightScale: number;
  colorHex: string;
  finish: MaterialFinish;
}

export interface ReconstructedRoomBlueprint {
  roomTypeAr: string;
  summaryAr: string;
  widthMeters: number;
  depthMeters: number;
  heightMeters: number;
  wallColorHex: string;
  accentWallColorHex: string;
  floorStyle: FloorStyle;
  lightingMood: LightingMood;
  hasWindow: boolean;
  windowWall: 'back' | 'left' | 'right';
  items: ReconstructedBlueprintItem[];
}

export interface ProjectSaveData {
  version: 2;
  savedAt: string;
  templateId: TemplateId;
  lightingMood: LightingMood;
  lightsOn: boolean;
  roofVisible: boolean;
  floorStyle: FloorStyle;
  wallColorHex: string;
  items: FurnitureSnapshot[];
  reconstructedBlueprint?: ReconstructedRoomBlueprint | null;
}

export interface CatalogDefinition {
  type: CatalogItemType;
  nameAr: string;
  nameEn: string;
  defaultRoom: string;
  defaultColor: string;
  defaultFinish: MaterialFinish;
  dimsHint: string;
}

export interface RegisteredFurnitureUserData {
  isFurnitureRoot: true;
  id: string;
  furnitureName: string;
  roomName: string;
  catalogType: string;
  colorHex: string;
  finish: MaterialFinish;
  isAddedItem?: boolean;
}

export interface ActiveSceneContext {
  scene: THREE.Scene;
  architectureGroup: THREE.Group;
  roofGroup: THREE.Group;
  furnitureGroup: THREE.Group;
  interactiveItems: THREE.Object3D[];
  warmStripLights: THREE.PointLight[];
  warmStripMeshes: THREE.Mesh[];
  accentStripLights: THREE.PointLight[];
  accentStripMeshes: THREE.Mesh[];
  pendantLight: THREE.PointLight | null;
  floorMeshes: THREE.Mesh[];
  wallMeshes: THREE.Mesh[];
}
