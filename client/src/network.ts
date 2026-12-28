import { io, type Socket } from 'socket.io-client';
import type {
  ClientPlayerStatePayload,
  EmoteEventPayload,
  EmoteType,
  KnockbackEventPayload,
  LobbyChatMessage,
  MatchEndPayload,
  PlayerCustomization,
  RoomConfig,
  RoomStatePayload,
  RoomSummary,
  RoundInitPayload,
  WorldSnapshotPayload,
} from '../../shared/types';

export interface ClientIdentityPayload {
  nickname: string;
  title?: string;
  avatarUrl?: string;
  avatarFrame?: string;
  playerToken: string;
  customization: PlayerCustomization;
}

export interface NetworkHandlers {
  onConnect: (socketId: string) => void;
  onDisconnect: () => void;
  onPing: (ms: number) => void;
  onRoomList: (rooms: RoomSummary[]) => void;
  onRoomState: (state: RoomStatePayload) => void;
  onRoundInit: (payload: RoundInitPayload) => void;
  onWorldSnapshot: (snapshot: WorldSnapshotPayload) => void;
  onPlayerQualified: (data: { playerId: string; rank: number }) => void;
  onPlayerEliminated: (data: { playerId: string; rank: number }) => void;
  onPlayerKnockback: (data: KnockbackEventPayload) => void;
  onPlayerEmote: (data: EmoteEventPayload) => void;
  onMatchEnd: (data: MatchEndPayload) => void;
  onChatHistory: (messages: LobbyChatMessage[]) => void;
  onChatMessage: (message: LobbyChatMessage) => void;
}

export class NetworkClient {
  private socket: Socket | null = null;
  private pingInterval: number | null = null;
  private handlers: NetworkHandlers;

  public id = '';
  public connected = false;

  constructor(handlers: NetworkHandlers) {
    this.handlers = handlers;
  }

  public connect(): void {
    if (this.socket) return;

    // On static hosts (e.g. GitHub Pages), skip WebSocket spam and enter instant offline play mode
    if (window.location.hostname.endsWith('github.io')) {
      this.connected = false;
      this.handlers.onDisconnect();
      return;
    }

    this.socket = io('/', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 12,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      this.id = this.socket?.id || '';
      this.handlers.onConnect(this.id);
      this.startPing();
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this.stopPing();
      this.handlers.onDisconnect();
    });

    this.socket.on('ping:reply', (sentAt: number) => {
      this.handlers.onPing(Math.max(1, Math.round(performance.now() - sentAt)));
    });

    this.socket.on('room:list', (rooms: RoomSummary[]) => this.handlers.onRoomList(rooms));
    this.socket.on('room:state', (state: RoomStatePayload) => this.handlers.onRoomState(state));
    this.socket.on('round:init', (payload: RoundInitPayload) => this.handlers.onRoundInit(payload));
    this.socket.on('world:snapshot', (snap: WorldSnapshotPayload) => this.handlers.onWorldSnapshot(snap));
    this.socket.on('player:qualified', (data) => this.handlers.onPlayerQualified(data));
    this.socket.on('player:eliminated', (data) => this.handlers.onPlayerEliminated(data));
    this.socket.on('player:knockback', (data) => this.handlers.onPlayerKnockback(data));
    this.socket.on('player:emote', (data: EmoteEventPayload) => this.handlers.onPlayerEmote(data));
    this.socket.on('match:end', (data) => this.handlers.onMatchEnd(data));
    this.socket.on('lobby:chat_history', (msgs: LobbyChatMessage[]) => this.handlers.onChatHistory(msgs));
    this.socket.on('lobby:chat', (msg: LobbyChatMessage) => this.handlers.onChatMessage(msg));
  }

  private startPing(): void {
    this.stopPing();
    this.pingInterval = window.setInterval(() => {
      if (this.socket && this.connected) {
        this.socket.emit('ping:check', performance.now());
      }
    }, 2000);
  }

  private stopPing(): void {
    if (this.pingInterval) {
      window.clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  public requestRoomList(): void {
    this.socket?.emit('room:list_request');
  }

  public createRoom(
    identity: ClientIdentityPayload,
    isPublic: boolean,
    config?: Partial<RoomConfig>
  ): Promise<{ ok: boolean; roomCode?: string; playerId?: string }> {
    return new Promise((resolve) => {
      if (!this.socket || !this.connected) {
        resolve({ ok: false });
        return;
      }
      this.socket.emit(
        'room:create',
        { ...identity, isPublic, config },
        (res: { ok: boolean; roomCode?: string; playerId?: string }) => {
          if (res?.playerId) this.id = res.playerId;
          resolve(res || { ok: false });
        }
      );
    });
  }

  public joinRoom(
    roomCode: string,
    identity: ClientIdentityPayload
  ): Promise<{ ok: boolean; error?: string; playerId?: string }> {
    return new Promise((resolve) => {
      if (!this.socket || !this.connected) {
        resolve({ ok: false, error: 'Belum terhubung ke server.' });
        return;
      }
      this.socket.emit(
        'room:join',
        { ...identity, roomCode },
        (res: { ok: boolean; error?: string; playerId?: string }) => {
          if (res?.playerId) this.id = res.playerId;
          resolve(res || { ok: false, error: 'Gagal bergabung.' });
        }
      );
    });
  }

  public rejoinRoom(
    roomCode: string,
    playerToken: string
  ): Promise<{ ok: boolean; playerId?: string; error?: string }> {
    return new Promise((resolve) => {
      if (!this.socket || !this.connected) {
        resolve({ ok: false });
        return;
      }
      this.socket.emit(
        'room:rejoin',
        { roomCode, playerToken },
        (res: { ok: boolean; playerId?: string; error?: string }) => {
          if (res?.ok && res.playerId) this.id = res.playerId;
          resolve(res || { ok: false });
        }
      );
    });
  }

  public quickPlay(
    identity: ClientIdentityPayload,
    config?: Partial<RoomConfig>
  ): boolean {
    if (!this.socket || !this.connected) return false;
    this.socket.emit('room:quickplay', { ...identity, config });
    return true;
  }

  public updateRoomConfig(config: Partial<RoomConfig>): void {
    this.socket?.emit('room:config', config);
  }

  public leaveRoom(): void {
    this.socket?.emit('room:leave');
  }

  public sendProfileAndCustomization(payload: {
    customization?: PlayerCustomization;
    nickname?: string;
    title?: string;
    avatarUrl?: string;
    avatarFrame?: string;
  }): void {
    this.socket?.emit('player:customize', payload);
  }

  public sendLobbyChat(text: string): void {
    this.socket?.emit('lobby:chat', text);
  }

  public toggleReady(): void {
    this.socket?.emit('player:ready');
  }

  public startMatch(): void {
    this.socket?.emit('match:start');
  }

  public requestRematch(): void {
    this.socket?.emit('match:rematch');
  }

  public sendPlayerState(state: ClientPlayerStatePayload): void {
    if (!this.socket || !this.connected) return;
    this.socket.emit('player:state', state);
  }

  public sendEmote(emote: EmoteType): void {
    if (!this.socket || !this.connected) return;
    this.socket.emit('player:emote', emote);
  }
}
