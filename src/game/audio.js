// Tiny WebAudio synth for game feedback — no external assets required.
export class AudioFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }
  _ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (_) { this.enabled = false; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  _blip(freq, dur, type = 'square', gain = 0.08, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  swing() { this._blip(220, 0.12, 'sawtooth', 0.05, 120); }
  hit() { this._blip(540, 0.08, 'square', 0.07, 320); }
  kill() { this._blip(180, 0.3, 'sawtooth', 0.09, 60); }
  hurt() { this._blip(140, 0.25, 'sawtooth', 0.1, 70); }
  pickup() { this._blip(660, 0.1, 'triangle', 0.08, 990); }
  key() { this._blip(880, 0.18, 'triangle', 0.08, 1320); }
  error() { this._blip(160, 0.2, 'square', 0.07, 110); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._blip(f, 0.3, 'triangle', 0.09), i * 160)); }
}
