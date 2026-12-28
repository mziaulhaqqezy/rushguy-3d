import type { MapId, MapKind, PlayableMapId, RedLightPhase } from '../../shared/types.js';
import {
  SKY_DASH_CONFIG,
  type BoostPad,
  type Bumper,
  type Checkpoint,
  type MovingPlatform,
  type SpinningSweeper,
  type StaticPlatform,
  type TrafficVehicle,
} from './skyDashConfig.js';
import { HEXA_DROP_TILES, HEXA_LAYER_HEIGHTS, type HexTileDef } from './hexaDropConfig.js';

export interface SolidBlockPlatform extends StaticPlatform {
  solidSides?: boolean; // True for vertical obstacle walls / barriers that physically block walking through
}

export interface BouncePad {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  bounceY: number;
  boostZ?: number;
  color: string;
}

export interface ConveyorBelt {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  pushX: number;
  pushZ: number;
  color: string;
}

export interface PendulumHammer {
  id: string;
  pivotX: number;
  pivotY: number;
  pivotZ: number;
  ropeLength: number;
  headRadius: number;
  maxAngle: number; // radians
  speed: number;
  phase: number;
  color: string;
}

export interface BlinkingPlatform {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  period: number;  // total cycle sec
  onRatio: number; // fraction of period when solid (0..1)
  phase: number;   // 0..1 offset
  color: string;
}

export interface GlassTile {
  id: string;
  pairIndex: number;
  side: 'left' | 'right';
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

export interface LaserBeam {
  id: string;
  kind: 'sweep_z' | 'sweep_x' | 'rotate';
  x: number;
  y: number;
  z: number;
  length: number;
  speed: number;
  phase: number;
  minPos?: number;
  maxPos?: number;
  color: string;
}

export interface ChaserWallConfig {
  startZ: number;
  endZ: number;
  delaySec: number;
  baseSpeed: number;
  maxSpeed: number;
  width: number;
  height: number;
}

export interface UnifiedMapDef {
  id: MapId;
  kind: MapKind;
  name: string;
  vehicleMode: 'foot' | 'kart';
  redLightEnabled: boolean;
  chaserWall: ChaserWallConfig | null;
  finishZ: number;
  checkpoints: Checkpoint[];
  staticPlatforms: SolidBlockPlatform[];
  movingPlatforms: MovingPlatform[];
  sweepers: SpinningSweeper[];
  bumpers: Bumper[];
  trafficVehicles: TrafficVehicle[];
  boostPads: BoostPad[];
  bouncePads: BouncePad[];
  conveyors: ConveyorBelt[];
  pendulums: PendulumHammer[];
  blinkingPlatforms: BlinkingPlatform[];
  glassTiles: GlassTile[];
  lasers: LaserBeam[];
  hexTiles: HexTileDef[];
  hexRingHeights: number[];
  hexRingRadius: number;
  spawnStyle: 'grid' | 'circle' | 'plaza';
  spawnY: number;
  /** Optional track guide waypoints (used by Bots on curved Kart GP tracks) */
  waypoints?: { x: number; z: number }[];
}

export function computeChaserWallZ(cfg: ChaserWallConfig, elapsedSec: number): number {
  const activeT = Math.max(0, elapsedSec - cfg.delaySec);
  const rampT = Math.min(1, activeT / 32);
  const avgSpeed = cfg.baseSpeed + (cfg.maxSpeed - cfg.baseSpeed) * 0.5 * rampT;
  return Math.max(cfg.endZ, cfg.startZ - activeT * avgSpeed);
}

const RED_LIGHT_SCHEDULE: { green: number; yellow: number; red: number }[] = [
  { green: 4.2, yellow: 1.0, red: 2.4 },
  { green: 3.1, yellow: 0.9, red: 2.8 },
  { green: 4.8, yellow: 1.0, red: 2.3 },
  { green: 2.7, yellow: 0.85, red: 2.6 },
];

export function computeRedLightPhase(elapsedSec: number): RedLightPhase {
  if (elapsedSec < 2.2) return 'green';
  const totalCycle = RED_LIGHT_SCHEDULE.reduce((sum, s) => sum + s.green + s.yellow + s.red, 0);
  let t = (elapsedSec - 2.2) % totalCycle;
  for (const seg of RED_LIGHT_SCHEDULE) {
    if (t < seg.green) return 'green';
    t -= seg.green;
    if (t < seg.yellow) return 'yellow';
    t -= seg.yellow;
    if (t < seg.red) return 'red';
    t -= seg.red;
  }
  return 'green';
}

export function computeBlinkState(
  bp: BlinkingPlatform,
  elapsedSec: number
): 'solid' | 'warning' | 'off' {
  const cyclePos = ((elapsedSec / bp.period) + bp.phase) % 1;
  if (cyclePos >= bp.onRatio) return 'off';
  const warnStart = Math.max(0, bp.onRatio - 0.85 / bp.period);
  if (cyclePos >= warnStart) return 'warning';
  return 'solid';
}

export function computePendulumHeadPos(p: PendulumHammer, elapsedSec: number): { x: number; y: number; z: number; angle: number } {
  const angle = Math.sin(elapsedSec * p.speed + p.phase) * p.maxAngle;
  return {
    x: p.pivotX + Math.sin(angle) * p.ropeLength,
    y: p.pivotY - Math.cos(angle) * p.ropeLength,
    z: p.pivotZ,
    angle,
  };
}

export function computeLaserState(l: LaserBeam, elapsedSec: number): { x: number; y: number; z: number; angle: number } {
  if (l.kind === 'rotate') {
    return { x: l.x, y: l.y, z: l.z, angle: elapsedSec * l.speed + l.phase };
  }
  const minP = l.minPos ?? -10;
  const maxP = l.maxPos ?? 10;
  const span = maxP - minP;
  // Ping-pong smooth sweep back and forth across the arena
  const wave = (Math.sin(elapsedSec * l.speed + l.phase) + 1) * 0.5;
  const pos = minP + wave * span;
  if (l.kind === 'sweep_z') {
    return { x: l.x, y: l.y, z: pos, angle: 0 };
  }
  return { x: pos, y: l.y, z: l.z, angle: Math.PI / 2 };
}

function createEmptyExtras() {
  return {
    vehicleMode: 'foot' as const,
    redLightEnabled: false,
    chaserWall: null,
    bouncePads: [] as BouncePad[],
    conveyors: [] as ConveyorBelt[],
    pendulums: [] as PendulumHammer[],
    blinkingPlatforms: [] as BlinkingPlatform[],
    glassTiles: [] as GlassTile[],
    lasers: [] as LaserBeam[],
  };
}

// === 0. PLAYABLE 3D WAITING LOBBY PLAZA ===
const LOBBY_PLAZA_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'lobby_plaza',
  kind: 'lobby',
  name: 'Lobby Plaza',
  finishZ: -999,
  checkpoints: [{ index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 0 }],
  staticPlatforms: [
    { id: 'lobby_main', x: 0, y: 0, z: 0, w: 24, h: 1.4, d: 24, color: '#3b82f6', isStart: true },
    { id: 'lobby_stage', x: 0, y: 1.1, z: -8.0, w: 9.5, h: 1.0, d: 4.5, color: '#facc15' },
    { id: 'lobby_step1', x: 9.0, y: 2.6, z: -2, w: 3.6, h: 0.8, d: 3.6, color: '#34d399' },
    { id: 'lobby_step2', x: 9.0, y: 4.8, z: -7.0, w: 3.6, h: 0.8, d: 3.6, color: '#38bdf8' },
  ],
  movingPlatforms: [
    { id: 'lobby_mp', baseX: -9.0, baseY: 2.2, baseZ: -2, w: 3.6, h: 0.7, d: 3.6, axis: 'y', amplitude: 1.4, speed: 1.4, phase: 0, color: '#f472b6' },
  ],
  sweepers: [],
  bumpers: [
    { id: 'lobby_bm1', x: -7.5, y: 1.4, z: 7.5, radius: 1.15, height: 1.3, bounceForce: 13.0, color: '#ec4899' },
    { id: 'lobby_bm2', x: 7.5, y: 1.4, z: 7.5, radius: 1.15, height: 1.3, bounceForce: 13.0, color: '#f59e0b' },
  ],
  trafficVehicles: [],
  boostPads: [
    { id: 'lobby_bp1', x: 0, y: 0.75, z: 6.0, w: 3.2, d: 3.0, boostZ: -14.0, boostY: 9.5 },
  ],
  bouncePads: [
    { id: 'lobby_tramp', x: 9.0, y: 0.82, z: 2.5, radius: 1.6, bounceY: 16.5, color: '#ec4899' },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'plaza',
  spawnY: 1.8,
};

// === 1. CRUSH ESCAPE (Giant Chasing Wall Behind + Oncoming Moving Block Walls Rushing Toward You!) ===
const CRUSH_ESCAPE_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'crush_escape',
  kind: 'race',
  name: 'Crush Escape',
  chaserWall: {
    startZ: 15,
    endZ: -255,
    delaySec: 1.2,
    baseSpeed: 6.2,
    maxSpeed: 8.6,
    width: 22,
    height: 8.0,
  },
  finishZ: -260,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 4 },
    { index: 1, z: -76, spawnX: 0, spawnY: 2.2, spawnZ: -76 },
    { index: 2, z: -151, spawnX: 0, spawnY: 2.4, spawnZ: -151 },
    { index: 3, z: -216, spawnX: 0, spawnY: 2.8, spawnZ: -216 },
  ],
  staticPlatforms: [
    // Continuous neon escape corridor decks
    { id: 'ce_start', x: 0, y: 0, z: 2, w: 18, h: 1.4, d: 16, color: '#ef4444', isStart: true },
    { id: 'ce_cor1', x: 0, y: 0, z: -38, w: 18, h: 1.4, d: 64, color: '#1e293b', isHighway: true },
    { id: 'cp1', x: 0, y: 0.2, z: -76, w: 18, h: 1.4, d: 14, color: '#10b981' },
    { id: 'ce_cor2', x: 0, y: 0.2, z: -114, w: 18, h: 1.4, d: 62, color: '#1e293b', isHighway: true },
    { id: 'cp2', x: 0, y: 0.4, z: -151, w: 18, h: 1.4, d: 14, color: '#10b981' },
    { id: 'ce_cor3', x: 0, y: 0.4, z: -184, w: 18, h: 1.4, d: 54, color: '#1e293b', isHighway: true },
    { id: 'cp3', x: 0, y: 0.6, z: -216, w: 18, h: 1.4, d: 12, color: '#10b981' },
    { id: 'ce_final', x: 0, y: 0.8, z: -239, w: 16, h: 1.4, d: 34, color: '#fef08a' },
    { id: 'finish', x: 0, y: 1.0, z: -264, w: 20, h: 1.6, d: 18, color: '#facc15', isFinish: true },

    // High-Risk Upper Skywalk Shortcut reachable via Trampoline in Corridor 2!
    { id: 'ce_sc_sky', x: 0, y: 5.5, z: -116, w: 3.8, h: 0.9, d: 44, color: '#f59e0b', isShortcut: true, shortcutId: 'ce_roof_run' },
  ],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [],
  trafficVehicles: [
    // === CORRIDOR 1 (z = -68 -> -8): ONCOMING WALL WAVES RUSHING TOWARD PLAYERS (+Z)! ===
    // Wave 1: Giant Left Wall rushing at you (dodge RIGHT!)
    { id: 'ce_mw1', axis: 'z', direction: 1, laneX: -3.6, laneY: 2.05, laneZ: 0, minPos: -68, maxPos: -6, speed: 9.2, phaseOffset: 0.0, w: 10.6, h: 2.7, d: 2.0, color: '#ef4444', kind: 'bus' },
    // Wave 2: Full-width Low Jump Hurdle rushing at you (JUMP OVER!)
    { id: 'ce_mw2', axis: 'z', direction: 1, laneX: 0, laneY: 1.18, laneZ: 0, minPos: -68, maxPos: -6, speed: 9.2, phaseOffset: 0.25, w: 17.6, h: 0.95, d: 1.4, color: '#38bdf8', kind: 'racer' },
    // Wave 3: Giant Right Wall rushing at you (dodge LEFT!)
    { id: 'ce_mw3', axis: 'z', direction: 1, laneX: 3.6, laneY: 2.05, laneZ: 0, minPos: -68, maxPos: -6, speed: 9.2, phaseOffset: 0.5, w: 10.6, h: 2.7, d: 2.0, color: '#f97316', kind: 'bus' },
    // Wave 4: Twin Outer Walls leaving ONLY a Center Gap rushing at you!
    { id: 'ce_mw4l', axis: 'z', direction: 1, laneX: -6.1, laneY: 2.05, laneZ: 0, minPos: -68, maxPos: -6, speed: 9.2, phaseOffset: 0.75, w: 5.6, h: 2.7, d: 2.0, color: '#ec4899', kind: 'bus' },
    { id: 'ce_mw4r', axis: 'z', direction: 1, laneX: 6.1, laneY: 2.05, laneZ: 0, minPos: -68, maxPos: -6, speed: 9.2, phaseOffset: 0.75, w: 5.6, h: 2.7, d: 2.0, color: '#ec4899', kind: 'bus' },

    // === CORRIDOR 2 (z = -144 -> -82): FASTER ONCOMING WALLS + MONOLITHS! ===
    // Center Monolith Wall rushing at you (split LEFT or RIGHT!)
    { id: 'ce_mw5', axis: 'z', direction: 1, laneX: 0, laneY: 2.25, laneZ: 0, minPos: -144, maxPos: -82, speed: 10.4, phaseOffset: 0.08, w: 9.4, h: 2.7, d: 2.1, color: '#a855f7', kind: 'bus' },
    // Fast Low Jump Hurdle rushing at you!
    { id: 'ce_mw6', axis: 'z', direction: 1, laneX: 0, laneY: 1.38, laneZ: 0, minPos: -144, maxPos: -82, speed: 10.4, phaseOffset: 0.33, w: 17.6, h: 0.95, d: 1.4, color: '#facc15', kind: 'racer' },
    // Left Wall rushing at you!
    { id: 'ce_mw7', axis: 'z', direction: 1, laneX: -3.8, laneY: 2.25, laneZ: 0, minPos: -144, maxPos: -82, speed: 10.4, phaseOffset: 0.58, w: 10.2, h: 2.7, d: 2.0, color: '#ef4444', kind: 'bus' },
    // Right Wall rushing at you!
    { id: 'ce_mw8', axis: 'z', direction: 1, laneX: 3.8, laneY: 2.25, laneZ: 0, minPos: -144, maxPos: -82, speed: 10.4, phaseOffset: 0.83, w: 10.2, h: 2.7, d: 2.0, color: '#06b6d4', kind: 'bus' },
    // Sneaky oncoming jump hurdle on the Upper Roof Shortcut!
    { id: 'ce_mw_sc', axis: 'z', direction: 1, laneX: 0, laneY: 6.45, laneZ: 0, minPos: -138, maxPos: -94, speed: 11.5, phaseOffset: 0.2, w: 3.6, h: 0.9, d: 1.3, color: '#facc15', kind: 'racer' },

    // === CORRIDOR 3 (z = -209 -> -157): HIGH-SPEED CRUSHER GAUNTLET! ===
    // Twin Center-Gap Wall rushing fast!
    { id: 'ce_mw9l', axis: 'z', direction: 1, laneX: -6.0, laneY: 2.45, laneZ: 0, minPos: -209, maxPos: -157, speed: 11.6, phaseOffset: 0.0, w: 5.8, h: 2.7, d: 2.0, color: '#ef4444', kind: 'bus' },
    { id: 'ce_mw9r', axis: 'z', direction: 1, laneX: 6.0, laneY: 2.45, laneZ: 0, minPos: -209, maxPos: -157, speed: 11.6, phaseOffset: 0.0, w: 5.8, h: 2.7, d: 2.0, color: '#ef4444', kind: 'bus' },
    // Double Rapid Jump Hurdles!
    { id: 'ce_mw10', axis: 'z', direction: 1, laneX: 0, laneY: 1.58, laneZ: 0, minPos: -209, maxPos: -157, speed: 11.6, phaseOffset: 0.26, w: 17.6, h: 0.95, d: 1.35, color: '#38bdf8', kind: 'racer' },
    { id: 'ce_mw11', axis: 'z', direction: 1, laneX: 0, laneY: 1.58, laneZ: 0, minPos: -209, maxPos: -157, speed: 11.6, phaseOffset: 0.44, w: 17.6, h: 0.95, d: 1.35, color: '#facc15', kind: 'racer' },
    // Center Monolith rushing fast!
    { id: 'ce_mw12', axis: 'z', direction: 1, laneX: 0, laneY: 2.45, laneZ: 0, minPos: -209, maxPos: -157, speed: 11.6, phaseOffset: 0.72, w: 9.8, h: 2.7, d: 2.0, color: '#ec4899', kind: 'bus' },

    // === FINAL BRIDGE (z = -256 -> -221): LAST-SECOND ONCOMING WALLS BEFORE FINISH! ===
    { id: 'ce_mw13', axis: 'z', direction: 1, laneX: -3.2, laneY: 2.85, laneZ: 0, minPos: -256, maxPos: -221, speed: 12.0, phaseOffset: 0.1, w: 9.2, h: 2.7, d: 1.9, color: '#ef4444', kind: 'bus' },
    { id: 'ce_mw14', axis: 'z', direction: 1, laneX: 0, laneY: 1.98, laneZ: 0, minPos: -256, maxPos: -221, speed: 12.0, phaseOffset: 0.6, w: 15.6, h: 0.95, d: 1.35, color: '#38bdf8', kind: 'racer' },
  ],
  boostPads: [
    { id: 'ce_bp1', x: 0, y: 0.98, z: -76, w: 4.2, d: 3.4, boostZ: -20.0, boostY: 2.5 },
    { id: 'ce_bp2', x: 0, y: 1.18, z: -151, w: 4.2, d: 3.4, boostZ: -21.0, boostY: 2.5 },
    { id: 'ce_bp3', x: 0, y: 1.38, z: -216, w: 4.2, d: 3.4, boostZ: -22.0, boostY: 2.8 },
  ],
  bouncePads: [
    { id: 'ce_tramp1', x: 0, y: 0.98, z: -87, radius: 1.9, bounceY: 19.5, boostZ: -12.0, color: '#facc15' },
  ],
  conveyors: [
    { id: 'ce_conv1', x: 0, y: 1.56, z: -239, w: 5.4, h: 0.18, d: 16, pushX: 0, pushZ: -5.5, color: '#0ea5e9' },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 2.0,
};

// === 2. TURBO KART GP (360m Pure Arcade Car Racing — NO JUMPING, Pure Steering + Drift + NOS Gates!) ===
const KART_GP_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'kart_gp',
  kind: 'race',
  name: 'Turbo Kart GP',
  vehicleMode: 'kart',
  finishZ: -348,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 1.5, spawnZ: 4 },
    { index: 1, z: -84, spawnX: -12, spawnY: 1.5, spawnZ: -84 },
    { index: 2, z: -178, spawnX: 12, spawnY: 1.5, spawnZ: -178 },
    { index: 3, z: -270, spawnX: -10, spawnY: 1.5, spawnZ: -270 },
  ],
  staticPlatforms: [
    // Continuous Seamless S-Curve Grand Prix Roadway (ZERO jump chasms — pure driving & steering!)
    { id: 'kg_start', x: 0, y: 0, z: 2, w: 22, h: 1.4, d: 24, color: '#f97316', isStart: true },
    { id: 'kg_s1', x: -4, y: 0, z: -28, w: 22, h: 1.4, d: 42, color: '#1e293b', isHighway: true },
    { id: 'kg_s2', x: -11, y: 0, z: -60, w: 22, h: 1.4, d: 42, color: '#1e293b', isHighway: true },
    { id: 'cp1', x: -12, y: 0, z: -86, w: 24, h: 1.4, d: 22, color: '#10b981' },

    // Seamless Sweeping Right S-Bend (connected flush to CP1!)
    { id: 'kg_s2b', x: -9, y: 0, z: -104, w: 24, h: 1.4, d: 24, color: '#1e293b', isHighway: true },
    { id: 'kg_s3', x: -2, y: 0, z: -124, w: 22, h: 1.4, d: 34, color: '#1e293b', isHighway: true },
    { id: 'kg_s4', x: 7, y: 0, z: -152, w: 22, h: 1.4, d: 40, color: '#1e293b', isHighway: true },
    { id: 'cp2', x: 12, y: 0, z: -178, w: 22, h: 1.4, d: 20, color: '#10b981' },

    // Chicane Straight -> Hairpin Back Left
    { id: 'kg_s5', x: 12, y: 0, z: -206, w: 20, h: 1.4, d: 44, color: '#1e293b', isHighway: true },
    { id: 'kg_s6', x: 2, y: 0, z: -238, w: 24, h: 1.4, d: 40, color: '#1e293b', isHighway: true },
    { id: 'cp3', x: -10, y: 0, z: -270, w: 24, h: 1.4, d: 22, color: '#10b981' },

    // Final Mega NOS Straightaway!
    { id: 'kg_s7', x: -6, y: 0, z: -302, w: 22, h: 1.4, d: 46, color: '#1e293b', isHighway: true },
    { id: 'kg_s8', x: 0, y: 0, z: -330, w: 22, h: 1.4, d: 34, color: '#1e293b', isHighway: true },
    { id: 'finish', x: 0, y: 0, z: -356, w: 24, h: 1.6, d: 24, color: '#facc15', isFinish: true },

    // Flush-Level Express NOS Narrow Shortcut cutting straight from CP1 -> CP3 (pure precision steering + NOS!)
    { id: 'kg_sc1', x: -14, y: 0, z: -178, w: 5.4, h: 1.4, d: 168, color: '#f59e0b', isShortcut: true, shortcutId: 'kg_sky_shortcut' },

    // Steer-Around Chicane Road Barriers (wide open driving lanes beside each barrier — NO JUMPING needed!)
    { id: 'kg_bar1', x: -16, y: 1.6, z: -56, w: 8.5, h: 1.8, d: 2.0, color: '#ef4444', solidSides: true },
    { id: 'kg_bar2', x: 12, y: 1.6, z: -150, w: 8.5, h: 1.8, d: 2.0, color: '#f97316', solidSides: true },
    { id: 'kg_bar3', x: 16, y: 1.6, z: -210, w: 8.0, h: 1.8, d: 2.0, color: '#ef4444', solidSides: true },
    { id: 'kg_bar4', x: -11, y: 1.6, z: -294, w: 8.0, h: 1.8, d: 2.0, color: '#facc15', solidSides: true },
    { id: 'kg_bar5', x: 5, y: 1.6, z: -318, w: 8.0, h: 1.8, d: 2.0, color: '#ef4444', solidSides: true },
  ],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [
    // Bouncy outer-apex Tire Stack Safety Bumpers along curves!
    { id: 'kg_b1', x: -20.5, y: 1.4, z: -68, radius: 1.6, height: 1.5, bounceForce: 15, color: '#ef4444' },
    { id: 'kg_b2', x: -20.5, y: 1.4, z: -98, radius: 1.6, height: 1.5, bounceForce: 15, color: '#facc15' },
    { id: 'kg_b3', x: 18.5, y: 1.4, z: -164, radius: 1.6, height: 1.5, bounceForce: 15, color: '#f97316' },
    { id: 'kg_b4', x: 20.5, y: 1.4, z: -222, radius: 1.6, height: 1.5, bounceForce: 15, color: '#ec4899' },
    { id: 'kg_b5', x: -18.5, y: 1.4, z: -282, radius: 1.6, height: 1.5, bounceForce: 15, color: '#ef4444' },
  ],
  trafficVehicles: [
    // Rival pace-cars & moving track gates to weave around!
    { id: 'kg_rv1', axis: 'x', direction: 1, laneX: -4, laneY: 1.35, laneZ: -32, minPos: -14, maxPos: 6, speed: 9.0, phaseOffset: 0.2, w: 3.4, h: 1.25, d: 1.9, color: '#38bdf8', kind: 'racer' },
    { id: 'kg_rv2', axis: 'x', direction: -1, laneX: 12, laneY: 1.35, laneZ: -196, minPos: 2, maxPos: 22, speed: 10.5, phaseOffset: 0.6, w: 3.4, h: 1.25, d: 1.9, color: '#a855f7', kind: 'racer' },
    { id: 'kg_rv3', axis: 'x', direction: 1, laneX: -4, laneY: 1.35, laneZ: -306, minPos: -16, maxPos: 8, speed: 11.5, phaseOffset: 0.35, w: 4.5, h: 1.45, d: 2.0, color: '#ef4444', kind: 'bus' },
    // Oncoming rival blocker on the narrow Express NOS Shortcut!
    { id: 'kg_rv_sc', axis: 'z', direction: 1, laneX: -14, laneY: 1.35, laneZ: -178, minPos: -254, maxPos: -102, speed: 16.0, phaseOffset: 0.3, w: 2.2, h: 1.25, d: 3.8, color: '#facc15', kind: 'racer' },
  ],
  boostPads: [
    // Flat Interactive NOS Refill & Speed Ring Gates (ZERO jump bounce!)
    { id: 'kg_bp1', x: 0, y: 0.78, z: -10, w: 6.4, d: 4.4, boostZ: -32.0, boostY: 0 },
    { id: 'kg_bp2', x: -11, y: 0.78, z: -72, w: 6.4, d: 4.4, boostZ: -32.0, boostY: 0 },
    { id: 'kg_bp3', x: -2, y: 0.78, z: -124, w: 6.4, d: 4.4, boostZ: -32.0, boostY: 0 },
    { id: 'kg_bp4', x: 12, y: 0.78, z: -182, w: 6.4, d: 4.4, boostZ: -33.0, boostY: 0 },
    { id: 'kg_bp5', x: 2, y: 0.78, z: -242, w: 6.4, d: 4.4, boostZ: -32.0, boostY: 0 },
    { id: 'kg_bp6', x: -10, y: 0.78, z: -276, w: 6.4, d: 4.4, boostZ: -34.0, boostY: 0 },
    { id: 'kg_bp7', x: 0, y: 0.78, z: -332, w: 7.4, d: 4.8, boostZ: -36.0, boostY: 0 },
    // Shortcut NOS Refill Gates!
    { id: 'kg_bp_sc1', x: -14, y: 0.78, z: -136, w: 4.8, d: 4.4, boostZ: -35.0, boostY: 0 },
    { id: 'kg_bp_sc2', x: -14, y: 0.78, z: -216, w: 4.8, d: 4.4, boostZ: -35.0, boostY: 0 },
  ],
  waypoints: [
    { x: 0, z: -10 },
    { x: -6, z: -38 },
    { x: -12, z: -86 },
    { x: -7, z: -108 },
    { x: -2, z: -124 },
    { x: 6, z: -152 },
    { x: 12, z: -178 },
    { x: 12, z: -210 },
    { x: 0, z: -242 },
    { x: -10, z: -270 },
    { x: -6, z: -304 },
    { x: 0, z: -350 },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 1.5,
};

// === 3. TOWER PARKOUR (260m Vertical Ascending Sky-Obby: Trampolines, Blinking Tiles, Pendulums, Conveyors!) ===
const SKY_PARKOUR_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'sky_parkour',
  kind: 'race',
  name: 'Tower Parkour',
  finishZ: -246,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 4 },
    { index: 1, z: -64, spawnX: 0, spawnY: 7.2, spawnZ: -64 },
    { index: 2, z: -132, spawnX: 0, spawnY: 11.4, spawnZ: -132 },
    { index: 3, z: -196, spawnX: 0, spawnY: 16.5, spawnZ: -196 },
  ],
  staticPlatforms: [
    { id: 'sp_start', x: 0, y: 0, z: 2, w: 18, h: 1.4, d: 14, color: '#06b6d4', isStart: true },
    // Stage 1: Trampoline Terrace Climb (y = 0 -> 2.8 -> 5.6)
    { id: 'sp_t1', x: 0, y: 0.4, z: -14, w: 12, h: 1.2, d: 12, color: '#e0f2fe' },
    { id: 'sp_t2', x: 0, y: 3.4, z: -32, w: 12, h: 1.2, d: 12, color: '#bae6fd' },
    { id: 'sp_t3', x: 0, y: 5.6, z: -50, w: 10, h: 1.2, d: 10, color: '#7dd3fc' },
    { id: 'cp1', x: 0, y: 6.0, z: -66, w: 16, h: 1.2, d: 12, color: '#10b981' },

    // Stage 2: Blinking Platform Chasm (see blinkingPlatforms z = -78 .. -118) -> CP2
    { id: 'cp2', x: 0, y: 10.0, z: -132, w: 16, h: 1.2, d: 12, color: '#10b981' },

    // Stage 3: Pendulum Hammer Narrow Sky Beams!
    { id: 'sp_beam_l', x: -4.6, y: 10.6, z: -162, w: 3.6, h: 1.1, d: 44, color: '#fed7aa' },
    { id: 'sp_beam_r', x: 4.6, y: 10.6, z: -162, w: 3.6, h: 1.1, d: 44, color: '#fed7aa' },
    { id: 'cp3', x: 0, y: 15.2, z: -196, w: 16, h: 1.2, d: 12, color: '#10b981' },

    // Stage 4: Final Reverse Conveyor Treadmill & Summit Trampoline!
    { id: 'sp_tread', x: 0, y: 15.6, z: -222, w: 12, h: 1.2, d: 34, color: '#fce7f3' },
    { id: 'finish', x: 0, y: 19.2, z: -250, w: 18, h: 1.6, d: 16, color: '#facc15', isFinish: true },

    // Pro High-Altitude Trampoline Shortcut bypassing Pendulum Beams!
    { id: 'sp_sc1', x: 0, y: 14.8, z: -158, w: 2.6, h: 0.9, d: 34, color: '#f59e0b', isShortcut: true, shortcutId: 'sp_sky_chain' },
  ],
  movingPlatforms: [
    // Vertical elevator lifting from Pendulum Beams (y=10.6) up to CP3 (y=15.2)
    { id: 'sp_lift1', baseX: 0, baseY: 13.0, baseZ: -187, w: 6.4, h: 0.9, d: 5.4, axis: 'y', amplitude: 2.3, speed: 1.5, phase: 0, color: '#a855f7' },
  ],
  sweepers: [],
  bumpers: [],
  trafficVehicles: [],
  boostPads: [],
  bouncePads: [
    // Huge Spring Trampolines catapulting upward!
    { id: 'sp_tramp1', x: 0, y: 1.15, z: -18, radius: 2.1, bounceY: 18.5, boostZ: -9.5, color: '#ec4899' },
    { id: 'sp_tramp2', x: 0, y: 4.15, z: -36, radius: 2.1, bounceY: 17.5, boostZ: -10.5, color: '#f97316' },
    // High-skill shortcut trampoline at CP2!
    { id: 'sp_tramp_sc', x: 0, y: 10.75, z: -136.5, radius: 1.7, bounceY: 19.5, boostZ: -11.5, color: '#facc15' },
    // Final summit trampoline onto Finish Tower!
    { id: 'sp_tramp_fin', x: 0, y: 16.35, z: -236, radius: 2.2, bounceY: 19.0, boostZ: -10.5, color: '#10b981' },
  ],
  conveyors: [
    // Uphill Reverse Treadmill — must sprint & jump!
    { id: 'sp_conv1', x: 0, y: 16.3, z: -219, w: 10.5, h: 0.2, d: 24, pushX: 0, pushZ: 4.6, color: '#ec4899' },
  ],
  pendulums: [
    // Swinging Giant Wrecking Hammers across the Pendulum Beams!
    { id: 'sp_pend1', pivotX: -4.6, pivotY: 19.2, pivotZ: -152, ropeLength: 6.8, headRadius: 1.2, maxAngle: 0.95, speed: 2.1, phase: 0, color: '#ef4444' },
    { id: 'sp_pend2', pivotX: 4.6, pivotY: 19.2, pivotZ: -152, ropeLength: 6.8, headRadius: 1.2, maxAngle: 0.95, speed: 2.1, phase: 3.14, color: '#f97316' },
    { id: 'sp_pend3', pivotX: 0, pivotY: 19.8, pivotZ: -168, ropeLength: 7.4, headRadius: 1.35, maxAngle: 1.05, speed: 2.35, phase: 1.2, color: '#eab308' },
  ],
  blinkingPlatforms: [
    // Alternating Rhythm Blinking Stepping Platforms (climbing y = 6.5 -> 9.6)!
    { id: 'sp_bl1_l', x: -4.0, y: 6.6, z: -78, w: 5.2, h: 0.9, d: 6.0, period: 3.8, onRatio: 0.65, phase: 0.0, color: '#38bdf8' },
    { id: 'sp_bl1_r', x: 4.0, y: 6.6, z: -78, w: 5.2, h: 0.9, d: 6.0, period: 3.8, onRatio: 0.65, phase: 0.5, color: '#f472b6' },
    { id: 'sp_bl2', x: 0, y: 7.4, z: -88, w: 6.2, h: 0.9, d: 6.0, period: 3.8, onRatio: 0.68, phase: 0.25, color: '#a855f7' },
    { id: 'sp_bl3_l', x: -4.2, y: 8.2, z: -98, w: 5.2, h: 0.9, d: 6.0, period: 3.6, onRatio: 0.65, phase: 0.5, color: '#38bdf8' },
    { id: 'sp_bl3_r', x: 4.2, y: 8.2, z: -98, w: 5.2, h: 0.9, d: 6.0, period: 3.6, onRatio: 0.65, phase: 0.0, color: '#f472b6' },
    { id: 'sp_bl4', x: 0, y: 9.0, z: -108, w: 6.2, h: 0.9, d: 6.0, period: 3.6, onRatio: 0.68, phase: 0.75, color: '#34d399' },
    { id: 'sp_bl5', x: 0, y: 9.6, z: -118, w: 6.6, h: 0.9, d: 6.0, period: 3.6, onRatio: 0.7, phase: 0.3, color: '#facc15' },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 2.0,
};

// === 4. LAMPU MERAH (Squid Game Red Light, Green Light + Obstacles!) ===
const RED_LIGHT_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'red_light',
  kind: 'race',
  name: 'Lampu Merah',
  redLightEnabled: true,
  finishZ: -178,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 4 },
    { index: 1, z: -60, spawnX: 0, spawnY: 2.0, spawnZ: -60 },
    { index: 2, z: -120, spawnX: 0, spawnY: 2.0, spawnZ: -120 },
  ],
  staticPlatforms: [
    { id: 'rl_start', x: 0, y: 0, z: 2, w: 22, h: 1.4, d: 14, color: '#dc2626', isStart: true },
    // Wide sand-and-court Squid Game Red Light Field!
    { id: 'rl_field1', x: 0, y: 0, z: -32, w: 22, h: 1.4, d: 54, color: '#fef3c7' },
    { id: 'cp1', x: 0, y: 0, z: -62, w: 22, h: 1.4, d: 10, color: '#10b981' },
    { id: 'rl_field2', x: 0, y: 0, z: -92, w: 22, h: 1.4, d: 52, color: '#ffedd5' },
    { id: 'cp2', x: 0, y: 0, z: -122, w: 22, h: 1.4, d: 10, color: '#10b981' },
    { id: 'rl_field3', x: 0, y: 0, z: -150, w: 22, h: 1.4, d: 48, color: '#fef3c7' },
    { id: 'finish', x: 0, y: 0.2, z: -182, w: 24, h: 1.6, d: 18, color: '#facc15', isFinish: true },

    // Cover & Hurdle Blocks along the Red-Light field (add drama when slamming the brakes!)
    { id: 'rl_blk1', x: -5.5, y: 2.0, z: -22, w: 5.5, h: 2.6, d: 2.4, color: '#ef4444', solidSides: true },
    { id: 'rl_blk2', x: 5.5, y: 2.0, z: -22, w: 5.5, h: 2.6, d: 2.4, color: '#ef4444', solidSides: true },
    { id: 'rl_hurdle1', x: 0, y: 1.3, z: -42, w: 12.0, h: 1.2, d: 1.4, color: '#38bdf8', solidSides: true },
    { id: 'rl_blk3', x: 0, y: 2.1, z: -80, w: 8.5, h: 2.8, d: 2.6, color: '#f97316', solidSides: true },
    { id: 'rl_blk4', x: -6.5, y: 2.0, z: -102, w: 6.0, h: 2.6, d: 2.2, color: '#ec4899', solidSides: true },
    { id: 'rl_blk5', x: 6.5, y: 2.0, z: -102, w: 6.0, h: 2.6, d: 2.2, color: '#ec4899', solidSides: true },
    { id: 'rl_hurdle2', x: 0, y: 1.3, z: -140, w: 16.0, h: 1.2, d: 1.4, color: '#a855f7', solidSides: true },
    { id: 'rl_blk6', x: -4.2, y: 2.1, z: -158, w: 6.2, h: 2.8, d: 2.2, color: '#ef4444', solidSides: true },
    { id: 'rl_blk7', x: 4.2, y: 2.1, z: -158, w: 6.2, h: 2.8, d: 2.2, color: '#ef4444', solidSides: true },
  ],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [
    // Sneaky bumpers — if you bounce into one during Red Light you move & get caught!
    { id: 'rl_bm1', x: -4.5, y: 1.4, z: -80, radius: 1.15, height: 1.4, bounceForce: 11.0, color: '#f59e0b' },
    { id: 'rl_bm2', x: 4.5, y: 1.4, z: -80, radius: 1.15, height: 1.4, bounceForce: 11.0, color: '#f59e0b' },
  ],
  trafficVehicles: [],
  boostPads: [],
  conveyors: [
    // Center fast conveyor strip — super fast on Green, risky on Red!
    { id: 'rl_conv1', x: 0, y: 0.78, z: -92, w: 5.0, h: 0.18, d: 14, pushX: 0, pushZ: -5.5, color: '#10b981' },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 2.0,
};

// === 5. JEMBATAN KACA (Squid Game 12-Pair Tempered vs Fragile Glass Bridge + Pendulum Finale!) ===
function buildGlassBridgeTiles(): GlassTile[] {
  const tiles: GlassTile[] = [];
  // 6 pairs before CP1 (z = -20 to -62.5)
  for (let i = 0; i < 6; i++) {
    const z = -20 - i * 8.5;
    tiles.push({ id: `gl_${i}_L`, pairIndex: i, side: 'left', x: -3.2, y: 2.6, z, w: 4.8, h: 0.45, d: 5.6 });
    tiles.push({ id: `gl_${i}_R`, pairIndex: i, side: 'right', x: 3.2, y: 2.6, z, w: 4.8, h: 0.45, d: 5.6 });
  }
  // 6 pairs after CP1 (z = -84 to -126.5)
  for (let i = 6; i < 12; i++) {
    const z = -84 - (i - 6) * 8.5;
    tiles.push({ id: `gl_${i}_L`, pairIndex: i, side: 'left', x: -3.2, y: 3.0, z, w: 4.8, h: 0.45, d: 5.6 });
    tiles.push({ id: `gl_${i}_R`, pairIndex: i, side: 'right', x: 3.2, y: 3.0, z, w: 4.8, h: 0.45, d: 5.6 });
  }
  return tiles;
}

const GLASS_BRIDGE_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'glass_bridge',
  kind: 'race',
  name: 'Jembatan Kaca',
  finishZ: -196,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 4 },
    { index: 1, z: -73, spawnX: 0, spawnY: 4.2, spawnZ: -73 },
    { index: 2, z: -138, spawnX: 0, spawnY: 4.4, spawnZ: -138 },
  ],
  staticPlatforms: [
    { id: 'gb_start', x: 0, y: 0, z: 2, w: 16, h: 1.4, d: 14, color: '#0284c7', isStart: true },
    // Elevated Glass Entry Deck (reached by opening trampoline or quick jump!)
    { id: 'gb_entry', x: 0, y: 2.2, z: -10, w: 12, h: 1.2, d: 8, color: '#e0f2fe' },
    // Midpoint Safe Checkpoint Island between Glass Pair 6 and 7
    { id: 'cp1', x: 0, y: 2.6, z: -73, w: 14, h: 1.2, d: 10, color: '#10b981' },
    // Post-Glass Checkpoint Island
    { id: 'cp2', x: 0, y: 3.0, z: -138, w: 14, h: 1.2, d: 10, color: '#10b981' },
    // Final Pendulum Sprint Bridge!
    { id: 'gb_final', x: 0, y: 3.2, z: -166, w: 8.5, h: 1.2, d: 44, color: '#fef08a' },
    { id: 'finish', x: 0, y: 3.6, z: -198, w: 18, h: 1.6, d: 16, color: '#facc15', isFinish: true },
  ],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [],
  trafficVehicles: [],
  boostPads: [],
  bouncePads: [
    { id: 'gb_tramp', x: 0, y: 0.85, z: -3.2, radius: 1.9, bounceY: 14.5, boostZ: -6.5, color: '#38bdf8' },
  ],
  pendulums: [
    { id: 'gb_pend1', pivotX: 0, pivotY: 11.4, pivotZ: -156, ropeLength: 6.8, headRadius: 1.2, maxAngle: 0.95, speed: 2.2, phase: 0, color: '#ef4444' },
    { id: 'gb_pend2', pivotX: 0, pivotY: 11.4, pivotZ: -174, ropeLength: 6.8, headRadius: 1.2, maxAngle: 0.95, speed: 2.2, phase: 3.14, color: '#f97316' },
  ],
  glassTiles: buildGlassBridgeTiles(),
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 2.0,
};

// === 6. NEON HIGHWAY (265m 3-Stage 6-Lane Crossy Freeway + 2 Overpass Shortcuts!) ===
const LASER_HIGHWAY_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'laser_highway',
  kind: 'race',
  name: 'Neon Highway',
  finishZ: -256,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 4 },
    { index: 1, z: -72, spawnX: 0, spawnY: 3.2, spawnZ: -72 },
    { index: 2, z: -148, spawnX: 0, spawnY: 4.6, spawnZ: -148 },
    { index: 3, z: -214, spawnX: 0, spawnY: 5.8, spawnZ: -214 },
  ],
  staticPlatforms: [
    { id: 'lh_start', x: 0, y: 0, z: 2, w: 20, h: 1.4, d: 14, color: '#8b5cf6', isStart: true },
    { id: 'lh_hw1', x: 0, y: 0.4, z: -34, w: 22, h: 1.2, d: 52, color: '#1e293b', isHighway: true },
    { id: 'cp1', x: 0, y: 1.2, z: -72, w: 20, h: 1.2, d: 14, color: '#10b981' },
    { id: 'lh_hw2', x: 0, y: 1.8, z: -110, w: 22, h: 1.2, d: 56, color: '#1e293b', isHighway: true },
    { id: 'cp2', x: 0, y: 2.6, z: -148, w: 20, h: 1.2, d: 14, color: '#10b981' },
    { id: 'lh_hw3', x: 0, y: 3.2, z: -181, w: 22, h: 1.2, d: 48, color: '#1e293b', isHighway: true },
    { id: 'cp3', x: 0, y: 4.0, z: -214, w: 18, h: 1.2, d: 12, color: '#10b981' },
    { id: 'lh_final', x: 0, y: 4.5, z: -236, w: 16, h: 1.2, d: 24, color: '#1e293b', isHighway: true },
    { id: 'finish', x: 0, y: 5.2, z: -260, w: 20, h: 1.6, d: 16, color: '#facc15', isFinish: true },
    { id: 'lh_sc1', x: 0, y: 3.1, z: -35, w: 2.6, h: 0.8, d: 46, color: '#f59e0b', isShortcut: true, shortcutId: 'lh_skyrail_1' },
    { id: 'lh_sc2', x: -7.5, y: 4.5, z: -111, w: 2.5, h: 0.8, d: 48, color: '#f59e0b', isShortcut: true, shortcutId: 'lh_skyrail_2' },
  ],
  movingPlatforms: [
    { id: 'lh_mp1', baseX: 0, baseY: 0.9, baseZ: -62.5, w: 6.4, h: 0.9, d: 4.6, axis: 'x', amplitude: 5.0, speed: 1.7, phase: 0, color: '#38bdf8' },
    { id: 'lh_mp2', baseX: 0, baseY: 4.9, baseZ: -250.0, w: 6.2, h: 0.9, d: 4.6, axis: 'x', amplitude: 4.8, speed: 2.0, phase: 2.1, color: '#ec4899' },
  ],
  sweepers: [],
  bumpers: [
    { id: 'lh_b1', x: -5, y: 5.8, z: -232, radius: 1.2, height: 1.4, bounceForce: 14, color: '#f59e0b' },
    { id: 'lh_b2', x: 5, y: 5.8, z: -232, radius: 1.2, height: 1.4, bounceForce: 14, color: '#f59e0b' },
  ],
  trafficVehicles: [
    { id: 'lh_t1', axis: 'x', direction: 1, laneX: 0, laneY: 1.65, laneZ: -15, minPos: -16, maxPos: 16, speed: 10.0, phaseOffset: 0.1, w: 3.2, h: 1.25, d: 1.9, color: '#ef4444', kind: 'car' },
    { id: 'lh_t2', axis: 'x', direction: -1, laneX: 0, laneY: 1.75, laneZ: -23, minPos: -16, maxPos: 16, speed: 11.5, phaseOffset: 0.5, w: 4.6, h: 1.5, d: 2.0, color: '#f59e0b', kind: 'bus' },
    { id: 'lh_t3', axis: 'x', direction: 1, laneX: 0, laneY: 1.65, laneZ: -31, minPos: -16, maxPos: 16, speed: 13.0, phaseOffset: 0.8, w: 3.0, h: 1.2, d: 1.8, color: '#06b6d4', kind: 'racer' },
    { id: 'lh_t4', axis: 'x', direction: -1, laneX: 0, laneY: 1.65, laneZ: -39, minPos: -16, maxPos: 16, speed: 11.2, phaseOffset: 0.3, w: 3.3, h: 1.25, d: 1.9, color: '#10b981', kind: 'car' },
    { id: 'lh_t5', axis: 'x', direction: 1, laneX: 0, laneY: 1.75, laneZ: -47, minPos: -16, maxPos: 16, speed: 12.6, phaseOffset: 0.65, w: 4.6, h: 1.5, d: 2.0, color: '#8b5cf6', kind: 'bus' },
    { id: 'lh_t6', axis: 'x', direction: -1, laneX: 0, laneY: 1.65, laneZ: -55, minPos: -16, maxPos: 16, speed: 14.0, phaseOffset: 0.2, w: 2.9, h: 1.2, d: 1.8, color: '#ec4899', kind: 'racer' },
    { id: 'lh_t7', axis: 'x', direction: 1, laneX: 0, laneY: 3.1, laneZ: -89, minPos: -16, maxPos: 16, speed: 12.0, phaseOffset: 0.2, w: 4.5, h: 1.5, d: 2.0, color: '#ef4444', kind: 'bus' },
    { id: 'lh_t8', axis: 'x', direction: -1, laneX: 0, laneY: 3.05, laneZ: -97, minPos: -16, maxPos: 16, speed: 14.2, phaseOffset: 0.6, w: 3.0, h: 1.2, d: 1.8, color: '#38bdf8', kind: 'racer' },
    { id: 'lh_t9', axis: 'x', direction: 1, laneX: 0, laneY: 3.1, laneZ: -106, minPos: -16, maxPos: 16, speed: 12.8, phaseOffset: 0.4, w: 4.6, h: 1.5, d: 2.0, color: '#facc15', kind: 'bus' },
    { id: 'lh_t10', axis: 'x', direction: -1, laneX: 0, laneY: 3.05, laneZ: -115, minPos: -16, maxPos: 16, speed: 13.5, phaseOffset: 0.85, w: 3.2, h: 1.25, d: 1.9, color: '#10b981', kind: 'car' },
    { id: 'lh_t11', axis: 'x', direction: 1, laneX: 0, laneY: 3.05, laneZ: -124, minPos: -16, maxPos: 16, speed: 15.0, phaseOffset: 0.15, w: 3.0, h: 1.2, d: 1.8, color: '#f43f5e', kind: 'racer' },
    { id: 'lh_t12', axis: 'x', direction: -1, laneX: 0, laneY: 3.1, laneZ: -133, minPos: -16, maxPos: 16, speed: 13.2, phaseOffset: 0.55, w: 4.5, h: 1.5, d: 2.0, color: '#6366f1', kind: 'bus' },
    { id: 'lh_t13', axis: 'x', direction: 1, laneX: 0, laneY: 4.45, laneZ: -164, minPos: -16, maxPos: 16, speed: 14.5, phaseOffset: 0.3, w: 3.0, h: 1.2, d: 1.8, color: '#ff6b00', kind: 'racer' },
    { id: 'lh_t14', axis: 'x', direction: -1, laneX: 0, laneY: 4.55, laneZ: -174, minPos: -16, maxPos: 16, speed: 13.0, phaseOffset: 0.75, w: 4.8, h: 1.55, d: 2.1, color: '#ef4444', kind: 'bus' },
    { id: 'lh_t15', axis: 'x', direction: 1, laneX: 0, laneY: 4.45, laneZ: -184, minPos: -16, maxPos: 16, speed: 15.5, phaseOffset: 0.1, w: 3.0, h: 1.2, d: 1.8, color: '#38bdf8', kind: 'racer' },
    { id: 'lh_t16', axis: 'x', direction: -1, laneX: 0, laneY: 4.45, laneZ: -195, minPos: -16, maxPos: 16, speed: 14.0, phaseOffset: 0.55, w: 3.4, h: 1.25, d: 1.9, color: '#22c55e', kind: 'car' },
    { id: 'lh_tsc1', axis: 'z', direction: 1, laneX: 0, laneY: 4.15, laneZ: -35, minPos: -58, maxPos: -12, speed: 14.5, phaseOffset: 0.15, w: 1.8, h: 1.15, d: 3.4, color: '#facc15', kind: 'racer' },
    { id: 'lh_tsc2', axis: 'z', direction: 1, laneX: -7.5, laneY: 5.55, laneZ: -111, minPos: -135, maxPos: -87, speed: 15.5, phaseOffset: 0.5, w: 1.8, h: 1.15, d: 3.4, color: '#ec4899', kind: 'racer' },
  ],
  boostPads: [
    { id: 'lh_bp1', x: 0, y: 0.75, z: -4.2, w: 3.2, d: 3.0, boostZ: -18.0, boostY: 13.0 },
    { id: 'lh_bp2', x: -7.5, y: 1.85, z: -77.5, w: 3.0, d: 3.0, boostZ: -18.0, boostY: 13.0 },
    { id: 'lh_bp3', x: 0, y: 4.65, z: -219.0, w: 3.6, d: 3.2, boostZ: -19.5, boostY: 5.5 },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 2.0,
};

// === 7. SKY DASH (Classic Fall Guys Mix upgraded with Conveyors & Pendulum Hammers!) ===
const SKY_DASH_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'sky_dash',
  kind: 'race',
  name: 'Sky Dash',
  finishZ: SKY_DASH_CONFIG.finishZ,
  checkpoints: SKY_DASH_CONFIG.checkpoints,
  staticPlatforms: SKY_DASH_CONFIG.staticPlatforms,
  movingPlatforms: SKY_DASH_CONFIG.movingPlatforms,
  sweepers: SKY_DASH_CONFIG.sweepers,
  bumpers: SKY_DASH_CONFIG.bumpers,
  trafficVehicles: SKY_DASH_CONFIG.trafficVehicles,
  boostPads: SKY_DASH_CONFIG.boostPads,
  conveyors: [
    { id: 'sd_conv1', x: 0, y: 1.65, z: -62, w: 5.0, h: 0.16, d: 14, pushX: 0, pushZ: -5.0, color: '#0ea5e9' },
  ],
  pendulums: [
    { id: 'sd_pend1', pivotX: 0, pivotY: 10.6, pivotZ: -206, ropeLength: 6.4, headRadius: 1.15, maxAngle: 0.95, speed: 2.0, phase: 0.4, color: '#ef4444' },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'grid',
  spawnY: 2.0,
};

// === 8. BLOCK DASH (Stumble Guys Classic — Varied Accelerating Waves of Push-Blocks!) ===
const BLOCK_DASH_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'block_dash',
  kind: 'survival',
  name: 'Block Dash',
  finishZ: -999,
  checkpoints: [],
  staticPlatforms: [
    { id: 'bd_arena', x: 0, y: 0, z: 0, w: 18, h: 1.6, d: 24, color: '#1e293b', isHighway: true },
  ],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [],
  trafficVehicles: [
    // Wave 1: Left blocking wall (run RIGHT!)
    { id: 'bd_w1', axis: 'z', direction: 1, laneX: -3.5, laneY: 1.75, laneZ: 0, minPos: -26, maxPos: 16, speed: 7.8, phaseOffset: 0.0, w: 10.6, h: 1.75, d: 1.9, color: '#ef4444', kind: 'bus' },
    // Wave 2: Right blocking wall (run LEFT!)
    { id: 'bd_w2', axis: 'z', direction: 1, laneX: 3.5, laneY: 1.75, laneZ: 0, minPos: -26, maxPos: 16, speed: 7.8, phaseOffset: 0.22, w: 10.6, h: 1.75, d: 1.9, color: '#f59e0b', kind: 'bus' },
    // Wave 3: Full-width low jump hurdle (JUMP OVER!)
    { id: 'bd_w3', axis: 'z', direction: 1, laneX: 0, laneY: 1.25, laneZ: 0, minPos: -26, maxPos: 16, speed: 9.2, phaseOffset: 0.44, w: 17.6, h: 0.88, d: 1.35, color: '#38bdf8', kind: 'racer' },
    // Wave 4: Split twin wall leaving narrow CENTER doorway!
    { id: 'bd_w4l', axis: 'z', direction: 1, laneX: -6.1, laneY: 1.8, laneZ: 0, minPos: -26, maxPos: 16, speed: 8.4, phaseOffset: 0.66, w: 5.6, h: 1.85, d: 1.9, color: '#ec4899', kind: 'bus' },
    { id: 'bd_w4r', axis: 'z', direction: 1, laneX: 6.1, laneY: 1.8, laneZ: 0, minPos: -26, maxPos: 16, speed: 8.4, phaseOffset: 0.66, w: 5.6, h: 1.85, d: 1.9, color: '#ec4899', kind: 'bus' },
    // Wave 5: Center monolith wall (dodge FAR LEFT or FAR RIGHT!)
    { id: 'bd_w5', axis: 'z', direction: 1, laneX: 0, laneY: 1.8, laneZ: 0, minPos: -26, maxPos: 16, speed: 8.8, phaseOffset: 0.86, w: 9.2, h: 1.85, d: 1.9, color: '#a855f7', kind: 'bus' },
  ],
  boostPads: [],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'circle',
  spawnY: 2.0,
};

// === 9. LASER DASH (Stumble Guys Laser Tracer Survival — Sweeping & Rotating Lasers + Corner Trampolines!) ===
const LASER_RING_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'laser_ring',
  kind: 'survival',
  name: 'Laser Dash',
  finishZ: -999,
  checkpoints: [],
  staticPlatforms: [
    { id: 'lr_arena', x: 0, y: 0, z: 0, w: 22, h: 1.6, d: 22, color: '#0f172a', isHighway: true },
  ],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [
    { id: 'lr_b1', x: 0, y: 1.5, z: 0, radius: 1.35, height: 1.5, bounceForce: 13.5, color: '#f59e0b' },
  ],
  trafficVehicles: [],
  boostPads: [],
  bouncePads: [
    // Emergency corner trampolines to leap high above intersecting lasers!
    { id: 'lr_tr1', x: -8.2, y: 0.92, z: -8.2, radius: 1.7, bounceY: 15.5, color: '#38bdf8' },
    { id: 'lr_tr2', x: 8.2, y: 0.92, z: 8.2, radius: 1.7, bounceY: 15.5, color: '#ec4899' },
  ],
  lasers: [
    // Low sweeping Z-laser across entire arena (JUMP OVER!)
    { id: 'las_z1', kind: 'sweep_z', x: 0, y: 1.35, z: 0, length: 22, speed: 0.92, phase: 0, minPos: -10.2, maxPos: 10.2, color: '#ef4444' },
    // Low sweeping X-laser perpendicular across entire arena (JUMP OVER!)
    { id: 'las_x1', kind: 'sweep_x', x: 0, y: 1.35, z: 0, length: 22, speed: 0.78, phase: 1.6, minPos: -10.2, maxPos: 10.2, color: '#f97316' },
    // Rotating neon laser bar spinning clockwise
    { id: 'las_rot1', kind: 'rotate', x: 0, y: 1.38, z: 0, length: 22, speed: 1.15, phase: 0, color: '#38bdf8' },
    // Counter-rotating laser bar spinning faster
    { id: 'las_rot2', kind: 'rotate', x: 0, y: 1.38, z: 0, length: 22, speed: -1.45, phase: 1.2, color: '#facc15' },
  ],
  hexTiles: [],
  hexRingHeights: [],
  hexRingRadius: 0,
  spawnStyle: 'circle',
  spawnY: 2.0,
};

// === 10. HEXA DROP (4-Layer Collapsing Hex Survival) ===
const HEXA_DROP_DEF: UnifiedMapDef = {
  ...createEmptyExtras(),
  id: 'hexa_drop',
  kind: 'survival',
  name: 'Hexa Drop',
  finishZ: -999,
  checkpoints: [],
  staticPlatforms: [],
  movingPlatforms: [],
  sweepers: [],
  bumpers: [],
  trafficVehicles: [],
  boostPads: [],
  hexTiles: HEXA_DROP_TILES,
  hexRingHeights: HEXA_LAYER_HEIGHTS,
  hexRingRadius: 17.4,
  spawnStyle: 'circle',
  spawnY: HEXA_LAYER_HEIGHTS[0] + 1.5,
};

export const MAP_DEFINITIONS: Record<MapId, UnifiedMapDef> = {
  lobby_plaza: LOBBY_PLAZA_DEF,
  crush_escape: CRUSH_ESCAPE_DEF,
  kart_gp: KART_GP_DEF,
  sky_parkour: SKY_PARKOUR_DEF,
  red_light: RED_LIGHT_DEF,
  glass_bridge: GLASS_BRIDGE_DEF,
  laser_highway: LASER_HIGHWAY_DEF,
  sky_dash: SKY_DASH_DEF,
  block_dash: BLOCK_DASH_DEF,
  laser_ring: LASER_RING_DEF,
  hexa_drop: HEXA_DROP_DEF,
};

export const ALL_PLAYABLE_MAP_IDS: PlayableMapId[] = [
  'crush_escape',
  'kart_gp',
  'sky_parkour',
  'red_light',
  'glass_bridge',
  'laser_highway',
  'sky_dash',
  'block_dash',
  'laser_ring',
  'hexa_drop',
];

export const RACE_MAP_IDS: PlayableMapId[] = ALL_PLAYABLE_MAP_IDS.filter(
  (id) => MAP_DEFINITIONS[id].kind === 'race'
);

export const SURVIVAL_MAP_IDS: PlayableMapId[] = ALL_PLAYABLE_MAP_IDS.filter(
  (id) => MAP_DEFINITIONS[id].kind === 'survival'
);

export function getMapDefinition(mapId: MapId): UnifiedMapDef {
  return MAP_DEFINITIONS[mapId] || CRUSH_ESCAPE_DEF;
}
