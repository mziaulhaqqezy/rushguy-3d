import { ACHIEVEMENTS, achievementManager, type AchievementDef } from '../achievements';
import { soundFX } from '../audio';
import {
  AVATAR_FRAMES,
  PROFILE_TITLES,
  resolveProfileAvatarUrl,
  SYSTEM_AVATARS,
  type AvatarFrameId,
  type PlayerProfile,
} from '../storage';
import type { PlayerCustomization } from '../../../shared/types';

type ProfileTab = 'profile' | 'achievements';

const ACH_ICONS: Record<AchievementDef['icon'], string> = {
  flag: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>`,
  route: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>`,
  bolt: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  feather: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" x2="2" y1="8" y2="22"/><line x1="17.5" x2="9" y1="15" y2="15"/></svg>`,
  shirt: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23Z"/></svg>`,
  timer: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/></svg>`,
  shield: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>`,
  trophy: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
};

/** Center-crops and resizes a user-selected image file to a compact 128x128 JPEG Data URL */
function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export class ProfileUI {
  private modalEl = document.getElementById('modal-profile')!;
  private contentEl = document.getElementById('profile-modal-content')!;
  private tabBtns = document.querySelectorAll<HTMLButtonElement>('.profile-tab-btn');

  private activeTab: ProfileTab = 'profile';
  private profile: PlayerProfile;
  private customization: PlayerCustomization;
  private onSave: (p: PlayerProfile) => void;
  private uploadError = '';

  constructor(
    initialProfile: PlayerProfile,
    initialCustomization: PlayerCustomization,
    onSave: (p: PlayerProfile) => void
  ) {
    this.profile = { ...initialProfile };
    this.customization = { ...initialCustomization };
    this.onSave = onSave;

    this.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.click();
        this.activeTab = btn.dataset.profileTab as ProfileTab;
        this.tabBtns.forEach((b) => b.classList.toggle('active', b === btn));
        this.render();
      });
    });

    document.getElementById('btn-profile-close')!.addEventListener('click', () => {
      soundFX.click();
      this.close();
    });

    document.getElementById('btn-profile-done')!.addEventListener('click', () => {
      soundFX.click();
      this.close();
    });

    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) {
        soundFX.click();
        this.close();
      }
    });
  }

  public syncData(profile: PlayerProfile, customization: PlayerCustomization): void {
    this.profile = { ...profile };
    this.customization = { ...customization };
    // Never destroy and re-render the modal DOM while the user is typing in Nickname/Bio!
    const active = document.activeElement;
    const isTypingInModal =
      Boolean(active) &&
      this.modalEl.contains(active) &&
      (active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA');
    if (this.isOpen() && !isTypingInModal) {
      this.render();
    }
  }

  public open(tab: ProfileTab = 'profile'): void {
    this.uploadError = '';
    this.activeTab = tab;
    this.tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.profileTab === tab));
    this.modalEl.classList.remove('hidden');
    this.render();
  }

  public close(): void {
    // Ensure nickname never saves blank on close
    const trimmed = this.profile.nickname.trim().slice(0, 16);
    if (!trimmed) {
      this.profile.nickname = 'Runner';
      this.emit();
    } else if (trimmed !== this.profile.nickname) {
      this.profile.nickname = trimmed;
      this.emit();
    }
    this.modalEl.classList.add('hidden');
  }

  public isOpen(): boolean {
    return !this.modalEl.classList.contains('hidden');
  }

  private emit(): void {
    this.onSave({ ...this.profile });
  }

  private render(): void {
    this.contentEl.innerHTML = '';
    if (this.activeTab === 'profile') {
      this.renderProfileTab();
    } else {
      this.renderAchievementsTab();
    }
  }

  private renderProfileTab(): void {
    const frameDef = AVATAR_FRAMES.find((f) => f.id === this.profile.avatarFrame) || AVATAR_FRAMES[0];
    const avatarUrl = resolveProfileAvatarUrl(this.profile);

    // Live Player Banner Preview
    const banner = document.createElement('div');
    banner.className = 'profile-banner-preview';
    const avatarBg = avatarUrl
      ? `url('${avatarUrl}') center/cover no-repeat`
      : `linear-gradient(135deg, ${this.customization.bodyColor} 55%, ${this.customization.accentColor} 55%)`;

    banner.innerHTML = `
      <div class="banner-avatar" style="background: ${avatarBg}; border-color: ${frameDef.border}; box-shadow: 0 0 14px ${frameDef.glow};"></div>
      <div class="banner-meta">
        <div class="banner-top-row">
          <strong id="preview-prof-name">${this.escapeHtml(this.profile.nickname)}</strong>
          <span class="banner-title-chip" id="preview-prof-title">${this.escapeHtml(this.profile.title)}</span>
        </div>
        <div class="banner-bio" id="preview-prof-bio">${this.escapeHtml(this.profile.bio || 'Siap menaklukkan lintasan langit')}</div>
      </div>
    `;
    this.contentEl.appendChild(banner);

    // Avatar Source Section: Upload from Device OR Pick System Avatar
    const avatarSec = document.createElement('div');
    avatarSec.className = 'setting-row';

    const avatarHead = document.createElement('div');
    avatarHead.className = 'setting-row-head';
    avatarHead.innerHTML = `<div><div class="setting-title">Foto Profil</div><div class="setting-desc">Unggah foto dari perangkat Anda atau pilih avatar sistem</div></div>`;

    const uploadControls = document.createElement('div');
    uploadControls.className = 'avatar-upload-actions';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        this.uploadError = '';
        const dataUrl = await compressAvatarFile(file);
        this.profile.avatarType = 'upload';
        this.profile.avatarUploadDataUrl = dataUrl;
        soundFX.checkpoint();
        this.emit();
        this.render();
      } catch (err) {
        this.uploadError = (err as Error).message || 'Gagal mengunggah gambar';
        this.render();
      }
    });

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'btn btn-primary btn-sm';
    uploadBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg> Unggah Foto`;
    uploadBtn.addEventListener('click', () => {
      soundFX.click();
      fileInput.click();
    });

    uploadControls.append(fileInput, uploadBtn);
    avatarHead.appendChild(uploadControls);
    avatarSec.appendChild(avatarHead);

    if (this.uploadError) {
      const errEl = document.createElement('div');
      errEl.className = 'error-banner';
      errEl.textContent = this.uploadError;
      avatarSec.appendChild(errEl);
    }

    const avatarGrid = document.createElement('div');
    avatarGrid.className = 'avatar-picker-grid';

    // Uploaded photo tile (if user uploaded one)
    if (this.profile.avatarUploadDataUrl) {
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = `avatar-pick-btn ${this.profile.avatarType === 'upload' ? 'selected' : ''}`;
      upBtn.title = 'Foto dari perangkat';
      upBtn.innerHTML = `<img src="${this.profile.avatarUploadDataUrl}" alt="Foto Saya" /><span>Foto Saya</span>`;
      upBtn.addEventListener('click', () => {
        soundFX.click();
        this.profile.avatarType = 'upload';
        this.emit();
        this.render();
      });
      avatarGrid.appendChild(upBtn);
    }

    // Outfit-color swatch option
    const outfitBtn = document.createElement('button');
    outfitBtn.type = 'button';
    outfitBtn.className = `avatar-pick-btn ${this.profile.avatarType === 'outfit' ? 'selected' : ''}`;
    outfitBtn.innerHTML = `<div class="avatar-outfit-fill" style="background: linear-gradient(135deg, ${this.customization.bodyColor} 55%, ${this.customization.accentColor} 55%);"></div><span>Warna Kostum</span>`;
    outfitBtn.addEventListener('click', () => {
      soundFX.click();
      this.profile.avatarType = 'outfit';
      this.emit();
      this.render();
    });
    avatarGrid.appendChild(outfitBtn);

    // 8 Built-in System Avatars
    for (const av of SYSTEM_AVATARS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel = this.profile.avatarType === 'preset' && this.profile.avatarPresetId === av.id;
      btn.className = `avatar-pick-btn ${isSel ? 'selected' : ''}`;
      btn.innerHTML = `<img src="${av.url}" alt="${av.label}" /><span>${av.label}</span>`;
      btn.addEventListener('click', () => {
        soundFX.click();
        this.profile.avatarType = 'preset';
        this.profile.avatarPresetId = av.id;
        this.emit();
        this.render();
      });
      avatarGrid.appendChild(btn);
    }

    avatarSec.appendChild(avatarGrid);
    this.contentEl.appendChild(avatarSec);

    // Nickname & Bio inputs
    const formGrid = document.createElement('div');
    formGrid.className = 'profile-form-grid';

    const nickField = document.createElement('div');
    nickField.className = 'setting-row';
    nickField.innerHTML = `<div class="setting-title">Nickname</div>`;
    const nickInput = document.createElement('input');
    nickInput.id = 'profile-nickname-input';
    nickInput.type = 'text';
    nickInput.className = 'text-input';
    nickInput.maxLength = 16;
    nickInput.autocomplete = 'off';
    nickInput.spellcheck = false;
    nickInput.value = this.profile.nickname;
    nickInput.placeholder = 'Nama pemain';
    nickInput.addEventListener('input', () => {
      const raw = nickInput.value.slice(0, 16);
      this.profile.nickname = raw;
      const el = document.getElementById('preview-prof-name');
      if (el) el.textContent = raw.trim() || 'Runner';
      const cleaned = raw.trim();
      if (cleaned.length > 0) {
        this.onSave({ ...this.profile, nickname: cleaned });
      }
    });
    nickInput.addEventListener('blur', () => {
      const cleaned = nickInput.value.trim().slice(0, 16) || 'Runner';
      nickInput.value = cleaned;
      this.profile.nickname = cleaned;
      const el = document.getElementById('preview-prof-name');
      if (el) el.textContent = cleaned;
      this.emit();
    });
    nickField.appendChild(nickInput);

    const bioField = document.createElement('div');
    bioField.className = 'setting-row';
    bioField.innerHTML = `<div class="setting-title">Bio / Moto</div>`;
    const bioInput = document.createElement('input');
    bioInput.id = 'profile-bio-input';
    bioInput.type = 'text';
    bioInput.className = 'text-input';
    bioInput.maxLength = 48;
    bioInput.autocomplete = 'off';
    bioInput.spellcheck = false;
    bioInput.value = this.profile.bio;
    bioInput.placeholder = 'Tulis moto balapanmu...';
    bioInput.addEventListener('input', () => {
      const raw = bioInput.value.slice(0, 48);
      this.profile.bio = raw;
      const el = document.getElementById('preview-prof-bio');
      if (el) el.textContent = raw || 'Siap menaklukkan lintasan langit';
      this.onSave({
        ...this.profile,
        nickname: this.profile.nickname.trim().slice(0, 16) || 'Runner',
        bio: raw,
      });
    });
    bioField.appendChild(bioInput);

    formGrid.append(nickField, bioField);
    this.contentEl.appendChild(formGrid);

    // Avatar Frame selector
    const frameSection = document.createElement('div');
    frameSection.className = 'setting-row';
    frameSection.innerHTML = `<div class="setting-title">Bingkai Avatar</div>`;
    const frameRow = document.createElement('div');
    frameRow.className = 'frame-picker-row';
    for (const f of AVATAR_FRAMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `frame-chip ${this.profile.avatarFrame === f.id ? 'active' : ''}`;
      btn.innerHTML = `<span class="frame-swatch" style="border-color: ${f.border}; box-shadow: 0 0 8px ${f.glow};"></span><span>${f.label}</span>`;
      btn.addEventListener('click', () => {
        soundFX.click();
        this.profile.avatarFrame = f.id as AvatarFrameId;
        this.emit();
        this.render();
      });
      frameRow.appendChild(btn);
    }
    frameSection.appendChild(frameRow);
    this.contentEl.appendChild(frameSection);

    // Title selector
    const titleSection = document.createElement('div');
    titleSection.className = 'setting-row';
    titleSection.innerHTML = `<div class="setting-title">Gelar Profil (Buka lewat Achievement)</div>`;
    const titleGrid = document.createElement('div');
    titleGrid.className = 'title-picker-grid';

    for (const t of PROFILE_TITLES) {
      const unlocked = !t.requiredAchievement || achievementManager.isUnlocked(t.requiredAchievement);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = !unlocked;
      btn.className = `title-chip ${this.profile.title === t.label ? 'active' : ''} ${!unlocked ? 'locked' : ''}`;
      btn.textContent = unlocked ? t.label : `${t.label} (Terkunci)`;
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        soundFX.click();
        this.profile.title = t.label;
        this.emit();
        this.render();
      });
      titleGrid.appendChild(btn);
    }
    titleSection.appendChild(titleGrid);
    this.contentEl.appendChild(titleSection);

    // Career Statistics
    const s = achievementManager.stats;
    const statsSection = document.createElement('div');
    statsSection.className = 'setting-row';
    statsSection.innerHTML = `
      <div class="setting-title">Statistik Karier</div>
      <div class="stats-grid">
        <div class="stat-tile"><strong class="mono">${s.matchesPlayed}</strong><span>Match</span></div>
        <div class="stat-tile"><strong class="mono">${s.wins}</strong><span>Juara #1</span></div>
        <div class="stat-tile"><strong class="mono">${s.roundsQualified}</strong><span>Finis</span></div>
        <div class="stat-tile"><strong class="mono">${s.shortcutsUsed}</strong><span>Shortcut</span></div>
        <div class="stat-tile"><strong class="mono">${s.totalDives}</strong><span>Total Dive</span></div>
        <div class="stat-tile"><strong class="mono">${s.bestSkyDashSec !== null ? `${s.bestSkyDashSec.toFixed(1)}d` : '-'}</strong><span>Rekor Sky Dash</span></div>
      </div>
    `;
    this.contentEl.appendChild(statsSection);
  }

  private renderAchievementsTab(): void {
    const unlockedCount = achievementManager.getUnlockedCount();
    const total = ACHIEVEMENTS.length;
    const pct = Math.round((unlockedCount / total) * 100);

    const summary = document.createElement('div');
    summary.className = 'ach-summary';
    summary.innerHTML = `
      <div class="ach-summary-top">
        <strong>Progres Pencapaian</strong>
        <span class="mono">${unlockedCount} / ${total} (${pct}%)</span>
      </div>
      <div class="ach-progress-track"><div class="ach-progress-fill" style="width: ${pct}%"></div></div>
    `;
    this.contentEl.appendChild(summary);

    const list = document.createElement('div');
    list.className = 'ach-list';

    for (const ach of ACHIEVEMENTS) {
      const unlocked = achievementManager.isUnlocked(ach.id);
      const prog = ach.getProgress(achievementManager.stats);
      const ratio = Math.min(100, Math.round((prog / ach.target) * 100));

      const card = document.createElement('div');
      card.className = `ach-card ${unlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="ach-icon ${unlocked ? 'unlocked' : ''}">${ACH_ICONS[ach.icon]}</div>
        <div class="ach-body">
          <div class="ach-top-row">
            <strong>${ach.title}</strong>
            <span class="ach-status-tag ${unlocked ? 'done' : ''}">${unlocked ? 'Terbuka' : ach.formatProgress(achievementManager.stats)}</span>
          </div>
          <div class="ach-desc">${ach.description}</div>
          <div class="ach-meta-row">
            <div class="ach-mini-bar"><div style="width: ${unlocked ? 100 : ratio}%"></div></div>
            <span class="ach-reward">Gelar: ${ach.rewardTitle}</span>
          </div>
        </div>
      `;
      list.appendChild(card);
    }

    this.contentEl.appendChild(list);
  }

  private escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
