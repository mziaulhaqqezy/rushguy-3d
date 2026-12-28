export interface StaticPlatform {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  isFinish?: boolean;
  isStart?: boolean;
  isShortcut?: boolean;
  shortcutId?: string;
  isHighway?: boolean;
}

export interface MovingPlatform {
  id: string;
  baseX: number;
  baseY: number;
  baseZ: number;
  w: number;
  h: number;
  d: number;
  axis: 'x' | 'y' | 'z';
  amplitude: number;
  speed: number;
  phase: number;
  color: string;
}

export interface SpinningSweeper {
  id: string;
  x: number;
  y: number;
  z: number;
  armLength: number;
  armRadius: number;
  speed: number;
  color: string;
}

export interface Bumper {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  bounceForce: number;
  color: string;
}

export interface TrafficVehicle {
  id: string;
  axis: 'x' | 'z';
  direction: 1 | -1;
  laneX: number;
  laneY: number;
  laneZ: number;
  minPos: number;
  maxPos: number;
  speed: number;
  phaseOffset: number; // 0..1
  w: number;
  h: number;
  d: number;
  color: string;
  kind: 'car' | 'bus' | 'racer';
}

export interface BoostPad {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  boostZ: number; // negative = forward toward finish
  boostY: number;
}

export interface Checkpoint {
  index: number;
  z: number;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
}

/** Deterministic traffic vehicle position shared by client & server */
export function computeTrafficPosition(
  v: TrafficVehicle,
  elapsedSec: number
): { x: number; y: number; z: number; vx: number; vz: number } {
  const span = v.maxPos - v.minPos;
  const raw = (elapsedSec * v.speed + v.phaseOffset * span) % span;
  const normalized = raw < 0 ? raw + span : raw;
  const posAlong = v.direction === 1 ? v.minPos + normalized : v.maxPos - normalized;
  return {
    x: v.axis === 'x' ? posAlong : v.laneX,
    y: v.laneY,
    z: v.axis === 'z' ? posAlong : v.laneZ,
    vx: v.axis === 'x' ? v.direction * v.speed : 0,
    vz: v.axis === 'z' ? v.direction * v.speed : 0,
  };
}

export const SKY_DASH_CONFIG = {
  finishZ: -239,
  checkpoints: [
    { index: 0, z: 0, spawnX: 0, spawnY: 2.0, spawnZ: 4 },
    { index: 1, z: -32, spawnX: 0, spawnY: 3.2, spawnZ: -32 },
    { index: 2, z: -64, spawnX: 0, spawnY: 4.4, spawnZ: -64 },
    { index: 3, z: -101, spawnX: 0, spawnY: 5.2, spawnZ: -101 },
    { index: 4, z: -137, spawnX: 0, spawnY: 6.2, spawnZ: -137 },
    { index: 5, z: -180, spawnX: 0, spawnY: 7.0, spawnZ: -180 },
  ] as Checkpoint[],
  staticPlatforms: [
    // === MAIN ROUTE (245m, 6 Escalating Zones) ===
    { id: 'start', x: 0, y: 0, z: 2, w: 18, h: 1.4, d: 14, color: '#3b82f6', isStart: true },
    { id: 'lane1', x: 0, y: 0.4, z: -15, w: 13, h: 1.2, d: 18, color: '#f8fafc' },
    { id: 'cp1', x: 0, y: 1.0, z: -32, w: 15, h: 1.2, d: 10, color: '#10b981' },
    { id: 'sweeper_deck', x: 0, y: 1.6, z: -48, w: 14, h: 1.2, d: 18, color: '#fef08a' },
    { id: 'cp2', x: 0, y: 2.2, z: -64, w: 15, h: 1.2, d: 10, color: '#10b981' },
    { id: 'bridge_l', x: -4.2, y: 2.6, z: -82, w: 3.8, h: 1.0, d: 14, color: '#fb923c' },
    { id: 'bridge_r', x: 4.2, y: 2.6, z: -82, w: 3.8, h: 1.0, d: 14, color: '#fb923c' },
    { id: 'cp3', x: 0, y: 3.0, z: -101, w: 15, h: 1.2, d: 10, color: '#10b981' },
    { id: 'gauntlet_deck', x: 0, y: 3.6, z: -119, w: 15, h: 1.2, d: 22, color: '#e0f2fe' },
    { id: 'cp4', x: 0, y: 4.2, z: -137, w: 15, h: 1.2, d: 10, color: '#10b981' },
    { id: 'bridge2_l', x: -5.4, y: 4.6, z: -164, w: 3.6, h: 1.0, d: 16, color: '#f97316' },
    { id: 'bridge2_c', x: 0, y: 5.0, z: -164, w: 3.0, h: 1.0, d: 16, color: '#38bdf8' },
    { id: 'bridge2_r', x: 5.4, y: 4.6, z: -164, w: 3.6, h: 1.0, d: 16, color: '#f97316' },
    // Checkpoint 5: Highway Entry Plaza
    { id: 'cp5', x: 0, y: 5.0, z: -180, w: 18, h: 1.2, d: 12, color: '#10b981' },
    // Section 6: 6-Lane Sky Highway (Cross-Traffic Arena!)
    { id: 'highway_deck', x: 0, y: 5.2, z: -206, w: 20, h: 1.2, d: 36, color: '#1e293b', isHighway: true },
    // Grand Finish Platform
    { id: 'finish', x: 0, y: 5.8, z: -242, w: 18, h: 1.6, d: 16, color: '#facc15', isFinish: true },

    // === SHORTCUT 1: TOL EKSPRES KANAN (skips Bumper end + MP1 + Sweepers -> straight to CP2!) ===
    { id: 'sc1_entry', x: 9.8, y: 1.2, z: -19, w: 3.2, h: 0.9, d: 5.5, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_express_1' },
    { id: 'sc1_lane', x: 10.6, y: 2.0, z: -41, w: 2.7, h: 0.9, d: 36, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_express_1' },
    { id: 'sc1_exit', x: 9.2, y: 2.3, z: -61.5, w: 3.4, h: 0.9, d: 4.8, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_express_1' },

    // === SHORTCUT 2: LINTASAN LINTAS KIRI (skips MP3 + CP3 + Gauntlet -> straight to CP4!) ===
    { id: 'sc2_pad1', x: -10.5, y: 3.1, z: -88, w: 2.8, h: 0.9, d: 11, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_cross_2' },
    { id: 'sc2_pad2', x: -10.5, y: 3.6, z: -105, w: 2.8, h: 0.9, d: 15, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_cross_2' },
    { id: 'sc2_pad3', x: -10.5, y: 4.2, z: -124, w: 2.8, h: 0.9, d: 15, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_cross_2' },
    { id: 'sc2_exit', x: -9.4, y: 4.3, z: -135, w: 3.6, h: 0.9, d: 5.5, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_cross_2' },

    // === SHORTCUT 3: JALUR LAYANG TENGAH (elevated narrow overpass ABOVE the 6-lane highway!) ===
    { id: 'sc3_overpass', x: 0, y: 7.6, z: -207, w: 2.3, h: 0.8, d: 34, color: '#f59e0b', isShortcut: true, shortcutId: 'sc_overpass_3' },
  ] as StaticPlatform[],
  movingPlatforms: [
    { id: 'mp_1', baseX: 0, baseY: 1.2, baseZ: -25.5, w: 5.8, h: 0.9, d: 4.6, axis: 'x', amplitude: 4.0, speed: 1.55, phase: 0, color: '#06b6d4' },
    { id: 'mp_2', baseX: 0, baseY: 2.4, baseZ: -72.5, w: 5.6, h: 0.9, d: 4.6, axis: 'x', amplitude: 4.4, speed: 1.75, phase: 1.4, color: '#ec4899' },
    { id: 'mp_3', baseX: 0, baseY: 2.85, baseZ: -92.5, w: 5.8, h: 0.9, d: 4.8, axis: 'x', amplitude: 4.2, speed: 1.85, phase: 2.8, color: '#8b5cf6' },
    { id: 'mp_4', baseX: 0, baseY: 4.4, baseZ: -145.0, w: 5.6, h: 0.9, d: 4.6, axis: 'x', amplitude: 4.6, speed: 1.9, phase: 0.4, color: '#0ea5e9' },
    { id: 'mp_5', baseX: 0, baseY: 4.55, baseZ: -152.5, w: 5.6, h: 0.9, d: 4.6, axis: 'x', amplitude: 4.6, speed: 1.9, phase: 3.54, color: '#f43f5e' },
    { id: 'mp_6', baseX: 0, baseY: 5.5, baseZ: -229.5, w: 6.2, h: 0.9, d: 5.0, axis: 'x', amplitude: 4.6, speed: 2.05, phase: 1.1, color: '#a855f7' },
  ] as MovingPlatform[],
  sweepers: [
    { id: 'sw_1', x: 0, y: 2.95, z: -44, armLength: 6.4, armRadius: 0.38, speed: 1.65, color: '#ef4444' },
    { id: 'sw_2', x: 0, y: 2.95, z: -52, armLength: 6.4, armRadius: 0.38, speed: -1.95, color: '#f97316' },
    { id: 'sw_3', x: 0, y: 4.95, z: -124, armLength: 6.8, armRadius: 0.4, speed: 2.15, color: '#e11d48' },
  ] as SpinningSweeper[],
  bumpers: [
    { id: 'bm_1', x: -3.2, y: 1.7, z: -11, radius: 1.15, height: 1.4, bounceForce: 13.5, color: '#ec4899' },
    { id: 'bm_2', x: 3.2, y: 1.7, z: -11, radius: 1.15, height: 1.4, bounceForce: 13.5, color: '#ec4899' },
    { id: 'bm_3', x: 0, y: 1.7, z: -16.5, radius: 1.3, height: 1.4, bounceForce: 14.5, color: '#f59e0b' },
    { id: 'bm_4', x: -3.5, y: 1.7, z: -20.5, radius: 1.05, height: 1.4, bounceForce: 13.0, color: '#8b5cf6' },
    { id: 'bm_5', x: 3.5, y: 1.7, z: -20.5, radius: 1.05, height: 1.4, bounceForce: 13.0, color: '#8b5cf6' },
    { id: 'bm_6', x: -4.0, y: 4.9, z: -112, radius: 1.2, height: 1.4, bounceForce: 14.0, color: '#06b6d4' },
    { id: 'bm_7', x: 4.0, y: 4.9, z: -112, radius: 1.2, height: 1.4, bounceForce: 14.0, color: '#06b6d4' },
    { id: 'bm_8', x: 0, y: 4.9, z: -117, radius: 1.35, height: 1.4, bounceForce: 14.5, color: '#f59e0b' },
    { id: 'bm_9', x: -3.2, y: 4.9, z: -129, radius: 1.1, height: 1.4, bounceForce: 13.5, color: '#ec4899' },
    { id: 'bm_10', x: 3.2, y: 4.9, z: -129, radius: 1.1, height: 1.4, bounceForce: 13.5, color: '#ec4899' },
  ] as Bumper[],
  trafficVehicles: [
    // --- Shortcut 1 Head-On Express Traffic (moves +Z straight toward runner on narrow right overpass!) ---
    { id: 'tr_sc1_a', axis: 'z', direction: 1, laneX: 10.6, laneY: 3.0, laneZ: -41, minPos: -60, maxPos: -21, speed: 12.5, phaseOffset: 0.0, w: 1.85, h: 1.15, d: 3.2, color: '#ef4444', kind: 'racer' },
    { id: 'tr_sc1_b', axis: 'z', direction: 1, laneX: 10.6, laneY: 3.0, laneZ: -41, minPos: -60, maxPos: -21, speed: 12.5, phaseOffset: 0.5, w: 1.85, h: 1.15, d: 3.2, color: '#facc15', kind: 'racer' },

    // --- Shortcut 2 High-Speed Cross-Traffic (sweeps horizontally across the 3 left stepping bridges!) ---
    { id: 'tr_sc2_a', axis: 'x', direction: 1, laneX: -10.5, laneY: 4.2, laneZ: -88, minPos: -20, maxPos: -1, speed: 11.5, phaseOffset: 0.15, w: 3.0, h: 1.2, d: 1.8, color: '#38bdf8', kind: 'car' },
    { id: 'tr_sc2_b', axis: 'x', direction: -1, laneX: -10.5, laneY: 4.7, laneZ: -105, minPos: -20, maxPos: -1, speed: 13.0, phaseOffset: 0.65, w: 3.6, h: 1.35, d: 1.9, color: '#f97316', kind: 'bus' },
    { id: 'tr_sc2_c', axis: 'x', direction: 1, laneX: -10.5, laneY: 5.3, laneZ: -124, minPos: -20, maxPos: -1, speed: 13.8, phaseOffset: 0.35, w: 3.0, h: 1.2, d: 1.8, color: '#ec4899', kind: 'racer' },

    // --- Section 6: 6-Lane Sky Highway Cross-Traffic ---
    { id: 'tr_hw_1', axis: 'x', direction: 1, laneX: 0, laneY: 6.45, laneZ: -192, minPos: -15, maxPos: 15, speed: 9.5, phaseOffset: 0.1, w: 3.1, h: 1.25, d: 1.9, color: '#ef4444', kind: 'car' },
    { id: 'tr_hw_2', axis: 'x', direction: -1, laneX: 0, laneY: 6.55, laneZ: -198, minPos: -15, maxPos: 15, speed: 11.0, phaseOffset: 0.55, w: 4.4, h: 1.5, d: 2.0, color: '#f59e0b', kind: 'bus' },
    { id: 'tr_hw_3', axis: 'x', direction: 1, laneX: 0, laneY: 6.45, laneZ: -204, minPos: -15, maxPos: 15, speed: 12.2, phaseOffset: 0.28, w: 2.9, h: 1.15, d: 1.8, color: '#06b6d4', kind: 'racer' },
    { id: 'tr_hw_4', axis: 'x', direction: -1, laneX: 0, laneY: 6.45, laneZ: -210, minPos: -15, maxPos: 15, speed: 10.5, phaseOffset: 0.72, w: 3.2, h: 1.25, d: 1.9, color: '#10b981', kind: 'car' },
    { id: 'tr_hw_5', axis: 'x', direction: 1, laneX: 0, laneY: 6.55, laneZ: -216, minPos: -15, maxPos: 15, speed: 13.0, phaseOffset: 0.42, w: 4.4, h: 1.5, d: 2.0, color: '#8b5cf6', kind: 'bus' },
    { id: 'tr_hw_6', axis: 'x', direction: -1, laneX: 0, laneY: 6.45, laneZ: -221, minPos: -15, maxPos: 15, speed: 14.0, phaseOffset: 0.85, w: 2.9, h: 1.15, d: 1.8, color: '#f43f5e', kind: 'racer' },

    // --- Shortcut 3 Elevated Highway Overpass Oncoming Turbo Express ---
    { id: 'tr_sc3_a', axis: 'z', direction: 1, laneX: 0, laneY: 8.65, laneZ: -207, minPos: -225, maxPos: -189, speed: 15.0, phaseOffset: 0.2, w: 1.75, h: 1.2, d: 3.6, color: '#ff6b00', kind: 'racer' },
  ] as TrafficVehicle[],
  boostPads: [
    // Launch pad onto Shortcut 3 elevated overpass from CP5!
    { id: 'bp_sc3_launch', x: 0, y: 5.65, z: -184.5, w: 3.0, d: 3.2, boostZ: -17.5, boostY: 12.8 },
    // Exit boost on Shortcut 3 straight across MP6!
    { id: 'bp_sc3_exit', x: 0, y: 8.05, z: -222.5, w: 2.1, d: 3.0, boostZ: -21.0, boostY: 7.2 },
    // Reward boost pad at exit of Shortcut 1
    { id: 'bp_sc1_exit', x: 10.6, y: 2.5, z: -56.0, w: 2.5, d: 3.2, boostZ: -18.0, boostY: 5.5 },
    // Fun speed strip on Gauntlet deck
    { id: 'bp_gauntlet', x: 0, y: 4.25, z: -109.5, w: 3.4, d: 3.2, boostZ: -17.0, boostY: 3.5 },
  ] as BoostPad[],
};
