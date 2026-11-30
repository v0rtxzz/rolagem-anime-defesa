/* Lógica central (economia, melhorias, zonas, prestígio, missões, códigos), tutorial e laço principal */
window.G = window.G || {};

G.Game = {
  /* ---------- Multiplicadores ---------- */
  boostActive() { return G.state.boostUntil > Date.now(); },
  luck() {
    const s = G.state, P = G.Progress;
    return (1 + 0.1 * s.upg.luck) * (1 + P.starVal('sorte')) * P.indexLuck() * (this.boostActive() ? 2 : 1);
  },
  goldUpgMult(l) { const c = G.GOLD_UPG_SOFTCAP; return l <= c.lvl ? Math.pow(1.15, l) : Math.pow(1.15, c.lvl) * Math.pow(c.mult, l - c.lvl); },
  goldMult() {
    const s = G.state, P = G.Progress;
    return this.goldUpgMult(s.upg.gold) * P.accGold() * (1 + P.starVal('ouro')) * (1 + G.REBIRTH.passiveGold * s.prestige);
  },
  dmgMult() { const P = G.Progress; return P.accDmg() * (1 + P.starVal('dano')) * P.indexDmg(); },
  clickDmg() { const l = G.state.upg.click; return (5 + 4 * l) * Math.pow(1.12, l) * this.dmgMult() * (1 + G.Progress.starVal('clique')); },
  pityMax() { return G.PITY - G.Progress.starVal('piedade'); },
  slotCount() { return Math.min(10, 3 + G.state.upg.slots); },
  rollCost() { return this.rollCostAt(G.state.zone); },
  rollCostAt(z) { return Math.round(20 * Math.pow(8, z)); },
  rollTime() { return Math.max(0.6, 3.0 * Math.pow(0.84, G.state.upg.speed)); },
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
  trackIncome() { // chamado a cada 1 s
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
    G.state.units.push(u); return u;
  },
  isPlaced(uid) { return G.state.placed.indexOf(uid) >= 0 && G.state.placed.indexOf(uid) < this.slotCount(); },
  placeUnit(uid, si) {
    const s = G.state;
    if (si < 0 || si >= this.slotCount()) { G.UI.toast('🔒 Espaço bloqueado. Compre mais espaços em Melhorias.', '#ff9b2f'); G.Sfx.error(); return; }
    const u = this.unitByUid(uid); if (!u) return;
    const old = s.placed.indexOf(uid);
    if (old >= 0) { s.placed[old] = null; s.slotLvl[si] = s.slotLvl[old]; s.slotLvl[old] = 0; }
    else if (s.placed[si] !== uid) s.slotLvl[si] = 0;
    s.placed[si] = uid;
    G.UI.selUid = null;
    G.Sfx.place();
    G.Battle.addFx('ring', G.Battle.slots[si].x, G.Battle.slots[si].y, G.RARITIES[G.UNITS[u.defId].rarity].color, 50, 0.5);
    G.bus.emit('inv'); G.bus.emit('placed');
  },
  unplace(uid) {
    const i = G.state.placed.indexOf(uid);
    if (i >= 0) { G.state.placed[i] = null; G.state.slotLvl[i] = 0; G.bus.emit('inv'); }
  },
  autoPlace() {
    const s = G.state, n = this.slotCount();
    const byDps = (a, b) => G.unitStats(b).dps - G.unitStats(a).dps;
    const role = r => s.units.filter(u => G.UNITS[u.defId].role === r).sort((a, b) => G.UNITS[b.defId].rarity - G.UNITS[a.defId].rarity || b.evo - a.evo)[0];
    const picks = [];
    if (n >= 4) { const f = role('farm'); if (f) picks.push(f); }
    if (n >= 5) { const sp = role('support'); if (sp) picks.push(sp); }
    const ranked = picks.concat(s.units.filter(u => picks.indexOf(u) < 0 && !G.UNITS[u.defId].role).sort(byDps)).slice(0, n);
    if (!ranked.length) { G.UI.toast('Você ainda não tem unidades. Role primeiro!', '#ff9b2f'); return; }
    const prev = s.placed.slice();
    for (let i = 0; i < 10; i++) { s.placed[i] = i < n ? (ranked[i] ? ranked[i].uid : null) : null; if (s.placed[i] !== prev[i]) s.slotLvl[i] = 0; }
    G.Sfx.place(); G.UI.toast('⚡ Melhores unidades posicionadas!', '#7df9ff');
    G.bus.emit('inv'); G.bus.emit('placed');
  },
  slotUpgradeCost(i) {
    const s = G.state, u = this.unitByUid(s.placed[i]);
    if (!u) return Infinity;
    const r = G.UNITS[u.defId].rarity;
    return Math.round(this.rollCost() * 1.5 * (1 + r) * Math.pow(1.75, s.slotLvl[i] || 0));
  },
  upgradeSlot(i) {
    const s = G.state;
    if ((s.slotLvl[i] || 0) >= G.MAX_SLOT_LVL) return false;
    const c = this.slotUpgradeCost(i);
    if (!this.spend(c)) { G.Sfx.error(); G.UI.toast('💰 Precisa de ' + G.fmt(c) + ' de ouro.', '#ff4d6d'); return false; }
    s.slotLvl[i] = (s.slotLvl[i] || 0) + 1;
    G.Sfx.buy();
    const sp = G.Battle.slots[i];
    G.Battle.addFx('nova', sp.x, sp.y, '#3d8bff', 60, 0.5);
    G.Battle.floater('NÍVEL ' + s.slotLvl[i] + '!', sp.x, sp.y - 50, '#7df9ff', 18, 1.2);
    G.bus.emit('inv');
    return true;
  },
  sellValue(u) {
    const r = G.UNITS[u.defId].rarity;
    return Math.round(G.RARITIES[r].sell * [1, 3, 9][u.evo || 0] * this.rollCostAt(G.state.maxZone) / 20);
  },
  sell(uid, silent) {
    const s = G.state, u = this.unitByUid(uid);
    if (!u || u.locked) return 0;
    const v = this.sellValue(u), ess = G.Progress.sellEssence(u);
    this.unplace(uid);
    s.units = s.units.filter(x => x !== u);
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
      s.units = s.units.filter(x => x !== m);
    });
    u.evo++;
    s.stats.evolves++;
    if (!silent) {
      G.Sfx.evolve();
      G.FX.burst(innerWidth / 2, innerHeight / 2, [G.RARITIES[G.UNITS[u.defId].rarity].color, '#fff', '#ffd23d'], 80, 10);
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
  rollTrait(uid) {
    const s = G.state, u = this.unitByUid(uid);
    if (!u) return;
    if (s.shards < 1) { G.UI.toast('💎 Você precisa de Fragmentos de Traço (caem de chefões).', '#ff4d6d'); G.Sfx.error(); return; }
    s.shards--;
    const lk = Math.sqrt(this.luck());
    const w = G.TRAITS.map(t => t.chance * (t.rarity >= 2 ? lk : 1));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), pick = G.TRAITS[0];
    for (let i = 0; i < w.length; i++) { if (r < w[i]) { pick = G.TRAITS[i]; break; } r -= w[i]; }
    u.trait = pick.id;
    s.stats.traits++;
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
    const c = this.upgradeCost(id);
    if (!this.spend(c)) { G.Sfx.error(); G.UI.toast('💰 Ouro insuficiente.', '#ff4d6d'); return; }
    s.upg[id]++;
    G.Sfx.buy();
    G.bus.emit('upg'); G.bus.emit('inv');
  },
  unlockAuto() {
    if (G.state.autoUnlocked) return;
    if (!this.spend(G.AUTO_ROLL_COST)) { G.Sfx.error(); G.UI.toast('💰 Precisa de ' + G.fmt(G.AUTO_ROLL_COST) + ' de ouro.', '#ff4d6d'); return; }
    G.state.autoUnlocked = true; G.state.settings.autoRoll = true;
    G.Sfx.buy(); G.UI.toast('🤖 Rolagem Automática desbloqueada!', '#7df9ff');
    G.bus.emit('settings'); G.bus.emit('upg');
  },
  activateBoost(minutes, fromReward) {
    const s = G.state, now = Date.now();
    s.boostUntil = Math.max(now, s.boostUntil) + minutes * 60000;
    G.UI.toast('🍀 Impulso de Sorte x2 por ' + minutes + ' min!' + (fromReward ? ' (recompensa)' : ''), '#4dff88', 4500);
    G.Sfx.win();
  },

  /* ---------- Zonas e prestígio ---------- */
  zoneStatus(z) {
    const s = G.state;
    if (z <= s.maxZone) return 'open';
    if (z === s.maxZone + 1 && s.zoneCleared[z - 1]) return 'buyable';
    return 'locked';
  },
  unlockZone(z) {
    if (this.zoneStatus(z) !== 'buyable') return;
    const c = G.ZONES[z].unlock;
    if (!this.spend(c)) { G.Sfx.error(); G.UI.toast('💰 Precisa de ' + G.fmt(c) + ' de ouro.', '#ff4d6d'); return; }
    G.state.maxZone = z;
    G.Sfx.win(); G.UI.toast('🗺️ ' + G.ZONES[z].name + ' desbloqueada!', '#ffd23d');
    this.travel(z);
  },
  travel(z) {
    if (z > G.state.maxZone) return;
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
    if (rw.boost) { this.activateBoost(rw.boost, true); parts.push('🍀 Sorte x2 ' + rw.boost + 'min'); }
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
  redeemCode(raw) {
    const code = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return;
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
    { text: 'Toque na sua nova unidade para selecioná-la.', target: () => document.querySelector('#tabContent .ucard') },
    { text: 'Agora toque num espaço <b>+</b> ao lado do tapete vermelho.', target: () => {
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
    G.bus.on('rollDone', () => { if (G.state.tutorial === 0) { G.state.tutorial = 1; G.UI.setTab('inv'); } });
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
    if (s.tutorial >= 4) { this.el.classList.add('hidden'); return; }
    if (s.tutorial === 1 && G.UI.tab !== 'inv') G.UI.setTab('inv');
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
    if (acc1 >= 1) { acc1 -= 1; G.Game.trackIncome(); G.Game.ensureQuests(); }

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
    G.Game.ensureQuests();
    G.FX.init();
    G.UI.init();
    G.Battle.init(document.getElementById('map'));
    G.Tutorial.init();
    G.Save.startAuto();
    if (hadSave) G.Save.offlineGain((Date.now() - G.state.lastSave) / 1000);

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
