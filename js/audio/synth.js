// Música chiptune y efectos sintetizados con Web Audio. Melodías propias como datos ("nota:pulsos", "-" = silencio).
const NOTES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const freq = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return m ? 440 * 2 ** ((NOTES[m[1]] + 12 * Number(m[2]) - 57) / 12) : 0; };
export const parseSeq = (str) => str.trim().split(/\s+/).map((t) => { const [n, b] = t.split(':'); return { f: n === '-' ? 0 : freq(n), b: Number(b ?? 1) }; });

// Unidad de tiempo = una corchea; un compás = 8 unidades. Cada pista: acordes por compás, melodía por compases separados con «|»
// (validada por tests), percusión por compás (k bombo, s caja, h charles, . silencio) y estilo de bajo/arpegio.
const CH = { '': [0, 4, 7], m: [0, 3, 7], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus: [0, 5, 7] };
const ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function chordNotes(sym) {
  const m = /^([A-G])([#b]?)(m7|m|7|sus)?$/.exec(sym); if (!m) throw new Error('Acorde «' + sym + '»');
  const r = ROOT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return { root: r, tones: CH[m[3] ?? ''].map((n) => r + n) };
}
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
export const parseBars = (str) => str.split('|').map(parseSeq);
export const barUnits = (bar) => bar.reduce((a, n) => a + n.b, 0);

export const TRACKS = {
  marcha: { name: 'Marcha', bpm: 124, duty: 0.25, arp: 'fast', bass: 'walk',
    chords: 'Am F C G Am F E E',
    lead: 'A4:2 C5:1 E5:1 A5:2 G5:1 E5:1 | F5:2 A5:1 F5:1 C5:2 A4:2 | G4:1 C5:1 E5:2 G5:2 E5:1 C5:1 | D5:2 G5:2 B4:2 D5:2 | A4:1 C5:1 E5:1 A5:1 C6:2 B5:1 A5:1 | A5:2 G5:1 F5:1 E5:2 C5:2 | E5:2 G#5:1 B5:1 G#5:2 E5:2 | E5:4 -:2 B4:1 G#4:1',
    drums: 'khshkhsh' },
  alba: { name: 'Alba', bpm: 150, duty: 0.5, arp: 'fast', bass: 'walk',
    chords: 'C G Am F C G F G',
    lead: 'C5:1 E5:1 G5:2 E5:1 G5:1 C6:2 | B5:2 G5:1 D5:1 G5:2 B4:2 | A4:1 C5:1 E5:2 A5:2 E5:1 C5:1 | A5:2 F5:2 C5:2 A4:2 | E5:1 G5:1 C6:2 B5:1 A5:1 G5:2 | B5:1 A5:1 G5:2 D5:2 B4:2 | A4:1 C5:1 F5:2 A5:2 G5:1 F5:1 | D5:2 G5:2 B5:2 D6:2',
    drums: 'kh.hshkh' },
  bruma: { name: 'Bruma', bpm: 92, duty: 0.125, arp: 'slow', bass: 'long',
    chords: 'Dm Bb C Am Dm Gm A A',
    lead: 'D4:3 F4:1 A4:3 -:1 | D5:2 C5:2 Bb4:3 -:1 | E4:3 G4:1 C5:3 -:1 | E5:2 D5:2 C5:2 A4:2 | D5:3 F5:1 A5:3 -:1 | G5:2 F5:2 D5:2 Bb4:2 | C#5:2 E5:2 A5:2 G5:2 | A5:4 E5:2 -:2',
    drums: 'k...s...' },
  titulo: { name: 'Título', bpm: 108, duty: 0.5, arp: 'slow', bass: 'walk',
    chords: 'G Em C D G Em Am D',
    lead: 'G4:2 B4:1 D5:1 G5:4 | E5:2 D5:1 B4:1 G4:2 B4:2 | C5:2 E5:2 G5:2 E5:2 | F#5:2 A5:2 D6:3 -:1 | B5:2 A5:1 G5:1 D5:4 | G5:2 E5:2 B4:2 E5:2 | C6:2 B5:1 A5:1 E5:2 C5:2 | D5:2 F#5:2 A5:2 D5:2',
    drums: 'k...s.k.' },
  asalto: { name: 'Asalto', bpm: 160, duty: 0.25, arp: 'fast', bass: 'drive',
    chords: 'Em Em C D Em Em Am B7',
    lead: 'E5:1 E5:1 G5:1 B5:1 E6:2 D6:1 B5:1 | B5:1 G5:1 E5:2 G5:1 B5:1 D6:2 | C6:1 B5:1 G5:1 E5:1 C5:2 E5:2 | D5:1 F#5:1 A5:1 D6:1 C6:2 A5:2 | E6:2 D6:1 B5:1 G5:2 E5:2 | G5:1 B5:1 E6:2 D6:1 C6:1 B5:2 | A5:2 C6:2 E6:2 C6:2 | D#6:2 F#6:2 B5:2 A5:2',
    drums: 'khshkkhs' },
};

export class Synth {
  constructor() { this.ctx = null; this.music = 0.6; this.sfx = 0.8; this.cur = null; this.timer = null; this.waves = {}; }
  unlock() {
    if (!this.ctx) { const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return false; this.ctx = new AC(); this.fx = this.ctx.createGain(); this.fx.connect(this.ctx.destination); this.mus = this.bus(); this.apply(); }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  /** Bus de música con un eco suave (da cuerpo sin ensuciar). */
  bus() {
    const c = this.ctx, g = c.createGain(), d = c.createDelay(0.5), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter();
    d.delayTime.value = 0.21; fb.gain.value = 0.28; wet.gain.value = 0.2; lp.type = 'lowpass'; lp.frequency.value = 3200;
    g.connect(c.destination); g.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(c.destination);
    g.parts = [g, d, fb, wet, lp];
    return g;
  }
  apply() { if (!this.ctx) return; this.mus.gain.value = this.music * 0.26; this.fx.gain.value = this.sfx * 0.5; }
  set(music, sfx) { this.music = music; this.sfx = sfx; this.apply(); }
  pulse(duty) {
    if (this.waves[duty]) return this.waves[duty];
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty); // serie de Fourier de un pulso
    return (this.waves[duty] = this.ctx.createPeriodicWave(re, im));
  }
  tone(f, t, d, wave, vol, dest) {
    if (!f) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = wave; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.02);
  }
  /** Nota de melodía/arpegio con onda de pulso y envolvente; las largas llevan vibrato. */
  voice(f, t, d, duty, vol, dest, vib = false) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.setPeriodicWave(this.pulse(duty)); o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vol * 0.55, t + Math.min(0.18, d * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (vib && d > 0.3) { const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + d * 0.6); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + 0.02); }
    o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.03);
  }
  kick(t, dest) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.18);
  }
  noiseHit(t, d, vol, type, freq, dest) {
    const c = this.ctx;
    if (!this.nbuf) { this.nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = this.nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nbuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * 0.5, d + 0.02);
  }
  /** Programa un compás (índice i de la pista) a partir del instante t. */
  bar(tr, parsed, i, t, dest) {
    const u = 60 / tr.bpm / 2, n = parsed.bars.length, k = i % n, ch = parsed.chords[k];
    // melodía
    let pos = 0;
    for (const nt of parsed.lead[k]) { this.voice(nt.f, t + pos * u, nt.b * u * 0.94, tr.duty, 0.5, dest, true); pos += nt.b; }
    // arpegio de fondo (corcheas lentas o semicorcheas rápidas)
    const arp = ch.tones.map((x) => midi(60 + x + (ch.root > 6 ? -12 : 0)));
    const steps = tr.arp === 'fast' ? 16 : 8, sd = u * 8 / steps;
    for (let s = 0; s < steps; s++) this.voice(arp[s % arp.length] * (s % 4 === 3 ? 2 : 1), t + s * sd, sd * 0.8, 0.125, 0.11, dest);
    // bajo
    const b0 = midi(36 + ch.root), b5 = midi(36 + ch.root + 7);
    const bass = tr.bass === 'long' ? [[0, 4, b0], [4, 4, b5]] : tr.bass === 'drive' ? [0, 1, 2, 3, 4, 5, 6, 7].map((x) => [x, 1, x % 4 === 3 ? b5 : b0]) : [[0, 2, b0], [2, 2, b0 * 2], [4, 2, b5], [6, 2, b0 * 2]];
    for (const [p, l, f] of bass) this.tone(f, t + p * u, l * u * 0.9, 'triangle', 0.75, dest);
    // percusión
    for (let s = 0; s < 8; s++) {
      const c = tr.drums[s % tr.drums.length], tt = t + s * u;
      if (c === 'k') this.kick(tt, dest);
      else if (c === 's') { this.noiseHit(tt, 0.13, 0.5, 'bandpass', 1900, dest); this.tone(190, tt, 0.07, 'triangle', 0.3, dest); }
      else if (c === 'h') this.noiseHit(tt, 0.04, 0.2, 'highpass', 7500, dest);
    }
    return 8 * u;
  }
  play(name) {
    if (!this.ctx || this.cur === name) return;
    this.stop(); this.cur = name;
    const tr = TRACKS[name]; if (!tr) return;
    const parsed = { bars: parseBars(tr.lead), lead: parseBars(tr.lead), chords: tr.chords.split(/\s+/).map(chordNotes) };
    const dest = this.mus; let i = 0, next = this.ctx.currentTime + 0.1;
    const pump = () => { while (next < this.ctx.currentTime + 0.7) { next += this.bar(tr, parsed, i, next, dest); i++; } };
    pump(); this.timer = setInterval(pump, 150);
  }
  stop() {
    clearInterval(this.timer); this.timer = null; this.cur = null;
    if (this.ctx && this.mus) { const old = this.mus; this.mus = this.bus(); this.apply(); old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); setTimeout(() => old.parts?.forEach((n) => n.disconnect()), 1500); }
  }
  noise(t, d, vol, dest) {
    const n = Math.floor(this.ctx.sampleRate * d), buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(dest); s.start(t);
  }
  sfxPlay(name) {
    if (!this.ctx) return; const t = this.ctx.currentTime, d = this.fx;
    const seq = (arr, wave = 'square', step = 0.07) => arr.forEach((f, i) => this.tone(f, t + i * step, step * 1.1, wave, 0.5, d));
    switch (name) {
      case 'select': seq([660, 880], 'square', 0.04); break;
      case 'move': seq([220, 247, 262], 'triangle', 0.05); break;
      case 'hit': this.noise(t, 0.18, 0.7, d); seq([120, 90], 'sawtooth', 0.06); break;
      case 'card': seq([392, 523, 659, 988], 'triangle', 0.07); break;
      case 'crit': this.noise(t, 0.25, 0.9, d); seq([200, 120, 880, 1175], 'sawtooth', 0.05); break;
      case 'boom': this.noise(t, 0.5, 0.9, d); seq([90, 70, 50], 'sawtooth', 0.12); break;
      case 'capture': seq([523, 659, 784], 'square', 0.06); break;
      case 'build': seq([392, 523], 'square', 0.06); break;
      case 'power': seq([262, 330, 392, 523, 659, 784], 'square', 0.06); break;
      case 'win': seq([523, 659, 784, 1046, 784, 1046], 'square', 0.14); break;
      case 'lose': seq([392, 330, 262, 196], 'triangle', 0.22); break;
      case 'error': seq([180, 140], 'square', 0.07); break;
      case 'buy': seq([784, 1046, 1318], 'square', 0.06); break;
    }
  }
}
