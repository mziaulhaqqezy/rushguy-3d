import {
  ACCENT_COLORS,
  BACK_CATALOG,
  BODY_COLORS,
  CHARACTER_PRESETS,
  FACE_CATALOG,
  HAND_CATALOG,
  HAT_CATALOG,
  SKIN_COLORS,
  TRAIL_CATALOG,
  type CharacterPresetDef,
  type CosmeticCatalogItem,
} from '../../../shared/constants';
import type { ItemRarity, PlayerCustomization, TrailType } from '../../../shared/types';
import { soundFX } from '../audio';
import { iconRenderer } from '../game/IconRenderer';
import { isItemUnlocked, type PlayerWallet } from '../storage';

export type CustomizeTabKey = 'presets' | 'hat' | 'face' | 'hand' | 'back' | 'colors' | 'trail';

export interface WardrobeCallbacks {
  onPreview: (c: PlayerCustomization) => void;
  onEquip: (c: PlayerCustomization) => void;
  onUnlock: (keys: string[], cost: number, customization: PlayerCustomization) => boolean;
  onClose: () => void;
}

interface SelectionCandidate {
  label: string;
  sub: string;
  rarity: ItemRarity;
  keys: string[];
  cost: number;
  locked: boolean;
  equipped: boolean;
  customization: PlayerCustomization;
}

const RARITY_LABEL: Record<ItemRarity, string> = {
  common: 'Umum',
  rare: 'Langka',
  epic: 'Epik',
  legendary: 'Legendaris',
  mythic: 'Mistik',
};

const TAB_TITLES: Record<CustomizeTabKey, string> = {
  presets: 'Set Karakter',
  hat: 'Kepala & Helm',
  face: 'Wajah & Visor',
  hand: 'Aksesori Tangan',
  back: 'Punggung & Sayap',
  colors: 'Warna Karakter',
  trail: 'Toko Jejak Futuristik',
};

const ICON_NONE_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m4.9 4.9 14.2 14.2"/></svg>`;
const ICON_LOCK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="11" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const ICON_CHECK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const ICON_COIN_MINI = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f59e0b"/><circle cx="12" cy="12" r="6.5" fill="#fde047"/></svg>`;

export class WardrobeUI {
  private contentEl: HTMLElement;
  private pointsEl: HTMLElement;
  private crownsEl: HTMLElement;
  private headerTitleEl: HTMLElement;
  private tabTitleEl: HTMLElement;
  private tabCountEl: HTMLElement;
  private selectedNameEl: HTMLElement;
  private selectedSubEl: HTMLElement;
  private selectedRarityEl: HTMLElement;
  private actionBtn: HTMLButtonElement;
  private tabButtons: NodeListOf<HTMLButtonElement>;

  private activeTab: CustomizeTabKey = 'presets';
  private equipped: PlayerCustomization;
  private preview: PlayerCustomization;
  private wallet: PlayerWallet;
  private callbacks: WardrobeCallbacks;
  private candidate: SelectionCandidate;

  constructor(
    initial: PlayerCustomization,
    initialWallet: PlayerWallet,
    callbacks: WardrobeCallbacks
  ) {
    this.equipped = { ...initial, hand: initial.hand || 'none' };
    this.preview = { ...this.equipped };
    this.wallet = initialWallet;
    this.callbacks = callbacks;

    this.contentEl = document.getElementById('wardrobe-content')!;
    this.pointsEl = document.getElementById('wardrobe-points-val')!;
    this.crownsEl = document.getElementById('wardrobe-crowns-val')!;
    this.headerTitleEl = document.getElementById('customize-header-title')!;
    this.tabTitleEl = document.getElementById('wardrobe-tab-title')!;
    this.tabCountEl = document.getElementById('wardrobe-tab-count')!;
    this.selectedNameEl = document.getElementById('wardrobe-selected-name')!;
    this.selectedSubEl = document.getElementById('wardrobe-selected-sub')!;
    this.selectedRarityEl = document.getElementById('wardrobe-selected-rarity')!;
    this.actionBtn = document.getElementById('btn-wardrobe-action') as HTMLButtonElement;
    this.tabButtons = document.querySelectorAll<HTMLButtonElement>('.customize-rail .tab-btn');

    this.candidate = this.buildDefaultCandidate();

    this.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.click();
        this.switchTab(btn.dataset.tab as CustomizeTabKey);
      });
    });

    this.actionBtn.addEventListener('click', () => {
      if (!this.candidate.locked) return;
      if (this.wallet.points < this.candidate.cost) return;
      const ok = this.callbacks.onUnlock(
        this.candidate.keys,
        this.candidate.cost,
        { ...this.candidate.customization }
      );
      if (ok) {
        this.equipped = { ...this.candidate.customization };
        this.preview = { ...this.equipped };
        this.candidate = { ...this.candidate, locked: false, equipped: true };
        soundFX.qualified();
        this.syncPreviewBar();
        this.render();
      }
    });

    document.getElementById('btn-randomize')!.addEventListener('click', () => {
      soundFX.click();
      this.randomizeAllCostumesAndOwnedTrail();
    });

    const handleClose = () => {
      soundFX.click();
      this.revertUnownedPreview();
      this.callbacks.onClose();
    };

    document.getElementById('btn-wardrobe-save')!.addEventListener('click', handleClose);
    document.getElementById('btn-wardrobe-back')!.addEventListener('click', handleClose);

    this.syncWalletDisplay();
    this.syncPreviewBar();
    this.render();
  }

  public getActiveTab(): CustomizeTabKey {
    return this.activeTab;
  }

  public getPreviewTrail(): TrailType {
    return this.preview.trail;
  }

  public setWallet(wallet: PlayerWallet): void {
    this.wallet = wallet;
    this.syncWalletDisplay();
    this.syncPreviewBar();
    this.render();
  }

  public setCustomization(c: PlayerCustomization): void {
    this.equipped = { ...c, hand: c.hand || 'none' };
    this.preview = { ...this.equipped };
    this.candidate = this.buildDefaultCandidate();
    this.syncPreviewBar();
    this.render();
  }

  public openReset(tab?: CustomizeTabKey): void {
    this.preview = { ...this.equipped };
    if (tab) {
      this.activeTab = tab;
      this.tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    }
    this.candidate = this.activeTab === 'trail' ? this.buildTrailCandidate(this.equipped.trail) : this.buildDefaultCandidate();
    this.syncWalletDisplay();
    this.syncPreviewBar();
    this.render();
  }

  private switchTab(tab: CustomizeTabKey): void {
    this.revertUnownedPreview();
    this.activeTab = tab;
    this.tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this.candidate = tab === 'trail' ? this.buildTrailCandidate(this.equipped.trail) : this.buildDefaultCandidate();
    this.syncPreviewBar();
    this.render();
  }

  private revertUnownedPreview(): void {
    if (this.candidate.locked) {
      this.preview = { ...this.equipped };
      this.candidate = this.buildDefaultCandidate();
      this.callbacks.onPreview({ ...this.equipped });
      this.syncPreviewBar();
    }
  }

  private syncWalletDisplay(): void {
    this.pointsEl.textContent = String(this.wallet.points);
    this.crownsEl.textContent = String(this.wallet.crowns);
  }

  private matchesPreset(c: PlayerCustomization, p: CharacterPresetDef): boolean {
    const pc = p.customization;
    return (
      c.hat === pc.hat &&
      c.face === pc.face &&
      (c.hand || 'none') === (pc.hand || 'none') &&
      c.back === pc.back &&
      c.bodyColor.toLowerCase() === pc.bodyColor.toLowerCase()
    );
  }

  private buildDefaultCandidate(): SelectionCandidate {
    const matched = CHARACTER_PRESETS.find((p) => this.matchesPreset(this.equipped, p));
    return {
      label: matched ? matched.name : 'Gaya Kustom',
      sub: 'Semua kostum gratis',
      rarity: matched ? matched.rarity : 'common',
      keys: [],
      cost: 0,
      locked: false,
      equipped: true,
      customization: { ...this.equipped },
    };
  }

  private buildTrailCandidate(trailId: TrailType): SelectionCandidate {
    const item = TRAIL_CATALOG.find((t) => t.id === trailId) || TRAIL_CATALOG[0];
    const key = `trail:${item.id}`;
    const unlocked = item.price === 0 || isItemUnlocked(this.wallet, key);
    return {
      label: item.label,
      sub: item.effectHint,
      rarity: item.rarity,
      keys: unlocked ? [] : [key],
      cost: unlocked ? 0 : item.price,
      locked: !unlocked,
      equipped: unlocked && this.equipped.trail === item.id,
      customization: { ...this.equipped, trail: item.id },
    };
  }

  private syncPreviewBar(): void {
    this.headerTitleEl.textContent = this.activeTab === 'trail' ? 'Toko Jejak' : 'Customize';
    this.selectedNameEl.textContent = this.candidate.label;
    this.selectedSubEl.textContent = this.candidate.sub;
    this.selectedRarityEl.textContent = RARITY_LABEL[this.candidate.rarity];
    this.selectedRarityEl.className = `rarity-pill rarity-${this.candidate.rarity}`;

    if (this.candidate.locked) {
      const canAfford = this.wallet.points >= this.candidate.cost;
      if (canAfford) {
        this.actionBtn.disabled = false;
        this.actionBtn.className = 'btn btn-emerald btn-sm';
        this.actionBtn.textContent = `Beli · ${this.candidate.cost} Poin`;
      } else {
        const diff = this.candidate.cost - this.wallet.points;
        this.actionBtn.disabled = true;
        this.actionBtn.className = 'btn btn-sky btn-sm btn-locked-need';
        this.actionBtn.textContent = `Kurang ${diff} Poin`;
      }
    } else {
      this.actionBtn.disabled = true;
      this.actionBtn.className = 'btn btn-emerald btn-sm btn-equipped-state';
      this.actionBtn.textContent = 'Terpasang';
    }
  }

  private randomizeAllCostumesAndOwnedTrail(): void {
    const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const ownedTrails = TRAIL_CATALOG.filter((x) => x.price === 0 || isItemUnlocked(this.wallet, `trail:${x.id}`));

    const next: PlayerCustomization = {
      bodyColor: pick(BODY_COLORS).hex,
      accentColor: pick(ACCENT_COLORS).hex,
      skinColor: pick(SKIN_COLORS).hex,
      hat: pick(HAT_CATALOG).id,
      face: pick(FACE_CATALOG).id,
      hand: pick(HAND_CATALOG).id,
      back: pick(BACK_CATALOG).id,
      trail: pick(ownedTrails).id,
    };

    this.equipped = next;
    this.preview = { ...next };
    this.candidate = {
      label: 'Gaya Acak',
      sub: 'Kombinasi kostum acak terpasang',
      rarity: 'rare',
      keys: [],
      cost: 0,
      locked: false,
      equipped: true,
      customization: { ...next },
    };
    this.callbacks.onEquip({ ...next });
    this.syncPreviewBar();
    this.render();
  }

  private render(): void {
    this.contentEl.innerHTML = '';
    this.tabTitleEl.textContent = TAB_TITLES[this.activeTab];

    if (this.activeTab === 'presets') {
      this.tabCountEl.textContent = `${CHARACTER_PRESETS.length} Gratis`;
      this.renderPresetsGrid();
      return;
    }

    if (this.activeTab === 'colors') {
      this.tabCountEl.textContent = 'Bebas Pilih';
      this.renderColorSection('Warna Tubuh', BODY_COLORS, this.equipped.bodyColor, (hex) => {
        this.equipped = { ...this.equipped, bodyColor: hex };
        this.preview = { ...this.equipped };
        this.candidate = this.buildDefaultCandidate();
        this.callbacks.onEquip({ ...this.equipped });
        this.syncPreviewBar();
      });
      this.renderColorSection('Warna Aksen', ACCENT_COLORS, this.equipped.accentColor, (hex) => {
        this.equipped = { ...this.equipped, accentColor: hex };
        this.preview = { ...this.equipped };
        this.candidate = this.buildDefaultCandidate();
        this.callbacks.onEquip({ ...this.equipped });
        this.syncPreviewBar();
      });
      this.renderColorSection('Warna Kulit', SKIN_COLORS, this.equipped.skinColor, (hex) => {
        this.equipped = { ...this.equipped, skinColor: hex };
        this.preview = { ...this.equipped };
        this.candidate = this.buildDefaultCandidate();
        this.callbacks.onEquip({ ...this.equipped });
        this.syncPreviewBar();
      });
      return;
    }

    if (this.activeTab === 'hat') {
      this.tabCountEl.textContent = `${HAT_CATALOG.length} Gratis`;
      this.renderFreeCatalogGrid('hat', HAT_CATALOG, this.equipped.hat);
      return;
    }

    if (this.activeTab === 'face') {
      this.tabCountEl.textContent = `${FACE_CATALOG.length} Gratis`;
      this.renderFreeCatalogGrid('face', FACE_CATALOG, this.equipped.face);
      return;
    }

    if (this.activeTab === 'hand') {
      this.tabCountEl.textContent = `${HAND_CATALOG.length} Gratis`;
      this.renderFreeCatalogGrid('hand', HAND_CATALOG, this.equipped.hand || 'none');
      return;
    }

    if (this.activeTab === 'back') {
      this.tabCountEl.textContent = `${BACK_CATALOG.length} Gratis`;
      this.renderFreeCatalogGrid('back', BACK_CATALOG, this.equipped.back);
      return;
    }

    if (this.activeTab === 'trail') {
      const ownedCount = TRAIL_CATALOG.filter(
        (t) => t.price === 0 || isItemUnlocked(this.wallet, `trail:${t.id}`)
      ).length;
      this.tabCountEl.textContent = `${ownedCount}/${TRAIL_CATALOG.length} Terbuka`;
      this.renderTrailGrid();
    }
  }

  private renderPresetsGrid(): void {
    const grid = document.createElement('div');
    grid.className = 'locker-grid';

    for (const p of CHARACTER_PRESETS) {
      const isEquipped = this.matchesPreset(this.equipped, p);

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `locker-tile rarity-${p.rarity}${isEquipped ? ' selected' : ''}`;

      const thumb = document.createElement('div');
      thumb.className = 'locker-thumb';
      const iconUrl = iconRenderer.getIconDataUrl('preset', p.id);
      if (iconUrl) {
        const img = document.createElement('img');
        img.src = iconUrl;
        img.alt = p.name;
        thumb.appendChild(img);
      }

      if (isEquipped) {
        const eqBadge = document.createElement('span');
        eqBadge.className = 'tile-equipped-badge';
        eqBadge.innerHTML = ICON_CHECK_SVG;
        tile.appendChild(eqBadge);
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = p.name;

      tile.append(thumb, nameEl);

      tile.addEventListener('click', () => {
        soundFX.checkpoint();
        // Keep the player's currently equipped owned trail when changing free costume sets!
        const nextCust: PlayerCustomization = {
          ...p.customization,
          hand: p.customization.hand || 'none',
          trail: this.equipped.trail,
        };
        this.equipped = nextCust;
        this.preview = { ...nextCust };
        this.candidate = {
          label: p.name,
          sub: 'Kostum set lengkap terpasang',
          rarity: p.rarity,
          keys: [],
          cost: 0,
          locked: false,
          equipped: true,
          customization: { ...nextCust },
        };
        this.callbacks.onEquip({ ...nextCust });
        this.syncPreviewBar();
        this.render();
      });

      grid.appendChild(tile);
    }

    this.contentEl.appendChild(grid);
  }

  private renderFreeCatalogGrid<T extends string>(
    category: 'hat' | 'face' | 'hand' | 'back',
    items: CosmeticCatalogItem<T>[],
    equippedId: string
  ): void {
    const grid = document.createElement('div');
    grid.className = 'locker-grid';

    for (const item of items) {
      const isEquipped = equippedId === item.id;

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `locker-tile rarity-${item.rarity}${isEquipped ? ' selected' : ''}`;

      const thumb = document.createElement('div');
      thumb.className = 'locker-thumb';
      const dataUrl = iconRenderer.getIconDataUrl(category, item.id);
      if (dataUrl) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = item.label;
        thumb.appendChild(img);
      } else {
        thumb.innerHTML = ICON_NONE_SVG;
        thumb.classList.add('locker-thumb-empty');
      }

      if (isEquipped) {
        const eqBadge = document.createElement('span');
        eqBadge.className = 'tile-equipped-badge';
        eqBadge.innerHTML = ICON_CHECK_SVG;
        tile.appendChild(eqBadge);
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = item.label;

      tile.append(thumb, nameEl);

      tile.addEventListener('click', () => {
        soundFX.click();
        const nextCust: PlayerCustomization = {
          ...this.equipped,
          [category]: item.id,
        };
        this.equipped = nextCust;
        this.preview = { ...nextCust };
        this.candidate = {
          label: item.label,
          sub: 'Aksesori gratis langsung terpasang',
          rarity: item.rarity,
          keys: [],
          cost: 0,
          locked: false,
          equipped: true,
          customization: { ...nextCust },
        };
        this.callbacks.onEquip({ ...nextCust });
        this.syncPreviewBar();
        this.render();
      });

      grid.appendChild(tile);
    }

    this.contentEl.appendChild(grid);
  }

  private renderTrailGrid(): void {
    const grid = document.createElement('div');
    grid.className = 'locker-grid';

    for (const item of TRAIL_CATALOG) {
      const key = `trail:${item.id}`;
      const unlocked = item.price === 0 || isItemUnlocked(this.wallet, key);
      const isEquipped = unlocked && this.equipped.trail === item.id;
      const isSelected = this.preview.trail === item.id;

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `locker-tile tile-trail rarity-${item.rarity}${isSelected ? ' selected' : ''}${!unlocked ? ' locked' : ''}`;

      const thumb = document.createElement('div');
      thumb.className = 'locker-thumb locker-thumb-trail';
      const dataUrl = iconRenderer.getIconDataUrl('trail', item.id);
      if (dataUrl) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = item.label;
        thumb.appendChild(img);
      }

      if (!unlocked) {
        const lockBadge = document.createElement('span');
        lockBadge.className = 'tile-lock-badge';
        lockBadge.innerHTML = ICON_LOCK_SVG;
        tile.appendChild(lockBadge);
      } else if (isEquipped) {
        const eqBadge = document.createElement('span');
        eqBadge.className = 'tile-equipped-badge';
        eqBadge.innerHTML = ICON_CHECK_SVG;
        tile.appendChild(eqBadge);
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = item.label;

      tile.append(thumb, nameEl);

      if (!unlocked) {
        const canAfford = this.wallet.points >= item.price;
        const priceEl = document.createElement('span');
        priceEl.className = `tile-price-bar mono${canAfford ? ' affordable' : ''}`;
        priceEl.innerHTML = `${ICON_COIN_MINI}<span>${item.price}</span>`;
        tile.appendChild(priceEl);
      }

      tile.addEventListener('click', () => {
        soundFX.click();
        const nextCust: PlayerCustomization = {
          ...this.equipped,
          trail: item.id,
        };
        if (unlocked) {
          this.equipped = nextCust;
          this.preview = { ...nextCust };
          this.candidate = {
            label: item.label,
            sub: item.effectHint,
            rarity: item.rarity,
            keys: [],
            cost: 0,
            locked: false,
            equipped: true,
            customization: { ...nextCust },
          };
          this.callbacks.onEquip({ ...nextCust });
        } else {
          this.preview = nextCust;
          this.candidate = {
            label: item.label,
            sub: item.effectHint,
            rarity: item.rarity,
            keys: [key],
            cost: item.price,
            locked: true,
            equipped: false,
            customization: { ...nextCust },
          };
          this.callbacks.onPreview({ ...nextCust });
        }
        this.syncPreviewBar();
        this.render();
      });

      grid.appendChild(tile);
    }

    this.contentEl.appendChild(grid);
  }

  private renderColorSection(
    title: string,
    presets: { name: string; hex: string }[],
    selectedHex: string,
    onSelect: (hex: string) => void
  ): void {
    const section = document.createElement('div');
    section.className = 'color-section';

    const header = document.createElement('div');
    header.className = 'color-section-header';
    const label = document.createElement('span');
    label.textContent = title;

    const pickerWrap = document.createElement('label');
    pickerWrap.className = 'color-picker-wrap';
    pickerWrap.textContent = 'Kustom ';
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = selectedHex;
    picker.addEventListener('input', () => {
      onSelect(picker.value);
      grid.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('selected'));
    });
    pickerWrap.appendChild(picker);
    header.append(label, pickerWrap);

    const grid = document.createElement('div');
    grid.className = 'swatch-grid';

    for (const preset of presets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch-btn ${preset.hex.toLowerCase() === selectedHex.toLowerCase() ? 'selected' : ''}`;
      btn.style.backgroundColor = preset.hex;
      btn.title = preset.name;
      btn.addEventListener('click', () => {
        soundFX.click();
        picker.value = preset.hex;
        onSelect(preset.hex);
        this.render();
      });
      grid.appendChild(btn);
    }

    section.append(header, grid);
    this.contentEl.appendChild(section);
  }
}
