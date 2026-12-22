// All sound is synthesised live: a buzzy little engine, drift hiss,
// item jingles and a bouncy four-chord loop. No audio files at all.
export class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch follows speed.
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineOsc.connect(filter); this.engineOsc2.connect(filter);
    filter.connect(this.engineGain); this.engineGain.connect(this.master);
    this.engineOsc.start(); this.engineOsc2.start();
    // Drift hiss: looped noise, gain opened while sliding.
    const len = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const hissFilter = this.ctx.createBiquadFilter();
    hissFilter.type = 'bandpass'; hissFilter.frequency.value = 2400;
    this.hissGain = this.ctx.createGain();
    this.hissGain.gain.value = 0;
    noise.connect(hissFilter); hissFilter.connect(this.hissGain);
    this.hissGain.connect(this.master);
    noise.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  setEngine(speedRatio, drifting, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freq = 55 + speedRatio * 165;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(freq * 0.5 + 2, t, 0.06);
    this.engineGain.gain.setTargetAtTime(racing ? 0.055 + speedRatio * 0.05 : 0, t, 0.1);
    this.hissGain.gain.setTargetAtTime(drifting && racing ? 0.06 : 0, t, 0.05);
  }

  tone(freq, dur, type = 'square', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  beep(final) { this.tone(final ? 880 : 440, final ? 0.55 : 0.22, 'square', 0.2); }
  pickup() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.2, null, i * 0.07)); }
  boost() { this.tone(300, 0.5, 'sawtooth', 0.14, 980); }
  shieldUp() { this.tone(520, 0.35, 'sine', 0.22, 1040); }
  launch() { this.tone(900, 0.3, 'square', 0.13, 240); }
  splat() { this.tone(220, 0.3, 'sine', 0.24, 60); }
  thud() { this.tone(120, 0.25, 'sine', 0.3, 45); }
  spin() { this.tone(700, 0.7, 'square', 0.15, 140); }
  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.34, 'triangle', 0.22, null, i * 0.16));
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    // Cheerful loop in C: bass roots under a skipping pentatonic lead.
    const roots = [131, 110, 87, 98];
    const lead = [523, 587, 659, 784, 659, 587, 523, 587,
      440, 523, 587, 659, 587, 523, 440, 392,
      349, 440, 523, 587, 523, 440, 349, 440,
      392, 494, 587, 784, 587, 494, 392, 494];
    const tick = () => {
      if (this.muted) return;
      const bar = Math.floor(this.step / 8) % 4;
      if (this.step % 2 === 0) this.tone(roots[bar], 0.24, 'triangle', 0.15);
      if (this.step % 4 === 2) this.tone(roots[bar] * 2, 0.18, 'triangle', 0.08);
      this.tone(lead[this.step % 32], 0.17, 'square', 0.045);
      this.step++;
    };
    tick();
    this.musicTimer = setInterval(tick, 228);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
