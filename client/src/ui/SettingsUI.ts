import { MAX_ROUND_DURATION, MIN_ROUND_DURATION } from '../../../shared/constants';
import { soundFX } from '../audio';
import { DEFAULT_SETTINGS, type ControlScheme, type GameSettings, type GraphicsQuality } from '../storage';

type SettingsTab = 'audio' | 'graphics' | 'controls' | 'match';

export class SettingsUI {
  private modalEl = document.getElementById('modal-settings')!;
  private contentEl = document.getElementById('settings-content')!;
  private tabBtns = document.querySelectorAll<HTMLButtonElement>('.settings-tab-btn');

  private activeTab: SettingsTab = 'audio';
  private settings: GameSettings;
  private onChange: (s: GameSettings) => void;

  constructor(initial: GameSettings, onChange: (s: GameSettings) => void) {
    this.settings = { ...initial };
    this.onChange = onChange;

    this.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.click();
        this.activeTab = btn.dataset.settingsTab as SettingsTab;
        this.tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        this.render();
      });
    });

    document.getElementById('btn-settings-close')!.addEventListener('click', () => {
      soundFX.click();
      this.close();
    });

    document.getElementById('btn-settings-done')!.addEventListener('click', () => {
      soundFX.click();
      this.close();
    });

    document.getElementById('btn-settings-reset')!.addEventListener('click', () => {
      soundFX.click();
      this.settings = { ...DEFAULT_SETTINGS };
      this.onChange({ ...this.settings });
      this.render();
    });

    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) {
        soundFX.click();
        this.close();
      }
    });

    this.render();
  }

  public open(): void {
    this.modalEl.classList.remove('hidden');
    this.render();
  }

  public close(): void {
    this.modalEl.classList.add('hidden');
  }

  public isOpen(): boolean {
    return !this.modalEl.classList.contains('hidden');
  }

  private emit(): void {
    this.onChange({ ...this.settings });
  }

  private render(): void {
    this.contentEl.innerHTML = '';

    if (this.activeTab === 'audio') {
      this.addSlider('Volume utama', 'Kontrol seluruh suara game', this.settings.masterVolume, 0, 100, 1, '%', (v) => {
        this.settings.masterVolume = v;
        this.emit();
      });
      this.addSlider('Musik latar', 'Musik menu, balapan, dan podium', this.settings.musicVolume, 0, 100, 1, '%', (v) => {
        this.settings.musicVolume = v;
        this.emit();
      });
      this.addSlider('Efek suara (SFX)', 'Langkah kaki, lompat, dive, dan bumper', this.settings.sfxVolume, 0, 100, 1, '%', (v) => {
        this.settings.sfxVolume = v;
        this.emit();
      });
      return;
    }

    if (this.activeTab === 'graphics') {
      this.addSegmented<GraphicsQuality>(
        'Kualitas grafik',
        'Atur resolusi render dan bayangan 3D',
        [
          { value: 'low', label: 'Rendah' },
          { value: 'medium', label: 'Sedang' },
          { value: 'high', label: 'Tinggi' },
        ],
        this.settings.graphicsQuality,
        (v) => {
          this.settings.graphicsQuality = v;
          this.emit();
          this.render();
        }
      );

      this.addToggle(
        'Tampilkan FPS',
        'Pantau performa frame per detik secara langsung',
        this.settings.showFps,
        (checked) => {
          this.settings.showFps = checked;
          this.emit();
        }
      );

      this.addToggle(
        'Nama pemain di arena',
        'Tampilkan label nickname di atas kepala karakter',
        this.settings.showNameplates,
        (checked) => {
          this.settings.showNameplates = checked;
          this.emit();
        }
      );
      return;
    }

    if (this.activeTab === 'controls') {
      this.addSlider(
        'Sensitivitas kamera',
        'Kecepatan putar kamera saat drag mouse atau layar',
        Math.round(this.settings.cameraSensitivity * 100),
        40,
        200,
        5,
        '%',
        (v) => {
          this.settings.cameraSensitivity = v / 100;
          this.emit();
        }
      );

      this.addSlider(
        'Sudut pandang (FOV)',
        'Lebar tampilan kamera saat berlari di arena',
        this.settings.cameraFov,
        48,
        68,
        1,
        '°',
        (v) => {
          this.settings.cameraFov = v;
          this.emit();
        }
      );

      this.addSegmented<ControlScheme>(
        'Mode kontrol',
        'Atur tampilan analog virtual untuk HP atau PC',
        [
          { value: 'auto', label: 'Otomatis' },
          { value: 'pc', label: 'PC' },
          { value: 'touch', label: 'Touch' },
        ],
        this.settings.controlScheme,
        (v) => {
          this.settings.controlScheme = v;
          this.emit();
          this.render();
        }
      );

      // Clean PC keybind reference inside Settings
      const refBox = document.createElement('div');
      refBox.className = 'keybind-ref';
      refBox.innerHTML = `
        <div class="keybind-title">Panduan kontrol PC</div>
        <div class="keybind-grid">
          <div class="keybind-item"><span>Bergerak</span><kbd>W A S D</kbd></div>
          <div class="keybind-item"><span>Lompat</span><kbd>Space</kbd></div>
          <div class="keybind-item"><span>Dive</span><kbd>Shift / 2× Space</kbd></div>
          <div class="keybind-item"><span>Putar kamera</span><kbd>Drag Mouse</kbd></div>
          <div class="keybind-item"><span>Emote Sapa / Ejek</span><kbd>1 – 6</kbd></div>
        </div>
      `;
      this.contentEl.appendChild(refBox);
      return;
    }

    if (this.activeTab === 'match') {
      this.addDurationControl(
        'Durasi Arena Balapan (6 Game & Solo)',
        'Batas waktu balapan untuk Sky Dash, Neon Highway, Bumper Canyon, dll.',
        this.settings.round1Duration,
        (v) => {
          this.settings.round1Duration = v;
          this.emit();
        }
      );

      this.addDurationControl(
        'Durasi Arena Survival (4 Game)',
        'Batas waktu bertahan untuk Hexa Drop, Block Dash, Sweeper Ring, & Frost Drop',
        this.settings.round2Duration,
        (v) => {
          this.settings.round2Duration = v;
          this.emit();
        }
      );

      const note = document.createElement('div');
      note.className = 'keybind-ref';
      note.innerHTML = `<div class="setting-desc">Durasi ini otomatis dipakai untuk <strong>Latihan Solo</strong> dan sebagai pengaturan awal saat membuat <strong>Private Room</strong> atau <strong>Quick Play</strong>. Host juga bisa mengubahnya langsung di Lobby.</div>`;
      this.contentEl.appendChild(note);
    }
  }

  private addDurationControl(
    title: string,
    desc: string,
    value: number,
    onChange: (val: number) => void
  ): void {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const top = document.createElement('div');
    top.className = 'setting-row-head';
    const meta = document.createElement('div');
    meta.innerHTML = `<div class="setting-title">${title}</div><div class="setting-desc">${desc}</div>`;

    const readout = document.createElement('span');
    readout.className = 'setting-value mono';
    readout.textContent = `${value} detik`;
    top.append(meta, readout);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'setting-slider';
    slider.min = String(MIN_ROUND_DURATION);
    slider.max = String(MAX_ROUND_DURATION);
    slider.step = '5';
    slider.value = String(value);

    const chips = document.createElement('div');
    chips.className = 'preset-chips';
    const presets = [60, 90, 120, 180];

    const syncUi = (v: number) => {
      slider.value = String(v);
      readout.textContent = `${v} detik`;
      chips.querySelectorAll<HTMLButtonElement>('.preset-chip').forEach((c) => {
        c.classList.toggle('active', Number(c.dataset.sec) === v);
      });
    };

    slider.addEventListener('input', () => {
      const v = Number(slider.value);
      syncUi(v);
      onChange(v);
    });

    for (const sec of presets) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.dataset.sec = String(sec);
      chip.className = `preset-chip ${sec === value ? 'active' : ''}`;
      chip.textContent = `${sec}d`;
      chip.addEventListener('click', () => {
        soundFX.click();
        syncUi(sec);
        onChange(sec);
      });
      chips.appendChild(chip);
    }

    row.append(top, slider, chips);
    this.contentEl.appendChild(row);
  }

  private addSlider(
    title: string,
    desc: string,
    value: number,
    min: number,
    max: number,
    step: number,
    unit: string,
    onInput: (val: number) => void
  ): void {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const top = document.createElement('div');
    top.className = 'setting-row-head';

    const meta = document.createElement('div');
    meta.innerHTML = `<div class="setting-title">${title}</div><div class="setting-desc">${desc}</div>`;

    const readout = document.createElement('span');
    readout.className = 'setting-value mono';
    readout.textContent = `${value}${unit}`;

    top.append(meta, readout);

    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'setting-slider';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.addEventListener('input', () => {
      const v = Number(input.value);
      readout.textContent = `${v}${unit}`;
      onInput(v);
    });

    row.append(top, input);
    this.contentEl.appendChild(row);
  }

  private addToggle(
    title: string,
    desc: string,
    checked: boolean,
    onToggle: (val: boolean) => void
  ): void {
    const row = document.createElement('div');
    row.className = 'setting-row setting-row-inline';

    const meta = document.createElement('div');
    meta.innerHTML = `<div class="setting-title">${title}</div><div class="setting-desc">${desc}</div>`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `toggle-switch ${checked ? 'on' : ''}`;
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', String(checked));
    btn.innerHTML = '<span class="toggle-thumb"></span>';

    btn.addEventListener('click', () => {
      soundFX.click();
      const next = !btn.classList.contains('on');
      btn.classList.toggle('on', next);
      btn.setAttribute('aria-checked', String(next));
      onToggle(next);
    });

    row.append(meta, btn);
    this.contentEl.appendChild(row);
  }

  private addSegmented<T extends string>(
    title: string,
    desc: string,
    options: { value: T; label: string }[],
    selected: T,
    onSelect: (val: T) => void
  ): void {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const meta = document.createElement('div');
    meta.innerHTML = `<div class="setting-title">${title}</div><div class="setting-desc">${desc}</div>`;

    const seg = document.createElement('div');
    seg.className = 'segmented-group';

    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `seg-btn ${opt.value === selected ? 'active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        soundFX.click();
        onSelect(opt.value);
      });
      seg.appendChild(btn);
    }

    row.append(meta, seg);
    this.contentEl.appendChild(row);
  }
}
