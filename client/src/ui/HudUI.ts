import { MAP_CATALOG_META } from '../../../shared/constants';
import type { MapId } from '../../../shared/types';
import { soundFX } from '../audio';

const ICON_VOLUME_ON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const ICON_VOLUME_OFF = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>`;

export interface ArenaMetadata {
  name: string;
  kind: 'race' | 'survival' | 'lobby';
  modeLabel: string;
  description: string;
  accentColor: string;
}

export function getArenaMeta(mapId: MapId): ArenaMetadata {
  if (mapId === 'lobby_plaza') {
    return {
      name: 'Lobby Plaza',
      kind: 'lobby',
      modeLabel: 'Ruang Tunggu Interaktif',
      description: 'Berlari, melompat, dan gunakan Emote 1–6 sambil menunggu match dimulai',
      accentColor: '#3b82f6',
    };
  }
  const found = MAP_CATALOG_META.find((m) => m.id === mapId) || MAP_CATALOG_META[0];
  return {
    name: found.name,
    kind: found.kind,
    modeLabel: `${found.kind === 'race' ? 'Balapan' : 'Survival'} · ${found.lengthLabel}`,
    description: found.tagline,
    accentColor: found.accentColor,
  };
}

export class HudUI {
  private roundTitleEl = document.getElementById('hud-round-title')!;
  private roundSubEl = document.getElementById('hud-round-sub')!;
  private timerEl = document.getElementById('hud-timer')!;
  private counterLabelEl = document.getElementById('hud-counter-label')!;
  private counterValEl = document.getElementById('hud-counter-value')!;
  private pingEl = document.getElementById('hud-ping')!;
  private countdownEl = document.getElementById('hud-countdown')!;
  private statusBannerEl = document.getElementById('hud-status-banner')!;
  private arenaBannerEl = document.getElementById('hud-arena-banner')!;
  private arenaKickerEl = document.getElementById('arena-banner-kicker')!;
  private arenaNameEl = document.getElementById('arena-banner-name')!;
  private arenaDescEl = document.getElementById('arena-banner-desc')!;
  private spectatorBarEl = document.getElementById('hud-spectator-bar')!;
  private spectatorTargetEl = document.getElementById('spectator-target-name')!;
  private specialPillEl = document.getElementById('hud-special-pill')!;
  private muteBtn = document.getElementById('btn-hud-mute')!;

  private bannerTimeout: number | null = null;
  private countdownTimeout: number | null = null;
  private arenaTimeout: number | null = null;

  constructor(callbacks: { onExit: () => void; onNextSpectator: () => void }) {
    this.muteBtn.innerHTML = ICON_VOLUME_ON;

    document.getElementById('btn-hud-exit')!.addEventListener('click', () => {
      soundFX.click();
      callbacks.onExit();
    });

    document.getElementById('btn-spectator-next')!.addEventListener('click', () => {
      soundFX.click();
      callbacks.onNextSpectator();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = soundFX.toggleMute();
      this.muteBtn.innerHTML = muted ? ICON_VOLUME_OFF : ICON_VOLUME_ON;
    });
  }

  public setRoundInfo(
    roundNumber: number,
    mapId: MapId,
    totalRounds = 1,
    isFinalRound = false,
    isSolo = false
  ): void {
    const meta = getArenaMeta(mapId);
    if (isSolo) {
      this.roundTitleEl.textContent = `Latihan · ${meta.name}`;
    } else if (isFinalRound && totalRounds > 1) {
      this.roundTitleEl.textContent = `Final (${roundNumber}/${totalRounds}) · ${meta.name}`;
    } else {
      this.roundTitleEl.textContent = `Ronde ${roundNumber}/${totalRounds} · ${meta.name}`;
    }
    this.roundSubEl.textContent =
      meta.kind === 'race'
        ? 'Capai garis finis sebelum waktu habis'
        : 'Bertahan di arena dan jangan terjatuh';
    this.counterLabelEl.textContent = meta.kind === 'race' ? 'Lolos' : 'Tersisa';
  }

  public showArenaIntro(
    roundNumber: number,
    mapId: MapId,
    isSolo = false,
    durationMs = 2900,
    totalRounds = 1,
    isFinalRound = false
  ): void {
    if (this.arenaTimeout) {
      window.clearTimeout(this.arenaTimeout);
      this.arenaTimeout = null;
    }
    const meta = getArenaMeta(mapId);
    const prefix = isSolo
      ? 'Latihan Solo'
      : isFinalRound && totalRounds > 1
        ? `Ronde Final (${roundNumber}/${totalRounds})`
        : `Ronde ${roundNumber}/${totalRounds}`;
    this.arenaKickerEl.textContent = `${prefix} · ${meta.modeLabel}`;
    this.arenaNameEl.textContent = meta.name;
    this.arenaDescEl.textContent = meta.description;
    this.arenaBannerEl.classList.remove('hidden');

    this.arenaBannerEl.style.animation = 'none';
    void this.arenaBannerEl.offsetWidth;
    this.arenaBannerEl.style.animation = '';
    const barSpan = this.arenaBannerEl.querySelector<HTMLElement>('.arena-banner-bar span');
    if (barSpan) {
      barSpan.style.animation = 'none';
      void barSpan.offsetWidth;
      barSpan.style.animation = `arenaBarShrink ${durationMs}ms linear forwards`;
    }

    soundFX.arenaReveal();

    this.arenaTimeout = window.setTimeout(() => {
      this.arenaBannerEl.classList.add('hidden');
      this.arenaTimeout = null;
    }, durationMs);
  }

  public hideArenaIntro(): void {
    if (this.arenaTimeout) {
      window.clearTimeout(this.arenaTimeout);
      this.arenaTimeout = null;
    }
    this.arenaBannerEl.classList.add('hidden');
  }

  public setTimer(seconds: number): void {
    const s = Math.max(0, Math.ceil(seconds));
    const min = Math.floor(s / 60);
    const sec = s % 60;
    this.timerEl.textContent = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    this.timerEl.classList.toggle('urgent', s > 0 && s <= 10);
  }

  public setCounter(current: number, target: number, isSurvival: boolean): void {
    this.counterValEl.textContent = isSurvival ? `${current}` : `${current} / ${target}`;
  }

  public setPing(ms: number): void {
    this.pingEl.textContent = ms >= 0 ? `${ms} ms` : 'Solo';
  }

  public showCountdown(text: string | null, autoHideMs?: number): void {
    if (this.countdownTimeout) {
      window.clearTimeout(this.countdownTimeout);
      this.countdownTimeout = null;
    }
    if (!text) {
      this.countdownEl.classList.add('hidden');
      return;
    }
    this.countdownEl.textContent = text;
    this.countdownEl.classList.remove('hidden');
    this.countdownEl.style.animation = 'none';
    void this.countdownEl.offsetWidth;
    this.countdownEl.style.animation = '';
    if (autoHideMs && autoHideMs > 0) {
      this.countdownTimeout = window.setTimeout(() => {
        this.countdownEl.classList.add('hidden');
        this.countdownTimeout = null;
      }, autoHideMs);
    }
  }

  public showStatusBanner(text: string, variant: 'qualified' | 'eliminated' | 'info', durationMs = 2400): void {
    if (this.bannerTimeout) window.clearTimeout(this.bannerTimeout);
    this.statusBannerEl.textContent = text;
    this.statusBannerEl.className = `hud-status-banner ${variant}`;
    this.statusBannerEl.classList.remove('hidden');
    this.bannerTimeout = window.setTimeout(() => {
      this.statusBannerEl.classList.add('hidden');
    }, durationMs);
  }

  public setSpectator(active: boolean, targetName = ''): void {
    this.spectatorBarEl.classList.toggle('hidden', !active);
    if (active) this.spectatorTargetEl.textContent = targetName || '-';
  }

  public setSpecialPill(
    text: string | null,
    variant: 'green' | 'yellow' | 'red' | 'wall' | 'wall-danger' | 'kart' = 'kart'
  ): void {
    if (!text) {
      this.specialPillEl.classList.add('hidden');
      return;
    }
    this.specialPillEl.textContent = text;
    this.specialPillEl.className = `hud-special-pill mode-${variant}`;
  }

  public resetOverlays(): void {
    this.showCountdown(null);
    this.hideArenaIntro();
    this.statusBannerEl.classList.add('hidden');
    this.setSpecialPill(null);
    this.setSpectator(false);
  }
}
