/* Interface: barra superior, botão de rolar, abas (unidades, melhorias, zonas, índice, missões, config), modais e avisos */
window.G = window.G || {};

G.UI = {
  tab: 'inv', selUid: null, detailUid: null, infoSlot: null, filter: -1, lastTop: 0, marked: {},

  init() {
    this.$ = id => document.getElementById(id);
    this.content = this.$('tabContent');
    document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => this.setTab(b.dataset.tab)));
    this.$('rollBtn').addEventListener('click', () => { G.Sfx.unlock(); G.Roll.roll(false); });
    this.$('roll10Btn').addEventListener('click', () => { G.Sfx.unlock(); G.Roll.roll10(); });
    this.$('islandPick').addEventListener('click', e => {
      const b = e.target.closest('[data-ip]'); if (!b || G.Roll.busy) return;
      const s = G.state; s.rollIsland = Math.max(0, Math.min(s.maxZone, (s.rollIsland || 0) + +b.dataset.ip));
      G.Sfx.tick(); this.renderRollBox(); this.updateTop();
    });
    this.$('btnHelp').addEventListener('click', () => this.showIntro(0));
    G.bus.on('buffs', () => this.updateTop());
    this.$('btnPause').addEventListener('click', () => this.togglePause());
    this.$('autoStop').addEventListener('click', e => {
      const b = e.target.closest('[data-stop]'); if (!b) return;
      const f = G.state.settings.autoStop; f[b.dataset.stop] = !f[b.dataset.stop]; this.renderRollBox();
    });
    G.bus.on('synergy', () => this.renderSynergy());
    this.$('btnAuto').addEventListener('click', () => {
      const s = G.state;
      if (!s.autoUnlocked) { G.Game.unlockAuto(); return; }
      s.settings.autoRoll = !s.settings.autoRoll; this.renderRollBox();
    });
    this.$('chkSkip').addEventListener('change', e => { G.state.settings.skipAnim = e.target.checked; });
    this.$('btnSpeed').addEventListener('click', () => {
      const s = G.state.settings, max = G.Progress.unlocked('speed3') ? 3 : G.Progress.unlocked('speed2') ? 2 : 1;
      if (max === 1) { this.toast('⏩ Velocidade x2 libera no ' + G.Progress.lockText('speed2').replace('🔒 ', '') + ' da conta.', '#ff9b2f'); return; }
      s.speed = (s.speed || 1) >= max ? 1 : (s.speed || 1) + 1; this.renderMapCtrls();
    });
    this.$('accBox').addEventListener('click', () => this.showAccount());
    G.bus.on('acc', () => this.updateAcc());
    this.$('btnCall').addEventListener('click', () => G.Battle.callEarly());
    this.$('btnFull').addEventListener('click', () => this.toggleFullscreen());
    this.$('mBody').addEventListener('click', e => {
      const b = e.target.closest('[data-mact]'); if (!b || this.infoSlot == null) return;
      const si = this.infoSlot;
      if (b.dataset.mact === 'up') G.Game.upgradeSlot(si);
      if (b.dataset.mact === 'tgt') { if (!G.Progress.unlocked('target')) { this.toast('🎯 Prioridade de mira libera no nível ' + G.UNLOCKS.target.lvl + ' da conta.', '#ff9b2f'); return; } G.state.slotTarget[si] = b.dataset.v; G.Sfx.tick(); }
      this.showSlotInfo(si);
    });
    this.$('btnRepeat').addEventListener('click', () => { const s = G.state.settings; s.repeat = !s.repeat; this.renderMapCtrls(); });
    this.$('btnAutoPlace').addEventListener('click', () => G.Game.toggleTopDps());
    this.$('btnFury').addEventListener('click', () => { G.Sfx.unlock(); G.Battle.furyAttack(); });
    this.$('modal').addEventListener('click', e => { if (e.target.id === 'modal' && this.modalDismiss) this.closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { this.selUid = null; this.infoSlot = null; this.closeModal(); this.render(); }
      if ((e.key === 'p' || e.key === 'P') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) this.togglePause();
      if ((e.key === 'n' || e.key === 'N') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) G.Battle.callEarly();
      if ((e.key === 'f' || e.key === 'F') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) G.Battle.furyAttack();
      if ((e.key === ' ' || e.key === 'r' || e.key === 'R') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault(); if (document.getElementById('rollOverlay').classList.contains('hidden')) G.Roll.roll(false);
      }
    });
    this.content.addEventListener('click', e => this.onContentClick(e));
    this.content.addEventListener('pointerdown', e => { this._touchT = performance.now(); this.onPointerDown(e); });
    this.content.addEventListener('wheel', () => { this._touchT = performance.now(); }, { passive: true });
    this.content.addEventListener('touchmove', () => { this._touchT = performance.now(); }, { passive: true });
    this.content.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') this._hoverInv = true; });
    this.content.addEventListener('pointerleave', () => { this._hoverInv = false; });

    G.bus.on('inv', () => this.scheduleRender());
    G.bus.on('upg', () => { this.renderRollBox(); if (this.tab === 'upg' || this.tab === 'zones') this.render(); });
    G.bus.on('zone', () => { this.renderRollBox(); if (this.tab === 'zones') this.render(); });
    G.bus.on('quests', () => { if (this.tab === 'quests') this.render(); });
    G.bus.on('settings', () => this.renderRollBox());
    G.bus.on('roll', () => this.renderRollBox());

    this.$('chkSkip').checked = G.state.settings.skipAnim;
    this.renderRollBox(); this.renderMapCtrls(); this.render(); this.updateTop(); this.updateAcc();
  },

  /* ---------- Atualização contínua ---------- */
  frame() {
    const now = performance.now();
    const fu = Math.floor(G.Battle.fury), fb = this.$('btnFury');
    if (fb._v !== fu) {
      fb._v = fu;
      fb.querySelector('.fury-fill').style.width = fu + '%';
      const fm = G.state.settings.furyMode === 'freeze' && G.Progress.unlocked('furyFreeze') ? '❄' : '🔥';
      fb.querySelector('.fury-txt').textContent = fu >= 100 ? fm + ' FÚRIA PRONTA! (F)' : fm + ' Fúria ' + fu + '%';
      fb.classList.toggle('ready', fu >= 100);
    }
    // ienes da partida: contador e cartas da equipe sempre em dia
    const yv = Math.floor(G.state.yen || 0), ye = this.$('yenVal');
    if (ye && ye._v !== yv) { ye._v = yv; ye.textContent = G.fmt(yv); if (this.tab === 'battle') this.renderTeamBar(); }
    if (now - this.lastTop > 200) {
      this.lastTop = now; this.updateTop();
      this.$('btnCall').classList.toggle('dim', !G.Battle.canCallEarly());
      const qr = G.Game.questsReady();
      if (qr > (this._qr || 0)) this.toast('📜 Missão diária concluída! Colete na aba Missões.', '#ffd23d', 3500);
      this._qr = qr;
      if (now - (this._achT || 0) > 2000) { this._achT = now; G.Progress.checkAchievements(); this.checkHints(); }
      const h = Math.floor(Date.now() / 3600000);
      if (this._bh !== h || !this._bt || now - this._bt > 1000) { this._bh = h; this._bt = now; this.renderBanner(); }
      if (this.tab === 'upg' || this.tab === 'zones') this.refreshAfford();
      if (this.tab === 'quests') this.refreshQuests();
    }
  },
  checkHints() {
    const s = G.state;
    if (this.tab === 'battle') return;   // dicas nunca abrem por cima da batalha
    if (s.tutorial < 4 || !document.getElementById('modal').classList.contains('hidden') || !document.getElementById('rollOverlay').classList.contains('hidden') || G.Roll.busy) return;
    if (s.units.some(u => G.Game.canEvolve(u))) return this.hint('evolve');
    if (s.shards >= 1 && s.units.length) return this.hint('trait');
    if (G.ZONES.some((_, z) => G.Game.zoneStatus(z) === 'buyable')) return this.hint('zone');
    if (G.Progress.canRebirth()) return this.hint('rebirth');
    if (s.units.some(u => G.UNITS[u.defId].role === 'support')) return this.hint('support');
    if (s.units.some(u => G.UNITS[u.defId].role === 'farm')) return this.hint('farm');
  },
  updateAcc() {
    const a = G.state.acc, need = G.Progress.xpNeed(a.lvl);
    this.$('accLvl').textContent = 'Nv ' + a.lvl + ' · ' + G.state.profile.name + (G.state.profile.title ? ' «' + G.state.profile.title + '»' : '');
    document.querySelector('.brand').classList.toggle('rainbow', !!G.state.indexClaimed[5]);
    this.$('accFill').style.width = Math.min(100, a.xp / need * 100) + '%';
    this.$('accBox').title = 'Nível de conta ' + a.lvl + ' — ' + G.fmt(a.xp) + '/' + G.fmt(need) + ' XP (toque para ver)';
  },
  showAccount() {
    const a = G.state.acc, need = G.Progress.xpNeed(a.lvl), X = G.ACC.xp;
    const rows = Object.keys(G.UNLOCKS).map(k => { const u = G.UNLOCKS[k]; return '<div>' + (a.lvl >= u.lvl ? '✅' : '🔒') + ' <b>Nv ' + u.lvl + '</b> — ' + u.name + '</div>'; }).join('');
    this.modal({ title: '⭐ Nível de Conta ' + a.lvl,
      html: '<div class="qbar"><div style="width:' + (a.xp / need * 100) + '%"></div><span>' + G.fmt(a.xp) + ' / ' + G.fmt(need) + ' XP</span></div>' +
        '<p>Bônus permanente: <b>+' + (a.lvl - 1) + '% dano</b> e <b>+' + (a.lvl - 1) + '% ouro</b>.</p>' +
        '<p>A cada nível: 🎲 1 rolagem grátis · a cada 5: 💎 2 fragmentos · a cada 10: 🍀 Sorte x2 por 10 min.</p>' +
        '<p><b>Como ganhar XP:</b> inimigo ' + X.kill + ' × fase · chefão ' + X.boss + ' × fase · onda ' + X.wave + ' × fase · rolagem ' + X.roll + ' · personagem novo ' + X.discover + ' × raridade · missão ' + X.quest + '</p>' +
        '<div class="mod-legend">' + rows + '</div>' });
  },
  updateTop() {
    const s = G.state, g = G.Game;
    this.$('sGold').textContent = G.fmt(s.gold);
    this.$('sShards').textContent = G.fmt(s.shards);
    this.$('sLuck').textContent = 'x' + g.luck().toFixed(2).replace(/\.?0+$/, '');
    this.$('sEss').textContent = G.fmt(s.essence);
    this.$('sStars').textContent = G.fmt(s.stars);
    this.$('sFree').textContent = G.fmt(s.freeRolls);
    this.$('sReb').textContent = s.prestige;
    // bônus temporários ativos, bem visíveis, com contagem regressiva
    const now = Date.now();
    const bb = Object.keys(G.BUFFS).filter(k => s.boosts[k] > now).map(k => { const B = G.BUFFS[k]; return '<span class="buff" style="--c:' + B.color + '">' + B.icon + ' <b>' + B.name + '</b> ' + G.fmtTime((s.boosts[k] - now) / 1000) + '</span>'; }).join('');
    const bar = this.$('buffBar'); if (bar._h !== bb) { bar._h = bb; bar.innerHTML = bb || '<span class="buff none">Sem bônus ativos · complete missões para ganhar 2x</span>'; }
    this.$('iBadge').classList.toggle('hidden', !G.Progress.indexReady());
    const rb = this.$('rollBtn');
    rb.classList.toggle('disabled', !G.Roll.canRoll());
    const x10 = G.Game.rebUnlocked('x10');
    this.$('roll10Cost').textContent = x10 ? '💰 ' + G.fmt(G.Game.rollCost() * 9) : '🔒 ' + G.REB_UNLOCKS.x10.reb + ' renasc.';
    this.$('roll10Btn').classList.toggle('disabled', !x10 || s.gold < G.Game.rollCost() * 9);
    this.$('rollCost').textContent = s.freeRolls > 0 ? 'GRÁTIS' + (s.freeRolls > 1 ? ' (' + s.freeRolls + ')' : '') : '💰 ' + G.fmt(G.Game.rollCost());
    const qb = this.$('qBadge'), qr = G.Game.questsReady();
    qb.classList.toggle('hidden', !qr && !this.marked.quests);
    const zb = this.$('zBadge'); zb.classList.toggle('hidden', !this.marked.zones);
  },
  markTab(t) { this.marked[t] = true; },

  renderRollBox() {
    const s = G.state, g = G.Game;
    const ba = this.$('btnAuto');
    if (!g.rebUnlocked('auto')) { ba.innerHTML = '🔒 Auto (' + G.REB_UNLOCKS.auto.reb + ' renascimentos)'; ba.classList.remove('on'); }
    else if (!s.autoUnlocked) { ba.innerHTML = '🔓 Comprar Auto (💰' + G.fmt(G.AUTO_ROLL_COST) + ')'; ba.classList.remove('on'); }
    else { ba.innerHTML = '🤖 Auto: ' + (s.settings.autoRoll ? 'LIGADO' : 'desligado'); ba.classList.toggle('on', s.settings.autoRoll); }
    this.renderIslandPick();
    const ri = s.rollIsland || 0;
    s.pity = s.pityI[ri] || 0; s.pityL = s.pityLI[ri] || 0;
    const pl = s.pityL || 0;
    this.$('pityLFill').style.width = Math.min(100, pl / G.PITY_LEG * 100) + '%';
    this.$('pityLText').textContent = 'Piedade: ' + pl + '/' + G.PITY_LEG + ' (Lendário garantido)';
    const asb = this.$('autoStop'); asb.classList.toggle('hidden', !s.autoUnlocked);
    const f = s.settings.autoStop || {};
    asb.innerHTML = '🤖 Auto para em: ' + [['leg', 'Lendário+'], ['isNew', 'Novo'], ['shiny', 'Brilhante']].map(([k, t]) => '<button class="chipbtn ' + (f[k] ? 'on' : '') + '" data-stop="' + k + '">' + (f[k] ? '✔ ' : '') + t + '</button>').join('');
    const pm = G.Game.pityMax();
    this.$('pityFill').style.width = Math.min(100, s.pity / pm * 100) + '%';
    this.$('pityText').textContent = 'Piedade: ' + s.pity + '/' + pm + ' (Épico garantido)';
    const ch = G.Roll.chances(g.luck());
    this.$('odds').innerHTML = G.RARITIES.map((r, i) =>
      '<span class="odd" style="--c:' + r.color + '" title="' + r.name + '">' + r.name.slice(0, 3) + ' ' + (ch[i] >= 1 ? ch[i].toFixed(1) : ch[i] >= 0.1 ? ch[i].toFixed(2) : ch[i].toFixed(3)) + '%</span>').join('');
  },
  /* Atualiza o inventário sem "pular": guarda a rolagem, espera o jogador parar de mexer e limita a frequência */
  scheduleRender() {
    if (this._pend) return;
    this._pend = true;
    const tryIt = () => {
      const now = performance.now();
      const busyUser = now - (this._touchT || 0) < 1500 || this._hoverInv;
      const tooSoon = now - (this._lastInvR || 0) < 800;
      if ((this.tab === 'inv' || this.tab === 'index') && (busyUser || tooSoon || (document.activeElement && document.activeElement.id === 'invSearch'))) { setTimeout(tryIt, 300); return; }
      this._pend = false; this._lastInvR = now;
      if (this.tab === 'inv' || this.tab === 'index') this.renderKeepScroll();
      this.renderRollBox();
    };
    requestAnimationFrame(tryIt);
  },
  renderKeepScroll() {
    const c = this.content, top = c.scrollTop, wy = window.scrollY;
    this.render();
    c.scrollTop = top; if (Math.abs(window.scrollY - wy) > 2) window.scrollTo(0, wy);
  },
  /* Explicação do jogo (aparece na primeira vez e no botão ❓) */
  showIntro(page) {
    const P = G.TXT.intro, i = Math.max(0, Math.min(P.length - 1, page || 0));
    this.modal({
      title: P[i].t, dismiss: false,
      html: '<div class="intro"><div class="intro-art">' + P[i].art + '</div><div class="intro-txt">' + P[i].h + '</div>' +
        '<div class="intro-dots">' + P.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div></div>',
      buttons: [].concat(i > 0 ? [{ text: '◀ Voltar', onClick: () => { setTimeout(() => this.showIntro(i - 1), 0); } }] : [],
        i < P.length - 1 ? [{ text: 'Próximo ▶', cls: 'primary', onClick: () => { setTimeout(() => this.showIntro(i + 1), 0); } }]
          : [{ text: 'Vamos jogar!', cls: 'primary big', onClick: () => { G.state.introSeen = true; } }])
    });
  },
  togglePause() {
    G.paused = !G.paused;
    this.$('btnPause').textContent = G.paused ? '▶' : '⏸';
    this.$('btnPause').classList.toggle('on', G.paused);
  },
  renderSynergy() {
    const list = G.Battle.synergies || [];
    this.$('synergyBar').innerHTML = list.length ? '🔗 ' + list.map(x => '<span class="syn">' + G.esc(x.anime) + ' x' + x.n + ' <b>+' + Math.round(x.bonus * 100) + '%</b></span>').join('') : '';
  },
  renderIslandPick() {
    const s = G.state, ri = s.rollIsland || 0, Z = G.ZONES[ri];
    const html = '<button class="ip-arrow" data-ip="-1" aria-label="Ilha anterior" ' + (ri <= 0 ? 'disabled' : '') + '>◀</button>' +
      '<div class="ip-body"><div class="ip-name">' + Z.icon + ' Banner: <b>' + G.esc(Z.name) + '</b> <small>(' + G.esc(Z.anime) + ')</small></div>' +
      '<div class="ip-units">' + Z.units.slice().sort((a, b) => b.rarity - a.rarity).map(u => '<img src="' + G.getUnitImg(u.id, 0, !s.discovered[u.id]) + '" title="' + (s.discovered[u.id] ? G.esc(u.name) : '???') + ' (' + G.RARITIES[u.rarity].name + ')" style="--c:' + G.RARITIES[u.rarity].color + '" alt="">').join('') + '</div></div>' +
      '<button class="ip-arrow" data-ip="1" aria-label="Próxima ilha" ' + (ri >= s.maxZone ? 'disabled' : '') + '>▶</button>';
    const el = this.$('islandPick'); if (el._h !== html) { el._h = html; el.innerHTML = html; }
  },
  renderBanner() { return;
    const f = G.Roll.featured();
    const left = 3600 - Math.floor(Date.now() / 1000) % 3600;
    this.$('bannerBox').innerHTML = '🌟 <b>Destaque</b> <small>(troca em ' + G.fmtTime(left) + ' · quando sair Épico, Lendário ou Mítico, há 50% de chance de ser o destacado daquela raridade)</small> ' +
      f.map(d => '<img src="' + G.getUnitImg(d.id, 0) + '" title="' + G.esc(d.name + ' (' + G.RARITIES[d.rarity].name + ')') + '" alt="">' +
        '<span style="color:' + G.RARITIES[d.rarity].color + '">' + G.esc(d.name) + '</span>').join(' ');
  },
  renderMapCtrls() {
    const s = G.state.settings;
    this.$('btnSpeed').textContent = '⏩ x' + s.speed;
    this.$('btnSpeed').classList.toggle('on', s.speed > 1);
    this.$('btnRepeat').textContent = '🔁 Repetir onda: ' + (s.repeat ? 'Sim' : 'Não');
    this.$('btnRepeat').classList.toggle('on', s.repeat);
  },

  setTab(t) {
    this.tab = t; this.marked[t] = false;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
    this.render();
  },

  render() {
    const m = { inv: 'renderInv', upg: 'renderUpg', zones: 'renderZones', index: 'renderIndex', quests: 'renderQuests', cfg: 'renderCfg' }[this.tab];
    this[m]();
  },

  /* ---------- Unidades ---------- */
  sortedUnits() {
    const pend = G.Roll.pendingUids || [];
    const q = (this.search || '').trim().toLowerCase();
    const by = this.sortBy || 'rarity';
    const dps = {};
    if (by === 'dps') G.state.units.forEach(u => { dps[u.uid] = G.unitStats(u).dps; });
    return G.state.units.filter(u => u.uid !== G.Roll.pendingUid && pend.indexOf(u.uid) < 0 &&
      (!q || G.UNITS[u.defId].name.toLowerCase().indexOf(q) >= 0 || G.UNITS[u.defId].anime.toLowerCase().indexOf(q) >= 0)).sort((a, b) => {
      if (by === 'dps') return dps[b.uid] - dps[a.uid];
      if (by === 'recent') return b.uid - a.uid;
      if (by === 'level') return (b.lvl || 1) - (a.lvl || 1) || b.evo - a.evo;
      const ra = G.UNITS[a.defId].rarity, rb = G.UNITS[b.defId].rarity;
      return rb - ra || b.evo - a.evo || a.defId - b.defId || a.uid - b.uid;
    });
  },
  unitCard(u) {
    const d = G.UNITS[u.defId], placed = G.Game.isPlaced(u.uid);
    const t = u.trait ? G.TRAIT_BY_ID[u.trait] : null;
    return '<div class="ucard r' + d.rarity + (d.secret ? ' secret' : '') + (u.shiny ? ' shiny' : '') + (this.selUid === u.uid ? ' sel' : '') + (this.detailUid === u.uid ? ' det' : '') + '" data-uid="' + u.uid + '">' +
      '<img src="' + G.unitImg(u) + '" alt="" draggable="false">' +
      '<div class="uname">' + G.esc(d.name) + '</div>' +
      (u.evo ? '<div class="ustars">' + '★'.repeat(u.evo) + '</div>' : '') +
      (t ? '<div class="utrait" style="--c:' + G.RARITIES[t.rarity].color + '">' + G.esc(t.name) + '</div>' : '') +
      (u.locked ? '<div class="ulock">🔒</div>' : '') +
      (u.shiny ? '<div class="ushiny">✨</div>' : '') +
      (u.evo < 2 && G.Game.canEvolve(u) ? '<div class="uevo" title="Pode evoluir">⬆</div>' : '') +
      (d.role ? '<div class="urole">' + (d.role === 'farm' ? '💰' : '💚') + '</div>' : '') +
      (placed ? '<div class="uplaced" title="No mapa">📍</div>' : '') +
      '</div>';
  },
  detailHTML(u) {
    const d = G.UNITS[u.defId], rar = G.RARITIES[d.rarity], st = G.unitStats(u);
    const t = u.trait ? G.TRAIT_BY_ID[u.trait] : null;
    const mats = G.Game.evolveMaterials(u).length;
    const placed = G.Game.isPlaced(u.uid);
    return '<div class="detail r' + d.rarity + '">' +
      '<img src="' + G.unitImg(u) + '" alt="">' +
      '<div class="dinfo">' +
      '<div class="dname">' + G.esc(G.unitName(u)) + ' ' + (u.evo ? '<span class="gold">' + '★'.repeat(u.evo) + '</span>' : '') + '</div>' +
      '<div class="drar" style="color:' + rar.color + '">' + (d.secret ? '<span class="rainbow-txt">❓ SECRETO</span>' : rar.name) + ' · ' + G.ATTACK_TYPES[d.type].icon + ' ' + G.ATTACK_TYPES[d.type].name + '</div>' +
      '<div class="dstats"><span>⚔ ' + G.fmt(st.dmg) + '</span><span>⚡ ' + st.spd.toFixed(2) + '/s</span><span>🎯 ' + Math.round(st.range) + '</span><span>📈 DPS ' + G.fmt(st.dps) + '</span></div>' +
      '<div class="danime">Inspirado em: ' + G.esc(d.anime) + ' · Dano: ' + G.EL_NAMES[G.elementOf(d)] + (u.shiny ? ' · ✨ Brilhante' : '') + '</div>' +
      (d.role === 'farm' ? '<div class="dskill">💰 <b>Unidade de ouro</b>: rende ouro a cada onda concluída (mais com nível e evolução).</div>' : '') +
      (d.role === 'support' ? '<div class="dskill">💚 <b>Suporte</b>: ' + G.UI.auraText(d.aura) + ' para aliados no alcance.</div>' : '') +
      '<div class="dskill">' + G.UI.skillText(d) + '</div>' +
      '<div class="dtrait">' + (t ? '🧬 Traço <b style="color:' + G.RARITIES[t.rarity].color + '">' + t.name + '</b>: ' + G.UI.traitLines(t).join(' · ') : '🧬 Sem traço <small>(toque em Traço para ganhar um bônus de dano, velocidade, alcance ou crítico)</small>') + '</div>' +
      '</div></div>' +
      '<div class="dbtns">' +
      (placed ? '<button class="btn sm" data-act="unplace">↩ Tirar do mapa</button>' : '<button class="btn sm primary" data-act="place">📍 Posicionar</button>') +
      '<button class="btn sm" data-act="lock">' + (u.locked ? '🔓 Destravar' : '🔒 Travar') + '</button>' +
      '<button class="btn sm" data-act="sell" ' + (u.locked ? 'disabled' : '') + '>💰 Vender +' + G.fmt(G.Game.sellValue(u)) + '</button>' +
      (u.evo < 2 ? (() => { const ec = G.Game.evolveEssenceCost(u), ok = mats >= 2 || G.state.essence >= ec;
        return '<button class="btn sm ' + (ok ? 'glow' : '') + '" data-act="evolve" ' + (ok ? '' : 'disabled') + '>🌟 Evoluir (' + Math.min(3, mats + 1) + '/3' + (ec > 0 ? ' + ✨' + G.fmt(ec) : '') + ')</button>'; })() : '<button class="btn sm" disabled>🌟 Evolução máxima</button>') +
      '<button class="btn sm" data-act="trait" ' + (G.state.shards < 1 ? 'disabled' : '') + '>🎲 Traço (💎1)</button>' +
      (u.trait ? '<button class="btn sm" data-act="traitp" ' + (G.state.shards < 2 ? 'disabled' : '') + ' title="Se o novo traço for pior, mantém o atual">🔒 Traço protegido (💎2)</button>' : '') +
      '<span class="rc-desc">Piedade de traço: ' + (G.state.traitPity || 0) + '/' + G.TRAIT_PITY + '</span>' +
      '</div>';
  },
  auraText(a) {
    const p = [];
    if (a.dmg) p.push('+' + Math.round(a.dmg * 100) + '% dano');
    if (a.spd) p.push('+' + Math.round(a.spd * 100) + '% velocidade');
    if (a.range) p.push('+' + Math.round(a.range * 100) + '% alcance');
    if (a.detect) p.push('revela furtivos');
    if (a.lives) p.push('+' + a.lives + ' ❤ por onda');
    return p.join(', ');
  },
  skillText(d) {
    return '🗡️ <b>' + G.esc(d.atk.name) + '</b> · ✨ <b>' + G.esc(d.ult.name) + '</b> <small>(a cada ' + d.ult.every + ' ataques)</small>';
  },
  renderInv() {
    const s = G.state;
    const list = this.sortedUnits().filter(u => this.filter < 0 || G.UNITS[u.defId].rarity === this.filter);
    const det = this.detailUid != null ? G.Game.unitByUid(this.detailUid) : null;
    if (!det) this.detailUid = null;
    let h = '';
    h += det ? this.detailHTML(det) : '<div class="hint">' + (s.units.length ? 'Toque numa unidade para ver detalhes e selecioná-la. No computador você também pode <b>arrastá-la</b> até um espaço do mapa.' : 'Seu inventário está vazio. Toque em <b>ROLAR</b>!') + '</div>';
    h += '<div class="filters"><button class="chipbtn ' + (this.filter < 0 ? 'on' : '') + '" data-act="filter" data-r="-1">Todas</button>' +
      G.RARITIES.map(r => '<button class="chipbtn ' + (this.filter === r.id ? 'on' : '') + '" style="--c:' + r.color + '" data-act="filter" data-r="' + r.id + '">' + r.name + '</button>').join('') +
      '<span class="count">' + s.units.length + '/' + G.INV_MAX + '</span></div>';
    h += '<div class="inv-tools"><input id="invSearch" class="input" placeholder="🔍 Buscar nome ou anime" value="' + G.esc(this.search || '') + '" autocomplete="off">' +
      '<select id="invSort" class="input" aria-label="Ordenar">' + [['rarity', 'Raridade'], ['dps', 'DPS'], ['recent', 'Mais recente'], ['level', 'Nível']].map(([k, t]) => '<option value="' + k + '"' + ((this.sortBy || 'rarity') === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>';
    h += '<div class="bulk"><button class="btn xs" data-act="autoplace">⚡ Escalar Top DPS</button><button class="btn xs" data-act="evolveall">🌟 Evoluir tudo</button>' +
      '<button class="btn xs" data-act="history">📜 Histórico</button>' +
      '<button class="btn xs danger" data-act="sellr" data-r="0">Vender Comuns</button><button class="btn xs danger" data-act="sellr" data-r="1">Vender Incomuns</button>' +
      '<button class="btn xs danger" data-act="sellbest">🧹 Vender repetidos (mantém o melhor)</button></div>';
    // 5.11 agrupa repetidos "simples" (sem trava, traço, brilho e fora do mapa)
    this.expanded = this.expanded || {};
    const groups = {}, cards = [];
    for (const u of list) {
      const key = u.defId + '-' + u.evo;
      const plain = !u.locked && !u.trait && !u.shiny && !G.Game.isPlaced(u.uid);
      if (plain && !this.expanded[key]) { if (groups[key]) { groups[key].n++; continue; } groups[key] = { u, n: 1, key }; cards.push(groups[key]); }
      else cards.push({ u, n: 1 });
    }
    const anyExp = Object.keys(this.expanded).length > 0;
    if (anyExp) h += '<div class="bulk"><button class="btn xs" data-act="collapse">↩ Agrupar repetidos de novo</button></div>';
    h += '<div class="inv-grid" id="invGrid">' + this.cardsHTML(cards) + '</div>';
    this.content.innerHTML = h;
    this.bindInvTools();
  },

  cardsHTML(cards) {
    return cards.length ? cards.map(c => c.n > 1 ? this.unitCard(c.u).replace('class="ucard', 'data-group="' + c.key + '" class="ucard group').replace(/<\/div>$/, '<div class="ucount">x' + c.n + '</div></div>') : this.unitCard(c.u)).join('') : '<div class="empty">Nenhuma unidade aqui.</div>';
  },
  bindInvTools() {
    const inp = this.$('invSearch'), sel = this.$('invSort');
    if (inp) inp.addEventListener('input', () => { this.search = inp.value; const keep = inp.selectionStart; this.render(); const n = this.$('invSearch'); if (n) { n.focus(); n.setSelectionRange(keep, keep); } });
    if (sel) sel.addEventListener('change', () => { this.sortBy = sel.value; this.render(); });
  },
  onContentClick(e) {
    if (this.dragJustEnded) { this.dragJustEnded = false; return; }
    const card = e.target.closest('.ucard');
    if (card && this.tab === 'inv') {
      const uid = +card.dataset.uid;
      if (card.dataset.group) { this.expanded[card.dataset.group] = true; this.detailUid = uid; G.Sfx.tick(); this.render(); return; }
      if (this.selUid === uid) { this.selUid = null; }
      else {
        this.selUid = uid; G.bus.emit('select');
        if (innerWidth <= 860) document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      this.detailUid = uid;
      G.Sfx.tick();
      this.render(); return;
    }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act, g = G.Game, uid = this.detailUid;
    switch (act) {
      case 'filter': this.filter = +a.dataset.r; this.render(); break;
      case 'collapse': this.expanded = {}; this.render(); break;
      case 'place': this.selUid = uid; G.bus.emit('select'); this.toast('Toque num espaço do mapa para posicionar.', '#7df9ff'); this.render(); break;
      case 'unplace': g.unplace(uid); break;
      case 'lock': { const u = g.unitByUid(uid); if (u) { u.locked = !u.locked; this.render(); } break; }
      case 'sell': {
        const u = g.unitByUid(uid); if (!u) break;
        const doSell = () => { const copy = Object.assign({}, u); const v = g.sell(uid); if (v) { g.undoBuf = [copy]; g.undoGold = v; g.undoEss = g.lastEssence || 0; this.toastAction('Vendida por 💰' + G.fmt(v) + ' e ✨' + G.fmt(g.lastEssence || 0), '#ffd23d', '↩ Desfazer', () => g.undoSale()); } };
        if (G.UNITS[u.defId].rarity >= 3) this.modal({ title: 'Vender ' + G.esc(G.unitName(u)) + '?', html: '<p>Esta unidade é <b style="color:' + G.RARITIES[G.UNITS[u.defId].rarity].color + '">' + G.RARITIES[G.UNITS[u.defId].rarity].name + '</b>. Tem certeza?</p>', buttons: [{ text: 'Cancelar' }, { text: 'Vender', cls: 'danger', onClick: doSell }] });
        else doSell();
        break;
      }
      case 'traitp': g.rollTrait(uid, true); break;
      case 'history': this.showHistory(); break;
      case 'sellbest':
        this.modal({ title: '🧹 Vender repetidos?', html: '<p>Mantém a <b>melhor cópia de cada personagem</b> (maior evolução, traço ou brilhante) e vende as outras Comuns, Incomuns e Raras que não estão travadas nem no mapa.</p>',
          buttons: [{ text: 'Cancelar' }, { text: 'Vender', cls: 'danger', onClick: () => { const r = g.sellAllButBest(); if (r.n) this.toastAction('Vendidas ' + r.n + ' por 💰' + G.fmt(r.gold) + ' e ✨' + G.fmt(r.ess), '#ffd23d', '↩ Desfazer', () => g.undoSale()); else this.toast('Nada para vender.', '#aaa'); } }] });
        break;
      case 'challenge': if (!G.Progress.unlocked('challenge')) { this.toast('Libera no nível ' + G.UNLOCKS.challenge.lvl + ' da conta.', '#ff9b2f'); break; } G.Battle.startMode('challenge'); this.toast('🗓️ Desafio diário começou!', '#ffe65a'); break;
      case 'raid': if (!G.Progress.unlocked('raid')) { this.toast('Libera no nível ' + G.UNLOCKS.raid.lvl + ' da conta.', '#ff9b2f'); break; } G.Battle.startMode('raid'); this.toast('🐉 Chefão semanal! Cause o máximo de dano em 2 minutos.', '#ff9b2f'); break;
      case 'exitmode': G.Battle.exitMode(); break;
      case 'diff': g.setDiff(+a.dataset.d); break;
      case 'wheel': this.showWheel(); break;
      case 'profile': this.showProfile(); break;
      case 'fullscreen': this.toggleFullscreen(); break;
      case 'manualult': G.state.settings.manualUlt = !G.state.settings.manualUlt; this.render(); break;
      case 'motion': G.state.settings.reduceMotion = !G.state.settings.reduceMotion; this.render(); break;
      case 'furymode': this.toggleFuryMode(); this.render(); break;
      case 'evolve': g.evolve(uid); break;
      case 'trait': {
        const u = g.unitByUid(uid);
        if (u && u.trait && G.TRAIT_BY_ID[u.trait].rarity >= 3) {
          this.modal({ title: 'Substituir traço?', html: '<p>Esta unidade tem o traço <b>' + G.TRAIT_BY_ID[u.trait].name + '</b>. Rolar um novo traço vai substituí-lo.</p>',
            buttons: [{ text: 'Cancelar' }, { text: 'Rolar mesmo assim', cls: 'danger', onClick: () => g.rollTrait(uid) }] });
        } else g.rollTrait(uid);
        break;
      }
      case 'autoplace': g.autoPlace(); break;
      case 'evolveall': g.evolveAll(); break;
      case 'sellr': {
        const r = +a.dataset.r;
        this.modal({ title: 'Vender ' + G.RARITIES[r].name + 's?', html: '<p>Vende todas as unidades ' + G.RARITIES[r].name + ' que não estão travadas nem posicionadas no mapa.</p>',
          buttons: [{ text: 'Cancelar' }, { text: 'Vender', cls: 'danger', onClick: () => {
            const list = G.state.units.filter(u => G.UNITS[u.defId].rarity === r && !u.locked && !g.isPlaced(u.uid)).map(u => Object.assign({}, u));
            const g0 = G.state.gold, e0 = G.state.essence; g.sellRarity(r);
            g.undoBuf = list; g.undoGold = G.state.gold - g0; g.undoEss = G.state.essence - e0;
            if (list.length) this.toastAction('↩ Vendeu ' + list.length + ' unidades.', '#ffd23d', 'Desfazer', () => g.undoSale());
          } }] });
        break;
      }
      case 'upg': g.buyUpgrade(a.dataset.id); break;
      case 'auto': g.unlockAuto(); break;
      case 'travel': g.travel(+a.dataset.z); this.toast('Viajando para ' + G.ZONES[+a.dataset.z].name + '...', '#7df9ff'); break;
      case 'unlockzone': g.unlockZone(+a.dataset.z); break;
      case 'prestige':
        this.modal({ title: '🌅 Renascer?', html: '<p>Você ganha <b>+' + G.Progress.rebirthGain() + ' ⭐ Estrelas</b> e +' + Math.round(G.REBIRTH.passiveGold * 100) + '% de ouro passivo.</p><p>Volta para a primeira fase com 50 de ouro e zera <b>Dano do Clique, Ouro por Inimigo e Sorte</b>.</p><p>Mantém unidades, fragmentos, essência, Nível de Conta, Índice, Velocidade de Rolagem, Espaços e Auto-roll.</p>',
          buttons: [{ text: 'Cancelar' }, { text: 'Renascer!', cls: 'primary', onClick: () => g.doPrestige() }] });
        break;
      case 'star': G.Progress.buyStar(a.dataset.id); break;
      case 'claimidx': G.Progress.claimIndex(+a.dataset.r); break;
      case 'summon': {
        const id = +a.dataset.id, c = G.Progress.summonCost(id);
        this.modal({ title: '✨ Invocar ' + G.esc(G.UNITS[id].name) + '?', html: '<p>Custa <b>✨ ' + G.fmt(c) + '</b> de essência (você tem ' + G.fmt(G.state.essence) + ').</p>',
          buttons: [{ text: 'Cancelar' }, { text: 'Invocar', cls: 'primary', onClick: () => G.Progress.summon(id) }] });
        break;
      }
      case 'claim': g.claimQuest(+a.dataset.i); break;
      case 'code': g.redeemCode(this.$('codeInput').value); this.$('codeInput').value = ''; break;
      case 'sound': G.state.settings.sound = !G.state.settings.sound; this.render(); break;
      case 'autosell': { if (!G.Progress.unlocked('autoSell')) { this.toast('Venda automática libera no nível ' + G.UNLOCKS.autoSell.lvl + ' da conta.', '#ff9b2f'); break; } const r = +a.dataset.r; G.state.settings.autoSell[r] = !G.state.settings.autoSell[r]; this.render(); break; }
      case 'export': { const ta = this.$('saveText'); ta.value = G.Save.exportStr(); ta.select(); try { navigator.clipboard && navigator.clipboard.writeText(ta.value); this.toast('📋 Save copiado!', '#4dff88'); } catch (err) { } break; }
      case 'import': {
        const v = this.$('saveText').value;
        if (!v.trim()) { this.toast('Cole o texto do save na caixa primeiro.', '#ff9b2f'); break; }
        this.modal({ title: 'Importar save?', html: '<p>O progresso atual será substituído.</p>', buttons: [{ text: 'Cancelar' }, { text: 'Importar', cls: 'danger', onClick: () => { if (!G.Save.importStr(v)) this.toast('❌ Texto de save inválido.', '#ff4d6d'); } }] });
        break;
      }
      case 'save': G.Save.save(); this.toast('💾 Jogo salvo!', '#4dff88'); break;
      case 'reset':
        this.modal({ title: '⚠️ Resetar progresso', html: '<p>Isso apaga <b>TODO</b> o seu progresso e não pode ser desfeito.</p><p>Digite <b>RESETAR</b> para confirmar:</p><input id="resetConfirm" class="input" autocomplete="off">',
          buttons: [{ text: 'Cancelar' }, { text: 'Apagar tudo', cls: 'danger', keep: true, onClick: () => {
            if ((this.$('resetConfirm').value || '').trim().toUpperCase() === 'RESETAR') G.Save.reset();
            else { this.toast('Digite RESETAR para confirmar.', '#ff9b2f'); return false; }
          } }] });
        break;
    }
  },

  /* Arrastar unidade do inventário para o mapa (mouse/caneta) */
  onPointerDown(e) {
    const card = e.target.closest('.ucard');
    if (!card || e.pointerType === 'touch' || e.button !== 0) return;
    const uid = +card.dataset.uid, sx = e.clientX, sy = e.clientY;
    let dragging = false;
    const ghost = this.$('dragGhost');
    const move = ev => {
      if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) {
        dragging = true;
        const u = G.Game.unitByUid(uid);
        ghost.src = G.unitImg(u); ghost.classList.remove('hidden');
        this.selUid = uid; G.bus.emit('select');
      }
      if (dragging) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (!dragging) return;
      ghost.classList.add('hidden');
      this.dragJustEnded = true; setTimeout(() => { this.dragJustEnded = false; }, 50);
      const si = G.Battle.slotAtClient(ev.clientX, ev.clientY);
      if (si >= 0) G.Game.placeUnit(uid, si);
      else { this.selUid = null; this.render(); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  },

  showSlotInfo(si) {
    const uid = G.state.placed[si], u = G.Game.unitByUid(uid); if (!u) return;
    this.infoSlot = si;
    const lv = G.state.slotLvl[si] || 0, max = lv >= G.MAX_SLOT_LVL, cost = G.Game.slotUpgradeCost(si);
    const tg = G.state.slotTarget[si] || 'first';
    const T = { first: '🏃 Primeiro', last: '🐢 Último', strong: '💪 Mais forte', close: '📍 Mais perto' };
    const st = G.Battle.slotRt[si] && G.Battle.slotRt[si].stats;
    const html = this.detailHTML(u).replace(/<div class="dbtns">[\s\S]*$/, '') +
      '<div class="slotbox"><b>⬆ Nível em campo: ' + lv + '/' + G.MAX_SLOT_LVL + '</b> <small>(+30% dano, +4% alcance e +3% velocidade por nível. O visual muda a cada nível: círculo, runas, aura, partículas e coroa no MÁX. Volta a 0 ao trocar de fase)</small>' +
      (st ? '<div class="rc-eff">Agora no mapa: ⚔ ' + G.fmt(st.dmg) + ' · ⚡ ' + st.spd.toFixed(2) + '/s · 🎯 ' + Math.round(st.range) + '</div>' : '') +
      '<div class="row">' + (max ? '<button class="btn sm" disabled>Nível máximo</button>' : '<button class="btn sm buy' + (G.state.yen < cost ? ' cant' : '') + '" data-mact="up">⬆ Melhorar 💴 ' + G.fmt(cost) + ' ienes</button> <small>você tem 💴 ' + G.fmt(Math.floor(G.state.yen)) + '</small>') + '</div>' +
      '<div class="row"><b>🎯 Mirar em:</b> ' + (G.Progress.unlocked('target') ? '' : '<small>' + G.Progress.lockText('target') + '</small> ') + Object.keys(T).map(k => '<button class="chipbtn ' + (tg === k ? 'on' : '') + '" data-mact="tgt" data-v="' + k + '">' + T[k] + '</button>').join('') + '</div></div>';
    this.modal({
      title: '📍 Espaço ' + (si + 1), html,
      buttons: [{ text: 'Fechar' }, { text: '↩ Tirar do mapa', cls: 'danger', onClick: () => G.Game.unplace(uid) },
        { text: '🎒 Inventário', cls: 'primary', onClick: () => { this.detailUid = uid; this.setTab('inv'); } }],
      onClose: () => { this.infoSlot = null; }
    });
  },

  /* ---------- Melhorias ---------- */
  renderUpg() {
    const s = G.state, g = G.Game;
    const eff = {
      click: l => G.fmt((5 + 4 * l) * Math.pow(1.12, l) * g.dmgMult()) + ' dano',
      gold: l => 'x' + G.fmt(g.goldUpgMult(l) * 100) / 100 + ' ouro',
      speed: l => Math.max(0.6, 3 * Math.pow(0.84, l)).toFixed(2) + 's por giro',
      luck: l => '+' + (l * 10) + '% sorte',
      slots: l => Math.min(10, 3 + l) + ' espaços'
    };
    let h = '<div class="sec-title">Melhorias</div>';
    const open = G.UPGRADES.filter(u => s.upg[u.id] < u.max), cheapest = open.length ? open.reduce((a, b) => g.upgradeCost(a.id) <= g.upgradeCost(b.id) ? a : b).id : null;
    h += G.UPGRADES.map(u => {
      const l = s.upg[u.id], max = l >= u.max, c = g.upgradeCost(u.id);
      return '<div class="row-card' + (u.id === cheapest ? ' best' : '') + '"><div class="rc-icon">' + u.icon + '</div><div class="rc-body"><div class="rc-name">' + u.name + (u.id === cheapest ? ' <span class="bestbuy">⭐ Melhor compra</span>' : '') + ' <span class="lvl">Nv ' + l + (u.max < 100 ? '/' + u.max : '') + '</span></div>' +
        '<div class="rc-desc">' + u.desc + '</div><div class="rc-eff">' + eff[u.id](l) + (max ? '' : ' → <b>' + eff[u.id](l + 1) + '</b>') + '</div></div>' +
        (max ? '<button class="btn sm" disabled>MÁX</button>' : '<button class="btn sm buy" data-act="upg" data-id="' + u.id + '" data-cost="' + c + '">💰 ' + G.fmt(c) + '</button>') + '</div>';
    }).join('');
    h += '<div class="row-card"><div class="rc-icon">🤖</div><div class="rc-body"><div class="rc-name">Rolagem Automática</div><div class="rc-desc">Rola sozinho sempre que houver ouro. Liga/desliga no botão Auto.</div></div>' +
      (s.autoUnlocked ? '<button class="btn sm" disabled>✔ Comprado</button>' : '<button class="btn sm buy" data-act="auto" data-cost="' + G.AUTO_ROLL_COST + '">💰 ' + G.fmt(G.AUTO_ROLL_COST) + '</button>') + '</div>';
    h += '<div class="sec-title">Bônus atuais</div><div class="bonus-grid">' +
      '<div>🍀 Sorte total <b>x' + g.luck().toFixed(2) + '</b></div><div>💰 Ouro <b>x' + g.goldMult().toFixed(2) + '</b></div>' +
      '<div>⚔ Dano <b>x' + g.dmgMult().toFixed(2) + '</b></div><div>👆 Clique <b>' + G.fmt(g.clickDmg()) + '</b></div>' +
      '<div>📈 Ouro/s <b>' + G.fmt(s.gps) + '</b></div><div>🎲 Rolagem <b>' + G.fmt(g.rollCost()) + '</b></div></div>';
    this.content.innerHTML = h;
    this.refreshAfford();
  },
  refreshAfford() {
    this.content.querySelectorAll('[data-cost]').forEach(b => b.classList.toggle('cant', G.state.gold < +b.dataset.cost));
  },

  /* ---------- Zonas ---------- */
  renderZones() {
    const s = G.state, g = G.Game, Bt = G.Battle;
    let h = '';
    if (Bt.mode !== 'normal') h += '<div class="row-card prest"><div class="rc-body"><div class="rc-name">' + (Bt.mode === 'raid' ? '🐉 Chefão semanal em andamento' : '🗓️ Desafio diário em andamento') + '</div></div><button class="btn sm danger" data-act="exitmode">Sair</button></div>';
    const ch = Bt.todayChallenge(), doneCh = s.challengeDay === Bt.dayNum(), ri = Bt.raidInfo(), raidDone = s.raid && s.raid.rewarded === ri.week;
    h += '<div class="sec-title">🗓️ Eventos</div>' +
      '<div class="row-card"><div class="rc-icon">🗓️</div><div class="rc-body"><div class="rc-name">Desafio diário ' + (G.Progress.unlocked('challenge') ? '' : '<small>' + G.Progress.lockText('challenge') + '</small>') + (doneCh ? ' <span class="ok">✔ feito hoje</span>' : '') + '</div>' +
      '<div class="rc-desc">Hoje: <b>' + ch.rule.text + '</b> em ' + G.ZONES[ch.zone].name + '. Vença ' + G.CHALLENGE_WAVES + ' ondas.</div><div class="rc-eff">Recompensa: 💎 ' + (5 + ch.zone) + ' · ✨ ' + 200 * (ch.zone + 1) + ' · ⭐ ' + 300 * (ch.zone + 1) + ' XP (uma vez por dia)</div></div>' +
      '<button class="btn sm ' + (doneCh ? '' : 'glow') + '" data-act="challenge" ' + (doneCh || Bt.mode !== 'normal' ? 'disabled' : '') + '>Jogar</button></div>' +
      '<div class="row-card"><div class="rc-icon">🐉</div><div class="rc-body"><div class="rc-name">Chefão semanal: ' + ri.boss.name + ' ' + (G.Progress.unlocked('raid') ? '' : '<small>' + G.Progress.lockText('raid') + '</small>') + '</div>' +
      '<div class="rc-desc">Vida infinita por ' + G.RAID_TIME / 60 + ' minutos: cause o máximo de dano. Recompensa (1x por semana) depende do dano.</div><div class="rc-eff">Recorde: ' + G.fmt((s.raid && s.raid.best) || 0) + (raidDone ? ' · recompensa da semana coletada' : '') + '</div></div>' +
      '<button class="btn sm" data-act="raid" ' + (Bt.mode !== 'normal' ? 'disabled' : '') + '>Lutar</button></div>';
    if (this.tab !== 'map') {
    h += '<div class="sec-title">Zonas</div><div class="filters diffs">' + G.DIFFS.map(D => {
      const lock = D.unlock && !G.Progress.unlocked(D.unlock);
      return '<button class="chipbtn ' + (s.diff === D.id ? 'on' : '') + '" style="--c:' + D.color + '" data-act="diff" data-d="' + D.id + '">' + D.icon + ' ' + D.name + (lock ? ' 🔒' + G.UNLOCKS[D.unlock].lvl : '') + '</button>';
    }).join('') + '</div>' + (s.diff ? '<div class="rc-desc">' + G.DIFFS[s.diff].icon + ' <b>' + G.DIFFS[s.diff].name + '</b>: vida x' + G.DIFFS[s.diff].hp + ', ouro x' + G.DIFFS[s.diff].gold + ', fragmentos e marcos x' + G.DIFFS[s.diff].shards + ', XP x' + G.DIFFS[s.diff].xp + ', estrelas x' + G.DIFFS[s.diff].stars + '. Cada fase abre ao concluí-la no modo anterior.</div>' : '');
    h += G.ZONES.map((z, i) => {
      const st = g.zoneStatus(i), cur = s.zone === i;
      let btn;
      if (cur) btn = '<button class="btn sm" disabled>Aqui</button>';
      else if (st === 'open') btn = '<button class="btn sm primary" data-act="travel" data-z="' + i + '">Viajar</button>';
      else if (st === 'buyable') btn = '<button class="btn sm buy" data-act="unlockzone" data-z="' + i + '" data-cost="' + z.unlock + '">🔓 💰' + G.fmt(z.unlock) + '</button>';
      else btn = '<button class="btn sm" disabled>🔒</button>';
      const needReb = s.diff === 0 && s.prestige < z.reb;
      const req = st === 'open' ? '' : s.diff > 0 ? '<div class="rc-desc">Conclua a onda ' + G.WAVES_PER_ZONE + ' desta ilha no modo ' + G.DIFFS[s.diff - 1].name + '.</div>'
        : '<div class="rc-desc">' + (i > 0 ? 'Conclua a onda ' + G.WAVES_PER_ZONE + ' de "' + G.ZONES[i - 1].name + '"' : '') + (needReb ? ' · <b class="lockreb">🌅 precisa de ' + z.reb + ' renascimento(s) (você tem ' + s.prestige + ')</b>' : '') + ' · 💰' + G.fmt(z.unlock) + '</div>';
      return '<div class="row-card zone z' + i + (cur ? ' cur' : '') + (st === 'locked' ? ' locked' : '') + '"><div class="rc-icon">' + z.icon + '</div><div class="rc-body">' +
        '<div class="rc-name">' + z.name + ' <small class="danime">(' + z.anime + ')</small>' + (s.zoneCleared[i] ? ' <span class="ok">✔ concluída</span>' : '') + '</div>' +
        '<div class="rc-desc">Inimigos: ' + z.enemy.name + ', ' + z.fast.name + ' · Chefão: <b>' + z.boss.name + '</b> (' + (G.SKILL_NAMES[z.skill] || 'Todos os poderes!') + ')</div>' +
        '<div class="rc-eff">Melhor onda: ' + s.zoneBest[i] + ' · Poder da ilha x' + G.fmt(Math.pow(G.ISLAND.unitGrowth, i)) + ' · ' + z.units.length + ' personagens</div>' + req + '</div>' + btn + '</div>';
    }).join('');
    }
    const P = G.Progress, gain = P.rebirthGain(), can = P.canRebirth();
    h += '<div class="sec-title">🌅 Renascimento <small>' + s.prestige + ' feitos · +' + Math.round(G.REBIRTH.passiveGold * 100 * s.prestige) + '% ouro passivo</small></div>' +
      '<div class="row-card prest"><div class="rc-body"><div class="rc-desc">Ganhe ⭐ <b>Estrelas</b> pelo progresso desta rodada (melhor onda em cada fase, fases mais altas valem muito mais). ' +
      'Reseta ouro, fases, ondas e as melhorias Dano do Clique, Ouro por Inimigo e Sorte. Mantém unidades, fragmentos, essência, Nível de Conta, Índice, Velocidade de Rolagem, Espaços e Auto-roll.</div>' +
      '<div class="rc-eff">Pontos da rodada: ' + G.fmt(P.rebirthPoints()) + ' · ganho agora: <b>' + gain + ' ⭐</b>' + (can ? '' : ' (precisa de pelo menos ' + G.REBIRTH.minStars + ')') + '</div></div>' +
      '<button class="btn sm ' + (can ? 'glow' : '') + '" data-act="prestige" ' + (can ? '' : 'disabled') + '>🌅 Renascer: +' + gain + ' ⭐</button></div>';
    h += '<div class="sec-title">⭐ Loja de Estrelas <small>você tem ' + s.stars + ' ⭐</small></div>';
    h += G.STAR_SHOP.map(it => {
      const lv = P.star(it.id), max = lv >= it.max, c = it.cost(lv);
      return '<div class="row-card"><div class="rc-icon">' + it.icon + '</div><div class="rc-body"><div class="rc-name">' + it.name + ' <span class="lvl">Nv ' + lv + '/' + it.max + '</span></div><div class="rc-desc">' + it.desc + ' por nível</div></div>' +
        (max ? '<button class="btn sm" disabled>MÁX</button>' : '<button class="btn sm buy' + (s.stars < c ? ' cant' : '') + '" data-act="star" data-id="' + it.id + '">⭐ ' + c + '</button>') + '</div>';
    }).join('');
    this.content.innerHTML = h;
    this.refreshAfford();
  },

  /* ---------- Índice ---------- */
  renderIndex() {
    const s = G.state;
    const n = Object.keys(s.discovered).length;
    let h = '<div class="sec-title">Índice — ' + n + '/' + G.UNITS.length + ' descobertas</div>';
    h += '<div class="idx-bar"><div style="width:' + (n / G.UNITS.length * 100) + '%"></div></div>';
    h += '<div class="sec-title">📘 Guia rápido</div><div class="mod-legend">' +
      '<div>👊 <b>Físico</b> × ✨ <b>Energia</b>: cada personagem causa um tipo de dano.</div>' +
      '<div>🛡️ <b>Blindado</b> resiste a físico · 🔮 <b>Barreira</b> resiste a energia (anti-magia quebra barreiras)</div>' +
      '<div>👻 <b>Furtivo</b>: só Raros+ enxergam (ou um suporte que revela) · 💚 <b>Curandeiro</b> cura inimigos · 🧬 <b>Divisor</b> se divide ao morrer</div>' +
      '<div>💚 Suportes fortalecem aliados no alcance · 💰 Unidades de ouro rendem a cada onda · ✨ Brilhantes (2%) têm +15% de dano</div>' +
      '<div>Toque num personagem no mapa para <b>melhorar o nível</b> e escolher <b>em quem mirar</b>. ⏭ Chamar a onda cedo dá bônus de ouro.</div></div>';
    const P = G.Progress;
    h += '<div class="sec-title">🏅 Recompensas do Índice <small>complete raridades para ganhar fragmentos e bônus temporários</small></div>';
    h += G.RARITIES.map(r => {
      const list = G.UNITS.filter(u => u.rarity === r.id && !u.secret), got = list.filter(u => s.discovered[u.id]).length;
      const done = got === list.length, claimed = s.indexClaimed[r.id];
      return '<div class="row-card"><div class="rc-body"><div class="rc-name" style="color:' + r.color + '">' + r.name + ' ' + got + '/' + list.length + '</div>' +
        '<div class="qbar"><div style="width:' + (got / list.length * 100) + '%"></div></div><div class="rc-eff">Completa: ' + G.INDEX_BONUS.rarity[r.id].text + '</div></div>' +
        (claimed ? '<button class="btn sm" disabled>✔</button>' : '<button class="btn sm ' + (done ? 'glow' : '') + '" data-act="claimidx" data-r="' + r.id + '" ' + (done ? '' : 'disabled') + '>Coletar</button>') + '</div>';
    }).join('');
    if (false) h += '<details class="animes"><summary>📺 Animes completos: +' + (G.INDEX_BONUS.anime * 100) + '% de dano para as unidades do anime (' + P.animeList().filter(a => P.animeDone(a)).length + '/' + P.animeList().length + ')</summary><div class="anime-grid">' +
      P.animeList().map(a => { const l = G.UNITS.filter(u => u.anime === a), g2 = l.filter(u => s.discovered[u.id]).length; return '<div class="' + (g2 === l.length ? 'ok' : '') + '">' + (g2 === l.length ? '✔ ' : '') + G.esc(a) + ' <small>' + g2 + '/' + l.length + '</small></div>'; }).join('') + '</div></details>';
    h += '<div class="rc-desc">Toque num personagem já descoberto para <b>invocar</b> uma cópia com ✨ essência.</div>';
    G.ZONES.forEach((Z, zi) => {
      const reg = Z.units.filter(u => !u.secret), got = reg.filter(u => s.discovered[u.id]).length, done = got === reg.length;
      h += '<div class="idx-rar idx-isl">' + Z.icon + ' ' + G.esc(Z.name) + ' <small>' + G.esc(Z.anime) + ' · ' + got + '/' + reg.length + (Z.secret ? (s.discovered[Z.secret.id] ? ' · ❓ secreto ✔' : ' · ❓ secreto') : '') + (done ? ' · ✔ +' + Math.round(G.INDEX_BONUS.anime * 100) + '% dano para esta ilha' : '') + (zi > s.maxZone ? ' · 🔒 ilha fechada' : '') + '</small></div><div class="inv-grid idx">';
      Z.units.slice().sort((a, b) => a.rarity - b.rarity).forEach(u => {
        const has = s.discovered[u.id], r = G.RARITIES[u.rarity];
        const owned = s.units.filter(x => x.defId === u.id).length;
        h += '<div class="ucard r' + r.id + (u.secret ? ' secret' : '') + (has ? '' : ' unknown') + '" title="' + (has ? G.esc(u.name) : '???') + ' · ' + (u.secret ? 'SECRETO' : r.name) + '"' + (has ? ' data-act="summon" data-id="' + u.id + '"' : '') + '>' +
          '<img src="' + G.getUnitImg(u.id, 0, !has) + '" alt="" draggable="false"><div class="uname">' + (has ? G.esc(u.name) : '???') + '</div>' +
          '<div class="umeta" style="color:' + r.color + '">' + r.name + (has ? ' · x' + owned : '') + '</div>' + (has ? '<div class="umeta">✨' + G.fmt(G.Progress.summonCost(u.id)) + '</div>' : '') + '</div>';
      });
      h += '</div>';
    });
    this.content.innerHTML = h;
  },

  /* ---------- Missões e códigos ---------- */
  renderQuests() {
    const s = G.state, g = G.Game;
    g.ensureQuests(); this.marked.quests = false;
    const tomorrow = new Date(); tomorrow.setHours(24, 0, 0, 0);
    let h = '<div class="sec-title">📜 Missões diárias <small id="qReset">renovam em ' + G.fmtTime((tomorrow - Date.now()) / 1000) + '</small></div>';
    h += s.quests.list.map((q, i) => {
      const inf = g.questInfo(q), rw = inf.def.reward;
      const rtxt = rw.buff ? '<span class="buff" style="--c:' + G.BUFFS[rw.buff].color + '">' + G.BUFFS[rw.buff].icon + ' ' + G.BUFFS[rw.buff].name + ' por ' + rw.min + ' min</span>' : '';
      return '<div class="row-card quest' + (q.claimed ? ' done' : '') + '"><div class="rc-body"><div class="rc-name">' + inf.def.text + '</div>' +
        '<div class="qbar"><div style="width:' + (inf.prog / inf.def.target * 100) + '%"></div><span data-q="' + i + '">' + inf.prog + '/' + inf.def.target + '</span></div>' +
        '<div class="rc-eff">Recompensa: ' + rtxt + '</div></div>' +
        (q.claimed ? '<button class="btn sm" disabled>✔</button>' : '<button class="btn sm ' + (inf.done ? 'glow' : '') + '" data-act="claim" data-i="' + i + '" ' + (inf.done ? '' : 'disabled') + '>Coletar</button>') + '</div>';
    }).join('');
    const lg = s.login || { streak: 0 };
    h += '<div class="sec-title">📅 Login e Roda da Sorte</div>' +
      '<div class="row-card"><div class="rc-icon">📅</div><div class="rc-body"><div class="rc-name">Sequência de login: dia ' + (lg.streak || 0) + '/7</div><div class="rc-desc">Amanhã: ' + G.LOGIN[(lg.streak || 0) % 7].text + ' · O dia 7 dá um Épico garantido.</div></div></div>' +
      '<div class="row-card"><div class="rc-icon">🎡</div><div class="rc-body"><div class="rc-name">Roda da sorte diária</div><div class="rc-desc">Um giro grátis por dia: rolagens, fragmentos, essência ou impulso.</div></div>' +
      '<button class="btn sm ' + (G.Progress.canSpin() ? 'glow' : '') + '" data-act="wheel" ' + (G.Progress.canSpin() ? '' : 'disabled') + '>' + (G.Progress.canSpin() ? 'Girar!' : 'Amanhã') + '</button></div>';
    const got = G.ACHIEVEMENTS.filter(a => s.achieved[a.id]).length;
    h += '<details class="achs"' + (this.achOpen ? ' open' : '') + '><summary class="sec-title">🏆 Conquistas ' + got + '/' + G.ACHIEVEMENTS.length + '</summary>' +
      G.ACHIEVEMENTS.map(a => { const v = Math.min(a.n, a.get(s)), done = s.achieved[a.id];
        return '<div class="row-card ach' + (done ? ' done' : '') + '"><div class="rc-body"><div class="rc-name">' + (done ? '✅ ' : '') + a.name + '</div><div class="rc-desc">' + a.desc + '</div>' +
          (done ? '' : '<div class="qbar"><div style="width:' + (v / a.n * 100) + '%"></div><span>' + G.fmt(v) + '/' + G.fmt(a.n) + '</span></div>') + '</div></div>'; }).join('') + '</details>';
    h += '<div class="sec-title">🎁 Códigos</div><div class="code-row"><input id="codeInput" class="input" placeholder="Digite um código" autocomplete="off"><button class="btn sm primary" data-act="code">Resgatar</button></div>' +
      '<div class="rc-desc">Dica: o README traz alguns códigos. Comece com <b>BEMVINDO</b>!</div>';
    this.content.innerHTML = h;
    const det = this.content.querySelector('details.achs'); if (det) det.addEventListener('toggle', () => { this.achOpen = det.open; });
    const inp = this.$('codeInput');
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { g.redeemCode(inp.value); inp.value = ''; } });
    this.questSig = this.questSignature();
  },
  questSignature() { const s = G.state; return s.quests ? s.quests.day + s.quests.list.map(q => G.Game.questInfo(q).prog + (q.claimed ? 'c' : '')).join(',') : ''; },
  refreshQuests() {
    if (document.activeElement && document.activeElement.id === 'codeInput') return;
    if (this.questSignature() !== this.questSig) this.render();
  },

  /* ---------- Configurações ---------- */
  renderCfg() {
    const s = G.state;
    let h = '<div class="sec-title">⚙️ Configurações</div>';
    h += '<div class="row-card"><div class="rc-body"><div class="rc-name">Som</div><div class="rc-desc">Efeitos gerados por Web Audio.</div></div><button class="btn sm ' + (s.settings.sound ? 'on' : '') + '" data-act="sound">' + (s.settings.sound ? '🔊 Ligado' : '🔇 Desligado') + '</button></div>';
    h += '<div class="row-card"><div class="rc-body"><div class="rc-name">Venda automática ' + (G.Progress.unlocked('autoSell') ? '' : '<small>' + G.Progress.lockText('autoSell') + '</small>') + '</div><div class="rc-desc">Unidades repetidas destas raridades são vendidas na hora (unidades novas nunca são vendidas).</div>' +
      '<div class="filters">' + G.RARITIES.slice(0, 4).map(r => '<button class="chipbtn ' + (s.settings.autoSell[r.id] ? 'on' : '') + '" style="--c:' + r.color + '" data-act="autosell" data-r="' + r.id + '">' + (s.settings.autoSell[r.id] ? '✔ ' : '') + r.name + '</button>').join('') + '</div></div></div>';
    h += '<div class="row-card"><div class="rc-body"><div class="rc-name">🎵 Música <span class="lvl" id="vMusicL">' + Math.round(s.settings.musicVol * 100) + '%</span></div><input type="range" min="0" max="1" step="0.05" value="' + s.settings.musicVol + '" id="vMusic" aria-label="Volume da música">' +
      '<div class="rc-name">🔊 Efeitos <span class="lvl" id="vSfxL">' + Math.round(s.settings.sfxVol * 100) + '%</span></div><input type="range" min="0" max="1" step="0.05" value="' + s.settings.sfxVol + '" id="vSfx" aria-label="Volume dos efeitos"></div></div>';
    h += '<div class="row-card"><div class="rc-body"><div class="rc-name">⚡ Especial manual</div><div class="rc-desc">Lendários e Míticos guardam o especial: toque neles no mapa para soltar na hora certa.</div></div><button class="btn sm ' + (s.settings.manualUlt ? 'on' : '') + '" data-act="manualult">' + (s.settings.manualUlt ? 'Manual' : 'Automático') + '</button></div>';
    h += '<div class="row-card"><div class="rc-body"><div class="rc-name">🔥 Tipo de Fúria ' + (G.Progress.unlocked('furyFreeze') ? '' : '<small>' + G.Progress.lockText('furyFreeze') + '</small>') + '</div><div class="rc-desc">Dano em tela cheia ou congelar todos por 4 s.</div></div><button class="btn sm" data-act="furymode">' + (s.settings.furyMode === 'freeze' ? '❄ Gélida' : '💥 Explosiva') + '</button></div>';
    h += '<div class="row-card"><div class="rc-body"><div class="rc-name">🫨 Reduzir movimento</div><div class="rc-desc">Desliga tremor de tela e flashes (também segue a preferência do sistema).</div></div><button class="btn sm ' + (s.settings.reduceMotion ? 'on' : '') + '" data-act="motion">' + (s.settings.reduceMotion ? 'Ligado' : 'Desligado') + '</button></div>';
    h += '<div class="bulk"><button class="btn sm" data-act="profile">👤 Perfil e estatísticas</button><button class="btn sm" data-act="fullscreen">⛶ Tela cheia</button></div>';
    h += '<div class="sec-title">💾 Salvamento</div><div class="rc-desc">O jogo salva sozinho a cada 10 segundos e ao fechar.</div>' +
      '<textarea id="saveText" class="input" rows="4" placeholder="Clique em Exportar para gerar o texto do save, ou cole aqui um save para importar."></textarea>' +
      '<div class="bulk"><button class="btn sm" data-act="save">💾 Salvar agora</button><button class="btn sm" data-act="export">📤 Exportar</button><button class="btn sm" data-act="import">📥 Importar</button><button class="btn sm danger" data-act="reset">🗑️ Resetar</button></div>';
    const st = s.stats;
    h += '<div class="sec-title">📊 Estatísticas</div><div class="bonus-grid">' +
      '<div>Rolagens <b>' + G.fmt(st.rolls) + '</b></div><div>Inimigos <b>' + G.fmt(st.kills) + '</b></div><div>Chefões <b>' + G.fmt(st.bosses) + '</b></div>' +
      '<div>Cliques <b>' + G.fmt(st.clicks) + '</b></div><div>Evoluções <b>' + G.fmt(st.evolves) + '</b></div><div>Ouro total <b>' + G.fmt(st.goldEarned) + '</b></div></div>';
    h += '<div class="sec-title">⌨️ Atalhos</div><div class="bonus-grid">' + G.TXT.shortcuts.map(([k, t]) => '<div><b style="float:none">' + k + '</b> ' + t + '</div>').join('') + '</div>';
    this.content.innerHTML = h;
    const vm = this.$('vMusic'), vs = this.$('vSfx');
    vm.addEventListener('input', () => { s.settings.musicVol = +vm.value; this.$('vMusicL').textContent = Math.round(vm.value * 100) + '%'; G.Music.setVolume(); });
    vs.addEventListener('input', () => { s.settings.sfxVol = +vs.value; this.$('vSfxL').textContent = Math.round(vs.value * 100) + '%'; G.Sfx.setVolume(+vs.value); });
  },

  toastAction(html, color, btn, fn) {
    const t = document.createElement('div');
    t.className = 'toast act'; t.style.setProperty('--c', color || '#7df9ff');
    t.innerHTML = html + ' <button class="btn xs">' + btn + '</button>';
    t.querySelector('button').onclick = () => { fn(); t.remove(); };
    const box = this.$('toasts'); box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 5000);
  },
  showHistory() {
    const h = G.state.rollHistory || [];
    this.modal({ title: '📜 Últimas ' + h.length + ' rolagens', html: h.length ? '<div class="hist">' + h.map(x => {
      const d = G.UNITS[x.id], r = G.RARITIES[x.r], t = new Date(x.t);
      return '<div class="hrow"><img src="' + G.getUnitImg(x.id, 0) + '" alt=""><span style="color:' + r.color + '">' + r.name + '</span> ' + G.esc(d.name) + (x.isNew ? ' <i class="newtag">NOVO</i>' : '') + (x.shiny ? ' ✨' : '') + '<small>' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + '</small></div>'; }).join('') + '</div>' : '<p>Nenhuma rolagem ainda.</p>' });
  },
  showWheel() {
    if (!G.Progress.canSpin()) return;
    const W = G.WHEEL, n = W.length, seg = 360 / n;
    const grad = W.map((p, i) => p.color + ' ' + (i * seg) + 'deg ' + ((i + 1) * seg) + 'deg').join(',');
    this.modal({ title: '🎡 Roda da sorte', html: '<div class="wheel-wrap"><div class="wheel-ptr">▼</div><div class="wheel" id="wheel" style="background:conic-gradient(' + grad + ')">' +
      W.map((p, i) => '<span style="transform:rotate(' + (i * seg + seg / 2) + 'deg) translateY(-92px)">' + p.text.split(' ')[0] + '</span>').join('') + '</div></div><p id="wheelRes" class="big-gold"></p>',
      buttons: [{ text: 'Girar!', cls: 'primary', keep: true, onClick: () => {
        const idx = G.Progress.spin(); if (idx == null) return;
        const el = this.$('wheel'); const target = 360 * 6 + (360 - (idx * seg + seg / 2));
        el.style.transition = 'transform 3.2s cubic-bezier(.15,.85,.25,1)'; el.style.transform = 'rotate(' + target + 'deg)';
        G.Sfx.tick();
        setTimeout(() => { const txt = G.Game.giveReward(W[idx]); this.$('wheelRes').innerHTML = W[idx].text + '!'; G.Sfx.win(); this.toast('🎡 Roda: ' + txt, W[idx].color, 4000); this.render(); }, 3300);
        return false;
      } }, { text: 'Fechar' }] });
  },
  showProfile() {
    const s = G.state, st = s.stats;
    const fav = Object.keys(s.usage || {}).sort((a, b) => s.usage[b] - s.usage[a])[0];
    const titles = G.ACHIEVEMENTS.filter(a => s.achieved[a.id]).map(a => a.name);
    this.modal({ title: '👤 Perfil', html:
      '<label class="rc-name">Nome</label><input id="pfName" class="input" maxlength="18" value="' + G.esc(s.profile.name) + '">' +
      '<label class="rc-name">Título (vem das conquistas)</label><select id="pfTitle" class="input"><option value="">— sem título —</option>' + titles.map(t => '<option' + (t === s.profile.title ? ' selected' : '') + '>' + G.esc(t) + '</option>').join('') + '</select>' +
      '<div class="bonus-grid" style="margin-top:10px">' +
      '<div>Tempo jogado <b>' + G.fmtTime(st.playTime || 0) + '</b></div><div>Maior golpe <b>' + G.fmt(st.maxHit || 0) + '</b></div>' +
      '<div>Nível de conta <b>' + s.acc.lvl + '</b></div><div>Renascimentos <b>' + s.prestige + '</b></div>' +
      '<div>Rolagens <b>' + G.fmt(st.rolls) + '</b></div><div>Chefões <b>' + G.fmt(st.bosses) + '</b></div>' +
      '<div>Conquistas <b>' + titles.length + '/' + G.ACHIEVEMENTS.length + '</b></div><div>Índice <b>' + G.Progress.discoveredCount() + '/' + G.UNITS.length + '</b></div>' +
      '<div style="grid-column:1/-1">Favorito (mais usado) <b>' + (fav != null && G.UNITS[fav] ? G.esc(G.UNITS[fav].name) : '—') + '</b></div>' +
      G.ZONES.map((z, i) => '<div>' + z.icon + ' Melhor onda <b>' + s.zoneBest[i] + '</b></div>').join('') + '</div>',
      buttons: [{ text: 'Salvar', cls: 'primary', onClick: () => { s.profile.name = (this.$('pfName').value || 'Jogador').slice(0, 18); s.profile.title = this.$('pfTitle').value; this.updateAcc(); } }, { text: 'Fechar' }] });
  },
  toggleFullscreen() {
    const d = document;
    if (!d.fullscreenElement) (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen || (() => {})).call(d.documentElement);
    else (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  },
  toggleFuryMode() {
    if (!G.Progress.unlocked('furyFreeze')) { this.toast('❄ Fúria Gélida libera no nível ' + G.UNLOCKS.furyFreeze.lvl + ' da conta.', '#ff9b2f'); return; }
    G.state.settings.furyMode = G.state.settings.furyMode === 'freeze' ? 'blast' : 'freeze';
    this.toast('Fúria: ' + (G.state.settings.furyMode === 'freeze' ? '❄ Gélida (congela 4 s)' : '💥 Explosiva (dano em tela cheia)'), '#ff5fa8');
    this.$('btnFury')._v = -1;
  },
  /* 6.9 Dicas curtas mostradas uma vez por função */
  hint(key) {
    const s = G.state; if (s.hints[key] || s.tutorial < 4) return;
    const H = G.TXT.hints[key]; if (!H) return;
    s.hints[key] = true;
    this.modal({ title: H[0], html: '<p>' + H[1] + '</p>', buttons: [{ text: 'Entendi!', cls: 'primary' }] });
  },

  /* ---------- Modal e avisos ---------- */
  modal(o) {
    this.$('mTitle').innerHTML = o.title || '';
    this.$('mBody').innerHTML = o.html || '';
    const bx = this.$('mBtns'); bx.innerHTML = '';
    (o.buttons || [{ text: 'OK' }]).forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn ' + (b.cls || ''); el.textContent = b.text;
      el.onclick = () => { const r = b.onClick ? b.onClick() : undefined; if (r !== false) this.closeModal(); };
      bx.appendChild(el);
    });
    this.modalOnClose = o.onClose;
    this.modalDismiss = o.dismiss !== false;
    this.$('modal').classList.remove('hidden');
  },
  closeModal() {
    const m = this.$('modal'); if (m.classList.contains('hidden')) return;
    m.classList.add('hidden');
    if (this.modalOnClose) { const f = this.modalOnClose; this.modalOnClose = null; f(); }
  },
  toast(html, color, ms) {
    const t = document.createElement('div');
    t.className = 'toast'; t.style.setProperty('--c', color || '#7df9ff'); t.innerHTML = html;
    const box = this.$('toasts'); box.appendChild(t);
    while (box.children.length > (innerWidth < 860 ? 2 : 3)) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms || 2600);
  },
  rollToast(def, isNew, sold) {
    const r = G.RARITIES[def.rarity];
    this.toast('<img src="' + G.getUnitImg(def.id, 0) + '" class="t-img"><span><b style="color:' + r.color + '">' + r.name + '</b> ' + G.esc(def.name) + (isNew ? ' <i class="newtag">NOVO</i>' : '') +
      (sold ? ' <small>(vendida +' + G.fmt(sold) + ')</small>' : '') + '</span>', r.color, 1800);
  }
};
