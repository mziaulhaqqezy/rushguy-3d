import * as THREE from 'three';
import { PHYSICS } from '../../../shared/constants';
import type { AnimState, EmoteType, MapId } from '../../../shared/types';
import { getMapDefinition } from '../../../server/maps/mapCatalog';
import { soundFX } from '../audio';
import { ObstacleSystem } from './Obstacles';

export interface PlayerPhysicsResult {
  reachedFinish: boolean;
  fellOut: boolean;
  touchedHexId?: string;
  brokenGlassId?: string;
  crushedByWall?: boolean;
  redLightCaught?: boolean;
  nosRefilled?: boolean;
  checkpointChanged?: number;
  shortcutTriggered?: string;
  didJump?: boolean;
  didDive?: boolean;
}

export class PlayerController {
  public pos = new THREE.Vector3(0, 2, 4);
  public vel = new THREE.Vector3(0, 0, 0);
  public rotY = Math.PI;
  public turnRate = 0;
  public isGrounded = false;
  public isDiving = false;
  public animState: AnimState = 'idle';
  public checkpointIndex = 0;
  public activeEmote: EmoteType | null = null;
  public nitroTimer = 0;
  public nitroCooldown = 0;
  public speedKmh = 0;

  private keys = new Set<string>();
  private emoteTimer = 0;
  private diveTimer = 0;
  private diveCooldown = 0;
  private stunTimer = 0;
  private respawnTimer = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private lastJumpPress = 0;
  private diveQueued = false;
  private footstepAccum = 0;
  private lastTouchedHexId = '';
  private boostCooldown = 0;
  private bounceCooldown = 0;
  private redLightGraceTimer = 0;
  private triggeredShortcuts = new Set<string>();

  public touchMoveX = 0;
  public touchMoveY = 0;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  public reset(spawn: { x: number; y: number; z: number }): void {
    this.pos.set(spawn.x, spawn.y, spawn.z);
    this.vel.set(0, 0, 0);
    this.rotY = Math.PI;
    this.turnRate = 0;
    this.isGrounded = false;
    this.isDiving = false;
    this.diveTimer = 0;
    this.diveCooldown = 0;
    this.nitroTimer = 0;
    this.nitroCooldown = 0;
    this.speedKmh = 0;
    this.stunTimer = 0;
    this.respawnTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.footstepAccum = 0;
    this.lastTouchedHexId = '';
    this.boostCooldown = 0;
    this.bounceCooldown = 0;
    this.redLightGraceTimer = 0;
    this.triggeredShortcuts.clear();
    this.checkpointIndex = 0;
    this.activeEmote = null;
    this.emoteTimer = 0;
    this.animState = 'idle';
  }

  public triggerEmote(emote: EmoteType): void {
    this.activeEmote = emote;
    this.emoteTimer = 2.2;
  }

  public triggerJump(): void {
    const now = performance.now();
    if (!this.isGrounded && this.coyoteTimer <= 0 && now - this.lastJumpPress < 420) {
      this.diveQueued = true;
    } else {
      this.jumpBufferTimer = 0.14;
    }
    this.lastJumpPress = now;
  }

  public triggerDive(): void {
    this.diveQueued = true;
  }

  public applyKnockback(vx: number, vy: number, vz: number): void {
    this.vel.set(vx, vy, vz);
    this.isGrounded = false;
    this.isDiving = false;
    this.stunTimer = 0.34;
    soundFX.bump();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      if (code === 'Space') this.triggerJump();
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.triggerDive();
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public update(
    dt: number,
    cameraYaw: number,
    mapId: MapId,
    obstacles: ObstacleSystem,
    canMove: boolean
  ): PlayerPhysicsResult {
    const result: PlayerPhysicsResult = { reachedFinish: false, fellOut: false };
    const mapDef = getMapDefinition(mapId);
    const isKart = mapDef.vehicleMode === 'kart';

    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0 && (mapDef.kind === 'race' || mapDef.kind === 'lobby')) {
        const cp = mapDef.checkpoints[this.checkpointIndex] || mapDef.checkpoints[0] || { spawnX: 0, spawnY: 2.2, spawnZ: 0 };
        this.pos.set(cp.spawnX + (Math.random() - 0.5) * 2, cp.spawnY + 1.5, cp.spawnZ);
        this.vel.set(0, 0, 0);
      }
      return result;
    }

    if (this.diveCooldown > 0) this.diveCooldown -= dt;
    if (this.nitroCooldown > 0) this.nitroCooldown -= dt;
    if (this.nitroTimer > 0) this.nitroTimer -= dt;
    if (this.stunTimer > 0) this.stunTimer -= dt;
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.boostCooldown > 0) this.boostCooldown -= dt;
    if (this.bounceCooldown > 0) this.bounceCooldown -= dt;
    if (this.redLightGraceTimer > 0) this.redLightGraceTimer -= dt;
    if (this.emoteTimer > 0) {
      this.emoteTimer -= dt;
      if (this.emoteTimer <= 0) this.activeEmote = null;
    }
    if (this.diveTimer > 0) {
      this.diveTimer -= dt;
      if (this.diveTimer <= 0) this.isDiving = false;
    }

    let ix = this.touchMoveX;
    let iz = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const inputLen = Math.hypot(ix, iz);
    if (inputLen > 1) {
      ix /= inputLen;
      iz /= inputLen;
    }

    const sinY = Math.sin(cameraYaw);
    const cosY = Math.cos(cameraYaw);
    const moveX = ix * cosY + iz * sinY;
    const moveZ = -ix * sinY + iz * cosY;

    this.turnRate = 0;

    if (canMove && this.stunTimer <= 0) {
      if (isKart) {
        // PURE KART RACING: NO JUMPING! Both Space AND Shift trigger NOS Boost!
        if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.diveQueued = true;
        }
        if (this.diveQueued && this.nitroCooldown <= 0) {
          this.nitroTimer = 1.25;
          this.nitroCooldown = 2.8;
          const dirX = inputLen > 0.1 ? moveX : Math.sin(this.rotY);
          const dirZ = inputLen > 0.1 ? moveZ : Math.cos(this.rotY);
          const len = Math.hypot(dirX, dirZ) || 1;
          this.vel.x = (dirX / len) * 33.5;
          this.vel.z = (dirZ / len) * 33.5;
          soundFX.nitro();
        }
        const topSpeed = this.nitroTimer > 0 ? 33.5 : 22.0;
        const accel = this.isGrounded ? 7.2 : 2.8;
        const targetVx = moveX * topSpeed;
        const targetVz = moveZ * topSpeed;
        this.vel.x = THREE.MathUtils.lerp(this.vel.x, targetVx, Math.min(1, dt * accel));
        this.vel.z = THREE.MathUtils.lerp(this.vel.z, targetVz, Math.min(1, dt * accel));
        if (inputLen > 0.1) {
          const targetAngle = Math.atan2(moveX, moveZ);
          let diff = targetAngle - this.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.rotY += diff * Math.min(1, dt * 11.5);
          this.turnRate = diff;
        }
      } else {
        if (this.jumpBufferTimer > 0 && (this.isGrounded || this.coyoteTimer > 0)) {
          this.vel.y = PHYSICS.JUMP_VELOCITY;
          this.isGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          result.didJump = true;
          soundFX.jump();
        }

        // ON-FOOT PLATFORMING PHYSICS
        if (this.diveQueued && this.diveCooldown <= 0 && !this.isDiving) {
          this.isDiving = true;
          this.diveTimer = PHYSICS.DIVE_DURATION;
          this.diveCooldown = PHYSICS.DIVE_COOLDOWN;
          const dirX = inputLen > 0.1 ? moveX : Math.sin(this.rotY);
          const dirZ = inputLen > 0.1 ? moveZ : Math.cos(this.rotY);
          const len = Math.hypot(dirX, dirZ) || 1;
          this.vel.x = (dirX / len) * PHYSICS.DIVE_FORWARD_SPEED;
          this.vel.z = (dirZ / len) * PHYSICS.DIVE_FORWARD_SPEED;
          this.vel.y = Math.max(this.vel.y, PHYSICS.DIVE_UP_VELOCITY);
          this.rotY = Math.atan2(dirX, dirZ);
          this.isGrounded = false;
          this.coyoteTimer = 0;
          result.didDive = true;
          soundFX.dive();
        }

        if (!this.isDiving) {
          const accel = this.isGrounded ? 15 : 15 * PHYSICS.AIR_CONTROL;
          const targetVx = moveX * PHYSICS.MOVE_SPEED;
          const targetVz = moveZ * PHYSICS.MOVE_SPEED;
          this.vel.x = THREE.MathUtils.lerp(this.vel.x, targetVx, Math.min(1, dt * accel));
          this.vel.z = THREE.MathUtils.lerp(this.vel.z, targetVz, Math.min(1, dt * accel));

          if (inputLen > 0.1) {
            const targetAngle = Math.atan2(moveX, moveZ);
            let diff = targetAngle - this.rotY;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.rotY += diff * Math.min(1, dt * 15);
            this.turnRate = diff;
          }
        }
      }
    } else if (!canMove) {
      this.vel.x *= 0.84;
      this.vel.z *= 0.84;
    }

    this.diveQueued = false;
    this.vel.y += PHYSICS.GRAVITY * dt;

    const prevY = this.pos.y;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;

    const wasGrounded = this.isGrounded;
    this.isGrounded = false;
    const r = isKart ? 0.72 : PHYSICS.PLAYER_RADIUS;

    const boxes = obstacles.getAllSolidBoxes();
    for (const b of boxes) {
      const overlapX = this.pos.x + r > b.minX && this.pos.x - r < b.maxX;
      const overlapZ = this.pos.z + r > b.minZ && this.pos.z - r < b.maxZ;
      if (overlapX && overlapZ) {
        // Top landing resolution
        if (prevY >= b.maxY - 0.42 && this.pos.y <= b.maxY && this.vel.y <= 0) {
          if (b.glassId && !obstacles.safeGlassIds.has(b.glassId)) {
            // Fragile glass shatters right under your feet!
            obstacles.breakGlassTile(b.glassId);
            soundFX.glassBreak();
            result.brokenGlassId = b.glassId;
            continue;
          }
          this.pos.y = b.maxY;
          this.vel.y = 0;
          this.isGrounded = true;
          if (b.vx) this.pos.x += b.vx * dt;
          if (b.vy) this.pos.y += b.vy * dt;
          if (b.vz) this.pos.z += b.vz * dt;
          if (b.isFinish) result.reachedFinish = true;
          if (b.shortcutId && !this.triggeredShortcuts.has(b.shortcutId)) {
            this.triggeredShortcuts.add(b.shortcutId);
            result.shortcutTriggered = b.shortcutId;
          }
          continue;
        }
        // Solid Side-Wall Blocking (for Crush Escape walls, Red Light blocks, Kart barriers!)
        if (b.solidSides && this.pos.y < b.maxY - 0.22 && this.pos.y + PHYSICS.PLAYER_HEIGHT > b.minY + 0.1) {
          const penL = Math.abs(b.minX - (this.pos.x + r));
          const penR = Math.abs(b.maxX - (this.pos.x - r));
          const penF = Math.abs(b.maxZ - (this.pos.z - r));
          const penB = Math.abs(b.minZ - (this.pos.z + r));
          const m = Math.min(penL, penR, penF, penB);
          if (m === penF) {
            this.pos.z = b.maxZ + r + 0.02;
            this.vel.z = Math.max(0, this.vel.z);
          } else if (m === penB) {
            this.pos.z = b.minZ - r - 0.02;
            this.vel.z = Math.min(0, this.vel.z);
          } else if (m === penL) {
            this.pos.x = b.minX - r - 0.02;
            this.vel.x = Math.min(0, this.vel.x);
          } else {
            this.pos.x = b.maxX + r + 0.02;
            this.vel.x = Math.max(0, this.vel.x);
          }
        }
      }
    }

    // Hex Tiles
    if (obstacles.hexTiles.size > 0) {
      for (const tile of obstacles.hexTiles.values()) {
        if (tile.state === 'removed') continue;
        const dist = Math.hypot(this.pos.x - tile.def.x, this.pos.z - tile.def.z);
        const topY = tile.def.y + 0.275;
        if (dist < tile.def.radius + 0.15) {
          if (prevY >= topY - 0.42 && this.pos.y <= topY && this.vel.y <= 0) {
            this.pos.y = topY;
            this.vel.y = 0;
            this.isGrounded = true;
            result.touchedHexId = tile.def.id;
            break;
          }
        }
      }
    }

    if (wasGrounded && !this.isGrounded && this.vel.y <= 0) this.coyoteTimer = 0.12;
    if (!wasGrounded && this.isGrounded) soundFX.land();

    if (result.touchedHexId && result.touchedHexId !== this.lastTouchedHexId) {
      this.lastTouchedHexId = result.touchedHexId;
      soundFX.hexStep();
    } else if (!result.touchedHexId) {
      this.lastTouchedHexId = '';
    }

    const groundSpeed = Math.hypot(this.vel.x, this.vel.z);
    this.speedKmh = Math.round(groundSpeed * 3.6);
    if (!isKart && this.isGrounded && groundSpeed > 2.4 && !this.isDiving) {
      this.footstepAccum += dt * (groundSpeed / PHYSICS.MOVE_SPEED);
      if (this.footstepAccum >= 0.28) {
        this.footstepAccum = 0;
        soundFX.footstep();
      }
    } else {
      this.footstepAccum = 0.16;
    }

    // Conveyor Belts
    if (this.isGrounded) {
      for (const cv of obstacles.conveyors) {
        if (
          Math.abs(this.pos.x - cv.def.x) < cv.def.w / 2 + 0.2 &&
          Math.abs(this.pos.z - cv.def.z) < cv.def.d / 2 + 0.2 &&
          Math.abs(this.pos.y - (cv.def.y + cv.def.h / 2)) < 0.75
        ) {
          this.pos.x += cv.def.pushX * dt;
          this.pos.z += cv.def.pushZ * dt;
        }
      }
    }

    // Trampoline Bounce Pads
    if (this.bounceCooldown <= 0) {
      for (const bp of obstacles.bouncePads) {
        if (
          Math.hypot(this.pos.x - bp.def.x, this.pos.z - bp.def.z) < bp.def.radius + r * 0.4 &&
          Math.abs(this.pos.y - bp.def.y) < 1.15
        ) {
          this.vel.y = bp.def.bounceY;
          if (bp.def.boostZ) this.vel.z = Math.min(this.vel.z, bp.def.boostZ);
          this.isGrounded = false;
          this.bounceCooldown = 0.35;
          bp.pulse = 1;
          soundFX.boing();
          break;
        }
      }
    }

    // Swinging Pendulum Hammers
    for (const pm of obstacles.pendulums) {
      const dist = Math.hypot(this.pos.x - pm.headX, this.pos.y + 0.7 - pm.headY, this.pos.z - pm.headZ);
      if (dist < pm.def.headRadius + r) {
        const sign = this.pos.x >= pm.headX ? 1 : -1;
        this.vel.set(sign * 14.5, 6.8, 4.5);
        this.stunTimer = 0.36;
        this.isGrounded = false;
        this.isDiving = false;
        soundFX.bump();
      }
    }

    // Sweeping & Rotating Laser Beams
    for (const las of obstacles.lasers) {
      if (Math.abs(this.pos.y + 0.55 - las.y) > 0.72) continue;
      const cosA = Math.cos(las.angle);
      const sinA = Math.sin(las.angle);
      const relX = this.pos.x - las.x;
      const relZ = this.pos.z - las.z;
      const along = relX * cosA - relZ * sinA;
      const perp = relX * sinA + relZ * cosA;
      if (Math.abs(along) < las.def.length / 2 && Math.abs(perp) < 0.62) {
        const outD = Math.hypot(this.pos.x, this.pos.z) || 1;
        this.vel.set((this.pos.x / outD) * 15.5, 6.6, (this.pos.z / outD) * 15.5);
        this.stunTimer = 0.38;
        this.isGrounded = false;
        this.isDiving = false;
        soundFX.zap();
      }
    }

    // Bumpers
    for (const bm of obstacles.bumpers) {
      const dx = this.pos.x - bm.def.x;
      const dz = this.pos.z - bm.def.z;
      const dist = Math.hypot(dx, dz);
      const minDist = bm.def.radius + r;
      const inY = this.pos.y < bm.def.y + bm.def.height / 2 + 0.4 && this.pos.y + PHYSICS.PLAYER_HEIGHT > bm.def.y - bm.def.height / 2;
      if (dist < minDist && inY) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        this.pos.x = bm.def.x + nx * (minDist + 0.05);
        this.pos.z = bm.def.z + nz * (minDist + 0.05);
        this.vel.x = nx * bm.def.bounceForce;
        this.vel.z = nz * bm.def.bounceForce;
        this.vel.y = 5.5;
        this.stunTimer = 0.22;
        bm.pulse = 1;
        soundFX.bump();
      }
    }

    // Spinning Sweepers
    for (const sw of obstacles.sweepers) {
      const inY = Math.abs(this.pos.y + 0.7 - sw.def.y) < 1.05;
      if (!inY) continue;
      const cosA = Math.cos(sw.angle);
      const sinA = Math.sin(sw.angle);
      const relX = this.pos.x - sw.def.x;
      const relZ = this.pos.z - sw.def.z;
      const along = relX * cosA - relZ * sinA;
      const perp = relX * sinA + relZ * cosA;
      if (Math.abs(along) < sw.def.armLength && Math.abs(perp) < sw.def.armRadius + r) {
        const sign = sw.def.speed >= 0 ? (along >= 0 ? 1 : -1) : (along >= 0 ? -1 : 1);
        this.vel.set(-sinA * sign * 14.5, 6.2, cosA * sign * 14.5);
        this.stunTimer = 0.35;
        this.isGrounded = false;
        soundFX.bump();
      }
    }

    // Traffic & Sliding Push-Blocks
    for (const tv of obstacles.traffic) {
      const halfW = tv.def.w / 2 + r * 0.85;
      const halfD = tv.def.d / 2 + r * 0.85;
      const topY = tv.y + tv.def.h / 2;
      const botY = tv.y - tv.def.h / 2;
      const hitX = Math.abs(this.pos.x - tv.x) < halfW;
      const hitZ = Math.abs(this.pos.z - tv.z) < halfD;
      const hitY = this.pos.y < topY - 0.12 && this.pos.y + PHYSICS.PLAYER_HEIGHT > botY + 0.1;
      if (hitX && hitZ && hitY) {
        const pushX = tv.def.axis === 'x' ? tv.def.direction * 14.5 : (this.pos.x >= tv.x ? 1 : -1) * 7.5;
        const pushZ = tv.def.axis === 'z' ? tv.def.direction * 15.0 : (this.pos.z >= tv.z ? 1 : -1) * 4.5;
        this.vel.set(pushX, 7.6, pushZ);
        this.stunTimer = 0.42;
        this.isGrounded = false;
        this.isDiving = false;
        soundFX.bump();
      }
    }

    // Speed Boost Pads & Kart Ramps
    if (this.boostCooldown <= 0) {
      for (const bp of obstacles.boostPads) {
        const onX = Math.abs(this.pos.x - bp.def.x) < bp.def.w / 2 + r * 0.5;
        const onZ = Math.abs(this.pos.z - bp.def.z) < bp.def.d / 2 + r * 0.5;
        const onY = Math.abs(this.pos.y - bp.def.y) < 0.95;
        if (onX && onZ && onY) {
          this.vel.z = Math.min(this.vel.z, bp.def.boostZ);
          if (bp.def.boostY > 0) {
            this.vel.y = Math.max(this.vel.y, bp.def.boostY);
            this.isGrounded = false;
          }
          this.boostCooldown = 0.55;
          if (isKart) {
            // Interactive NOS Gate: instant speed burst + 100% NOS gauge refill!
            this.nitroTimer = Math.max(this.nitroTimer, 0.95);
            this.nitroCooldown = 0;
            result.nosRefilled = true;
            soundFX.nitro();
          } else {
            soundFX.dive();
          }
          break;
        }
      }
    }

    // Red Light, Green Light Movement Penalty!
    if (mapDef.redLightEnabled && canMove && this.stunTimer <= 0 && this.redLightGraceTimer <= 0) {
      if (obstacles.currentRedLightPhase === 'red' && this.pos.z < -4 && this.pos.z > mapDef.finishZ + 2) {
        const movingTooFast = groundSpeed > 1.55 || !this.isGrounded;
        if (movingTooFast) {
          result.redLightCaught = true;
          this.vel.set((Math.random() - 0.5) * 4, 7.0, 14.5);
          this.stunTimer = 0.65;
          this.redLightGraceTimer = 0.95;
          this.isGrounded = false;
          this.isDiving = false;
          soundFX.zap();
        }
      }
    }

    // Chasing Crusher Wall Crush Detection!
    if (obstacles.chaserWall && canMove && this.pos.z > obstacles.chaserWall.z - 1.1) {
      result.crushedByWall = true;
      soundFX.eliminated();
    }

    // Race Checkpoints & Finish
    if (mapDef.kind === 'race') {
      for (const cp of mapDef.checkpoints) {
        if (cp.index > this.checkpointIndex && this.pos.z <= cp.z + 2 && this.isGrounded) {
          this.checkpointIndex = cp.index;
          result.checkpointChanged = cp.index;
          soundFX.checkpoint();
        }
      }
      if (this.pos.z <= mapDef.finishZ + 2 && this.pos.y > -2) {
        result.reachedFinish = true;
      }
    }

    if (this.pos.y < PHYSICS.FALL_Y_THRESHOLD) {
      result.fellOut = true;
      if (mapDef.kind === 'race' && !mapDef.chaserWall) {
        this.respawnTimer = PHYSICS.RESPAWN_DELAY_MS / 1000;
        soundFX.eliminated();
      } else if (mapDef.kind === 'lobby') {
        this.pos.set((Math.random() - 0.5) * 4, 2.5, (Math.random() - 0.5) * 4);
        this.vel.set(0, 0, 0);
        soundFX.jump();
      }
    }

    if (this.stunTimer > 0) {
      this.animState = 'stunned';
      this.emoteTimer = 0;
      this.activeEmote = null;
    } else if (this.isDiving) {
      this.animState = 'dive';
      this.emoteTimer = 0;
      this.activeEmote = null;
    } else if (!this.isGrounded) {
      this.animState = this.vel.y > 0 ? 'jump' : 'fall';
    } else if (groundSpeed > 1.35) {
      this.animState = 'run';
    } else if (this.activeEmote && this.emoteTimer > 0) {
      this.animState = `emote_${this.activeEmote}` as AnimState;
    } else {
      this.animState = 'idle';
    }

    return result;
  }
}
