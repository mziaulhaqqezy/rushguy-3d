import { BOT_NAMES, PHYSICS, randomCustomization } from '../shared/constants.js';
import type { AnimState, EmoteType, MapId, PlayerInfo } from '../shared/types.js';
import {
  computeBlinkState,
  computeChaserWallZ,
  computeLaserState,
  computePendulumHeadPos,
  computeRedLightPhase,
  getMapDefinition,
  type UnifiedMapDef,
} from './maps/mapCatalog.js';
import { computeTrafficPosition } from './maps/skyDashConfig.js';

export interface BotEntity {
  info: PlayerInfo;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  animState: AnimState;
  isDiving: boolean;
  isGrounded: boolean;
  checkpointIndex: number;
  targetX: number;
  targetZ: number;
  skill: number;
  aiTimer: number;
  jumpCooldown: number;
  diveCooldown: number;
  boostCooldown: number;
  respawnTimer: number;
  stunTimer: number;
  activeEmote: EmoteType | null;
  emoteEndsAt: number;
  glassChoice: Map<number, 'left' | 'right'>;
}

let botCounter = 1;

export function createBot(usedNames: Set<string>): BotEntity {
  const available = BOT_NAMES.filter((n) => !usedNames.has(n));
  const baseName =
    available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : `Runner${botCounter}`;
  usedNames.add(baseName);

  const id = `bot_${botCounter++}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    info: {
      id,
      nickname: baseName,
      customization: randomCustomization(),
      isBot: true,
      isReady: true,
      isHost: false,
      qualified: false,
      eliminated: false,
      finishRank: null,
      score: 0,
    },
    x: 0,
    y: 2,
    z: 4,
    vx: 0,
    vy: 0,
    vz: 0,
    rotY: Math.PI,
    animState: 'idle',
    isDiving: false,
    isGrounded: false,
    checkpointIndex: 0,
    targetX: (Math.random() - 0.5) * 6,
    targetZ: -20,
    skill: 0.72 + Math.random() * 0.25,
    aiTimer: Math.random() * 0.6,
    jumpCooldown: 0,
    diveCooldown: 0,
    boostCooldown: 0,
    respawnTimer: 0,
    stunTimer: 0,
    activeEmote: null,
    emoteEndsAt: 0,
    glassChoice: new Map(),
  };
}

interface Box {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  vx?: number;
  vy?: number;
  vz?: number;
  solidSides?: boolean;
  isFinish?: boolean;
  glassId?: string;
}

function getAllRaceBoxes(
  mapDef: UnifiedMapDef,
  elapsedSec: number,
  brokenGlassIds: Set<string>
): Box[] {
  const boxes: Box[] = [];
  for (const p of mapDef.staticPlatforms) {
    boxes.push({
      minX: p.x - p.w / 2,
      maxX: p.x + p.w / 2,
      minY: p.y - p.h / 2,
      maxY: p.y + p.h / 2,
      minZ: p.z - p.d / 2,
      maxZ: p.z + p.d / 2,
      solidSides: p.solidSides,
      isFinish: p.isFinish,
    });
  }
  for (const mp of mapDef.movingPlatforms) {
    const offset = Math.sin(elapsedSec * mp.speed + mp.phase) * mp.amplitude;
    const deriv = Math.cos(elapsedSec * mp.speed + mp.phase) * mp.amplitude * mp.speed;
    const mx = mp.baseX + (mp.axis === 'x' ? offset : 0);
    const my = mp.baseY + (mp.axis === 'y' ? offset : 0);
    const mz = mp.baseZ + (mp.axis === 'z' ? offset : 0);
    boxes.push({
      minX: mx - mp.w / 2,
      maxX: mx + mp.w / 2,
      minY: my - mp.h / 2,
      maxY: my + mp.h / 2,
      minZ: mz - mp.d / 2,
      maxZ: mz + mp.d / 2,
      vx: mp.axis === 'x' ? deriv : 0,
      vy: mp.axis === 'y' ? deriv : 0,
      vz: mp.axis === 'z' ? deriv : 0,
    });
  }
  for (const bp of mapDef.blinkingPlatforms) {
    if (computeBlinkState(bp, elapsedSec) === 'off') continue;
    boxes.push({
      minX: bp.x - bp.w / 2,
      maxX: bp.x + bp.w / 2,
      minY: bp.y - bp.h / 2,
      maxY: bp.y + bp.h / 2,
      minZ: bp.z - bp.d / 2,
      maxZ: bp.z + bp.d / 2,
    });
  }
  for (const gt of mapDef.glassTiles) {
    if (brokenGlassIds.has(gt.id)) continue;
    boxes.push({
      minX: gt.x - gt.w / 2,
      maxX: gt.x + gt.w / 2,
      minY: gt.y - gt.h / 2,
      maxY: gt.y + gt.h / 2,
      minZ: gt.z - gt.d / 2,
      maxZ: gt.z + gt.d / 2,
      glassId: gt.id,
    });
  }
  return boxes;
}

function hasFloorAt(boxes: Box[], x: number, z: number, refY: number): boolean {
  for (const b of boxes) {
    if (b.solidSides) continue;
    if (x >= b.minX - 0.35 && x <= b.maxX + 0.35 && z >= b.minZ - 0.35 && z <= b.maxZ + 0.35) {
      if (b.maxY <= refY + 2.8 && b.maxY >= refY - 5.0) return true;
    }
  }
  return false;
}

export function stepBot(
  bot: BotEntity,
  allPlayers: { id: string; x: number; y: number; z: number; eliminated: boolean }[],
  dt: number,
  elapsedSec: number,
  mapId: MapId,
  warningTiles: Set<string>,
  removedTiles: Set<string>,
  safeGlassIds: Set<string>,
  brokenGlassIds: Set<string>,
  onHexTouch: (tileId: string) => void,
  onGlassBreak: (glassId: string) => void,
  onQualify: (bot: BotEntity) => void,
  onEliminate: (bot: BotEntity) => void
): void {
  if (bot.info.eliminated || bot.info.qualified) return;

  const mapDef = getMapDefinition(mapId);

  if (bot.respawnTimer > 0) {
    bot.respawnTimer -= dt;
    if (bot.respawnTimer <= 0 && mapDef.kind === 'race') {
      const cp = mapDef.checkpoints[bot.checkpointIndex] || mapDef.checkpoints[0] || { spawnX: 0, spawnY: 2, spawnZ: 4 };
      bot.x = cp.spawnX + (Math.random() - 0.5) * 3;
      bot.y = cp.spawnY + 1.5;
      bot.z = cp.spawnZ;
      bot.vx = 0;
      bot.vy = 0;
      bot.vz = 0;
    }
    return;
  }

  bot.aiTimer -= dt;
  bot.jumpCooldown = Math.max(0, bot.jumpCooldown - dt);
  bot.diveCooldown = Math.max(0, bot.diveCooldown - dt);
  bot.boostCooldown = Math.max(0, bot.boostCooldown - dt);
  bot.stunTimer = Math.max(0, bot.stunTimer - dt);

  if (mapDef.kind === 'race') {
    stepRaceBot(bot, mapDef, dt, elapsedSec, safeGlassIds, brokenGlassIds, onGlassBreak, onQualify, onEliminate);
  } else if (mapDef.hexTiles.length > 0) {
    stepHexSurvivalBot(bot, mapDef, allPlayers, dt, elapsedSec, warningTiles, removedTiles, onHexTouch, onEliminate);
  } else {
    stepArenaSurvivalBot(bot, mapDef, dt, elapsedSec, onEliminate);
  }
}

function stepRaceBot(
  bot: BotEntity,
  mapDef: UnifiedMapDef,
  dt: number,
  elapsedSec: number,
  safeGlassIds: Set<string>,
  brokenGlassIds: Set<string>,
  onGlassBreak: (glassId: string) => void,
  onQualify: (bot: BotEntity) => void,
  onEliminate: (bot: BotEntity) => void
): void {
  const boxes = getAllRaceBoxes(mapDef, elapsedSec, brokenGlassIds);
  const isKart = mapDef.vehicleMode === 'kart';

  // Red Light, Green Light Freeze Logic!
  const redPhase = mapDef.redLightEnabled ? computeRedLightPhase(elapsedSec) : 'green';
  const shouldFreeze = mapDef.redLightEnabled && (redPhase === 'red' || (redPhase === 'yellow' && bot.skill > 0.8));

  if (bot.aiTimer <= 0) {
    bot.aiTimer = 0.22 + Math.random() * 0.25;
    bot.targetX = (Math.random() - 0.5) * 5.2;

    // 1. Follow curved Kart GP waypoints smoothly
    if (mapDef.waypoints && mapDef.waypoints.length > 0) {
      const nextWp = mapDef.waypoints.find((w) => w.z < bot.z - 4) || mapDef.waypoints[mapDef.waypoints.length - 1];
      bot.targetX = nextWp.x + (Math.random() - 0.5) * 4.0;
    }

    // 2. Glass Bridge intelligent pair selection (learns from broken panes!)
    if (mapDef.glassTiles.length > 0) {
      const aheadPairs = mapDef.glassTiles.filter((g) => g.z < bot.z - 1.5 && g.z > bot.z - 14);
      if (aheadPairs.length > 0) {
        const pairIdx = aheadPairs[0].pairIndex;
        const left = aheadPairs.find((g) => g.pairIndex === pairIdx && g.side === 'left');
        const right = aheadPairs.find((g) => g.pairIndex === pairIdx && g.side === 'right');
        let pick: 'left' | 'right' = bot.glassChoice.get(pairIdx) || (Math.random() < 0.5 ? 'left' : 'right');
        if (left && brokenGlassIds.has(left.id)) pick = 'right';
        else if (right && brokenGlassIds.has(right.id)) pick = 'left';
        bot.glassChoice.set(pairIdx, pick);
        bot.targetX = pick === 'left' ? -3.2 : 3.2;
      }
    }

    // 3. Aim toward upcoming Trampolines on parkour/escape maps
    for (const bp of mapDef.bouncePads) {
      if (bot.z > bp.z && bot.z - bp.z < 16 && Math.abs(bot.y - bp.y) < 2.2) {
        bot.targetX = bp.x;
        break;
      }
    }

    // 4. Steer around tall Solid Obstacle Walls (Crush Escape, Red Light, Kart GP)
    for (const p of mapDef.staticPlatforms) {
      if (!p.solidSides) continue;
      if (bot.z > p.z && bot.z - p.z < 13 && p.h > 1.5) {
        const leftEdge = p.x - p.w / 2;
        const rightEdge = p.x + p.w / 2;
        if (bot.targetX > leftEdge - 1.1 && bot.targetX < rightEdge + 1.1) {
          // Choose whichever side has open space inside the corridor (-8..+8)
          const goRight = rightEdge + 2.2 <= 8.5;
          const goLeft = leftEdge - 2.2 >= -8.5;
          if (goRight && goLeft) {
            bot.targetX = Math.abs(bot.x - (rightEdge + 2.2)) < Math.abs(bot.x - (leftEdge - 2.2))
              ? rightEdge + 2.2
              : leftEdge - 2.2;
          } else if (goRight) {
            bot.targetX = rightEdge + 2.2;
          } else if (goLeft) {
            bot.targetX = leftEdge - 2.2;
          } else {
            bot.targetX = 0; // center gap between twin walls
          }
        }
      }
    }

    // 4b. Steer around ONCOMING Moving Wall Waves rushing toward us (Crush Escape!)
    let nearestWallDist = Infinity;
    let nearestOncomingWall: (typeof mapDef.trafficVehicles)[number] | null = null;
    for (const tv of mapDef.trafficVehicles) {
      if (tv.axis !== 'z' || tv.direction !== 1 || tv.h <= 1.2) continue;
      const pos = computeTrafficPosition(tv, elapsedSec);
      const dz = bot.z - pos.z;
      if (dz > -0.5 && dz < 18 && Math.abs(bot.y + 0.8 - pos.y) < 2.2 && dz < nearestWallDist) {
        nearestWallDist = dz;
        nearestOncomingWall = tv;
      }
    }
    if (nearestOncomingWall) {
      if (nearestOncomingWall.laneX < -1.5) {
        bot.targetX = 5.6; // Wall on left -> go right
      } else if (nearestOncomingWall.laneX > 1.5) {
        bot.targetX = -5.6; // Wall on right -> go left
      } else if (nearestOncomingWall.w >= 7) {
        bot.targetX = bot.x >= 0 ? 6.4 : -6.4; // Center monolith -> split side
      } else {
        bot.targetX = 0; // Twin side walls -> squeeze center!
      }
    }

    // 5. Align with narrow moving platforms ahead
    for (const mp of mapDef.movingPlatforms) {
      if (bot.z > mp.baseZ && bot.z - mp.baseZ < 14) {
        const offset = Math.sin(elapsedSec * mp.speed + mp.phase) * mp.amplitude;
        bot.targetX = mp.baseX + (mp.axis === 'x' ? offset : 0);
        break;
      }
    }

    // 6. Aim for currently-solid Blinking Platforms
    for (const bp of mapDef.blinkingPlatforms) {
      if (bot.z > bp.z && bot.z - bp.z < 12 && computeBlinkState(bp, elapsedSec) !== 'off') {
        bot.targetX = bp.x;
        break;
      }
    }
  }

  let desiredVx = 0;
  let desiredVz = 0;

  if (!shouldFreeze) {
    const baseSpeed = isKart ? 18.0 + bot.skill * 4.8 : PHYSICS.MOVE_SPEED * (0.76 + bot.skill * 0.25);
    const dx = bot.targetX - bot.x;
    desiredVx = Math.max(-baseSpeed * 0.72, Math.min(baseSpeed * 0.72, dx * 2.8));
    desiredVz = -baseSpeed;

    // Wait briefly if next blinking platform directly ahead is currently OFF
    for (const bp of mapDef.blinkingPlatforms) {
      if (
        bot.z > bp.z + bp.d / 2 &&
        bot.z - (bp.z + bp.d / 2) < 4.5 &&
        Math.abs(bot.x - bp.x) < bp.w * 0.7 &&
        computeBlinkState(bp, elapsedSec) === 'off'
      ) {
        desiredVz = 0;
        desiredVx *= 0.2;
        break;
      }
    }
  }

  if (bot.stunTimer <= 0) {
    const accel = shouldFreeze ? 16 : bot.isGrounded ? 10 : 5;
    bot.vx += (desiredVx - bot.vx) * Math.min(1, dt * accel);
    bot.vz += (desiredVz - bot.vz) * Math.min(1, dt * accel);
    if (Math.hypot(bot.vx, bot.vz) > 0.6) {
      bot.rotY = Math.atan2(bot.vx, bot.vz);
    }
  }

  // Red Light penalty if bot is caught moving too fast during Red!
  if (mapDef.redLightEnabled && redPhase === 'red' && bot.stunTimer <= 0) {
    const hSpeed = Math.hypot(bot.vx, bot.vz);
    if (hSpeed > 1.8) {
      bot.vx = (Math.random() - 0.5) * 4;
      bot.vy = 6.5;
      bot.vz = 12.0;
      bot.stunTimer = 0.7;
      bot.isGrounded = false;
    }
  }

  // Auto-jump gaps, low hurdles, and sweepers! (DISABLED for Kart GP — pure steering & NOS!)
  if (!isKart && !shouldFreeze && bot.isGrounded && bot.jumpCooldown <= 0 && bot.stunTimer <= 0) {
    const lookDist = isKart ? 3.8 : 2.5;
    const floorAhead = hasFloorAt(boxes, bot.x, bot.z - lookDist, bot.y);
    let hurdleAhead = false;
    for (const p of mapDef.staticPlatforms) {
      if (p.solidSides && p.h <= 1.55 && bot.z > p.z && bot.z - p.z < (isKart ? 5.2 : 3.2)) {
        if (Math.abs(bot.x - p.x) < p.w / 2 + 0.5) {
          hurdleAhead = true;
          break;
        }
      }
    }
    // Also jump over ONCOMING low moving hurdles rushing toward us (Crush Escape!)
    if (!hurdleAhead) {
      for (const tv of mapDef.trafficVehicles) {
        if (tv.axis !== 'z' || tv.direction !== 1 || tv.h > 1.2) continue;
        const pos = computeTrafficPosition(tv, elapsedSec);
        const dz = bot.z - pos.z;
        if (dz > 0.2 && dz < 4.8 && Math.abs(bot.x - pos.x) < tv.w / 2 + 0.5 && Math.abs(bot.y + 0.5 - pos.y) < 1.8) {
          hurdleAhead = true;
          break;
        }
      }
    }
    const nearSweeper = mapDef.sweepers.some(
      (sw) => Math.abs(bot.z - sw.z) < 2.2 && Math.abs(bot.y + 0.7 - sw.y) < 1.3
    );

    if (!floorAhead || hurdleAhead || nearSweeper) {
      bot.vy = PHYSICS.JUMP_VELOCITY;
      bot.isGrounded = false;
      bot.jumpCooldown = 0.65;
    }
  }

  // Gravity & Integrate
  bot.vy += PHYSICS.GRAVITY * dt;
  const prevY = bot.y;
  bot.x += bot.vx * dt;
  bot.y += bot.vy * dt;
  bot.z += bot.vz * dt;

  // Platform landing + Solid Side Wall blocking
  bot.isGrounded = false;
  const r = PHYSICS.PLAYER_RADIUS;
  for (const b of boxes) {
    const overlapX = bot.x + r > b.minX && bot.x - r < b.maxX;
    const overlapZ = bot.z + r > b.minZ && bot.z - r < b.maxZ;
    if (overlapX && overlapZ) {
      if (prevY >= b.maxY - 0.45 && bot.y <= b.maxY && bot.vy <= 0) {
        if (b.glassId && !safeGlassIds.has(b.glassId)) {
          // Fragile glass shatters immediately under bot!
          onGlassBreak(b.glassId);
          continue;
        }
        bot.y = b.maxY;
        bot.vy = 0;
        bot.isGrounded = true;
        if (b.vx) bot.x += b.vx * dt;
        if (b.vy) bot.y += b.vy * dt;
        if (b.vz) bot.z += b.vz * dt;
        if (b.isFinish) onQualify(bot);
        continue;
      }
      // Solid side collision for vertical obstacle blocks
      if (b.solidSides && bot.y < b.maxY - 0.25 && bot.y + PHYSICS.PLAYER_HEIGHT > b.minY + 0.1) {
        const pushLeft = b.minX - (bot.x + r);
        const pushRight = b.maxX - (bot.x - r);
        const pushFront = b.maxZ - (bot.z - r);
        const pushBack = b.minZ - (bot.z + r);
        const minPen = Math.min(Math.abs(pushLeft), Math.abs(pushRight), Math.abs(pushFront), Math.abs(pushBack));
        if (minPen === Math.abs(pushFront)) {
          bot.z = b.maxZ + r + 0.02;
          bot.vz = Math.max(0, bot.vz);
        } else if (minPen === Math.abs(pushBack)) {
          bot.z = b.minZ - r - 0.02;
          bot.vz = Math.min(0, bot.vz);
        } else if (minPen === Math.abs(pushLeft)) {
          bot.x = b.minX - r - 0.02;
          bot.vx = Math.min(0, bot.vx);
        } else {
          bot.x = b.maxX + r + 0.02;
          bot.vx = Math.max(0, bot.vx);
        }
      }
    }
  }

  // Conveyors
  for (const cv of mapDef.conveyors) {
    if (
      Math.abs(bot.x - cv.x) < cv.w / 2 &&
      Math.abs(bot.z - cv.z) < cv.d / 2 &&
      Math.abs(bot.y - (cv.y + cv.h / 2)) < 0.75
    ) {
      bot.x += cv.pushX * dt;
      bot.z += cv.pushZ * dt;
    }
  }

  // Trampoline Bounce Pads
  for (const bp of mapDef.bouncePads) {
    if (Math.hypot(bot.x - bp.x, bot.z - bp.z) < bp.radius + 0.5 && Math.abs(bot.y - bp.y) < 1.1) {
      bot.vy = bp.bounceY;
      if (bp.boostZ) bot.vz = Math.min(bot.vz, bp.boostZ);
      bot.isGrounded = false;
    }
  }

  // Speed Boost Pads
  if (bot.boostCooldown <= 0) {
    for (const bp of mapDef.boostPads) {
      if (
        Math.abs(bot.x - bp.x) < bp.w / 2 + 0.5 &&
        Math.abs(bot.z - bp.z) < bp.d / 2 + 0.5 &&
        Math.abs(bot.y - bp.y) < 0.9
      ) {
        bot.vz = Math.min(bot.vz, bp.boostZ);
        if (bp.boostY > 0) {
          bot.vy = Math.max(bot.vy, bp.boostY);
          bot.isGrounded = false;
        }
        bot.boostCooldown = 0.55;
        break;
      }
    }
  }

  // Pendulum Hammer collisions
  for (const pm of mapDef.pendulums) {
    const head = computePendulumHeadPos(pm, elapsedSec);
    const dist = Math.hypot(bot.x - head.x, bot.y + 0.7 - head.y, bot.z - head.z);
    if (dist < pm.headRadius + r) {
      const sign = bot.x >= head.x ? 1 : -1;
      bot.vx = sign * 13.5;
      bot.vy = 6.2;
      bot.vz = 4.0;
      bot.stunTimer = 0.35;
      bot.isGrounded = false;
    }
  }

  // Bumpers, Sweepers & Traffic
  applySharedHazardPhysics(bot, mapDef, elapsedSec);

  // Chasing Crusher Wall check!
  if (mapDef.chaserWall) {
    const wallZ = computeChaserWallZ(mapDef.chaserWall, elapsedSec);
    if (bot.z > wallZ - 0.8) {
      onEliminate(bot);
      return;
    }
  }

  // Checkpoints & Finish
  for (const cp of mapDef.checkpoints) {
    if (cp.index > bot.checkpointIndex && bot.z <= cp.z + 2 && bot.isGrounded) {
      bot.checkpointIndex = cp.index;
    }
  }
  if (bot.z <= mapDef.finishZ + 2 && bot.y > -2) {
    onQualify(bot);
  }
  if (bot.y < PHYSICS.FALL_Y_THRESHOLD) {
    if (mapDef.chaserWall) {
      onEliminate(bot);
    } else {
      bot.respawnTimer = PHYSICS.RESPAWN_DELAY_MS / 1000;
    }
  }

  updateBotAnim(bot);
}

function stepArenaSurvivalBot(
  bot: BotEntity,
  mapDef: UnifiedMapDef,
  dt: number,
  elapsedSec: number,
  onEliminate: (bot: BotEntity) => void
): void {
  const arena = mapDef.staticPlatforms[0] || { x: 0, y: 0, z: 0, w: 18, h: 1.6, d: 22 };
  const safeHalfX = arena.w / 2 - 2.0;
  const safeHalfZ = arena.d / 2 - 2.0;

  if (bot.aiTimer <= 0) {
    bot.aiTimer = 0.2 + Math.random() * 0.25;
    let bestX = (Math.random() - 0.5) * safeHalfX * 1.1;
    let bestZ = mapDef.id === 'block_dash' ? -3 + (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * safeHalfZ * 1.1;

    if (mapDef.id === 'block_dash') {
      let nearestWave: (typeof mapDef.trafficVehicles)[number] | null = null;
      let bestDist = Infinity;
      for (const tv of mapDef.trafficVehicles) {
        const pos = computeTrafficPosition(tv, elapsedSec);
        const dz = bot.z - pos.z;
        if (dz > -1.0 && dz < 14 && dz < bestDist) {
          bestDist = dz;
          nearestWave = tv;
        }
      }
      if (nearestWave) {
        if (nearestWave.w >= 14) {
          bestX = Math.max(-safeHalfX, Math.min(safeHalfX, bot.x));
        } else if (nearestWave.laneX < -1.5) {
          bestX = 5.6;
        } else if (nearestWave.laneX > 1.5) {
          bestX = -5.6;
        } else {
          bestX = bot.x >= 0 ? 6.2 : -6.2;
        }
      }
    }

    bot.targetX = Math.max(-safeHalfX, Math.min(safeHalfX, bestX));
    bot.targetZ = Math.max(-safeHalfZ, Math.min(safeHalfZ, bestZ));
  }

  const dx = bot.targetX - bot.x;
  const dz = bot.targetZ - bot.z;
  const dist = Math.hypot(dx, dz) || 1;
  const speed = PHYSICS.MOVE_SPEED * (0.76 + bot.skill * 0.24);
  const desiredVx = dist > 0.6 ? (dx / dist) * speed : 0;
  const desiredVz = dist > 0.6 ? (dz / dist) * speed : 0;

  if (bot.stunTimer <= 0) {
    bot.vx += (desiredVx - bot.vx) * Math.min(1, dt * 11);
    bot.vz += (desiredVz - bot.vz) * Math.min(1, dt * 11);
    if (Math.hypot(bot.vx, bot.vz) > 0.5) {
      bot.rotY = Math.atan2(bot.vx, bot.vz);
    }
  }

  // Jump incoming low hurdles (Block Dash) & Laser Beams (Laser Dash)!
  if (bot.isGrounded && bot.jumpCooldown <= 0 && bot.stunTimer <= 0) {
    let needJump = false;
    for (const tv of mapDef.trafficVehicles) {
      if (tv.h > 1.15) continue;
      const pos = computeTrafficPosition(tv, elapsedSec);
      const dzW = bot.z - pos.z;
      if (dzW > 0.2 && dzW < 3.4 && Math.abs(bot.x - pos.x) < tv.w / 2 + 0.5) {
        needJump = true;
        break;
      }
    }
    if (!needJump) {
      for (const las of mapDef.lasers) {
        const st = computeLaserState(las, elapsedSec);
        if (las.kind === 'sweep_z' && Math.abs(bot.z - st.z) < 2.2) {
          needJump = true;
          break;
        }
        if (las.kind === 'sweep_x' && Math.abs(bot.x - st.x) < 2.2) {
          needJump = true;
          break;
        }
        if (las.kind === 'rotate') {
          const cosA = Math.cos(st.angle);
          const sinA = Math.sin(st.angle);
          const perp = (bot.x - st.x) * sinA + (bot.z - st.z) * cosA;
          if (Math.abs(perp) < 2.3) {
            needJump = true;
            break;
          }
        }
      }
    }
    if (needJump) {
      bot.vy = PHYSICS.JUMP_VELOCITY;
      bot.isGrounded = false;
      bot.jumpCooldown = 0.62;
    }
  }

  bot.vy += PHYSICS.GRAVITY * dt;
  const prevY = bot.y;
  bot.x += bot.vx * dt;
  bot.y += bot.vy * dt;
  bot.z += bot.vz * dt;

  bot.isGrounded = false;
  const topY = arena.y + arena.h / 2;
  const r = PHYSICS.PLAYER_RADIUS;
  if (
    bot.x + r > arena.x - arena.w / 2 &&
    bot.x - r < arena.x + arena.w / 2 &&
    bot.z + r > arena.z - arena.d / 2 &&
    bot.z - r < arena.z + arena.d / 2
  ) {
    if (prevY >= topY - 0.45 && bot.y <= topY && bot.vy <= 0) {
      bot.y = topY;
      bot.vy = 0;
      bot.isGrounded = true;
    }
  }

  for (const bp of mapDef.bouncePads) {
    if (Math.hypot(bot.x - bp.x, bot.z - bp.z) < bp.radius + 0.4 && Math.abs(bot.y - bp.y) < 1.1) {
      bot.vy = bp.bounceY;
      bot.isGrounded = false;
    }
  }

  applySharedHazardPhysics(bot, mapDef, elapsedSec);

  if (bot.y < PHYSICS.FALL_Y_THRESHOLD) {
    onEliminate(bot);
    return;
  }
  updateBotAnim(bot);
}

function stepHexSurvivalBot(
  bot: BotEntity,
  mapDef: UnifiedMapDef,
  allPlayers: { id: string; x: number; y: number; z: number; eliminated: boolean }[],
  dt: number,
  elapsedSec: number,
  warningTiles: Set<string>,
  removedTiles: Set<string>,
  onHexTouch: (tileId: string) => void,
  onEliminate: (bot: BotEntity) => void
): void {
  const tiles = mapDef.hexTiles;
  const r = PHYSICS.PLAYER_RADIUS;

  if (bot.aiTimer <= 0) {
    bot.aiTimer = 0.2 + Math.random() * 0.24;
    let bestTile: (typeof tiles)[number] | null = null;
    let bestScore = -Infinity;
    for (const tile of tiles) {
      if (removedTiles.has(tile.id) || warningTiles.has(tile.id)) continue;
      if (Math.abs(tile.y - bot.y) > 3.2) continue;
      const d = Math.hypot(tile.x - bot.x, tile.z - bot.z);
      if (d > 10) continue;
      let crowdPenalty = 0;
      for (const p of allPlayers) {
        if (p.id === bot.info.id || p.eliminated) continue;
        if (Math.hypot(p.x - tile.x, p.z - tile.z) < 2.2) crowdPenalty += 3;
      }
      const score = 10 - d - crowdPenalty - Math.hypot(tile.x, tile.z) * 0.08 + Math.random() * 1.5;
      if (score > bestScore) {
        bestScore = score;
        bestTile = tile;
      }
    }
    if (bestTile) {
      bot.targetX = bestTile.x;
      bot.targetZ = bestTile.z;
    }
  }

  const dx = bot.targetX - bot.x;
  const dz = bot.targetZ - bot.z;
  const dist = Math.hypot(dx, dz) || 1;
  const speed = PHYSICS.MOVE_SPEED * (0.72 + bot.skill * 0.22);

  if (bot.stunTimer <= 0) {
    bot.vx += ((dx / dist) * speed - bot.vx) * Math.min(1, dt * 8);
    bot.vz += ((dz / dist) * speed - bot.vz) * Math.min(1, dt * 8);
    if (Math.hypot(bot.vx, bot.vz) > 0.5) {
      bot.rotY = Math.atan2(bot.vx, bot.vz);
    }
  }

  if (bot.isGrounded && bot.jumpCooldown <= 0 && dist > 2.4 && Math.random() < 0.16) {
    bot.vy = PHYSICS.JUMP_VELOCITY * 0.92;
    bot.isGrounded = false;
    bot.jumpCooldown = 0.72;
  }

  bot.vy += PHYSICS.GRAVITY * dt;
  const prevY = bot.y;
  bot.x += bot.vx * dt;
  bot.y += bot.vy * dt;
  bot.z += bot.vz * dt;

  bot.isGrounded = false;
  for (const tile of tiles) {
    if (removedTiles.has(tile.id)) continue;
    const d = Math.hypot(bot.x - tile.x, bot.z - tile.z);
    const topY = tile.y + 0.275;
    if (d < tile.radius + 0.12) {
      if (prevY >= topY - 0.45 && bot.y <= topY && bot.vy <= 0) {
        bot.y = topY;
        bot.vy = 0;
        bot.isGrounded = true;
        onHexTouch(tile.id);
        break;
      }
    }
  }

  if (bot.y < PHYSICS.FALL_Y_THRESHOLD) {
    onEliminate(bot);
    return;
  }
  updateBotAnim(bot);
}

function applySharedHazardPhysics(bot: BotEntity, mapDef: UnifiedMapDef, elapsedSec: number): void {
  const r = PHYSICS.PLAYER_RADIUS;

  for (const bm of mapDef.bumpers) {
    const d = Math.hypot(bot.x - bm.x, bot.z - bm.z);
    const minDist = bm.radius + r;
    if (d < minDist && Math.abs(bot.y - bm.y) < 1.6) {
      const nx = d > 0.01 ? (bot.x - bm.x) / d : 1;
      const nz = d > 0.01 ? (bot.z - bm.z) / d : 0;
      bot.vx = nx * bm.bounceForce;
      bot.vz = nz * bm.bounceForce;
      bot.vy = 5.2;
      bot.stunTimer = 0.25;
      bot.isGrounded = false;
    }
  }

  for (const sw of mapDef.sweepers) {
    if (Math.abs(bot.y + 0.7 - sw.y) > 1.05) continue;
    const angle = elapsedSec * sw.speed;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const relX = bot.x - sw.x;
    const relZ = bot.z - sw.z;
    const along = relX * cosA - relZ * sinA;
    const perp = relX * sinA + relZ * cosA;
    if (Math.abs(along) < sw.armLength && Math.abs(perp) < sw.armRadius + r) {
      const sign = sw.speed >= 0 ? (along >= 0 ? 1 : -1) : (along >= 0 ? -1 : 1);
      bot.vx = -sinA * sign * 13.5;
      bot.vz = cosA * sign * 13.5;
      bot.vy = 5.8;
      bot.stunTimer = 0.35;
      bot.isGrounded = false;
    }
  }

  for (const tv of mapDef.trafficVehicles) {
    const pos = computeTrafficPosition(tv, elapsedSec);
    const hitX = Math.abs(bot.x - pos.x) < tv.w / 2 + r * 0.85;
    const hitZ = Math.abs(bot.z - pos.z) < tv.d / 2 + r * 0.85;
    const hitY = bot.y < pos.y + tv.h / 2 - 0.1 && bot.y + PHYSICS.PLAYER_HEIGHT > pos.y - tv.h / 2 + 0.1;
    if (hitX && hitZ && hitY) {
      bot.vx = tv.axis === 'x' ? tv.direction * 14.0 : (bot.x >= pos.x ? 1 : -1) * 7.0;
      bot.vz = tv.axis === 'z' ? tv.direction * 14.5 : (bot.z >= pos.z ? 1 : -1) * 4.5;
      bot.vy = 7.0;
      bot.stunTimer = 0.4;
      bot.isGrounded = false;
    }
  }

  for (const las of mapDef.lasers) {
    const st = computeLaserState(las, elapsedSec);
    if (Math.abs(bot.y + 0.55 - st.y) > 0.72) continue;
    const cosA = Math.cos(st.angle);
    const sinA = Math.sin(st.angle);
    const relX = bot.x - st.x;
    const relZ = bot.z - st.z;
    const along = relX * cosA - relZ * sinA;
    const perp = relX * sinA + relZ * cosA;
    if (Math.abs(along) < las.length / 2 && Math.abs(perp) < 0.65) {
      const outD = Math.hypot(bot.x, bot.z) || 1;
      bot.vx = (bot.x / outD) * 14.5;
      bot.vz = (bot.z / outD) * 14.5;
      bot.vy = 6.2;
      bot.stunTimer = 0.38;
      bot.isGrounded = false;
    }
  }
}

function updateBotAnim(bot: BotEntity): void {
  if (bot.stunTimer > 0) bot.animState = 'stunned';
  else if (!bot.isGrounded) bot.animState = bot.vy > 0 ? 'jump' : 'fall';
  else if (Math.hypot(bot.vx, bot.vz) > 1.2) bot.animState = 'run';
  else bot.animState = 'idle';
}
