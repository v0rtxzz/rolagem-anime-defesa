/* =========================================================
   Linha do tempo do vídeo (sem Three.js): mapa, unidades, rolagens,
   simulação das ondas, ouro, legendas e sons. Tudo em função do tempo t
   (segundos), para a gravação ser determinística.
   ========================================================= */
export const FPS = 60;
export const DUR = 83;

/* ---------- utilidades ---------- */
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
export const easeBack = k => { k = clamp(k, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const fmt = n => Math.round(n).toLocaleString('pt-BR');

/* ---------- mapa ---------- */
export const PATH = [[-26, -8], [-12, -8], [-12, 6], [4, 6], [4, -6], [16, -6], [16, 8], [27, 8]];
const SEG = []; let acc = 0;
for (let i = 0; i < PATH.length - 1; i++) { const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], len = Math.hypot(bx - ax, bz - az); SEG.push({ ax, az, bx, bz, len, s: acc }); acc += len; }
export const PATH_LEN = acc;
export function posAt(d) {
  d = clamp(d, 0, PATH_LEN);
  for (const s of SEG) if (d <= s.s + s.len) { const k = (d - s.s) / s.len; return { x: lerp(s.ax, s.bx, k), z: lerp(s.az, s.bz, k), ang: Math.atan2(s.bx - s.ax, s.bz - s.az) }; }
  const s = SEG[SEG.length - 1]; return { x: s.bx, z: s.bz, ang: Math.atan2(s.bx - s.ax, s.bz - s.az) };
}
export const PADS = {
  A: { x: -9, z: -3.5 }, B: { x: 0.5, z: 2.5 }, C: { x: 8, z: -2 }, D: { x: -5, z: 9.4 }, E: { x: -15.5, z: -3.6 },
  L1: { x: 20, z: 3.5, locked: true }, L2: { x: 20.5, z: -2, locked: true }
};
export const ALTAR = { x: -4, z: -1.5 };
export const BASE = { x: 29.5, z: 8 };

/* ---------- raridades e unidades (personagens originais, feitos de blocos) ---------- */
export const RAR = {
  comum: { n: 'Comum', c: '#c9d1da' }, incomum: { n: 'Incomum', c: '#4be07f' }, raro: { n: 'Raro', c: '#3d9bff' },
  epico: { n: 'Épico', c: '#b45cff' }, lendario: { n: 'Lendário', c: '#ffc23d' }, mitico: { n: 'Mítico', c: '#ff3d5a' }, secreto: { n: 'Secreto', c: '#f4f4f4', dark: true }
};
export const UNITS = {
  aprendiz: { name: 'Aprendiz de Espada', rar: 'comum', odds: 2, kind: 'slash', dmg: 10, rate: 1.0, range: 5,
    look: { skin: '#ffd9b8', shirt: '#9aa4ae', pants: '#4a5058', hair: '#6b4a2b', hairStyle: 'bob', eye: '#3a2a1a', acc: ['sword'] } },
  ninja: { name: 'Ninja Kunai', rar: 'incomum', odds: 4, kind: 'proj', dmg: 16, rate: 2.2, range: 7.5,
    look: { skin: '#ffd9b8', shirt: '#ff8a1f', pants: '#1f2a44', hair: '#ffd23d', hairStyle: 'spiky', eye: '#2a6aff', acc: ['headband', 'scarf'] } },
  lutador: { name: 'Lutador do Punho', rar: 'raro', odds: 10, kind: 'punch', dmg: 32, rate: 1.4, range: 5.5,
    look: { skin: '#e8b48a', shirt: '#e83a3a', pants: '#f4f0e8', hair: '#1a1a1a', hairStyle: 'spiky', eye: '#3a1a0a', acc: ['gloves', 'belt'] } },
  maga: { name: 'Maga Estelar', rar: 'epico', odds: 25, kind: 'boom', dmg: 52, rate: 0.95, range: 8.5,
    look: { skin: '#ffe2cc', shirt: '#7a3aff', pants: '#2a1a5a', hair: '#ff8ad0', hairStyle: 'long', eye: '#b45cff', acc: ['staff', 'hat'] } },
  espadachim: { name: 'Espadachim do Trovão', rar: 'lendario', odds: 111, kind: 'slash', dmg: 74, rate: 1.3, range: 6.8,
    look: { skin: '#ffd9b8', shirt: '#f4f6ff', pants: '#2a3a8a', hair: '#3a6aff', hairStyle: 'spiky', eye: '#ffd23d', acc: ['katana', 'cape'] } },
  sombra: { name: 'Sombra Absoluta', rar: 'secreto', odds: 2500, kind: 'void', dmg: 480, rate: 1.1, range: 9.5,
    look: { skin: '#141418', shirt: '#0b0b0e', pants: '#0b0b0e', hair: '#f4f4f4', hairStyle: 'long', eye: '#ffffff', glowEye: true, acc: ['hood', 'cape'] } }
};
/* nomes que piscam na roleta (só para a animação) */
export const FLICKER = [
  ['Aprendiz de Espada', 'comum', 2], ['Monge do Vento', 'incomum', 4], ['Arqueira Lunar', 'raro', 10], ['Ninja Kunai', 'incomum', 4],
  ['Guarda de Ferro', 'comum', 2], ['Lutador do Punho', 'raro', 10], ['Maga Estelar', 'epico', 25], ['Domador de Lobos', 'incomum', 4],
  ['Rei Dragão', 'mitico', 1000], ['Escudeiro', 'comum', 2], ['Samurai Rubro', 'epico', 25], ['Espadachim do Trovão', 'lendario', 111]
];
export const oddsTxt = n => '1 em ' + fmt(n);

/* ---------- rolagens do vídeo ---------- */
// kind: 'big' (centro da tela), 'mini' (painel no canto, durante a onda)
export const ROLLS = [
  { t: 13.05, dur: 1.9, hold: 1.15, res: 'aprendiz', kind: 'big' },
  { t: 17.3, dur: 0.7, hold: 0.32, res: 'ninja', kind: 'big', auto: true },
  { t: 18.4, dur: 0.7, hold: 0.32, res: 'aprendiz', kind: 'big', auto: true },
  { t: 19.5, dur: 0.7, hold: 0.32, res: 'lutador', kind: 'big', auto: true },
  { t: 20.6, dur: 0.7, hold: 0.32, res: 'aprendiz', kind: 'big', auto: true },
  { t: 21.7, dur: 0.95, hold: 0, res: 'espadachim', kind: 'big', auto: true, cut: { t: 22.75, end: 27.55 } },
  { t: 41.2, dur: 0.6, hold: 0.6, res: 'aprendiz', kind: 'mini' },
  { t: 42.8, dur: 0.6, hold: 0.6, res: 'ninja', kind: 'mini' },
  { t: 44.4, dur: 0.6, hold: 0.6, res: 'aprendiz', kind: 'mini' },
  { t: 46.0, dur: 0.8, hold: 1.4, res: 'maga', kind: 'mini', drop: { pad: 'D', t: 47.55 } },
  { t: 49.0, dur: 0.6, hold: 0.6, res: 'aprendiz', kind: 'mini' },
  { t: 50.6, dur: 0.6, hold: 0.6, res: 'lutador', kind: 'mini' },
  { t: 52.2, dur: 0.6, hold: 0.5, res: 'aprendiz', kind: 'mini' },
  { t: 70.0, dur: 0.8, hold: 0, res: 'sombra', kind: 'mini', cut: { t: 70.95, end: 73.55 }, drop: { pad: 'E', t: 73.85 } }
];
export const ROLL_COST = 40;
export function flickerTimes(r) {   // instantes em que o nome muda (cada vez mais devagar)
  const out = []; let x = 0, step = 0.045;
  while (x < r.dur) { out.push(r.t + x); x += step; step *= r.dur > 1.2 ? 1.11 : 1.07; }
  return out;
}

/* ---------- unidades no mapa ---------- */
export const PLACE = [
  { key: 'espadachim', pad: 'A', t: 35.35 },
  { key: 'lutador', pad: 'B', t: 36.45 },
  { key: 'ninja', pad: 'C', t: 36.85 },
  { key: 'maga', pad: 'D', t: 47.55 },
  { key: 'sombra', pad: 'E', t: 73.85 }
];
export const UPG_CLICKS = [59.35, 60.25, 61.15, 62.05, 62.95];        // Espadachim: Nv 0 → MÁX (5)
export const UPG_COST = [450, 790, 1380, 2410, 4220];
export const lvlOf = (key, t) => key === 'espadachim' ? UPG_CLICKS.filter(c => c <= t).length : 0;
export const FIELD_DMG = 0.2;

/* ---------- ondas (simulação determinística) ---------- */
export const ENEMY = {
  bandido: { name: 'Bandido Mascarado', hp: 120, speed: 3.4, gold: 18, look: { skin: '#e8b48a', shirt: '#6a3a2a', pants: '#2a2020', hair: '#2a1a12', hairStyle: 'bob', eye: '#ff3d3d', angry: true, acc: ['mask'] } },
  oni: { name: 'Oni Azul', hp: 190, speed: 2.4, gold: 60, scale: 1.18, look: { skin: '#4a7ad8', shirt: '#2a2a3a', pants: '#3a2a1a', hair: '#f4f4f4', hairStyle: 'spiky', eye: '#ffd23d', angry: true, acc: ['horns'] } },
  veloz: { name: 'Ninja Veloz', hp: 99999, speed: 5.2, gold: 0, look: { skin: '#e8b48a', shirt: '#2a2a3a', pants: '#1a1a22', hair: '#1a1a1a', hairStyle: 'hood', eye: '#ff3d3d', angry: true, acc: ['mask'] } },
  boss: { name: 'Rei Serpente', hp: 1, speed: 1.0, gold: 2500, boss: true }
};

function simulate(cfg) {
  const enemies = cfg.enemies.map((e, i) => Object.assign({ id: cfg.id + i, hp0: ENEMY[e.type].hp, hp: ENEMY[e.type].hp, dead: null, leak: null, hits: [] }, ENEMY[e.type], e));
  const units = PLACE.filter(p => cfg.units.indexOf(p.key) >= 0).map(p => Object.assign({ cd: 0.3, key: p.key, pad: PADS[p.pad], from: Math.max(p.t + 0.5, cfg.t0) }, UNITS[p.key]));
  const atks = [], hits = [], coins = [], pending = [];
  const pos = (e, t) => posAt(e.d0 + (t - e.spawn) * e.speed);
  const alive = (e, t) => t >= e.spawn && e.dead == null;
  const dt = 1 / 120;
  for (let t = cfg.t0; t <= cfg.t1; t += dt) {
    // aplica golpes que chegaram
    for (let i = pending.length - 1; i >= 0; i--) {
      const h = pending[i]; if (h.t > t) continue; pending.splice(i, 1);
      const targets = h.splash ? enemies.filter(e => alive(e, t) && (() => { const p = pos(e, t), q = pos(h.e, t); return Math.hypot(p.x - q.x, p.z - q.z) < h.splash; })()) : [h.e];
      for (const e of targets) {
        if (!alive(e, t)) continue;
        let dmg = h.dmg * (0.9 + 0.2 * ((Math.sin(t * 91.7 + e.id) + 1) / 2));
        const barrier = e.boss && cfg.barrier && t >= cfg.barrier[0] && t < cfg.barrier[1];
        if (barrier) dmg *= 0.15;
        dmg = Math.round(dmg);
        const p = pos(e, t);
        hits.push({ t, id: e.id, x: p.x, z: p.z, dmg, crit: h.crit, col: barrier ? '#9fe8ff' : h.col, boss: !!e.boss });
        if (e.boss) continue;
        e.hp -= dmg; e.hits.push([t, Math.max(0, e.hp)]);
        if (e.hp <= 0) { e.dead = t; if (e.gold) coins.push({ t, x: p.x, z: p.z, v: e.gold }); }
      }
    }
    // inimigos que chegaram ao castelo
    for (const e of enemies) if (alive(e, t) && e.d0 + (t - e.spawn) * e.speed >= PATH_LEN) { e.dead = t; e.leak = t; }
    // fúria (golpe em todos)
    if (cfg.fury && Math.abs(t - cfg.fury) < dt / 2) for (const e of enemies) if (alive(e, t) && !e.boss) pending.push({ t: t + 0.25, e, dmg: 9999, col: '#ff8a1f' });
    if (cfg.bossDeath && t >= cfg.bossDeath) for (const e of enemies) if (e.boss && e.dead == null) { e.dead = cfg.bossDeath; const p = pos(e, cfg.bossDeath); coins.push({ t: cfg.bossDeath, x: p.x, z: p.z, v: e.gold, big: true }); }
    // unidades atacam
    for (const u of units) {
      if (t < u.from) continue;
      u.cd -= dt; if (u.cd > 0) continue;
      let best = null, bd = -1;
      for (const e of enemies) {
        if (!alive(e, t)) continue;
        const p = pos(e, t), d = e.d0 + (t - e.spawn) * e.speed;
        if (Math.hypot(p.x - u.pad.x, p.z - u.pad.z) <= u.range + (e.boss ? 1.5 : 0) && d > bd) { bd = d; best = e; }
      }
      if (!best) continue;
      u.cd = 1 / u.rate;
      const lvl = lvlOf(u.key, t), dmg = u.dmg * (1 + FIELD_DMG * lvl) * (best.boss ? 1 : 1);
      const travel = u.kind === 'proj' ? 0.22 : u.kind === 'boom' ? 0.42 : u.kind === 'void' ? 0.3 : 0.12;
      const p = pos(best, t + travel);
      const crit = Math.sin(t * 13.3 + best.id * 7) > 0.82;
      atks.push({ t, key: u.key, kind: u.kind, pad: u.pad, tx: p.x, tz: p.z, travel, boss: !!best.boss, lvl });
      pending.push({ t: t + travel, e: best, dmg: dmg * (crit ? 2 : 1), crit, splash: u.kind === 'boom' ? 2.4 : u.kind === 'void' ? 3 : 0, col: RAR[u.rar].c });
    }
  }
  enemies.forEach(e => { e.until = cfg.t1; });
  return { enemies, atks, hits, coins };
}

const W1 = simulate({ id: 100, t0: 39.9, t1: 53.3, units: ['espadachim', 'lutador', 'ninja', 'maga'],
  enemies: Array.from({ length: 22 }, (_, i) => ({ type: 'bandido', spawn: 40.0 + i * 0.55, d0: 8 })).concat(Array.from({ length: 6 }, (_, i) => ({ type: 'bandido', spawn: 40.0, d0: 26 + i * 7 }))) });
const W9 = simulate({ id: 200, t0: 54.5, t1: 58.1, units: ['espadachim', 'lutador', 'ninja', 'maga'],
  enemies: Array.from({ length: 11 }, (_, i) => ({ type: 'oni', spawn: 54.55, d0: 3 + i * 5.3 })).concat([{ type: 'veloz', spawn: 55.6, d0: 84 }]) });
export const BOSS_T0 = 65.6, BOSS_DEATH = 74.85, BARRIER = [67.0, 69.5], FURY_T = 68.55, SPECIAL_T = 69.75, VOID_T = 74.25;
const WB = simulate({ id: 300, t0: 65.5, t1: 76.5, units: ['espadachim', 'lutador', 'ninja', 'maga', 'sombra'], barrier: BARRIER, fury: FURY_T, bossDeath: BOSS_DEATH,
  enemies: [{ type: 'boss', spawn: BOSS_T0, d0: 9.5 }].concat(Array.from({ length: 7 }, (_, i) => ({ type: 'bandido', spawn: 66.0 + i * 0.4, d0: 8, hp: 160 }))) });
WB.enemies.forEach(e => { if (!e.boss) { e.hp0 = 160; } });
export const SIMS = [W1, W9, WB];
export const ENEMIES = [].concat(W1.enemies, W9.enemies, WB.enemies);
export const ATKS = [].concat(W1.atks, W9.atks, WB.atks).sort((a, b) => a.t - b.t);
export const HITS = [].concat(W1.hits, W9.hits, WB.hits);
export const COINS = [].concat(W1.coins, W9.coins, WB.coins);
export const enemyPos = (e, t) => posAt(e.d0 + (t - e.spawn) * e.speed);
export function enemyHp(e, t) { let hp = e.hp0; for (const [ht, v] of e.hits) { if (ht <= t) hp = v; else break; } return hp; }
/* vida do chefão (roteirizada) */
export function bossHp(t) {
  const K = [[BOSS_T0, 1], [67.0, 0.74], [69.5, 0.71], [SPECIAL_T + 0.25, 0.71], [SPECIAL_T + 0.55, 0.38], [73.9, 0.30], [VOID_T + 0.3, 0.30], [BOSS_DEATH, 0]];
  if (t <= K[0][0]) return 1;
  for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], (t - K[i][0]) / (K[i + 1][0] - K[i][0]));
  return 0;
}
export const BOSS_MAX = 250000;

/* ---------- vida da base ---------- */
export const LEAKS = ENEMIES.filter(e => e.leak != null).map(e => e.leak);
export const baseHp = t => 20 - LEAKS.filter(l => l <= t).length;

/* ---------- onda mostrada ---------- */
export function waveAt(t) {
  if (t < 53.2) return 1;
  if (t < 54.5) return Math.min(9, 1 + Math.floor((t - 53.2) / 1.3 * 8) + 1);
  if (t < 65.0) return 9;
  return 10;
}

/* ---------- ouro ---------- */
const LEDGER = [];
ROLLS.forEach(r => LEDGER.push([r.t, -ROLL_COST]));
COINS.forEach(c => LEDGER.push([c.t + 0.6, c.v]));
UPG_CLICKS.forEach((c, i) => LEDGER.push([c, -UPG_COST[i]]));
LEDGER.sort((a, b) => a[0] - b[0]);
export const GOLD0 = 12500;
export function goldAt(t) { let g = GOLD0; for (const [lt, v] of LEDGER) { if (lt > t) break; g += v; } return g; }
export const rollsAt = t => 1203 + ROLLS.filter(r => r.t <= t).length + Math.max(0, Math.floor((Math.min(t, 21.7) - 17.3) / 1.1)) * 0;

/* ---------- legendas ---------- */
export const CAPTIONS = [
  [5.6, 11.6, 'Role e defenda no MESMO mapa', 'O altar de rolagem fica no meio do campo de batalha'],
  [12.4, 16.3, 'ROLAR: cada unidade tem sua chance', 'Comum 1 em 2 · Raro 1 em 10 · Lendário 1 em 111'],
  [16.4, 19.2, 'Poções e missões dão SORTE x2', 'Mais sorte = mais chance de raridades altas'],
  [19.3, 21.6, 'AUTO-ROLL', 'Rola sem parar até você desligar · piedade garante um Épico'],
  [27.7, 30.0, 'Raros ganham cutscene e anúncio no servidor', ''],
  [30.4, 33.2, 'EQUIPAR', 'O que você rola vai para o inventário; escolha quem vai para a equipe'],
  [33.4, 36.1, 'Arraste até um espaço perto do caminho', 'O círculo mostra o alcance'],
  [36.2, 39.6, 'ESCALAR TOP DPS', 'Um clique coloca os mais fortes · equipe = espaços liberados'],
  [40.6, 45.8, 'Cada unidade ataca do seu jeito', 'Corte, kunai, soco, magia · especial a cada X ataques'],
  [46.1, 50.4, 'Continue rolando DURANTE a onda', 'O que sair cai do céu direto no mapa'],
  [50.6, 53.1, 'Inimigos derrotados dão OURO', 'Ouro serve para rolar mais e melhorar'],
  [54.7, 58.0, '20 ondas por ilha', 'Quem chega ao castelo tira vida da base'],
  [58.5, 64.8, 'MELHORAR', '+20% de dano por nível e visual novo até a coroa (MÁX)'],
  [66.3, 68.4, 'Chefões têm poderes', 'Barreira, Invocação, Investida, Atordoar'],
  [68.45, 69.6, 'FÚRIA', 'Toque nos inimigos para carregar e solte em todos'],
  [73.95, 75.25, 'A unidade SECRETA chega no meio da luta', '1 em 2.500 · categoria preta']
];
export const capAt = t => CAPTIONS.find(c => t >= c[0] && t < c[1]) || null;

/* ---------- mensagens do servidor (chat) ---------- */
export const CHAT = [
  [8.2, 'BlocoNinja2077', 'alguém já tirou o secreto??', '#7df9ff'],
  [10.6, 'MariSamurai', 'tô na onda 14 da ilha 2', '#ff9bd2'],
  [27.6, '[SERVIDOR]', 'Jogador tirou Espadachim do Trovão (1 em 111)!', '#ffc23d', true],
  [28.8, 'BlocoNinja2077', 'GG!!! lendário', '#7df9ff'],
  [47.0, '[SERVIDOR]', 'Jogador tirou Maga Estelar (1 em 25)', '#b45cff', true],
  [73.6, '[SERVIDOR]', 'Jogador tirou SOMBRA ABSOLUTA (1 em 2.500)!!!', '#ffffff', true],
  [74.4, 'MariSamurai', 'NÃO ACREDITO', '#ff9bd2'],
  [75.2, 'kaique_br', 'secreto no meio do chefão kkkkk', '#9bff9b']
];

/* ---------- cursor (cliques roteirizados) ---------- */
export const CURSOR = [
  [12.2, 1240, 760], [12.85, 960, 965, 'click'], [13.4, 980, 990],
  [16.6, 1000, 990], [16.95, 1290, 975, 'click'], [17.4, 1320, 1000],
  [30.2, 1500, 900], [31.1, 452, 380], [31.55, 452, 380, 'click'], [32.3, 1410, 732], [32.65, 1410, 732, 'click'],
  [33.35, 760, 1000], [33.55, 760, 1000, 'down'], [35.05, null, null, 'drag'], [35.3, null, null, 'up'],
  [35.6, 1310, 990], [36.05, 1310, 990, 'click'], [37.0, 1400, 1040],
  [58.4, 1150, 640], [58.8, 1000, 560, 'click'], [59.2, 1495, 742], [59.35, 1495, 742, 'click'], [60.25, 1495, 742, 'click'], [61.15, 1495, 742, 'click'], [62.05, 1495, 742, 'click'], [62.95, 1495, 742, 'click'], [63.6, 1600, 820],
  [68.1, 1560, 1000], [68.5, 1580, 990, 'click'], [69.0, 1650, 1040]
];
export const CURSOR_SHOW = [[12.1, 17.6], [30.1, 37.2], [58.3, 63.9], [68.0, 69.2]];

/* ---------- sons ---------- */
export function soundEvents() {
  const S = [];
  const add = (t, s, v) => S.push({ t, s, v: v == null ? 1 : v });
  add(0.3, 'logo'); add(2.2, 'drop', 0.6);
  for (const c of CURSOR) if (c[3] === 'click' || c[3] === 'down') add(c[0], 'click', 0.7);
  for (const r of ROLLS) {
    flickerTimes(r).forEach((ft, i) => add(ft, 'tick', r.kind === 'mini' ? 0.25 : 0.45));
    const end = r.t + r.dur, rr = UNITS[r.res].rar;
    if (r.cut) { add(r.cut.t - 0.25, rr === 'secreto' ? 'dark' : 'rise', 1); add(r.cut.t + 0.9, rr === 'secreto' ? 'secret' : 'legend', 1); }
    else add(end, 'reveal_' + rr, r.kind === 'mini' ? 0.55 : 0.9);
    if (r.drop) add(r.drop.t, 'impact', 1);
  }
  add(16.45, 'potion', 0.8);
  for (const p of PLACE.slice(0, 3)) add(p.t, 'impact', 0.8);
  for (const a of ATKS) add(a.t, a.kind, a.boss ? 0.5 : 0.32);
  for (const h of HITS) if (h.crit) add(h.t, 'crit', 0.25);
  for (const c of COINS) add(c.t, c.big ? 'jackpot' : 'coin', c.big ? 1 : 0.35);
  UPG_CLICKS.forEach((c, i) => add(c + 0.02, 'upgrade', 0.8 + i * 0.05));
  add(53.25, 'whoosh', 0.9); add(65.05, 'alarm', 1); add(67.0, 'barrier', 0.9); add(FURY_T, 'fury', 1);
  add(SPECIAL_T, 'special', 1); add(VOID_T, 'void_big', 1); add(BOSS_DEATH, 'bigboom', 1); add(75.3, 'victory', 1);
  add(77.2, 'reward', 0.8); add(78.0, 'reward', 0.8); add(78.8, 'reward', 0.8); add(79.6, 'reward', 0.8); add(80.4, 'logo', 0.8);
  LEAKS.forEach(l => add(l, 'hurt', 0.9));
  return S.sort((a, b) => a.t - b.t);
}
/* trechos em que a música abaixa (cutscenes) */
export const DUCK = [[22.6, 27.6], [70.9, 73.7]];
