import {
  loadAchievementState,
  loadStats,
  saveAchievementState,
  saveStats,
  type AchievementProgressState,
  type PlayerStats,
} from './storage';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardTitle: string;
  icon: 'flag' | 'bolt' | 'feather' | 'route' | 'shirt' | 'trophy' | 'timer' | 'shield';
  target: number;
  getProgress: (stats: PlayerStats) => number;
  formatProgress: (stats: PlayerStats) => string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_finish',
    title: 'Langkah Pertama',
    description: 'Capai garis finis Sky Dash minimal 1 kali',
    rewardTitle: 'Pelari Langit',
    icon: 'flag',
    target: 1,
    getProgress: (s) => Math.min(1, s.roundsQualified),
    formatProgress: (s) => `${Math.min(1, s.roundsQualified)} / 1`,
  },
  {
    id: 'shortcut_master',
    title: 'Penakluk Shortcut',
    description: 'Berhasil melewati jalur shortcut lalu lintas berisiko',
    rewardTitle: 'Raja Shortcut',
    icon: 'route',
    target: 1,
    getProgress: (s) => Math.min(1, s.shortcutsUsed),
    formatProgress: (s) => `${Math.min(1, s.shortcutsUsed)} / 1`,
  },
  {
    id: 'dive_pro',
    title: 'Ahli Dive',
    description: 'Lakukan aksi Dive sebanyak 15 kali di arena',
    rewardTitle: 'Ahli Dive',
    icon: 'bolt',
    target: 15,
    getProgress: (s) => Math.min(15, s.totalDives),
    formatProgress: (s) => `${Math.min(15, s.totalDives)} / 15`,
  },
  {
    id: 'sky_jumper',
    title: 'Pelompat Ulung',
    description: 'Lompat sebanyak 50 kali di seluruh arena',
    rewardTitle: 'Pelompat Ulung',
    icon: 'feather',
    target: 50,
    getProgress: (s) => Math.min(50, s.totalJumps),
    formatProgress: (s) => `${Math.min(50, s.totalJumps)} / 50`,
  },
  {
    id: 'fashion_icon',
    title: 'Ikon Fashion',
    description: 'Ubah tampilan karakter di Wardrobe 5 kali',
    rewardTitle: 'Ikon Gaya',
    icon: 'shirt',
    target: 5,
    getProgress: (s) => Math.min(5, s.wardrobeChanges),
    formatProgress: (s) => `${Math.min(5, s.wardrobeChanges)} / 5`,
  },
  {
    id: 'speedrunner',
    title: 'Pelari Kilat',
    description: 'Selesaikan Sky Dash (245m) di bawah 65 detik',
    rewardTitle: 'Kilat 60 Detik',
    icon: 'timer',
    target: 1,
    getProgress: (s) => (s.bestSkyDashSec !== null && s.bestSkyDashSec <= 65 ? 1 : 0),
    formatProgress: (s) =>
      s.bestSkyDashSec !== null ? `Rekor ${s.bestSkyDashSec.toFixed(1)}d` : 'Belum finis',
  },
  {
    id: 'hexa_survivor',
    title: 'Penyintas Hexa',
    description: 'Bertahan di menara Hexa Drop selama 30 detik',
    rewardTitle: 'Penyintas Hexa',
    icon: 'shield',
    target: 30,
    getProgress: (s) => Math.min(30, Math.floor(s.bestHexaSurvivalSec)),
    formatProgress: (s) => `${Math.min(30, Math.floor(s.bestHexaSurvivalSec))} / 30d`,
  },
  {
    id: 'first_win',
    title: 'Juara Podium',
    description: 'Menangkan 1 match multiplayer sebagai juara #1',
    rewardTitle: 'Juara Podium',
    icon: 'trophy',
    target: 1,
    getProgress: (s) => Math.min(1, s.wins),
    formatProgress: (s) => `${Math.min(1, s.wins)} / 1`,
  },
];

export class AchievementManager {
  public stats: PlayerStats;
  public state: AchievementProgressState;
  private onUnlockCallbacks: ((ach: AchievementDef) => void)[] = [];

  constructor() {
    this.stats = loadStats();
    this.state = loadAchievementState();
    this.evaluate(false);
  }

  public onUnlock(cb: (ach: AchievementDef) => void): void {
    this.onUnlockCallbacks.push(cb);
  }

  public isUnlocked(id: string): boolean {
    return Boolean(this.state.unlocked[id]);
  }

  public getUnlockedCount(): number {
    return ACHIEVEMENTS.filter((a) => this.isUnlocked(a.id)).length;
  }

  public recordJump(): void {
    this.stats.totalJumps++;
    this.commit();
  }

  public recordDive(): void {
    this.stats.totalDives++;
    this.commit();
  }

  public recordShortcut(): void {
    this.stats.shortcutsUsed++;
    this.commit();
  }

  public recordWardrobeChange(): void {
    this.stats.wardrobeChanges++;
    this.commit();
  }

  public recordMatchStart(): void {
    this.stats.matchesPlayed++;
    this.commit();
  }

  public recordSkyDashFinish(elapsedSec: number): void {
    this.stats.roundsQualified++;
    if (this.stats.bestSkyDashSec === null || elapsedSec < this.stats.bestSkyDashSec) {
      this.stats.bestSkyDashSec = elapsedSec;
    }
    this.commit();
  }

  public recordHexaSurvival(sec: number): void {
    if (sec > this.stats.bestHexaSurvivalSec) {
      this.stats.bestHexaSurvivalSec = sec;
      this.commit();
    }
  }

  public recordWin(): void {
    this.stats.wins++;
    this.commit();
  }

  private commit(): void {
    saveStats(this.stats);
    this.evaluate(true);
  }

  private evaluate(notify: boolean): void {
    let changed = false;
    for (const ach of ACHIEVEMENTS) {
      if (this.state.unlocked[ach.id]) continue;
      if (ach.getProgress(this.stats) >= ach.target) {
        this.state.unlocked[ach.id] = Date.now();
        changed = true;
        if (notify) {
          this.onUnlockCallbacks.forEach((cb) => cb(ach));
        }
      }
    }
    if (changed) {
      saveAchievementState(this.state);
    }
  }
}

export const achievementManager = new AchievementManager();
