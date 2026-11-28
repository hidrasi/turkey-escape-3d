// Gobble Escape — every sound is synthesized with WebAudio.
// No audio files: gobbles, footsteps, the farmer's shouts, wind, pickups,
// crashes and fanfares are all oscillators and filtered noise.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.windGain = null;
    this.windFilter = null;
  }

  // Must be called from a user gesture at least once (browser autoplay rule).
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWind();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // A short oscillator blip with an envelope.
  blip({ type = 'sine', from = 440, to = 440, duration = 0.15, volume = 0.3, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.now() + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  // Looping brown-ish wind noise; its gain follows the running speed.
  startWind() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 420;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;
    source.connect(this.windFilter).connect(this.windGain).connect(this.master);
    source.start();
  }

  setWindLevel(level) {
    if (this.windGain) this.windGain.gain.value = 0.03 + level * 0.09;
    if (this.windFilter) this.windFilter.frequency.value = 320 + level * 500;
  }

  // The turkey's gobble: three fast descending "gob-gob-gob" pulses.
  gobble() {
    if (!this.ctx) return;
    for (let i = 0; i < 3; i++) {
      this.blip({ type: 'sawtooth', from: 320 - i * 40, to: 140, duration: 0.09, volume: 0.22, when: i * 0.11 });
      this.blip({ type: 'square', from: 640 - i * 60, to: 300, duration: 0.06, volume: 0.08, when: i * 0.11 });
    }
  }

  footstep() {
    this.blip({ type: 'triangle', from: 180, to: 70, duration: 0.07, volume: 0.12 });
  }

  // The farmer yelling "Come back here!" — a gruff two-note shout.
  farmerShout() {
    if (!this.ctx) return;
    this.blip({ type: 'sawtooth', from: 140, to: 90, duration: 0.28, volume: 0.3 });
    this.blip({ type: 'sawtooth', from: 170, to: 110, duration: 0.22, volume: 0.26, when: 0.3 });
  }

  pickup() {
    this.blip({ type: 'sine', from: 660, to: 660, duration: 0.08, volume: 0.25 });
    this.blip({ type: 'sine', from: 990, to: 990, duration: 0.14, volume: 0.25, when: 0.07 });
  }

  crash() {
    this.blip({ type: 'sawtooth', from: 220, to: 40, duration: 0.3, volume: 0.4 });
    this.blip({ type: 'triangle', from: 90, to: 35, duration: 0.35, volume: 0.35, when: 0.02 });
  }

  jump() {
    this.blip({ type: 'sine', from: 280, to: 620, duration: 0.16, volume: 0.18 });
  }

  stageClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      this.blip({ type: 'triangle', from: freq, to: freq, duration: 0.22, volume: 0.28, when: i * 0.12 });
    });
  }

  escapedFanfare() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((freq, i) => {
      this.blip({ type: 'triangle', from: freq, to: freq, duration: 0.3, volume: 0.3, when: i * 0.14 });
    });
    this.gobble();
  }

  caughtSting() {
    const notes = [392, 370, 349, 311];
    notes.forEach((freq, i) => {
      this.blip({ type: 'sawtooth', from: freq, to: freq * 0.94, duration: 0.4, volume: 0.22, when: i * 0.22 });
    });
  }
}
