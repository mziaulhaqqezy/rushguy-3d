import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export class AssetManager {
  private loader: GLTFLoader;
  private cache = new Map<string, THREE.Group | null>();
  private pending = new Map<string, Promise<THREE.Group | null>>();
  public loadedModels = new Set<string>();

  constructor() {
    this.loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.loader.setDRACOLoader(draco);
  }

  public async loadModel(modelName: string): Promise<THREE.Group | null> {
    if (this.cache.has(modelName)) {
      const cached = this.cache.get(modelName);
      return cached ? this.cloneWithUniqueMaterials(cached) : null;
    }

    if (this.pending.has(modelName)) {
      const result = await this.pending.get(modelName)!;
      return result ? this.cloneWithUniqueMaterials(result) : null;
    }

    const url = `/assets/models/${modelName}.glb`;
    const promise = new Promise<THREE.Group | null>((resolve) => {
      this.loader.load(
        url,
        (gltf) => {
          const group = gltf.scene;
          group.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          this.cache.set(modelName, group);
          this.loadedModels.add(modelName);
          this.pending.delete(modelName);
          resolve(group);
        },
        undefined,
        () => {
          this.cache.set(modelName, null);
          this.pending.delete(modelName);
          resolve(null);
        }
      );
    });

    this.pending.set(modelName, promise);
    const loaded = await promise;
    return loaded ? this.cloneWithUniqueMaterials(loaded) : null;
  }

  private cloneWithUniqueMaterials(source: THREE.Group): THREE.Group {
    const clone = source.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });
    return clone;
  }

  public async preloadCoreAssets(): Promise<number> {
    const core = [
      'base_character',
      'hat_cap',
      'hat_crown',
      'hat_helmet',
      'hat_bandana',
      'hat_wizard',
      'face_sunglasses',
      'face_visor',
      'face_round_glasses',
      'face_mask',
      'back_jetpack',
      'back_backpack',
      'back_cape',
      'back_wings',
    ];
    await Promise.all(core.map((name) => this.loadModel(name)));
    return this.loadedModels.size;
  }
}

export const assetManager = new AssetManager();
