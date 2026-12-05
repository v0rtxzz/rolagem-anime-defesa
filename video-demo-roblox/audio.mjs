/* Trilha e efeitos sonoros gerados por código (sem samples): grava audio.wav (48 kHz, estéreo).
   Uso: node audio.mjs */
import fs from 'node:fs';
import { soundEvents, DUCK, DUR } from './timeline.js';

const SR = 48000, N = Math.ceil((DUR + 0.5) * SR);
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); } };
const env = (k, a, d) => k < a ? k / a : Math.exp(-(k - a) / d);
function tone(t0, dur, f0, f1, vol, type = 'sine', a = 0.005, pan = 0) {
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR); let ph = 0;
  for (let i = 0; i < n; i++) {
    const k = i / SR, f = f0 * Math.pow(f1 / f0, i / n); ph += 2 * Math.PI * f / SR;
    let w = type === 'sine' ? Math.sin(ph) : type === 'square' ? (Math.sin(ph) > 0 ? 1 : -1) * 0.5 : type === 'tri' ? Math.asin(Math.sin(ph)) * 0.64 : ((ph / Math.PI) % 2) - 1;
    add(i0 + i, w * vol * env(k, a, dur / 4) * (1 - i / n), pan);
  }
}
function noise(t0, dur, vol, lp = 0.3, a = 0.002, pan = 0) {
  const i0 = Math.round(t0 * SR), n = Math.round(dur * SR); let y = 0;
  for (let i = 0; i < n; i++) { const k = i / SR; y += lp * ((rnd() * 2 - 1) - y); add(i0 + i, y * vol * env(k, a, dur / 3) * (1 - i / n), pan); }
}
const NOTE = m => 440 * Math.pow(2, (m - 69) / 12);
const SFX = {
  click: (t, v) => { tone(t, 0.05, 1800, 900, 0.25 * v, 'sine'); },
  tick: (t, v) => { tone(t, 0.035, 2400, 2200, 0.18 * v, 'square'); },
  reveal_comum: (t, v) => { tone(t, 0.18, 660, 660, 0.3 * v, 'tri'); tone(t + 0.06, 0.2, 880, 880, 0.25 * v, 'tri'); },
  reveal_incomum: (t, v) => { [72, 76, 79].forEach((m, i) => tone(t + i * 0.06, 0.22, NOTE(m), NOTE(m), 0.25 * v, 'tri')); },
  reveal_raro: (t, v) => { [72, 76, 79, 84].forEach((m, i) => tone(t + i * 0.06, 0.3, NOTE(m), NOTE(m), 0.25 * v, 'tri')); noise(t, 0.4, 0.08 * v, 0.6); },
  reveal_epico: (t, v) => { [74, 78, 81, 86].forEach((m, i) => tone(t + i * 0.07, 0.5, NOTE(m), NOTE(m), 0.27 * v, 'tri')); tone(t, 0.8, 110, 220, 0.25 * v, 'sine'); noise(t, 0.6, 0.12 * v, 0.5); },
  rise: (t, v) => { tone(t, 1.0, 120, 900, 0.22 * v, 'saw', 0.6); noise(t, 1.0, 0.15 * v, 0.2, 0.8); },
  legend: (t, v) => { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(t + i * 0.07, 1.4, NOTE(m), NOTE(m), 0.18 * v, 'tri')); tone(t, 1.8, 65, 65, 0.5 * v, 'sine'); noise(t, 1.2, 0.2 * v, 0.4); },
  dark: (t, v) => { tone(t, 1.2, 220, 45, 0.4 * v, 'saw', 0.4); },
  secret: (t, v) => { tone(t, 2.2, 55, 55, 0.6 * v, 'sine'); [57, 60, 63, 66].forEach((m, i) => tone(t + i * 0.12, 1.6, NOTE(m), NOTE(m), 0.16 * v, 'square')); noise(t, 1.4, 0.25 * v, 0.15); },
  potion: (t, v) => { for (let i = 0; i < 6; i++) tone(t + i * 0.05, 0.08, 500 + i * 160, 700 + i * 160, 0.15 * v, 'sine'); },
  impact: (t, v) => { tone(t, 0.35, 140, 40, 0.6 * v, 'sine'); noise(t, 0.25, 0.3 * v, 0.25); },
  slash: (t, v) => { noise(t, 0.12, 0.35 * v, 0.9, 0.01, 0.2); tone(t, 0.1, 1200, 400, 0.08 * v, 'saw'); },
  proj: (t, v) => { noise(t, 0.08, 0.2 * v, 0.95, 0.002, -0.2); tone(t, 0.08, 900, 1500, 0.06 * v, 'sine'); },
  punch: (t, v) => { tone(t, 0.12, 180, 60, 0.5 * v, 'sine'); noise(t, 0.08, 0.25 * v, 0.4); },
  boom: (t, v) => { tone(t, 0.2, 700, 1300, 0.08 * v, 'sine'); tone(t + 0.42, 0.4, 120, 40, 0.45 * v, 'sine'); noise(t + 0.42, 0.35, 0.3 * v, 0.3); },
  void: (t, v) => { tone(t, 0.5, 90, 40, 0.5 * v, 'saw'); },
  crit: (t, v) => { tone(t, 0.08, 2000, 2600, 0.12 * v, 'square'); },
  coin: (t, v) => { tone(t, 0.07, NOTE(88), NOTE(88), 0.15 * v, 'square'); tone(t + 0.06, 0.15, NOTE(93), NOTE(93), 0.15 * v, 'square'); },
  jackpot: (t, v) => { for (let i = 0; i < 10; i++) tone(t + i * 0.05, 0.12, NOTE(84 + (i % 5) * 2), NOTE(84 + (i % 5) * 2), 0.12 * v, 'square'); },
  upgrade: (t, v) => { [67, 71, 74, 79].forEach((m, i) => tone(t + i * 0.04, 0.25, NOTE(m + v * 4), NOTE(m + v * 4), 0.2, 'tri')); },
  whoosh: (t, v) => { noise(t, 1.2, 0.25 * v, 0.15, 0.6); },
  alarm: (t, v) => { for (let i = 0; i < 3; i++) { tone(t + i * 0.5, 0.25, 700, 700, 0.25 * v, 'square'); tone(t + i * 0.5 + 0.25, 0.25, 520, 520, 0.25 * v, 'square'); } },
  barrier: (t, v) => { tone(t, 0.8, 300, 1200, 0.18 * v, 'sine', 0.3); tone(t, 0.8, 303, 1210, 0.18 * v, 'sine', 0.3); },
  fury: (t, v) => { tone(t, 0.9, 80, 40, 0.7 * v, 'saw'); noise(t, 0.9, 0.45 * v, 0.3); },
  special: (t, v) => { noise(t, 0.6, 0.6 * v, 0.7); tone(t, 0.8, 1600, 80, 0.3 * v, 'saw'); tone(t + 0.25, 0.8, 60, 30, 0.7 * v, 'sine'); },
  void_big: (t, v) => { tone(t, 0.9, 50, 30, 0.7 * v, 'sine'); tone(t, 0.9, 300, 60, 0.2 * v, 'saw'); },
  bigboom: (t, v) => { tone(t, 1.6, 70, 25, 0.9 * v, 'sine'); noise(t, 1.4, 0.6 * v, 0.2); },
  victory: (t, v) => { [[72, 0], [76, 0.15], [79, 0.3], [84, 0.45], [79, 0.7], [84, 0.85]].forEach(([m, d]) => tone(t + d, d >= 0.85 ? 1.0 : 0.22, NOTE(m), NOTE(m), 0.22 * v, 'square')); tone(t + 0.85, 1.0, NOTE(48), NOTE(48), 0.3 * v, 'tri'); },
  reward: (t, v) => { tone(t, 0.18, NOTE(84), NOTE(84), 0.16 * v, 'square'); tone(t + 0.08, 0.25, NOTE(91), NOTE(91), 0.16 * v, 'square'); },
  hurt: (t, v) => { tone(t, 0.3, 300, 90, 0.35 * v, 'square'); },
  logo: (t, v) => { [60, 64, 67, 72].forEach((m, i) => tone(t + i * 0.09, 0.7, NOTE(m), NOTE(m), 0.18 * v, 'tri')); tone(t, 1.2, 65, 65, 0.4 * v, 'sine'); },
  drop: (t, v) => { tone(t, 0.3, 160, 50, 0.5 * v, 'sine'); }
};
for (const e of soundEvents()) { const f = SFX[e.s]; if (f) f(e.t, e.v); }

/* música de fundo simples (chiptune animado), mais intensa no chefão */
const BPM = 128, beat = 60 / BPM;
const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Lá m, Fá, Dó, Sol
const lead = [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 76, 74, 72, 69];
for (let b = 0; b * beat < DUR; b++) {
  const t = b * beat; if (t < 4.6 || t > 82.6) continue;
  const boss = t >= 65 && t < 75.3, ch = prog[Math.floor(b / 4) % 4];
  const v = (DUCK.some(([a, z]) => t >= a && t < z) ? 0.25 : 1) * (t > 75.3 && t < 77 ? 0.4 : 1);
  noise(t, 0.12, 0.35 * v, 0.06); tone(t, 0.15, 110, 45, 0.5 * v, 'sine');                 // bumbo
  if (b % 2) noise(t, 0.12, 0.12 * v, 0.9);                                                   // caixa
  tone(t, beat * 0.9, NOTE(ch[0] - 12), NOTE(ch[0] - 12), 0.12 * v, 'tri');                   // baixo
  tone(t + beat / 2, beat * 0.4, NOTE(ch[0] - 12), NOTE(ch[0] - 12), 0.08 * v, 'tri');
  for (let k = 0; k < 2; k++) tone(t + k * beat / 2, beat * 0.35, NOTE(ch[(b * 2 + k) % 3] + 12), NOTE(ch[(b * 2 + k) % 3] + 12), 0.035 * v, 'square', 0.005, k ? 0.3 : -0.3); // arpejo
  if (boss || (t > 40 && t < 58)) tone(t, beat * 0.8, NOTE(lead[b % 16] + (boss ? -1 : 0)), NOTE(lead[b % 16] + (boss ? -1 : 0)), 0.04 * v, 'square');
}
/* normaliza e grava WAV 16 bits */
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / peak, buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const sc = x => Math.max(-32767, Math.min(32767, Math.round(Math.tanh(x * g * 1.1) * 32767)));
for (let i = 0; i < N; i++) { buf.writeInt16LE(sc(L[i]), 44 + i * 4); buf.writeInt16LE(sc(R[i]), 46 + i * 4); }
fs.writeFileSync(new URL('./audio.wav', import.meta.url), buf);
console.log('audio.wav: ' + (N / SR).toFixed(1) + ' s, pico original ' + peak.toFixed(2));
