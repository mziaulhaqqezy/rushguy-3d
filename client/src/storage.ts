import {
  BACK_CATALOG,
  CHARACTER_PRESETS,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_ROUNDS_PER_MATCH,
  FACE_CATALOG,
  HAND_CATALOG,
  HAT_CATALOG,
  MAP_CATALOG_META,
  TRAIL_CATALOG,
} from '../../shared/constants';
import type { MapId, MapSelectionMode, PlayableMapId, PlayerCustomization } from '../../shared/types';

export interface PlayerWallet {
  points: number;
  crowns: number;
  unlocked: string[];
}

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ControlScheme = 'auto' | 'pc' | 'touch';
export type AvatarFrameId = 'default' | 'gold' | 'sky' | 'ember' | 'emerald';
export type AvatarType = 'outfit' | 'preset' | 'upload';
export type HomeThemeId = 'cyber' | 'urban' | 'stadium';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  showFps: boolean;
  showNameplates: boolean;
  cameraSensitivity: number;
  cameraFov: number;
  controlScheme: ControlScheme;
  round1Duration: number;
  round2Duration: number;
  roundCount: number;
  selectionMode: MapSelectionMode;
  selectedMaps: PlayableMapId[];
  soloMapId: PlayableMapId;
  enableBots: boolean;
  homeTheme: HomeThemeId;
}

export interface PlayerProfile {
  nickname: string;
  bio: string;
  title: string;
  avatarFrame: AvatarFrameId;
  avatarType: AvatarType;
  avatarPresetId: string;
  avatarUploadDataUrl: string;
}

export interface PlayerStats {
  matchesPlayed: number;
  wins: number;
  roundsQualified: number;
  totalJumps: number;
  totalDives: number;
  shortcutsUsed: number;
  wardrobeChanges: number;
  bestSkyDashSec: number | null;
  bestHexaSurvivalSec: number;
}

export interface AchievementProgressState {
  unlocked: Record<string, number>;
}

export interface SoloSessionSnapshot {
  mapId: MapId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  checkpointIndex: number;
  soloTimer: number;
  roundElapsed: number;
  savedAt: number;
}

export interface MultiplayerSession {
  roomCode: string;
  playerToken: string;
  savedAt: number;
}

function makeAvatarSvg(bg1: string, bg2: string, accent: string, detailSvg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="120" height="120" rx="24" fill="url(#g)"/><circle cx="60" cy="108" r="38" fill="${accent}"/><circle cx="60" cy="58" r="28" fill="#fde2c4"/><circle cx="49" cy="56" r="4.5" fill="#0f172a"/><circle cx="71" cy="56" r="4.5" fill="#0f172a"/><circle cx="50.5" cy="54.5" r="1.5" fill="#fff"/><circle cx="72.5" cy="54.5" r="1.5" fill="#fff"/><path d="M51 69 Q60 76 69 69" stroke="#0f172a" stroke-width="3" fill="none" stroke-linecap="round"/>${detailSvg}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SYSTEM_AVATARS: { id: string; label: string; url: string }[] = [
  {
    id: 'sky_runner',
    label: 'Pelari Langit',
    url: makeAvatarSvg('#38bdf8', '#2563eb', '#1d4ed8', `<path d="M30 44 Q60 18 90 44 Z" fill="#facc15"/><rect x="36" y="40" width="58" height="8" rx="4" fill="#0f172a"/>`),
  },
  {
    id: 'gold_king',
    label: 'Raja Mahkota',
    url: makeAvatarSvg('#fbbf24', '#ea580c', '#b91c1c', `<polygon points="36,36 42,16 52,28 60,12 68,28 78,16 84,36" fill="#fde047" stroke="#b45309" stroke-width="2"/><circle cx="60" cy="29" r="4" fill="#38bdf8"/>`),
  },
  {
    id: 'cyber_visor',
    label: 'Visor Cyber',
    url: makeAvatarSvg('#06b6d4', '#1e3a8a', '#0f172a', `<rect x="33" y="48" width="54" height="16" rx="8" fill="#0f172a"/><rect x="37" y="51" width="46" height="10" rx="5" fill="#38bdf8"/>`),
  },
  {
    id: 'ninja_spark',
    label: 'Ninja Kilat',
    url: makeAvatarSvg('#334155', '#0f172a', '#dc2626', `<rect x="30" y="34" width="60" height="11" rx="5" fill="#ef4444"/><rect x="47" y="36" width="26" height="7" rx="3" fill="#cbd5e1"/><path d="M34 62 Q60 58 86 62 L84 82 Q60 90 36 82 Z" fill="#1e293b"/>`),
  },
  {
    id: 'star_wizard',
    label: 'Penyihir',
    url: makeAvatarSvg('#6366f1', '#312e81', '#4338ca', `<ellipse cx="60" cy="36" rx="38" ry="8" fill="#312e81"/><polygon points="36,35 60,4 84,35" fill="#4f46e5"/><circle cx="60" cy="24" r="4.5" fill="#fde047"/>`),
  },
  {
    id: 'turbo_racer',
    label: 'Pembalap',
    url: makeAvatarSvg('#f97316', '#dc2626', '#f8fafc', `<path d="M28 54 A32 32 0 0 1 92 54 L92 66 L28 66 Z" fill="#f8fafc"/><rect x="55" y="22" width="10" height="24" fill="#ef4444"/><rect x="36" y="47" width="48" height="16" rx="7" fill="#0f172a"/>`),
  },
  {
    id: 'mint_bot',
    label: 'Bot Mint',
    url: makeAvatarSvg('#34d399', '#047857', '#0f172a', `<rect x="32" y="30" width="56" height="52" rx="16" fill="#6ee7b7" stroke="#065f46" stroke-width="3"/><circle cx="48" cy="54" r="6" fill="#0f172a"/><circle cx="72" cy="54" r="6" fill="#0f172a"/><rect x="46" y="68" width="28" height="5" rx="2.5" fill="#065f46"/><line x1="60" y1="30" x2="60" y2="16" stroke="#065f46" stroke-width="4"/><circle cx="60" cy="14" r="5" fill="#fde047"/>`),
  },
  {
    id: 'coral_hero',
    label: 'Juara Koral',
    url: makeAvatarSvg('#fb7185', '#e11d48', '#fbbf24', `<rect x="36" y="49" width="20" height="12" rx="4" fill="#0f172a"/><rect x="64" y="49" width="20" height="12" rx="4" fill="#0f172a"/><line x1="56" y1="54" x2="64" y2="54" stroke="#0f172a" stroke-width="3"/><path d="M35 34 Q60 18 85 34" stroke="#fde047" stroke-width="7" fill="none" stroke-linecap="round"/>`),
  },
];

export function resolveProfileAvatarUrl(profile: PlayerProfile): string | undefined {
  if (profile.avatarType === 'upload' && profile.avatarUploadDataUrl) {
    return profile.avatarUploadDataUrl;
  }
  if (profile.avatarType === 'preset') {
    const found = SYSTEM_AVATARS.find((a) => a.id === profile.avatarPresetId);
    if (found) return found.url;
  }
  return undefined;
}

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 85,
  musicVolume: 55,
  sfxVolume: 80,
  graphicsQuality: 'high',
  showFps: false,
  showNameplates: true,
  cameraSensitivity: 1.0,
  cameraFov: 56,
  controlScheme: 'auto',
  round1Duration: 150,
  round2Duration: 120,
  roundCount: DEFAULT_ROUNDS_PER_MATCH,
  selectionMode: 'random',
  selectedMaps: ['crush_escape', 'kart_gp', 'laser_ring'],
  soloMapId: 'crush_escape',
  enableBots: true,
  homeTheme: 'cyber',
};

export const DEFAULT_STATS: PlayerStats = {
  matchesPlayed: 0,
  wins: 0,
  roundsQualified: 0,
  totalJumps: 0,
  totalDives: 0,
  shortcutsUsed: 0,
  wardrobeChanges: 0,
  bestSkyDashSec: null,
  bestHexaSurvivalSec: 0,
};

export const AVATAR_FRAMES: { id: AvatarFrameId; label: string; border: string; glow: string }[] = [
  { id: 'default', label: 'Klasik', border: '#ffffff', glow: 'rgba(255,255,255,0.25)' },
  { id: 'gold', label: 'Juara Emas', border: '#facc15', glow: 'rgba(250,204,21,0.55)' },
  { id: 'sky', label: 'Langit Cerah', border: '#38bdf8', glow: 'rgba(56,189,248,0.55)' },
  { id: 'ember', label: 'Turbo Api', border: '#fb923c', glow: 'rgba(251,146,60,0.55)' },
  { id: 'emerald', label: 'Zamrud', border: '#34d399', glow: 'rgba(52,211,153,0.55)' },
];

export const PROFILE_TITLES: { id: string; label: string; requiredAchievement?: string }[] = [
  { id: 'Pemula', label: 'Pelari Baru' },
  { id: 'Sprinter', label: 'Pelari Langit', requiredAchievement: 'first_finish' },
  { id: 'ShortcutKing', label: 'Raja Shortcut', requiredAchievement: 'shortcut_master' },
  { id: 'DivePro', label: 'Ahli Dive', requiredAchievement: 'dive_pro' },
  { id: 'FashionIcon', label: 'Ikon Gaya', requiredAchievement: 'fashion_icon' },
  { id: 'Champion', label: 'Juara Podium', requiredAchievement: 'first_win' },
  { id: 'SpeedDemon', label: 'Kilat 60 Detik', requiredAchievement: 'speedrunner' },
  { id: 'HexSurvivor', label: 'Penyintas Hexa', requiredAchievement: 'hexa_survivor' },
];

const NICKNAME_KEY = 'tumble_rush_nickname_v1';
const PROFILE_KEY = 'tumble_rush_profile_v1';
const STATS_KEY = 'tumble_rush_stats_v1';
const ACHIEVEMENTS_KEY = 'tumble_rush_achievements_v1';
const CUSTOMIZATION_KEY = 'tumble_rush_customization_v1';
const SETTINGS_KEY = 'tumble_rush_settings_v1';
const WALLET_KEY = 'tumble_rush_wallet_v1';
const DAILY_BONUS_KEY = 'rushguy_daily_bonus_v1';

function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isDailyBonusClaimedToday(): boolean {
  try {
    return localStorage.getItem(DAILY_BONUS_KEY) === todayDateKey();
  } catch {
    return false;
  }
}

export function markDailyBonusClaimedToday(): void {
  try {
    localStorage.setItem(DAILY_BONUS_KEY, todayDateKey());
  } catch {
    // ignore
  }
}

export function getFreeUnlockKeys(): string[] {
  const free: string[] = [];
  for (const h of HAT_CATALOG) if (h.price === 0) free.push(`hat:${h.id}`);
  for (const f of FACE_CATALOG) if (f.price === 0) free.push(`face:${f.id}`);
  for (const h of HAND_CATALOG) if (h.price === 0) free.push(`hand:${h.id}`);
  for (const b of BACK_CATALOG) if (b.price === 0) free.push(`back:${b.id}`);
  for (const t of TRAIL_CATALOG) if (t.price === 0) free.push(`trail:${t.id}`);
  for (const p of CHARACTER_PRESETS) if (p.price === 0) free.push(`preset:${p.id}`);
  return free;
}

export function loadWallet(): PlayerWallet {
  const free = getFreeUnlockKeys();
  try {
    const raw = localStorage.getItem(WALLET_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerWallet>;
      const merged = new Set<string>([...free, ...(parsed.unlocked || [])]);
      return {
        points: Math.max(0, Math.floor(Number(parsed.points ?? 250))),
        crowns: Math.max(0, Math.floor(Number(parsed.crowns ?? 0))),
        unlocked: Array.from(merged),
      };
    }
  } catch {
    // ignore
  }
  return { points: 250, crowns: 0, unlocked: free };
}

export function saveWallet(wallet: PlayerWallet): void {
  try {
    localStorage.setItem(WALLET_KEY, JSON.stringify(wallet));
  } catch {
    // ignore
  }
}

export function isItemUnlocked(wallet: PlayerWallet, key: string): boolean {
  // All costumes (hat, face, hand, back, preset) are 100% free! Only premium trails cost Poin.
  if (!key.startsWith('trail:')) return true;
  if (key === 'trail:dust' || key === 'trail:neon_blue' || key === 'trail:stars') return true;
  return wallet.unlocked.includes(key);
}

export function isCustomizationOwned(wallet: PlayerWallet, c: PlayerCustomization): boolean {
  return isItemUnlocked(wallet, `trail:${c.trail}`);
}

// Temporary in-tab session keys (persist across pause/reload while in web, auto-cleared when tab closes!)
const SESSION_TOKEN_KEY = 'tumble_rush_session_token_v1';
const SOLO_SESSION_KEY = 'tumble_rush_temp_solo_v1';
const MP_SESSION_KEY = 'tumble_rush_temp_mp_v1';

export function getOrCreateSessionToken(): string {
  try {
    let tok = sessionStorage.getItem(SESSION_TOKEN_KEY);
    if (!tok) {
      tok = `pt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(SESSION_TOKEN_KEY, tok);
    }
    return tok;
  } catch {
    return `pt_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function saveSoloSession(snap: SoloSessionSnapshot): void {
  try {
    sessionStorage.setItem(SOLO_SESSION_KEY, JSON.stringify(snap));
  } catch {
    // ignore
  }
}

export function loadSoloSession(): SoloSessionSnapshot | null {
  try {
    const raw = sessionStorage.getItem(SOLO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SoloSessionSnapshot;
    if (typeof parsed.x !== 'number' || typeof parsed.soloTimer !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSoloSession(): void {
  try {
    sessionStorage.removeItem(SOLO_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function saveMultiplayerSession(sess: MultiplayerSession): void {
  try {
    sessionStorage.setItem(MP_SESSION_KEY, JSON.stringify(sess));
  } catch {
    // ignore
  }
}

export function loadMultiplayerSession(): MultiplayerSession | null {
  try {
    const raw = sessionStorage.getItem(MP_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MultiplayerSession;
  } catch {
    return null;
  }
}

export function clearMultiplayerSession(): void {
  try {
    sessionStorage.removeItem(MP_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function loadNickname(): string {
  try {
    const saved = localStorage.getItem(NICKNAME_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 16);
  } catch {
    // ignore
  }
  return `Runner${Math.floor(100 + Math.random() * 900)}`;
}

export function saveNickname(name: string): void {
  try {
    localStorage.setItem(NICKNAME_KEY, name.trim().slice(0, 16));
  } catch {
    // ignore
  }
}

export function loadProfile(): PlayerProfile {
  const fallbackNick = loadNickname();
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      return {
        nickname: (parsed.nickname || fallbackNick).trim().slice(0, 16) || fallbackNick,
        bio: (parsed.bio ?? 'Siap menaklukkan lintasan langit').slice(0, 48),
        title: parsed.title || 'Pelari Baru',
        avatarFrame: parsed.avatarFrame || 'default',
        avatarType: parsed.avatarType || 'preset',
        avatarPresetId: parsed.avatarPresetId || 'sky_runner',
        avatarUploadDataUrl: parsed.avatarUploadDataUrl || '',
      };
    }
  } catch {
    // ignore
  }
  return {
    nickname: fallbackNick,
    bio: 'Siap menaklukkan lintasan langit',
    title: 'Pelari Baru',
    avatarFrame: 'default',
    avatarType: 'preset',
    avatarPresetId: 'sky_runner',
    avatarUploadDataUrl: '',
  };
}

export function saveProfile(p: PlayerProfile): void {
  saveNickname(p.nickname);
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    // ignore quota errors
  }
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      return { ...DEFAULT_STATS, ...(JSON.parse(raw) as Partial<PlayerStats>) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_STATS };
}

export function saveStats(s: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

export function loadAchievementState(): AchievementProgressState {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AchievementProgressState>;
      return { unlocked: parsed.unlocked || {} };
    }
  } catch {
    // ignore
  }
  return { unlocked: {} };
}

export function saveAchievementState(state: AchievementProgressState): void {
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadCustomization(): PlayerCustomization {
  try {
    const raw = localStorage.getItem(CUSTOMIZATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerCustomization>;
      return {
        ...DEFAULT_CUSTOMIZATION,
        ...parsed,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_CUSTOMIZATION };
}

export function saveCustomization(c: PlayerCustomization): void {
  try {
    localStorage.setItem(CUSTOMIZATION_KEY, JSON.stringify(c));
  } catch {
    // ignore
  }
}

export function loadSettings(): GameSettings {
  const validIds = new Set(MAP_CATALOG_META.map((m) => m.id));
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      const merged: GameSettings = {
        ...DEFAULT_SETTINGS,
        ...parsed,
      };
      // Sanitize saved map IDs & home theme after catalog upgrades
      if (!validIds.has(merged.soloMapId)) merged.soloMapId = DEFAULT_SETTINGS.soloMapId;
      const cleanSelected = (merged.selectedMaps || []).filter((id) => validIds.has(id));
      merged.selectedMaps = cleanSelected.length > 0 ? cleanSelected : [...DEFAULT_SETTINGS.selectedMaps];
      if (!['cyber', 'urban', 'stadium'].includes(merged.homeTheme)) {
        merged.homeTheme = 'cyber';
      }
      return merged;
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}
