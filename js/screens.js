/* =========================================================
   Telas: Mapa das ilhas, Batalha (equipe), Rolar e Unidades.
   Também: ficha ao passar o mouse, aviso de nova ilha e eventos de variante.
   ========================================================= */
window.G = window.G || {};

(function () {
  const UI = G.UI;
  const $ = id => document.getElementById(id);
  const THEME_COLORS = {
    village: ['#7fd06a', '#2f7a3a'], sea: ['#3fb3e8', '#1a5a9a'], namek: ['#8fe0c0', '#2f8a6a'], castle: ['#8a2a4a', '#2a0a1a'],
    heroes: ['#9fb8d8', '#3a5a8a'], walls: ['#d9c7a0', '#7a5a3a'], clover: ['#b8e07a', '#3a7a2a'], magnolia: ['#f0d8c0', '#a87a5a'],
    jungle: ['#3f8a4a', '#123a1a'], devilcity: ['#7a2a2a', '#1a0808'], hueco: ['#e8e4dc', '#2a2a3a'], egypt: ['#ffb86a', '#8a4a1a'],
    shibuya: ['#5a3a8a', '#14141e'], dungeon: ['#4a3a6a', '#121218'], cityz: ['#b8a898', '#4a3a2a'], portal: ['#6a3ab8', '#05020f']
  };

  /* ---------- Eventos de variante ---------- */
  G.Events = {
    now() {
      const t = Date.now(), P = G.EVENT.period, idx = Math.floor(t / P), into = t % P;
      const keys = Object.keys(G.VARIANTS), v = keys[idx % keys.length];
      if (into < G.EVENT.duration) return { active: true, variant: v, left: (G.EVENT.duration - into) / 1000 };
      return { active: false, variant: keys[(idx + 1) % keys.length], next: (P - into) / 1000 };
    },
    transformCost(u) { return G.EVENT.transformCost[G.UNITS[u.defId].rarity]; },
    transform(uid) {
      const ev = this.now(), s = G.state, u = G.Game.unitByUid(uid);
      if (!ev.active || !u) return;
      const c = this.transformCost(u);
      if (s.shards < c) { G.Sfx.error(); UI.toast('💎 Precisa de ' + c + ' fragmentos.', '#ff4d6d'); return; }
      s.shards -= c; u.variant = ev.variant;
      const V = G.VARIANTS[ev.variant];
      G.Sfx.evolve(); G.FX.burst(innerWidth / 2, innerHeight / 2, [V.color, '#ffffff'], 90, 10);
      UI.toast(V.icon + ' <b>' + G.esc(G.unitName(u)) + '</b>! ' + V.desc, V.color, 4500);
      G.Battle.dirty = true; G.bus.emit('inv');
    },
    tick() { // avisa quando um evento começa
      const ev = this.now();
      if (ev.active && this._last !== ev.variant) {
        this._last = ev.variant;
        const V = G.VARIANTS[ev.variant];
        if (G.state.tutorial >= 4) UI.toast(V.icon + ' <b>Evento ' + V.name + ' começou!</b> Rolagens podem sair ' + V.name + ' e dá para transformar personagens.', V.color, 6000);
      }
      if (!ev.active) this._last = null;
    }
  };

  Object.assign(UI, {
    /* ---------- Navegação ---------- */
    setTab(t) {
      if (t === 'zones') t = 'map';
      this.tab = t; this.marked[t] = false;
      document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
      const scr = t === 'map' ? 'scrMap' : t === 'battle' ? 'scrBattle' : t === 'roll' ? 'scrRoll' : 'scrPanel';
      document.querySelectorAll('.scr').forEach(el => el.classList.toggle('on', el.id === scr));
      this.content = t === 'map' ? $('mapPanel') : $('tabContent');
      this.render();
      if (t === 'battle') setTimeout(() => G.Battle.resize(), 0);
      window.scrollTo(0, 0);
    },
    render() {
      const m = { map: 'renderMap', battle: 'renderTeamBar', roll: 'renderRollScreen', inv: 'renderInv', upg: 'renderUpg', index: 'renderIndex', quests: 'renderQuests', cfg: 'renderCfg' }[this.tab];
      if (m) this[m]();
    },

    /* ---------- Mapa das ilhas (trilha estilo mapa-múndi) ---------- */
    renderMap() {
      const s = G.state, g = G.Game;
      $('diffPick').innerHTML = G.DIFFS.map(D => {
        const lock = D.unlock && !G.Progress.unlocked(D.unlock);
        return '<button class="chipbtn ' + (s.diff === D.id ? 'on' : '') + '" style="--c:' + D.color + '" data-act="diff" data-d="' + D.id + '">' + D.icon + ' ' + D.name + (lock ? ' 🔒' : '') + '</button>';
      }).join('');
      $('islandGrid').innerHTML = G.ZONES.map((Z, i) => {
        const st = g.zoneStatus(i), cur = s.zone === i, stars = s.stageStars[(s.diff || 0) + ':' + i] || 0;
        const needReb = s.diff === 0 && s.prestige < Z.reb, canBuy = st === 'buyable' && !needReb;
        const [c1, c2] = THEME_COLORS[Z.theme] || ['#555', '#222'];
        let state = '', btns = '';
        if (st === 'open') {
          state = cur ? '<span class="tag cur">VOCÊ ESTÁ AQUI</span>' : '';
          btns = '<button class="btn sm primary" data-mapact="play" data-z="' + i + '">⚔️ Jogar</button><button class="btn sm" data-mapact="roll" data-z="' + i + '">🎲 Rolar</button>';
        } else if (canBuy) {
          state = '<span class="tag new">NOVA!</span>';
          btns = '<button class="btn sm buy' + (s.gold < Z.unlock ? ' cant' : '') + '" data-act="unlockzone" data-z="' + i + '">🔓 Abrir · 💰' + G.fmt(Z.unlock) + '</button>';
        } else {
          const why = s.diff > 0 ? 'Vença no ' + G.DIFFS[s.diff - 1].name : needReb ? '🌅 ' + Z.reb + ' renascimento' + (Z.reb > 1 ? 's' : '') : 'Vença a ilha anterior';
          state = '<span class="tag lock">🔒 ' + why + '</span>';
        }
        return '<div class="isl ' + (st === 'locked' && !canBuy ? 'locked' : '') + (canBuy ? ' glow' : '') + (cur ? ' cur' : '') + '" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
          '<div class="isl-num">' + (i + 1) + '</div><div class="isl-icon">' + Z.icon + '</div>' +
          '<div class="isl-name">' + G.esc(Z.name) + '</div><div class="isl-anime">' + G.esc(Z.anime) + ' · chefão ' + G.esc(Z.boss.name) + '</div>' +
          '<div class="isl-stars">' + [1, 2, 3].map(k => '<i class="' + (k <= stars ? 'on' : '') + '">★</i>').join('') + (s.zoneBest[i] ? '<small>onda ' + s.zoneBest[i] + '</small>' : '') + '</div>' +
          state + '<div class="isl-btns">' + btns + '</div></div>';
      }).join('');
      this.renderRebCard();
      this.renderZones();
    },

    /* Aviso bem claro quando dá para ir para a próxima ilha */
    checkNewIsland() {
      const s = G.state, g = G.Game;
      s.announced = s.announced || {};
      if (s.tutorial < 4 || s.diff > 0 || G.Battle.mode !== 'normal' || !$('modal').classList.contains('hidden') || G.Roll.busy) return;
      const i = s.maxZone + 1, Z = G.ZONES[i];
      if (!Z || g.zoneStatus(i) !== 'buyable' || s.prestige < Z.reb) return;
      const can = s.gold >= Z.unlock, lvl = can ? 2 : 1;   // 1 = liberada, 2 = já dá para pagar
      if ((s.announced[i] | 0) >= lvl) return;
      s.announced[i] = lvl;
      const [c1, c2] = THEME_COLORS[Z.theme] || ['#555', '#222'];
      G.Sfx.win(); G.FX.burst(innerWidth / 2, innerHeight / 2, ['#ffd23d', '#ffffff', c1], 120, 11);
      this.modal({ title: can ? '🗺️ PRÓXIMA ILHA PRONTA!' : '🗺️ NOVA ILHA LIBERADA!', html:
        '<div class="newisl" style="--c1:' + c1 + ';--c2:' + c2 + '"><div class="isl-icon">' + Z.icon + '</div><div class="isl-name">' + G.esc(Z.name) + '</div><div class="isl-anime">' + G.esc(Z.anime) + '</div></div>' +
        '<p class="center">Novos inimigos, novo chefão e um <b>banner novo</b> com personagens mais fortes. <b>Seus personagens vão junto</b>, com os níveis.</p>' +
        (can ? '<p class="center big-gold">💰 ' + G.fmt(Z.unlock) + '</p>' : '<p class="center">Custa <b>💰 ' + G.fmt(Z.unlock) + '</b> (faltam ' + G.fmt(Z.unlock - s.gold) + '). Quando tiver o ouro, aviso de novo, e o botão <b>➡ Próxima ilha</b> fica em cima do mapa da batalha.</p>'),
        buttons: can ? [{ text: 'Depois' }, { text: '🔓 Abrir e ir agora!', cls: 'primary big', onClick: () => g.unlockZone(i) }] : [{ text: 'Ok!', cls: 'primary' }] });
    },

    /* ---------- Renascimento: fácil de achar (botão no topo e cartão no Mapa) ---------- */
    rebInfo() {
      const s = G.state, P = G.Progress, gain = P.rebirthGain(), can = P.canRebirth();
      const nextReb = G.ZONES.findIndex(Z => Z.reb > s.prestige);   // primeira ilha que pede mais renascimentos
      return { gain, can, nextReb, need: nextReb >= 0 ? G.ZONES[nextReb].reb : 0 };
    },
    renderRebCard() {
      const s = G.state, R = this.rebInfo();
      const why = R.nextReb >= 0 ? 'A ilha ' + (R.nextReb + 1) + ' (' + G.esc(G.ZONES[R.nextReb].anime) + ') precisa de ' + R.need + ' renascimento' + (R.need > 1 ? 's' : '') + '.' : 'Todas as ilhas já liberadas por renascimento.';
      $('rebCard').innerHTML = '<div class="rebcard' + (R.can ? ' ready' : '') + '"><div class="rb-ic">🌅</div><div class="rb-txt"><b>Renascimento</b> <small>' + s.prestige + ' feito' + (s.prestige === 1 ? '' : 's') + ' · ' + s.stars + ' ⭐</small>' +
        '<span>' + (R.can ? 'Pronto! Renascer agora dá <b>+' + R.gain + ' ⭐</b>. ' : 'Avance mais nas ilhas para ganhar pelo menos ' + G.REBIRTH.minStars + ' ⭐ (agora: ' + R.gain + '). ') + why + '</span></div>' +
        '<button class="btn ' + (R.can ? 'primary glow' : '') + '" data-reb="1">' + (R.can ? '🌅 Renascer +' + R.gain + ' ⭐' : '🌅 Ver renascimento') + '</button></div>';
    },
    openRebirth(tab) {
      const s = G.state, P = G.Progress, R = this.rebInfo();
      let h = '<div class="reb-top"><div><small>Renascer agora dá</small><b>' + (R.can ? '+' + R.gain : R.gain) + ' ⭐</b></div><div><small>Renascimentos</small><b>' + s.prestige + '</b></div><div><small>Suas estrelas</small><b>' + s.stars + ' ⭐</b></div></div>';
      if (!R.can) h += '<p class="reb-warn">Precisa de pelo menos <b>' + G.REBIRTH.minStars + ' ⭐</b>. Vença mais ondas nas ilhas: ilhas mais avançadas valem muito mais.</p>';
      if (R.nextReb >= 0) h += '<p class="mini-desc">🔒 A ilha ' + (R.nextReb + 1) + ' (' + G.esc(G.ZONES[R.nextReb].anime) + ') só abre com ' + R.need + ' renascimento' + (R.need > 1 ? 's' : '') + '.</p>';
      h += '<div class="reb-cols"><div class="lose"><b>❌ Você perde</b><ul><li>O ouro (volta a 50)</li><li>O progresso das ilhas (volta para a ilha 1)</li></ul></div>' +
        '<div class="keep"><b>✅ Você mantém</b><ul><li>Todos os personagens e a equipe</li><li>Fragmentos e essência</li><li>Todas as melhorias</li><li>Nível de conta, Índice e estrelas</li></ul></div></div>';
      h += '<details class="reb-shop"' + (tab === 'shop' ? ' open' : '') + '><summary>⭐ Loja de Estrelas (gaste suas ' + s.stars + ' ⭐)</summary>' + G.STAR_SHOP.map(it => {
        const lv = P.star(it.id), max = lv >= it.max, c = it.cost(lv);
        return '<div class="shop-row"><span>' + it.icon + ' <b>' + it.name + '</b> <small>Nv ' + lv + '/' + it.max + ' · ' + it.desc + '</small></span>' +
          (max ? '<button class="btn xs" disabled>MÁX</button>' : '<button class="btn xs buy' + (s.stars < c ? ' cant' : '') + '" data-star="' + it.id + '">⭐ ' + c + '</button>') + '</div>';
      }).join('') + '</details>';
      this.modal({ title: '🌅 Renascimento', html: h, buttons: [{ text: 'Fechar' },
        { text: R.can ? '🌅 Renascer! +' + R.gain + ' ⭐' : '🔒 Ainda não dá', cls: R.can ? 'primary big' : 'cant', onClick: () => { if (!R.can) { setTimeout(() => this.openRebirth(), 0); return; } G.Game.doPrestige(); this.setTab('map'); } }] });
      $('mBody').querySelectorAll('[data-star]').forEach(b => b.onclick = () => { P.buyStar(b.dataset.star); this.openRebirth('shop'); });
    },

    /* ---------- Próxima ilha direto da batalha ---------- */
    nextIslandInfo() {
      const s = G.state, g = G.Game, i = s.zone + 1;
      if (G.Battle.mode !== 'normal' || i >= G.ZONES.length) return null;
      const Z = G.ZONES[i];
      if (i <= s.maxZone && g.diffOk(s.diff, i)) return { type: 'go', i, Z };
      if (s.diff === 0 && g.zoneStatus(i) === 'buyable') return s.prestige >= Z.reb ? { type: 'buy', i, Z, cost: Z.unlock, can: s.gold >= Z.unlock } : { type: 'reb', i, Z };
      return null;
    },
    renderNextIsl() {
      const N = this.nextIslandInfo(), el = $('nextIsl'), s = G.state;
      let h = '';
      if (N) {
        const [c1, c2] = THEME_COLORS[N.Z.theme] || ['#555', '#222'];
        const lbl = N.type === 'go' ? 'PRÓXIMA ILHA' : N.type === 'buy' ? (N.can ? 'PRÓXIMA ILHA LIBERADA' : 'PRÓXIMA ILHA') : 'PRECISA DE RENASCIMENTO';
        const right = N.type === 'go' ? '<span class="nx-go">Ir ➜</span>'
          : N.type === 'buy' ? (N.can ? '<span class="nx-go">💰 ' + G.fmt(N.cost) + ' ➜</span>' : '<span class="nx-cost">faltam<br><b>💰 ' + G.fmt(N.cost - s.gold) + '</b></span>')
          : '<span class="nx-cost">🌅 <b>' + N.Z.reb + '</b></span>';
        const ready = N.type === 'go' || (N.type === 'buy' && N.can);
        h = '<button class="nextbtn ' + (ready ? 'ready' : 'wait') + '" style="--c1:' + c1 + ';--c2:' + c2 + '" data-next="' + N.type + '">' +
          '<span class="nx-icon">' + N.Z.icon + '</span><span class="nx-txt"><small>' + lbl + ' · ' + (N.i + 1) + '</small><b>' + G.esc(N.Z.name) + '</b><em>' + G.esc(N.Z.anime) + '</em></span>' + right + '</button>';
      }
      if (el._h !== h) { el._h = h; el.innerHTML = h; }
    },
    goNextIsland() {
      const N = this.nextIslandInfo(); if (!N) return;
      if (N.type === 'go') { G.Game.travel(N.i); G.state.rollIsland = Math.max(G.state.rollIsland || 0, N.i); this.toast('➡ ' + G.esc(N.Z.name) + '! Seus personagens vieram junto.', '#7df9ff'); }
      else if (N.type === 'buy') { if (!N.can) { this.toast('💰 Faltam ' + G.fmt(N.cost - G.state.gold) + ' de ouro para abrir ' + G.esc(N.Z.name) + '.', '#ff9b2f'); return; } G.Game.unlockZone(N.i); }
      else this.openRebirth();
      this.renderNextIsl();
    },

    /* ---------- Batalha: barra da equipe ---------- */
    renderTeamBar() {
      const s = G.state, g = G.Game;
      const html = g.teamUnits().map((u, k) => {
        if (!u) return '<div class="tcard empty" data-teamslot="' + k + '"><b>+</b><small>vazio</small></div>';
        const d = G.UNITS[u.defId], si = s.placed.indexOf(u.uid);
        const free = s.placed.slice(0, g.slotCount()).some(x => x == null);
        const st = si >= 0 ? '<span class="tstate on">✔ Nv ' + (s.slotLvl[si] || 0) + '</span>' : !free ? '<span class="tstate no">🧩 sem espaço</span>' : '<span class="tstate ok">toque e coloque</span>';
        return '<div class="tcard r' + d.rarity + (d.secret ? ' secret' : '') + (this.selUid === u.uid ? ' sel' : '') + (si >= 0 ? ' placed' : '') + (si < 0 && free ? ' afford' : '') + '" data-uid="' + u.uid + '" data-team="1">' +
          '<img src="' + G.unitImg(u) + '" alt=""><div class="tname">' + G.esc(d.name) + '</div>' + st + '</div>';
      }).join('');
      const el = $('teamBar'); if (el._h !== html) { el._h = html; el.innerHTML = html; }
      $('btnAutoPlace').textContent = '⚡ Escalar Top DPS';
    },
    onTeamClick(e) {
      const c = e.target.closest('.tcard'); if (!c) return;
      if (c.dataset.teamslot != null) { this.setTab('inv'); this.toast('Toque num personagem e depois em "➕ Equipe".', '#7df9ff'); return; }
      const uid = +c.dataset.uid, si = G.state.placed.indexOf(uid);
      if (si >= 0) { this.showSlotInfo(si); return; }
      this.selUid = this.selUid === uid ? null : uid;
      if (this.selUid != null) {
        G.bus.emit('select');
        const m = $('map'), r = m.getBoundingClientRect();   // celular: mostra o mapa para tocar no espaço
        if (r.top < 0 || r.bottom > innerHeight) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
        this.toast('Agora toque num espaço <b>+</b> do mapa (pode ser perto, ele encaixa no mais próximo).', '#ffe65a', 2500);
      }
      G.Sfx.tick(); this.renderTeamBar();
    },

    /* ---------- Tela de rolar ---------- */
    renderRollScreen() {
      const s = G.state, ri = s.rollIsland || 0, Z = G.ZONES[ri], [c1, c2] = THEME_COLORS[Z.theme] || ['#555', '#222'];
      const ev = G.Events.now(), V = G.VARIANTS[ev.variant];
      const top = Z.units.filter(u => !u.secret).sort((a, b) => b.rarity - a.rarity).slice(0, 3);
      $('rollBanner').innerHTML = '<div class="rbanner" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
        '<button class="ip-arrow" data-ip="-1" aria-label="Ilha anterior" ' + (ri <= 0 ? 'disabled' : '') + '>◀</button>' +
        '<div class="rb-mid"><div class="rb-tag">BANNER DA ILHA ' + (ri + 1) + '</div><div class="rb-name">' + Z.icon + ' ' + G.esc(Z.name) + '</div><div class="rb-anime">' + G.esc(Z.anime) + '</div>' +
        '<div class="rb-show">' + top.map(u => '<div class="rb-hero r' + u.rarity + '" data-def="' + u.id + '"><img src="' + G.getUnitImg(u.id, 0, !s.discovered[u.id]) + '" alt=""><span>' + G.RARITIES[u.rarity].name + '</span></div>').join('') + '</div></div>' +
        '<button class="ip-arrow" data-ip="1" aria-label="Próxima ilha" ' + (ri >= s.maxZone ? 'disabled' : '') + '>▶</button></div>' +
        '<div class="evbar" style="--c:' + V.color + '">' + (ev.active ? V.icon + ' <b>EVENTO ' + V.name.toUpperCase() + '</b> · ' + Math.round(G.EVENT.rollChance * 100) + '% de sair ' + V.name + ' · acaba em ' + G.fmtTime(ev.left) : '⏳ Próximo evento: ' + V.icon + ' ' + V.name + ' em ' + G.fmtTime(ev.next)) + '</div>';
      // chance de cada personagem deste banner
      const ch = G.Roll.chances(G.Game.luck());
      const sec = Z.secret, secGot = sec && s.discovered[sec.id], secPct = G.SECRET.chance * Math.sqrt(G.Game.luck()) * 100;
      $('rollPool').innerHTML = '<h3>📋 Personagens deste banner</h3>' +
        (sec ? '<div class="prow secret-row"' + (secGot ? ' data-def="' + sec.id + '"' : '') + '><img src="' + G.getUnitImg(sec.id, 0, !secGot) + '" alt=""><span class="pname">' + (secGot ? G.esc(sec.name) : '❓ Personagem secreto') + '<small class="secret-tag">SECRETO</small></span><span class="ppct">' + secPct.toFixed(3) + '%</span><span class="pown">' + (secGot ? 'x' + s.units.filter(x => x.defId === sec.id).length : '') + '</span></div>' : '') +
        Z.units.filter(u => !u.secret).sort((a, b) => b.rarity - a.rarity).map(u => {
        const n = Z.units.filter(x => x.rarity === u.rarity && !x.secret).length, pct = ch[u.rarity] / n, got = s.discovered[u.id], own = s.units.filter(x => x.defId === u.id).length;
        return '<div class="prow" data-def="' + u.id + '"><img src="' + G.getUnitImg(u.id, 0, !got) + '" alt=""><span class="pname">' + (got ? G.esc(u.name) : '???') + '<small style="color:' + G.RARITIES[u.rarity].color + '">' + G.RARITIES[u.rarity].name + '</small></span>' +
          '<span class="ppct">' + (pct >= 1 ? pct.toFixed(1) : pct >= 0.1 ? pct.toFixed(2) : pct.toFixed(3)) + '%</span><span class="pown">' + (own ? 'x' + own : '') + '</span></div>';
      }).join('');
      // venda automática (fácil de achar)
      const as = s.settings.autoSell;
      $('autoSellBox').innerHTML = '<h3>♻️ Venda automática</h3><p class="mini-desc">Repetidos dessas raridades são vendidos na hora: você recebe de volta o 💰 que pagou na rolagem, mais ✨ essência.</p>' +
        '<div class="as-grid">' + G.RARITIES.slice(0, 5).map(r => '<button class="as-btn ' + (as[r.id] ? 'on' : '') + '" style="--c:' + r.color + '" data-sell="' + r.id + '"><b>' + (as[r.id] ? '✔' : '') + '</b>' + r.name + '</button>').join('') + '</div>' +
        '<p class="mini-desc">Nunca vende: personagens novos, brilhantes, com variante ou travados.</p>';
      this.renderRollBox();
    },
    onRollScreenClick(e) {
      const ip = e.target.closest('[data-ip]');
      if (ip && !G.Roll.busy) { const s = G.state; s.rollIsland = Math.max(0, Math.min(s.maxZone, (s.rollIsland || 0) + +ip.dataset.ip)); G.Sfx.tick(); this.renderRollScreen(); this.updateTop(); return; }
      const sb = e.target.closest('[data-sell]');
      if (sb) { const r = +sb.dataset.sell, a = G.state.settings.autoSell; a[r] = !a[r]; G.Sfx.tick(); this.renderRollScreen(); }
    },

    /* ---------- Unidades (tela limpa: filtros em cima, detalhes em janela) ---------- */
    renderInv() {
      const s = G.state, g = G.Game;
      const f = this.invF = this.invF || { island: -1, kind: 'all' };
      let list = this.sortedUnits().filter(u => { const d = G.UNITS[u.defId]; return this.filter < 0 || (this.filter === 6 ? !!d.secret : d.rarity === this.filter && !d.secret); });
      if (f.island >= 0) list = list.filter(u => G.UNITS[u.defId].island === f.island);
      const K = { team: u => g.inTeam(u.uid), dmg: u => !G.UNITS[u.defId].role, support: u => G.UNITS[u.defId].role === 'support', farm: u => G.UNITS[u.defId].role === 'farm',
        evolve: u => g.canEvolve(u), shiny: u => u.shiny, variant: u => !!u.variant, locked: u => u.locked };
      if (K[f.kind]) list = list.filter(K[f.kind]);
      let h = '<div class="team-strip"><div class="ts-title">⚔️ Sua equipe <small>' + g.teamUnits().filter(Boolean).length + '/' + g.teamSize() + '</small></div><div class="ts-slots">' +
        g.teamUnits().map(u => u ? '<div class="ts r' + G.UNITS[u.defId].rarity + '" data-uid="' + u.uid + '" data-open="1"><img src="' + G.unitImg(u) + '" alt=""><button class="ts-x" data-rmteam="' + u.uid + '" aria-label="Tirar da equipe">✕</button></div>' : '<div class="ts empty">+</div>').join('') +
        '</div><button class="btn sm primary" data-act2="autoteam">⚡ Maiores DPS</button>' +
        '<div class="ts-help">1 vaga por espaço liberado no caminho (' + g.teamSize() + ' agora; compre mais em ⬆️ Melhorias). Escolha com <b>➕ Equipe</b>. Na ⚔️ Batalha, toque na carta e num espaço <b>+</b> para colocar.</div></div>';
      h += '<div class="inv-tools"><input id="invSearch" class="input" placeholder="🔍 Nome ou anime" value="' + G.esc(this.search || '') + '" autocomplete="off">' +
        '<select id="invIsland" class="input" aria-label="Ilha"><option value="-1">🗺️ Todas as ilhas</option>' + G.ZONES.map((Z, i) => '<option value="' + i + '"' + (f.island === i ? ' selected' : '') + '>' + Z.icon + ' ' + G.esc(Z.anime) + '</option>').join('') + '</select>' +
        '<select id="invKind" class="input" aria-label="Filtro">' + [['all', 'Todos'], ['team', '⚔️ Na equipe'], ['dmg', '🗡️ Dano'], ['support', '💚 Suporte'], ['farm', '💰 Ouro'], ['evolve', '⬆ Pode evoluir'], ['shiny', '✨ Brilhantes'], ['variant', '🎨 Variantes'], ['locked', '🔒 Travados']].map(([k, t]) => '<option value="' + k + '"' + (f.kind === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
        '<select id="invSort" class="input" aria-label="Ordenar">' + [['rarity', 'Raridade'], ['dps', 'Poder'], ['recent', 'Recentes'], ['level', 'Nível']].map(([k, t]) => '<option value="' + k + '"' + ((this.sortBy || 'rarity') === k ? ' selected' : '') + '>↕ ' + t + '</option>').join('') + '</select></div>';
      h += '<div class="filters"><button class="chipbtn ' + (this.filter < 0 ? 'on' : '') + '" data-act="filter" data-r="-1">Todas</button>' +
        G.RARITIES.map(r => '<button class="chipbtn ' + (this.filter === r.id ? 'on' : '') + '" style="--c:' + r.color + '" data-act="filter" data-r="' + r.id + '">' + r.name + '</button>').join('') + '<button class="chipbtn secret-chip ' + (this.filter === 6 ? 'on' : '') + '" data-act="filter" data-r="6">Secreto</button>' +
        '<span class="count">' + s.units.length + '/' + G.INV_MAX + '</span>' +
        '<details class="more"><summary class="chipbtn">⋯ Ações</summary><div class="more-menu">' +
        '<button class="btn xs" data-act="evolveall">🌟 Evoluir tudo</button><button class="btn xs" data-act="history">📜 Histórico</button>' +
        '<button class="btn xs danger" data-act="sellr" data-r="0">Vender Comuns</button><button class="btn xs danger" data-act="sellr" data-r="1">Vender Incomuns</button>' +
        '<button class="btn xs danger" data-act="sellbest">🧹 Vender repetidos</button></div></details></div>';
      this.expanded = this.expanded || {};
      const groups = {}, cards = [];
      for (const u of list) {
        const key = u.defId + '-' + u.evo;
        const plain = !u.locked && !u.trait && !u.shiny && !u.variant && !g.inTeam(u.uid);
        if (plain && !this.expanded[key]) { if (groups[key]) { groups[key].n++; continue; } groups[key] = { u, n: 1, key }; cards.push(groups[key]); }
        else cards.push({ u, n: 1 });
      }
      if (Object.keys(this.expanded).length) h += '<div class="bulk"><button class="btn xs" data-act="collapse">↩ Agrupar repetidos</button></div>';
      h += '<div class="inv-grid" id="invGrid">' + (s.units.length ? this.cardsHTML(cards) : '<div class="empty">Seu inventário está vazio. Vá em <b>🎲 Rolar</b>!</div>') + '</div>';
      this.content.innerHTML = h;
      this.bindInvTools();
      const isl = $('invIsland'), kind = $('invKind');
      if (isl) isl.onchange = () => { f.island = +isl.value; this.render(); };
      if (kind) kind.onchange = () => { f.kind = kind.value; this.render(); };
    },

    /* Detalhes da unidade numa janela própria */
    openUnit(uid) {
      const s = G.state, g = G.Game, u = g.unitByUid(uid); if (!u) return;
      const d = G.UNITS[u.defId], ev = G.Events.now(), mats = g.evolveMaterials(u).length, ec = g.evolveEssenceCost(u);
      const html = this.detailHTML(u).replace(/<div class="dbtns">[\s\S]*$/, '');
      const B = [];
      B.push(g.inTeam(uid) ? { text: '➖ Tirar da equipe', onClick: () => { g.removeFromTeam(uid); setTimeout(() => this.openUnit(uid), 0); } }
        : { text: '➕ Equipe', cls: 'primary', onClick: () => { g.addToTeam(uid); setTimeout(() => this.openUnit(uid), 0); } });
      if (u.evo < 2) B.push({ text: '🌟 Evoluir (' + Math.min(3, mats + 1) + '/3' + (ec > 0 ? ' + ✨' + G.fmt(ec) : '') + ')', cls: (mats >= 2 || s.essence >= ec) ? 'glow' : '', onClick: () => { g.evolve(uid); setTimeout(() => this.openUnit(uid), 0); } });
      B.push({ text: '🧬 Traço' + (u.trait ? ': ' + G.TRAIT_BY_ID[u.trait].name : ''), cls: s.shards >= 1 && !u.trait ? 'glow' : '', onClick: () => setTimeout(() => this.openTraits(uid), 0) });
      if (ev.active && u.variant !== ev.variant) { const V = G.VARIANTS[ev.variant]; B.push({ text: V.icon + ' Virar ' + V.name + ' (💎' + G.Events.transformCost(u) + ')', cls: 'glow', onClick: () => { G.Events.transform(uid); setTimeout(() => this.openUnit(uid), 0); } }); }
      B.push({ text: u.locked ? '🔓 Destravar' : '🔒 Travar', onClick: () => { u.locked = !u.locked; G.bus.emit('inv'); setTimeout(() => this.openUnit(uid), 0); } });
      if (!u.locked) B.push({ text: '💰 Vender (+' + G.fmt(g.sellValue(u)) + ')', cls: 'danger', onClick: () => {
        const sell = () => { const copy = Object.assign({}, u); const v = g.sell(uid); if (v) { g.undoBuf = [copy]; g.undoGold = v; g.undoEss = g.lastEssence || 0; this.toastAction('Vendido por 💰' + G.fmt(v) + ' e ✨' + G.fmt(g.lastEssence || 0), '#ffd23d', '↩ Desfazer', () => g.undoSale()); } };
        if (d.rarity >= 3 || u.variant || u.shiny) setTimeout(() => this.modal({ title: 'Vender ' + G.esc(G.unitName(u)) + '?', html: '<p>Tem certeza? Este personagem é especial.</p>', buttons: [{ text: 'Cancelar' }, { text: 'Vender', cls: 'danger', onClick: sell }] }), 0);
        else sell();
      } });
      B.push({ text: 'Fechar' });
      this.modal({ title: (u.variant ? G.VARIANTS[u.variant].icon + ' ' : '') + G.esc(G.unitName(u)), html, buttons: B });
    },

    /* ---------- Melhorias em árvore de habilidades ---------- */
    renderUpg() {
      const s = G.state, g = G.Game;
      const E = G.UPG_EFF, pc = (k, l) => Math.round(E[k] * l * 100);
      const eff = {
        click: l => G.fmt(g.clickBase(l) * g.dmgMult()) + ' por toque',
        power: l => '+' + pc('power', l) + '% dano', range: l => '+' + pc('range', l) + '% alcance', crit: l => pc('crit', l) + '% crítico',
        slots: l => Math.min(10, 3 + l) + ' espaços', discount: l => '−' + pc('discount', l) + '% custo', bounty: l => '+' + pc('bounty', l) + '% ouro', afk: l => '+' + pc('afk', l) + '% AFK',
        gold: l => 'x' + (Math.round(g.goldUpgMult(l) * 100) / 100) + ' ouro', luck: l => '+' + pc('luck', l) + '% sorte',
        speed: l => Math.max(0.5, 2 * Math.pow(0.86, l)).toFixed(2) + 's por giro', essence: l => '+' + pc('essence', l) + '% essência'
      };
      let h = '<div class="tree-head"><div><b>🌳 Árvore de Melhorias</b><small>Compre com 💰 ouro. Cada galho abre o próximo nó quando o de cima chega ao nível indicado.</small></div>' +
        '<div class="tree-sum"><span>⚔ x' + g.dmgMult().toFixed(2) + '</span><span>💰 x' + g.goldMult().toFixed(2) + '</span><span>🍀 x' + g.luck().toFixed(2) + '</span></div></div>';
      h += '<div class="tree">' + G.UPG_BRANCHES.map(B => '<div class="branch" style="--bc:' + B.color + '"><div class="br-title">' + B.icon + ' ' + B.name + '</div>' +
        G.UPGRADES.filter(u => u.br === B.id).map((u, k) => {
          const l = s.upg[u.id] || 0, max = l >= u.max, ok = g.upgReqOk(u), c = g.upgradeCost(u.id);
          const cls = !ok ? 'locked' : max ? 'maxed' : s.gold >= c ? 'can' : '';
          return (k ? '<div class="link ' + (ok ? 'on' : '') + '"></div>' : '') +
            '<div class="node ' + cls + '"><div class="nd-icon">' + u.icon + '<i>' + l + '/' + u.max + '</i></div><div class="nd-body"><b>' + u.name + '</b><small>' + u.desc + '</small>' +
            (ok ? '<span class="nd-eff">' + eff[u.id](l) + (max ? '' : ' → <b>' + eff[u.id](l + 1) + '</b>') + '</span>' : '<span class="nd-lock">🔒 ' + G.UPG_BY_ID[u.req[0]].name + ' Nv ' + u.req[1] + '</span>') +
            '<div class="nd-bar"><i style="width:' + (l / u.max * 100) + '%"></i></div></div>' +
            (max ? '<button class="btn sm" disabled>MÁX</button>' : ok ? '<button class="btn sm buy" data-act="upg" data-id="' + u.id + '" data-cost="' + c + '">💰 ' + G.fmt(c) + '</button>' : '') + '</div>';
        }).join('') + '</div>').join('') + '</div>';
      h += '<div class="row-card"><div class="rc-icon">🤖</div><div class="rc-body"><div class="rc-name">Rolagem Automática</div><div class="rc-desc">Rola sozinho sempre que houver ouro. Liga/desliga no botão Auto da tela Rolar.' + (g.rebUnlocked('auto') ? '' : ' <b>🔒 ' + G.REB_UNLOCKS.auto.reb + ' renascimentos</b>') + '</div></div>' +
        (s.autoUnlocked ? '<button class="btn sm" disabled>✔ Comprado</button>' : '<button class="btn sm buy" data-act="auto" data-cost="' + G.AUTO_ROLL_COST + '">💰 ' + G.fmt(G.AUTO_ROLL_COST) + '</button>') + '</div>';
      h += '<p class="mini-desc">As melhorias ficam com você mesmo depois de renascer.</p>';
      this.content.innerHTML = h;
      this.refreshAfford();
    },

    /* ---------- Traços: janela própria, mostrando exatamente o que melhora ---------- */
    traitLines(t) {
      const L = [];
      if (t.dmg) L.push('⚔ +' + Math.round(t.dmg * 100) + '% dano');
      if (t.spd) L.push('⚡ +' + Math.round(t.spd * 100) + '% velocidade de ataque');
      if (t.range) L.push('🎯 +' + Math.round(t.range * 100) + '% alcance');
      if (t.crit) L.push('💥 ' + Math.round(t.crit * 100) + '% de chance de crítico (x' + t.critMult + ')');
      if (t.gold) L.push('💰 +' + Math.round(t.gold * 100) + '% ouro nos abates');
      return L;
    },
    openTraits(uid) {
      const s = G.state, g = G.Game, u = g.unitByUid(uid); if (!u) return;
      const cur = u.trait ? G.TRAIT_BY_ID[u.trait] : null, base = Object.assign({}, u, { trait: null }), dps0 = G.unitStats(base).dps, dps = G.unitStats(u).dps;
      const total = G.TRAITS.reduce((a, t) => a + t.chance, 0), lr = g.lastTraitRoll && g.lastTraitRoll.uid === uid ? g.lastTraitRoll : null;
      let h = '<p class="mini-desc">Um <b>traço</b> é um bônus permanente que fica preso a este personagem. Custa 💎 Fragmentos (caem de chefões na 1ª vitória e de missões). Sortear de novo <b>troca</b> o traço atual.</p>';
      h += '<div class="trait-now' + (cur ? '' : ' none') + '"' + (cur ? ' style="--c:' + G.RARITIES[cur.rarity].color + '"' : '') + '>' +
        (cur ? '<div class="tn-name">🧬 ' + cur.name + ' <small>' + G.RARITIES[cur.rarity].name + '</small></div><ul>' + this.traitLines(cur).map(x => '<li>' + x + '</li>').join('') + '</ul>' +
          '<div class="tn-dps">DPS sem traço <b>' + G.fmt(dps0) + '</b> → com traço <b class="up">' + G.fmt(dps) + '</b> <span class="up">(+' + Math.round((dps / dps0 - 1) * 100) + '%)</span></div>'
          : '<div class="tn-name">Sem traço</div><p>Este personagem ainda não tem bônus. Um traço aumenta o DPS dele de <b>10% a cerca de 150%</b> (os fortes são raríssimos).</p>') + '</div>';
      if (lr) h += '<div class="trait-last">Último sorteio: DPS ' + G.fmt(lr.before) + ' → <b class="' + (lr.after >= lr.before ? 'up' : 'down') + '">' + G.fmt(lr.after) + '</b></div>';
      h += '<details class="trait-table"><summary>📋 Todos os traços e chances</summary><table><tr><th>Traço</th><th>O que faz</th><th>Chance</th></tr>' +
        G.TRAITS.map(t => '<tr' + (cur && cur.id === t.id ? ' class="cur"' : '') + '><td style="color:' + G.RARITIES[t.rarity].color + '"><b>' + t.name + '</b></td><td>' + this.traitLines(t).join('<br>') + '</td><td>' + (t.chance / total * 100).toFixed(t.chance < 1 ? 2 : 1) + '%</td></tr>').join('') +
        '</table><p class="mini-desc">A cada ' + G.TRAIT_PITY + ' sorteios sem Épico, o próximo é Épico ou melhor. A 🍀 sorte aumenta as chances dos traços raros.</p></details>';
      this.modal({ title: '🧬 Traço de ' + G.esc(G.unitName(u)), html: h, buttons: [
        { text: '← Voltar', onClick: () => setTimeout(() => this.openUnit(uid), 0) },
        { text: '🎲 Sortear (💎' + G.TRAIT_COST.roll + ')', cls: s.shards >= G.TRAIT_COST.roll ? 'primary' : 'cant', onClick: () => setTimeout(() => this.confirmTraitRoll(uid), 0) },
        cur ? { text: '🔒 Sortear protegido (💎' + G.TRAIT_COST.protect + ')', cls: s.shards >= G.TRAIT_COST.protect ? '' : 'cant', onClick: () => { g.rollTrait(uid, true); setTimeout(() => this.openTraits(uid), 0); } } : null
      ].filter(Boolean) });
    },

    /* Traço Épico ou melhor: pergunta antes de sortear de novo (pode sair um pior) */
    confirmTraitRoll(uid) {
      const g = G.Game, u = g.unitByUid(uid); if (!u) return;
      const cur = u.trait ? G.TRAIT_BY_ID[u.trait] : null;
      const go = () => { g.rollTrait(uid); setTimeout(() => this.openTraits(uid), 0); };
      if (!cur || cur.rarity < 3) { go(); return; }
      const R = G.RARITIES[cur.rarity];
      this.modal({ title: '⚠️ Sortear de novo?', html:
        '<p>' + G.esc(G.unitName(u)) + ' tem o traço <b style="color:' + R.color + '">' + cur.name + '</b> (' + R.name + '): ' + this.traitLines(cur).join(', ') + '.</p>' +
        '<p>Se sortear, esse traço <b>some</b> e pode vir um <b>pior</b>.</p>' +
        '<p class="mini-desc">Dica: o <b>Sortear protegido</b> (💎' + G.TRAIT_COST.protect + ') só troca se vier um traço igual ou melhor.</p>',
        buttons: [{ text: 'Cancelar', onClick: () => setTimeout(() => this.openTraits(uid), 0) },
          { text: '🔒 Protegido (💎' + G.TRAIT_COST.protect + ')', onClick: () => { g.rollTrait(uid, true); setTimeout(() => this.openTraits(uid), 0); } },
          { text: 'Sortear mesmo assim', cls: 'danger', onClick: go }] });
    },

    /* ---------- Ficha ao passar o mouse ---------- */
    tipHTML(u, def) {
      const d = def || G.UNITS[u.defId], r = G.rarOf(d), Z = G.ZONES[d.island];
      const st = u ? G.unitStats(u) : G.unitStats({ defId: d.id, evo: 0 });
      const tags = [];
      if (u && u.shiny) tags.push('<span class="tt-tag" style="--c:#fff6a0">✨ Brilhante +15%</span>');
      if (u && u.variant) { const V = G.VARIANTS[u.variant]; tags.push('<span class="tt-tag" style="--c:' + V.color + '">' + V.icon + ' ' + V.name + ': ' + V.desc + '</span>'); }
      if (u && u.evo) tags.push('<span class="tt-tag" style="--c:#ffd23d">' + '★'.repeat(u.evo) + ' ' + G.EVO_NAMES[u.evo] + '</span>');
      if (u && u.trait) { const t = G.TRAIT_BY_ID[u.trait]; tags.push('<span class="tt-tag" style="--c:' + G.RARITIES[t.rarity].color + '">🧬 ' + t.name + ': ' + this.traitLines(t).join(', ') + '</span>'); }
      if (d.role) tags.push('<span class="tt-tag" style="--c:#4dff88">' + (d.role === 'farm' ? '💰 Rende ouro' : '💚 Suporte') + '</span>');
      if (u && G.Game.inTeam(u.uid)) tags.push('<span class="tt-tag" style="--c:#7df9ff">⚔️ Na equipe</span>');
      return '<div class="tt-head"><img src="' + (u ? G.unitImg(u) : G.getUnitImg(d.id, 0)) + '" alt=""><div><b>' + G.esc(u ? G.unitName(u) : d.name) + '</b><small style="color:' + r.color + '">' + r.name + '</small><small>' + Z.icon + ' ' + G.esc(Z.name) + ' · ' + G.esc(d.anime) + '</small></div></div>' +
        '<div class="tt-stats"><span>⚔ ' + G.fmt(st.dmg) + '</span><span>⚡ ' + st.spd.toFixed(2) + '/s</span><span>🎯 ' + Math.round(st.range) + '</span><span>📈 ' + G.fmt(st.dps) + '</span></div>' +
        '<div class="tt-skill">🗡️ ' + G.esc(d.atk.name) + ' · ✨ ' + G.esc(d.ult.name) + '</div>' + (tags.length ? '<div class="tt-tags">' + tags.join('') + '</div>' : '');
    },
    initTips() {
      const tip = document.createElement('div'); tip.id = 'tip'; tip.className = 'hidden'; document.body.appendChild(tip);
      document.addEventListener('mouseover', e => {
        const hp = e.target.closest('[data-help]');   // recursos e botões: o que é, como conseguir, como usar
        if (hp && !hp.closest('#modal')) { tip.classList.remove('maptip'); tip.classList.add('helptip'); tip.innerHTML = G.helpHTML(hp.dataset.help); tip.classList.remove('hidden'); this.placeTip(e); return; }
        tip.classList.remove('helptip');
        const el = e.target.closest('[data-uid], [data-def]');
        if (e.target.id === 'map') return;
        if (!el || el.closest('#modal')) { tip.classList.add('hidden'); return; }
        tip.classList.remove('maptip');
        const u = el.dataset.uid ? G.Game.unitByUid(+el.dataset.uid) : null, d = el.dataset.def != null ? G.UNITS[+el.dataset.def] : null;
        if (!u && !d) { tip.classList.add('hidden'); return; }
        if (d && !u && !G.state.discovered[d.id]) { tip.classList.add('hidden'); return; }
        tip.innerHTML = this.tipHTML(u, d); tip.classList.remove('hidden');
        this.placeTip(e);
      });
      document.addEventListener('mousemove', e => { if (!tip.classList.contains('hidden')) this.placeTip(e); });
      document.addEventListener('mouseout', e => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-uid], [data-def], [data-help]')) tip.classList.add('hidden'); });
      document.addEventListener('pointerdown', () => tip.classList.add('hidden'));
      // mapa da batalha: ficha curta do personagem sob o mouse, atualizada ao vivo
      const map = $('map');
      map.addEventListener('mousemove', e => {
        const si = G.Battle.hoverSlot, ok = si >= 0 && G.Battle.slotRt[si] && G.Battle.slotRt[si].unit;
        this._mapTip = ok ? si : null;
        if (!ok) { tip.classList.add('hidden'); tip.classList.remove('maptip'); return; }
        tip.classList.add('maptip'); tip.innerHTML = this.mapTipHTML(si); tip.classList.remove('hidden'); this.placeTip(e);
      });
      map.addEventListener('mouseleave', () => { this._mapTip = null; tip.classList.add('hidden'); tip.classList.remove('maptip'); });
      setInterval(() => { if (this._mapTip != null && !tip.classList.contains('hidden') && G.Battle.slotRt[this._mapTip] && G.Battle.slotRt[this._mapTip].unit) tip.innerHTML = this.mapTipHTML(this._mapTip); }, 300);
    },
    /* Ficha curta ao passar o mouse num personagem DO MAPA: só o necessário, com o DPS de agora */
    mapTipHTML(si) {
      const B = G.Battle, rt = B.slotRt[si], s = G.state, u = rt && rt.unit; if (!u) return '';
      const d = G.UNITS[u.defId], r = G.rarOf(d), lv = s.slotLvl[si] || 0, mult = rt.effMult || 1;
      const dps = G.unitStats(u, lv).dps * mult, real = B.recent && B.recent[u.uid] ? B.recent[u.uid] / 5 : 0;
      const max = lv >= G.MAX_SLOT_LVL, cost = G.Game.slotUpgradeCost(si), nxt = max ? 0 : G.unitStats(u, lv + 1).dps * mult;
      const V = u.variant ? G.VARIANTS[u.variant] : null;
      return '<div class="mt-name' + (d.secret ? ' secret-name' : '') + '" style="color:' + (d.secret ? '#fff' : r.color) + '">' + G.esc(d.name) + (u.evo ? ' <span class="gold">' + '★'.repeat(u.evo) + '</span>' : '') + (u.shiny ? ' ✨' : '') + (V ? ' ' + V.icon : '') + '<small>Nv ' + lv + '/' + G.MAX_SLOT_LVL + '</small></div>' +
        '<div class="mt-dps"><span>DPS</span><b>' + G.fmt(dps) + '</b></div>' +
        (real > 0.5 ? '<div class="mt-line">⚔ causando agora: <b>' + G.fmt(real) + '/s</b></div>' : '') +
        (mult > 1.001 ? '<div class="mt-line up">+' + Math.round((mult - 1) * 100) + '% de bônus (sinergia/suporte)</div>' : '') +
        '<div class="mt-line">' + (max ? '⭐ Nível máximo' : '⬆ Próximo: <b class="up">+' + G.fmt(nxt - dps) + ' DPS</b> · <b class="' + (s.gold >= cost ? 'gold' : 'down') + '">💰' + G.fmt(cost) + '</b>') + '</div>';
    },
    placeTip(e) {
      const tip = $('tip'), w = tip.offsetWidth, h = tip.offsetHeight;
      let x = e.clientX + 16, y = e.clientY + 16;
      if (x + w > innerWidth - 8) x = e.clientX - w - 16;
      if (y + h > innerHeight - 8) y = innerHeight - h - 8;
      tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
    },

    initScreens() {
      G.initHelp();
      $('teamBar').addEventListener('click', e => { if (this.dragJustEnded) return; this.onTeamClick(e); });
      $('teamBar').addEventListener('pointerdown', e => this.onPointerDown(e));
      $('btnEditTeam').addEventListener('click', () => { this.invF = { island: -1, kind: 'all' }; this.setTab('inv'); });
      $('scrRoll').addEventListener('click', e => this.onRollScreenClick(e));
      $('btnHist').addEventListener('click', () => this.showHistory());
      $('btnReb').addEventListener('click', () => this.openRebirth());
      $('nextIsl').addEventListener('click', e => { if (e.target.closest('[data-next]')) this.goNextIsland(); });
      setInterval(() => { if (this.tab === 'battle') this.renderNextIsl(); }, 400);
      $('rebCard').addEventListener('click', e => { if (e.target.closest('[data-reb]')) this.openRebirth(); });
      $('islandGrid').addEventListener('click', e => {
        const b = e.target.closest('[data-mapact]'); if (!b) return;
        const z = +b.dataset.z;
        if (b.dataset.mapact === 'play') {
          if (G.state.zone !== z || G.Battle.mode !== 'normal') G.Game.travel(z);
          if (!G.state.team.some(x => x != null)) G.Game.autoTeam();
          this.setTab('battle');
        } else { G.state.rollIsland = z; this.setTab('roll'); }
      });
      $('islandGrid').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) this.onContentClick(e); });
      $('diffPick').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) this.onContentClick(e); });
      $('tabContent').addEventListener('click', e => {
        const tt = e.target.closest('[data-teamtoggle]');
        if (tt) {
          e.stopPropagation(); const uid = +tt.dataset.teamtoggle, g = G.Game;
          if (g.inTeam(uid)) g.removeFromTeam(uid);
          else if (!g.addToTeam(uid)) return;
          G.Sfx.tick(); this.renderKeepScroll ? this.renderKeepScroll() : this.render(); return;
        }
        const rm = e.target.closest('[data-rmteam]'); if (rm) { e.stopPropagation(); G.Game.removeFromTeam(+rm.dataset.rmteam); this.render(); return; }
        const a2 = e.target.closest('[data-act2]'); if (a2 && a2.dataset.act2 === 'autoteam') { const n = G.Game.autoTeam(true); this.toast('⚡ Equipe montada com seus ' + n + ' maiores DPS!', '#7df9ff'); this.render(); return; }
        const op = e.target.closest('[data-open]'); if (op) { this.openUnit(+op.dataset.uid); }
      }, true);
      G.bus.on('team', () => { this.renderTeamBar(); if (this.tab === 'inv') this.scheduleRender(); });
      this.initTips();
    }
  });
})();
