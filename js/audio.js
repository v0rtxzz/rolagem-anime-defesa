/* Sons gerados por código com a Web Audio API (nenhum arquivo de áudio) */
window.G = window.G || {};

G.Sfx = (function () {
  let ac = null, master = null, gestured = false;
  const last = {};
  const mark = () => { gestured = true; };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, mark, { capture: true, passive: true }));

  function ctx() {
    if (!gestured) return null; // navegadores só liberam áudio após interação
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain();
        master.gain.value = 0.35 * ((G.state && G.state.settings.sfxVol != null) ? G.state.settings.sfxVol : 0.8);
        master.connect(ac.destination);
      } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function enabled() { return G.state && G.state.settings && G.state.settings.sound; }
  function throttle(key, ms) {
    const now = performance.now();
    if (last[key] && now - last[key] < ms) return true;
    last[key] = now; return false;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!enabled()) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(dur, vol, delay, freq) {
    if (!enabled()) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1000; f.Q.value = 0.8;
    const g = a.createGain(); g.gain.value = vol || 0.1;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  return {
    ctx, setVolume(v) { if (master) master.gain.value = 0.35 * v; },
    unlock() { if (enabled()) { ctx(); if (G.Music) G.Music.ensure(); } },
    tick() { if (throttle('tick', 25)) return; tone(1400, 0.03, 'square', 0.04); },
    hit() { if (throttle('hit', 60)) return; noise(0.05, 0.06, 0, 2200); },
    click() { if (throttle('click', 40)) return; tone(700, 0.07, 'triangle', 0.12, 0, 260); noise(0.04, 0.05, 0, 3000); },
    coin() { if (throttle('coin', 90)) return; tone(988, 0.06, 'square', 0.035); tone(1319, 0.1, 'square', 0.035, 0.05); },
    buy() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.12, i * 0.05)); },
    error() { tone(220, 0.16, 'sawtooth', 0.07, 0, 130); },
    place() { tone(392, 0.08, 'triangle', 0.14); tone(587, 0.12, 'triangle', 0.14, 0.07); },
    boom() { if (throttle('boom', 80)) return; noise(0.22, 0.09, 0, 380); },
    zap() { if (throttle('zap', 70)) return; tone(1800, 0.08, 'sawtooth', 0.03, 0, 500); },
    wave() { tone(440, 0.1, 'square', 0.06); tone(660, 0.16, 'square', 0.06, 0.1); },
    leak() { tone(300, 0.2, 'sawtooth', 0.06, 0, 150); },
    boss() {
      tone(110, 0.7, 'sawtooth', 0.12, 0, 55); tone(116, 0.7, 'sawtooth', 0.1, 0.12, 58);
      tone(98, 0.9, 'square', 0.06, 0.4, 49);
    },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'square', 0.07, i * 0.08)); },
    punch() { if (throttle('punch', 45)) return; noise(0.06, 0.09, 0, 700); tone(160, 0.06, 'square', 0.05, 0, 80); },
    slash() { if (throttle('slash', 60)) return; noise(0.12, 0.07, 0, 5000); tone(2400, 0.08, 'sawtooth', 0.02, 0, 900); },
    shoot() { if (throttle('shoot', 50)) return; tone(900, 0.06, 'triangle', 0.05, 0, 400); },
    beam() { if (throttle('beam', 90)) return; tone(220, 0.45, 'sawtooth', 0.06, 0, 880); noise(0.4, 0.05, 0, 2500); },
    ult() { tone(300, 0.25, 'sawtooth', 0.08, 0, 1200); noise(0.3, 0.08, 0, 6000); [784, 988, 1319].forEach((f, i) => tone(f, 0.25, 'square', 0.06, 0.25 + i * 0.06)); },
    timestop() { tone(1200, 0.8, 'sine', 0.1, 0, 120); tone(600, 0.8, 'sine', 0.06, 0.1, 80); },
    evolve() { [392, 523, 659, 784, 1047, 1568].forEach((f, i) => tone(f, 0.2, 'triangle', 0.13, i * 0.07)); },
    reveal(r) {
      const seqs = [
        [523, 659],
        [523, 659, 784],
        [523, 659, 784, 1047],
        [392, 523, 659, 784, 1047, 1319],
        [262, 392, 523, 659, 784, 1047, 1319, 1568],
        [196, 262, 330, 392, 523, 659, 784, 1047, 1319, 1568, 2093]
      ];
      const s = seqs[r] || seqs[0];
      const step = r >= 4 ? 0.09 : 0.07;
      s.forEach((f, i) => tone(f, 0.25 + (r >= 4 ? 0.2 : 0), r >= 3 ? 'square' : 'triangle', 0.07 + r * 0.012, i * step));
      if (r >= 3) noise(0.6, 0.06 + r * 0.02, s.length * step * 0.6, 4000);
      if (r >= 4) { tone(s[s.length - 1] * 2, 0.8, 'sine', 0.08, s.length * step); }
      if (r >= 5) { for (let i = 0; i < 8; i++) tone(1047 + i * 180, 0.12, 'sine', 0.05, 1.1 + i * 0.05); }
    }
  };
})();

/* 6.11 Música de fundo gerada por código: um tema por fase */
G.Music = (function () {
  const THEMES = [
    { bpm: 104, root: 62, scale: [0, 2, 4, 7, 9], wave: 'triangle', bass: 'sine' },     // Vila Ninja: pentatônica alegre
    { bpm: 118, root: 60, scale: [0, 2, 4, 5, 7, 9], wave: 'square', bass: 'triangle' }, // Pirata: animado
    { bpm: 128, root: 64, scale: [0, 3, 5, 7, 10], wave: 'sawtooth', bass: 'square' },   // Dragon Ball: energia
    { bpm: 96,  root: 57, scale: [0, 2, 3, 7, 8], wave: 'triangle', bass: 'sawtooth' },  // Muralha: tenso
    { bpm: 110, root: 59, scale: [0, 1, 5, 7, 8], wave: 'square', bass: 'sine' },        // Distrito: sombrio
    { bpm: 88,  root: 55, scale: [0, 1, 3, 6, 7, 10], wave: 'sawtooth', bass: 'triangle' } // Castelo: misterioso
  ];
  let gain = null, timer = null, zone = -1, step = 0, nextT = 0, seed = 1, pattern = [];
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  function vol() { const s = G.state && G.state.settings; return s && s.sound ? (s.musicVol != null ? s.musicVol : 0.4) * 0.12 : 0; }
  function note(a, t, f, dur, type, v) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(gain); o.start(t); o.stop(t + dur + 0.05);
  }
  function makePattern(th) {
    seed = 77 + zone * 131; pattern = [];
    for (let i = 0; i < 32; i++) pattern.push(rnd() < 0.72 ? th.scale[Math.floor(rnd() * th.scale.length)] + (rnd() < 0.25 ? 12 : 0) : null);
  }
  function tick() {
    const a = G.Sfx.ctx(); if (!a || !gain) return;
    gain.gain.value = vol();
    if (!vol()) return;
    const th = THEMES[zone] || THEMES[0], sp = 60 / th.bpm / 2;
    while (nextT < a.currentTime + 0.25) {
      if (nextT < a.currentTime) nextT = a.currentTime + 0.02;
      const i = step % 32, n = pattern[i];
      if (n != null) note(a, nextT, freq(th.root + 12 + n), sp * 1.6, th.wave, 0.5);
      if (i % 4 === 0) note(a, nextT, freq(th.root - 12 + [0, 5, 7, 3][(step >> 3) % 4]), sp * 3.5, th.bass, 0.8);
      if (i % 2 === 1) note(a, nextT, 4000, 0.03, 'square', 0.08);
      nextT += sp; step++;
    }
  }
  return {
    ensure() {
      const a = G.Sfx.ctx(); if (!a) return;
      if (!gain) { gain = a.createGain(); gain.connect(a.destination); }
      if (!timer) timer = setInterval(tick, 100);
      this.setZone(G.Battle ? G.Battle.zone : 0);
    },
    setZone(z) { if (z === zone) return; zone = z; step = 0; makePattern(THEMES[z] || THEMES[0]); },
    setVolume() { if (gain) gain.gain.value = vol(); }
  };
})();
