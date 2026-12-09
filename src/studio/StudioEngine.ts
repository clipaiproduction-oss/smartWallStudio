import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import type {
  ActiveSceneContext,
  CameraPreset,
  CatalogItemType,
  FloorStyle,
  FurnitureSnapshot,
  LightingMood,
  MaterialFinish,
  ProjectSaveData,
  ReconstructedRoomBlueprint,
  SnapStep,
  TemplateId,
  TransformMode,
} from './types';
import { createStudioTexturePack, type StudioTexturePack } from './textures';
import {
  applyColorToFurniture,
  applyFinishToFurniture,
  applyFloorStyle,
  applyWallColor,
} from './materials';
import {
  buildFurnitureSnapshots,
  downloadProjectJson,
  exportBomCsv,
  exportCleanSnapshotPng,
} from './exporters';
import {
  computeItemDimensions,
  registerFurniture,
  spawnCatalogItem,
} from './furnitureFactory';
import { applyLightingMood, createStudioLighting, type StudioLightRig } from './lighting';
import { buildTemplateIntoScene, disposeObjectTree, TEMPLATES } from './templates';
import {
  buildReconstructedRoomIntoScene,
  getReconstructedCameraPresets,
} from './photoReconstruction';

export interface StudioStateSnapshot {
  templateId: TemplateId;
  reconstructedBlueprint: ReconstructedRoomBlueprint | null;
  cameraPresets: CameraPreset[];
  lightingMood: LightingMood;
  lightsOn: boolean;
  roofVisible: boolean;
  floorStyle: FloorStyle;
  wallColorHex: string;
  transformMode: TransformMode;
  snapStep: SnapStep;
  selectedId: string | null;
  selectedItem: FurnitureSnapshot | null;
  items: FurnitureSnapshot[];
  canUndo: boolean;
  canRedo: boolean;
  webglError: string | null;
}

type UndoEntry =
  | {
      type: 'transform';
      itemId: string;
      oldPos: [number, number, number];
      oldRotY: number;
      oldScale: [number, number, number];
      newPos: [number, number, number];
      newRotY: number;
      newScale: [number, number, number];
    }
  | { type: 'visibility'; itemId: string; oldVis: boolean; newVis: boolean }
  | { type: 'color'; itemId: string; oldHex: string; newHex: string }
  | { type: 'finish'; itemId: string; oldFinish: MaterialFinish; newFinish: MaterialFinish }
  | { type: 'spawn'; item: THREE.Object3D }
  | { type: 'delete'; item: THREE.Object3D }
  | { type: 'floor'; oldFloor: FloorStyle; newFloor: FloorStyle }
  | { type: 'wall'; oldWall: string; newWall: string }
  | { type: 'template'; oldTemplate: TemplateId; newTemplate: TemplateId };

export class StudioEngine {
  private container: HTMLElement;
  private onStateChange: (snapshot: StudioStateSnapshot) => void;
  private onToast: (msg: string) => void;

  private isSoftwareGl = false;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private transformControls!: TransformControls;
  private selectionBox!: THREE.BoxHelper;
  private gridHelper!: THREE.GridHelper;
  private textures!: StudioTexturePack;
  private lightRig!: StudioLightRig;
  private ctx!: ActiveSceneContext;

  private templateId: TemplateId = 'warm_modern';
  private reconstructedBlueprint: ReconstructedRoomBlueprint | null = null;
  private lightingMood: LightingMood = 'golden';
  private lightsOn = true;
  private roofVisible = true;
  private floorStyle: FloorStyle = 'walnut';
  private wallColorHex = '#45352e';
  private transformMode: TransformMode = 'translate';
  private snapStep: SnapStep = 0;

  private selectedItem: THREE.Object3D | null = null;
  private undoStack: UndoEntry[] = [];
  private redoStack: UndoEntry[] = [];

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private isDraggingGizmo = false;
  private dragStartState: {
    pos: [number, number, number];
    rotY: number;
    scale: [number, number, number];
  } | null = null;

  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;
  private clock = new THREE.Clock();

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;
  private webglError: string | null = null;

  constructor(
    container: HTMLElement,
    onStateChange: (snapshot: StudioStateSnapshot) => void,
    onToast: (msg: string) => void
  ) {
    this.container = container;
    this.onStateChange = onStateChange;
    this.onToast = onToast;
    this.init();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private init(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    if (this.isSoftwareGl) {
      document.documentElement.classList.add('software-gl');
    }

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#181310');
    this.scene.fog = new THREE.FogExp2('#181310', 0.011);

    this.camera = new THREE.PerspectiveCamera(45, width / Math.max(1, height), 0.1, 140);
    this.camera.position.set(11.0, 11.2, 14.2);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      this.webglError = 'تعذر تهيئة محرك WebGL ثلاثي الأبعاد على هذا المتصفح.';
      this.emitState();
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(-1.5, 1.1, 1.5);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 32;
    this.controls.addEventListener('start', () => {
      // Cancel scripted camera fly-to when user grabs the viewport
      this.targetCamPos = null;
      this.targetLookAt = null;
    });
    this.controls.addEventListener('change', () => this.requestRender());

    this.transformControls = new TransformControls(this.camera, canvas);
    this.transformControls.setSize(0.85);
    this.applyGizmoAxisConstraints();
    this.transformControls.addEventListener('dragging-changed', (event) => {
      this.isDraggingGizmo = Boolean(event.value);
      this.controls.enabled = !this.isDraggingGizmo;

      if (this.isDraggingGizmo && this.selectedItem) {
        this.dragStartState = {
          pos: [this.selectedItem.position.x, this.selectedItem.position.y, this.selectedItem.position.z],
          rotY: this.selectedItem.rotation.y,
          scale: [this.selectedItem.scale.x, this.selectedItem.scale.y, this.selectedItem.scale.z],
        };
      } else if (!this.isDraggingGizmo && this.selectedItem && this.dragStartState) {
        const endPos: [number, number, number] = [
          this.selectedItem.position.x,
          this.selectedItem.position.y,
          this.selectedItem.position.z,
        ];
        const endRot = this.selectedItem.rotation.y;
        const endScale: [number, number, number] = [
          this.selectedItem.scale.x,
          this.selectedItem.scale.y,
          this.selectedItem.scale.z,
        ];
        this.pushUndo({
          type: 'transform',
          itemId: String(this.selectedItem.userData.id),
          oldPos: this.dragStartState.pos,
          oldRotY: this.dragStartState.rotY,
          oldScale: this.dragStartState.scale,
          newPos: endPos,
          newRotY: endRot,
          newScale: endScale,
        });
        this.dragStartState = null;
        this.emitState();
      }
      this.requestRender();
    });

    this.transformControls.addEventListener('change', () => {
      if (this.selectionBox && this.selectedItem) {
        this.selectionBox.update();
      }
      this.requestRender();
    });
    this.scene.add(this.transformControls.getHelper());

    this.selectionBox = new THREE.BoxHelper(new THREE.Object3D(), 0xffb74d);
    this.selectionBox.visible = false;
    this.scene.add(this.selectionBox);

    this.gridHelper = new THREE.GridHelper(18, 36, 0xd49a4c, 0x3b3530);
    this.gridHelper.position.set(-1.5, 0.002, 1.5);
    this.gridHelper.visible = false;
    this.scene.add(this.gridHelper);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createStudioTexturePack(maxAniso);
    this.lightRig = createStudioLighting(this.scene, this.renderer, this.isSoftwareGl);

    const architectureGroup = new THREE.Group();
    const roofGroup = new THREE.Group();
    const furnitureGroup = new THREE.Group();
    this.scene.add(architectureGroup, roofGroup, furnitureGroup);

    this.ctx = {
      scene: this.scene,
      architectureGroup,
      roofGroup,
      furnitureGroup,
      interactiveItems: [],
      warmStripLights: [],
      warmStripMeshes: [],
      accentStripLights: [],
      accentStripMeshes: [],
      pendantLight: null,
      floorMeshes: [],
      wallMeshes: [],
    };

    this.loadTemplateInternal('warm_modern', false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);

    this.requestRender();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.webglError = 'توقف عرض WebGL مؤقتاً، جارٍ محاولة الاستعادة...';
    this.emitState();
  };

  private handleContextRestored = (): void => {
    this.webglError = null;
    this.emitState();
    this.requestRender();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.isDraggingGizmo) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const visibleItems = this.ctx.interactiveItems.filter((i) => i.visible);
    const intersects = this.raycaster.intersectObjects(visibleItems, true);

    if (intersects.length > 0) {
      let target: THREE.Object3D | null = intersects[0].object;
      while (target && !target.userData.isFurnitureRoot) {
        target = target.parent;
      }
      if (target) {
        this.selectById(String(target.userData.id));
        return;
      }
    }
  };

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        this.redo();
      } else {
        this.undo();
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      this.redo();
    } else if (e.key === 'Escape') {
      this.selectById(null);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedItem) {
      this.deleteSelected();
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public requestRender(): void {
    if (this.disposed || !this.renderer) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      const delta = Math.min(0.1, this.clock.getDelta() || 0.016);

      let keepAnimating = false;
      if (this.targetCamPos && this.targetLookAt) {
        const lambda = 6.5;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, lambda, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, lambda, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, lambda, delta);

        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetLookAt.x, lambda, delta);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetLookAt.y, lambda, delta);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetLookAt.z, lambda, delta);

        if (this.camera.position.distanceTo(this.targetCamPos) < 0.04) {
          this.camera.position.copy(this.targetCamPos);
          this.controls.target.copy(this.targetLookAt);
          this.targetCamPos = null;
          this.targetLookAt = null;
        } else {
          keepAnimating = true;
        }
      }

      const dampingChanged = this.controls.update();
      if (dampingChanged) keepAnimating = true;

      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || keepAnimating) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  private applyGizmoAxisConstraints(): void {
    this.transformControls.setMode(this.transformMode);
    if (this.transformMode === 'translate') {
      this.transformControls.showX = true;
      this.transformControls.showY = false;
      this.transformControls.showZ = true;
    } else if (this.transformMode === 'rotate') {
      this.transformControls.showX = false;
      this.transformControls.showY = true;
      this.transformControls.showZ = false;
    } else {
      this.transformControls.showX = true;
      this.transformControls.showY = true;
      this.transformControls.showZ = true;
    }
    this.transformControls.setTranslationSnap(this.snapStep > 0 ? this.snapStep : null);
    this.transformControls.setRotationSnap(this.snapStep > 0 ? THREE.MathUtils.degToRad(15) : null);
    this.transformControls.setScaleSnap(this.snapStep > 0 ? 0.05 : null);
  }

  private findItemById(id: string): THREE.Object3D | null {
    return this.ctx.interactiveItems.find((i) => i.userData.id === id) || null;
  }

  private pushUndo(entry: UndoEntry): void {
    this.undoStack.push(entry);
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  private emitState(): void {
    const items = this.ctx ? buildFurnitureSnapshots(this.ctx.interactiveItems) : [];
    const selectedId = this.selectedItem ? String(this.selectedItem.userData.id) : null;
    const selectedSnap = selectedId ? items.find((i) => i.id === selectedId) || null : null;
    const activeMeta = TEMPLATES.find((t) => t.id === this.templateId) || TEMPLATES[0];
    const cameraPresets = this.reconstructedBlueprint
      ? getReconstructedCameraPresets(this.reconstructedBlueprint)
      : activeMeta.cameraPresets;

    this.onStateChange({
      templateId: this.templateId,
      reconstructedBlueprint: this.reconstructedBlueprint,
      cameraPresets,
      lightingMood: this.lightingMood,
      lightsOn: this.lightsOn,
      roofVisible: this.roofVisible,
      floorStyle: this.floorStyle,
      wallColorHex: this.wallColorHex,
      transformMode: this.transformMode,
      snapStep: this.snapStep,
      selectedId,
      selectedItem: selectedSnap,
      items,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      webglError: this.webglError,
    });
  }

  // ---------- PUBLIC STUDIO API ----------

  public loadTemplate(templateId: TemplateId, forceReload = false): void {
    if (templateId === this.templateId && !this.reconstructedBlueprint && !forceReload) return;
    if (!this.reconstructedBlueprint && templateId !== this.templateId) {
      const oldTemplate = this.templateId;
      this.pushUndo({ type: 'template', oldTemplate, newTemplate: templateId });
    }
    this.reconstructedBlueprint = null;
    this.loadTemplateInternal(templateId, true);
    const meta = TEMPLATES.find((t) => t.id === templateId);
    if (meta) this.onToast(`تم تفعيل قالب: ${meta.nameAr}`);
  }

  public loadReconstructedRoom(blueprint: ReconstructedRoomBlueprint): void {
    this.selectById(null);
    this.undoStack.length = 0;
    this.redoStack.length = 0;
    this.reconstructedBlueprint = blueprint;

    this.floorStyle = blueprint.floorStyle || 'oak';
    this.wallColorHex = blueprint.wallColorHex || '#e6dfd4';
    this.lightingMood = blueprint.lightingMood || 'golden';
    this.lightsOn = true;

    buildReconstructedRoomIntoScene(blueprint, this.ctx, this.textures);
    applyLightingMood(this.lightingMood, this.lightsOn, this.lightRig, this.ctx, this.renderer);

    const presets = getReconstructedCameraPresets(blueprint);
    const overview = presets[0];
    this.roofVisible = overview.showRoof;
    this.ctx.roofGroup.visible = this.roofVisible;
    this.moveCameraTo(overview.position, overview.target, overview.showRoof);

    this.emitState();
    this.requestRender();
    this.onToast(`تم بناء ${blueprint.roomTypeAr} ثلاثية الأبعاد بنجاح`);
  }

  private loadTemplateInternal(templateId: TemplateId, flyToOverview: boolean): void {
    this.selectById(null);
    this.templateId = templateId;
    const meta = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];

    this.floorStyle = meta.defaultFloor;
    this.wallColorHex = meta.defaultWallHex;
    this.lightingMood = meta.defaultMood;
    this.lightsOn = true;

    buildTemplateIntoScene(templateId, this.ctx, this.textures);
    applyLightingMood(this.lightingMood, this.lightsOn, this.lightRig, this.ctx, this.renderer);

    if (flyToOverview) {
      const overview = meta.cameraPresets[0];
      this.roofVisible = overview.showRoof;
      this.ctx.roofGroup.visible = this.roofVisible;
      this.moveCameraTo(overview.position, overview.target, overview.showRoof);
    } else {
      this.roofVisible = true;
      this.ctx.roofGroup.visible = true;
    }

    this.emitState();
    this.requestRender();
  }

  public moveCameraTo(pos: [number, number, number], target: [number, number, number], showRoof: boolean): void {
    this.roofVisible = showRoof;
    this.ctx.roofGroup.visible = showRoof;
    this.targetCamPos = new THREE.Vector3(...pos);
    this.targetLookAt = new THREE.Vector3(...target);
    this.clock.getDelta(); // reset delta
    this.emitState();
    this.requestRender();
  }

  public selectById(id: string | null): void {
    if (!id) {
      this.selectedItem = null;
      this.transformControls.detach();
      this.selectionBox.visible = false;
      this.emitState();
      this.requestRender();
      return;
    }

    const item = this.findItemById(id);
    if (!item) return;

    if (!item.visible) {
      item.visible = true;
    }
    this.selectedItem = item;
    this.transformControls.attach(item);
    this.selectionBox.setFromObject(item);
    this.selectionBox.visible = true;
    this.emitState();
    this.requestRender();
  }

  public setTransformMode(mode: TransformMode): void {
    this.transformMode = mode;
    this.applyGizmoAxisConstraints();
    this.emitState();
    this.requestRender();
  }

  public setSnapStep(step: SnapStep): void {
    this.snapStep = step;
    this.gridHelper.visible = step > 0;
    this.applyGizmoAxisConstraints();
    this.emitState();
    this.requestRender();
    this.onToast(step > 0 ? `تم تفعيل الالتقاط الشبكي (${step} م)` : 'تم إيقاف الالتقاط الشبكي');
  }

  public rotateSelected45(): void {
    if (!this.selectedItem) return;
    const oldPos: [number, number, number] = [
      this.selectedItem.position.x,
      this.selectedItem.position.y,
      this.selectedItem.position.z,
    ];
    const oldRotY = this.selectedItem.rotation.y;
    const oldScale: [number, number, number] = [
      this.selectedItem.scale.x,
      this.selectedItem.scale.y,
      this.selectedItem.scale.z,
    ];
    this.selectedItem.rotation.y += Math.PI / 4;
    this.selectionBox.update();
    this.pushUndo({
      type: 'transform',
      itemId: String(this.selectedItem.userData.id),
      oldPos,
      oldRotY,
      oldScale,
      newPos: oldPos,
      newRotY: this.selectedItem.rotation.y,
      newScale: oldScale,
    });
    this.emitState();
    this.requestRender();
  }

  public toggleItemVisibility(id: string): void {
    const item = this.findItemById(id);
    if (!item) return;
    const oldVis = item.visible;
    item.visible = !oldVis;
    this.pushUndo({ type: 'visibility', itemId: id, oldVis, newVis: item.visible });
    if (!item.visible && this.selectedItem === item) {
      this.selectById(null);
    } else {
      this.emitState();
      this.requestRender();
    }
    this.onToast(item.visible ? `تم إظهار: ${item.userData.furnitureName}` : `تم إخفاء: ${item.userData.furnitureName}`);
  }

  public showAllItems(): void {
    this.ctx.interactiveItems.forEach((i) => {
      i.visible = true;
    });
    this.emitState();
    this.requestRender();
    this.onToast('تم إظهار جميع عناصر التصميم');
  }

  public duplicateSelected(): void {
    if (!this.selectedItem) return;
    const clone = this.selectedItem.clone();
    clone.position.x += 0.65;
    clone.position.z += 0.65;
    this.ctx.furnitureGroup.add(clone);
    registerFurniture(
      clone,
      `${this.selectedItem.userData.furnitureName} (نسخة)`,
      String(this.selectedItem.userData.roomName),
      String(this.selectedItem.userData.catalogType || 'accent_chair'),
      String(this.selectedItem.userData.colorHex || '#f4efe8'),
      (this.selectedItem.userData.finish as MaterialFinish) || 'fabric',
      this.ctx.interactiveItems,
      true
    );
    this.pushUndo({ type: 'spawn', item: clone });
    this.selectById(String(clone.userData.id));
    this.onToast(`تم نسخ: ${this.selectedItem.userData.furnitureName}`);
  }

  public deleteSelected(): void {
    if (!this.selectedItem) return;
    const target = this.selectedItem;
    const name = String(target.userData.furnitureName);
    this.selectById(null);
    this.ctx.furnitureGroup.remove(target);
    const idx = this.ctx.interactiveItems.indexOf(target);
    if (idx !== -1) this.ctx.interactiveItems.splice(idx, 1);
    this.pushUndo({ type: 'delete', item: target });
    this.emitState();
    this.requestRender();
    this.onToast(`تم حذف: ${name}`);
  }

  public spawnCatalogFurniture(type: CatalogItemType): void {
    const { group, def, colorHex, finish } = spawnCatalogItem(type, this.textures);
    // Place near current orbit target on floor level y=0
    const spawnX = THREE.MathUtils.clamp(this.controls.target.x, -7, 3.5);
    const spawnZ = THREE.MathUtils.clamp(this.controls.target.z, -2, 6);
    group.position.set(spawnX, 0, spawnZ);
    this.ctx.furnitureGroup.add(group);
    registerFurniture(
      group,
      def.nameAr,
      def.defaultRoom,
      type,
      colorHex,
      finish,
      this.ctx.interactiveItems,
      true
    );
    this.pushUndo({ type: 'spawn', item: group });
    this.selectById(String(group.userData.id));
    this.onToast(`تمت إضافة: ${def.nameAr}`);
  }

  public setSelectedColor(hexColor: string, recordUndo = true): void {
    if (!this.selectedItem) return;
    const oldHex = String(this.selectedItem.userData.colorHex || '#f4efe8');
    applyColorToFurniture(this.selectedItem, hexColor);
    if (recordUndo && oldHex !== hexColor) {
      this.pushUndo({
        type: 'color',
        itemId: String(this.selectedItem.userData.id),
        oldHex,
        newHex: hexColor,
      });
    }
    this.emitState();
    this.requestRender();
  }

  public setSelectedFinish(finish: MaterialFinish): void {
    if (!this.selectedItem) return;
    const oldFinish = (this.selectedItem.userData.finish as MaterialFinish) || 'fabric';
    if (oldFinish === finish) return;
    applyFinishToFurniture(this.selectedItem, finish, this.textures);
    this.pushUndo({
      type: 'finish',
      itemId: String(this.selectedItem.userData.id),
      oldFinish,
      newFinish: finish,
    });
    this.emitState();
    this.requestRender();
    this.onToast(`تم تغيير الخامة بنجاح`);
  }

  public setRoomFloor(style: FloorStyle): void {
    if (style === this.floorStyle) return;
    const oldFloor = this.floorStyle;
    this.floorStyle = style;
    applyFloorStyle(this.ctx.floorMeshes, style, this.textures);
    this.pushUndo({ type: 'floor', oldFloor, newFloor: style });
    this.emitState();
    this.requestRender();
  }

  public setRoomWallColor(hexColor: string): void {
    if (hexColor === this.wallColorHex) return;
    const oldWall = this.wallColorHex;
    this.wallColorHex = hexColor;
    applyWallColor(this.ctx.wallMeshes, hexColor);
    this.pushUndo({ type: 'wall', oldWall, newWall: hexColor });
    this.emitState();
    this.requestRender();
  }

  public setLightingMood(mood: LightingMood): void {
    this.lightingMood = mood;
    applyLightingMood(this.lightingMood, this.lightsOn, this.lightRig, this.ctx, this.renderer);
    this.emitState();
    this.requestRender();
  }

  public toggleLights(): void {
    this.lightsOn = !this.lightsOn;
    applyLightingMood(this.lightingMood, this.lightsOn, this.lightRig, this.ctx, this.renderer);
    this.emitState();
    this.requestRender();
  }

  public toggleRoof(): void {
    this.roofVisible = !this.roofVisible;
    this.ctx.roofGroup.visible = this.roofVisible;
    this.emitState();
    this.requestRender();
  }

  public undo(): void {
    const entry = this.undoStack.pop();
    if (!entry) return;
    this.applyUndoRedoEntry(entry, 'undo');
    this.redoStack.push(entry);
    this.emitState();
    this.requestRender();
    this.onToast('تم التراجع عن آخر إجراء');
  }

  public redo(): void {
    const entry = this.redoStack.pop();
    if (!entry) return;
    this.applyUndoRedoEntry(entry, 'redo');
    this.undoStack.push(entry);
    this.emitState();
    this.requestRender();
    this.onToast('تمت إعادة الإجراء');
  }

  private applyUndoRedoEntry(entry: UndoEntry, dir: 'undo' | 'redo'): void {
    switch (entry.type) {
      case 'transform': {
        const item = this.findItemById(entry.itemId);
        if (!item) return;
        const pos = dir === 'undo' ? entry.oldPos : entry.newPos;
        const rotY = dir === 'undo' ? entry.oldRotY : entry.newRotY;
        const scl = dir === 'undo' ? entry.oldScale : entry.newScale;
        item.position.set(pos[0], pos[1], pos[2]);
        item.rotation.y = rotY;
        item.scale.set(scl[0], scl[1], scl[2]);
        if (this.selectedItem === item) this.selectionBox.update();
        break;
      }
      case 'visibility': {
        const item = this.findItemById(entry.itemId);
        if (!item) return;
        item.visible = dir === 'undo' ? entry.oldVis : entry.newVis;
        if (!item.visible && this.selectedItem === item) this.selectById(null);
        break;
      }
      case 'color': {
        const item = this.findItemById(entry.itemId);
        if (!item) return;
        applyColorToFurniture(item, dir === 'undo' ? entry.oldHex : entry.newHex);
        break;
      }
      case 'finish': {
        const item = this.findItemById(entry.itemId);
        if (!item) return;
        applyFinishToFurniture(item, dir === 'undo' ? entry.oldFinish : entry.newFinish, this.textures);
        break;
      }
      case 'spawn': {
        if (dir === 'undo') {
          if (this.selectedItem === entry.item) this.selectById(null);
          this.ctx.furnitureGroup.remove(entry.item);
          const idx = this.ctx.interactiveItems.indexOf(entry.item);
          if (idx !== -1) this.ctx.interactiveItems.splice(idx, 1);
        } else {
          this.ctx.furnitureGroup.add(entry.item);
          if (!this.ctx.interactiveItems.includes(entry.item)) {
            this.ctx.interactiveItems.push(entry.item);
          }
        }
        break;
      }
      case 'delete': {
        if (dir === 'undo') {
          this.ctx.furnitureGroup.add(entry.item);
          if (!this.ctx.interactiveItems.includes(entry.item)) {
            this.ctx.interactiveItems.push(entry.item);
          }
        } else {
          if (this.selectedItem === entry.item) this.selectById(null);
          this.ctx.furnitureGroup.remove(entry.item);
          const idx = this.ctx.interactiveItems.indexOf(entry.item);
          if (idx !== -1) this.ctx.interactiveItems.splice(idx, 1);
        }
        break;
      }
      case 'floor': {
        const style = dir === 'undo' ? entry.oldFloor : entry.newFloor;
        this.floorStyle = style;
        applyFloorStyle(this.ctx.floorMeshes, style, this.textures);
        break;
      }
      case 'wall': {
        const hex = dir === 'undo' ? entry.oldWall : entry.newWall;
        this.wallColorHex = hex;
        applyWallColor(this.ctx.wallMeshes, hex);
        break;
      }
      case 'template': {
        const tid = dir === 'undo' ? entry.oldTemplate : entry.newTemplate;
        this.loadTemplateInternal(tid, true);
        break;
      }
    }
  }

  public exportPng(): void {
    exportCleanSnapshotPng(
      this.renderer,
      this.scene,
      this.camera,
      this.transformControls,
      this.selectionBox,
      this.gridHelper,
      this.selectedItem,
      this.isSoftwareGl
    );
    this.onToast('تم تصدير لقطة التصميم عالية الدقة');
  }

  public exportCsv(): void {
    const meta = TEMPLATES.find((t) => t.id === this.templateId);
    const title = this.reconstructedBlueprint
      ? this.reconstructedBlueprint.roomTypeAr
      : meta?.nameAr || 'المشروع';
    exportBomCsv(this.ctx.interactiveItems, title);
    this.onToast('تم تنزيل جدول حصر الكميات (CSV)');
  }

  public exportJson(): void {
    downloadProjectJson({
      templateId: this.templateId,
      lightingMood: this.lightingMood,
      lightsOn: this.lightsOn,
      roofVisible: this.roofVisible,
      floorStyle: this.floorStyle,
      wallColorHex: this.wallColorHex,
      items: this.ctx.interactiveItems,
      reconstructedBlueprint: this.reconstructedBlueprint,
    });
    this.onToast('تم حفظ ملف المشروع (.json)');
  }

  public loadProjectData(data: ProjectSaveData): void {
    if (!data || (!data.templateId && !data.reconstructedBlueprint)) return;
    this.undoStack.length = 0;
    this.redoStack.length = 0;

    if (data.reconstructedBlueprint) {
      this.reconstructedBlueprint = data.reconstructedBlueprint;
      buildReconstructedRoomIntoScene(data.reconstructedBlueprint, this.ctx, this.textures);
    } else {
      this.reconstructedBlueprint = null;
      this.loadTemplateInternal(data.templateId, false);
    }

    this.floorStyle = data.floorStyle || this.floorStyle;
    applyFloorStyle(this.ctx.floorMeshes, this.floorStyle, this.textures);
    this.wallColorHex = data.wallColorHex || this.wallColorHex;
    applyWallColor(this.ctx.wallMeshes, this.wallColorHex);
    this.lightingMood = data.lightingMood || this.lightingMood;
    this.lightsOn = data.lightsOn ?? true;
    this.roofVisible = data.roofVisible ?? true;
    this.ctx.roofGroup.visible = this.roofVisible;
    applyLightingMood(this.lightingMood, this.lightsOn, this.lightRig, this.ctx, this.renderer);

    // Match existing items by name or spawn added items
    if (Array.isArray(data.items)) {
      const matched = new Set<THREE.Object3D>();
      data.items.forEach((saved) => {
        let obj: THREE.Object3D | undefined;
        if (!saved.isAddedItem) {
          obj = this.ctx.interactiveItems.find(
            (i) => !matched.has(i) && i.userData.furnitureName === saved.name
          );
        }
        if (!obj) {
          const catalogKey = (saved.catalogType || 'accent_chair') as CatalogItemType;
          const spawned = spawnCatalogItem(catalogKey, this.textures, {
            colorHex: saved.colorHex,
            finish: saved.finish,
          });
          obj = spawned.group;
          this.ctx.furnitureGroup.add(obj);
          registerFurniture(
            obj,
            saved.name,
            saved.room,
            catalogKey,
            saved.colorHex,
            saved.finish,
            this.ctx.interactiveItems,
            true
          );
        }
        matched.add(obj);
        obj.position.set(saved.position[0], saved.position[1], saved.position[2]);
        obj.rotation.y = saved.rotationY;
        obj.scale.set(saved.scale[0], saved.scale[1], saved.scale[2]);
        obj.visible = saved.visible;
        applyColorToFurniture(obj, saved.colorHex);
        applyFinishToFurniture(obj, saved.finish, this.textures);
        computeItemDimensions(obj);
      });
    }

    this.emitState();
    this.requestRender();
    this.onToast('تم استيراد المشروع بنجاح');
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const canvas = this.renderer?.domElement;
    if (canvas) {
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('pointerup', this.handlePointerUp);
      canvas.removeEventListener('webglcontextlost', this.handleContextLost);
      canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);

    if (this.ctx) {
      disposeObjectTree(this.ctx.architectureGroup);
      disposeObjectTree(this.ctx.roofGroup);
      disposeObjectTree(this.ctx.furnitureGroup);
    }
    this.textures?.dispose();
    this.lightRig?.dispose();
    this.controls?.dispose();
    this.transformControls?.dispose();
    this.renderer?.dispose();
    if (canvas && canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
