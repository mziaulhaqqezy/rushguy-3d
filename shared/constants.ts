import type {
  BackType,
  EmoteType,
  FaceType,
  HandType,
  HatType,
  ItemRarity,
  PlayableMapId,
  PlayerCustomization,
  TrailType,
} from './types';

export const SERVER_PORT = 3001;
export const TICK_RATE = 20; // Hz
export const MAX_PLAYERS_PER_ROOM = 12;
export const MIN_PLAYERS_WITH_BOTS = 10;
export const QUICK_PLAY_WAIT_SECONDS = 10;
export const COUNTDOWN_SECONDS = 3;
export const ROUND1_DURATION = 150;
export const ROUND2_DURATION = 120;
export const MIN_ROUND_DURATION = 45;
export const MAX_ROUND_DURATION = 240;
export const MIN_ROUNDS_PER_MATCH = 1;
export const MAX_ROUNDS_PER_MATCH = 5;
export const DEFAULT_ROUNDS_PER_MATCH = 3;
export const INTERMISSION_SECONDS = 4;

export interface MapSummaryMeta {
  id: PlayableMapId;
  name: string;
  kind: 'race' | 'survival';
  lengthLabel: string;
  difficulty: 'Sedang' | 'Menantang' | 'Ekstrem';
  tagline: string;
  accentColor: string;
}

export const MAP_CATALOG_META: MapSummaryMeta[] = [
  {
    id: 'crush_escape',
    name: 'Crush Escape',
    kind: 'race',
    lengthLabel: '270m · Kejaran & Tembok',
    difficulty: 'Ekstrem',
    tagline: 'Dinding raksasa mengejar dari belakang sementara tembok-tembok blok meluncur menghantam ke arahmu dari depan!',
    accentColor: '#ef4444',
  },
  {
    id: 'kart_gp',
    name: 'Turbo Kart GP',
    kind: 'race',
    lengthLabel: '360m · Balap Mobil',
    difficulty: 'Menantang',
    tagline: 'Balapan mobil 3D murni (Belok + NOS tanpa lompat!) di sirkuit stadion senja penuh gerbang NOS & tikungan!',
    accentColor: '#f97316',
  },
  {
    id: 'sky_parkour',
    name: 'Tower Parkour',
    kind: 'race',
    lengthLabel: '260m · Obby Langit',
    difficulty: 'Menantang',
    tagline: 'Parkour menanjak penuh Trampoline, Platform Hilang-Muncul, Ayunan Palu Pendulum, & Lift!',
    accentColor: '#06b6d4',
  },
  {
    id: 'red_light',
    name: 'Lampu Merah',
    kind: 'race',
    lengthLabel: '185m · Stop & Dash',
    difficulty: 'Menantang',
    tagline: 'Lari kencang saat Lampu Hijau, langsung DIAM saat Merah! Bergerak saat Merah bakal terpental balik!',
    accentColor: '#dc2626',
  },
  {
    id: 'glass_bridge',
    name: 'Jembatan Kaca',
    kind: 'race',
    lengthLabel: '205m · 12 Panel Kaca',
    difficulty: 'Ekstrem',
    tagline: 'Pilih panel kaca kiri atau kanan — 1 kokoh, 1 langsung pecah! Dipadu trampoline & palu ayun!',
    accentColor: '#38bdf8',
  },
  {
    id: 'laser_highway',
    name: 'Neon Highway',
    kind: 'race',
    lengthLabel: '265m · Tol 6 Jalur',
    difficulty: 'Menantang',
    tagline: 'Seberangi 3 ruas jalan tol langit penuh mobil & bus ngebut plus 2 jalur layang shortcut!',
    accentColor: '#8b5cf6',
  },
  {
    id: 'sky_dash',
    name: 'Sky Dash',
    kind: 'race',
    lengthLabel: '245m · 3 Shortcut',
    difficulty: 'Sedang',
    tagline: 'Lintasan klasik lengkap dengan conveyor, ayunan palu, bumper, palang putar, & 3 shortcut emas!',
    accentColor: '#3b82f6',
  },
  {
    id: 'block_dash',
    name: 'Block Dash',
    kind: 'survival',
    lengthLabel: 'Gelombang Blok',
    difficulty: 'Ekstrem',
    tagline: 'Hindari gelombang dinding blok berpola yang makin lama makin cepat — cari celah & lompat!',
    accentColor: '#ec4899',
  },
  {
    id: 'laser_ring',
    name: 'Laser Dash',
    kind: 'survival',
    lengthLabel: '4 Sinar Laser',
    difficulty: 'Ekstrem',
    tagline: 'Bertahan dari sinar laser neon menyapu & berputar — lompati laser rendah dan pakai trampoline sudut!',
    accentColor: '#f59e0b',
  },
  {
    id: 'hexa_drop',
    name: 'Hexa Drop',
    kind: 'survival',
    lengthLabel: '4 Lantai · 244 Ubin',
    difficulty: 'Sedang',
    tagline: 'Menara 4 lantai ubin heksagon yang langsung runtuh setelah diinjak — bertahan jadi pemenang!',
    accentColor: '#10b981',
  },
];

export const EMOTE_CATALOG: {
  id: EmoteType;
  key: string;
  label: string;
  bubbleText: string;
  color: string;
}[] = [
  { id: 'wave', key: '1', label: 'Sapa', bubbleText: 'HALO!', color: '#38bdf8' },
  { id: 'taunt', key: '2', label: 'Ejek', bubbleText: 'HAHA!', color: '#ff6b00' },
  { id: 'dance', key: '3', label: 'Joget', bubbleText: 'JOGET!', color: '#a855f7' },
  { id: 'flex', key: '4', label: 'Pamer', bubbleText: 'GG!', color: '#facc15' },
  { id: 'cry', key: '5', label: 'Nangis', bubbleText: 'HUHU', color: '#60a5fa' },
  { id: 'clap', key: '6', label: 'Apresiasi', bubbleText: 'KEREN!', color: '#10b981' },
];

export const PHYSICS = {
  GRAVITY: -28,
  MOVE_SPEED: 10.5,
  AIR_CONTROL: 0.65,
  JUMP_VELOCITY: 12.2,
  DIVE_FORWARD_SPEED: 16.5,
  DIVE_UP_VELOCITY: 5.2,
  DIVE_DURATION: 0.55,
  DIVE_COOLDOWN: 0.9,
  PLAYER_RADIUS: 0.55,
  PLAYER_HEIGHT: 1.55,
  KNOCKBACK_FORCE: 11.5,
  KNOCKBACK_UP: 5.5,
  RESPAWN_DELAY_MS: 800,
  FALL_Y_THRESHOLD: -18,
  HEX_WARN_DURATION_MS: 350,
  HEX_REMOVE_DELAY_MS: 600,
};

export const BODY_COLORS: { name: string; hex: string }[] = [
  { name: 'Cobalt', hex: '#2563EB' },
  { name: 'Crimson', hex: '#EF4444' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Coral', hex: '#F97316' },
  { name: 'Violet', hex: '#8B5CF6' },
  { name: 'Rose', hex: '#EC4899' },
  { name: 'Cyan', hex: '#06B6D4' },
  { name: 'Lime', hex: '#84CC16' },
  { name: 'Slate', hex: '#334155' },
  { name: 'Snow', hex: '#F8FAFC' },
  { name: 'Gold', hex: '#EAB308' },
  { name: 'Teal', hex: '#14B8A6' },
  { name: 'Indigo', hex: '#4F46E5' },
];

export const ACCENT_COLORS: { name: string; hex: string }[] = [
  { name: 'Midnight', hex: '#0F172A' },
  { name: 'Cloud', hex: '#F1F5F9' },
  { name: 'Sunburst', hex: '#FACC15' },
  { name: 'Ruby', hex: '#DC2626' },
  { name: 'Sky', hex: '#38BDF8' },
  { name: 'Mint', hex: '#34D399' },
  { name: 'Tangerine', hex: '#FB923C' },
  { name: 'Berry', hex: '#DB2777' },
  { name: 'Lavender', hex: '#A78BFA' },
  { name: 'Forest', hex: '#15803D' },
  { name: 'Bronze', hex: '#B45309' },
  { name: 'Charcoal', hex: '#374151' },
];

export const SKIN_COLORS: { name: string; hex: string }[] = [
  { name: 'Peach', hex: '#FCD5B5' },
  { name: 'Warm Sand', hex: '#E8B892' },
  { name: 'Caramel', hex: '#C68642' },
  { name: 'Espresso', hex: '#8D5524' },
  { name: 'Sky Bot', hex: '#7DD3FC' },
  { name: 'Mint Alien', hex: '#6EE7B7' },
  { name: 'Chrome', hex: '#CBD5E1' },
  { name: 'Golden', hex: '#FDE047' },
];

export interface CosmeticCatalogItem<T extends string> {
  id: T;
  label: string;
  price: number;
  rarity: ItemRarity;
}

export const HAT_CATALOG: CosmeticCatalogItem<HatType>[] = [
  { id: 'none', label: 'Tanpa Topi', price: 0, rarity: 'common' },
  { id: 'cap', label: 'Topi Baseball', price: 0, rarity: 'common' },
  { id: 'bandana', label: 'Bandana', price: 0, rarity: 'common' },
  { id: 'helmet', label: 'Helm Balap', price: 0, rarity: 'common' },
  { id: 'cat_ears', label: 'Telinga Kucing', price: 0, rarity: 'rare' },
  { id: 'frog_hat', label: 'Topi Kodok', price: 0, rarity: 'rare' },
  { id: 'bunny_ears', label: 'Telinga Kelinci', price: 0, rarity: 'rare' },
  { id: 'panda_hat', label: 'Topi Panda', price: 0, rarity: 'rare' },
  { id: 'dino_hood', label: 'Tudung Dino', price: 0, rarity: 'rare' },
  { id: 'shark_hood', label: 'Tudung Hiu', price: 0, rarity: 'rare' },
  { id: 'wizard', label: 'Topi Penyihir', price: 0, rarity: 'rare' },
  { id: 'astro_helm', label: 'Helm Astronot', price: 0, rarity: 'epic' },
  { id: 'crown', label: 'Mahkota Raja', price: 0, rarity: 'epic' },
  { id: 'cap_helm', label: 'Helm Kapten', price: 0, rarity: 'epic' },
  { id: 'spidey_mask', label: 'Topeng Laba-Laba', price: 0, rarity: 'epic' },
  { id: 'samurai_helm', label: 'Helm Samurai', price: 0, rarity: 'epic' },
  { id: 'panther_helm', label: 'Helm Macan Hitam', price: 0, rarity: 'epic' },
  { id: 'thor_helm', label: 'Helm Dewa Petir', price: 0, rarity: 'epic' },
  { id: 'loki_horns', label: 'Tanduk Emas', price: 0, rarity: 'legendary' },
  { id: 'doom_hood', label: 'Tudung Dr. Doom', price: 0, rarity: 'legendary' },
  { id: 'iron_helm', label: 'Helm Iron Armor', price: 0, rarity: 'legendary' },
  { id: 'titan_helm', label: 'Helm Titan Emas', price: 0, rarity: 'legendary' },
];

export const FACE_CATALOG: CosmeticCatalogItem<FaceType>[] = [
  { id: 'none', label: 'Polos', price: 0, rarity: 'common' },
  { id: 'sunglasses', label: 'Kacamata Hitam', price: 0, rarity: 'common' },
  { id: 'round_glasses', label: 'Kacamata Bulat', price: 0, rarity: 'common' },
  { id: 'mask', label: 'Masker Ninja', price: 0, rarity: 'common' },
  { id: 'cat_whiskers', label: 'Kumis Kucing', price: 0, rarity: 'rare' },
  { id: 'star_shades', label: 'Kacamata Bintang', price: 0, rarity: 'rare' },
  { id: 'hero_domino', label: 'Topeng Domino', price: 0, rarity: 'rare' },
  { id: 'visor', label: 'Visor Futuristik', price: 0, rarity: 'rare' },
  { id: 'scar_mask', label: 'Topeng Merah-Hitam', price: 0, rarity: 'epic' },
  { id: 'knight_visor', label: 'Visor Ksatria', price: 0, rarity: 'epic' },
  { id: 'cyber_eye', label: 'Visor Laser', price: 0, rarity: 'epic' },
  { id: 'doom_mask', label: 'Topeng Baja Doom', price: 0, rarity: 'legendary' },
  { id: 'iron_plate', label: 'Pelat Arc Emas', price: 0, rarity: 'legendary' },
];

export const HAND_CATALOG: CosmeticCatalogItem<HandType>[] = [
  { id: 'none', label: 'Kosong', price: 0, rarity: 'common' },
  { id: 'toy_hammer', label: 'Palu Mainan', price: 0, rarity: 'common' },
  { id: 'lollipop', label: 'Lolipop Besar', price: 0, rarity: 'rare' },
  { id: 'magic_wand', label: 'Tongkat Bintang', price: 0, rarity: 'rare' },
  { id: 'katana_hand', label: 'Katana Baja', price: 0, rarity: 'epic' },
  { id: 'doom_orb', label: 'Bola Sihir Doom', price: 0, rarity: 'epic' },
  { id: 'repulsor_gauntlet', label: 'Sarung Arc', price: 0, rarity: 'epic' },
  { id: 'vibranium_shield', label: 'Perisai Tangan', price: 0, rarity: 'epic' },
  { id: 'mjolnir', label: 'Palu Petir', price: 0, rarity: 'legendary' },
  { id: 'storm_axe', label: 'Kapak Badai', price: 0, rarity: 'legendary' },
  { id: 'plasma_blade', label: 'Pedang Plasma', price: 0, rarity: 'legendary' },
  { id: 'golden_trophy', label: 'Piala Juara', price: 0, rarity: 'legendary' },
];

export const BACK_CATALOG: CosmeticCatalogItem<BackType>[] = [
  { id: 'none', label: 'Polos', price: 0, rarity: 'common' },
  { id: 'backpack', label: 'Ransel', price: 0, rarity: 'common' },
  { id: 'jetpack', label: 'Jetpack Mini', price: 0, rarity: 'common' },
  { id: 'cape', label: 'Jubah Klasik', price: 0, rarity: 'rare' },
  { id: 'wings', label: 'Sayap Kecil', price: 0, rarity: 'rare' },
  { id: 'dino_tail', label: 'Ekor Dino', price: 0, rarity: 'rare' },
  { id: 'angel_wings', label: 'Sayap Malaikat', price: 0, rarity: 'epic' },
  { id: 'dual_katanas', label: 'Pedang Kembar', price: 0, rarity: 'epic' },
  { id: 'hero_shield', label: 'Perisai Bintang', price: 0, rarity: 'epic' },
  { id: 'shoulder_cannon', label: 'Meriam Bahu', price: 0, rarity: 'epic' },
  { id: 'thunder_hammer', label: 'Palu Punggung', price: 0, rarity: 'epic' },
  { id: 'doom_cape', label: 'Jubah Dr. Doom', price: 0, rarity: 'legendary' },
  { id: 'spidey_legs', label: '4 Lengan Laba-Laba', price: 0, rarity: 'legendary' },
  { id: 'arc_pack', label: 'Reaktor Arc Jet', price: 0, rarity: 'legendary' },
  { id: 'dragon_wings', label: 'Sayap Naga', price: 0, rarity: 'legendary' },
];

export interface TrailCatalogItem {
  id: TrailType;
  label: string;
  effectHint: string;
  swatch: string;
  price: number;
  rarity: ItemRarity;
}

export const TRAIL_CATALOG: TrailCatalogItem[] = [
  { id: 'dust', label: 'Debu Lintasan', effectHint: 'Asap putih ringan', swatch: '#E2E8F0', price: 0, rarity: 'common' },
  { id: 'neon_blue', label: 'Garis Cyan', effectHint: 'Partikel biru neon', swatch: '#38BDF8', price: 0, rarity: 'common' },
  { id: 'stars', label: 'Bintang Emas', effectHint: 'Kristal bintang berputar', swatch: '#FACC15', price: 0, rarity: 'common' },
  { id: 'sakura_cute', label: 'Kelopak Sakura', effectHint: 'Kelopak bunga & kilau', swatch: 'linear-gradient(135deg,#fbcfe8,#ec4899)', price: 120, rarity: 'rare' },
  { id: 'rainbow', label: 'Spektrum Pelangi', effectHint: 'Prisma warna penuh', swatch: 'linear-gradient(135deg,#ef4444,#f59e0b,#10b981,#3b82f6,#a855f7)', price: 160, rarity: 'rare' },
  { id: 'cyber_grid', label: 'Matriks Siber', effectHint: 'Kubus data holografik', swatch: 'linear-gradient(135deg,#22d3ee,#10b981)', price: 220, rarity: 'rare' },
  { id: 'plasma_rings', label: 'Cincin Plasma', effectHint: 'Gelombang cincin energi', swatch: 'linear-gradient(135deg,#38bdf8,#6366f1)', price: 280, rarity: 'rare' },
  { id: 'repulsor_fire', label: 'Jet Repulsor', effectHint: 'Semburan api reaktor', swatch: 'linear-gradient(135deg,#facc15,#f97316,#ef4444)', price: 340, rarity: 'epic' },
  { id: 'doom_magic', label: 'Rune Zamrud', effectHint: 'Cincin rune sihir hijau', swatch: 'linear-gradient(135deg,#4ade80,#15803d)', price: 380, rarity: 'epic' },
  { id: 'lightning', label: 'Busur Petir', effectHint: 'Kilatan listrik biru-putih', swatch: 'linear-gradient(135deg,#e0f2fe,#38bdf8,#1d4ed8)', price: 420, rarity: 'epic' },
  { id: 'holo_hex', label: 'Perisai Heksagon', effectHint: 'Ubin heksa futuristik', swatch: 'linear-gradient(135deg,#06b6d4,#a855f7)', price: 480, rarity: 'epic' },
  { id: 'quantum_orbit', label: 'Orbit Kuantum', effectHint: 'Cincin atom & elektron', swatch: 'linear-gradient(135deg,#22d3ee,#818cf8,#f472b6)', price: 560, rarity: 'epic' },
  { id: 'hyper_warp', label: 'Kecepatan Warp', effectHint: 'Sinar laser hiperspace', swatch: 'linear-gradient(135deg,#00f5ff,#2563eb,#ec4899)', price: 680, rarity: 'legendary' },
  { id: 'solar_flare', label: 'Suar Matahari', effectHint: 'Korona surya & plasma', swatch: 'linear-gradient(135deg,#fef08a,#f59e0b,#dc2626)', price: 780, rarity: 'legendary' },
  { id: 'void_rift', label: 'Retakan Dimensi', effectHint: 'Vorteks gravitasi ungu', swatch: 'linear-gradient(135deg,#c084fc,#6d28d9,#0f172a)', price: 920, rarity: 'mythic' },
  { id: 'chrono_nova', label: 'Nova Krono', effectHint: 'Cincin astrolab & supernova', swatch: 'linear-gradient(135deg,#fde047,#22d3ee,#c084fc)', price: 1200, rarity: 'mythic' },
];

export interface CharacterPresetDef {
  id: string;
  name: string;
  price: number;
  rarity: ItemRarity;
  customization: PlayerCustomization;
}

export const CHARACTER_PRESETS: CharacterPresetDef[] = [
  {
    id: 'starter_runner',
    name: 'Pelari Dasar',
    price: 0,
    rarity: 'common',
    customization: {
      bodyColor: '#2563EB',
      accentColor: '#FACC15',
      skinColor: '#FCD5B5',
      hat: 'cap',
      face: 'sunglasses',
      hand: 'toy_hammer',
      back: 'jetpack',
      trail: 'neon_blue',
    },
  },
  {
    id: 'cute_dino',
    name: 'Dino Hijau',
    price: 0,
    rarity: 'rare',
    customization: {
      bodyColor: '#10B981',
      accentColor: '#FACC15',
      skinColor: '#6EE7B7',
      hat: 'dino_hood',
      face: 'none',
      hand: 'lollipop',
      back: 'dino_tail',
      trail: 'stars',
    },
  },
  {
    id: 'cute_kitty',
    name: 'Kucing Pink',
    price: 0,
    rarity: 'rare',
    customization: {
      bodyColor: '#EC4899',
      accentColor: '#F8FAFC',
      skinColor: '#FCD5B5',
      hat: 'cat_ears',
      face: 'cat_whiskers',
      hand: 'magic_wand',
      back: 'backpack',
      trail: 'stars',
    },
  },
  {
    id: 'shark_diver',
    name: 'Hiu Samudra',
    price: 0,
    rarity: 'rare',
    customization: {
      bodyColor: '#0284C7',
      accentColor: '#F8FAFC',
      skinColor: '#CBD5E1',
      hat: 'shark_hood',
      face: 'none',
      hand: 'toy_hammer',
      back: 'wings',
      trail: 'neon_blue',
    },
  },
  {
    id: 'panda_brawler',
    name: 'Panda Bambu',
    price: 0,
    rarity: 'rare',
    customization: {
      bodyColor: '#F8FAFC',
      accentColor: '#0F172A',
      skinColor: '#F8FAFC',
      hat: 'panda_hat',
      face: 'round_glasses',
      hand: 'lollipop',
      back: 'backpack',
      trail: 'stars',
    },
  },
  {
    id: 'red_merc',
    name: 'Ninja Kembar',
    price: 0,
    rarity: 'epic',
    customization: {
      bodyColor: '#DC2626',
      accentColor: '#0F172A',
      skinColor: '#DC2626',
      hat: 'bandana',
      face: 'scar_mask',
      hand: 'katana_hand',
      back: 'dual_katanas',
      trail: 'neon_blue',
    },
  },
  {
    id: 'captain_shield',
    name: 'Kapten Perisai',
    price: 0,
    rarity: 'epic',
    customization: {
      bodyColor: '#1D4ED8',
      accentColor: '#DC2626',
      skinColor: '#FCD5B5',
      hat: 'cap_helm',
      face: 'hero_domino',
      hand: 'vibranium_shield',
      back: 'hero_shield',
      trail: 'stars',
    },
  },
  {
    id: 'samurai_steel',
    name: 'Samurai Baja',
    price: 0,
    rarity: 'epic',
    customization: {
      bodyColor: '#991B1B',
      accentColor: '#EAB308',
      skinColor: '#FCD5B5',
      hat: 'samurai_helm',
      face: 'knight_visor',
      hand: 'katana_hand',
      back: 'dual_katanas',
      trail: 'stars',
    },
  },
  {
    id: 'black_panther',
    name: 'Macan Wakanda',
    price: 0,
    rarity: 'epic',
    customization: {
      bodyColor: '#0F172A',
      accentColor: '#7C3AED',
      skinColor: '#1E293B',
      hat: 'panther_helm',
      face: 'visor',
      hand: 'plasma_blade',
      back: 'cape',
      trail: 'neon_blue',
    },
  },
  {
    id: 'spider_mech',
    name: 'Spider Mech',
    price: 0,
    rarity: 'legendary',
    customization: {
      bodyColor: '#DC2626',
      accentColor: '#1D4ED8',
      skinColor: '#DC2626',
      hat: 'spidey_mask',
      face: 'none',
      hand: 'none',
      back: 'spidey_legs',
      trail: 'neon_blue',
    },
  },
  {
    id: 'thunder_god',
    name: 'Dewa Petir',
    price: 0,
    rarity: 'legendary',
    customization: {
      bodyColor: '#1E293B',
      accentColor: '#DC2626',
      skinColor: '#FCD5B5',
      hat: 'thor_helm',
      face: 'none',
      hand: 'mjolnir',
      back: 'cape',
      trail: 'neon_blue',
    },
  },
  {
    id: 'war_titan',
    name: 'War Mech',
    price: 0,
    rarity: 'legendary',
    customization: {
      bodyColor: '#334155',
      accentColor: '#EF4444',
      skinColor: '#CBD5E1',
      hat: 'titan_helm',
      face: 'cyber_eye',
      hand: 'repulsor_gauntlet',
      back: 'shoulder_cannon',
      trail: 'neon_blue',
    },
  },
  {
    id: 'doctor_doom',
    name: 'Doctor Doom',
    price: 0,
    rarity: 'legendary',
    customization: {
      bodyColor: '#15803D',
      accentColor: '#475569',
      skinColor: '#94A3B8',
      hat: 'doom_hood',
      face: 'doom_mask',
      hand: 'doom_orb',
      back: 'doom_cape',
      trail: 'neon_blue',
    },
  },
  {
    id: 'iron_armor',
    name: 'Iron Armor',
    price: 0,
    rarity: 'legendary',
    customization: {
      bodyColor: '#B91C1C',
      accentColor: '#FACC15',
      skinColor: '#FACC15',
      hat: 'iron_helm',
      face: 'iron_plate',
      hand: 'repulsor_gauntlet',
      back: 'arc_pack',
      trail: 'stars',
    },
  },
];

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  bodyColor: '#2563EB',
  accentColor: '#FACC15',
  skinColor: '#FCD5B5',
  hat: 'cap',
  face: 'sunglasses',
  hand: 'none',
  back: 'jetpack',
  trail: 'neon_blue',
};

export const BOT_NAMES = [
  'BouncyBean',
  'TurboTumble',
  'ZippyZoe',
  'NoodleDash',
  'MochiHop',
  'KikoRush',
  'WobbleKing',
  'PuddingPop',
  'SoraFlip',
  'BentoJump',
  'FizzyFox',
  'PixelPuff',
  'GummyGo',
  'ChibiZoom',
];

export function randomCustomization(): PlayerCustomization {
  const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    bodyColor: pick(BODY_COLORS).hex,
    accentColor: pick(ACCENT_COLORS).hex,
    skinColor: pick(SKIN_COLORS).hex,
    hat: pick(HAT_CATALOG).id,
    face: pick(FACE_CATALOG).id,
    hand: Math.random() < 0.65 ? pick(HAND_CATALOG).id : 'none',
    back: pick(BACK_CATALOG).id,
    trail: pick(TRAIL_CATALOG).id,
  };
}
