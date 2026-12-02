/* Rolagem (RNG): sorte, piedade, animação de cartas e efeitos especiais */
window.G = window.G || {};

/* ---------- Partículas em tela cheia ---------- */
G.FX = {
  parts: [], running: false,
  init() {
    this.c = document.getElementById('fx'); this.ctx = this.c.getContext('2d');
    const rs = () => { this.c.width = innerWidth; this.c.height = innerHeight; };
    rs(); addEventListener('resize', rs);
  },
  burst(x, y, colors, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (power || 8) * (0.3 + Math.random());
      this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 0, max: G.rand(0.8, 1.8),
        color: colors === 'rainbow' ? 'hsl(' + (Math.random() * 360 | 0) + ',100%,62%)' : G.pick(colors),
        s: G.rand(3, 8), rot: Math.random() * 6, star: Math.random() < 0.4 });
    }
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); }
  },
  loop(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    const ctx = this.ctx; ctx.clearRect(0, 0, this.c.width, this.c.height);
    for (const p of this.parts) {
      p.life += dt; p.x += p.vx * dt * 60; p.y += p.vy * dt * 60; p.vy += 0.18 * dt * 60; p.vx *= 0.99; p.rot += dt * 5;
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.star) G.drawStar(ctx, 0, 0, p.s, p.color);
      else { ctx.fillStyle = p.color; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    this.parts = this.parts.filter(p => p.life < p.max);
    if (this.parts.length) requestAnimationFrame(tt => this.loop(tt));
    else { this.running = false; ctx.clearRect(0, 0, this.c.width, this.c.height); }
  }
};

G.Roll = {
  busy: false,

  chances(luck) {
    const w = G.RARITIES.map((r, i) => i === 0 ? r.chance : i === 1 ? r.chance * Math.sqrt(luck) : r.chance * luck);
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map(x => x / sum * 100);
  },
  pickRarity(luck) {
    const ch = this.chances(luck == null ? G.Game.luck() : luck);
    let r = Math.random() * 100;
    for (let i = ch.length - 1; i >= 0; i--) { if (r < ch[i]) return i; r -= ch[i]; }
    return 0;
  },
  /* Cada ilha só dá personagens do seu anime */
  pool(island, r) {
    const z = G.ZONES[island == null ? G.state.rollIsland : island] || G.ZONES[0];
    let l = z.units.filter(u => u.rarity === r && !u.secret);
    for (let k = r; !l.length && k >= 0; k--) l = z.units.filter(u => u.rarity === k && !u.secret);
    return l;
  },
  pickDef(r) { return G.pick(this.pool(null, r)); },
  featured() { return []; },
  SHINY_CHANCE: 0.02,

  canRoll() {
    const s = G.state;
    return s.units.length < G.INV_MAX && (s.freeRolls > 0 || s.gold >= G.Game.rollCost());
  },

  async roll(auto) {
    if (this.busy) return false;
    const s = G.state;
    if (s.units.length >= G.INV_MAX && auto) G.Game.sellSpareCommons(); // abre espaço vendendo Comuns repetidas
    if (s.units.length >= G.INV_MAX) {
      if (!auto) { G.UI.toast('🎒 Inventário cheio! Venda unidades (ou ative a venda automática).', '#ff4d6d'); G.Sfx.error(); }
      else { s.settings.autoRoll = false; G.UI.toast('Rolagem automática pausada: inventário cheio.', '#ff4d6d'); G.bus.emit('settings'); }
      return false;
    }
    const free = s.freeRolls > 0, cost = G.Game.rollCost();
    if (!free && s.gold < cost) {
      if (!auto) { G.UI.toast('💰 Ouro insuficiente para rolar (' + G.fmt(cost) + ').', '#ff4d6d'); G.Sfx.error(); }
      return false;
    }
    if (free) s.freeRolls--; else G.Game.spend(cost);
    const res = this.core(0);
    const { r, def, shiny, isNew, pityHit } = res;
    let unit = res.unit, sold = res.sold;
    if (auto) this.checkAutoStop(res);
    // a unidade só aparece no inventário depois que o resultado é revelado (evita spoiler atrás da roleta)
    this.pendingUid = unit ? unit.uid : null;
    G.bus.emit('roll');

    this.busy = true;
    try {
      // até o nível 20, Épicos e acima sempre mostram a animação
      const skip = auto || (s.settings.skipAnim && (r < 3 || G.Progress.unlocked('skipEpic')));
      this.lastShiny = shiny;
      if (shiny) setTimeout(() => G.UI.toast('✨ <b>BRILHANTE!</b> ' + G.esc(def.name) + ' brilhante (+15% de dano).', '#fff6a0', 4000), skip ? 0 : G.Game.rollTime() * 1000 + 600);
      if (!skip) await this.animate(def, isNew, sold, pityHit);
      else {
        this.pendingUid = null; G.bus.emit('inv');
        G.UI.rollToast(def, isNew, sold);
        if (r >= 4 || (pityHit && !auto)) await this.showResult(def, isNew, sold, pityHit, auto, true);
        else if (r >= 3) this.effects(r, innerWidth / 2, innerHeight / 2);
        else G.Sfx.reveal(r);
      }
    } finally { this.busy = false; this.pendingUid = null; G.bus.emit('inv'); }
    G.bus.emit('rollDone');
    return true;
  },

  /* Sorteio de uma unidade (sem animação). minR força raridade mínima (rolar x10). */
  core(minR) {
    const s = G.state;
    let r = this.pickRarity();
    if (s.totalRolls === 0 && r < 1) r = 1; // primeira rolagem: pelo menos Incomum
    if (minR && r < minR) r = minR;
    const ri = s.rollIsland || 0;
    s.pityI[ri] = (s.pityI[ri] || 0) + 1; s.pityLI[ri] = (s.pityLI[ri] || 0) + 1;
    s.pity = s.pityI[ri]; s.pityL = s.pityLI[ri];
    let pityHit = false;
    if (r < 4 && s.pityL >= G.PITY_LEG) { r = 4; pityHit = 'L'; }
    if (r < 3 && s.pity >= G.Game.pityMax()) { r = 3; pityHit = true; }
    if (r >= 3) s.pity = s.pityI[ri] = 0;
    if (r >= 4) s.pityL = s.pityLI[ri] = 0;
    s.totalRolls++; s.stats.rolls++;
    const Zr = G.ZONES[ri], secret = Zr.secret && Math.random() < G.SECRET.chance * Math.sqrt(G.Game.luck());
    if (secret) r = 5;
    const def = secret ? Zr.secret : this.pickDef(r);
    const shiny = Math.random() < this.SHINY_CHANCE;
    const isNew = !s.discovered[def.id];
    s.discovered[def.id] = true;
    G.Progress.onRoll(def, isNew);
    let unit = null, sold = 0;
    const ev = G.Events.now(), variant = ev.active && Math.random() < G.EVENT.rollChance ? ev.variant : null;
    if (!isNew && !shiny && !variant && s.settings.autoSell[r]) {
      sold = G.Game.sellValue({ defId: def.id, evo: 0 });
      G.Game.addGold(sold, true);
      s.essence += G.Progress.sellEssence({ defId: def.id, evo: 0 });
    } else {
      unit = G.Game.addUnit(def.id, shiny);
      if (variant) { unit.variant = variant; const V = G.VARIANTS[variant]; setTimeout(() => G.UI.toast(V.icon + ' <b>' + G.esc(G.unitName(unit)) + '</b>! (evento ' + V.name + ')', V.color, 4000), 300); }
      if (s.team.indexOf(null) >= 0) G.Game.addToTeam(unit.uid, true);   // entra na equipe se houver vaga
    }
    s.rollHistory = s.rollHistory || [];
    s.rollHistory.unshift({ id: def.id, r, t: Date.now(), shiny: shiny ? 1 : 0, isNew: isNew ? 1 : 0, v: variant || undefined });
    if (s.rollHistory.length > 50) s.rollHistory.length = 50;
    return { r, def, shiny, isNew, pityHit, unit, sold };
  },
  /* Filtros da rolagem automática */
  checkAutoStop(res) {
    const s = G.state, f = s.settings.autoStop || {};
    let why = null;
    if (f.leg && res.r >= 4) why = 'saiu um ' + G.RARITIES[res.r].name;
    else if (f.isNew && res.isNew) why = 'personagem novo';
    else if (f.shiny && res.shiny) why = 'brilhante';
    if (why && s.settings.autoRoll) { s.settings.autoRoll = false; G.UI.toast('🤖 Rolagem automática parou: ' + why + '!', '#ffd23d', 4000); G.bus.emit('settings'); }
  },
  /* 5.1 Rolar x10: preço de 9, pelo menos um Raro garantido */
  async roll10() {
    if (this.busy) return;
    if (!G.Game.rebUnlocked('x10')) { G.UI.toast('🎲 Rolar x10 libera com ' + G.REB_UNLOCKS.x10.reb + ' renascimento.', '#ff9b2f'); G.Sfx.error(); return; }
    const s = G.state, cost = G.Game.rollCost() * 9;
    if (s.units.length > G.INV_MAX - 10) { G.UI.toast('🎒 Precisa de 10 espaços livres no inventário.', '#ff4d6d'); G.Sfx.error(); return; }
    if (s.gold < cost) { G.UI.toast('💰 Rolar x10 custa ' + G.fmt(cost) + '.', '#ff4d6d'); G.Sfx.error(); return; }
    G.Game.spend(cost);
    this.busy = true;
    const results = [];
    for (let i = 0; i < 10; i++) results.push(this.core(i === 9 && !results.some(x => x.r >= 2) ? 2 : 0));
    const pend = results.filter(x => x.unit).map(x => x.unit.uid);
    this.pendingUids = pend;
    G.bus.emit('roll');
    try { await this.showMulti(results); }
    finally { this.busy = false; this.pendingUids = null; G.bus.emit('inv'); }
    G.bus.emit('rollDone');
  },
  showMulti(results) {
    return new Promise(resolve => {
      const ov = document.getElementById('rollOverlay');
      const best = Math.max(...results.map(x => x.r));
      ov.innerHTML = '<div class="multi-stage"><div class="roll-title">ROLAR x10</div><div class="multi-grid">' +
        results.map((x, i) => '<div class="rcard r' + x.r + ' flip" style="animation-delay:' + (i * 0.12) + 's">' +
          (x.isNew ? '<i class="newtag">NOVO</i>' : '') + (x.shiny ? '<i class="shinytag">✨</i>' : '') +
          '<img src="' + G.getUnitImg(x.def.id, 0) + '" alt=""><span>' + G.esc(x.def.name) + '</span></div>').join('') +
        '</div><button class="btn big rr-ok">Continuar</button></div>';
      ov.classList.remove('hidden');
      results.forEach((x, i) => setTimeout(() => G.Sfx.tick(), i * 120));
      setTimeout(() => this.effects(best, innerWidth / 2, innerHeight / 2), 1300);
      ov.querySelector('.rr-ok').onclick = () => { ov.classList.add('hidden'); ov.innerHTML = ''; resolve(); };
    });
  },

  effects(r, x, y) {
    const rar = G.RARITIES[r];
    G.Sfx.reveal(r);
    const flash = document.getElementById('flash');
    if (r >= 2 && !G.reducedMotion()) {
      flash.style.background = r === 5 ? 'linear-gradient(90deg,#ff4d6d,#ffb13d,#fff35c,#4dff88,#4dc9ff,#9b5cff)' : rar.color;
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      if (r === 5) setTimeout(() => { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }, 450);
    }
    if (r >= 3) {
      if (!G.reducedMotion()) { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
      G.FX.burst(x, y, r === 5 ? 'rainbow' : [rar.color, '#ffffff', G.shade(rar.color, 0.4)], 40 + r * 25, 6 + r * 2);
      if (r >= 4) setTimeout(() => G.FX.burst(x, y, r === 5 ? 'rainbow' : [rar.color, '#fff8c4'], 60, 12), 300);
    }
  },

  cardHTML(def, extra) {
    return '<div class="rcard r' + def.rarity + ' ' + (extra || '') + '"><img src="' + G.getUnitImg(def.id, 0) + '" alt=""><span>' + G.esc(def.name) + '</span></div>';
  },

  animate(def, isNew, sold, pityHit) {
    return new Promise(resolve => {
      const ov = document.getElementById('rollOverlay');
      const N = 46, FINAL = 40;
      const cards = [];
      for (let i = 0; i < N; i++) {
        if (i === FINAL) { cards.push(def); continue; }
        let r = this.pickRarity(G.Game.luck() * 1.5);
        cards.push(this.pickDef(r));
      }
      ov.innerHTML = '<div class="roll-stage"><div class="roll-title">Rolando...</div>' +
        '<div class="roll-window"><div class="roll-strip">' + cards.map(c => this.cardHTML(c)).join('') + '</div><div class="roll-marker"></div></div>' +
        '<button class="btn ghost roll-skip">Pular ▶▶</button></div>';
      ov.classList.remove('hidden');
      const win = ov.querySelector('.roll-window'), strip = ov.querySelector('.roll-strip');
      const ww = win.clientWidth;
      const CW = strip.children[0].offsetWidth + 8;
      const target = -(FINAL * CW + CW / 2 - ww / 2) + G.rand(-35, 35);
      const D = G.Game.rollTime() * 1000 * (def.rarity <= 1 ? 0.6 : 1); // Comum e Incomum giram mais rápido
      const t0 = performance.now();
      let lastIdx = -1, done = false;
      const ease = p => 1 - Math.pow(1 - p, 4);
      const finish = () => {
        if (done) return; done = true;
        strip.style.transform = 'translateX(' + (-(FINAL * CW + CW / 2 - ww / 2)) + 'px)';
        strip.children[FINAL].classList.add('win');
        setTimeout(() => this.showResult(def, isNew, sold, pityHit, false, false).then(resolve), 380);
      };
      ov.querySelector('.roll-skip').onclick = finish;
      const step = now => {
        if (done) return;
        const p = Math.min(1, (now - t0) / D);
        const x = target * ease(p);
        strip.style.transform = 'translateX(' + x + 'px)';
        const idx = Math.floor((-x + ww / 2) / CW);
        if (idx !== lastIdx) { lastIdx = idx; G.Sfx.tick(); }
        if (p < 1) requestAnimationFrame(step); else finish();
      };
      requestAnimationFrame(step);
    });
  },

  showResult(def, isNew, sold, pityHit, auto, fresh) {
    return new Promise(resolve => {
      const ov = document.getElementById('rollOverlay');
      const rar = G.RARITIES[def.rarity];
      const st = G.unitStats({ defId: def.id, evo: 0 });
      const box = document.createElement('div');
      box.className = 'roll-result r' + def.rarity + (def.secret ? ' secret' : '');
      box.innerHTML =
        '<div class="rr-rays"></div>' +
        (def.secret ? '<div class="rr-rarity rr-secret">❓ SECRETO ❓</div>' : '<div class="rr-rarity" style="color:' + rar.color + '">' + rar.name.toUpperCase() + '</div>') +
        (isNew ? '<div class="rr-new">NOVO!</div>' : '') +
        (pityHit ? '<div class="rr-pity">✨ Piedade ativada!</div>' : '') +
        '<img class="rr-img" src="' + G.getUnitImg(def.id, 0) + '" alt="">' +
        '<div class="rr-name">' + G.esc(def.name) + '</div>' +
        '<div class="rr-anime">Inspirado em ' + G.esc(def.anime) + '</div>' +
        '<div class="rr-stats">' + G.ATTACK_TYPES[def.type].icon + ' ' + G.ATTACK_TYPES[def.type].name +
        ' · ⚔ ' + G.fmt(st.dmg) + ' · ⚡ ' + def.spd.toFixed(1) + '/s · 🎯 ' + Math.round(st.range) + '</div>' +
        '<div class="rr-skill">' + G.UI.skillText(def) + '</div>' +
        (sold ? '<div class="rr-sold">Vendida automaticamente por 💰' + G.fmt(sold) + '</div>' : '') +
        '<button class="btn big rr-ok">Continuar</button>';
      if (fresh) ov.innerHTML = '';
      const stage = ov.querySelector('.roll-stage');
      if (stage) stage.remove();
      ov.appendChild(box);
      ov.classList.remove('hidden');
      const rect = box.getBoundingClientRect();
      this.effects(def.rarity, rect.left + rect.width / 2, rect.top + rect.height / 2.6);
      let closed = false;
      const close = () => {
        if (closed) return; closed = true;
        ov.classList.add('hidden'); ov.innerHTML = '';
        resolve();
      };
      box.querySelector('.rr-ok').onclick = close;
      if (auto) setTimeout(close, 2600);
    });
  }
};
