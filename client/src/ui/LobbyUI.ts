import {
  DEFAULT_ROUNDS_PER_MATCH,
  MAP_CATALOG_META,
  MAX_PLAYERS_PER_ROOM,
  MAX_ROUND_DURATION,
  MAX_ROUNDS_PER_MATCH,
  MIN_ROUND_DURATION,
  MIN_ROUNDS_PER_MATCH,
} from '../../../shared/constants';
import type { LobbyChatMessage, MapSelectionMode, RoomConfig, RoomStatePayload } from '../../../shared/types';
import { soundFX } from '../audio';
import { AVATAR_FRAMES } from '../storage';

export class LobbyUI {
  private cardEl = document.getElementById('lobby-card')!;
  private togglePanelBtn = document.getElementById('btn-toggle-lobby-panel') as HTMLButtonElement;
  private topCodeEl = document.getElementById('lobby-top-code')!;
  private topCountEl = document.getElementById('lobby-top-count')!;
  private topStartBtn = document.getElementById('btn-lobby-top-start') as HTMLButtonElement;

  private codeEl = document.getElementById('lobby-room-code')!;
  private modeLabelEl = document.getElementById('lobby-mode-label')!;
  private playerCountEl = document.getElementById('lobby-player-count')!;
  private playerListEl = document.getElementById('lobby-player-list')!;
  private quickplayBanner = document.getElementById('lobby-quickplay-banner')!;
  private quickplayTimer = document.getElementById('quickplay-timer')!;
  private readyBtn = document.getElementById('btn-toggle-ready') as HTMLButtonElement;
  private startBtn = document.getElementById('btn-start-match') as HTMLButtonElement;
  private copyBtn = document.getElementById('btn-copy-code') as HTMLButtonElement;
  private copyLinkBtn = document.getElementById('btn-copy-invite') as HTMLButtonElement;
  private lanHintEl = document.getElementById('lobby-lan-hint')!;

  private roundCountBtns = document.querySelectorAll<HTMLButtonElement>('.round-count-btn');
  private modeRandomBtn = document.getElementById('btn-map-mode-random') as HTMLButtonElement;
  private modeCustomBtn = document.getElementById('btn-map-mode-custom') as HTMLButtonElement;
  private openMapPickerBtn = document.getElementById('btn-open-map-picker') as HTMLButtonElement;
  private playlistChipsEl = document.getElementById('lobby-playlist-chips')!;
  private botRowEl = document.getElementById('lobby-bot-row')!;
  private botHintEl = document.getElementById('lobby-bot-hint')!;
  private botOnBtn = document.getElementById('btn-lobby-bot-on') as HTMLButtonElement;
  private botOffBtn = document.getElementById('btn-lobby-bot-off') as HTMLButtonElement;

  private durationHintEl = document.getElementById('lobby-duration-hint')!;
  private r1ValEl = document.getElementById('lobby-r1-val')!;
  private r2ValEl = document.getElementById('lobby-r2-val')!;
  private r1MinusBtn = document.getElementById('btn-r1-minus') as HTMLButtonElement;
  private r1PlusBtn = document.getElementById('btn-r1-plus') as HTMLButtonElement;
  private r2MinusBtn = document.getElementById('btn-r2-minus') as HTMLButtonElement;
  private r2PlusBtn = document.getElementById('btn-r2-plus') as HTMLButtonElement;

  private chatLogEl = document.getElementById('lobby-chat-log')!;
  private chatInputEl = document.getElementById('lobby-chat-input') as HTMLInputElement;
  private chatSendBtn = document.getElementById('btn-lobby-chat-send') as HTMLButtonElement;

  private currentCode = '';
  private currentConfig: RoomConfig = {
    roundCount: DEFAULT_ROUNDS_PER_MATCH,
    selectionMode: 'random',
    selectedMaps: ['crush_escape', 'kart_gp', 'laser_ring'],
    round1Duration: 150,
    round2Duration: 120,
    enableBots: true,
  };
  private isHostNow = false;
  private lanIp = '';
  private panelCollapsed = false;

  constructor(callbacks: {
    onToggleReady: () => void;
    onStartMatch: () => void;
    onLeave: () => void;
    onOpenWardrobe: () => void;
    onOpenMapPicker: () => void;
    onUpdateConfig: (cfg: Partial<RoomConfig>) => void;
    onSendChat: (text: string) => void;
  }) {
    this.togglePanelBtn.addEventListener('click', () => {
      soundFX.click();
      this.setPanelCollapsed(!this.panelCollapsed);
    });

    this.topStartBtn.addEventListener('click', () => {
      soundFX.click();
      callbacks.onStartMatch();
    });

    this.readyBtn.addEventListener('click', () => {
      soundFX.click();
      callbacks.onToggleReady();
    });

    this.startBtn.addEventListener('click', () => {
      soundFX.click();
      callbacks.onStartMatch();
    });

    document.getElementById('btn-leave-lobby')!.addEventListener('click', () => {
      soundFX.click();
      callbacks.onLeave();
    });

    document.getElementById('btn-lobby-wardrobe')!.addEventListener('click', () => {
      soundFX.click();
      callbacks.onOpenWardrobe();
    });

    this.openMapPickerBtn.addEventListener('click', () => {
      soundFX.click();
      callbacks.onOpenMapPicker();
    });

    this.roundCountBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.isHostNow) return;
        const val = Math.max(
          MIN_ROUNDS_PER_MATCH,
          Math.min(MAX_ROUNDS_PER_MATCH, Number(btn.dataset.roundCount) || DEFAULT_ROUNDS_PER_MATCH)
        );
        soundFX.click();
        callbacks.onUpdateConfig({ roundCount: val });
      });
    });

    const setMapMode = (mode: MapSelectionMode) => {
      if (!this.isHostNow) return;
      soundFX.click();
      callbacks.onUpdateConfig({ selectionMode: mode });
      if (mode === 'custom') {
        callbacks.onOpenMapPicker();
      }
    };
    this.modeRandomBtn.addEventListener('click', () => setMapMode('random'));
    this.modeCustomBtn.addEventListener('click', () => setMapMode('custom'));

    const setBotsEnabled = (enabled: boolean) => {
      if (!this.isHostNow) return;
      soundFX.click();
      callbacks.onUpdateConfig({ enableBots: enabled });
    };
    this.botOnBtn.addEventListener('click', () => setBotsEnabled(true));
    this.botOffBtn.addEventListener('click', () => setBotsEnabled(false));

    this.copyBtn.addEventListener('click', () => {
      if (!this.currentCode) return;
      navigator.clipboard?.writeText(this.currentCode).catch(() => {});
      this.copyBtn.textContent = 'Tersalin';
      setTimeout(() => {
        this.copyBtn.textContent = 'Kode';
      }, 1400);
    });

    this.copyLinkBtn.addEventListener('click', () => {
      if (!this.currentCode) return;
      const link = this.buildInviteUrl();
      navigator.clipboard?.writeText(link).catch(() => {});
      this.copyLinkBtn.textContent = 'Link Tersalin';
      setTimeout(() => {
        this.copyLinkBtn.textContent = 'Link Undang';
      }, 1600);
    });

    const adjustDuration = (key: 'round1Duration' | 'round2Duration', delta: number) => {
      if (!this.isHostNow) return;
      soundFX.click();
      const next = Math.max(MIN_ROUND_DURATION, Math.min(MAX_ROUND_DURATION, this.currentConfig[key] + delta));
      if (next !== this.currentConfig[key]) {
        callbacks.onUpdateConfig({ [key]: next });
      }
    };

    this.r1MinusBtn.addEventListener('click', () => adjustDuration('round1Duration', -15));
    this.r1PlusBtn.addEventListener('click', () => adjustDuration('round1Duration', 15));
    this.r2MinusBtn.addEventListener('click', () => adjustDuration('round2Duration', -15));
    this.r2PlusBtn.addEventListener('click', () => adjustDuration('round2Duration', 15));

    const sendChat = () => {
      const text = this.chatInputEl.value.trim();
      if (!text) return;
      this.chatInputEl.value = '';
      callbacks.onSendChat(text);
    };

    this.chatSendBtn.addEventListener('click', sendChat);
    this.chatInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendChat();
      }
    });
  }

  public setPanelCollapsed(collapsed: boolean): void {
    this.panelCollapsed = collapsed;
    this.cardEl.classList.toggle('collapsed', collapsed);
    this.togglePanelBtn.textContent = collapsed ? 'Buka Panel Room' : 'Sembunyikan Panel';
  }

  public setLanIp(ip: string): void {
    this.lanIp = ip;
    this.refreshLanHint();
  }

  private buildInviteUrl(): string {
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const origin =
      isLocal && this.lanIp
        ? `${location.protocol}//${this.lanIp}:${location.port || '5173'}`
        : location.origin;
    return `${origin}/?room=${encodeURIComponent(this.currentCode)}`;
  }

  private refreshLanHint(): void {
    if (!this.currentCode) return;
    const url = this.buildInviteUrl();
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const prefix = isLocal ? 'Undang teman (1 Wi-Fi):' : 'Undang teman (Online):';
    this.lanHintEl.textContent = `${prefix} ${url}`;
  }

  public setChatHistory(messages: LobbyChatMessage[]): void {
    this.chatLogEl.innerHTML = '';
    for (const m of messages) this.appendChat(m);
  }

  public appendChat(msg: LobbyChatMessage): void {
    const line = document.createElement('div');
    line.className = 'chat-line';
    const name = document.createElement('strong');
    name.textContent = `${msg.senderName}: `;
    const body = document.createElement('span');
    body.textContent = msg.text;
    line.append(name, body);
    this.chatLogEl.appendChild(line);
    this.chatLogEl.scrollTop = this.chatLogEl.scrollHeight;
  }

  public update(state: RoomStatePayload, myId: string): void {
    this.currentCode = state.roomCode;
    this.currentConfig = { ...state.config, selectedMaps: [...state.config.selectedMaps] };
    this.isHostNow = state.hostId === myId;

    this.codeEl.textContent = state.roomCode;
    this.topCodeEl.textContent = `#${state.roomCode}`;
    this.topCountEl.textContent = `${state.players.length}/${MAX_PLAYERS_PER_ROOM}`;
    const botsOn = state.config.enableBots !== false;
    this.modeLabelEl.textContent = state.isQuickPlay
      ? 'Quick Play · Lobby Plaza'
      : state.isPublic
        ? `Room Publik · ${botsOn ? 'Pakai Bot' : 'Tanpa Bot'}`
        : `Room Privat · ${botsOn ? 'Pakai Bot' : 'Tanpa Bot'}`;

    // Show Bot toggle in Private Rooms (and non-quickplay custom rooms)
    this.botRowEl.classList.toggle('hidden', state.isQuickPlay || state.isPublic);
    this.botOnBtn.classList.toggle('active', botsOn);
    this.botOffBtn.classList.toggle('active', !botsOn);
    this.botOnBtn.disabled = !this.isHostNow;
    this.botOffBtn.disabled = !this.isHostNow;
    this.botHintEl.textContent = botsOn
      ? 'Slot kosong otomatis diisi AI Bot'
      : 'Khusus pemain asli (tanpa AI Bot)';
    this.playerCountEl.textContent = `${state.players.length} / ${MAX_PLAYERS_PER_ROOM}`;
    this.refreshLanHint();

    // Sync round count pills (1..5)
    this.roundCountBtns.forEach((btn) => {
      const n = Number(btn.dataset.roundCount);
      btn.classList.toggle('active', n === state.config.roundCount);
      btn.disabled = !this.isHostNow;
    });

    // Sync Random vs Custom mode
    const isCustom = state.config.selectionMode === 'custom';
    this.modeRandomBtn.classList.toggle('active', !isCustom);
    this.modeCustomBtn.classList.toggle('active', isCustom);
    this.modeRandomBtn.disabled = !this.isHostNow;
    this.modeCustomBtn.disabled = !this.isHostNow;
    this.openMapPickerBtn.textContent = this.isHostNow
      ? isCustom
        ? `Atur Arena (${Math.min(state.config.selectedMaps.length, state.config.roundCount)}/${state.config.roundCount})`
        : 'Lihat 10 Arena'
      : 'Lihat 10 Arena';

    // Playlist preview chips
    this.playlistChipsEl.innerHTML = '';
    if (!isCustom) {
      const chip = document.createElement('span');
      chip.className = 'playlist-chip random-chip';
      chip.textContent = `${state.config.roundCount} ronde acak dari 10 arena (6 Balapan + 4 Survival)`;
      this.playlistChipsEl.appendChild(chip);
    } else {
      const slice = state.config.selectedMaps.slice(0, state.config.roundCount);
      slice.forEach((id, idx) => {
        const meta = MAP_CATALOG_META.find((m) => m.id === id);
        if (!meta) return;
        const chip = document.createElement('span');
        chip.className = 'playlist-chip';
        chip.style.borderColor = meta.accentColor;
        chip.innerHTML = `<strong class="mono">#${idx + 1}</strong> ${meta.name}`;
        this.playlistChipsEl.appendChild(chip);
      });
    }

    // Durations
    this.r1ValEl.textContent = `${state.config.round1Duration}d`;
    this.r2ValEl.textContent = `${state.config.round2Duration}d`;
    this.durationHintEl.textContent = this.isHostNow ? 'Atur per ±15 detik' : 'Diatur oleh Host';
    this.r1MinusBtn.disabled = !this.isHostNow || state.config.round1Duration <= MIN_ROUND_DURATION;
    this.r1PlusBtn.disabled = !this.isHostNow || state.config.round1Duration >= MAX_ROUND_DURATION;
    this.r2MinusBtn.disabled = !this.isHostNow || state.config.round2Duration <= MIN_ROUND_DURATION;
    this.r2PlusBtn.disabled = !this.isHostNow || state.config.round2Duration >= MAX_ROUND_DURATION;

    if (state.isQuickPlay && state.countdown > 0) {
      this.quickplayBanner.classList.remove('hidden');
      this.quickplayTimer.textContent = String(Math.ceil(state.countdown));
    } else {
      this.quickplayBanner.classList.add('hidden');
    }

    const me = state.players.find((p) => p.id === myId);
    this.startBtn.classList.toggle('hidden', !this.isHostNow);
    this.topStartBtn.classList.toggle('hidden', !this.isHostNow);
    this.readyBtn.textContent = me?.isReady ? 'Batal siap' : 'Siap';

    this.playerListEl.innerHTML = '';
    for (const p of state.players) {
      const row = document.createElement('div');
      row.className = 'lobby-player-row';

      const left = document.createElement('div');
      left.className = 'lobby-player-left';

      const dot = document.createElement('div');
      dot.className = 'player-color-dot';
      const frame = AVATAR_FRAMES.find((f) => f.id === p.avatarFrame);
      if (frame) dot.style.borderColor = frame.border;
      if (p.avatarUrl) {
        dot.style.background = `url('${p.avatarUrl}') center/cover no-repeat`;
      } else {
        dot.style.background = `linear-gradient(135deg, ${p.customization.bodyColor} 55%, ${p.customization.accentColor} 55%)`;
      }

      const meta = document.createElement('div');
      meta.className = 'player-meta';
      const name = document.createElement('span');
      name.className = 'player-name';
      const tags: string[] = [];
      if (p.id === myId) tags.push('Anda');
      if (p.isHost) tags.push('Host');
      name.textContent = tags.length ? `${p.nickname} (${tags.join(', ')})` : p.nickname;

      const gear = document.createElement('span');
      gear.className = 'player-gear';
      const parts = [p.title, p.customization.hat, p.customization.back].filter((x) => x && x !== 'none');
      gear.textContent = parts.length ? parts.join(' · ') : 'Polos';

      meta.append(name, gear);
      left.append(dot, meta);

      const chip = document.createElement('span');
      if (p.isBot) {
        chip.className = 'status-chip bot';
        chip.textContent = 'Bot';
      } else if (p.isReady) {
        chip.className = 'status-chip ready';
        chip.textContent = 'Siap';
      } else {
        chip.className = 'status-chip waiting';
        chip.textContent = 'Menunggu';
      }

      row.append(left, chip);
      this.playerListEl.appendChild(row);
    }
  }
}
