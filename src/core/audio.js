// Moteur sonore entièrement synthétisé (aucun fichier audio) : nappe spatiale,
// bips de transmission, radar, battement du cristal, bruit de tempête.
export class Audio {
  constructor() { this.on = false; this.ready = false; }

  init() {
    if (this.ready) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);

    // réverbération générée
    this.verb = ctx.createConvolver();
    const len = ctx.sampleRate * 3.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    this.verb.buffer = ir;
    this.verbGain = ctx.createGain(); this.verbGain.gain.value = 0.55;
    this.verb.connect(this.verbGain).connect(this.master);

    // nappe
    this.droneFilter = ctx.createBiquadFilter(); this.droneFilter.type = 'lowpass'; this.droneFilter.frequency.value = 380; this.droneFilter.Q.value = 6;
    this.droneGain = ctx.createGain(); this.droneGain.gain.value = 0.05;
    for (const [f, type] of [[55, 'sawtooth'], [55.3, 'sawtooth'], [82.4, 'triangle'], [110.2, 'sine']]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(this.droneFilter); o.start();
    }
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = 0.05; lfoG.gain.value = 140; lfo.connect(lfoG).connect(this.droneFilter.frequency); lfo.start();
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.master); this.droneGain.connect(this.verb);

    // bruit (tempête, interférences)
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
    this.noiseFilter = ctx.createBiquadFilter(); this.noiseFilter.type = 'bandpass'; this.noiseFilter.frequency.value = 900; this.noiseFilter.Q.value = .7;
    this.noiseGain = ctx.createGain(); this.noiseGain.gain.value = 0;
    noise.connect(this.noiseFilter).connect(this.noiseGain).connect(this.master); noise.start();
    this.ready = true;
  }

  get t() { return this.ctx.currentTime; }

  toggle(force) {
    this.init();
    if (!this.ready) return false;
    this.on = force ?? !this.on;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.master.gain.cancelScheduledValues(this.t);
    this.master.gain.setTargetAtTime(this.on ? 0.9 : 0, this.t, 0.4);
    return this.on;
  }

  env(node, peak, a, d) {
    const g = node.gain;
    g.setValueAtTime(0, this.t); g.linearRampToValueAtTime(peak, this.t + a); g.exponentialRampToValueAtTime(0.0001, this.t + a + d);
  }

  tone(freq, { type = 'sine', peak = 0.12, a = 0.005, d = 0.5, wet = true, glide } = {}) {
    if (!this.on) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, this.t + a + d);
    o.connect(g).connect(this.master); if (wet) g.connect(this.verb);
    this.env(g, peak, a, d); o.start(); o.stop(this.t + a + d + 0.1);
  }

  ping() { this.tone(1760, { peak: 0.06, d: 0.25 }); setTimeout(() => this.tone(2637, { peak: 0.05, d: 0.6 }), 90); }
  tick() { this.tone(3200 + Math.random() * 400, { type: 'square', peak: 0.008, d: 0.02, wet: false }); }
  blip(i) { this.tone(400 + i * 900, { type: 'sine', peak: 0.03 + i * 0.08, d: 0.12 + i * 0.2 }); }
  beat(strong = 1) { this.tone(58, { type: 'sine', peak: 0.35 * strong, a: 0.01, d: 1.4, glide: 38 }); this.tone(880, { type: 'sine', peak: 0.03 * strong, a: 0.3, d: 2.5 }); }
  swell() {
    if (!this.on) return;
    for (const f of [220, 277.2, 329.6, 440, 554.4]) this.tone(f, { type: 'sine', peak: 0.04, a: 1.8, d: 4.5 });
  }
  whoosh() {
    if (!this.on) return;
    this.noiseFilter.frequency.setValueAtTime(200, this.t);
    this.noiseFilter.frequency.exponentialRampToValueAtTime(4000, this.t + 0.8);
    this.noiseGain.gain.setValueAtTime(0, this.t); this.noiseGain.gain.linearRampToValueAtTime(0.08, this.t + 0.3);
    this.noiseGain.gain.linearRampToValueAtTime(this.stormLevel || 0, this.t + 1);
  }
  storm(v) {
    this.stormLevel = v * 0.12;
    if (!this.ready) return;
    this.noiseFilter.frequency.setTargetAtTime(600 + v * 1400, this.t, 0.3);
    this.noiseGain.gain.setTargetAtTime(this.stormLevel, this.t, 0.3);
  }
  mood(name) {
    if (!this.ready) return;
    const f = { hero: 380, calm: 260, signal: 520, crystal: 900, eclipse: 160, final: 640 }[name] ?? 380;
    const g = { eclipse: 0.03, crystal: 0.06, final: 0.06 }[name] ?? 0.05;
    this.droneFilter.frequency.setTargetAtTime(f, this.t, 1.5);
    this.droneGain.gain.setTargetAtTime(g, this.t, 1.5);
  }
}
