import type { Server, Socket } from 'socket.io';
import {
  COUNTDOWN_SECONDS,
  DEFAULT_ROUNDS_PER_MATCH,
  INTERMISSION_SECONDS,
  MAX_PLAYERS_PER_ROOM,
  MAX_ROUND_DURATION,
  MAX_ROUNDS_PER_MATCH,
  MIN_PLAYERS_WITH_BOTS,
  MIN_ROUND_DURATION,
  MIN_ROUNDS_PER_MATCH,
  PHYSICS,
  ROUND1_DURATION,
  ROUND2_DURATION,
  TICK_RATE,
} from '../shared/constants.js';
import type {
  ClientPlayerStatePayload,
  EmoteType,
  EntityState,
  LobbyChatMessage,
  MapId,
  MatchEndPayload,
  PlayableMapId,
  PlayerCustomization,
  PlayerInfo,
  RoomConfig,
  RoomPhase,
  RoomStatePayload,
  RoomSummary,
  RoundInitPayload,
  StandingEntry,
  WorldSnapshotPayload,
} from '../shared/types.js';
import { createBot, stepBot, type BotEntity } from './botController.js';
import {
  ALL_PLAYABLE_MAP_IDS,
  computeChaserWallZ,
  computeRedLightPhase,
  getMapDefinition,
  RACE_MAP_IDS,
  SURVIVAL_MAP_IDS,
} from './maps/mapCatalog.js';

export interface PlayerIdentityPayload {
  nickname: string;
  title?: string;
  avatarUrl?: string;
  avatarFrame?: string;
  playerToken?: string;
  customization: PlayerCustomization;
}

interface HumanEntity {
  socket: Socket | null;
  playerToken: string;
  disconnectedAt: number | null;
  info: PlayerInfo;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  animState: EntityState['animState'];
  isDiving: boolean;
  lastKnockbackAt: number;
  activeEmote: EmoteType | null;
  emoteEndsAt: number;
}

interface Room {
  code: string;
  hostId: string;
  isQuickPlay: boolean;
  isPublic: boolean;
  phase: RoomPhase;
  roundNumber: number;
  mapId: MapId;
  playlist: PlayableMapId[];
  humans: Map<string, HumanEntity>;
  bots: Map<string, BotEntity>;
  phaseEndsAt: number;
  roundStartedAt: number;
  lobbyStartedAt: number;
  qualifyTarget: number;
  qualifiedOrder: string[];
  eliminatedOrder: string[];
  hexWarningAt: Map<string, number>;
  hexRemoved: Set<string>;
  safeGlassIds: Set<string>;
  brokenGlassIds: Set<string>;
  quickPlayStartsAt: number | null;
  config: RoomConfig;
  chatHistory: LobbyChatMessage[];
}

const DISCONNECT_GRACE_MS = 45_000;
const EMOTE_DURATION_MS = 2200;

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function clampDuration(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(MIN_ROUND_DURATION, Math.min(MAX_ROUND_DURATION, Math.round(n)));
}

function clampRoundCount(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(MIN_ROUNDS_PER_MATCH, Math.min(MAX_ROUNDS_PER_MATCH, Math.round(n)));
}

function sanitizeAvatar(url?: string): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  if (url.length > 36_000) return undefined;
  return url;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMatchPlaylist(config: RoomConfig): PlayableMapId[] {
  const count = clampRoundCount(config.roundCount, DEFAULT_ROUNDS_PER_MATCH);

  if (config.selectionMode === 'custom' && config.selectedMaps.length > 0) {
    const valid = config.selectedMaps.filter((id) => ALL_PLAYABLE_MAP_IDS.includes(id));
    const list = valid.slice(0, count);
    const pool = shuffle(ALL_PLAYABLE_MAP_IDS.filter((id) => !list.includes(id)));
    while (list.length < count) {
      list.push(pool.shift() || ALL_PLAYABLE_MAP_IDS[list.length % ALL_PLAYABLE_MAP_IDS.length]);
    }
    return list;
  }

  // Smart Random Playlist: mixes Race maps early + dramatic Survival finale when >= 2 rounds!
  const races = shuffle(RACE_MAP_IDS);
  const survivals = shuffle(SURVIVAL_MAP_IDS);
  if (count === 1) {
    return [shuffle(ALL_PLAYABLE_MAP_IDS)[0]];
  }

  const result: PlayableMapId[] = [];
  const finale = survivals.shift() || 'hexa_drop';
  const remainingCount = count - 1;
  // For 4-5 rounds, weave in 1 mid-match survival map for great pacing!
  const midPool = remainingCount >= 3 ? shuffle([...races.slice(0, remainingCount - 1), survivals[0]]) : races.slice(0, remainingCount);
  for (let i = 0; i < remainingCount; i++) {
    result.push(midPool[i] || races[i % races.length]);
  }
  result.push(finale);
  return result;
}

export class RoomManager {
  private io: Server;
  private rooms = new Map<string, Room>();
  private socketToRoom = new Map<string, { code: string; playerId: string }>();
  private tickInterval: NodeJS.Timeout;

  constructor(io: Server) {
    this.io = io;
    this.tickInterval = setInterval(() => this.tick(), 1000 / TICK_RATE);
  }

  public dispose(): void {
    clearInterval(this.tickInterval);
  }

  public getPublicRooms(): RoomSummary[] {
    const list: RoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (!room.isPublic || room.phase !== 'lobby') continue;
      if (room.humans.size + room.bots.size >= MAX_PLAYERS_PER_ROOM) continue;
      const host = room.humans.get(room.hostId);
      list.push({
        roomCode: room.code,
        hostName: host?.info.nickname || 'Host',
        humanCount: room.humans.size,
        totalCount: room.humans.size + room.bots.size,
        maxPlayers: MAX_PLAYERS_PER_ROOM,
        isQuickPlay: room.isQuickPlay,
        config: { ...room.config, selectedMaps: [...room.config.selectedMaps] },
      });
    }
    return list;
  }

  private broadcastRoomList(): void {
    this.io.emit('room:list', this.getPublicRooms());
  }

  private getAllPlayersInfo(room: Room): PlayerInfo[] {
    const list: PlayerInfo[] = [];
    for (const h of room.humans.values()) list.push(h.info);
    for (const b of room.bots.values()) list.push(b.info);
    return list;
  }

  private emitRoomState(room: Room): void {
    const players = this.getAllPlayersInfo(room);
    const now = Date.now();
    let countdown = 0;
    if (room.phase === 'lobby' && room.isQuickPlay && room.quickPlayStartsAt) {
      countdown = Math.max(0, (room.quickPlayStartsAt - now) / 1000);
    } else if (room.phase === 'countdown' || room.phase === 'intermission') {
      countdown = Math.max(0, (room.phaseEndsAt - now) / 1000);
    }

    const nextMapId =
      room.roundNumber < room.playlist.length ? room.playlist[room.roundNumber] : null;

    const payload: RoomStatePayload = {
      roomCode: room.code,
      hostId: room.hostId,
      players,
      phase: room.phase,
      roundNumber: room.roundNumber,
      totalRounds: room.playlist.length || room.config.roundCount,
      mapId: room.mapId,
      nextMapId,
      playlist: [...room.playlist],
      countdown,
      timeRemaining:
        room.phase === 'playing' ? Math.max(0, (room.phaseEndsAt - now) / 1000) : 0,
      qualifiedCount: room.qualifiedOrder.length,
      qualifyTarget: room.qualifyTarget,
      aliveCount: players.filter((p) => !p.eliminated).length,
      isQuickPlay: room.isQuickPlay,
      isPublic: room.isPublic,
      config: { ...room.config, selectedMaps: [...room.config.selectedMaps] },
    };

    this.io.to(room.code).emit('room:state', payload);
  }

  public createRoom(
    socket: Socket,
    identity: PlayerIdentityPayload,
    isQuickPlay = false,
    isPublic = true,
    initialConfig?: Partial<RoomConfig>
  ): Room {
    this.leaveRoom(socket, true);

    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();

    const defaultMaps: PlayableMapId[] = ['crush_escape', 'kart_gp', 'laser_ring'];
    const selectedMaps = Array.isArray(initialConfig?.selectedMaps)
      ? initialConfig!.selectedMaps.filter((m): m is PlayableMapId => ALL_PLAYABLE_MAP_IDS.includes(m))
      : defaultMaps;

    const config: RoomConfig = {
      roundCount: clampRoundCount(initialConfig?.roundCount, DEFAULT_ROUNDS_PER_MATCH),
      selectionMode: initialConfig?.selectionMode === 'custom' ? 'custom' : 'random',
      selectedMaps: selectedMaps.length > 0 ? selectedMaps : defaultMaps,
      round1Duration: clampDuration(initialConfig?.round1Duration, ROUND1_DURATION),
      round2Duration: clampDuration(initialConfig?.round2Duration, ROUND2_DURATION),
      enableBots: isQuickPlay ? true : initialConfig?.enableBots !== false,
    };

    const room: Room = {
      code,
      hostId: socket.id,
      isQuickPlay,
      isPublic,
      phase: 'lobby',
      roundNumber: 0,
      mapId: 'lobby_plaza',
      playlist: [],
      humans: new Map(),
      bots: new Map(),
      phaseEndsAt: 0,
      roundStartedAt: 0,
      lobbyStartedAt: Date.now(),
      qualifyTarget: 5,
      qualifiedOrder: [],
      eliminatedOrder: [],
      hexWarningAt: new Map(),
      hexRemoved: new Set(),
      safeGlassIds: new Set(),
      brokenGlassIds: new Set(),
      quickPlayStartsAt: null,
      config,
      chatHistory: [],
    };

    this.rooms.set(code, room);
    this.addHumanToRoom(room, socket, identity, true);
    this.broadcastRoomList();
    return room;
  }

  public joinRoom(
    socket: Socket,
    roomCode: string,
    identity: PlayerIdentityPayload
  ): { ok: boolean; error?: string; playerId?: string } {
    const code = roomCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: `Room "${code}" tidak ditemukan.` };
    if (room.phase !== 'lobby') return { ok: false, error: 'Match di room ini sudah dimulai.' };
    if (room.humans.size + room.bots.size >= MAX_PLAYERS_PER_ROOM) {
      return { ok: false, error: 'Room sudah penuh.' };
    }

    this.leaveRoom(socket, true);
    this.addHumanToRoom(room, socket, identity, false);
    this.broadcastRoomList();
    return { ok: true, playerId: socket.id };
  }

  public rejoinRoom(
    socket: Socket,
    roomCode: string,
    playerToken: string
  ): { ok: boolean; playerId?: string; error?: string } {
    const code = roomCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room sudah ditutup.' };

    let target: HumanEntity | undefined;
    for (const h of room.humans.values()) {
      if (h.playerToken === playerToken) {
        target = h;
        break;
      }
    }
    if (!target) return { ok: false, error: 'Sesi pemain tidak ditemukan.' };

    if (target.socket && target.socket.id !== socket.id) {
      this.socketToRoom.delete(target.socket.id);
    }

    target.socket = socket;
    target.disconnectedAt = null;
    this.socketToRoom.set(socket.id, { code: room.code, playerId: target.info.id });
    socket.join(room.code);
    socket.emit('lobby:chat_history', room.chatHistory);

    if (room.phase === 'countdown' || room.phase === 'playing') {
      const currentMap = (room.mapId === 'lobby_plaza' ? 'sky_dash' : room.mapId) as PlayableMapId;
      const mapDef = getMapDefinition(currentMap);
      const spawnPoints: Record<string, { x: number; y: number; z: number }> = {};
      for (const h of room.humans.values()) spawnPoints[h.info.id] = { x: h.x, y: h.y, z: h.z };
      for (const b of room.bots.values()) spawnPoints[b.info.id] = { x: b.x, y: b.y, z: b.z };

      const roundPayload: RoundInitPayload = {
        roundNumber: room.roundNumber,
        totalRounds: room.playlist.length,
        mapId: currentMap,
        mapKind: mapDef.kind === 'survival' ? 'survival' : 'race',
        isFinalRound: room.roundNumber >= room.playlist.length,
        spawnPoints,
        duration: Math.max(1, (room.phaseEndsAt - Date.now()) / 1000),
        qualifyTarget: room.qualifyTarget,
        players: this.getAllPlayersInfo(room),
        safeGlassIds: Array.from(room.safeGlassIds),
      };
      socket.emit('round:init', roundPayload);
    }

    this.emitRoomState(room);
    return { ok: true, playerId: target.info.id };
  }

  public quickPlay(
    socket: Socket,
    identity: PlayerIdentityPayload,
    initialConfig?: Partial<RoomConfig>
  ): void {
    for (const room of this.rooms.values()) {
      if (
        room.isQuickPlay &&
        room.phase === 'lobby' &&
        room.humans.size + room.bots.size < MAX_PLAYERS_PER_ROOM
      ) {
        this.leaveRoom(socket, true);
        this.addHumanToRoom(room, socket, identity, false);
        this.broadcastRoomList();
        return;
      }
    }
    this.createRoom(socket, identity, true, true, initialConfig);
  }

  private addHumanToRoom(
    room: Room,
    socket: Socket,
    identity: PlayerIdentityPayload,
    isHost: boolean
  ): void {
    const token = identity.playerToken || socket.id;
    const idx = room.humans.size;
    const angle = (idx / 6) * Math.PI * 2;
    const spawnX = Math.cos(angle) * 3.6;
    const spawnZ = Math.sin(angle) * 3.6;

    const human: HumanEntity = {
      socket,
      playerToken: token,
      disconnectedAt: null,
      info: {
        id: socket.id,
        nickname: (identity.nickname || 'Player').trim().slice(0, 16),
        title: identity.title?.slice(0, 24),
        avatarUrl: sanitizeAvatar(identity.avatarUrl),
        avatarFrame: identity.avatarFrame || 'default',
        customization: identity.customization,
        isBot: false,
        isReady: isHost,
        isHost,
        qualified: false,
        eliminated: false,
        finishRank: null,
        score: 0,
      },
      x: spawnX,
      y: 1.8,
      z: spawnZ,
      vx: 0,
      vy: 0,
      vz: 0,
      rotY: 0,
      animState: 'idle',
      isDiving: false,
      lastKnockbackAt: 0,
      activeEmote: null,
      emoteEndsAt: 0,
    };

    room.humans.set(socket.id, human);
    this.socketToRoom.set(socket.id, { code: room.code, playerId: socket.id });
    socket.join(room.code);
    socket.emit('lobby:chat_history', room.chatHistory);
    this.emitRoomState(room);
  }

  public leaveRoom(socket: Socket, explicitLeave = true): void {
    const binding = this.socketToRoom.get(socket.id);
    if (!binding) return;
    const { code, playerId } = binding;
    const room = this.rooms.get(code);
    this.socketToRoom.delete(socket.id);
    socket.leave(code);
    if (!room) return;

    const human = room.humans.get(playerId);
    if (!human) return;

    if (!explicitLeave) {
      human.socket = null;
      human.disconnectedAt = Date.now();
      return;
    }

    this.removeHumanImmediately(room, playerId);
  }

  private removeHumanImmediately(room: Room, playerId: string): void {
    room.humans.delete(playerId);
    if (room.humans.size === 0) {
      this.rooms.delete(room.code);
      this.broadcastRoomList();
      return;
    }

    if (room.hostId === playerId) {
      const nextHost = room.humans.values().next().value;
      if (nextHost) {
        room.hostId = nextHost.info.id;
        nextHost.info.isHost = true;
      }
    }

    this.emitRoomState(room);
    this.broadcastRoomList();
  }

  public updateConfig(socket: Socket, partial: Partial<RoomConfig>): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    if (ctx.room.hostId !== ctx.human.info.id) return;
    if (partial.round1Duration !== undefined) {
      ctx.room.config.round1Duration = clampDuration(partial.round1Duration, ctx.room.config.round1Duration);
    }
    if (partial.round2Duration !== undefined) {
      ctx.room.config.round2Duration = clampDuration(partial.round2Duration, ctx.room.config.round2Duration);
    }
    if (partial.roundCount !== undefined) {
      ctx.room.config.roundCount = clampRoundCount(partial.roundCount, ctx.room.config.roundCount);
    }
    if (partial.selectionMode === 'random' || partial.selectionMode === 'custom') {
      ctx.room.config.selectionMode = partial.selectionMode;
    }
    if (Array.isArray(partial.selectedMaps)) {
      const valid = partial.selectedMaps.filter((m): m is PlayableMapId => ALL_PLAYABLE_MAP_IDS.includes(m));
      if (valid.length > 0) ctx.room.config.selectedMaps = valid.slice(0, MAX_ROUNDS_PER_MATCH);
    }
    if (!ctx.room.isQuickPlay && typeof partial.enableBots === 'boolean') {
      ctx.room.config.enableBots = partial.enableBots;
    }
    this.emitRoomState(ctx.room);
    this.broadcastRoomList();
  }

  public updateCustomization(
    socket: Socket,
    payload: {
      customization?: PlayerCustomization;
      nickname?: string;
      title?: string;
      avatarUrl?: string;
      avatarFrame?: string;
    }
  ): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx) return;
    if (payload.customization) ctx.human.info.customization = payload.customization;
    if (payload.nickname) ctx.human.info.nickname = payload.nickname.trim().slice(0, 16) || ctx.human.info.nickname;
    if (payload.title !== undefined) ctx.human.info.title = payload.title.slice(0, 24);
    if (payload.avatarUrl !== undefined) ctx.human.info.avatarUrl = sanitizeAvatar(payload.avatarUrl);
    if (payload.avatarFrame !== undefined) ctx.human.info.avatarFrame = payload.avatarFrame;
    this.emitRoomState(ctx.room);
  }

  public handleEmote(socket: Socket, emote: EmoteType): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx) return;
    const valid: EmoteType[] = ['wave', 'taunt', 'dance', 'flex', 'cry', 'clap'];
    if (!valid.includes(emote)) return;
    ctx.human.activeEmote = emote;
    ctx.human.emoteEndsAt = Date.now() + EMOTE_DURATION_MS;
    this.io.to(ctx.room.code).emit('player:emote', {
      playerId: ctx.human.info.id,
      emote,
    });
  }

  public handleLobbyChat(socket: Socket, rawText: string): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx) return;
    const text = String(rawText || '').trim().slice(0, 140);
    if (!text) return;

    const msg: LobbyChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: ctx.human.info.id,
      senderName: ctx.human.info.nickname,
      text,
      timestamp: Date.now(),
    };
    ctx.room.chatHistory.push(msg);
    if (ctx.room.chatHistory.length > 30) ctx.room.chatHistory.shift();
    this.io.to(ctx.room.code).emit('lobby:chat', msg);
  }

  public toggleReady(socket: Socket): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    ctx.human.info.isReady = !ctx.human.info.isReady;
    this.emitRoomState(ctx.room);
  }

  public startMatch(socket: Socket): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx || ctx.room.phase !== 'lobby') return;
    if (ctx.room.hostId !== ctx.human.info.id) return;
    this.beginMatch(ctx.room);
  }

  public rematch(socket: Socket): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx || ctx.room.phase !== 'podium') return;
    const room = ctx.room;
    room.phase = 'lobby';
    room.roundNumber = 0;
    room.mapId = 'lobby_plaza';
    room.playlist = [];
    room.bots.clear();
    room.qualifiedOrder = [];
    room.eliminatedOrder = [];
    room.hexWarningAt.clear();
    room.hexRemoved.clear();
    room.safeGlassIds.clear();
    room.brokenGlassIds.clear();
    let idx = 0;
    for (const h of room.humans.values()) {
      h.info.qualified = false;
      h.info.eliminated = false;
      h.info.finishRank = null;
      h.info.score = 0;
      const a = (idx++ / 6) * Math.PI * 2;
      h.x = Math.cos(a) * 3.6;
      h.y = 1.8;
      h.z = Math.sin(a) * 3.6;
    }
    room.quickPlayStartsAt = null;
    this.emitRoomState(room);
    this.broadcastRoomList();
  }

  private beginMatch(room: Room): void {
    const usedNames = new Set<string>(Array.from(room.humans.values()).map((h) => h.info.nickname));
    room.bots.clear();
    const useBots = room.isQuickPlay || room.config.enableBots !== false;
    if (useBots) {
      const targetCount = Math.min(MAX_PLAYERS_PER_ROOM, Math.max(MIN_PLAYERS_WITH_BOTS, room.humans.size));
      while (room.humans.size + room.bots.size < targetCount) {
        const bot = createBot(usedNames);
        room.bots.set(bot.info.id, bot);
      }
    }

    for (const h of room.humans.values()) {
      h.info.qualified = false;
      h.info.eliminated = false;
      h.info.finishRank = null;
      h.info.score = 0;
    }

    room.playlist = buildMatchPlaylist(room.config);
    this.initRound(room, 1, room.playlist[0]);
    this.broadcastRoomList();
  }

  private initRound(room: Room, roundNumber: number, mapId: PlayableMapId): void {
    const mapDef = getMapDefinition(mapId);
    const totalRounds = room.playlist.length;
    const isFinalRound = roundNumber >= totalRounds;

    room.roundNumber = roundNumber;
    room.mapId = mapId;
    room.phase = 'countdown';
    room.phaseEndsAt = Date.now() + COUNTDOWN_SECONDS * 1000;
    room.qualifiedOrder = [];
    room.hexWarningAt.clear();
    room.hexRemoved.clear();
    room.safeGlassIds.clear();
    room.brokenGlassIds.clear();

    // Generate randomized tempered glass safe path (1 safe + 1 fragile per pair)
    if (mapDef.glassTiles.length > 0) {
      const pairs = new Map<number, typeof mapDef.glassTiles>();
      for (const gt of mapDef.glassTiles) {
        const arr = pairs.get(gt.pairIndex) || [];
        arr.push(gt);
        pairs.set(gt.pairIndex, arr);
      }
      for (const group of pairs.values()) {
        if (group.length > 0) {
          const safe = group[Math.floor(Math.random() * group.length)];
          room.safeGlassIds.add(safe.id);
        }
      }
    }

    const activePlayers = this.getAllPlayersInfo(room).filter((p) => !p.eliminated);
    if (activePlayers.length <= 1) {
      // Solo human playing a No-Bot Private Room
      room.qualifyTarget = mapDef.kind === 'survival' ? 0 : 1;
    } else if (isFinalRound) {
      room.qualifyTarget = 1;
    } else if (activePlayers.length === 2) {
      // 2 friends playing multi-round without bots: both advance on non-final race; 1 survivor wins survival
      room.qualifyTarget = mapDef.kind === 'survival' ? 1 : 2;
    } else {
      // Smoothly narrow active pool across N rounds while keeping >= 2 finalists for the last round!
      const roundsLeft = totalRounds - roundNumber;
      const ratio = roundsLeft >= 3 ? 0.78 : roundsLeft === 2 ? 0.68 : 0.55;
      room.qualifyTarget = Math.max(2, Math.min(activePlayers.length - 1, Math.ceil(activePlayers.length * ratio)));
    }

    const spawnPoints: Record<string, { x: number; y: number; z: number }> = {};
    activePlayers.forEach((p, idx) => {
      p.qualified = false;
      p.finishRank = null;

      let spawn = { x: 0, y: mapDef.spawnY, z: 4 };
      if (mapDef.spawnStyle === 'grid') {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        spawn = { x: (col - 2) * 2.6, y: mapDef.spawnY, z: 4.5 - row * 2.6 };
      } else {
        const angle = (idx / Math.max(1, activePlayers.length)) * Math.PI * 2;
        const rad = Math.min(6.2, 2.4 + activePlayers.length * 0.35);
        spawn = { x: Math.cos(angle) * rad, y: mapDef.spawnY, z: Math.sin(angle) * rad };
      }

      spawnPoints[p.id] = spawn;
      const h = room.humans.get(p.id);
      if (h) {
        h.x = spawn.x;
        h.y = spawn.y;
        h.z = spawn.z;
        h.vx = 0;
        h.vy = 0;
        h.vz = 0;
      }
      const b = room.bots.get(p.id);
      if (b) {
        b.x = spawn.x;
        b.y = spawn.y;
        b.z = spawn.z;
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        b.checkpointIndex = 0;
        b.respawnTimer = 0;
      }
    });

    const duration = mapDef.kind === 'race' ? room.config.round1Duration : room.config.round2Duration;

    const payload: RoundInitPayload = {
      roundNumber,
      totalRounds,
      mapId,
      mapKind: mapDef.kind === 'survival' ? 'survival' : 'race',
      isFinalRound,
      spawnPoints,
      duration,
      qualifyTarget: room.qualifyTarget,
      players: this.getAllPlayersInfo(room),
      safeGlassIds: Array.from(room.safeGlassIds),
    };

    this.io.to(room.code).emit('round:init', payload);
    this.emitRoomState(room);
  }

  public handlePlayerState(socket: Socket, data: ClientPlayerStatePayload): void {
    const ctx = this.getHumanContext(socket.id);
    if (!ctx) return;
    const { room, human: h } = ctx;

    h.x = data.x;
    h.y = data.y;
    h.z = data.z;
    h.vx = data.vx;
    h.vy = data.vy;
    h.vz = data.vz;
    h.rotY = data.rotY;
    h.animState = data.animState;
    h.isDiving = data.isDiving;

    const mapDef = getMapDefinition(room.mapId);

    if (room.phase === 'playing' && mapDef.kind === 'race' && !h.info.eliminated) {
      if (data.brokenGlassId && !room.safeGlassIds.has(data.brokenGlassId)) {
        room.brokenGlassIds.add(data.brokenGlassId);
      }
      if (data.crushedByWall && !h.info.qualified) {
        this.eliminateEntity(room, h.info);
      } else if (data.reachedFinish && !h.info.qualified) {
        this.qualifyEntity(room, h.info);
      }
    }

    if (room.phase === 'playing' && mapDef.kind === 'survival' && !h.info.eliminated) {
      if (data.touchedHexId) {
        this.touchHexTile(room, data.touchedHexId);
      }
      if (data.fellOut) {
        this.eliminateEntity(room, h.info);
      }
    }

    // Player-vs-player dive knockback (works in BOTH active gameplay AND playful Waiting Lobby!)
    if ((room.phase === 'playing' || room.phase === 'lobby') && h.isDiving) {
      const now = Date.now();
      for (const other of room.humans.values()) {
        if (other.info.id === h.info.id || other.info.eliminated || other.info.qualified) continue;
        if (now - other.lastKnockbackAt < 650) continue;
        const dx = other.x - h.x;
        const dy = other.y - h.y;
        const dz = other.z - h.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.35 && Math.abs(dy) < 1.3) {
          other.lastKnockbackAt = now;
          const nx = dist > 0.01 ? dx / dist : Math.sin(h.rotY);
          const nz = dist > 0.01 ? dz / dist : Math.cos(h.rotY);
          other.socket?.emit('player:knockback', {
            targetId: other.info.id,
            vx: nx * PHYSICS.KNOCKBACK_FORCE,
            vy: PHYSICS.KNOCKBACK_UP,
            vz: nz * PHYSICS.KNOCKBACK_FORCE,
          });
        }
      }
      for (const bot of room.bots.values()) {
        if (bot.info.eliminated || bot.info.qualified) continue;
        const dx = bot.x - h.x;
        const dy = bot.y - h.y;
        const dz = bot.z - h.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.35 && Math.abs(dy) < 1.3) {
          const nx = dist > 0.01 ? dx / dist : Math.sin(h.rotY);
          const nz = dist > 0.01 ? dz / dist : Math.cos(h.rotY);
          bot.vx = nx * PHYSICS.KNOCKBACK_FORCE;
          bot.vy = PHYSICS.KNOCKBACK_UP;
          bot.vz = nz * PHYSICS.KNOCKBACK_FORCE;
        }
      }
    }
  }

  private touchHexTile(room: Room, tileId: string): void {
    if (room.hexRemoved.has(tileId) || room.hexWarningAt.has(tileId)) return;
    room.hexWarningAt.set(tileId, Date.now());
  }

  private qualifyEntity(room: Room, info: PlayerInfo): void {
    if (info.qualified || info.eliminated) return;
    info.qualified = true;
    room.qualifiedOrder.push(info.id);
    info.finishRank = room.qualifiedOrder.length;
    info.score += 100 - info.finishRank * 5;
    this.io.to(room.code).emit('player:qualified', {
      playerId: info.id,
      rank: info.finishRank,
    });
    this.emitRoomState(room);

    if (room.qualifiedOrder.length >= room.qualifyTarget) {
      this.finishCurrentRound(room);
    }
  }

  private eliminateEntity(room: Room, info: PlayerInfo): void {
    if (info.eliminated) return;
    info.eliminated = true;
    room.eliminatedOrder.push(info.id);
    const alive = this.getAllPlayersInfo(room).filter((p) => !p.eliminated);
    this.io.to(room.code).emit('player:eliminated', {
      playerId: info.id,
      rank: alive.length + 1,
    });
    this.emitRoomState(room);

    const mapDef = getMapDefinition(room.mapId);
    if (room.phase === 'playing' && mapDef.kind === 'survival') {
      if (alive.length <= room.qualifyTarget) {
        this.finishCurrentRound(room);
      }
    } else if (room.phase === 'playing' && mapDef.kind === 'race') {
      const stillRunning = alive.filter((p) => !p.qualified);
      if (stillRunning.length === 0) {
        this.finishCurrentRound(room);
      }
    }
  }

  private finishCurrentRound(room: Room): void {
    if (room.phase !== 'playing') return;

    const mapDef = getMapDefinition(room.mapId);
    const all = this.getAllPlayersInfo(room);
    const isFinalRound = room.roundNumber >= room.playlist.length;

    if (mapDef.kind === 'race') {
      // If fewer than qualifyTarget finished before timer expired, rank remaining by furthest Z progress
      if (room.qualifiedOrder.length === 0) {
        const ranked = all
          .filter((p) => !p.eliminated)
          .map((p) => {
            const h = room.humans.get(p.id);
            const b = room.bots.get(p.id);
            return { p, z: h ? h.z : b ? b.z : 0 };
          })
          .sort((a, b) => a.z - b.z);
        for (let i = 0; i < Math.min(room.qualifyTarget, ranked.length); i++) {
          ranked[i].p.qualified = true;
          room.qualifiedOrder.push(ranked[i].p.id);
        }
      }

      if (isFinalRound) {
        this.endMatch(room, room.qualifiedOrder[0] || all[0].id);
        return;
      }

      for (const p of all) {
        if (!p.qualified && !p.eliminated) {
          p.eliminated = true;
          room.eliminatedOrder.push(p.id);
          this.io.to(room.code).emit('player:eliminated', { playerId: p.id, rank: all.length });
        }
      }
    } else {
      // Survival round finished
      const alive = all.filter((p) => !p.eliminated);
      if (isFinalRound || alive.length <= 1) {
        this.endMatch(room, alive[0]?.id || room.eliminatedOrder[room.eliminatedOrder.length - 1] || all[0].id);
        return;
      }
    }

    const allowSoloPlaylist = !room.config.enableBots && all.length === 1 && !isFinalRound;
    if (allowSoloPlaylist) {
      // Let a 1-player No-Bot Private Room continue through the entire chosen playlist
      for (const p of all) {
        p.eliminated = false;
        p.qualified = false;
      }
      room.phase = 'intermission';
      room.phaseEndsAt = Date.now() + INTERMISSION_SECONDS * 1000;
      this.emitRoomState(room);
      return;
    }

    const survivors = all.filter((p) => !p.eliminated);
    if (survivors.length <= 1 || isFinalRound) {
      this.endMatch(room, survivors[0]?.id || all[0].id);
      return;
    }

    room.phase = 'intermission';
    room.phaseEndsAt = Date.now() + INTERMISSION_SECONDS * 1000;
    this.emitRoomState(room);
  }

  private endMatch(room: Room, winnerId: string): void {
    if (room.phase === 'podium') return;
    room.phase = 'podium';

    const all = this.getAllPlayersInfo(room);
    const standings: StandingEntry[] = [];

    const winner = all.find((p) => p.id === winnerId) || all[0];
    standings.push({
      id: winner.id,
      nickname: winner.nickname,
      customization: winner.customization,
      isBot: winner.isBot,
      rank: 1,
      status: 'winner',
    });

    const others = all
      .filter((p) => p.id !== winner.id)
      .sort((a, b) => {
        const idxA = room.eliminatedOrder.indexOf(a.id);
        const idxB = room.eliminatedOrder.indexOf(b.id);
        return idxB - idxA;
      });

    others.forEach((p, i) => {
      standings.push({
        id: p.id,
        nickname: p.nickname,
        customization: p.customization,
        isBot: p.isBot,
        rank: i + 2,
        status: i === 0 ? 'finalist' : 'eliminated',
      });
    });

    const payload: MatchEndPayload = {
      winnerId: winner.id,
      standings,
    };

    this.io.to(room.code).emit('match:end', payload);
    this.emitRoomState(room);
  }

  private broadcastWorldSnapshot(room: Room, elapsedSec: number, timeRemaining: number, warningTiles: string[]): void {
    const now = Date.now();
    const entities: EntityState[] = [];
    for (const h of room.humans.values()) {
      if (h.activeEmote && now >= h.emoteEndsAt) h.activeEmote = null;
      entities.push({
        id: h.info.id,
        x: h.x,
        y: h.y,
        z: h.z,
        vx: h.vx,
        vy: h.vy,
        vz: h.vz,
        rotY: h.rotY,
        animState: h.animState,
        isDiving: h.isDiving,
        qualified: h.info.qualified,
        eliminated: h.info.eliminated,
        activeEmote: h.activeEmote,
      });
    }
    for (const b of room.bots.values()) {
      if (b.activeEmote && now >= b.emoteEndsAt) b.activeEmote = null;
      entities.push({
        id: b.info.id,
        x: b.x,
        y: b.y,
        z: b.z,
        vx: b.vx,
        vy: b.vy,
        vz: b.vz,
        rotY: b.rotY,
        animState: b.animState,
        isDiving: b.isDiving,
        qualified: b.info.qualified,
        eliminated: b.info.eliminated,
        activeEmote: b.activeEmote,
      });
    }

    const mapDef = getMapDefinition(room.mapId);
    const chaserWallZ =
      room.phase === 'playing' && mapDef.chaserWall
        ? computeChaserWallZ(mapDef.chaserWall, elapsedSec)
        : mapDef.chaserWall
          ? mapDef.chaserWall.startZ
          : null;
    const redLightPhase =
      room.phase === 'playing' && mapDef.redLightEnabled
        ? computeRedLightPhase(elapsedSec)
        : mapDef.redLightEnabled
          ? 'green'
          : null;

    const snapshot: WorldSnapshotPayload = {
      timestamp: now,
      serverTime: elapsedSec,
      timeRemaining,
      players: entities,
      removedTiles: Array.from(room.hexRemoved),
      warningTiles,
      brokenGlassIds: Array.from(room.brokenGlassIds),
      chaserWallZ,
      redLightPhase,
    };

    this.io.to(room.code).emit('world:snapshot', snapshot);
  }

  private tick(): void {
    const now = Date.now();
    const dt = 1 / TICK_RATE;

    for (const room of Array.from(this.rooms.values())) {
      for (const h of Array.from(room.humans.values())) {
        if (h.disconnectedAt && now - h.disconnectedAt > DISCONNECT_GRACE_MS) {
          this.removeHumanImmediately(room, h.info.id);
        }
      }
      if (!this.rooms.has(room.code)) continue;

      if (room.phase === 'lobby') {
        // Broadcast live movement & emotes inside the Playable Waiting Lobby Plaza!
        // Quick Play waits in lobby until the host clicks "Mulai Match" (no auto-start).
        const lobbyElapsed = (now - room.lobbyStartedAt) / 1000;
        this.broadcastWorldSnapshot(room, lobbyElapsed, 0, []);
        continue;
      }

      if (room.phase === 'countdown') {
        if (now >= room.phaseEndsAt) {
          room.phase = 'playing';
          room.roundStartedAt = now;
          const mapDef = getMapDefinition(room.mapId);
          const dur = mapDef.kind === 'race' ? room.config.round1Duration : room.config.round2Duration;
          room.phaseEndsAt = now + dur * 1000;
          this.emitRoomState(room);
        } else {
          const prevSec = Math.ceil((room.phaseEndsAt - (now - dt * 1000)) / 1000);
          const currSec = Math.ceil((room.phaseEndsAt - now) / 1000);
          if (currSec !== prevSec) {
            this.emitRoomState(room);
          }
        }
        continue;
      }

      if (room.phase === 'intermission') {
        if (now >= room.phaseEndsAt) {
          const nextRound = room.roundNumber + 1;
          const nextMap = room.playlist[nextRound - 1];
          if (nextMap) {
            this.initRound(room, nextRound, nextMap);
          } else {
            const alive = this.getAllPlayersInfo(room).filter((p) => !p.eliminated);
            this.endMatch(room, alive[0]?.id || this.getAllPlayersInfo(room)[0].id);
          }
        }
        continue;
      }

      if (room.phase === 'playing') {
        const elapsedSec = (now - room.roundStartedAt) / 1000;
        const mapDef = getMapDefinition(room.mapId);

        const warningTiles: string[] = [];
        if (mapDef.hexTiles.length > 0) {
          for (const [tileId, startedAt] of room.hexWarningAt.entries()) {
            if (now - startedAt >= PHYSICS.HEX_REMOVE_DELAY_MS) {
              room.hexWarningAt.delete(tileId);
              room.hexRemoved.add(tileId);
            } else {
              warningTiles.push(tileId);
            }
          }
        }

        const warningSet = new Set(warningTiles);
        const allPositions = [
          ...Array.from(room.humans.values()).map((h) => ({
            id: h.info.id,
            x: h.x,
            y: h.y,
            z: h.z,
            eliminated: h.info.eliminated,
          })),
          ...Array.from(room.bots.values()).map((b) => ({
            id: b.info.id,
            x: b.x,
            y: b.y,
            z: b.z,
            eliminated: b.info.eliminated,
          })),
        ];

        for (const bot of room.bots.values()) {
          stepBot(
            bot,
            allPositions,
            dt,
            elapsedSec,
            room.mapId,
            warningSet,
            room.hexRemoved,
            room.safeGlassIds,
            room.brokenGlassIds,
            (tileId) => this.touchHexTile(room, tileId),
            (glassId) => room.brokenGlassIds.add(glassId),
            (b) => this.qualifyEntity(room, b.info),
            (b) => this.eliminateEntity(room, b.info)
          );
        }

        if (now >= room.phaseEndsAt) {
          this.finishCurrentRound(room);
          continue;
        }

        this.broadcastWorldSnapshot(
          room,
          elapsedSec,
          Math.max(0, (room.phaseEndsAt - now) / 1000),
          warningTiles
        );
      }
    }
  }

  private getHumanContext(socketId: string): { room: Room; human: HumanEntity } | undefined {
    const binding = this.socketToRoom.get(socketId);
    if (!binding) return undefined;
    const room = this.rooms.get(binding.code);
    if (!room) return undefined;
    const human = room.humans.get(binding.playerId);
    if (!human) return undefined;
    return { room, human };
  }
}
