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
    a.xp += n;
    const ups = [];
    while (a.xp >= this.xpNeed(a.lvl) && a.lvl < 999) {
      a.xp -= this.xpNeed(a.lvl);
      a.lvl++;
      ups.push(this.levelReward(a.lvl));
    }
    if (ups.length) this.announceLevel(a.lvl, ups);
    G.bus.emit('acc');
  },
  levelReward(lvl) {
    const s = G.state, parts = [];
    s.freeRolls += 1; parts.push('🎲 1 rolagem grátis');
    if (lvl % 5 === 0) { s.shards += 2; parts.push('💎 2 fragmentos'); }
    if (lvl % 10 === 0) { s.boostUntil = Math.max(Date.now(), s.boostUntil) + 10 * 60000; parts.push('🍀 Sorte x2 por 10 min'); }
    for (const k in G.UNLOCKS) if (G.UNLOCKS[k].lvl === lvl) parts.push('🔓 ' + G.UNLOCKS[k].name);
    if (lvl === G.UNLOCKS.quest4.lvl) { G.Game.addFourthQuest(); }
    return parts;
  },
  announceLevel(lvl, ups) {
    const all = [].concat(...ups);
    if (G.Battle && G.Battle.showBanner) G.Battle.showBanner('NÍVEL ' + lvl + '!', all.filter(p => p.indexOf('🔓') === 0).join(' · ') || '+1% dano e +1% ouro', '#7df9ff', 2.6);
    G.UI.toast('⭐ <b>Nível de conta ' + lvl + '!</b> ' + all.join(' · '), '#7df9ff', 5000);
    G.Sfx.win();
    if (G.FX && G.FX.burst) { const el = document.getElementById('accBox'); const r = el ? el.getBoundingClientRect() : { left: 100, top: 30, width: 0, height: 0 }; G.FX.burst(r.left + r.width / 2, r.top + r.height / 2, ['#7df9ff', '#ffffff', '#ffd23d'], 60, 7); }
  },
  accDmg() { return 1 + G.ACC.dmgPerLvl * (G.state.acc.lvl - 1); },
  accGold() { return 1 + G.ACC.goldPerLvl * (G.state.acc.lvl - 1); },

  /* XP de batalha */
  onKill(e, z) {
    const X = G.ACC.xp;
    this.addXp((e.boss ? X.boss : X.kill) * (z + 1));
  },
  onWave(z, w) {
    this.addXp(G.ACC.xp.wave * (z + 1));
    this.checkMilestone(z, w);
  },
  onRoll(def, isNew) {
    this.addXp(G.ACC.xp.roll + (isNew ? G.ACC.xp.discover * (def.rarity + 1) : 0));
  },

  /* ---------- 3.5 Marcos de Fase ---------- */
  checkMilestone(z, w) {
    const s = G.state, key = z + '-' + w;
    if (s.milestones[key]) return;
    let rw = G.MILESTONES[w];
    if (!rw && w > G.WAVES_PER_ZONE && w % G.INFINITE_MILESTONE.every === 0) rw = G.INFINITE_MILESTONE;
    if (!rw) return;
    s.milestones[key] = true;
    const parts = [];
    if (rw.freeRolls) { s.freeRolls += rw.freeRolls; parts.push('🎲 ' + rw.freeRolls + ' rolagens grátis'); }
    if (rw.shards) { s.shards += rw.shards; parts.push('💎 ' + rw.shards + ' fragmentos'); }
    if (rw.xpZone) { const x = rw.xpZone * (z + 1); parts.push('⭐ ' + x + ' XP'); this.addXp(x); }
    G.UI.toast('🏁 <b>Marco: ' + G.ZONES[z].name + ', onda ' + w + '!</b> ' + parts.join(' · '), '#ffd23d', 5000);
    G.Sfx.win();
  }
};
