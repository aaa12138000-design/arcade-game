// All sound is synthesized with WebAudio: no audio files, no network.
// The engine stays silent until the first user gesture creates the context.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = 0;
    this.musicStep = 0;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 0.25;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // Higher combos sing higher: the pitch is the reward for the streak.
  catchFruit(combo, bonus) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 12));
    this.tone(base, 0.09, 'sine', 0.32);
    this.tone(base * 1.5, 0.12, 'sine', 0.2);
    if (bonus) this.tone(base * 2, 0.16, 'triangle', 0.22);
  }

  comet() {
    this.tone(880, 0.1, 'sine', 0.3, 1760);
    this.tone(1320, 0.18, 'sine', 0.2, 2640);
  }

  graze() {
    this.tone(1400, 0.07, 'square', 0.12);
  }

  shardHit() {
    this.noise(0.25, 0.5, 900);
    this.tone(160, 0.3, 'sawtooth', 0.35, 55);
  }

  miss() {
    this.tone(220, 0.12, 'sine', 0.14, 140);
  }

  dash() {
    this.noise(0.14, 0.2, 3200);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.25), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.34, 'triangle', 0.28), i * 170);
    });
  }

  start() {
    this.tone(330, 0.1, 'triangle', 0.25);
    setTimeout(() => this.tone(494, 0.12, 'triangle', 0.25), 90);
    setTimeout(() => this.tone(659, 0.2, 'triangle', 0.25), 180);
  }

  // A quiet two-bar bass pulse. update() is called from the game loop.
  update(dt, playing) {
    if (!this.ctx || this.muted) return;
    if (!playing) {
      this.musicTimer = 0;
      this.musicStep = 0;
      return;
    }
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.23;
    const bass = [110, 0, 130.8, 0, 98, 0, 130.8, 146.8];
    const note = bass[this.musicStep % bass.length];
    if (note) this.tone(note, 0.2, 'sine', 0.1);
    if (this.musicStep % 4 === 2) this.noise(0.03, 0.05, 6000);
    this.musicStep++;
  }
}
