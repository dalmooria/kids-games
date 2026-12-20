class SoundManager {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  public setSettings(soundEnabled: boolean, bgmEnabled: boolean): void {
    this.soundEnabled = soundEnabled;
    this.bgmEnabled = bgmEnabled;
    if (!bgmEnabled) {
      this.stopBgm();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
    slideTo?: number
  ): void {
    if (!this.soundEnabled) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playStar(combo = 0): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const f = scale[Math.min(combo, scale.length - 1)];
    this.playTone(f, 0.14, 'triangle', 0.16, 0);
    this.playTone(f * 1.5, 0.12, 'sine', 0.09, 0.045);
  }

  public playJump(): void {
    this.playTone(290, 0.22, 'sine', 0.18, 0, 680);
    this.playTone(420, 0.14, 'triangle', 0.08, 0.04, 820);
  }

  public playJumpBonus(): void {
    this.playTone(659.25, 0.1, 'triangle', 0.14, 0);
    this.playTone(987.77, 0.16, 'triangle', 0.15, 0.07);
  }

  public playBump(): void {
    // Soft cute cartoon boing, never scary
    this.playTone(230, 0.18, 'triangle', 0.18, 0, 125);
    this.playTone(170, 0.16, 'sine', 0.12, 0.06, 100);
  }

  public playSmash(): void {
    this.playTone(440, 0.12, 'triangle', 0.16, 0, 880);
    this.playTone(660, 0.15, 'sine', 0.12, 0.05, 1100);
  }

  public playRainbowBoost(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.14, idx * 0.045);
    });
  }

  public playHeal(): void {
    this.playTone(587.33, 0.14, 'sine', 0.15, 0);
    this.playTone(783.99, 0.16, 'sine', 0.15, 0.08);
    this.playTone(1046.5, 0.22, 'triangle', 0.15, 0.16);
  }

  public playMagnet(): void {
    this.playTone(440, 0.14, 'sine', 0.13, 0, 740);
    this.playTone(660, 0.18, 'triangle', 0.12, 0.08, 990);
  }

  public playHorn(notes: number[]): void {
    notes.forEach((n, idx) => {
      this.playTone(n, 0.13, 'triangle', 0.14, idx * 0.07);
    });
  }

  public playButton(): void {
    this.playTone(620, 0.08, 'sine', 0.11, 0, 780);
  }

  public playGiftTap(step: number): void {
    const base = 440 + step * 140;
    this.playTone(base, 0.14, 'triangle', 0.18, 0, base * 1.18);
  }

  public playClearFanfare(): void {
    const melody = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.36, d: 0.36 },
      { f: 783.99, t: 0.56, d: 0.12 },
      { f: 1046.5, t: 0.70, d: 0.45 },
    ];
    for (const m of melody) {
      this.playTone(m.f, m.d, 'triangle', 0.16, m.t);
      this.playTone(m.f * 0.5, m.d, 'sine', 0.08, m.t);
    }
  }

  public startBgm(): void {
    if (!this.bgmEnabled || !this.soundEnabled) return;
    if (this.bgmTimer !== null) return;
    this.unlock();

    // Cheerful gentle music-box driving melody (Antarctic Adventure joyful vibe)
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99,
      659.25, 587.33, 523.25, 0,
      698.46, 880.0, 783.99, 659.25,
      587.33, 659.25, 783.99, 880.0,
      1046.5, 880.0, 783.99, 659.25,
      587.33, 783.99, 523.25, 0,
    ];
    const bass = [
      261.63, 0, 329.63, 0,
      349.23, 0, 392.0, 0,
      261.63, 0, 329.63, 0,
      392.0, 0, 261.63, 0,
      349.23, 0, 261.63, 0,
      293.66, 0, 392.0, 0,
      261.63, 0, 349.23, 0,
      392.0, 0, 261.63, 0,
    ];

    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.soundEnabled) {
        this.stopBgm();
        return;
      }
      // 게임방이 쉬는 화면을 띄운 동안에는 음악도 쉰다
      if (document.documentElement.hasAttribute('data-hub-paused')) return;
      const idx = this.bgmStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m > 0) this.playTone(m, 0.16, 'triangle', 0.045, 0);
      if (b > 0) this.playTone(b, 0.2, 'sine', 0.035, 0);
      this.bgmStep++;
    }, 235);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundManager = new SoundManager();
