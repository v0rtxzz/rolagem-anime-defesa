#!/usr/bin/env node
/* =========================================================
   Simulador de balanceamento (sem gráficos)
   Uso:  node tools/sim.js [horas=12] [seed=1]
   Lê os números de js/data.js e js/roster.js e simula um jogador
   "razoável" (rola quando tem ouro sobrando, compra a melhoria mais
   barata, posiciona as melhores unidades, abre fases e renasce).
   Imprime quanto tempo leva para abrir cada fase e outros marcos.
   É um MODELO: serve para comparar mudanças de números, não é exato.
   ========================================================= */
const fs = require('fs'), path = require('path');
global.window = global; const G = global.G = {};
for (const f of ['data.js', 'roster.js']) eval(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'));

const HOURS = +process.argv[2] || 12;
let seed = +process.argv[3] || 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// fórmulas copiadas do jogo (battle.js waveParams / main.js)
const waveParams = (z, w) => ({
  hp: 12 * Math.pow(5, z) * Math.pow(1.12, w - 1),
  gold: 3 * Math.pow(10, z) * (w <= 20 ? Math.pow(G.GOLD_GROWTH.normal, w - 1) : Math.pow(G.GOLD_GROWTH.normal, 19) * Math.pow(G.GOLD_GROWTH.infinite, w - 20)),
  count: Math.min(22, 6 + Math.floor(w * 0.6)),
  speed: 42 + z * 4 + Math.min(18, w * 0.5)
});
const rollCost = z => Math.round(20 * Math.pow(8, z));
const upgCost = (id, l) => { const u = G.UPGRADES.find(x => x.id === id); return Math.round(u.base * Math.pow(u.mult, l)); };
const goldUpg = l => l <= G.GOLD_UPG_SOFTCAP.lvl ? Math.pow(1.15, l) : Math.pow(1.15, G.GOLD_UPG_SOFTCAP.lvl) * Math.pow(G.GOLD_UPG_SOFTCAP.mult, l - G.GOLD_UPG_SOFTCAP.lvl);
const xpNeed = l => Math.round(G.ACC.xpBase * Math.pow(G.ACC.xpGrowth, l - 1));
const atkF = a => ({ melee: a.splash ? 1.3 : 1, proj: (a.pierce ? 1.4 : 1) * (a.explode ? 1.6 : 1), beam: 1.8, chain: 1 + 0.6 * (a.jumps || 2), wave: 1.8, multi: (a.n || 1) * 0.8, barrage: a.n || 1, ground: 1.8, spikes: 2.2, note: 2.5 })[a.k] || 1;

const S = { t: 0, gold: 50, zone: 0, maxZone: 0, wave: 1, cleared: [], upg: { click: 0, gold: 0, speed: 0, luck: 0, slots: 0 }, units: [], acc: 1, xp: 0, stars: 0, rebirths: 0, discovered: new Set(), rolls: 0, pity: 0 };
const log = [];
const mark = txt => log.push([S.t, txt]);

function luck() { return 1 + 0.1 * S.upg.luck; }
function pickRarity() {
  const l = luck(), w = G.RARITIES.map((r, i) => i === 0 ? r.chance : i === 1 ? r.chance * Math.sqrt(l) : r.chance * l);
  const sum = w.reduce((a, b) => a + b, 0); let r = rnd() * sum;
  for (let i = 5; i >= 0; i--) { if (r < w[i]) return i; r -= w[i]; }
  return 0;
}
function roll() {
  let r = pickRarity(); S.pity++; S.rolls++;
  if (r < 3 && S.pity >= G.PITY) r = 3; if (r >= 3) S.pity = 0;
  const pool = G.UNITS.filter(u => u.rarity === r), d = pool[Math.floor(rnd() * pool.length)];
  if (!S.discovered.has(d.id)) { S.discovered.add(d.id); addXp(G.ACC.xp.discover * (r + 1)); }
  S.units.push({ d, evo: 0 }); addXp(G.ACC.xp.roll);
  // evolução simples: 3 iguais viram 1 evoluída
  const same = S.units.filter(u => u.d === d && u.evo === 0);
  if (same.length >= 3) { S.units = S.units.filter(u => !same.slice(1, 3).includes(u)); same[0].evo = 1; }
}
function addXp(n) { S.xp += n; while (S.xp >= xpNeed(S.acc)) { S.xp -= xpNeed(S.acc); S.acc++; } }
function dmgMult() { return (1 + G.ACC.dmgPerLvl * (S.acc - 1)) * (1 + G.INDEX_BONUS.perUnit * S.discovered.size) * (1 + 0.15 * S.stars * 0.5); }
function goldMult() { return goldUpg(S.upg.gold) * (1 + G.ACC.goldPerLvl * (S.acc - 1)) * (1 + 0.1 * S.rebirths) * (1 + 0.2 * S.stars * 0.5); }
function teamDps() {
  const n = Math.min(10, 3 + S.upg.slots);
  const dps = S.units.map(u => u.d.dmg * [1, 2.5, 6][u.evo] * u.d.spd * atkF(u.d.atk) * dmgMult()).sort((a, b) => b - a).slice(0, n);
  const click = (5 + 4 * S.upg.click) * Math.pow(1.12, S.upg.click) * dmgMult() * 2; // ~2 toques/s
  return dps.reduce((a, b) => a + b, 0) * 0.65 + click; // 0,65 = eficiência média (alcance, resistências)
}

const END = HOURS * 3600;
mark('início');
while (S.t < END) {
  const z = S.zone, w = S.wave, p = waveParams(z, w), boss = w % 10 === 0;
  const hp = boss ? p.hp * (w >= 20 ? 45 : 30) + p.hp * p.count / 2 : p.hp * p.count;
  const travel = 1500 / p.speed;                          // segundos que um inimigo leva para atravessar
  const window_ = travel + p.count * 0.85;
  const need = hp / teamDps();
  const dur = Math.max(p.count * 0.85 + 3, need) + 1.5;
  S.t += Math.min(dur, window_ + 1.5);
  if (need <= window_) {                                  // venceu a onda
    const gold = (p.gold * (boss ? 40 + p.count / 2 : p.count) + p.gold * 4) * goldMult();
    S.gold += gold;
    addXp(G.ACC.xp.wave * (z + 1) + p.count * G.ACC.xp.kill * (z + 1) + (boss ? G.ACC.xp.boss * (z + 1) : 0));
    if (w === 20 && !S.cleared[z]) { S.cleared[z] = true; mark('fase ' + (z + 1) + ' concluída (onda 20)'); }
    S.wave++;
  } else {
    S.gold += p.gold * p.count * 0.4 * goldMult();       // farma a onda anterior
    S.wave = Math.max(1, w - 1);
  }
  // decisões do jogador
  if (S.maxZone < G.ZONES.length - 1 && S.cleared[S.maxZone] && S.gold >= G.ZONES[S.maxZone + 1].unlock) {
    S.gold -= G.ZONES[S.maxZone + 1].unlock; S.maxZone++; S.zone = S.maxZone; S.wave = 1;
    mark('abriu a fase ' + (S.maxZone + 1) + ' (' + G.ZONES[S.maxZone].name + ')');
  }
  for (let k = 0; k < 20 && S.gold > rollCost(S.zone) * 3 && S.units.length < 150; k++) { S.gold -= rollCost(S.zone); roll(); }
  for (let k = 0; k < 5; k++) {
    const opts = ['click', 'gold', 'slots', 'luck', 'speed'].filter(id => S.upg[id] < G.UPGRADES.find(u => u.id === id).max);
    const id = opts.sort((a, b) => upgCost(a, S.upg[a]) - upgCost(b, S.upg[b]))[0];
    if (id && S.gold > upgCost(id, S.upg[id]) * 1.5) { S.gold -= upgCost(id, S.upg[id]); S.upg[id]++; } else break;
  }
  // renasce quando parou de avançar e tem pelo menos a fase 3 concluída
  if (S.cleared[2] && S.zone === S.maxZone && !S.cleared[S.zone] && S.t - (S.lastReb || 0) > 3 * 3600) {
    const pts = S.cleared.reduce((a, c, i) => a + (c ? 20 : 0) * Math.pow(3, i), 0), gain = Math.floor(2 * Math.sqrt(pts / 20));
    if (gain >= G.REBIRTH.minStars) { S.stars += gain; S.rebirths++; S.lastReb = S.t; mark('renasceu (+' + gain + ' ⭐, total ' + S.stars + ')'); S.gold = 50; S.zone = 0; S.maxZone = 0; S.wave = 1; S.cleared = []; S.upg.click = S.upg.gold = S.upg.luck = 0; }
  }
}
const fmtT = t => { const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + 'h' : '') + String(m).padStart(2, '0') + 'm'; };
console.log('Simulação de ' + HOURS + 'h (seed ' + (+process.argv[3] || 1) + ')\n');
log.forEach(([t, txt]) => console.log(fmtT(t).padStart(7) + '  ' + txt));
console.log('\nFinal: fase ' + (S.zone + 1) + ' onda ' + S.wave + ' · conta Nv ' + S.acc + ' · ' + S.rolls + ' rolagens · ' + S.discovered.size + '/' + G.UNITS.length + ' no Índice · ' + S.stars + ' ⭐');
