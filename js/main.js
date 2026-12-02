/* Lógica central (economia, melhorias, zonas, prestígio, missões, códigos), tutorial e laço principal */
window.G = window.G || {};

G.Game = {
  /* ---------- Multiplicadores ---------- */
  buffOn(t) { const b = G.state.boosts; return !!b && b[t] > Date.now(); },
  buffMult(t) { return this.buffOn(t) ? 2 : 1; },
  boostActive() { return this.buffOn('luck'); },
  luck() {
    const s = G.state, P = G.Progress;
    return (1 + G.UPG_EFF.luck * s.upg.luck) * (1 + P.starVal('sorte')) * this.buffMult('luck');
  },
  goldUpgMult(l) { return Math.pow(G.UPG_EFF.gold, l); },
  goldMult() {
    const s = G.state, P = G.Progress;
    return this.goldUpgMult(s.upg.gold) * P.accGold() * (1 + P.starVal('ouro')) * (1 + G.REBIRTH.passiveGold * s.prestige) * (1 + G.UPG_EFF.bounty * (s.upg.bounty || 0)) * this.buffMult('gold');
  },
  dmgMult() { const P = G.Progress; return P.accDmg() * (1 + P.starVal('dano')) * (1 + G.UPG_EFF.power * (G.state.upg.power || 0)); },
  upgReqOk(u) { return !u.req || (G.state.upg[u.req[0]] || 0) >= u.req[1]; },
  rebUnlocked(k) { return G.state.prestige >= G.REB_UNLOCKS[k].reb; },
  clickBase(l) { return (5 + G.UPG_EFF.click * l) * Math.pow(G.UPG_EFF.clickGrowth, l); },
  clickDmg() { const l = G.state.upg.click; return this.clickBase(l) * this.dmgMult() * (1 + G.Progress.starVal('clique')); },
  pityMax() { return G.PITY - G.Progress.starVal('piedade'); },
  slotCount() { return Math.min(10, 3 + G.state.upg.slots); },
  rollCost() { return this.rollCostAt(G.state.rollIsland || 0); },          // custo na ilha escolhida para rolar
  rollCostAt(z) { return Math.round(G.ISLAND.rollBase * Math.pow(G.ISLAND.goldGrowth, z)); },
  rollTime() { return Math.max(0.5, 2.0 * Math.pow(0.86, G.state.upg.speed)); },
  autoInterval() { return Math.max(0.35, 2.0 * Math.pow(0.8, G.state.upg.speed)); },

  /* ---------- Economia ---------- */
  income: [], incomeNow: 0,
  addGold(n, noTrack) {
    n = Math.max(0, n);
    G.state.gold += n;
    G.state.stats.goldEarned += n;
    if (!noTrack) this.incomeNow += n;
  },
  spend(n) { if (G.state.gold < n) return false; G.state.gold -= n; return true; },
  kills: [], lastKills: 0,
  trackIncome() { // chamado a cada 1 s
    const k = G.state.stats.kills; this.kills.push(k - this.lastKills); this.lastKills = k;
    if (this.kills.length > 60) this.kills.shift();
    if (this.kills.length >= 10) G.state.kps = this.kills.reduce((a, b) => a + b, 0) / this.kills.length;
    this.income.push(this.incomeNow); this.incomeNow = 0;
    if (this.income.length > 60) this.income.shift();
    if (this.income.length >= 10) {
      // ignora picos (chefão, Baú Dourado): cada amostra vale no máximo 3x a mediana das amostras com ouro
      const nz = this.income.filter(v => v > 0).sort((a, b) => a - b);
      const med = nz.length ? nz[Math.floor(nz.length / 2)] : 0;
      const cap = med * 3;
      G.state.gps = this.income.reduce((a, b) => a + Math.min(b, cap), 0) / this.income.length;
    }
  },

  /* ---------- Unidades ---------- */
  unitByUid(uid) { return G.state.units.find(u => u.uid === uid) || null; },
  addUnit(defId, shiny) {
    const u = { uid: G.state.nextUid++, defId, evo: 0, trait: null, locked: false, shiny: !!shiny };
    G.state.units.push(u);
    if (this.syncTeam().indexOf(null) >= 0) this.addToTeam(u.uid, true);   // entra na equipe se houver vaga
    return u;
  },
  isPlaced(uid) { return G.state.placed.indexOf(uid) >= 0 && G.state.placed.indexOf(uid) < this.slotCount(); },
  /* Trocar de ilha: os personagens continuam no mapa com os níveis que você comprou */
  newMatch() { G.Battle.dirty = true; G.bus.emit('team'); },
  /* ---------- Equipe ---------- */
  /* equipe = quantidade de espaços liberados no caminho (3 a 10) */
  teamSize() { return this.slotCount(); },
  syncTeam() {
    const s = G.state, n = this.teamSize();
    if (!Array.isArray(s.team)) s.team = [];
    if (s.team.length > n) { const cut = s.team.splice(n); cut.forEach(uid => { if (uid != null) this.unplace(uid, true); }); }
    while (s.team.length < n) s.team.push(null);
    return s.team;
  },
  inTeam(uid) { return this.syncTeam().indexOf(uid) >= 0; },
  teamUnits() { return this.syncTeam().map(uid => uid != null ? this.unitByUid(uid) : null); },
  addToTeam(uid, quiet) {
    const s = G.state;
    if (this.inTeam(uid)) return true;
    const i = this.syncTeam().indexOf(null);
    if (i < 0) { if (!quiet) G.UI.toast('A equipe já tem ' + this.teamSize() + ' (1 por espaço liberado no caminho; compre mais em Melhorias). Toque em <b>✔ Equipe</b> de alguém para tirar e abrir vaga.', '#ff9b2f', 3500); return false; }
    s.team[i] = uid; G.bus.emit('team'); return true;
  },
  removeFromTeam(uid) {
    const s = G.state, i = s.team.indexOf(uid);
    if (i < 0) return;
    s.team[i] = null; this.unplace(uid, true); G.bus.emit('team');
  },
  /* monta a equipe com os de maior DPS do inventário (pure = só DPS, sem reservar vaga para suporte/ouro) */
  autoTeam(pure) {
    const s = G.state, dps = u => G.unitStats(u).dps;
    const best = (list) => list.slice().sort((a, b) => dps(b) - dps(a));
    const seen = new Set(), pick = [];
    const add = u => { if (u && pick.length < this.teamSize() && !seen.has(u.uid)) { pick.push(u); seen.add(u.uid); } };
    const fighters = best(s.units.filter(u => !G.UNITS[u.defId].role));
    if (!pure) {
      add(best(s.units.filter(u => G.UNITS[u.defId].role === 'farm'))[0]);
      add(best(s.units.filter(u => G.UNITS[u.defId].role === 'support'))[0]);
    }
    // evita 2 cópias do mesmo personagem quando há opções
    fighters.forEach(u => { if (!pick.some(p => p.defId === u.defId)) add(u); });
    fighters.forEach(add);
    s.units.forEach(add);
    s.placed.forEach((uid, i) => { if (uid != null && !pick.some(p => p.uid === uid)) this.unplace(uid, true); });
    s.team = pick.map(u => u.uid); this.syncTeam();
    G.bus.emit('team'); G.bus.emit('inv');
    return pick.length;
  },

  /* ---------- Colocar no mapa (grátis; melhorar custa ouro) ---------- */
  placeCost() { return 0; },
  placeUnit(uid, si) {
    const s = G.state;
    if (si < 0 || si >= this.slotCount()) { G.UI.toast('🔒 Espaço bloqueado. Compre mais espaços em Melhorias.', '#ff9b2f'); G.Sfx.error(); return false; }
    const u = this.unitByUid(uid); if (!u) return false;
    if (!this.inTeam(uid)) { if (!this.addToTeam(uid)) return false; }
    const old = s.placed.indexOf(uid);
    if (old === si) return false;
    if (old >= 0) { // mover de um espaço para outro é grátis
      if (s.placed[si] != null) this.unplace(s.placed[si]);
      s.placed[old] = null; s.slotLvl[si] = s.slotLvl[old]; s.slotLvl[old] = 0; s.slotSpent[si] = s.slotSpent[old]; s.slotSpent[old] = 0;
    } else {
      if (s.placed[si] != null) this.unplace(s.placed[si]);
      s.slotSpent[si] = 0; s.slotLvl[si] = 0;
    }
    s.placed[si] = uid;
    // reposicionar durante uma onda deixa a unidade 3 s sem atacar
    G.Battle.dirty = true; G.Battle.refreshSlots();
    if (old >= 0 && (G.Battle.phase === 'spawning' || G.Battle.phase === 'fighting') && G.Battle.enemies.length) G.Battle.slotRt[si].reposT = 3;
    G.UI.selUid = null;
    G.Sfx.place();
    G.Battle.dropIn(si);
    G.Battle.addFx('ring', G.Battle.slots[si].x, G.Battle.slots[si].y, (G.UNITS[u.defId].secret ? '#ffffff' : G.rarOf(G.UNITS[u.defId]).color), 50, 0.5);
    G.bus.emit('inv'); G.bus.emit('placed'); G.bus.emit('team');
    return true;
  },
  unplace(uid, noRefund) {
    const s = G.state, i = s.placed.indexOf(uid);
    if (i < 0) return;
    s.placed[i] = null; s.slotLvl[i] = 0; s.slotSpent[i] = 0;
    G.bus.emit('inv'); G.bus.emit('team');
  },
  autoPlace() { this.toggleTopDps(); },
  /* Escalar Top DPS: um clique coloca, troca e melhora (com até metade do ouro) os personagens de maior DPS da equipe */
  toggleTopDps() {
    const s = G.state;
    if (!s.units.length) { G.UI.toast('Você ainda não tem personagens: role na aba 🎲 Rolar.', '#ff9b2f'); return; }
    const before = s.team.join(',');
    this.autoTeam(true);   // escolhe no inventário os de maior DPS
    s.autoPlay = false;
    const r = G.Battle.autoPlayStep();
    const parts = [];
    if (s.team.join(',') !== before) parts.push('equipe = seus ' + s.team.filter(x => x != null).length + ' maiores DPS');
    if (r.placed) parts.push(r.placed + ' em campo');
    if (r.swapped) parts.push(r.swapped + ' trocado(s)');
    if (r.upgraded) parts.push(r.upgraded + ' melhoria(s)');
    let msg = parts.length ? '⚡ Top DPS: ' + parts.join(' · ') + '.' : '⚡ Nada a fazer agora.';
    if (r.noSlot) msg += ' <br>🧩 ' + r.noSlot + ' da equipe sem espaço: compre <b>Espaços no Caminho</b> em Melhorias.';
    G.UI.toast(msg, parts.length ? '#7df9ff' : '#ff9b2f', 3500);
    G.Sfx.tick(); G.UI.renderTeamBar();
  },


  slotUpgradeCost(i) {
    const s = G.state, u = this.unitByUid(s.placed[i]);
    if (!u) return Infinity;
    const r = G.UNITS[u.defId].rarity;
    const F = G.FIELD;
    return Math.round(this.rollCostAt(s.zone) * F.costBase * (1 + r) * Math.pow(F.costGrowth, s.slotLvl[i] || 0) * (1 - G.UPG_EFF.discount * (s.upg.discount || 0)) * (1 - G.Progress.starVal('campo')));
  },
  upgradeSlot(i, quiet) {
    const s = G.state;
    if ((s.slotLvl[i] || 0) >= G.MAX_SLOT_LVL) return false;
    const c = this.slotUpgradeCost(i);
    if (s.gold < c) { if (!quiet) { G.Sfx.error(); G.UI.toast('💰 Melhorar custa <b>' + G.fmt(c) + '</b> de ouro e você tem <b>' + G.fmt(s.gold) + '</b>.', '#ff4d6d', 3000); } return false; }
    this.spend(c);
    s.slotLvl[i] = (s.slotLvl[i] || 0) + 1;
    G.Sfx.buy();
    const sp = G.Battle.slots[i];
    G.Battle.addFx('nova', sp.x, sp.y, '#3d8bff', 60, 0.5);
    G.Battle.floater('NÍVEL ' + s.slotLvl[i] + '!', sp.x, sp.y - 50, '#7df9ff', 18, 1.2);
    if (G.Battle.slotRt[i]) { G.Battle.slotRt[i].spinT = 0.5; G.Battle.slotRt[i].lvlT = 0.8; }
    G.bus.emit('inv');
    return true;
  },
  /* Vender devolve o que foi pago na rolagem: o preço de 1 rolagem no banner da ilha do personagem
     (evoluídos juntaram 3 ou 9 cópias, então valem 3 ou 9 rolagens) */
  sellValue(u) {
    const d = G.UNITS[u.defId];
    return Math.round(this.rollCostAt(d.island || 0) * [1, 3, 9][u.evo || 0]);
  },
  sell(uid, silent) {
    const s = G.state, u = this.unitByUid(uid);
    if (!u || u.locked) return 0;
    const v = this.sellValue(u), ess = G.Progress.sellEssence(u);
    this.unplace(uid);
    s.units = s.units.filter(x => x !== u);
    const ti = s.team.indexOf(uid); if (ti >= 0) { s.team[ti] = null; G.bus.emit('team'); }
    this.addGold(v, true);
    s.essence += ess; this.lastEssence = ess;
    if (G.UI.selUid === uid) G.UI.selUid = null;
    if (G.UI.detailUid === uid) G.UI.detailUid = null;
    if (!silent) { G.Sfx.coin(); G.bus.emit('inv'); }
    return v;
  },
  sellRarity(r) {
    const list = G.state.units.filter(u => G.UNITS[u.defId].rarity === r && !u.locked && !this.isPlaced(u.uid));
    let total = 0; this.essTotal = 0;
    list.forEach(u => { total += this.sell(u.uid, true); this.essTotal += this.lastEssence || 0; });
    G.bus.emit('inv');
    const e0 = G.state.essence;
    if (list.length) { G.Sfx.coin(); G.UI.toast('Vendidas ' + list.length + ' unidades por 💰' + G.fmt(total) + ' e ✨' + G.fmt(this.essTotal || 0), '#ffd23d'); }
    else G.UI.toast('Nada para vender (travadas e posicionadas são protegidas).', '#aaa');
  },
  /* Vende Comuns repetidas (mantém 1 de cada, as travadas, posicionadas, com traço ou brilhantes) */
  sellSpareCommons() {
    const seen = {}, s = G.state; let n = 0;
    s.units.slice().sort((a, b) => b.evo - a.evo).forEach(u => {
      if (G.UNITS[u.defId].rarity !== 0) return;
      if (!seen[u.defId]) { seen[u.defId] = true; return; }
      if (u.locked || u.trait || u.shiny || this.isPlaced(u.uid)) return;
      this.sell(u.uid, true); n++;
    });
    if (n) { G.UI.toast('🎒 Inventário cheio: ' + n + ' Comuns repetidas vendidas automaticamente.', '#ffd23d'); G.bus.emit('inv'); }
    return n;
  },
  /* 6.13 Vende tudo menos a melhor cópia de cada personagem */
  sellAllButBest() {
    const s = G.state, best = {};
    const score = u => u.evo * 1000 + (u.trait ? G.TRAIT_BY_ID[u.trait].rarity * 10 + 5 : 0) + (u.shiny ? 50 : 0) + (u.lvl || 1) * 0.01;
    s.units.forEach(u => { if (!best[u.defId] || score(u) > score(best[u.defId])) best[u.defId] = u; });
    const list = s.units.filter(u => best[u.defId] !== u && !u.locked && !this.isPlaced(u.uid) && G.UNITS[u.defId].rarity < 3);
    let gold = 0, ess = 0;
    this.undoBuf = list.map(u => Object.assign({}, u));
    list.forEach(u => { gold += this.sell(u.uid, true); ess += this.lastEssence || 0; });
    this.undoGold = gold; this.undoEss = ess;
    G.bus.emit('inv');
    return { n: list.length, gold, ess };
  },
  /* 6.4 Desfazer a última venda */
  undoSale() {
    const s = G.state;
    if (!this.undoBuf || !this.undoBuf.length) return;
    if (s.gold < this.undoGold || s.essence < this.undoEss) { G.UI.toast('Não dá para desfazer: você já gastou o ouro ou a essência.', '#ff9b2f'); return; }
    s.gold -= this.undoGold; s.essence -= this.undoEss;
    this.undoBuf.forEach(u => s.units.push(u));
    G.UI.toast('↩ Venda desfeita (' + this.undoBuf.length + ').', '#7df9ff');
    this.undoBuf = null; G.bus.emit('inv');
  },
  evolveMaterials(u) {
    return G.state.units
      .filter(x => x !== u && x.defId === u.defId && x.evo === u.evo && !x.locked)
      .sort((a, b) => (this.isPlaced(a.uid) - this.isPlaced(b.uid)) || ((a.trait ? 1 : 0) - (b.trait ? 1 : 0)));
  },
  evolveEssenceCost(u) {
    const missing = Math.max(0, 2 - this.evolveMaterials(u).length);
    return missing * G.Progress.copyCost(u.defId, u.evo);
  },
  canEvolve(u) { return u && u.evo < 2 && G.state.essence >= this.evolveEssenceCost(u); },
  evolve(uid, silent, noEssence) {
    const u = this.unitByUid(uid);
    if (!u || u.evo >= 2) return false;
    const mats = this.evolveMaterials(u);
    const s = G.state;
    const ess = this.evolveEssenceCost(u);
    if (mats.length < 2 && (noEssence || s.essence < ess)) { if (!silent) { G.UI.toast('Precisa de 3 iguais destravadas, ou de ✨' + G.fmt(ess) + ' de essência para completar.', '#ff9b2f'); G.Sfx.error(); } return false; }
    if (mats.length < 2) s.essence -= ess;
    mats.slice(0, 2).forEach(m => {
      if (!u.trait && m.trait) u.trait = m.trait;
      if (m.shiny) u.shiny = true;
      const pi = s.placed.indexOf(m.uid);
      if (pi >= 0) { s.placed[pi] = this.isPlaced(u.uid) ? null : u.uid; s.slotLvl[pi] = 0; }
      if (m.variant && !u.variant) u.variant = m.variant;
      const ti = s.team.indexOf(m.uid); if (ti >= 0) s.team[ti] = this.inTeam(u.uid) ? null : u.uid;
      s.units = s.units.filter(x => x !== m);
    });
    u.evo++;
    s.stats.evolves++;
    if (!silent) {
      G.Sfx.evolve();
      G.FX.burst(innerWidth / 2, innerHeight / 2, [G.rarOf(G.UNITS[u.defId]).color, '#fff', '#ffd23d'], 80, 10);
      G.UI.toast('🌟 ' + G.UNITS[u.defId].name + ' evoluiu para ' + G.EVO_NAMES[u.evo] + '!', '#ffd23d');
      G.bus.emit('inv');
    }
    return true;
  },
  evolveAll() {
    let n = 0, changed = true;
    while (changed) {
      changed = false;
      for (const u of G.state.units.slice().sort((a, b) => this.isPlaced(b.uid) - this.isPlaced(a.uid))) {
        if (this.unitByUid(u.uid) && u.evo < 2 && this.evolveMaterials(u).length >= 2) { this.evolve(u.uid, true, true); n++; changed = true; break; }
      }
    }
    if (n) { G.Sfx.evolve(); G.UI.toast('🌟 ' + n + ' evoluções realizadas!', '#ffd23d'); G.bus.emit('inv'); }
    else G.UI.toast('Nenhuma evolução disponível (junte 3 iguais destravadas).', '#aaa');
  },
  rollTrait(uid, protect) {
    const s = G.state, u = this.unitByUid(uid);
    if (!u) return;
    const cost = protect ? G.TRAIT_COST.protect : G.TRAIT_COST.roll;
    if (s.shards < cost) { G.UI.toast('💎 Você precisa de ' + cost + ' Fragmento(s) de Traço (caem de chefões).', '#ff4d6d'); G.Sfx.error(); return; }
    s.shards -= cost;
    const lk = Math.sqrt(this.luck());
    s.traitPity = (s.traitPity || 0) + 1;
    const forced = s.traitPity >= G.TRAIT_PITY;           // piedade de traço: Épico+ garantido
    const pool = G.TRAITS.filter(t => !forced || t.rarity >= 3);
    const w = pool.map(t => t.chance * (t.rarity >= 2 ? lk : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), pick = pool[0];
    for (let i = 0; i < w.length; i++) { if (r < w[i]) { pick = pool[i]; break; } r -= w[i]; }
    if (pick.rarity >= 3) s.traitPity = 0;
    const cur = u.trait ? G.TRAIT_BY_ID[u.trait] : null;
    if (protect && cur && pick.rarity < cur.rarity) {
      s.stats.traits++;
      G.UI.toast('🔒 Saiu ' + pick.name + ' (' + G.RARITIES[pick.rarity].name + '), pior que o atual. Traço <b>' + cur.name + '</b> mantido.', '#7df9ff', 4000);
      G.bus.emit('inv'); return;
    }
    const before = G.unitStats(u).dps;
    u.trait = pick.id;
    s.stats.traits++;
    this.lastTraitRoll = { uid, before, after: G.unitStats(u).dps, pick: pick.id, prev: cur ? cur.id : null };
    const rar = G.RARITIES[pick.rarity];
    G.Sfx.reveal(Math.min(5, pick.rarity));
    if (pick.rarity >= 3) G.FX.burst(innerWidth / 2, innerHeight / 2, [rar.color, '#fff'], 60, 9);
    G.UI.toast('✨ Traço obtido: <b style="color:' + rar.color + '">' + pick.name + '</b> (' + rar.name + ') — ' + pick.desc, rar.color, 4000);
    G.bus.emit('inv');
  },

  /* ---------- Melhorias ---------- */
  upgradeCost(id) {
    const u = G.UPGRADES.find(x => x.id === id);
    return Math.round(u.base * Math.pow(u.mult, G.state.upg[id]));
  },
  buyUpgrade(id) {
    const u = G.UPGRADES.find(x => x.id === id), s = G.state;
    if (s.upg[id] >= u.max) return;
    if (!this.upgReqOk(u)) { G.Sfx.error(); G.UI.toast('🔒 Primeiro leve ' + G.UPG_BY_ID[u.req[0]].name + ' ao nível ' + u.req[1] + '.', '#ff9b2f'); return; }
    const c = this.upgradeCost(id);
    if (!this.spend(c)) { G.Sfx.error(); G.UI.toast('💰 Ouro insuficiente.', '#ff4d6d'); return; }
    s.upg[id]++;
    G.Sfx.buy();
    if (id === 'slots') { this.syncTeam(); const w = s.units.filter(u => !this.inTeam(u.uid)).sort((a, b) => G.unitStats(b).dps - G.unitStats(a).dps)[0]; if (w) this.addToTeam(w.uid, true); G.UI.toast('🧩 +1 espaço no caminho e +1 vaga na equipe!', '#7df9ff'); G.bus.emit('team'); }
    G.bus.emit('upg'); G.bus.emit('inv');
  },
  unlockAuto() {
    if (G.state.autoUnlocked) return;
    if (!this.rebUnlocked('auto')) { G.Sfx.error(); G.UI.toast('🤖 A rolagem automática libera com ' + G.REB_UNLOCKS.auto.reb + ' renascimentos.', '#ff9b2f'); return; }
    if (!this.spend(G.AUTO_ROLL_COST)) { G.Sfx.error(); G.UI.toast('💰 Precisa de ' + G.fmt(G.AUTO_ROLL_COST) + ' de ouro.', '#ff4d6d'); return; }
    G.state.autoUnlocked = true; G.state.settings.autoRoll = true;
    G.Sfx.buy(); G.UI.toast('🤖 Rolagem Automática desbloqueada!', '#7df9ff');
    G.bus.emit('settings'); G.bus.emit('upg');
  },
  /* Bônus temporários 2x: luck, gold, xp, shards (somam tempo, máx. 6 h acumuladas) */
  activateBuff(type, minutes, quiet) {
    const s = G.state, now = Date.now(), B = G.BUFFS[type]; if (!B) return;
    s.boosts[type] = Math.min(now + 6 * 3600000, Math.max(now, s.boosts[type] || 0) + minutes * 60000);
    if (!quiet) { G.UI.toast(B.icon + ' <b>' + B.name + '</b> por ' + minutes + ' min!', B.color, 4500); G.Sfx.win(); }
    G.bus.emit('buffs');
  },
  activateBoost(minutes, fromReward) { this.activateBuff('luck', minutes); },

  /* ---------- Zonas e prestígio ---------- */
  /* ---------- Dificuldades (Normal / Difícil / Pesadelo) ---------- */
  diffArr(d) {
    const s = G.state;
    if (d === s.diff) return { zoneWave: s.zoneWave, zoneBest: s.zoneBest, zoneCleared: s.zoneCleared };
    if (!s.diffData[d]) s.diffData[d] = { zoneWave: G.ZONES.map(() => 1), zoneBest: G.ZONES.map(() => 0), zoneCleared: G.ZONES.map(() => false) };
    return s.diffData[d];
  },
  diffOk(d, z) {
    if (d === 0) return z <= G.state.maxZone;
    return !!this.diffArr(d - 1).zoneCleared[z] && G.Progress.unlocked(G.DIFFS[d].unlock);
  },
  setDiff(d) {
    const s = G.state;
    if (d === s.diff) return;
    if (d > 0 && !G.Progress.unlocked(G.DIFFS[d].unlock)) { G.UI.toast(G.DIFFS[d].icon + ' ' + G.DIFFS[d].name + ' libera no nível ' + G.UNLOCKS[G.DIFFS[d].unlock].lvl + ' da conta.', '#ff9b2f'); return; }
    let z = s.zone;
    if (!this.diffOk(d, z)) { z = -1; for (let k = G.ZONES.length - 1; k >= 0; k--) if (this.diffOk(d, k)) { z = k; break; } }
    if (z < 0) { G.UI.toast('Conclua a onda ' + G.WAVES_PER_ZONE + ' de uma fase no modo ' + G.DIFFS[d - 1].name + ' para abrir o ' + G.DIFFS[d].name + '.', '#ff9b2f', 4500); return; }
    const nd = this.diffArr(d);
    s.diffData[s.diff] = { zoneWave: s.zoneWave, zoneBest: s.zoneBest, zoneCleared: s.zoneCleared };
    s.zoneWave = nd.zoneWave; s.zoneBest = nd.zoneBest; s.zoneCleared = nd.zoneCleared;
    delete s.diffData[d];
    s.diff = d; s.zone = z;
    G.Battle.mode = 'normal'; G.Battle.md = null;
    G.Battle.setZone(z);
    G.UI.toast(G.DIFFS[d].icon + ' Modo ' + G.DIFFS[d].name + '! Inimigos com ' + G.DIFFS[d].hp + 'x vida, ' + G.DIFFS[d].gold + 'x ouro e ' + G.DIFFS[d].shards + 'x fragmentos.', G.DIFFS[d].color, 4500);
    G.bus.emit('zone'); G.bus.emit('inv');
  },
  zoneStatus(z) {
    const s = G.state;
    if (s.diff > 0) return this.diffOk(s.diff, z) ? 'open' : 'locked';
    if (z <= s.maxZone) return 'open';
    if (z === s.maxZone + 1 && s.zoneCleared[z - 1]) return 'buyable';
    return 'locked';
  },
  unlockZone(z) {
    if (this.zoneStatus(z) !== 'buyable') return;
    if (G.state.prestige < G.ZONES[z].reb) { G.Sfx.error(); G.UI.toast('🌅 Precisa de ' + G.ZONES[z].reb + ' renascimento(s) para abrir ' + G.ZONES[z].name + '.', '#ff9b2f', 4500); return; }
    const c = G.ZONES[z].unlock;
    if (!this.spend(c)) { G.Sfx.error(); G.UI.toast('💰 Precisa de ' + G.fmt(c) + ' de ouro.', '#ff4d6d'); return; }
    G.state.maxZone = z; G.state.rollIsland = z;
    G.Sfx.win(); G.UI.toast('🗺️ ' + G.ZONES[z].name + ' desbloqueada! Seus personagens vieram junto.', '#ffd23d');
    this.travel(z);
    if (G.UI.tab !== 'battle') G.UI.setTab('battle');   // já leva para a batalha na ilha nova
    return true;
  },
  travel(z) {
    if (z > G.state.maxZone || !this.diffOk(G.state.diff, z)) return;
    G.Battle.mode = 'normal'; G.Battle.md = null;
    G.state.zone = z;
    G.Battle.setZone(z);
    G.bus.emit('zone'); G.bus.emit('inv');
  },
  canPrestige() { return G.Progress.canRebirth(); },
  doPrestige() { G.Progress.doRebirth(); },

  /* ---------- Missões diárias ---------- */
  ensureQuests() {
    const s = G.state, day = G.today();
    if (s.quests && s.quests.day === day) return;
    const pool = G.shuffle(G.QUEST_POOL.slice()).slice(0, G.Progress.unlocked('quest4') ? 4 : 3);
    s.quests = { day, list: pool.map(q => ({ id: q.id, base: s.stats[q.stat] || 0, claimed: false })) };
    G.bus.emit('quests');
  },
  addFourthQuest() {
    const s = G.state; if (!s.quests || s.quests.list.length >= 4) return;
    const have = s.quests.list.map(q => q.id);
    const q = G.shuffle(G.QUEST_POOL.filter(x => have.indexOf(x.id) < 0))[0];
    if (q) { s.quests.list.push({ id: q.id, base: s.stats[q.stat] || 0, claimed: false }); G.bus.emit('quests'); }
  },
  questInfo(q) {
    const def = G.QUEST_POOL.find(x => x.id === q.id);
    const prog = Math.min(def.target, (G.state.stats[def.stat] || 0) - q.base);
    return { def, prog, done: prog >= def.target };
  },
  giveReward(rw) {
    const s = G.state, parts = [];
    if (rw.goldRolls) { const g = this.rollCost() * rw.goldRolls; this.addGold(g, true); parts.push('💰' + G.fmt(g)); }
    if (rw.shards) { s.shards += rw.shards; parts.push('💎' + rw.shards); }
    if (rw.freeRolls) { s.freeRolls += rw.freeRolls; parts.push('🎲' + rw.freeRolls + ' rolagens grátis'); }
    if (rw.boost) { this.activateBuff('luck', rw.boost, true); parts.push('🍀 Sorte x2 ' + rw.boost + 'min'); }
    if (rw.buff) { this.activateBuff(rw.buff, rw.min, true); parts.push(G.BUFFS[rw.buff].icon + ' ' + G.BUFFS[rw.buff].name + ' ' + rw.min + 'min'); }
    if (rw.essence) { s.essence += Math.round(rw.essence * G.Progress.essMult()); parts.push('✨' + rw.essence + ' essência'); }
    if (rw.epic) { const res = G.Roll.core(3); parts.push('🟣 ' + G.UNITS[res.def.id].name + ' (' + G.RARITIES[res.r].name + ')'); G.bus.emit('inv'); }
    if (rw.xp) { G.Progress.addXp(rw.xp); parts.push('⭐ ' + rw.xp + ' XP'); }
    return parts.join(' · ');
  },
  claimQuest(i) {
    const q = G.state.quests.list[i]; if (!q || q.claimed) return;
    const info = this.questInfo(q); if (!info.done) return;
    q.claimed = true;
    const txt = this.giveReward(info.def.reward);
    G.Sfx.win(); G.UI.toast('📜 Missão concluída! ' + txt + ' · ⭐ ' + G.ACC.xp.quest + ' XP', '#ffd23d', 4000);
    G.Progress.addXp(G.ACC.xp.quest);
    G.bus.emit('quests');
  },
  questsReady() { const q = G.state.quests; return q ? q.list.filter(x => !x.claimed && this.questInfo(x).done).length : 0; },

  /* ---------- Códigos ---------- */
  /* Libera tudo que o jogo tem (código ADM) */
  adminAll() {
    const s = G.state, n = G.ZONES.length;
    s.gold = Math.max(s.gold, 1e15); s.shards = Math.max(s.shards, 9999); s.essence = Math.max(s.essence, 1e9);
    s.stars = Math.max(s.stars, 9999); s.freeRolls = Math.max(s.freeRolls, 999);
    s.prestige = Math.max(s.prestige, ...G.ZONES.map(Z => Z.reb || 0), ...Object.values(G.REB_UNLOCKS).map(r => r.reb));
    // ilhas: todas abertas e concluídas, 3 estrelas, em todas as dificuldades
    s.maxZone = n - 1; s.zoneCleared = G.ZONES.map(() => true);
    s.zoneBest = s.zoneBest.map(b => Math.max(b || 0, 20)); s.runBest = s.runBest.map(b => Math.max(b || 0, 20));
    G.DIFFS.forEach((D, d) => {
      G.ZONES.forEach((_, z) => { s.stageStars[d + ':' + z] = 3; });
      if (d > 0 && d !== s.diff) { const A = this.diffArr(d); A.zoneCleared = G.ZONES.map(() => true); A.zoneBest = A.zoneBest.map(b => Math.max(b || 0, 20)); }
    });
    s.announced = s.announced || {}; G.ZONES.forEach((_, z) => { s.announced[z] = 2; });
    // melhorias e loja de estrelas no máximo
    G.UPGRADES.forEach(u => { s.upg[u.id] = u.max; });
    G.STAR_SHOP.forEach(it => { s.starUpg[it.id] = it.max; });
    s.autoUnlocked = true;
    // conta no nível máximo
    s.acc.lvl = G.ACC.maxLvl; s.acc.xp = 0;
    // todos os personagens (1 de cada que falta, já ★★) e o Índice completo
    G.UNITS.forEach(d => { s.discovered[d.id] = true; if (!s.units.some(u => u.defId === d.id)) { const u = this.addUnit(d.id, false); u.evo = 2; } });
    s.admin = true; G.INV_MAX = Math.max(G.INV_MAX, 400);
    G.Progress.refreshAnimeCache();
    this.syncTeam(); this.autoTeam(true);
    G.Battle.dirty = true;
    ['inv', 'upg', 'zone', 'acc', 'quests', 'team', 'settings', 'buffs'].forEach(e => G.bus.emit(e));
    G.UI.updateTop(); if (G.UI.updateAcc) G.UI.updateAcc(); G.UI.render();
    G.Save.save();
    G.Sfx.win(); G.FX.burst(innerWidth / 2, innerHeight / 2, 'rainbow', 160, 14);
    G.UI.toast('🛠️ <b>Modo ADM:</b> tudo liberado!', '#ffd23d', 5000);
  },
  redeemCode(raw) {
    const code = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return;
    if (code === G.ADMIN_CODE) {   // código de administrador: libera tudo (pode usar de novo)
      G.UI.modal({ title: '🛠️ Código ADM', html: '<p>Isso libera <b>tudo</b> do jogo: todas as ilhas e dificuldades, todos os personagens (inclusive os secretos, já ★★), todas as melhorias no máximo, nível de conta máximo e muitos recursos.</p><p class="mini-desc">Não dá para desfazer (só com Resetar, na Config).</p>',
        buttons: [{ text: 'Cancelar' }, { text: '🛠️ Liberar tudo', cls: 'primary', onClick: () => this.adminAll() }] });
      return;
    }
    const c = G.CODES[code];
    if (!c) { G.Sfx.error(); G.UI.toast('❌ Código inválido.', '#ff4d6d'); return; }
    if (G.state.codesUsed.includes(code)) { G.Sfx.error(); G.UI.toast('Esse código já foi usado.', '#ff9b2f'); return; }
    G.state.codesUsed.push(code);
    const txt = this.giveReward(c);
    G.Sfx.win(); G.UI.toast('🎁 Código resgatado! ' + txt, '#4dff88', 4500);
    G.bus.emit('quests'); G.bus.emit('inv');
  }
};

/* ---------- Tutorial com setas ---------- */
G.Tutorial = {
  steps: [
    { text: 'Toque em <b>ROLAR</b> — a primeira rolagem é grátis!', target: () => document.getElementById('rollBtn') },
    { text: 'Ele já entrou na sua <b>equipe</b>! Toque na carta dele.', target: () => document.querySelector('#teamBar .tcard[data-uid]') },
    { text: 'Agora toque num espaço <b>+</b> ao lado do caminho.', target: () => {
      const i = G.Battle.slots.findIndex((_, k) => k < G.Game.slotCount() && G.state.placed[k] == null);
      return { slot: i < 0 ? 0 : i };
    } },
    { text: 'Toque nos inimigos para causar dano extra! Derrotá-los dá <b>OURO</b> 💰', target: () => {
      const e = G.Battle.enemies[0];
      return e ? { pos: { x: e.x, y: e.y } } : { pos: { x: 480, y: 270 } };
    } }
  ],
  init() {
    this.el = document.getElementById('tutorial');
    this.bubble = this.el.querySelector('.tut-bubble');
    this.arrow = this.el.querySelector('.tut-arrow');
    this.clicks = 0;
    G.bus.on('rollDone', () => { if (G.state.tutorial === 0) { G.state.tutorial = 1; G.UI.setTab('battle'); } });
    G.bus.on('select', () => { if (G.state.tutorial === 1) G.state.tutorial = 2; });
    G.bus.on('placed', () => { if (G.state.tutorial <= 2) { G.state.tutorial = 3; this.t3 = performance.now(); } });
    G.bus.on('click', () => { if (G.state.tutorial === 3 && ++this.clicks >= 4) this.finish(); });
  },
  finish() {
    G.state.tutorial = 99;
    this.el.classList.add('hidden');
    G.UI.toast('Dica: cada unidade solta um ESPECIAL quando a barrinha enche. Encha a 🔥 Fúria tocando nos inimigos!', '#7df9ff', 5000);
  },
  update() {
    const s = G.state;
    if (s.tutorial >= 4 || !document.getElementById('modal').classList.contains('hidden')) { this.el.classList.add('hidden'); return; }
    if (s.tutorial === 0 && G.UI.tab !== 'roll' && !G.Roll.busy) G.UI.setTab('roll');
    if ((s.tutorial === 1 || s.tutorial === 2) && G.UI.tab !== 'battle') G.UI.setTab('battle');
    if (s.tutorial === 3 && this.t3 && performance.now() - this.t3 > 12000) { this.finish(); return; }
    if (s.tutorial === 0 && G.Roll.busy) { this.el.classList.add('hidden'); return; }
    if (s.tutorial === 1 && G.UI.selUid != null) s.tutorial = 2;
    const st = this.steps[s.tutorial];
    let tgt = st.target(), x, y, yb;
    if (!tgt) { this.el.classList.add('hidden'); return; }
    if (tgt instanceof Element) {
      const r = tgt.getBoundingClientRect();
      if (!r.width) { this.el.classList.add('hidden'); return; }
      x = r.left + r.width / 2; y = r.top; yb = r.bottom;
    } else {
      const p = tgt.slot != null ? G.Battle.slots[tgt.slot] : tgt.pos;
      const c = G.Battle.clientPos(p.x, p.y - 30);
      x = c.x; y = c.y; yb = y + 50;
    }
    this.el.classList.remove('hidden');
    if (this.bubble.innerHTML !== st.text) this.bubble.innerHTML = st.text;
    const bw = this.el.offsetWidth, bh = this.el.offsetHeight;
    const below = y - bh < 8;
    this.el.classList.toggle('below', below);
    const left = Math.max(8, Math.min(innerWidth - bw - 8, x - bw / 2));
    this.el.style.left = left + 'px';
    this.el.style.top = (below ? yb + 4 : y - bh - 4) + 'px';
    this.arrow.style.left = (x - left - 12) + 'px';
  }
};

/* ---------- Inicialização e laço ---------- */
(function () {
  let last = performance.now(), acc1 = 0, autoAcc = 0, hiddenAt = 0;

  const STEP = 1 / 60;
  let simAcc = 0;
  function frame(now) {
    const realDt = Math.min(0.25, (now - last) / 1000); last = now;
    const dt = Math.min(0.05, realDt);
    const s = G.state;
    // passo fixo de 1/60 s com acumulador: a simulação anda igual em PC fraco e em x2/x3
    if (!G.paused) {
      simAcc += realDt * (s.settings.speed || 1);
      const maxSteps = 5 * (s.settings.speed || 1);
      let n = 0;
      while (simAcc >= STEP && n < maxSteps) { G.Battle.update(STEP); simAcc -= STEP; n++; }
      if (n >= maxSteps) simAcc = 0;
    }
    G.Battle.render();

    acc1 += dt;
    if (acc1 >= 1) {
      acc1 -= 1; G.Game.trackIncome(); G.Game.ensureQuests();
      // estatísticas do perfil: tempo jogado e personagem mais usado
      s.stats.playTime = (s.stats.playTime || 0) + 1;
      G.Battle.slotRt.forEach(rt => { if (rt.unit) s.usage[rt.unit.defId] = (s.usage[rt.unit.defId] || 0) + 1; });
      G.Events.tick(); G.UI.checkNewIsland();
      if (G.UI.tab === 'roll' && !G.Roll.busy) { const eb = document.querySelector('.evbar'); if (eb) G.UI.renderRollScreen(); }
      if (G.state.login.last !== G.today() && G.state.tutorial >= 4 && !G.Roll.busy && document.getElementById('modal').classList.contains('hidden') && document.getElementById('rollOverlay').classList.contains('hidden')) G.Progress.checkLogin();
    }

    if (s.autoUnlocked && s.settings.autoRoll && !G.Roll.busy && s.tutorial >= 1) {
      autoAcc += dt;
      if (autoAcc >= G.Game.autoInterval()) { autoAcc = 0; if (G.Roll.canRoll()) G.Roll.roll(true); }
    }
    G.UI.frame(now);
    G.Tutorial.update();
    requestAnimationFrame(frame);
  }

  function start() {
    const hadSave = G.Save.load();
    G.Progress.refreshAnimeCache();
    if (G.state.admin) G.INV_MAX = Math.max(G.INV_MAX, 400);   // modo ADM: inventário maior
    if (G.state.units.length && !G.state.team.some(x => x != null)) G.Game.autoTeam();   // saves antigos: monta a equipe
    G.Game.lastKills = G.state.stats.kills;
    G.Game.ensureQuests();
    G.FX.init();
    // 7.6 erros visíveis: avisa e salva
    window.addEventListener('error', ev => {
      if (/ResizeObserver/.test(ev.message || '')) return;   // aviso inofensivo do navegador
      console.error(ev.error || ev.message);
      try { G.Save.save(); } catch (e) { }
      if (G.UI && G.UI.toast && !G._errShown) { G._errShown = true; G.UI.toast('⚠️ Algo deu errado, mas seu progresso está salvo. Se algo travar, recarregue a página.', '#ff4d6d', 6000); setTimeout(() => { G._errShown = false; }, 15000); }
    });
    G.UI.init();
    G.Battle.init(document.getElementById('map'));
    G.Tutorial.init();
    G.UI.initScreens();
    G.UI.setTab(G.state.tutorial >= 4 ? 'map' : G.state.tutorial === 0 ? 'roll' : 'battle');
    document.querySelectorAll('#tabs button').forEach(b => { const t = G.TXT.tabs[b.dataset.tab]; if (t) { b.querySelector('span').textContent = t; b.setAttribute('aria-label', t); } });
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => { });
    G.Save.startAuto();
    if (hadSave) G.Save.offlineGain((Date.now() - G.state.lastSave) / 1000);
    if (!G.state.introSeen) setTimeout(() => G.UI.showIntro(0), 300);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = Date.now(); G.Save.save(); }
      else if (hiddenAt) { G.Save.offlineGain((Date.now() - hiddenAt) / 1000); hiddenAt = 0; last = performance.now(); }
    });
    if (/[?&]debug\b/.test(location.search)) window.G_DEBUG = G; // só com ?debug na URL
    requestAnimationFrame(t => { last = t; frame(t); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
