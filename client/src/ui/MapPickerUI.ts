import { MAP_CATALOG_META } from '../../../shared/constants';
import type { PlayableMapId } from '../../../shared/types';
import { soundFX } from '../audio';

export interface MapPickerOpenOptions {
  mode: 'match' | 'solo';
  maxCount: number;
  selected: PlayableMapId[];
  readOnly?: boolean;
  onConfirm: (selected: PlayableMapId[]) => void;
}

type FilterKind = 'all' | 'race' | 'survival';

export class MapPickerUI {
  private modalEl = document.getElementById('modal-map-picker')!;
  private titleEl = document.getElementById('map-picker-title')!;
  private subEl = document.getElementById('map-picker-sub')!;
  private counterEl = document.getElementById('map-picker-counter')!;
  private gridEl = document.getElementById('map-picker-grid')!;
  private filterBtns = document.querySelectorAll<HTMLButtonElement>('.map-filter-btn');
  private randomBtn = document.getElementById('btn-map-picker-random') as HTMLButtonElement;
  private confirmBtn = document.getElementById('btn-map-picker-confirm') as HTMLButtonElement;

  private filter: FilterKind = 'all';
  private opts: MapPickerOpenOptions | null = null;
  private working: PlayableMapId[] = [];

  constructor() {
    document.getElementById('btn-map-picker-close')!.addEventListener('click', () => {
      soundFX.click();
      this.close();
    });

    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) {
        soundFX.click();
        this.close();
      }
    });

    this.filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.click();
        this.filter = btn.dataset.mapFilter as FilterKind;
        this.filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
        this.render();
      });
    });

    this.randomBtn.addEventListener('click', () => {
      if (!this.opts || this.opts.readOnly) return;
      soundFX.click();
      const pool = [...MAP_CATALOG_META.map((m) => m.id)];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      this.working = pool.slice(0, this.opts.maxCount);
      this.render();
    });

    this.confirmBtn.addEventListener('click', () => {
      if (!this.opts) return;
      soundFX.click();
      if (!this.opts.readOnly && this.working.length > 0) {
        this.opts.onConfirm([...this.working]);
      }
      this.close();
    });
  }

  public open(options: MapPickerOpenOptions): void {
    this.opts = options;
    this.working = options.selected.slice(0, options.maxCount);
    if (this.working.length === 0) {
      this.working = ['sky_dash'];
    }
    this.filter = 'all';
    this.filterBtns.forEach((b) => b.classList.toggle('active', b.dataset.mapFilter === 'all'));

    if (options.mode === 'solo') {
      this.titleEl.textContent = 'Pilih Arena Latihan Solo (10 Game)';
      this.subEl.textContent = 'Klik salah satu dari 6 arena Balapan atau 4 arena Survival untuk berlatih';
      this.randomBtn.classList.add('hidden');
      this.confirmBtn.textContent = 'Pakai Arena Ini';
    } else if (options.readOnly) {
      this.titleEl.textContent = 'Daftar 10 Arena Tumble Rush';
      this.subEl.textContent = 'Hanya Host yang dapat mengubah urutan arena match';
      this.randomBtn.classList.add('hidden');
      this.confirmBtn.textContent = 'Tutup';
    } else {
      this.titleEl.textContent = `Pilih Playlist Arena (Maks ${options.maxCount} Ronde)`;
      this.subEl.textContent = 'Klik arena sesuai urutan ronde yang ingin dimainkan (#1, #2, ...)';
      this.randomBtn.classList.remove('hidden');
      this.confirmBtn.textContent = 'Simpan Playlist';
    }

    this.modalEl.classList.remove('hidden');
    this.render();
  }

  public close(): void {
    this.modalEl.classList.add('hidden');
  }

  public isOpen(): boolean {
    return !this.modalEl.classList.contains('hidden');
  }

  private toggleMap(id: PlayableMapId): void {
    if (!this.opts || this.opts.readOnly) return;
    soundFX.click();

    if (this.opts.mode === 'solo') {
      this.working = [id];
      this.render();
      return;
    }

    const idx = this.working.indexOf(id);
    if (idx >= 0) {
      if (this.working.length > 1) {
        this.working.splice(idx, 1);
      }
    } else {
      if (this.working.length < this.opts.maxCount) {
        this.working.push(id);
      } else {
        // Replace the last slot cleanly so user doesn't feel stuck
        this.working[this.opts.maxCount - 1] = id;
      }
    }
    this.render();
  }

  private render(): void {
    if (!this.opts) return;
    if (this.opts.mode === 'solo') {
      const active = MAP_CATALOG_META.find((m) => m.id === this.working[0]);
      this.counterEl.textContent = active ? `Terpilih: ${active.name}` : 'Pilih 1 arena';
    } else {
      this.counterEl.textContent = `Terpilih: ${this.working.length} / ${this.opts.maxCount} ronde`;
    }

    const visible = MAP_CATALOG_META.filter((m) => this.filter === 'all' || m.kind === this.filter);
    this.gridEl.innerHTML = '';

    for (const m of visible) {
      const orderIdx = this.working.indexOf(m.id);
      const isSelected = orderIdx >= 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `map-pick-card ${isSelected ? 'selected' : ''}`;
      card.style.setProperty('--map-accent', m.accentColor);

      const badgeHtml = isSelected
        ? `<span class="map-order-badge mono">${this.opts.mode === 'solo' ? 'AKTIF' : `#${orderIdx + 1}`}</span>`
        : '';

      const diffClass =
        m.difficulty === 'Ekstrem' ? 'diff-extreme' : m.difficulty === 'Menantang' ? 'diff-hard' : 'diff-med';

      card.innerHTML = `
        <div class="map-card-top">
          <span class="map-kind-pill ${m.kind === 'race' ? 'kind-race' : 'kind-surv'}">${m.kind === 'race' ? 'BALAPAN' : 'SURVIVAL'}</span>
          <span class="map-diff-pill ${diffClass}">${m.difficulty}</span>
          ${badgeHtml}
        </div>
        <strong class="map-card-name">${m.name}</strong>
        <span class="map-card-length mono">${m.lengthLabel}</span>
        <p class="map-card-desc">${m.tagline}</p>
      `;

      card.addEventListener('click', () => this.toggleMap(m.id));
      this.gridEl.appendChild(card);
    }
  }
}
