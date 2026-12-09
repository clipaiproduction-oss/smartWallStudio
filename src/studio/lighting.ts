import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ActiveSceneContext, LightingMood } from './types';

export interface StudioLightRig {
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  dispose: () => void;
}

export const MOOD_LABELS: Record<LightingMood, string> = {
  daylight: 'نهاري مشرق',
  golden: 'غروب دافئ',
  night: 'إضاءة ليلية',
};

export function createStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): StudioLightRig {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.65;
  pmrem.dispose();

  const hemiLight = new THREE.HemisphereLight(0xdbe8ff, 0x423328, 0.58);
  hemiLight.position.set(0, 20, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
  keyLight.position.set(9.0, 7.5, 4.2);
  keyLight.target.position.set(-2.0, 0.5, 1.5);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xcfe0ff, 0.38);
  fillLight.position.set(-9.5, 5.5, -5.0);
  scene.add(fillLight);

  return {
    hemiLight,
    keyLight,
    fillLight,
    dispose: () => {
      envTex.dispose();
    },
  };
}

export function applyLightingMood(
  mood: LightingMood,
  lightsOn: boolean,
  rig: StudioLightRig,
  ctx: ActiveSceneContext,
  renderer: THREE.WebGLRenderer
): void {
  const { hemiLight, keyLight, fillLight } = rig;
  const { scene, warmStripLights, warmStripMeshes, accentStripLights, accentStripMeshes, pendantLight } = ctx;

  if (mood === 'daylight') {
    scene.background = new THREE.Color('#1d2229');
    scene.fog = new THREE.FogExp2('#1d2229', 0.009);
    hemiLight.color.set('#e8f2ff');
    hemiLight.groundColor.set('#5e5248');
    hemiLight.intensity = 0.78;
    keyLight.color.set('#fffaf2');
    keyLight.intensity = 1.6;
    keyLight.position.set(9.5, 9.5, 5.5);
    fillLight.color.set('#d9e8ff');
    fillLight.intensity = 0.5;
    scene.environmentIntensity = 0.75;
    renderer.toneMappingExposure = 1.15;
  } else if (mood === 'golden') {
    scene.background = new THREE.Color('#181310');
    scene.fog = new THREE.FogExp2('#181310', 0.011);
    hemiLight.color.set('#ffe4c4');
    hemiLight.groundColor.set('#3e2d22');
    hemiLight.intensity = 0.56;
    keyLight.color.set('#ffc78a');
    keyLight.intensity = 1.35;
    keyLight.position.set(10.0, 5.2, 4.0);
    fillLight.color.set('#a8c2e6');
    fillLight.intensity = 0.34;
    scene.environmentIntensity = 0.62;
    renderer.toneMappingExposure = 1.15;
  } else {
    // Night cozy LEDs
    scene.background = new THREE.Color('#0c0e13');
    scene.fog = new THREE.FogExp2('#0c0e13', 0.013);
    hemiLight.color.set('#6a84ab');
    hemiLight.groundColor.set('#1f1a17');
    hemiLight.intensity = 0.34;
    keyLight.color.set('#9ab6e0');
    keyLight.intensity = 0.42;
    keyLight.position.set(7.5, 8.5, 5.0);
    fillLight.color.set('#4c6082');
    fillLight.intensity = 0.25;
    scene.environmentIntensity = 0.45;
    renderer.toneMappingExposure = 1.22;
  }

  const warmBoost = mood === 'night' ? 1.35 : mood === 'golden' ? 1.05 : 0.65;
  warmStripLights.forEach((pl) => {
    pl.visible = lightsOn;
    pl.intensity = lightsOn ? 0.85 * warmBoost : 0;
  });
  warmStripMeshes.forEach((m) => {
    const mat = m.material as THREE.MeshBasicMaterial;
    if (mat && mat.color) {
      mat.color.setHex(lightsOn ? 0xffaa44 : 0x3b2c1e);
    }
  });

  accentStripLights.forEach((pl) => {
    pl.visible = lightsOn;
    pl.intensity = lightsOn ? (mood === 'night' ? 0.65 : 0.4) : 0;
  });
  accentStripMeshes.forEach((m) => {
    const mat = m.material as THREE.MeshBasicMaterial;
    if (mat && mat.color) {
      mat.color.setHex(lightsOn ? 0x88ccff : 0x223344);
    }
  });

  if (pendantLight) {
    pendantLight.visible = true;
    pendantLight.intensity = lightsOn ? 1.15 * warmBoost : 0.22;
  }
}
