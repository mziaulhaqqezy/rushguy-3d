import type { ControlScheme } from '../storage';

export class TouchControls {
  private container = document.getElementById('touch-controls')!;
  private base = document.getElementById('touch-joystick-base')!;
  private knob = document.getElementById('touch-joystick-knob')!;
  private jumpBtn = document.getElementById('btn-touch-jump')!;
  private diveBtn = document.getElementById('btn-touch-dive')!;

  public moveX = 0;
  public moveY = 0;

  private activeTouchId: number | null = null;
  private maxRadius = 44;
  private shouldBeVisible = false;
  private scheme: ControlScheme = 'auto';
  private autoTouchDetected: boolean;

  constructor(callbacks: { onJump: () => void; onDive: () => void }) {
    const coarseOnly =
      window.matchMedia('(pointer: coarse)').matches &&
      !window.matchMedia('(pointer: fine)').matches;
    const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const hasTouch = navigator.maxTouchPoints > 0;
    this.autoTouchDetected = coarseOnly || mobileUA || (hasTouch && window.innerWidth <= 900);

    window.addEventListener('keydown', () => {
      if (this.scheme === 'auto' && this.autoTouchDetected) {
        this.autoTouchDetected = false;
        this.applyVisibility();
      }
    });

    window.addEventListener('pointerdown', (e) => {
      if (this.scheme !== 'auto') return;
      if (e.pointerType === 'mouse' && this.autoTouchDetected) {
        this.autoTouchDetected = false;
        this.applyVisibility();
      } else if (
        e.pointerType === 'touch' &&
        !this.autoTouchDetected &&
        (coarseOnly || mobileUA || window.innerWidth <= 900)
      ) {
        this.autoTouchDetected = true;
        this.applyVisibility();
      }
    });

    this.base.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        if (this.activeTouchId !== null) return;
        const touch = e.changedTouches[0];
        this.activeTouchId = touch.identifier;
        this.updateStick(touch.clientX, touch.clientY);
      },
      { passive: false }
    );

    this.base.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.activeTouchId) {
            this.updateStick(t.clientX, t.clientY);
          }
        }
      },
      { passive: false }
    );

    const resetStick = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.activeTouchId) {
          this.activeTouchId = null;
          this.moveX = 0;
          this.moveY = 0;
          this.knob.style.transform = 'translate(0px, 0px)';
        }
      }
    };

    this.base.addEventListener('touchend', resetStick);
    this.base.addEventListener('touchcancel', resetStick);

    this.jumpBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        callbacks.onJump();
      },
      { passive: false }
    );

    this.diveBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        callbacks.onDive();
      },
      { passive: false }
    );

    this.applyVisibility();
  }

  public setControlScheme(scheme: ControlScheme): void {
    this.scheme = scheme;
    this.applyVisibility();
  }

  private updateStick(clientX: number, clientY: number): void {
    const rect = this.base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.moveX = dx / this.maxRadius;
    this.moveY = dy / this.maxRadius;
  }

  private applyVisibility(): void {
    const active =
      this.scheme === 'touch'
        ? true
        : this.scheme === 'pc'
          ? false
          : this.autoTouchDetected;
    const show = this.shouldBeVisible && active;
    this.container.classList.toggle('hidden', !show);
    if (!show) {
      this.moveX = 0;
      this.moveY = 0;
      this.activeTouchId = null;
      this.knob.style.transform = 'translate(0px, 0px)';
    }
  }

  public setVisible(visible: boolean): void {
    this.shouldBeVisible = visible;
    this.applyVisibility();
  }

  public setKartMode(isKart: boolean): void {
    this.jumpBtn.classList.toggle('hidden', isKart);
    this.diveBtn.textContent = isKart ? 'NOS' : 'DIVE';
  }
}
