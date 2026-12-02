/* Estado do jogador, barramento de eventos e utilitários */
window.G = window.G || {};

G.defaultState = function () {
  const Z = () => G.ZONES.map(() => 0);
  return {
    v: 3,
    gold: 50,
    shards: 0,
    freeRolls: 1,          // primeira rolagem grátis
    totalRolls: 0,
    pity: 0,
    pityL: 0,
    pityI: Z(),            // piedade de Épico por ilha
    pityLI: Z(),           // piedade de Lendário por ilha
    rollIsland: 0,         // ilha escolhida para rolar
    boosts: { luck: 0, gold: 0, xp: 0, shards: 0 }, // bônus temporários 2x (até quando)
    bossPaid: {},          // chefões que já deram fragmentos nesta rodada
    introSeen: false,
    team: [null, null, null, null, null, null], // equipe de 6 levada para a partida
    yen: 500,              // ienes da partida atual
    slotSpent: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    stageStars: {},        // estrelas (1 a 3) por ilha e dificuldade
    autoPlay: false,
    rollHistory: [],
    upg: { click: 0, gold: 0, speed: 0, luck: 0, slots: 0, power: 0, range: 0, crit: 0, yen: 0, yenKill: 0, afk: 0, essence: 0 },
    autoUnlocked: false,
    zone: 0,
    maxZone: 0,
    zoneWave: G.ZONES.map(() => 1),
    zoneBest: Z(),
    zoneCleared: G.ZONES.map(() => false),
    prestige: 0,
    units: [],
    nextUid: 1,
    placed: [null, null, null, null, null, null, null, null, null, null],
    slotLvl: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    slotTarget: ['first', 'first', 'first', 'first', 'first', 'first', 'first', 'first', 'first', 'first'],
    seenMods: {},
    acc: { lvl: 1, xp: 0 },
    milestones: {},
    runBest: Z(),
    stars: 0,
    starUpg: {},
    essence: 0,
    traitPity: 0,
    wheelDay: '',
    login: { last: '', streak: 0 },
    hints: {},
    profile: { name: 'Jogador', title: '' },
    usage: {},
    challengeDay: -1,
    raid: { week: -1, best: 0, rewarded: -1 },
    indexClaimed: {},
    diff: 0,
    diffData: {},
    achieved: {},
    discovered: {},
    boostUntil: 0,
    firstBossBoost: false,
    codesUsed: [],
    quests: null,
    stats: { rolls: 0, kills: 0, bosses: 0, clicks: 0, evolves: 0, traits: 0, ults: 0, furies: 0, goldEarned: 0, playTime: 0, maxHit: 0 },
    settings: { sound: true, skipAnim: false, autoRoll: false, autoSell: [false, false, false, false, false, false], speed: 1, repeat: false, autoStop: { leg: true, isNew: false, shiny: true }, manualUlt: false, furyMode: 'blast', musicVol: 0.4, sfxVol: 0.8, reduceMotion: false },
    tutorial: 0,
    gps: 0,
    kps: 0,
    lastSave: Date.now(),
    created: Date.now()
  };
};

G.bus = {
  h: {},
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); },
  emit(e, d) { (this.h[e] || []).forEach(f => { try { f(d); } catch (err) { console.error(err); } }); }
};

G.fmt = function (n) {
  if (!isFinite(n)) return '∞';
  n = Math.floor(n);
  if (Math.abs(n) < 1000) return String(n);
  const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  let i = 0, v = n;
  while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.0+$/, '') + units[i];
};

G.fmtTime = function (sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
  return m + ':' + String(s).padStart(2, '0');
};

G.esc = function (s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
};

G.reducedMotion = function () {
  return !!((G.state && G.state.settings.reduceMotion) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
};
G.rand = (a, b) => a + Math.random() * (b - a);
G.shuffle = function (arr) { // Fisher-Yates
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
};
G.pick = arr => arr[Math.floor(Math.random() * arr.length)];
G.today = function () {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
