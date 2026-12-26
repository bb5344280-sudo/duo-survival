import { useGameStore } from '../store/useGameStore';

class SoundEngine {
  private ctx: AudioContext | null = null;

  private getCtx(): AudioContext | null {
    if (!useGameStore.getState().soundEnabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.12) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playChop() {
    this.playTone(140, 0.08, 'triangle', 0.2);
    setTimeout(() => this.playTone(95, 0.06, 'square', 0.1), 30);
  }

  playMine() {
    this.playTone(520, 0.07, 'square', 0.12);
    setTimeout(() => this.playTone(380, 0.08, 'triangle', 0.12), 35);
  }

  playGather() {
    this.playTone(440, 0.06, 'sine', 0.1);
    setTimeout(() => this.playTone(620, 0.08, 'sine', 0.1), 50);
  }

  playCraft() {
    this.playTone(330, 0.08, 'triangle', 0.15);
    setTimeout(() => this.playTone(440, 0.08, 'triangle', 0.15), 80);
    setTimeout(() => this.playTone(660, 0.14, 'triangle', 0.15), 160);
  }

  playHit() {
    this.playTone(110, 0.15, 'sawtooth', 0.2);
  }

  playStep() {
    this.playTone(80 + Math.random() * 20, 0.04, 'sine', 0.04);
  }

  playWarning() {
    this.playTone(220, 0.2, 'sawtooth', 0.12);
    setTimeout(() => this.playTone(180, 0.25, 'sawtooth', 0.12), 200);
  }
}

export const soundEngine = new SoundEngine();
