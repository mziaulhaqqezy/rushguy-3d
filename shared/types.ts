export type HatType =
  | 'none'
  | 'cap'
  | 'crown'
  | 'helmet'
  | 'bandana'
  | 'wizard'
  | 'iron_helm'
  | 'doom_hood'
  | 'thor_helm'
  | 'cap_helm'
  | 'spidey_mask'
  | 'loki_horns'
  | 'panther_helm'
  | 'samurai_helm'
  | 'titan_helm'
  | 'cat_ears'
  | 'bunny_ears'
  | 'dino_hood'
  | 'frog_hat'
  | 'panda_hat'
  | 'shark_hood'
  | 'astro_helm';

export type FaceType =
  | 'none'
  | 'sunglasses'
  | 'visor'
  | 'round_glasses'
  | 'mask'
  | 'iron_plate'
  | 'doom_mask'
  | 'hero_domino'
  | 'cyber_eye'
  | 'scar_mask'
  | 'knight_visor'
  | 'cat_whiskers'
  | 'star_shades';

export type HandType =
  | 'none'
  | 'toy_hammer'
  | 'lollipop'
  | 'magic_wand'
  | 'katana_hand'
  | 'doom_orb'
  | 'repulsor_gauntlet'
  | 'vibranium_shield'
  | 'mjolnir'
  | 'storm_axe'
  | 'plasma_blade'
  | 'golden_trophy';

export type BackType =
  | 'none'
  | 'jetpack'
  | 'backpack'
  | 'cape'
  | 'wings'
  | 'hero_shield'
  | 'arc_pack'
  | 'doom_cape'
  | 'thunder_hammer'
  | 'spidey_legs'
  | 'dual_katanas'
  | 'shoulder_cannon'
  | 'dragon_wings'
  | 'dino_tail'
  | 'angel_wings';

export type TrailType =
  | 'dust'
  | 'neon_blue'
  | 'stars'
  | 'sakura_cute'
  | 'rainbow'
  | 'cyber_grid'
  | 'plasma_rings'
  | 'repulsor_fire'
  | 'doom_magic'
  | 'lightning'
  | 'holo_hex'
  | 'quantum_orbit'
  | 'hyper_warp'
  | 'solar_flare'
  | 'void_rift'
  | 'chrono_nova';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type EmoteType = 'wave' | 'taunt' | 'dance' | 'flex' | 'cry' | 'clap';

export interface PlayerCustomization {
  bodyColor: string;
  accentColor: string;
  skinColor: string;
  hat: HatType;
  face: FaceType;
  hand?: HandType;
  back: BackType;
  trail: TrailType;
}

export type AnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'dive'
  | 'fall'
  | 'stunned'
  | 'win'
  | 'emote_wave'
  | 'emote_taunt'
  | 'emote_dance'
  | 'emote_flex'
  | 'emote_cry'
  | 'emote_clap';

export type RoomPhase = 'lobby' | 'countdown' | 'playing' | 'intermission' | 'podium';

export type PlayableMapId =
  | 'crush_escape'
  | 'kart_gp'
  | 'sky_parkour'
  | 'red_light'
  | 'glass_bridge'
  | 'laser_highway'
  | 'sky_dash'
  | 'block_dash'
  | 'laser_ring'
  | 'hexa_drop';

export type RedLightPhase = 'green' | 'yellow' | 'red';

export type MapId = PlayableMapId | 'lobby_plaza';

export type MapKind = 'race' | 'survival' | 'lobby';

export type MapSelectionMode = 'random' | 'custom';

export interface PlayerInfo {
  id: string;
  nickname: string;
  title?: string;
  avatarUrl?: string;
  avatarFrame?: string;
  customization: PlayerCustomization;
  isBot: boolean;
  isReady: boolean;
  isHost: boolean;
  qualified: boolean;
  eliminated: boolean;
  finishRank: number | null;
  score: number;
}

export interface LobbyChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface RoomConfig {
  roundCount: number;              // 1..5 rounds per match
  selectionMode: MapSelectionMode; // 'random' | 'custom'
  selectedMaps: PlayableMapId[];   // chosen playlist when selectionMode === 'custom'
  round1Duration: number;          // Race duration (45..240s)
  round2Duration: number;          // Survival duration (45..240s)
  enableBots: boolean;             // True = fill empty slots with AI bots; False = human-only Private Room
}

export interface RoomSummary {
  roomCode: string;
  hostName: string;
  humanCount: number;
  totalCount: number;
  maxPlayers: number;
  isQuickPlay: boolean;
  config: RoomConfig;
}

export interface EntityState {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  animState: AnimState;
  isDiving: boolean;
  qualified: boolean;
  eliminated: boolean;
  activeEmote?: EmoteType | null;
}

export interface RoomStatePayload {
  roomCode: string;
  hostId: string;
  players: PlayerInfo[];
  phase: RoomPhase;
  roundNumber: number;
  totalRounds: number;
  mapId: MapId | null;
  nextMapId: PlayableMapId | null;
  playlist: PlayableMapId[];
  countdown: number;
  timeRemaining: number;
  qualifiedCount: number;
  qualifyTarget: number;
  aliveCount: number;
  isQuickPlay: boolean;
  isPublic: boolean;
  config: RoomConfig;
}

export interface RoundInitPayload {
  roundNumber: number;
  totalRounds: number;
  mapId: PlayableMapId;
  mapKind: 'race' | 'survival';
  isFinalRound: boolean;
  spawnPoints: Record<string, { x: number; y: number; z: number }>;
  duration: number;
  qualifyTarget: number;
  players: PlayerInfo[];
  safeGlassIds?: string[];
}

export interface ClientPlayerStatePayload {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  animState: AnimState;
  isDiving: boolean;
  checkpointIndex?: number;
  reachedFinish?: boolean;
  fellOut?: boolean;
  touchedHexId?: string;
  brokenGlassId?: string;
  crushedByWall?: boolean;
}

export interface KnockbackEventPayload {
  targetId: string;
  vx: number;
  vy: number;
  vz: number;
}

export interface EmoteEventPayload {
  playerId: string;
  emote: EmoteType;
}

export interface WorldSnapshotPayload {
  timestamp: number;
  serverTime: number;
  timeRemaining: number;
  players: EntityState[];
  removedTiles: string[];
  warningTiles: string[];
  brokenGlassIds?: string[];
  chaserWallZ?: number | null;
  redLightPhase?: RedLightPhase | null;
}

export interface StandingEntry {
  id: string;
  nickname: string;
  customization: PlayerCustomization;
  isBot: boolean;
  rank: number;
  status: 'winner' | 'finalist' | 'eliminated';
}

export interface MatchEndPayload {
  winnerId: string;
  standings: StandingEntry[];
}
