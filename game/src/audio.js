// Procedural WebAudio: engine drone, wind wash, radio blips, ring chime.
// No external files. M toggles mute.

export class KestrelAudio {
  constructor() { this.ctx = null; this.muted = false; this.engineOsc = null; this.windGain = null; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      const ctx = this.ctx;
      this.master = ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(ctx.destination);
      // Engine: two detuned saws through a lowpass.
      this.engineOsc = ctx.createOscillator(); this.engineOsc.type = 'sawtooth'; this.engineOsc.frequency.value = 55;
      this.engineOsc2 = ctx.createOscillator(); this.engineOsc2.type = 'square'; this.engineOsc2.frequency.value = 28;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
      this.engineOsc.connect(lp); this.engineOsc2.connect(lp); lp.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engineOsc.start(); this.engineOsc2.start();
      // Wind: filtered noise buffer.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
      this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
      src.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
      src.start();
    } catch { this.ctx = null; }
  }
  setFlight(throttle, speedKt, airborne) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = 48 + throttle * 95;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm / 2, t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.02 + throttle * 0.075, t, 0.1);
    this.windGain.gain.setTargetAtTime(this.muted ? 0 : Math.min(0.09, speedKt / 1600) * (airborne ? 1 : 0.35), t, 0.15);
  }
  blip(freq, dur, type = 'sine', vol = 0.12) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(ctx.currentTime + dur);
  }
  radioCall() { this.blip(1180, 0.09, 'square', 0.05); setTimeout(() => this.blip(880, 0.12, 'square', 0.05), 110); }
  ringChime() { this.blip(880, 0.16); setTimeout(() => this.blip(1318, 0.24), 90); }
  alarm() { this.blip(660, 0.14, 'triangle', 0.14); }
  touchdown() { this.blip(90, 0.3, 'sine', 0.22); }
  crash() { this.blip(55, 0.7, 'sawtooth', 0.25); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.3), i * 120)); }
  toggleMute() { this.muted = !this.muted; if (this.muted && this.ctx) { this.engineGain.gain.value = 0; this.windGain.gain.value = 0; } return this.muted; }
}
