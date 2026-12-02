/* Progressão de longo prazo: Nível de Conta, Marcos de Fase (e, nas próximas etapas, Renascimento, Essência, Índice...) */
window.G = window.G || {};

G.Progress = {
  /* ---------- 3.1 Nível de Conta ---------- */
  xpNeed(lvl) { return Math.round(G.ACC.xpBase * Math.pow(G.ACC.xpGrowth, lvl - 1)); },
  unlocked(key) { const u = G.UNLOCKS[key]; return !u || G.state.acc.lvl >= u.lvl; },
  lockText(key) { return '🔒 Nível ' + G.UNLOCKS[key].lvl; },

  addXp(n, quiet) {
    if (!(n > 0)) return;
    const a = G.state.acc;
    if (a.lvl >= G.ACC.maxLvl) { a.lvl = G.ACC.maxLvl; a.xp = 0; return; } // nível máximo: XP não acumula
    a.xp += n * G.Game.buffMult('xp');
    const ups = [];
    while (a.xp >= this.xpNeed(a.lvl) && a.lvl < G.ACC.maxLvl) {
      a.xp -= this.xpNeed(a.lvl);
      a.lvl++;
      ups.push(this.levelReward(a.lvl));
    }
    if (a.lvl >= G.ACC.maxLvl) a.xp = 0;
    if (ups.length) this.announceLevel(a.lvl, ups);
    G.bus.emit('acc');
  },
  levelReward(lvl) {
    const s = G.state, parts = [];
    s.freeRolls += 1; parts.push('🎲 1 rolagem grátis');
    if (lvl % 5 === 0) { s.shards += 2; parts.push('💎 2 fragmentos'); }
    if (lvl % 10 === 0) { G.Game.activateBuff('luck', 10, true); parts.push('🍀 Sorte x2 por 10 min'); }
    for (const k in G.UNLOCKS) if (G.UNLOCKS[k].lvl === lvl) parts.push('🔓 ' + G.UNLOCKS[k].name);
    if (lvl === G.UNLOCKS.quest4.lvl) { G.Game.addFourthQuest(); }
    return parts;
  },
  announceLevel(lvl, ups) {
    // soma recompensas repetidas quando sobem vários níveis de uma vez
    const cnt = {}; [].concat(...ups).forEach(p => { cnt[p] = (cnt[p] || 0) + 1; });
    const all = Object.keys(cnt).map(p => cnt[p] > 1 && p.indexOf('🎲 1 ') === 0 ? '🎲 ' + cnt[p] + ' rolagens grátis' : cnt[p] > 1 && p.indexOf('💎 2 ') === 0 ? '💎 ' + 2 * cnt[p] + ' fragmentos' : p);
    if (G.Battle && G.Battle.showBanner) G.Battle.showBanner('NÍVEL ' + lvl + '!', all.filter(p => p.indexOf('🔓') === 0).join(' · ') || '+1% dano e +1% ouro', '#7df9ff', 2.6);
    G.UI.toast('⭐ <b>Nível de conta ' + lvl + '!</b> ' + all.join(' · '), '#7df9ff', 5000);
    G.Sfx.win();
    if (G.FX && G.FX.burst) { const el = document.getElementById('accBox'); const r = el ? el.getBoundingClientRect() : { left: 100, top: 30, width: 0, height: 0 }; G.FX.burst(r.left + r.width / 2, r.top + r.height / 2, ['#7df9ff', '#ffffff', '#ffd23d'], 60, 7); }
  },
  accDmg() { return 1 + G.ACC.dmgPerLvl * (G.state.acc.lvl - 1); },
  accGold() { return 1 + G.ACC.goldPerLvl * (G.state.acc.lvl - 1); },

  /* XP de batalha */
  diffXp() { return G.DIFFS[G.state.diff || 0].xp; },
  onKill(e, z) {
    const X = G.ACC.xp;
    this.addXp((e.boss ? X.boss : X.kill) * (z + 1) * this.diffXp());
  },
  onWave(z, w) {
    this.addXp(G.ACC.xp.wave * (z + 1) * this.diffXp());
    this.checkMilestone(z, w);
  },
  onRoll(def, isNew) {
    if (isNew) this.refreshAnimeCache();
    this.addXp(G.ACC.xp.roll + (isNew ? G.ACC.xp.discover * (def.rarity + 1) : 0));
  },

  /* ---------- 3.2 Renascimento e Loja de Estrelas ---------- */
  star(id) { return G.state.starUpg[id] || 0; },
  starVal(id) { const it = G.STAR_SHOP.find(x => x.id === id); return it.val * this.star(id); },
  starCost(id) { const it = G.STAR_SHOP.find(x => x.id === id); return it.cost(this.star(id)); },
  buyStar(id) {
    const s = G.state, it = G.STAR_SHOP.find(x => x.id === id);
    if (this.star(id) >= it.max) return;
    const c = this.starCost(id);
    if (s.stars < c) { G.Sfx.error(); G.UI.toast('⭐ Precisa de ' + c + ' estrelas.', '#ff4d6d'); return; }
    s.stars -= c; s.starUpg[id] = this.star(id) + 1;
    G.Sfx.buy(); G.UI.toast('⭐ ' + it.name + ' nível ' + s.starUpg[id] + '!', '#ffd23d');
    G.bus.emit('upg'); G.bus.emit('inv');
  },
  rebirthPoints() {
    const s = G.state;
    return s.runBest.reduce((a, w, z) => a + (w || 0) * Math.pow(G.REBIRTH.zoneBase, z), 0);
  },
  rebirthGain() { return Math.floor(2 * Math.sqrt(this.rebirthPoints() / G.REBIRTH.divisor)); },
  canRebirth() { return this.rebirthGain() >= G.REBIRTH.minStars; },
  doRebirth() {
    const s = G.state;
    const gain = this.rebirthGain();
    if (gain < G.REBIRTH.minStars) return;
    s.stars += gain; s.prestige++;
    s.gold = 50; s.zone = 0; s.diff = 0; s.diffData = {};
    const shortcut = Math.min(G.ZONES.length - 1, this.star('atalho'));
    s.maxZone = shortcut;
    s.zoneWave = G.ZONES.map(() => 1);
    s.zoneCleared = G.ZONES.map((_, z) => z < shortcut);
    s.runBest = G.ZONES.map(() => 0);
    s.bossPaid = {}; s.rollIsland = 0;
    G.Battle.setZone(0);
    G.Sfx.evolve();
    G.FX.burst(innerWidth / 2, innerHeight / 2, 'rainbow', 150, 14);
    G.UI.toast('🌅 <b>Renascimento ' + s.prestige + '!</b> +' + gain + ' ⭐ estrelas. Você voltou para a ilha 1 com tudo que tinha, menos o ouro. Gaste as estrelas na Loja de Estrelas (botão 🌅 Renascer, no topo).', '#ffd23d', 6000);
    G.bus.emit('zone'); G.bus.emit('upg'); G.bus.emit('inv');
  },

  /* ---------- 3.3 Essência ---------- */
  essMult() { return (1 + this.starVal('essencia')) * (1 + G.UPG_EFF.essence * (G.state.upg.essence || 0)); },
  sellEssence(u) {
    const r = G.UNITS[u.defId].rarity, E = G.ESSENCE;
    return Math.round(E.sell[r] * E.evoMult[u.evo || 0] * (u.shiny ? E.shinyMult : 1) * this.essMult());
  },
  copyCost(defId, evo) { return G.ESSENCE.copy[G.UNITS[defId].rarity] * ((evo || 0) + 1); },
  summonCost(defId) { return this.copyCost(defId, 0) * G.ESSENCE.summonMult; },
  summon(defId) {
    const s = G.state;
    if (!s.discovered[defId]) return;
    if (s.units.length >= G.INV_MAX) { G.UI.toast('🎒 Inventário cheio.', '#ff4d6d'); return; }
    const c = this.summonCost(defId);
    if (s.essence < c) { G.Sfx.error(); G.UI.toast('✨ Precisa de ' + G.fmt(c) + ' de essência.', '#ff4d6d'); return; }
    s.essence -= c;
    G.Game.addUnit(defId);
    G.Sfx.reveal(G.UNITS[defId].rarity);
    G.UI.toast('✨ ' + G.esc(G.UNITS[defId].name) + ' invocado com essência!', G.RARITIES[G.UNITS[defId].rarity].color);
    G.bus.emit('inv');
  },

  /* ---------- 3.4 Índice com recompensas ---------- */
  discoveredCount() { return Object.keys(G.state.discovered).length; },
  rarityDone(r) { return G.UNITS.filter(u => u.rarity === r).every(u => G.state.discovered[u.id]); },
  animeList() { return [...new Set(G.UNITS.map(u => u.anime))]; },
  animeDone(a) { return G.UNITS.filter(u => u.anime === a).every(u => G.state.discovered[u.id]); },
  claimIndex(r) {
    const s = G.state;
    if (s.indexClaimed[r] || !this.rarityDone(r)) return;
    s.indexClaimed[r] = true;
    const rw = G.INDEX_BONUS.rarity[r];
    if (rw.freeRolls) s.freeRolls += rw.freeRolls;
    if (rw.shards) s.shards += rw.shards;
    if (rw.boost) G.Game.activateBuff('luck', rw.boost, true);
    if (rw.buff) G.Game.activateBuff(rw.buff, rw.min, true);
    G.Sfx.win(); G.FX.burst(innerWidth / 2, innerHeight / 2, [G.RARITIES[r].color, '#fff'], 80, 10);
    G.UI.toast('📖 Índice ' + G.RARITIES[r].name + ' completo! ' + rw.text, G.RARITIES[r].color, 5000);
    G.bus.emit('inv'); G.bus.emit('acc');
  },
  indexReady() { return G.RARITIES.some(r => !G.state.indexClaimed[r.id] && this.rarityDone(r.id)); },
  indexDmg() { return 1; },
  indexLuck() { return 1; },
  // ilha completa no Índice: +10% de dano para as unidades daquela ilha
  animeBonus(def) { return this._animeCache && this._animeCache[def.island] ? 1 + G.INDEX_BONUS.anime : 1; },
  refreshAnimeCache() { this._animeCache = {}; G.ZONES.forEach((Z, i) => { if (Z.units.every(u => u.secret || G.state.discovered[u.id])) this._animeCache[i] = true; }); },

  /* ---------- 6.1 Conquistas ---------- */
  checkAchievements() {
    const s = G.state;
    for (const a of G.ACHIEVEMENTS) {
      if (s.achieved[a.id]) continue;
      if (a.get(s) >= a.n) {
        s.achieved[a.id] = true;
        const txt = G.Game.giveReward(Object.assign({ xp: G.ACH_XP }, a.rw));
        G.UI.toast('🏆 <b>Conquista: ' + a.name + '!</b> ' + txt, '#ffd23d', 5500);
        G.Sfx.win();
        G.bus.emit('quests');
      }
    }
  },
  /* ---------- 6.2 Login de 7 dias ---------- */
  checkLogin() {
    const s = G.state, today = G.today();
    if (s.login.last === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yest = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    s.login.streak = s.login.last === yest ? (s.login.streak % 7) + 1 : 1;
    s.login.last = today;
    const day = s.login.streak, rw = G.LOGIN[day - 1];
    const txt = G.Game.giveReward(rw);
    G.UI.modal({ title: '📅 Recompensa diária — dia ' + day + '/7',
      html: '<div class="login-row">' + G.LOGIN.map((r, i) => '<div class="login-day' + (i + 1 < day ? ' got' : i + 1 === day ? ' now' : '') + '"><b>Dia ' + (i + 1) + '</b><small>' + r.text + '</small></div>').join('') + '</div>' +
        '<p>Você recebeu: <b>' + txt + '</b></p><p class="rc-desc">Volte amanhã para continuar a sequência. Se faltar um dia, ela recomeça do dia 1.</p>',
      buttons: [{ text: 'Oba!', cls: 'big' }] });
    G.Sfx.win();
  },
  /* ---------- 5.8 Roda da sorte diária ---------- */
  canSpin() { return G.state.wheelDay !== G.today(); },
  spin() {
    if (!this.canSpin()) return null;
    G.state.wheelDay = G.today();
    const tot = G.WHEEL.reduce((a, b) => a + b.w, 0);
    let r = Math.random() * tot, idx = 0;
    for (let i = 0; i < G.WHEEL.length; i++) { if (r < G.WHEEL[i].w) { idx = i; break; } r -= G.WHEEL[i].w; }
    return idx;
  },

  /* ---------- 3.5 Marcos de Fase ---------- */
  checkMilestone(z, w) {
    const s = G.state, d = s.diff || 0, key = (d ? d + ':' : '') + z + '-' + w, mult = G.DIFFS[d].shards;
    if (s.milestones[key]) return;
    let rw = G.MILESTONES[w];
    if (!rw && w > G.WAVES_PER_ZONE && w <= G.INFINITE_MILESTONE.maxWave && w % G.INFINITE_MILESTONE.every === 0) rw = G.INFINITE_MILESTONE;
    if (!rw) return;
    s.milestones[key] = true;
    const parts = [];
    if (rw.freeRolls) { s.freeRolls += rw.freeRolls * mult; parts.push('🎲 ' + rw.freeRolls * mult + ' rolagens grátis'); }
    if (rw.shards) { s.shards += rw.shards * mult; parts.push('💎 ' + rw.shards * mult + ' fragmentos'); }
    if (rw.xpZone) { const x = rw.xpZone * (z + 1) * mult; parts.push('⭐ ' + x + ' XP'); this.addXp(x); }
    G.UI.toast('🏁 <b>Marco' + (d ? ' ' + G.DIFFS[d].icon + ' ' + G.DIFFS[d].name : '') + ': ' + G.ZONES[z].name + ', onda ' + w + '!</b> ' + parts.join(' · '), '#ffd23d', 5000);
    G.Sfx.win();
  }
};
