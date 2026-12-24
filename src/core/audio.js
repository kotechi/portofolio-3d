// Semua suara disintesis langsung, tanpa file audio.
export class Sound {
  constructor() { this.on = localStorage.getItem('sfx') !== 'off'; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = this.c = new C();
    this.out = c.createGain(); this.out.gain.value = this.on ? 0.5 : 0; this.out.connect(c.destination);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBufferSource(); r.buffer = n; r.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.4;
    this.rainG = c.createGain(); this.rainG.gain.value = 0; r.connect(f).connect(this.rainG).connect(this.out); r.start();
  }
  toggle() {
    this.on = !this.on; localStorage.setItem('sfx', this.on ? 'on' : 'off');
    if (this.c) this.out.gain.setTargetAtTime(this.on ? 0.5 : 0, this.c.currentTime, 0.03);
    return this.on;
  }
  tone(f0, f1, len, type = 'square', vol = 0.15, delay = 0) {
    if (!this.c || !this.on) return;
    const t = this.c.currentTime + delay, o = this.c.createOscillator(), g = this.c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len);
  }
  hiss(len, freq, vol = 0.2) {
    if (!this.c || !this.on) return;
    const t = this.c.currentTime, s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain();
    s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + len);
  }
  rain(v) { if (this.c) this.rainG.gain.setTargetAtTime(v * 0.12, this.c.currentTime, 0.3); }
  play(n) {
    const s = this;
    ({
      step: () => s.hiss(0.05, 700, 0.07),
      jump: () => s.tone(240, 620, 0.16, 'square', 0.07),
      land: () => s.hiss(0.12, 400, 0.2),
      pow: () => { s.hiss(0.18, 1400, 0.35); s.tone(170, 50, 0.2, 'sawtooth', 0.16); },
      splat: () => { s.hiss(0.22, 900, 0.4); s.tone(500, 80, 0.2, 'sine', 0.25); },
      coin: () => { s.tone(880, 880, 0.08, 'square', 0.07); s.tone(1318, 1318, 0.25, 'square', 0.07, 0.08); },
      open: () => { s.hiss(0.16, 5000, 0.12); s.tone(330, 660, 0.12, 'triangle', 0.14); },
      close: () => { s.hiss(0.12, 3000, 0.1); s.tone(560, 280, 0.1, 'triangle', 0.12); },
      wipe: () => s.hiss(0.4, 2400, 0.16),
      ink: () => { s.hiss(1.1, 1600, 0.3); s.tone(90, 45, 0.7, 'sine', 0.4); [392, 523, 659, 880].forEach((f, i) => s.tone(f, f * 1.01, 0.35, 'triangle', 0.09, 0.12 + i * 0.12)); },
      honk: () => { for (const d of [0, 0.22]) { s.tone(430, 425, 0.15, 'sawtooth', 0.1, d); s.tone(540, 535, 0.15, 'sawtooth', 0.08, d); } },
      win: () => [523, 659, 784, 1046].forEach((f, i) => s.tone(f, f, 0.22, 'square', 0.08, i * 0.1)),
      fall: () => s.tone(900, 120, 0.8, 'sine', 0.16),
      lose: () => s.tone(300, 70, 0.5, 'square', 0.1),
    })[n]?.();
  }
}
