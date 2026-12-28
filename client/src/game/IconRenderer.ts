import * as THREE from 'three';
import {
  BACK_CATALOG,
  CHARACTER_PRESETS,
  FACE_CATALOG,
  HAND_CATALOG,
  HAT_CATALOG,
  TRAIL_CATALOG,
} from '../../../shared/constants';
import type { BackType, FaceType, HandType, HatType, PlayerCustomization, TrailType } from '../../../shared/types';
import {
  createProceduralBack,
  createProceduralChest,
  createProceduralFace,
  createProceduralHand,
  createProceduralHat,
} from './CharacterBuilder';
import { createTrailShowcaseMesh } from './TrailSystem';

const SHOWCASE_ACCENT: Record<string, string> = {
  cap: '#2563eb',
  helmet: '#ef4444',
  bandana: '#ef4444',
  cat_ears: '#ec4899',
  bunny_ears: '#f472b6',
  jetpack: '#2563eb',
  backpack: '#10b981',
  cape: '#dc2626',
  doom_cape: '#15803d',
  arc_pack: '#dc2626',
};

function buildMiniPresetShowcase(c: PlayerCustomization): THREE.Group {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: c.bodyColor, roughness: 0.4 });
  const accentMat = new THREE.MeshStandardMaterial({ color: c.accentColor, roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: c.skinColor, roughness: 0.48 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.36, 8, 16), bodyMat);
  torso.position.y = 0.78;
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.33, 0.22, 16), accentMat);
  shorts.position.y = 0.56;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.355, 18, 14), skinMat);
  head.position.y = 1.33;
  root.add(torso, shorts, head);

  // Arms & legs
  const armGeo = new THREE.CapsuleGeometry(0.095, 0.25, 6, 10);
  const legGeo = new THREE.CapsuleGeometry(0.108, 0.22, 6, 10);
  const armL = new THREE.Group();
  armL.position.set(-0.42, 0.94, 0);
  armL.add(new THREE.Mesh(armGeo, bodyMat));
  armL.children[0].position.y = -0.14;
  const armR = new THREE.Group();
  armR.position.set(0.42, 0.94, 0);
  armR.rotation.x = -0.45;
  armR.add(new THREE.Mesh(armGeo, bodyMat));
  armR.children[0].position.y = -0.14;
  root.add(armL, armR);

  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, accentMat);
    leg.position.set(sx * 0.16, 0.3, 0);
    root.add(leg);
  }

  // Attach sockets
  if (c.hat !== 'none') {
    const h = createProceduralHat(c.hat, c.accentColor);
    h.position.set(0, 1.56, 0);
    root.add(h);
  }
  if (c.face !== 'none') {
    const f = createProceduralFace(c.face);
    f.position.set(0, 1.35, 0.35);
    root.add(f);
  }
  const ch = createProceduralChest(c);
  ch.position.set(0, 0.78, 0.3);
  root.add(ch);
  if (c.hand && c.hand !== 'none') {
    const hd = createProceduralHand(c.hand);
    hd.position.set(0, -0.34, 0.06);
    armR.add(hd);
  }
  if (c.back !== 'none') {
    const b = createProceduralBack(c.back, c.accentColor);
    b.position.set(0, 0.86, -0.34);
    root.add(b);
  }

  return root;
}

class IconRenderer {
  private cache = new Map<string, string>();
  private initialized = false;

  public getIconDataUrl(
    category: 'hat' | 'face' | 'hand' | 'back' | 'preset' | 'trail',
    id: string
  ): string | null {
    if (id === 'none') return null;
    if (!this.initialized) {
      this.generateAll();
    }
    return this.cache.get(`${category}:${id}`) || null;
  }

  private generateAll(): void {
    this.initialized = true;
    const size = 160;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(size, size);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 24);

    const hemi = new THREE.HemisphereLight('#ffffff', '#93c5fd', 1.3);
    const key = new THREE.DirectionalLight('#fffbeb', 1.65);
    key.position.set(2.5, 3.5, 3.2);
    const rim = new THREE.DirectionalLight('#60a5fa', 0.85);
    rim.position.set(-2.5, 1.5, -2.5);
    scene.add(hemi, key, rim);

    const renderObject = (cacheKey: string, obj: THREE.Group, yaw: number, pitch: number, pad = 1.18) => {
      const holder = new THREE.Group();
      holder.add(obj);
      holder.rotation.y = yaw;
      holder.rotation.x = pitch;
      scene.add(holder);

      const box = new THREE.Box3().setFromObject(holder);
      const center = box.getCenter(new THREE.Vector3());
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      holder.position.sub(center);

      const radius = Math.max(0.18, sphere.radius);
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const dist = (radius / Math.sin(fovRad / 2)) * pad;
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      this.cache.set(cacheKey, renderer.domElement.toDataURL('image/png'));

      scene.remove(holder);
      holder.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    };

    for (const item of HAT_CATALOG) {
      if (item.id === 'none') continue;
      renderObject(`hat:${item.id}`, createProceduralHat(item.id as HatType, SHOWCASE_ACCENT[item.id] || '#2563eb'), -0.5, 0.2);
    }

    for (const item of FACE_CATALOG) {
      if (item.id === 'none') continue;
      renderObject(`face:${item.id}`, createProceduralFace(item.id as FaceType), -0.45, 0.14);
    }

    for (const item of HAND_CATALOG) {
      if (item.id === 'none') continue;
      renderObject(`hand:${item.id}`, createProceduralHand(item.id as HandType), -0.75, 0.25, 1.16);
    }

    for (const item of BACK_CATALOG) {
      if (item.id === 'none') continue;
      renderObject(`back:${item.id}`, createProceduralBack(item.id as BackType, SHOWCASE_ACCENT[item.id] || '#f59e0b'), Math.PI - 0.5, 0.18);
    }

    for (const preset of CHARACTER_PRESETS) {
      renderObject(`preset:${preset.id}`, buildMiniPresetShowcase(preset.customization), -0.35, 0.08, 1.1);
    }

    for (const trail of TRAIL_CATALOG) {
      renderObject(`trail:${trail.id}`, createTrailShowcaseMesh(trail.id as TrailType), -0.45, 0.22, 0.88);
    }

    renderer.dispose();
  }
}

export const iconRenderer = new IconRenderer();
