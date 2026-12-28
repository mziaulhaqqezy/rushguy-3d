import * as THREE from 'three';
import {
  computeBlinkState,
  computeChaserWallZ,
  computeLaserState,
  computePendulumHeadPos,
  computeRedLightPhase,
  type BlinkingPlatform,
  type BouncePad,
  type ChaserWallConfig,
  type ConveyorBelt,
  type GlassTile,
  type LaserBeam,
  type PendulumHammer,
  type SolidBlockPlatform,
} from '../../../server/maps/mapCatalog';
import {
  computeTrafficPosition,
  type BoostPad,
  type Bumper,
  type MovingPlatform,
  type SpinningSweeper,
  type TrafficVehicle,
} from '../../../server/maps/skyDashConfig';
import type { HexTileDef } from '../../../server/maps/hexaDropConfig';
import type { RedLightPhase } from '../../../shared/types';

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  vx?: number;
  vy?: number;
  vz?: number;
  isFinish?: boolean;
  shortcutId?: string;
  solidSides?: boolean;
  glassId?: string;
}

export interface HexTileRuntime {
  def: HexTileDef;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  state: 'active' | 'warning' | 'removed';
  warnAge: number;
}

export interface MovingPlatformRuntime {
  def: MovingPlatform;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface SweeperRuntime {
  def: SpinningSweeper;
  pivot: THREE.Group;
  angle: number;
}

export interface BumperRuntime {
  def: Bumper;
  mesh: THREE.Mesh;
  pulse: number;
}

export interface TrafficRuntime {
  def: TrafficVehicle;
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  isBlockWall?: boolean;
}

export interface BoostPadRuntime {
  def: BoostPad;
  mesh: THREE.Mesh;
}

export interface BouncePadRuntime {
  def: BouncePad;
  mesh: THREE.Group;
  pulse: number;
}

export interface ConveyorRuntime {
  def: ConveyorBelt;
  mesh: THREE.Mesh;
  tex: THREE.CanvasTexture;
}

export interface PendulumRuntime {
  def: PendulumHammer;
  pivot: THREE.Group;
  headX: number;
  headY: number;
  headZ: number;
}

export interface BlinkingRuntime {
  def: BlinkingPlatform;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  state: 'solid' | 'warning' | 'off';
}

export interface GlassTileRuntime {
  def: GlassTile;
  mesh: THREE.Group;
  broken: boolean;
}

export interface LaserRuntime {
  def: LaserBeam;
  pivot: THREE.Group;
  x: number;
  y: number;
  z: number;
  angle: number;
}

export interface ChaserWallRuntime {
  def: ChaserWallConfig;
  group: THREE.Group;
  roller?: THREE.Mesh;
  beaconMat?: THREE.MeshStandardMaterial;
  z: number;
}

export interface RedLightTowerRuntime {
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export class ObstacleSystem {
  public staticBoxes: ColliderBox[] = [];
  public movingPlatforms: MovingPlatformRuntime[] = [];
  public sweepers: SweeperRuntime[] = [];
  public bumpers: BumperRuntime[] = [];
  public traffic: TrafficRuntime[] = [];
  public boostPads: BoostPadRuntime[] = [];
  public bouncePads: BouncePadRuntime[] = [];
  public conveyors: ConveyorRuntime[] = [];
  public pendulums: PendulumRuntime[] = [];
  public blinkingPlatforms: BlinkingRuntime[] = [];
  public glassTiles = new Map<string, GlassTileRuntime>();
  public safeGlassIds = new Set<string>();
  public lasers: LaserRuntime[] = [];
  public chaserWall: ChaserWallRuntime | null = null;
  public redLightTower: RedLightTowerRuntime | null = null;
  public currentRedLightPhase: RedLightPhase = 'green';
  public hexTiles = new Map<string, HexTileRuntime>();
  public flags: THREE.Mesh[] = [];

  public clear(): void {
    this.staticBoxes = [];
    this.movingPlatforms = [];
    this.sweepers = [];
    this.bumpers = [];
    this.traffic = [];
    this.boostPads = [];
    this.bouncePads = [];
    this.conveyors = [];
    this.pendulums = [];
    this.blinkingPlatforms = [];
    this.glassTiles.clear();
    this.safeGlassIds.clear();
    this.lasers = [];
    this.chaserWall = null;
    this.redLightTower = null;
    this.currentRedLightPhase = 'green';
    this.hexTiles.clear();
    this.flags = [];
  }

  public registerStaticPlatform(p: SolidBlockPlatform): void {
    this.staticBoxes.push({
      id: p.id,
      minX: p.x - p.w / 2,
      maxX: p.x + p.w / 2,
      minY: p.y - p.h / 2,
      maxY: p.y + p.h / 2,
      minZ: p.z - p.d / 2,
      maxZ: p.z + p.d / 2,
      isFinish: p.isFinish,
      shortcutId: p.shortcutId,
      solidSides: p.solidSides,
    });
  }

  public setSafeGlassIds(ids: string[]): void {
    this.safeGlassIds = new Set(ids);
  }

  public breakGlassTile(id: string): void {
    const gt = this.glassTiles.get(id);
    if (!gt || gt.broken) return;
    gt.broken = true;
    gt.mesh.visible = false;
  }

  public syncBrokenGlass(brokenIds: string[]): void {
    for (const id of brokenIds) {
      this.breakGlassTile(id);
    }
  }

  public setRedLightPhase(phase: RedLightPhase): void {
    this.currentRedLightPhase = phase;
    if (!this.redLightTower) return;
    this.redLightTower.redMat.emissiveIntensity = phase === 'red' ? 1.8 : 0.08;
    this.redLightTower.yellowMat.emissiveIntensity = phase === 'yellow' ? 1.8 : 0.08;
    this.redLightTower.greenMat.emissiveIntensity = phase === 'green' ? 1.8 : 0.08;
  }

  public update(elapsedSec: number, dt: number): void {
    for (const mp of this.movingPlatforms) {
      const prevX = mp.x;
      const prevY = mp.y;
      const prevZ = mp.z;
      const offset = Math.sin(elapsedSec * mp.def.speed + mp.def.phase) * mp.def.amplitude;
      mp.x = mp.def.baseX + (mp.def.axis === 'x' ? offset : 0);
      mp.y = mp.def.baseY + (mp.def.axis === 'y' ? offset : 0);
      mp.z = mp.def.baseZ + (mp.def.axis === 'z' ? offset : 0);

      if (dt > 0.0001) {
        mp.vx = (mp.x - prevX) / dt;
        mp.vy = (mp.y - prevY) / dt;
        mp.vz = (mp.z - prevZ) / dt;
      }
      mp.mesh.position.set(mp.x, mp.y, mp.z);
    }

    for (const sw of this.sweepers) {
      sw.angle = elapsedSec * sw.def.speed;
      sw.pivot.rotation.y = sw.angle;
    }

    for (const bm of this.bumpers) {
      if (bm.pulse > 0) {
        bm.pulse = Math.max(0, bm.pulse - dt * 5.5);
        const squash = 1 + Math.sin(bm.pulse * Math.PI) * 0.24;
        bm.mesh.scale.set(squash, 1 / Math.sqrt(squash), squash);
      }
    }

    for (const bp of this.bouncePads) {
      if (bp.pulse > 0) {
        bp.pulse = Math.max(0, bp.pulse - dt * 4.5);
        const bounce = 1 + Math.sin(bp.pulse * Math.PI) * 0.36;
        bp.mesh.scale.set(1 / Math.sqrt(bounce), bounce, 1 / Math.sqrt(bounce));
      }
    }

    for (const cv of this.conveyors) {
      const dir = cv.def.pushZ <= 0 ? 1 : -1;
      cv.tex.offset.y = (cv.tex.offset.y + dt * 1.65 * dir) % 1;
    }

    for (const pm of this.pendulums) {
      const st = computePendulumHeadPos(pm.def, elapsedSec);
      pm.pivot.rotation.z = st.angle;
      pm.headX = st.x;
      pm.headY = st.y;
      pm.headZ = st.z;
    }

    for (const bl of this.blinkingPlatforms) {
      const nextState = computeBlinkState(bl.def, elapsedSec);
      bl.state = nextState;
      if (nextState === 'off') {
        bl.mesh.visible = true;
        bl.material.opacity = 0.14;
        bl.material.emissive.set('#000000');
        bl.material.emissiveIntensity = 0;
      } else if (nextState === 'warning') {
        bl.mesh.visible = true;
        const flash = Math.sin(elapsedSec * 28) > 0;
        bl.material.opacity = flash ? 0.92 : 0.45;
        bl.material.emissive.set('#f59e0b');
        bl.material.emissiveIntensity = flash ? 0.75 : 0.18;
      } else {
        bl.mesh.visible = true;
        bl.material.opacity = 0.96;
        bl.material.emissive.set('#000000');
        bl.material.emissiveIntensity = 0;
      }
    }

    for (const las of this.lasers) {
      const st = computeLaserState(las.def, elapsedSec);
      las.x = st.x;
      las.y = st.y;
      las.z = st.z;
      las.angle = st.angle;
      las.pivot.position.set(st.x, st.y, st.z);
      las.pivot.rotation.y = st.angle;
    }

    if (this.chaserWall) {
      const z = computeChaserWallZ(this.chaserWall.def, elapsedSec);
      this.chaserWall.z = z;
      this.chaserWall.group.position.z = z;
      if (this.chaserWall.roller) {
        this.chaserWall.roller.rotation.x -= dt * 7.5;
      }
      if (this.chaserWall.beaconMat) {
        this.chaserWall.beaconMat.emissiveIntensity = 1.0 + Math.sin(elapsedSec * 14) * 0.65;
      }
    }

    if (this.redLightTower) {
      this.setRedLightPhase(computeRedLightPhase(elapsedSec));
    }

    for (const tv of this.traffic) {
      const pos = computeTrafficPosition(tv.def, elapsedSec);
      tv.x = pos.x;
      tv.y = pos.y;
      tv.z = pos.z;
      tv.vx = pos.vx;
      tv.vz = pos.vz;
      const hover = tv.isBlockWall ? 0 : Math.sin(elapsedSec * 7 + tv.def.phaseOffset * 10) * 0.05;
      tv.group.position.set(tv.x, tv.y + hover, tv.z);
    }

    for (const bp of this.boostPads) {
      const mat = bp.mesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.45 + Math.sin(elapsedSec * 6) * 0.22;
    }

    for (let i = 0; i < this.flags.length; i++) {
      this.flags[i].rotation.y = Math.sin(elapsedSec * 3.5 + i) * 0.2;
    }

    for (const tile of this.hexTiles.values()) {
      if (tile.state === 'warning') {
        tile.warnAge += dt;
        const shake = Math.sin(tile.warnAge * 48) * 0.05;
        tile.mesh.position.set(
          tile.def.x + shake,
          tile.def.y - Math.min(0.28, tile.warnAge * 0.45),
          tile.def.z + shake * 0.7
        );
      }
    }
  }

  public syncHexTiles(warningIds: string[], removedIds: string[]): void {
    const warnSet = new Set(warningIds);
    const remSet = new Set(removedIds);

    for (const [id, tile] of this.hexTiles) {
      if (remSet.has(id)) {
        if (tile.state !== 'removed') {
          tile.state = 'removed';
          tile.mesh.visible = false;
        }
      } else if (warnSet.has(id)) {
        if (tile.state !== 'warning') {
          tile.state = 'warning';
          tile.warnAge = 0;
          tile.mesh.visible = true;
          tile.material.color.set('#e05a2b');
          tile.material.emissive.set('#9a3412');
          tile.material.emissiveIntensity = 0.35;
        }
      } else if (tile.state !== 'active') {
        tile.state = 'active';
        tile.warnAge = 0;
        tile.mesh.visible = true;
        tile.mesh.position.set(tile.def.x, tile.def.y, tile.def.z);
        tile.material.color.set(tile.def.color);
        tile.material.emissive.set('#000000');
        tile.material.emissiveIntensity = 0;
      }
    }
  }

  public getAllSolidBoxes(): ColliderBox[] {
    const boxes: ColliderBox[] = [...this.staticBoxes];
    for (const mp of this.movingPlatforms) {
      boxes.push({
        id: mp.def.id,
        minX: mp.x - mp.def.w / 2,
        maxX: mp.x + mp.def.w / 2,
        minY: mp.y - mp.def.h / 2,
        maxY: mp.y + mp.def.h / 2,
        minZ: mp.z - mp.def.d / 2,
        maxZ: mp.z + mp.def.d / 2,
        vx: mp.vx,
        vy: mp.vy,
        vz: mp.vz,
      });
    }
    for (const bl of this.blinkingPlatforms) {
      if (bl.state === 'off') continue;
      boxes.push({
        id: bl.def.id,
        minX: bl.def.x - bl.def.w / 2,
        maxX: bl.def.x + bl.def.w / 2,
        minY: bl.def.y - bl.def.h / 2,
        maxY: bl.def.y + bl.def.h / 2,
        minZ: bl.def.z - bl.def.d / 2,
        maxZ: bl.def.z + bl.def.d / 2,
      });
    }
    for (const gt of this.glassTiles.values()) {
      if (gt.broken) continue;
      boxes.push({
        id: gt.def.id,
        minX: gt.def.x - gt.def.w / 2,
        maxX: gt.def.x + gt.def.w / 2,
        minY: gt.def.y - gt.def.h / 2,
        maxY: gt.def.y + gt.def.h / 2,
        minZ: gt.def.z - gt.def.d / 2,
        maxZ: gt.def.z + gt.def.d / 2,
        glassId: gt.def.id,
      });
    }
    return boxes;
  }
}
