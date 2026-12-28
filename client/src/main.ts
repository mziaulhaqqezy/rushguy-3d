import * as THREE from 'three';
import './styles.css';
import { EMOTE_CATALOG, MAP_CATALOG_META, PHYSICS, TICK_RATE } from '../../shared/constants';
import type {
  AnimState,
  EmoteEventPayload,
  EmoteType,
  MapId,
  MatchEndPayload,
  PlayableMapId,
  PlayerCustomization,
  PlayerInfo,
  RedLightPhase,
  RoomStatePayload,
  RoomSummary,
  RoundInitPayload,
  WorldSnapshotPayload,
} from '../../shared/types';
import { getMapDefinition } from '../../server/maps/mapCatalog';
import { ACHIEVEMENTS, achievementManager, type AchievementDef } from './achievements';
import { soundFX } from './audio';
import { assetManager } from './game/AssetManager';
import { createCharacterRig, type CharacterRig } from './game/CharacterBuilder';
import { MapBuilder } from './game/MapBuilder';
import { ObstacleSystem } from './game/Obstacles';
import { PlayerController } from './game/PlayerController';
import { SceneManager } from './game/SceneManager';
import { TrailSystem } from './game/TrailSystem';
import { NetworkClient, type ClientIdentityPayload } from './network';
import {
  AVATAR_FRAMES,
  clearMultiplayerSession,
  clearSoloSession,
  getOrCreateSessionToken,
  isDailyBonusClaimedToday,
  loadCustomization,
  loadMultiplayerSession,
  loadProfile,
  loadSettings,
  loadSoloSession,
  loadWallet,
  markDailyBonusClaimedToday,
  resolveProfileAvatarUrl,
  saveCustomization,
  saveMultiplayerSession,
  saveProfile,
  saveSettings,
  saveSoloSession,
  saveWallet,
  type GameSettings,
  type HomeThemeId,
  type PlayerProfile,
  type PlayerWallet,
  type SoloSessionSnapshot,
} from './storage';
import { getArenaMeta, HudUI } from './ui/HudUI';
import { LobbyUI } from './ui/LobbyUI';
import { MapPickerUI } from './ui/MapPickerUI';
import { ProfileUI } from './ui/ProfileUI';
import { SettingsUI } from './ui/SettingsUI';
import { TouchControls } from './ui/TouchControls';
import { WardrobeUI, type CustomizeTabKey } from './ui/WardrobeUI';

type ScreenName = 'menu' | 'wardrobe' | 'lobby' | 'hud' | 'podium';
type PlayMode = 'quickplay' | 'solo';

const ICON_VOL_ON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const ICON_VOL_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>`;

interface RemoteActor {
  info: PlayerInfo;
  rig: CharacterRig;
  targetPos: THREE.Vector3;
  targetRotY: number;
  currentRotY: number;
  speedRatio: number;
  animState: AnimState;
  isDiving: boolean;
  qualified: boolean;
  eliminated: boolean;
  trailAccum: number;
  lastSnapshotEmote: EmoteType | null;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

class TumbleRushApp {
  private sceneManager: SceneManager;
  private obstacles = new ObstacleSystem();
  private mapBuilder = new MapBuilder();
  private playerController = new PlayerController();
  private trailSystem: TrailSystem;
  private previewTrailSystem: TrailSystem;

  private network: NetworkClient;
  private wardrobeUI: WardrobeUI;
  private lobbyUI: LobbyUI;
  private hudUI: HudUI;
  private mapPickerUI: MapPickerUI;
  private touchControls: TouchControls;
  private settingsUI: SettingsUI;
  private profileUI: ProfileUI;

  private sessionToken: string;
  private profile: PlayerProfile;
  private nickname: string;
  private customization: PlayerCustomization;
  private wallet: PlayerWallet;
  private matchPointsEarned = 0;
  private settings: GameSettings;
  private selectedPlayMode: PlayMode = 'quickplay';
  private createRoomIsPublic = true;
  private createRoomEnableBots = true;
  private publicRooms: RoomSummary[] = [];
  private currentScreen: ScreenName = 'menu';
  private wardrobeReturnScreen: 'menu' | 'lobby' = 'menu';
  private pendingWardrobeTab: CustomizeTabKey | undefined;
  private didInitialAutoJoin = false;

  private previewRig: CharacterRig | null = null;
  private localRig: CharacterRig | null = null;
  private remoteActors = new Map<string, RemoteActor>();
  private spawningActorIds = new Set<string>();
  private podiumRigs: CharacterRig[] = [];

  private roomState: RoomStatePayload | null = null;
  private activeMap: MapId = 'sky_dash';
  private lobbyPlazaInitialized = false;
  private isSoloMode = false;
  private isPlaying = false;
  private canControl = false;
  private isSpectating = false;
  private spectatorIndex = 0;
  private localQualified = false;
  private localEliminated = false;

  private roundElapsed = 0;
  private soloTimer = 150;
  private soloAutoSaveAccum = 0;
  private soloHexWarnings = new Map<string, number>();
  private soloHexRemoved = new Set<string>();
  private lastCountdownShown = '';
  private startedRoundKey = '';
  private soloCountdownTimers: number[] = [];
  private netSendAccum = 0;
  private localTrailAccum = 0;
  private pendingHexTouch: string | undefined;
  private pendingBrokenGlassId: string | undefined;
  private pendingCrushedByWall = false;
  private pendingFinish = false;
  private pendingFellOut = false;
  private lastEmoteAt = 0;
  private lastRedLightPhase: RedLightPhase = 'green';

  private fpsFrames = 0;
  private fpsAccum = 0;

  private isDragging = false;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private previewYaw = 0.25;
  private previewSpinVel = 0;
  private previewEmoteTimer = 0;
  private previewTrailAccum = 0;

  private screens: Record<ScreenName, HTMLElement>;
  private emoteBarEl = document.getElementById('emote-bar')!;
  private menuErrorEl = document.getElementById('menu-error')!;
  private partyModalEl = document.getElementById('modal-party')!;
  private partyErrorEl = document.getElementById('party-error')!;
  private publicRoomListEl = document.getElementById('public-room-list')!;
  private roomCodeInput = document.getElementById('room-code-input') as HTMLInputElement;
  private profileAvatarDot = document.getElementById('profile-avatar-dot')!;
  private profileNameDisplay = document.getElementById('profile-name-display')!;
  private profileTitleBadge = document.getElementById('profile-title-badge')!;
  private profileAchText = document.getElementById('profile-ach-text');
  private achToastEl = document.getElementById('achievement-toast')!;
  private achToastTitleEl = document.getElementById('ach-toast-title')!;
  private serverStatusDot = document.getElementById('server-status-dot')!;
  private serverStatusText = document.getElementById('server-status-text')!;
  private navWardrobeSub = document.getElementById('nav-wardrobe-sub');
  private navPartySub = document.getElementById('nav-party-sub');
  private resumeCardEl = document.getElementById('resume-session-card')!;
  private resumeInfoEl = document.getElementById('resume-session-info')!;
  private savePauseBtn = document.getElementById('btn-hud-save-pause')!;
  private modePopover = document.getElementById('mode-popover')!;
  private modeSelectorBtn = document.getElementById('btn-mode-selector')!;
  private selectedModeTitle = document.getElementById('selected-mode-title')!;
  private selectedModeSub = document.getElementById('selected-mode-sub')!;
  private soloOptionMapSub = document.getElementById('solo-option-map-sub')!;
  private menuMuteBtn = document.getElementById('btn-menu-mute')!;
  private hudMuteBtn = document.getElementById('btn-hud-mute')!;
  private fpsEl = document.getElementById('fps-counter')!;
  private menuPointsValEl = document.getElementById('menu-points-val')!;
  private menuCrownsValEl = document.getElementById('menu-crowns-val')!;
  private podiumPointsEarnedEl = document.getElementById('podium-points-earned')!;
  private podiumCrownRewardEl = document.getElementById('podium-crown-reward')!;
  private claimDailyBtn = document.getElementById('btn-claim-daily') as HTMLButtonElement | null;
  private themeToggleBtn = document.getElementById('btn-theme-toggle') as HTMLButtonElement | null;
  private themePopoverEl = document.getElementById('theme-popover');
  private themeActiveLabelEl = document.getElementById('theme-active-label');
  private themeActiveDotEl = document.getElementById('theme-active-dot');

  private toastTimer: number | null = null;
  private achToastTimer: number | null = null;
  private survivalElapsed = 0;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.sceneManager = new SceneManager(canvas);
    this.trailSystem = new TrailSystem(this.sceneManager.worldGroup);
    this.previewTrailSystem = new TrailSystem(this.sceneManager.previewGroup);

    this.sessionToken = getOrCreateSessionToken();
    this.profile = loadProfile();
    this.nickname = this.profile.nickname;
    this.customization = loadCustomization();
    this.wallet = loadWallet();
    this.settings = loadSettings();
    this.createRoomEnableBots = this.settings.enableBots !== false;

    this.screens = {
      menu: document.getElementById('screen-menu')!,
      wardrobe: document.getElementById('screen-wardrobe')!,
      lobby: document.getElementById('screen-lobby')!,
      hud: document.getElementById('screen-hud')!,
      podium: document.getElementById('screen-podium')!,
    };

    this.mapPickerUI = new MapPickerUI();

    this.wardrobeUI = new WardrobeUI(this.customization, this.wallet, {
      onPreview: (previewCust) => {
        void this.previewCustomization(previewCust);
      },
      onEquip: (updated) => {
        void this.onCustomizationChanged(updated);
      },
      onUnlock: (keys, cost, updated) => this.handleCosmeticUnlock(keys, cost, updated),
      onClose: () => this.showScreen(this.wardrobeReturnScreen),
    });

    this.lobbyUI = new LobbyUI({
      onToggleReady: () => this.network.toggleReady(),
      onStartMatch: () => this.network.startMatch(),
      onLeave: () => {
        clearMultiplayerSession();
        this.network.leaveRoom();
        this.roomState = null;
        this.lobbyPlazaInitialized = false;
        this.clearGameplayWorld();
        this.showScreen('menu');
      },
      onOpenWardrobe: () => {
        this.wardrobeReturnScreen = 'lobby';
        this.showScreen('wardrobe');
      },
      onOpenMapPicker: () => {
        if (!this.roomState) return;
        const isHost = this.roomState.hostId === this.network.id;
        this.mapPickerUI.open({
          mode: 'match',
          maxCount: this.roomState.config.roundCount,
          selected: this.roomState.config.selectedMaps,
          readOnly: !isHost,
          onConfirm: (selectedMaps) => {
            this.network.updateRoomConfig({ selectionMode: 'custom', selectedMaps });
            this.settings = { ...this.settings, selectionMode: 'custom', selectedMaps };
            saveSettings(this.settings);
          },
        });
      },
      onUpdateConfig: (cfg) => {
        this.network.updateRoomConfig(cfg);
        this.settings = { ...this.settings, ...cfg };
        saveSettings(this.settings);
      },
      onSendChat: (text) => this.network.sendLobbyChat(text),
    });

    this.hudUI = new HudUI({
      onExit: () => this.exitToMenu(false),
      onNextSpectator: () => this.cycleSpectator(),
    });

    this.touchControls = new TouchControls({
      onJump: () => this.playerController.triggerJump(),
      onDive: () => this.playerController.triggerDive(),
    });

    this.settingsUI = new SettingsUI(this.settings, (updated) => {
      const durationChanged =
        updated.round1Duration !== this.settings.round1Duration ||
        updated.round2Duration !== this.settings.round2Duration;
      this.settings = updated;
      saveSettings(updated);
      this.applySettings(updated);
      if (
        durationChanged &&
        this.roomState &&
        this.roomState.phase === 'lobby' &&
        this.roomState.hostId === this.network.id
      ) {
        this.network.updateRoomConfig({
          round1Duration: updated.round1Duration,
          round2Duration: updated.round2Duration,
        });
      }
    });

    this.profileUI = new ProfileUI(this.profile, this.customization, (updatedProfile) => {
      this.profile = updatedProfile;
      this.nickname = updatedProfile.nickname;
      saveProfile(updatedProfile);
      this.syncProfilePlate();
      if (this.localRig) {
        this.localRig.setNickname(updatedProfile.nickname);
        if (this.localRig.labelSprite) this.localRig.labelSprite.visible = this.settings.showNameplates;
      }
      if (this.roomState && this.roomState.phase === 'lobby') {
        this.network.sendProfileAndCustomization({
          nickname: updatedProfile.nickname,
          title: updatedProfile.title,
          avatarUrl: resolveProfileAvatarUrl(updatedProfile) || '',
          avatarFrame: updatedProfile.avatarFrame,
        });
      }
    });

    achievementManager.onUnlock((ach) => this.showAchievementUnlock(ach));

    this.network = new NetworkClient({
      onConnect: () => {
        this.clearMenuError();
        this.updateConnectionStatus(true);
        this.handleInitialConnectRestore();
      },
      onDisconnect: () => {
        this.updateConnectionStatus(false);
      },
      onPing: (ms) => this.hudUI.setPing(ms),
      onRoomList: (rooms) => this.handleRoomList(rooms),
      onRoomState: (state) => this.handleRoomState(state),
      onRoundInit: (payload) => this.handleRoundInit(payload),
      onWorldSnapshot: (snap) => this.handleWorldSnapshot(snap),
      onPlayerQualified: (data) => this.handlePlayerQualified(data),
      onPlayerEliminated: (data) => this.handlePlayerEliminated(data),
      onPlayerKnockback: (data) => {
        if (data.targetId === this.network.id) {
          this.playerController.applyKnockback(data.vx, data.vy, data.vz);
        }
      },
      onPlayerEmote: (data) => this.handlePlayerEmote(data),
      onMatchEnd: (data) => this.handleMatchEnd(data),
      onChatHistory: (msgs) => this.lobbyUI.setChatHistory(msgs),
      onChatMessage: (msg) => this.lobbyUI.appendChat(msg),
    });

    window.addEventListener('beforeunload', () => {
      if (this.isSoloMode && this.isPlaying && !this.localQualified && !this.localEliminated) {
        this.persistSoloSnapshot();
      }
    });

    this.applySettings(this.settings);
    this.sceneManager.setHomeTheme(this.settings.homeTheme || 'cyber');
    this.syncHomeThemeButtons();
    this.syncDailyBonusCard();
    this.syncProfilePlate();
    this.syncWalletDisplay();
    this.syncSoloModeLabels();
    this.syncMuteIcons();
    this.bindMenuEvents();
    this.bindEmoteEvents();
    this.bindPointerDrag(canvas);
    this.bootstrap();
  }

  private buildIdentityPayload(): ClientIdentityPayload {
    return {
      nickname: this.profile.nickname,
      title: this.profile.title,
      avatarUrl: resolveProfileAvatarUrl(this.profile),
      avatarFrame: this.profile.avatarFrame,
      playerToken: this.sessionToken,
      customization: this.customization,
    };
  }

  private buildRoomConfigPayload(forQuickPlay = false) {
    return {
      roundCount: this.settings.roundCount,
      selectionMode: this.settings.selectionMode,
      selectedMaps: this.settings.selectedMaps,
      round1Duration: this.settings.round1Duration,
      round2Duration: this.settings.round2Duration,
      enableBots: forQuickPlay || this.createRoomIsPublic ? true : this.createRoomEnableBots,
    };
  }

  private syncSoloModeLabels(): void {
    const meta = MAP_CATALOG_META.find((m) => m.id === this.settings.soloMapId) || MAP_CATALOG_META[0];
    this.soloOptionMapSub.textContent = `Arena: ${meta.name} · Offline`;
    if (this.selectedPlayMode === 'solo') {
      this.selectedModeTitle.textContent = 'Latihan Solo';
      this.selectedModeSub.textContent = `${meta.name} · Offline`;
    } else {
      this.selectedModeTitle.textContent = 'Quick Play';
      this.selectedModeSub.textContent = `${this.settings.roundCount} Ronde · 10 Arena Online`;
    }
  }

  private async handleInitialConnectRestore(): Promise<void> {
    if (this.didInitialAutoJoin) return;
    this.didInitialAutoJoin = true;

    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room')?.trim().toUpperCase();
    if (inviteCode) {
      window.history.replaceState({}, '', window.location.pathname);
      const res = await this.network.joinRoom(inviteCode, this.buildIdentityPayload());
      if (!res.ok) {
        this.showMenuError(res.error || `Gagal gabung room ${inviteCode}`);
      }
      return;
    }

    const savedMp = loadMultiplayerSession();
    if (savedMp && savedMp.roomCode) {
      const res = await this.network.rejoinRoom(savedMp.roomCode, savedMp.playerToken);
      if (!res.ok) {
        clearMultiplayerSession();
      }
    }
  }

  private handleRoomList(rooms: RoomSummary[]): void {
    this.publicRooms = rooms;
    if (this.navPartySub) {
      this.navPartySub.textContent = rooms.length > 0 ? `${rooms.length} Room` : 'Online';
    }
    this.renderPublicRoomList();
  }

  private renderPublicRoomList(): void {
    this.publicRoomListEl.innerHTML = '';
    if (this.publicRooms.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'public-room-empty';
      empty.textContent = 'Belum ada room publik yang menunggu. Buat room baru dan ajak teman.';
      this.publicRoomListEl.appendChild(empty);
      return;
    }

    for (const r of this.publicRooms) {
      const row = document.createElement('div');
      row.className = 'public-room-row';

      const meta = document.createElement('div');
      meta.className = 'public-room-meta';
      const modeTag = r.config.selectionMode === 'custom' ? 'Arena Pilihan' : 'Arena Acak';
      meta.innerHTML = `
        <strong>${r.hostName} <span class="mono" style="color: var(--blue);">#${r.roomCode}</span></strong>
        <small>${r.humanCount} pemain · ${r.config.roundCount} Ronde (${modeTag})</small>
      `;

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className = 'btn btn-emerald btn-sm';
      joinBtn.textContent = `Gabung (${r.totalCount}/${r.maxPlayers})`;
      joinBtn.addEventListener('click', async () => {
        soundFX.click();
        this.partyErrorEl.classList.add('hidden');
        const res = await this.network.joinRoom(r.roomCode, this.buildIdentityPayload());
        if (!res.ok) {
          this.partyErrorEl.textContent = res.error || 'Gagal bergabung';
          this.partyErrorEl.classList.remove('hidden');
        } else {
          this.closePartyModal();
        }
      });

      row.append(meta, joinBtn);
      this.publicRoomListEl.appendChild(row);
    }
  }

  private applySettings(s: GameSettings): void {
    soundFX.applyVolumes(s.masterVolume, s.musicVolume, s.sfxVolume);
    this.sceneManager.applyGraphicsQuality(s.graphicsQuality);
    this.sceneManager.setBaseGameplayFov(s.cameraFov);
    this.touchControls.setControlScheme(s.controlScheme);
    this.fpsEl.classList.toggle('hidden', !s.showFps);

    if (this.localRig?.labelSprite) this.localRig.labelSprite.visible = s.showNameplates;
    for (const actor of this.remoteActors.values()) {
      if (actor.rig.labelSprite) actor.rig.labelSprite.visible = s.showNameplates;
    }
    for (const rig of this.podiumRigs) {
      if (rig.labelSprite) rig.labelSprite.visible = s.showNameplates;
    }
  }

  private syncHomeThemeButtons(): void {
    const active = this.settings.homeTheme || 'cyber';
    document.getElementById('game-root')?.setAttribute('data-theme', active);
    const labels: Record<HomeThemeId, string> = {
      cyber: 'Kota Siber',
      urban: 'Metropolis',
      stadium: 'Stadion',
    };
    if (this.themeActiveLabelEl) this.themeActiveLabelEl.textContent = labels[active];
    if (this.themeActiveDotEl) this.themeActiveDotEl.className = `theme-dot dot-${active}`;
    document.querySelectorAll<HTMLButtonElement>('.theme-opt-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.homeTheme === active);
    });
  }

  private syncDailyBonusCard(): void {
    if (this.claimDailyBtn) {
      const claimed = isDailyBonusClaimedToday();
      this.claimDailyBtn.classList.toggle('hidden', claimed);
    }
  }

  private syncWalletDisplay(): void {
    this.menuPointsValEl.textContent = String(this.wallet.points);
    this.menuCrownsValEl.textContent = String(this.wallet.crowns);
    this.wardrobeUI?.setWallet(this.wallet);
  }

  private awardPoints(amount: number, crowns = 0, trackInMatch = false): void {
    if (amount <= 0 && crowns <= 0) return;
    this.wallet = {
      ...this.wallet,
      points: this.wallet.points + amount,
      crowns: this.wallet.crowns + crowns,
    };
    if (trackInMatch) this.matchPointsEarned += amount;
    saveWallet(this.wallet);
    this.syncWalletDisplay();
  }

  private handleCosmeticUnlock(
    keys: string[],
    cost: number,
    updated: PlayerCustomization
  ): boolean {
    if (this.wallet.points < cost) return false;
    const merged = Array.from(new Set([...this.wallet.unlocked, ...keys]));
    this.wallet = {
      ...this.wallet,
      points: this.wallet.points - cost,
      unlocked: merged,
    };
    saveWallet(this.wallet);
    this.syncWalletDisplay();
    void this.onCustomizationChanged(updated);
    return true;
  }

  private showAchievementUnlock(ach: AchievementDef): void {
    if (this.achToastTimer) window.clearTimeout(this.achToastTimer);
    this.awardPoints(100, 0, false);
    this.achToastTitleEl.textContent = `${ach.title} · +100 Poin`;
    this.achToastEl.classList.remove('hidden');
    this.achToastEl.style.animation = 'none';
    void this.achToastEl.offsetWidth;
    this.achToastEl.style.animation = '';
    soundFX.checkpoint();
    this.syncProfilePlate();
    this.achToastTimer = window.setTimeout(() => {
      this.achToastEl.classList.add('hidden');
    }, 3600);
  }

  private syncProfilePlate(): void {
    const frameDef = AVATAR_FRAMES.find((f) => f.id === this.profile.avatarFrame) || AVATAR_FRAMES[0];
    const avatarUrl = resolveProfileAvatarUrl(this.profile);
    if (avatarUrl) {
      this.profileAvatarDot.style.background = `url('${avatarUrl}') center/cover no-repeat`;
    } else {
      this.profileAvatarDot.style.background = `linear-gradient(135deg, ${this.customization.bodyColor} 55%, ${this.customization.accentColor} 55%)`;
    }
    this.profileAvatarDot.style.borderColor = frameDef.border;
    this.profileAvatarDot.style.boxShadow = `0 0 0 2px ${frameDef.border}`;
    this.profileNameDisplay.textContent = this.profile.nickname;
    this.profileTitleBadge.textContent = this.profile.title;
    if (this.profileAchText) {
      this.profileAchText.textContent = `${achievementManager.getUnlockedCount()}/${ACHIEVEMENTS.length}`;
    }
    const parts = [
      this.customization.hat,
      this.customization.face,
      this.customization.hand || 'none',
      this.customization.back,
    ].filter((x) => x !== 'none');
    if (this.navWardrobeSub) {
      this.navWardrobeSub.textContent = parts.length ? `${parts.length} Aktif` : 'Gratis';
    }
    this.profileUI?.syncData(this.profile, this.customization);
  }

  private refreshResumeBanner(): void {
    const saved = loadSoloSession();
    if (!saved) {
      this.resumeCardEl.classList.add('hidden');
      return;
    }
    const meta = getArenaMeta(saved.mapId);
    const cpPart = meta.kind === 'race' ? `CP ${saved.checkpointIndex}` : 'Survival';
    this.resumeInfoEl.textContent = `${meta.name} · ${cpPart} · Sisa ${formatMMSS(saved.soloTimer)}`;
    this.resumeCardEl.classList.remove('hidden');
  }

  private persistSoloSnapshot(): void {
    saveSoloSession({
      mapId: this.activeMap,
      x: this.playerController.pos.x,
      y: this.playerController.pos.y,
      z: this.playerController.pos.z,
      rotY: this.playerController.rotY,
      checkpointIndex: this.playerController.checkpointIndex,
      soloTimer: this.soloTimer,
      roundElapsed: this.roundElapsed,
      savedAt: Date.now(),
    });
  }

  private updateConnectionStatus(online: boolean): void {
    this.serverStatusDot.className = `status-dot ${online ? 'online' : 'offline'}`;
    this.serverStatusText.textContent = online ? 'Server online' : 'Offline';
  }

  private syncMuteIcons(): void {
    const icon = soundFX.muted ? ICON_VOL_OFF : ICON_VOL_ON;
    this.menuMuteBtn.innerHTML = icon;
    this.hudMuteBtn.innerHTML = icon;
  }

  private async bootstrap(): Promise<void> {
    this.network.connect();

    fetch('/api/network-info')
      .then((r) => r.json())
      .then((info: { lanIps?: string[] }) => {
        if (info.lanIps && info.lanIps.length > 0) {
          this.lobbyUI.setLanIp(info.lanIps[0]);
        }
      })
      .catch(() => {});

    await assetManager.preloadCoreAssets();

    this.previewRig = await createCharacterRig(this.customization);
    this.previewRig.root.rotation.y = this.previewYaw;
    this.sceneManager.previewGroup.add(this.previewRig.root);

    this.refreshResumeBanner();
    this.showScreen('menu');
    this.startLoop();
  }

  private openPartyModal(): void {
    this.partyErrorEl.classList.add('hidden');
    this.partyModalEl.classList.remove('hidden');
    this.network.requestRoomList();
    this.renderPublicRoomList();
  }

  private closePartyModal(): void {
    this.partyModalEl.classList.add('hidden');
  }

  private isAnyModalOpen(): boolean {
    return (
      this.settingsUI.isOpen() ||
      this.profileUI.isOpen() ||
      this.mapPickerUI.isOpen() ||
      !this.partyModalEl.classList.contains('hidden')
    );
  }

  private bindEmoteEvents(): void {
    document.querySelectorAll<HTMLButtonElement>('.emote-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emote = btn.dataset.emote as EmoteType;
        if (emote) this.triggerLocalEmote(emote);
      });
    });

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (this.isAnyModalOpen()) return;
      if (this.currentScreen !== 'lobby' && this.currentScreen !== 'hud') return;

      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
      if (idx >= 0 && EMOTE_CATALOG[idx]) {
        this.triggerLocalEmote(EMOTE_CATALOG[idx].id);
      }
    });
  }

  private triggerLocalEmote(emote: EmoteType): void {
    if (this.currentScreen !== 'lobby' && (this.currentScreen !== 'hud' || this.isSpectating)) return;
    if (!this.localRig) return;

    const now = performance.now();
    if (now - this.lastEmoteAt < 380) return;
    this.lastEmoteAt = now;

    this.playerController.triggerEmote(emote);
    this.localRig.showEmoteBubble(emote);
    this.localRig.triggerSquash(0.16);
    soundFX.emote(emote, 1.0);

    const btn = document.querySelector<HTMLButtonElement>(`.emote-btn[data-emote="${emote}"]`);
    if (btn) {
      btn.classList.add('firing');
      window.setTimeout(() => btn.classList.remove('firing'), 280);
    }

    if (!this.isSoloMode && this.roomState) {
      this.network.sendEmote(emote);
    }
  }

  private handlePlayerEmote(data: EmoteEventPayload): void {
    if (data.playerId === this.network.id) return;
    const actor = this.remoteActors.get(data.playerId);
    if (!actor) return;
    actor.rig.showEmoteBubble(data.emote);
    actor.rig.triggerSquash(0.14);
    soundFX.emote(data.emote, 0.55);
  }

  private bindMenuEvents(): void {
    this.menuMuteBtn.addEventListener('click', () => {
      soundFX.toggleMute();
      this.syncMuteIcons();
    });

    this.hudMuteBtn.addEventListener('click', () => {
      this.syncMuteIcons();
    });

    this.savePauseBtn.addEventListener('click', () => {
      soundFX.click();
      if (this.isSoloMode && this.isPlaying) {
        this.persistSoloSnapshot();
        this.exitToMenu(true);
      }
    });

    document.getElementById('btn-resume-solo')!.addEventListener('click', () => {
      soundFX.click();
      const saved = loadSoloSession();
      if (saved) {
        this.startSoloPractice(saved);
      }
    });

    document.getElementById('btn-discard-solo')!.addEventListener('click', () => {
      soundFX.click();
      clearSoloSession();
      this.refreshResumeBanner();
    });

    document.getElementById('btn-menu-settings')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.settingsUI.open();
    });

    document.getElementById('btn-hud-settings')!.addEventListener('click', () => {
      soundFX.click();
      this.settingsUI.open();
    });

    document.getElementById('btn-menu-fullscreen')!.addEventListener('click', () => {
      soundFX.click();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    document.getElementById('btn-open-profile')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.profileUI.open('profile');
    });

    document.getElementById('btn-menu-achievements')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.profileUI.open('achievements');
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.mapPickerUI.isOpen()) this.mapPickerUI.close();
        else if (this.settingsUI.isOpen()) this.settingsUI.close();
        else if (this.profileUI.isOpen()) this.profileUI.close();
        else if (!this.partyModalEl.classList.contains('hidden')) this.closePartyModal();
        else this.modePopover.classList.add('hidden');
      }
    });

    document.getElementById('btn-open-wardrobe')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.wardrobeReturnScreen = 'menu';
      this.pendingWardrobeTab = 'presets';
      this.showScreen('wardrobe');
    });

    document.getElementById('btn-open-trails')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.wardrobeReturnScreen = 'menu';
      this.pendingWardrobeTab = 'trail';
      this.showScreen('wardrobe');
    });

    this.themeToggleBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      soundFX.click();
      const willOpen = this.themePopoverEl?.classList.contains('hidden') ?? false;
      this.themePopoverEl?.classList.toggle('hidden', !willOpen);
      this.themeToggleBtn?.setAttribute('aria-expanded', String(willOpen));
    });

    document.querySelectorAll<HTMLButtonElement>('.theme-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.homeTheme as HomeThemeId;
        if (!theme) return;
        soundFX.click();
        this.settings = { ...this.settings, homeTheme: theme };
        saveSettings(this.settings);
        this.sceneManager.setHomeTheme(theme);
        this.syncHomeThemeButtons();
        this.themePopoverEl?.classList.add('hidden');
        this.themeToggleBtn?.setAttribute('aria-expanded', 'false');
      });
    });

    window.addEventListener('click', (e) => {
      if (this.themePopoverEl && !this.themePopoverEl.classList.contains('hidden')) {
        const target = e.target as Node;
        if (!this.themePopoverEl.contains(target) && !this.themeToggleBtn?.contains(target)) {
          this.themePopoverEl.classList.add('hidden');
          this.themeToggleBtn?.setAttribute('aria-expanded', 'false');
        }
      }
    });

    this.claimDailyBtn?.addEventListener('click', () => {
      if (isDailyBonusClaimedToday()) return;
      markDailyBonusClaimedToday();
      this.awardPoints(100, 0, false);
      soundFX.qualified();
      this.triggerPreviewEmote();
      this.syncDailyBonusCard();
    });

    document.getElementById('btn-home-emote')?.addEventListener('click', () => {
      this.triggerPreviewEmote();
    });

    document.getElementById('btn-home-arenas')?.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.mapPickerUI.open({
        mode: 'solo',
        maxCount: 1,
        selected: [this.settings.soloMapId],
        onConfirm: (selected) => {
          const picked = selected[0] || 'sky_dash';
          this.settings = { ...this.settings, soloMapId: picked };
          saveSettings(this.settings);
          this.syncSoloModeLabels();
        },
      });
    });

    document.getElementById('btn-open-party')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.openPartyModal();
    });

    document.getElementById('btn-party-close')!.addEventListener('click', () => {
      soundFX.click();
      this.closePartyModal();
    });

    document.getElementById('btn-refresh-rooms')!.addEventListener('click', () => {
      soundFX.click();
      this.network.requestRoomList();
    });

    const visPub = document.getElementById('btn-vis-public')!;
    const visPriv = document.getElementById('btn-vis-private')!;
    const partyBotRow = document.getElementById('party-bot-row')!;
    const partyBotOn = document.getElementById('btn-party-bot-on')!;
    const partyBotOff = document.getElementById('btn-party-bot-off')!;

    const syncPartyBotBtns = () => {
      partyBotOn.classList.toggle('active', this.createRoomEnableBots);
      partyBotOff.classList.toggle('active', !this.createRoomEnableBots);
    };
    syncPartyBotBtns();

    visPub.addEventListener('click', () => {
      soundFX.click();
      this.createRoomIsPublic = true;
      visPub.classList.add('active');
      visPriv.classList.remove('active');
      partyBotRow.classList.add('hidden');
    });
    visPriv.addEventListener('click', () => {
      soundFX.click();
      this.createRoomIsPublic = false;
      visPriv.classList.add('active');
      visPub.classList.remove('active');
      partyBotRow.classList.remove('hidden');
      syncPartyBotBtns();
    });
    partyBotOn.addEventListener('click', () => {
      soundFX.click();
      this.createRoomEnableBots = true;
      this.settings = { ...this.settings, enableBots: true };
      saveSettings(this.settings);
      syncPartyBotBtns();
    });
    partyBotOff.addEventListener('click', () => {
      soundFX.click();
      this.createRoomEnableBots = false;
      this.settings = { ...this.settings, enableBots: false };
      saveSettings(this.settings);
      syncPartyBotBtns();
    });

    this.partyModalEl.addEventListener('click', (e) => {
      if (e.target === this.partyModalEl) {
        soundFX.click();
        this.closePartyModal();
      }
    });

    document.getElementById('btn-create-room')!.addEventListener('click', async () => {
      soundFX.click();
      this.partyErrorEl.classList.add('hidden');
      const res = await this.network.createRoom(
        this.buildIdentityPayload(),
        this.createRoomIsPublic,
        this.buildRoomConfigPayload()
      );
      if (!res.ok) {
        this.partyErrorEl.textContent = 'Gagal membuat room. Pastikan server aktif';
        this.partyErrorEl.classList.remove('hidden');
      } else {
        this.closePartyModal();
      }
    });

    document.getElementById('btn-join-room')!.addEventListener('click', async () => {
      soundFX.click();
      this.partyErrorEl.classList.add('hidden');
      const code = this.roomCodeInput.value.trim().toUpperCase();
      if (!code) {
        this.partyErrorEl.textContent = 'Masukkan kode room terlebih dahulu';
        this.partyErrorEl.classList.remove('hidden');
        return;
      }
      const res = await this.network.joinRoom(code, this.buildIdentityPayload());
      if (!res.ok) {
        this.partyErrorEl.textContent = res.error || 'Gagal bergabung ke room';
        this.partyErrorEl.classList.remove('hidden');
      } else {
        this.closePartyModal();
      }
    });

    this.modeSelectorBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      soundFX.click();
      const willOpen = this.modePopover.classList.contains('hidden');
      this.modePopover.classList.toggle('hidden', !willOpen);
      this.modeSelectorBtn.setAttribute('aria-expanded', String(willOpen));
    });

    document.querySelectorAll<HTMLButtonElement>('.mode-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        soundFX.click();
        this.selectedPlayMode = opt.dataset.mode as PlayMode;
        document.querySelectorAll('.mode-option').forEach((el) => el.classList.toggle('active', el === opt));
        this.syncSoloModeLabels();
        this.modePopover.classList.add('hidden');
        this.modeSelectorBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.getElementById('btn-pick-solo-map')!.addEventListener('click', (e) => {
      e.stopPropagation();
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.modeSelectorBtn.setAttribute('aria-expanded', 'false');
      this.mapPickerUI.open({
        mode: 'solo',
        maxCount: 1,
        selected: [this.settings.soloMapId],
        onConfirm: (selected) => {
          const picked = selected[0] || 'sky_dash';
          this.settings = { ...this.settings, soloMapId: picked };
          saveSettings(this.settings);
          this.selectedPlayMode = 'solo';
          document.querySelectorAll<HTMLButtonElement>('.mode-option').forEach((el) => {
            el.classList.toggle('active', el.dataset.mode === 'solo');
          });
          this.syncSoloModeLabels();
        },
      });
    });

    window.addEventListener('click', (e) => {
      if (!this.modePopover.classList.contains('hidden')) {
        const target = e.target as Node;
        if (!this.modePopover.contains(target) && !this.modeSelectorBtn.contains(target)) {
          this.modePopover.classList.add('hidden');
          this.modeSelectorBtn.setAttribute('aria-expanded', 'false');
        }
      }
    });

    document.getElementById('btn-play-main')!.addEventListener('click', () => {
      soundFX.click();
      this.modePopover.classList.add('hidden');
      this.clearMenuError();
      if (this.selectedPlayMode === 'solo') {
        this.startSoloPractice();
      } else {
        if (!this.network.quickPlay(this.buildIdentityPayload(), this.buildRoomConfigPayload(true))) {
          // Seamless offline fallback (e.g. GitHub Pages 24/7): pick a random arena from all 10 games!
          const randomMap = MAP_CATALOG_META[Math.floor(Math.random() * MAP_CATALOG_META.length)];
          if (randomMap) {
            this.settings = { ...this.settings, soloMapId: randomMap.id };
            saveSettings(this.settings);
            this.syncSoloModeLabels();
          }
          this.startSoloPractice();
        }
      }
    });

    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      soundFX.click();
      if (this.isSoloMode) {
        this.startSoloPractice();
      } else {
        this.network.requestRematch();
      }
    });

    document.getElementById('btn-podium-menu')!.addEventListener('click', () => {
      soundFX.click();
      this.exitToMenu(false);
    });
  }

  private bindPointerDrag(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (this.currentScreen === 'menu' && !this.isDragging) {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        this.sceneManager.setMenuParallax(nx, -ny);
      }
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      const sens = this.settings.cameraSensitivity;
      if (this.currentScreen === 'menu' || this.currentScreen === 'wardrobe') {
        this.previewYaw += dx * 0.012;
        if (this.previewRig) this.previewRig.root.rotation.y = this.previewYaw;
      } else if (this.currentScreen === 'hud' || this.currentScreen === 'lobby') {
        this.sceneManager.cameraYaw -= dx * 0.006 * sens;
        this.sceneManager.cameraPitch = THREE.MathUtils.clamp(
          this.sceneManager.cameraPitch + dy * 0.004 * sens,
          0.14,
          0.86
        );
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.isDragging && (this.currentScreen === 'menu' || this.currentScreen === 'wardrobe')) {
        const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
        if (moved < 6 && e.target === canvas) {
          this.triggerPreviewEmote();
        }
      }
      this.isDragging = false;
    });
  }

  private triggerPreviewEmote(): void {
    if (!this.previewRig) return;
    this.previewEmoteTimer = 0.85;
    this.previewSpinVel = 4.6;
    this.previewRig.triggerSquash(0.22);
    soundFX.jump();
    for (let i = 0; i < 6; i++) {
      this.previewTrailSystem.spawn(new THREE.Vector3(0, 0.25, 0), this.customization.trail, true);
    }
  }

  private showMenuError(msg: string): void {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.menuErrorEl.textContent = msg;
    this.menuErrorEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.menuErrorEl.classList.add('hidden');
    }, 3600);
  }

  private clearMenuError(): void {
    this.menuErrorEl.classList.add('hidden');
  }

  private updateEmoteBarVisibility(): void {
    const show =
      this.currentScreen === 'lobby' || (this.currentScreen === 'hud' && !this.isSpectating);
    this.emoteBarEl.classList.toggle('hidden', !show);
  }

  private showScreen(name: ScreenName): void {
    this.currentScreen = name;
    (Object.keys(this.screens) as ScreenName[]).forEach((key) => {
      this.screens[key].classList.toggle('hidden', key !== name);
    });

    if (name === 'menu') {
      this.refreshResumeBanner();
      this.syncSoloModeLabels();
      this.syncDailyBonusCard();
      this.touchControls.setKartMode(false);
      this.sceneManager.setWorldTheme('menu');
      this.sceneManager.setMode('menu');
      soundFX.setMusicMood('menu');
    } else if (name === 'lobby') {
      this.touchControls.setKartMode(false);
      this.sceneManager.setWorldTheme('lobby_plaza');
      this.sceneManager.setMode('gameplay');
      soundFX.setMusicMood('menu');
    } else if (name === 'wardrobe') {
      this.previewTrailSystem.clear();
      this.wardrobeUI.openReset(this.pendingWardrobeTab);
      this.pendingWardrobeTab = undefined;
      this.sceneManager.setMode('wardrobe');
      soundFX.setMusicMood('menu');
    } else if (name === 'hud') {
      this.sceneManager.setWorldTheme(this.activeMap);
      this.sceneManager.setMode('gameplay');
      const mapKind = getMapDefinition(this.activeMap).kind;
      soundFX.setMusicMood(mapKind === 'survival' ? 'survival' : 'race');
    } else if (name === 'podium') {
      this.touchControls.setKartMode(false);
      this.sceneManager.setWorldTheme('menu');
      this.sceneManager.setMode('podium');
      soundFX.setMusicMood('podium');
    }

    this.savePauseBtn.classList.toggle('hidden', !(name === 'hud' && this.isSoloMode));
    this.touchControls.setVisible((name === 'hud' || name === 'lobby') && !this.isSpectating);
    this.updateEmoteBarVisibility();
  }

  private async previewCustomization(previewCust: PlayerCustomization): Promise<void> {
    if (this.previewRig) {
      await this.previewRig.applyCustomization(previewCust);
      this.previewRig.triggerSquash(-0.14);
      this.previewSpinVel = Math.max(this.previewSpinVel, 2.4);
      this.previewEmoteTimer = 0.35;
      for (let i = 0; i < 4; i++) {
        this.previewTrailSystem.spawn(new THREE.Vector3(0, 0.35, 0), previewCust.trail, true);
      }
    }
  }

  private async onCustomizationChanged(updated: PlayerCustomization): Promise<void> {
    this.customization = updated;
    saveCustomization(updated);
    achievementManager.recordWardrobeChange();
    this.syncProfilePlate();
    if (this.previewRig) {
      await this.previewRig.applyCustomization(updated);
      this.previewRig.triggerSquash(-0.18);
      this.previewSpinVel = Math.max(this.previewSpinVel, 3.2);
      this.previewEmoteTimer = 0.45;
      for (let i = 0; i < 4; i++) {
        this.previewTrailSystem.spawn(new THREE.Vector3(0, 0.35, 0), updated.trail, true);
      }
    }
    if (this.localRig) {
      await this.localRig.applyCustomization(updated);
    }
    if (this.roomState && this.roomState.phase === 'lobby') {
      this.network.sendProfileAndCustomization({ customization: updated });
    }
  }

  private clearSoloTimers(): void {
    for (const id of this.soloCountdownTimers) window.clearTimeout(id);
    this.soloCountdownTimers = [];
  }

  private clearGameplayWorld(): void {
    this.trailSystem.clear();
    if (this.localRig) {
      this.localRig.dispose();
      this.localRig = null;
    }
    for (const actor of this.remoteActors.values()) {
      actor.rig.dispose();
    }
    this.remoteActors.clear();
    this.spawningActorIds.clear();
    for (const r of this.podiumRigs) r.dispose();
    this.podiumRigs = [];
    this.sceneManager.clearWorld();
    this.trailSystem.attachTo(this.sceneManager.worldGroup);
  }

  private async ensureLobbyPlazaSynced(state: RoomStatePayload): Promise<void> {
    if (!this.lobbyPlazaInitialized || this.activeMap !== 'lobby_plaza') {
      this.lobbyPlazaInitialized = true;
      this.activeMap = 'lobby_plaza';
      this.roundElapsed = 0;
      this.localQualified = false;
      this.localEliminated = false;
      this.isSpectating = false;
      this.canControl = true;

      this.clearGameplayWorld();
      this.mapBuilder.buildMap('lobby_plaza', this.sceneManager.worldGroup, this.obstacles);

      this.localRig = await createCharacterRig(this.customization, this.nickname);
      if (this.localRig.labelSprite) this.localRig.labelSprite.visible = this.settings.showNameplates;
      this.sceneManager.worldGroup.add(this.localRig.root);

      const spawn = { x: (Math.random() - 0.5) * 4.5, y: 2.0, z: 3.5 + Math.random() * 2 };
      this.playerController.reset(spawn);
      this.playerController.rotY = Math.PI;
      this.localRig.root.position.set(spawn.x, spawn.y, spawn.z);
      this.sceneManager.cameraYaw = 0;
    }

    // Reconcile remote human players currently inside the Playable Lobby Plaza
    const activeIds = new Set(state.players.map((p) => p.id));
    for (const [id, actor] of this.remoteActors.entries()) {
      if (!activeIds.has(id)) {
        this.sceneManager.worldGroup.remove(actor.rig.root);
        actor.rig.dispose();
        this.remoteActors.delete(id);
      }
    }

    for (const p of state.players) {
      if (p.id === this.network.id) continue;
      const existing = this.remoteActors.get(p.id);
      if (existing) {
        const prevNick = existing.info.nickname;
        const prevCust = JSON.stringify(existing.rig.customization);
        existing.info = p;
        if (prevNick !== p.nickname) {
          existing.rig.setNickname(p.nickname);
          if (existing.rig.labelSprite) existing.rig.labelSprite.visible = this.settings.showNameplates;
        }
        if (prevCust !== JSON.stringify(p.customization)) {
          void existing.rig.applyCustomization(p.customization);
        }
      } else if (!this.spawningActorIds.has(p.id)) {
        this.spawningActorIds.add(p.id);
        createCharacterRig(p.customization, p.nickname).then((rig) => {
          this.spawningActorIds.delete(p.id);
          // Guard if player left or room moved out of lobby while rig was building
          if (!this.lobbyPlazaInitialized || this.activeMap !== 'lobby_plaza') {
            rig.dispose();
            return;
          }
          if (rig.labelSprite) rig.labelSprite.visible = this.settings.showNameplates;
          const spawnPos = new THREE.Vector3((Math.random() - 0.5) * 6, 2.0, (Math.random() - 0.5) * 6);
          rig.root.position.copy(spawnPos);
          this.sceneManager.worldGroup.add(rig.root);
          this.remoteActors.set(p.id, {
            info: p,
            rig,
            targetPos: spawnPos.clone(),
            targetRotY: 0,
            currentRotY: 0,
            speedRatio: 0,
            animState: 'idle',
            isDiving: false,
            qualified: false,
            eliminated: false,
            trailAccum: 0,
            lastSnapshotEmote: null,
          });
        });
      }
    }
  }

  private async startSoloPractice(resumeSnap?: SoloSessionSnapshot): Promise<void> {
    this.clearSoloTimers();
    this.lobbyPlazaInitialized = false;
    this.isSoloMode = true;
    this.isPlaying = true;
    this.localQualified = false;
    this.localEliminated = false;
    this.isSpectating = false;

    const chosenMap: PlayableMapId = (resumeSnap?.mapId && resumeSnap.mapId !== 'lobby_plaza'
      ? resumeSnap.mapId
      : this.settings.soloMapId) as PlayableMapId;
    this.activeMap = chosenMap;
    const mapDef = getMapDefinition(chosenMap);

    this.roundElapsed = resumeSnap ? resumeSnap.roundElapsed : 0;
    this.survivalElapsed = 0;
    this.soloTimer = resumeSnap
      ? resumeSnap.soloTimer
      : mapDef.kind === 'survival'
        ? this.settings.round2Duration
        : this.settings.round1Duration;
    this.soloAutoSaveAccum = 0;
    this.soloHexWarnings.clear();
    this.soloHexRemoved.clear();
    this.canControl = false;

    if (!resumeSnap) {
      clearSoloSession();
      achievementManager.recordMatchStart();
    }

    this.clearGameplayWorld();
    this.hudUI.resetOverlays();
    this.mapBuilder.buildMap(this.activeMap, this.sceneManager.worldGroup, this.obstacles);
    this.lastRedLightPhase = 'green';

    // Generate randomized tempered glass safe path for Solo Jembatan Kaca!
    if (mapDef.glassTiles.length > 0) {
      const pairs = new Map<number, typeof mapDef.glassTiles>();
      for (const gt of mapDef.glassTiles) {
        const arr = pairs.get(gt.pairIndex) || [];
        arr.push(gt);
        pairs.set(gt.pairIndex, arr);
      }
      const safeIds: string[] = [];
      for (const group of pairs.values()) {
        if (group.length > 0) safeIds.push(group[Math.floor(Math.random() * group.length)].id);
      }
      this.obstacles.setSafeGlassIds(safeIds);
    }

    this.localRig = await createCharacterRig(this.customization, this.nickname);
    const isKartSolo = mapDef.vehicleMode === 'kart';
    if (isKartSolo) this.localRig.setKartMode(true);
    this.touchControls.setKartMode(isKartSolo);
    if (this.localRig.labelSprite) this.localRig.labelSprite.visible = this.settings.showNameplates;
    this.sceneManager.worldGroup.add(this.localRig.root);

    if (resumeSnap) {
      this.playerController.reset({ x: resumeSnap.x, y: resumeSnap.y + 0.25, z: resumeSnap.z });
      this.playerController.rotY = resumeSnap.rotY;
      this.playerController.checkpointIndex = resumeSnap.checkpointIndex;
    } else {
      const startZ = mapDef.spawnStyle === 'grid' ? 4 : 0;
      this.playerController.reset({ x: 0, y: mapDef.spawnY, z: startZ });
    }
    this.sceneManager.cameraYaw = 0;

    this.hudUI.setRoundInfo(1, this.activeMap, 1, false, true);
    this.hudUI.setTimer(this.soloTimer);
    this.hudUI.setCounter(mapDef.kind === 'survival' ? 1 : 0, 1, mapDef.kind === 'survival');
    this.hudUI.setPing(-1);
    this.showScreen('hud');

    if (resumeSnap) {
      this.canControl = true;
      this.hudUI.showStatusBanner(
        mapDef.kind === 'race' ? `Melanjutkan · CP ${resumeSnap.checkpointIndex}` : 'Melanjutkan Latihan',
        'info',
        1800
      );
      soundFX.countdown(true);
      return;
    }

    this.hudUI.showArenaIntro(1, this.activeMap, true, 2400, 1, false);
    this.hudUI.showCountdown('3');
    soundFX.countdown(false);

    this.soloCountdownTimers.push(
      window.setTimeout(() => {
        this.hudUI.showCountdown('2');
        soundFX.countdown(false);
      }, 750),
      window.setTimeout(() => {
        this.hudUI.showCountdown('1');
        soundFX.countdown(false);
      }, 1500),
      window.setTimeout(() => {
        this.canControl = true;
        soundFX.countdown(true);
        this.hudUI.showCountdown('Mulai', 750);
      }, 2250)
    );
  }

  private handleRoomState(state: RoomStatePayload): void {
    this.roomState = state;
    this.isSoloMode = false;

    saveMultiplayerSession({
      roomCode: state.roomCode,
      playerToken: this.sessionToken,
      savedAt: Date.now(),
    });

    if (state.phase === 'lobby') {
      this.isPlaying = false;
      this.startedRoundKey = '';
      this.hudUI.resetOverlays();
      this.lobbyUI.update(state, this.network.id);
      void this.ensureLobbyPlazaSynced(state);
      if (this.currentScreen !== 'wardrobe') {
        this.showScreen('lobby');
      }
      return;
    }

    if (state.phase === 'countdown') {
      this.canControl = false;
      const num = Math.max(1, Math.ceil(state.countdown));
      const label = String(num);
      if (label !== this.lastCountdownShown) {
        this.lastCountdownShown = label;
        soundFX.countdown(false);
      }
      this.hudUI.showCountdown(label);
    } else if (state.phase === 'playing') {
      const roundKey = `${state.roomCode}_${state.roundNumber}_${state.mapId}`;
      this.canControl = true;

      if (this.startedRoundKey !== roundKey) {
        this.startedRoundKey = roundKey;
        soundFX.countdown(true);
        this.hudUI.showCountdown('Mulai', 750);
      }

      const mapDef = getMapDefinition(state.mapId || 'sky_dash');
      const isSurvival = mapDef.kind === 'survival';
      this.hudUI.setCounter(
        isSurvival ? state.aliveCount : state.qualifiedCount,
        state.qualifyTarget,
        isSurvival
      );
    } else if (state.phase === 'intermission') {
      this.canControl = false;
      this.hudUI.showCountdown(null);
      const nextMeta = state.nextMapId ? getArenaMeta(state.nextMapId) : null;
      this.hudUI.showStatusBanner(
        nextMeta ? `Arena berikutnya · ${nextMeta.name}` : 'Menuju Ronde Berikutnya',
        'info',
        3400
      );
    }
  }

  private async handleRoundInit(payload: RoundInitPayload): Promise<void> {
    this.clearSoloTimers();
    this.lobbyPlazaInitialized = false;
    this.isSoloMode = false;
    this.isPlaying = true;
    this.canControl = false;
    this.activeMap = payload.mapId;
    this.roundElapsed = 0;
    this.survivalElapsed = 0;
    if (payload.roundNumber === 1) {
      this.matchPointsEarned = 0;
      achievementManager.recordMatchStart();
    }
    this.lastCountdownShown = '';
    this.startedRoundKey = '';
    this.pendingHexTouch = undefined;
    this.pendingBrokenGlassId = undefined;
    this.pendingCrushedByWall = false;
    this.pendingFinish = false;
    this.pendingFellOut = false;
    this.lastRedLightPhase = 'green';

    const me = payload.players.find((p) => p.id === this.network.id);
    this.localQualified = false;
    this.localEliminated = Boolean(me?.eliminated);
    this.isSpectating = this.localEliminated;

    const mapDef = getMapDefinition(payload.mapId);
    const isKart = mapDef.vehicleMode === 'kart';
    this.touchControls.setKartMode(isKart);

    this.clearGameplayWorld();
    this.hudUI.resetOverlays();
    this.mapBuilder.buildMap(payload.mapId, this.sceneManager.worldGroup, this.obstacles);
    if (payload.safeGlassIds && payload.safeGlassIds.length > 0) {
      this.obstacles.setSafeGlassIds(payload.safeGlassIds);
    }

    for (const p of payload.players) {
      if (p.eliminated) continue;
      const spawn = payload.spawnPoints[p.id] || { x: 0, y: 2, z: 4 };
      const rig = await createCharacterRig(p.customization, p.nickname);
      if (isKart) rig.setKartMode(true);
      if (rig.labelSprite) rig.labelSprite.visible = this.settings.showNameplates;
      rig.root.position.set(spawn.x, spawn.y, spawn.z);
      rig.root.rotation.y = Math.PI;
      this.sceneManager.worldGroup.add(rig.root);

      if (p.id === this.network.id) {
        this.localRig = rig;
        this.playerController.reset(spawn);
      } else {
        this.remoteActors.set(p.id, {
          info: p,
          rig,
          targetPos: new THREE.Vector3(spawn.x, spawn.y, spawn.z),
          targetRotY: Math.PI,
          currentRotY: Math.PI,
          speedRatio: 0,
          animState: 'idle',
          isDiving: false,
          qualified: false,
          eliminated: false,
          trailAccum: 0,
          lastSnapshotEmote: null,
        });
      }
    }

    this.sceneManager.cameraYaw = 0;
    this.hudUI.setRoundInfo(payload.roundNumber, payload.mapId, payload.totalRounds, payload.isFinalRound, false);
    this.hudUI.setTimer(payload.duration);
    this.hudUI.setSpectator(this.isSpectating, this.getSpectatorTarget()?.info.nickname || '');
    this.showScreen('hud');

    this.hudUI.showArenaIntro(payload.roundNumber, payload.mapId, false, 2800, payload.totalRounds, payload.isFinalRound);
  }

  private handleWorldSnapshot(snap: WorldSnapshotPayload): void {
    this.roundElapsed = snap.serverTime;
    if (this.currentScreen === 'hud') {
      this.hudUI.setTimer(snap.timeRemaining);
    }

    if (this.obstacles.hexTiles.size > 0) {
      this.obstacles.syncHexTiles(snap.warningTiles, snap.removedTiles);
    }
    if (snap.brokenGlassIds && snap.brokenGlassIds.length > 0) {
      this.obstacles.syncBrokenGlass(snap.brokenGlassIds);
    }
    if (snap.redLightPhase && this.obstacles.redLightTower) {
      this.obstacles.setRedLightPhase(snap.redLightPhase);
    }

    for (const ent of snap.players) {
      if (ent.id === this.network.id) continue;
      const actor = this.remoteActors.get(ent.id);
      if (!actor) continue;
      actor.targetPos.set(ent.x, ent.y, ent.z);
      actor.targetRotY = ent.rotY;
      actor.speedRatio = Math.hypot(ent.vx, ent.vz) / PHYSICS.MOVE_SPEED;
      actor.animState = ent.animState;
      actor.isDiving = ent.isDiving;
      actor.qualified = ent.qualified;
      actor.eliminated = ent.eliminated;
      actor.rig.root.visible = !ent.eliminated;

      const nextEmote = ent.activeEmote || null;
      if (nextEmote && nextEmote !== actor.lastSnapshotEmote) {
        actor.rig.showEmoteBubble(nextEmote);
      }
      actor.lastSnapshotEmote = nextEmote;
    }
  }

  private handlePlayerQualified(data: { playerId: string; rank: number }): void {
    if (data.playerId === this.network.id) {
      this.localQualified = true;
      this.isSpectating = true;
      this.awardPoints(60, 0, true);
      achievementManager.recordSkyDashFinish(this.roundElapsed);
      soundFX.qualified();
      this.hudUI.showStatusBanner(`Lolos · Peringkat ${data.rank} · +60 Poin`, 'qualified', 2600);
      this.hudUI.setSpectator(true, this.getSpectatorTarget()?.info.nickname || '');
      this.touchControls.setVisible(false);
      this.updateEmoteBarVisibility();
    }
  }

  private handlePlayerEliminated(data: { playerId: string; rank: number }): void {
    if (data.playerId === this.network.id) {
      this.localEliminated = true;
      this.isSpectating = true;
      soundFX.eliminated();
      this.hudUI.showStatusBanner('Tereliminasi', 'eliminated', 2600);
      this.hudUI.setSpectator(true, this.getSpectatorTarget()?.info.nickname || '');
      this.touchControls.setVisible(false);
      this.updateEmoteBarVisibility();
    }
  }

  private async handleMatchEnd(data: MatchEndPayload): Promise<void> {
    this.isPlaying = false;
    this.canControl = false;
    this.isSpectating = false;
    this.lobbyPlazaInitialized = false;
    this.sceneManager.setDiveBoost(false);
    this.hudUI.resetOverlays();
    soundFX.win();

    this.clearGameplayWorld();
    this.mapBuilder.buildPodium(this.sceneManager.worldGroup);

    const winner = data.standings[0];
    const isWinner = Boolean(winner && winner.id === this.network.id);
    if (isWinner) {
      achievementManager.recordWin();
    }
    const endBonus = isWinner ? 180 : 40;
    this.awardPoints(endBonus, isWinner ? 1 : 0, true);
    this.podiumPointsEarnedEl.textContent = `+${this.matchPointsEarned} Poin`;
    this.podiumCrownRewardEl.classList.toggle('hidden', !isWinner);
    document.getElementById('podium-winner-name')!.textContent = winner?.nickname || 'Juara';

    const listEl = document.getElementById('podium-standings-list')!;
    listEl.innerHTML = '';
    for (const s of data.standings) {
      const row = document.createElement('div');
      row.className = 'standing-row';
      const label = s.status === 'winner' ? 'Juara' : s.status === 'finalist' ? 'Finalis' : 'Eliminasi';
      row.innerHTML = `<span><span class="mono">#${s.rank}</span> ${s.nickname}${s.isBot ? ' · Bot' : ''}</span><span>${label}</span>`;
      listEl.appendChild(row);
    }

    const spots = [
      { x: 0, y: 1.9 },
      { x: -2.4, y: 1.2 },
      { x: 2.4, y: 0.85 },
    ];
    for (let i = 0; i < Math.min(3, data.standings.length); i++) {
      const entry = data.standings[i];
      const rig = await createCharacterRig(entry.customization, entry.nickname);
      if (rig.labelSprite) rig.labelSprite.visible = this.settings.showNameplates;
      rig.root.position.set(spots[i].x, spots[i].y, 0);
      rig.root.rotation.y = 0;
      this.sceneManager.worldGroup.add(rig.root);
      this.podiumRigs.push(rig);
    }

    this.showScreen('podium');
  }

  private getSpectatorTarget(): RemoteActor | null {
    const candidates = Array.from(this.remoteActors.values()).filter((a) => !a.eliminated && !a.qualified);
    if (candidates.length === 0) {
      const fallback = Array.from(this.remoteActors.values()).filter((a) => !a.eliminated);
      if (fallback.length === 0) return null;
      return fallback[this.spectatorIndex % fallback.length];
    }
    return candidates[this.spectatorIndex % candidates.length];
  }

  private cycleSpectator(): void {
    this.spectatorIndex++;
    const target = this.getSpectatorTarget();
    this.hudUI.setSpectator(true, target?.info.nickname || '-');
  }

  private exitToMenu(keepSoloSave: boolean): void {
    this.clearSoloTimers();
    if (this.isSoloMode) {
      if ((keepSoloSave || !keepSoloSave) && this.isPlaying && !this.localQualified && !this.localEliminated) {
        this.persistSoloSnapshot();
      }
    } else {
      clearMultiplayerSession();
      this.network.leaveRoom();
    }
    this.roomState = null;
    this.lobbyPlazaInitialized = false;
    this.isSoloMode = false;
    this.isPlaying = false;
    this.canControl = false;
    this.isSpectating = false;
    this.startedRoundKey = '';
    this.sceneManager.setDiveBoost(false);
    this.hudUI.resetOverlays();
    this.clearGameplayWorld();
    this.showScreen('menu');
  }

  private startLoop(): void {
    let lastTime = performance.now();
    const tick = (now: number) => {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (this.settings.showFps) {
        this.fpsFrames++;
        this.fpsAccum += dt;
        if (this.fpsAccum >= 0.45) {
          const fps = Math.round(this.fpsFrames / this.fpsAccum);
          this.fpsEl.textContent = `${fps} FPS`;
          this.fpsFrames = 0;
          this.fpsAccum = 0;
        }
      }

      this.update(dt);
      this.sceneManager.render();
    };
    requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    // Menu & Wardrobe use the turntable preview rig
    if (this.currentScreen === 'menu' || this.currentScreen === 'wardrobe') {
      this.previewTrailSystem.update(dt);
      if (this.previewRig) {
        const previewingTrail =
          this.currentScreen === 'wardrobe' && this.wardrobeUI.getActiveTab() === 'trail';

        if (previewingTrail) {
          // Run in place + continuously stream the selected 3D futuristic trail cleanly behind the runner!
          this.previewRig.updateAnimation(dt, 'run', 1.12);
          this.previewTrailAccum += dt;
          if (this.previewTrailAccum >= 0.14) {
            this.previewTrailAccum = 0;
            const behindX = -Math.sin(this.previewYaw) * 0.58;
            const behindZ = -Math.cos(this.previewYaw) * 0.58;
            this.previewTrailSystem.spawn(
              new THREE.Vector3(behindX, 0.12, behindZ),
              this.wardrobeUI.getPreviewTrail(),
              false,
              this.previewYaw
            );
          }
        } else if (this.previewEmoteTimer > 0) {
          this.previewEmoteTimer = Math.max(0, this.previewEmoteTimer - dt);
          this.previewRig.updateAnimation(dt, 'win');
        } else {
          this.previewRig.updateAnimation(dt, 'idle');
          if (this.currentScreen === 'menu' && this.customization.trail !== 'dust') {
            this.previewTrailAccum += dt;
            if (this.previewTrailAccum >= 0.34) {
              this.previewTrailAccum = 0;
              this.previewTrailSystem.spawn(
                new THREE.Vector3(0, 0.1, 0),
                this.customization.trail,
                false,
                this.previewYaw
              );
            }
          }
        }

        if (this.previewSpinVel > 0.02) {
          this.previewYaw += this.previewSpinVel * dt;
          this.previewSpinVel *= Math.pow(0.08, dt);
          this.previewRig.root.rotation.y = this.previewYaw;
        } else if (!this.isDragging) {
          this.previewYaw += dt * (previewingTrail ? 0.42 : 0.28);
          this.previewRig.root.rotation.y = this.previewYaw;
        }
      }
      this.sceneManager.update(dt);
      return;
    }

    if (this.currentScreen === 'podium') {
      this.mapBuilder.updatePodiumConfetti(dt);
      this.podiumRigs.forEach((rig, idx) => {
        rig.updateAnimation(dt, idx === 0 ? 'win' : 'idle');
      });
      this.sceneManager.update(dt);
      return;
    }

    // Both 'lobby' (Playable 3D Waiting Plaza) and 'hud' (Active Match / Solo) run live 3D physics!
    const inLobbyPlaza = this.currentScreen === 'lobby';
    const mapDef = getMapDefinition(this.activeMap);

    if (inLobbyPlaza) {
      this.roundElapsed += dt;
    }

    if (!inLobbyPlaza && this.isSoloMode && this.canControl) {
      this.roundElapsed += dt;
      this.soloTimer = Math.max(0, this.soloTimer - dt);
      this.hudUI.setTimer(this.soloTimer);

      // Simulate collapsing hex tiles locally during Solo Survival practice!
      if (this.obstacles.hexTiles.size > 0) {
        const now = performance.now();
        const warningList: string[] = [];
        for (const [id, startedAt] of this.soloHexWarnings.entries()) {
          if (now - startedAt >= PHYSICS.HEX_REMOVE_DELAY_MS) {
            this.soloHexWarnings.delete(id);
            this.soloHexRemoved.add(id);
          } else {
            warningList.push(id);
          }
        }
        this.obstacles.syncHexTiles(warningList, Array.from(this.soloHexRemoved));
      }

      this.soloAutoSaveAccum += dt;
      if (this.soloAutoSaveAccum >= 0.6 && !this.localQualified && !this.localEliminated) {
        this.soloAutoSaveAccum = 0;
        this.persistSoloSnapshot();
      }

      if (this.soloTimer <= 0 && !this.localQualified && !this.localEliminated) {
        if (mapDef.kind === 'survival') {
          this.localQualified = true;
          this.canControl = false;
          clearSoloSession();
          this.awardPoints(50, 0, false);
          soundFX.qualified();
          this.hudUI.showStatusBanner('Bertahan penuh · +50 Poin', 'qualified', 2200);
        } else {
          this.localEliminated = true;
          this.canControl = false;
          clearSoloSession();
          soundFX.eliminated();
          this.hudUI.showStatusBanner('Waktu Habis', 'eliminated', 2200);
        }
        this.soloCountdownTimers.push(
          window.setTimeout(() => {
            if (this.isSoloMode) this.startSoloPractice();
          }, 2300)
        );
      }
    }

    this.obstacles.update(this.roundElapsed, dt);
    this.trailSystem.update(dt);

    let cameraTarget = this.playerController.pos;
    let cameraVel: THREE.Vector3 | undefined = this.playerController.vel;

    const canActuallyMove = inLobbyPlaza
      ? !this.isAnyModalOpen() && document.activeElement?.tagName !== 'INPUT'
      : this.canControl;

    if (this.localRig && !this.localEliminated && !this.localQualified) {
      this.playerController.touchMoveX = this.touchControls.moveX;
      this.playerController.touchMoveY = this.touchControls.moveY;

      const res = this.playerController.update(
        dt,
        this.sceneManager.cameraYaw,
        this.activeMap,
        this.obstacles,
        canActuallyMove
      );

      const isKart = mapDef.vehicleMode === 'kart';
      const speedRatio =
        Math.hypot(this.playerController.vel.x, this.playerController.vel.z) /
        (isKart ? 21.5 : PHYSICS.MOVE_SPEED);
      this.localRig.root.position.copy(this.playerController.pos);
      this.localRig.root.rotation.y = this.playerController.rotY;
      this.localRig.updateAnimation(dt, this.playerController.animState, speedRatio, this.playerController.turnRate);
      this.sceneManager.setDiveBoost(this.playerController.isDiving || this.playerController.nitroTimer > 0);

      // Update dynamic special-mode HUD & audio cues (Lampu Merah / Crush Escape / Turbo Kart GP)
      if (!inLobbyPlaza) {
        if (mapDef.redLightEnabled) {
          const ph = this.obstacles.currentRedLightPhase;
          if (ph !== this.lastRedLightPhase && this.canControl) {
            this.lastRedLightPhase = ph;
            soundFX.redLightCue(ph);
          }
          const label =
            ph === 'green'
              ? 'Lampu hijau · Lari'
              : ph === 'yellow'
                ? 'Hati-hati · Siap berhenti'
                : 'Lampu merah · Diam';
          this.hudUI.setSpecialPill(label, ph);
        } else if (this.obstacles.chaserWall) {
          const dist = Math.max(0, Math.round(this.obstacles.chaserWall.z - this.playerController.pos.z));
          this.hudUI.setSpecialPill(
            `Dinding pengejar · ${dist}m di belakang`,
            dist <= 11 ? 'wall-danger' : 'wall'
          );
        } else if (isKart) {
          const nitroText =
            this.playerController.nitroTimer > 0
              ? 'NOS aktif'
              : this.playerController.nitroCooldown <= 0
                ? 'NOS siap (Space / Shift)'
                : `NOS ${Math.ceil(this.playerController.nitroCooldown)}d`;
          this.hudUI.setSpecialPill(`${this.playerController.speedKmh} km/j · ${nitroText}`, 'kart');
        } else {
          this.hudUI.setSpecialPill(null);
        }
      }

      if (!inLobbyPlaza) {
        if (res.didJump) achievementManager.recordJump();
        if (res.didDive) achievementManager.recordDive();
        if (res.nosRefilled) {
          this.hudUI.showStatusBanner('Gerbang NOS penuh', 'qualified', 1100);
        }
        if (res.shortcutTriggered) {
          achievementManager.recordShortcut();
          this.awardPoints(20, 0, !this.isSoloMode);
          soundFX.checkpoint();
          this.hudUI.showStatusBanner('Shortcut · +20 Poin', 'qualified', 1700);
        }
        if (res.redLightCaught) {
          this.hudUI.showStatusBanner('Tertangkap bergerak', 'eliminated', 1200);
        }
        if (mapDef.kind === 'survival' && this.canControl) {
          this.survivalElapsed += dt;
          if (Math.floor(this.survivalElapsed) > Math.floor(this.survivalElapsed - dt)) {
            achievementManager.recordHexaSurvival(this.survivalElapsed);
          }
        }
      }

      if (res.touchedHexId) {
        this.pendingHexTouch = res.touchedHexId;
        if (this.isSoloMode && !this.soloHexRemoved.has(res.touchedHexId) && !this.soloHexWarnings.has(res.touchedHexId)) {
          this.soloHexWarnings.set(res.touchedHexId, performance.now());
        }
      }
      if (res.brokenGlassId) this.pendingBrokenGlassId = res.brokenGlassId;
      if (res.crushedByWall || (res.fellOut && Boolean(mapDef.chaserWall))) {
        this.pendingCrushedByWall = true;
      }
      if (res.reachedFinish) this.pendingFinish = true;
      if (res.fellOut) this.pendingFellOut = true;

      if (!inLobbyPlaza && this.isSoloMode && (res.crushedByWall || (res.fellOut && Boolean(mapDef.chaserWall)))) {
        this.localEliminated = true;
        this.canControl = false;
        clearSoloSession();
        soundFX.eliminated();
        this.hudUI.showStatusBanner('Tergilas dinding', 'eliminated', 2200);
        this.soloCountdownTimers.push(
          window.setTimeout(() => {
            if (this.isSoloMode) this.startSoloPractice();
          }, 2300)
        );
      }

      if (!inLobbyPlaza && this.isSoloMode && res.reachedFinish && mapDef.kind === 'race') {
        this.localQualified = true;
        clearSoloSession();
        this.awardPoints(50, 0, false);
        achievementManager.recordSkyDashFinish(this.roundElapsed);
        soundFX.qualified();
        this.hudUI.setCounter(1, 1, false);
        this.hudUI.showStatusBanner('Selesai · +50 Poin', 'qualified', 2200);
        this.soloCountdownTimers.push(
          window.setTimeout(() => {
            if (this.isSoloMode) this.startSoloPractice();
          }, 2300)
        );
      }

      if (!inLobbyPlaza && this.isSoloMode && res.fellOut && mapDef.kind === 'survival') {
        this.localEliminated = true;
        this.canControl = false;
        clearSoloSession();
        soundFX.eliminated();
        this.hudUI.setCounter(0, 1, true);
        this.hudUI.showStatusBanner(`Terjatuh · ${Math.floor(this.survivalElapsed)}d`, 'eliminated', 2200);
        this.soloCountdownTimers.push(
          window.setTimeout(() => {
            if (this.isSoloMode) this.startSoloPractice();
          }, 2300)
        );
      }

      const speed = Math.hypot(this.playerController.vel.x, this.playerController.vel.z);
      const isBoosting = this.playerController.isDiving || this.playerController.nitroTimer > 0;
      if ((speed > 2.2 && this.playerController.isGrounded) || isBoosting) {
        this.localTrailAccum += dt;
        const interval = isBoosting ? 0.032 : 0.085;
        if (this.localTrailAccum >= interval) {
          this.localTrailAccum = 0;
          this.trailSystem.spawn(
            this.playerController.pos,
            isKart && this.playerController.nitroTimer > 0 ? 'hyper_warp' : this.customization.trail,
            isBoosting,
            this.playerController.rotY
          );
        }
      }

      if (!this.isSoloMode && this.roomState) {
        this.netSendAccum += dt;
        if (this.netSendAccum >= 1 / TICK_RATE) {
          this.netSendAccum = 0;
          this.network.sendPlayerState({
            x: this.playerController.pos.x,
            y: this.playerController.pos.y,
            z: this.playerController.pos.z,
            vx: this.playerController.vel.x,
            vy: this.playerController.vel.y,
            vz: this.playerController.vel.z,
            rotY: this.playerController.rotY,
            animState: this.playerController.animState,
            isDiving: this.playerController.isDiving,
            checkpointIndex: this.playerController.checkpointIndex,
            reachedFinish: inLobbyPlaza ? false : this.pendingFinish,
            fellOut: inLobbyPlaza ? false : this.pendingFellOut,
            touchedHexId: inLobbyPlaza ? undefined : this.pendingHexTouch,
            brokenGlassId: inLobbyPlaza ? undefined : this.pendingBrokenGlassId,
            crushedByWall: inLobbyPlaza ? false : this.pendingCrushedByWall,
          });
          this.pendingHexTouch = undefined;
          this.pendingBrokenGlassId = undefined;
          this.pendingCrushedByWall = false;
          this.pendingFinish = false;
          this.pendingFellOut = false;
        }
      }
    }

    for (const actor of this.remoteActors.values()) {
      if (actor.eliminated) continue;
      actor.rig.root.position.lerp(actor.targetPos, Math.min(1, dt * 13));
      const prevYaw = actor.currentRotY;
      actor.currentRotY = lerpAngle(actor.currentRotY, actor.targetRotY, Math.min(1, dt * 12));
      const yawDelta = (actor.currentRotY - prevYaw) / Math.max(0.008, dt);
      actor.rig.root.rotation.y = actor.currentRotY;
      actor.rig.updateAnimation(dt, actor.animState, actor.speedRatio, THREE.MathUtils.clamp(yawDelta * 0.15, -1.5, 1.5));

      if (actor.animState === 'run' || actor.isDiving) {
        actor.trailAccum += dt;
        if (actor.trailAccum >= 0.1) {
          actor.trailAccum = 0;
          this.trailSystem.spawn(
            actor.rig.root.position,
            actor.info.customization.trail,
            actor.isDiving,
            actor.currentRotY
          );
        }
      }
    }

    if (this.isSpectating) {
      const target = this.getSpectatorTarget();
      if (target) {
        cameraTarget = target.rig.root.position;
        cameraVel = undefined;
      }
    }

    this.sceneManager.update(dt, cameraTarget, cameraVel);
  }
}

new TumbleRushApp();
