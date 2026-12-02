/* Batalha (núcleo): mapa, caminho, espaços, ondas, modos (desafio/raid) e laço de atualização.
   Os outros pedaços do G.Battle ficam em enemies.js, attacks.js, ults.js e render.js. */
window.G = window.G || {};

(function () {
  const W = 960, H = 540;
  const PATHS = [
    [[-40, 110], [260, 110], [260, 420], [560, 420], [560, 140], [800, 140], [800, 440], [1000, 440]],
    [[-40, 270], [180, 270], [180, 90], [460, 90], [460, 450], [740, 450], [740, 200], [1000, 200]],
    [[-40, 450], [220, 450], [220, 110], [480, 110], [480, 340], [720, 340], [720, 90], [1000, 90]],
    [[470, -40], [470, 120], [150, 120], [150, 420], [800, 420], [800, 170], [1000, 170]],
    [[-40, 90], [820, 90], [820, 260], [140, 260], [140, 440], [1000, 440]],
    [[-40, 300], [200, 300], [200, 100], [420, 100], [420, 440], [640, 440], [640, 200], [860, 200], [860, 450], [1000, 450]]
  ];
  const MAX_LIVES = 20;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const B = G.Battle = {
    W, H, enemies: [], projs: [], waves: [], fx: [], floaters: [], ambient: [], slots: [], slotRt: [],
    domains: [], tornados: [], delayed: [], eprojs: [], dying: [], time: 0, phase: 'idle', spawnQ: [], spawnT: 0, interT: 0, banner: null,
    lives: MAX_LIVES, mouse: null, hoverSlot: -1, dirty: true, scale: 1, shake: 0, eid: 1,
    timeStop: 0, cutin: null, cutinCd: 0, fury: 0, combo: 0, comboT: 0,

    init(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
      if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas);
      canvas.addEventListener('pointerdown', e => { G.Sfx.unlock(); this.handleTap(this.toLogical(e)); e.preventDefault(); });
      canvas.addEventListener('pointermove', e => { this.mouse = this.toLogical(e); this.hoverSlot = this.slotAt(this.mouse.x, this.mouse.y); });
      canvas.addEventListener('pointerleave', () => { this.mouse = null; this.hoverSlot = -1; });
      G.bus.on('inv', () => { this.dirty = true; });
      this.setZone(G.state.zone);
    },
    resize() {
      const r = this.canvas.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      this.scale = this.canvas.width / W;
      this.uiScale = Math.min(2.2, Math.max(1, 700 / r.width));   // textos do mapa maiores em tela pequena
    },
    toLogical(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    },
    clientPos(x, y) {
      const r = this.canvas.getBoundingClientRect();
      return { x: r.left + x / W * r.width, y: r.top + y / H * r.height };
    },

    /* ---------- Caminho ---------- */
    setZone(z, keepMatch) {
      if (!keepMatch && this.zone !== undefined) G.Game.newMatch();
      this.zone = z;
      if (G.Music) G.Music.setZone(z);
      const cyc = Math.floor(z / PATHS.length) % 3, mx = cyc === 1, my = cyc === 2;
      this.pts = PATHS[z % PATHS.length].map(p => ({ x: mx ? W - p[0] : p[0], y: my ? H - p[1] : p[1] }));
      this.segs = []; let acc = 0;
      for (let i = 0; i < this.pts.length - 1; i++) {
        const a = this.pts[i], b = this.pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
        this.segs.push({ a, b, len, start: acc }); acc += len;
      }
      this.pathLen = acc;
      this.computeSlots();
      this.bg = this.renderBackground(z);
      this.meterShow = null;
      this.clearField();
      this.lives = MAX_LIVES; this.phase = 'idle'; this.banner = null;
      this.ambient = [];
      for (let i = 0; i < 40; i++) this.ambient.push(this.newAmbient(true));
      this.dirty = true;
      this.prepareNext();
    },
    clearField() {
      this.enemies = []; this.projs = []; this.waves = []; this.fx = []; this.floaters = []; this.spawnQ = [];
      this.domains = []; this.tornados = []; this.delayed = []; this.eprojs = []; this.dying = []; this.boss = null; this.timeStop = 0; this.cutin = null; this.rallyT = 0;
    },
    posAt(d) {
      d = Math.max(0, Math.min(this.pathLen, d));
      for (const s of this.segs) {
        if (d <= s.start + s.len) {
          const t = (d - s.start) / s.len;
          return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
        }
      }
      const l = this.pts[this.pts.length - 1]; return { x: l.x, y: l.y };
    },
    normalAt(d) {
      for (const s of this.segs) if (d <= s.start + s.len) { const dx = (s.b.x - s.a.x) / s.len, dy = (s.b.y - s.a.y) / s.len; return { x: -dy, y: dx }; }
      return { x: 0, y: 1 };
    },
    distToPath(x, y) {
      let best = 1e9;
      for (const s of this.segs) best = Math.min(best, this.segDist(x, y, s.a.x, s.a.y, s.b.x, s.b.y));
      return best;
    },
    segDist(x, y, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
      let t = ((x - x1) * dx + (y - y1) * dy) / l2; t = Math.max(0, Math.min(1, t));
      return Math.hypot(x - (x1 + dx * t), y - (y1 + dy * t));
    },
    computeSlots() {
      const slots = [], N = 10, L = this.pathLen;
      const ok = (x, y) => x >= 38 && x <= W - 38 && y >= 40 && y <= H - 34 && this.distToPath(x, y) >= 54 &&
        !slots.some(s => Math.hypot(s.x - x, s.y - y) < 74);
      for (let i = 0; i < N; i++) {
        const base = L * (0.07 + 0.86 * i / (N - 1));
        let found = null;
        for (let k = 0; k < 60 && !found; k++) {
          const dd = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 10;
          if (dd < 0 || dd > L) continue;
          const p = this.posAt(dd), n = this.normalAt(dd);
          for (const side of (i % 2 ? [1, -1] : [-1, 1])) {
            const x = p.x + n.x * side * 64, y = p.y + n.y * side * 64;
            if (ok(x, y)) { found = { x, y }; break; }
          }
        }
        if (!found) {
          for (let y = 60; y < H - 40 && !found; y += 20)
            for (let x = 60; x < W - 60 && !found; x += 20)
              if (ok(x, y) && this.distToPath(x, y) < 110) found = { x, y };
        }
        slots.push(found || { x: 60 + i * 80, y: H - 40 });
      }
      this.slots = slots;
      this.slotRt = slots.map(() => ({ cd: 0, anim: 0, stun: 0, stats: null, uid: null, count: 0, cloneT: 0 }));
    },
    slotAt(x, y) {
      // área de toque maior no celular (o mapa fica pequeno)
      const r = this.canvas.getBoundingClientRect(), rad = r.width && r.width < 600 ? 60 : 42;
      let best = -1, bd = rad;
      for (let i = 0; i < this.slots.length; i++) { const d = Math.hypot(this.slots[i].x - x, this.slots[i].y - y); if (d < bd) { bd = d; best = i; } }
      return best;
    },
    /* espaço livre (e liberado) mais perto do toque */
    nearestFreeSlot(p, maxD) {
      const s = G.state, n = G.Game.slotCount(); let best = -1, bd = maxD || 9999;
      for (let i = 0; i < n; i++) { if (s.placed[i] != null) continue; const d = Math.hypot(this.slots[i].x - p.x, this.slots[i].y - p.y); if (d < bd) { bd = d; best = i; } }
      return best;
    },
    slotAtClient(cx, cy) {
      const r = this.canvas.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return -1;
      const p = { x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H };
      const si = this.slotAt(p.x, p.y);
      return si >= 0 && si < G.Game.slotCount() ? si : this.nearestFreeSlot(p, 160);
    },

    /* ---------- Ondas ---------- */
    waveParams(z, w) {
      const D = this.mode === 'normal' ? G.DIFFS[G.state.diff || 0] : G.DIFFS[0];
      return {
        hp: G.ISLAND.hpBase * Math.pow(G.ISLAND.hpGrowth, z) * Math.pow(G.ISLAND.hpWave, w - 1) * D.hp,
        gold: 3 * Math.pow(G.ISLAND.goldGrowth, z) * D.gold * (w <= 20 ? Math.pow(G.GOLD_GROWTH.normal, w - 1) : Math.pow(G.GOLD_GROWTH.normal, 19) * Math.pow(G.GOLD_GROWTH.infinite, w - 20)),
        count: Math.min(22, 6 + Math.floor(w * 0.6)),
        speed: (42 + Math.min(z, 8) * 3 + Math.min(18, w * 0.5)) * D.spd
      };
    },
    mode: 'normal', md: null,
    wave() { return this.mode === 'normal' ? G.state.zoneWave[this.zone] : this.md.wave; },
    /* ---------- 4.10 Desafio diário e 4.11 Chefão semanal ---------- */
    dayNum() { return Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000); },
    weekKey() { return Math.floor(this.dayNum() / 7); },
    todayChallenge() {
      const d = this.dayNum(), rule = G.CHALLENGE_RULES[d % G.CHALLENGE_RULES.length];
      return { rule, zone: d % (G.state.maxZone + 1) };
    },
    raidInfo() { const w = this.weekKey(), z = w % G.ZONES.length; return { week: w, zone: z, boss: G.ZONES[z].boss }; },
    startMode(kind) {
      if (kind === 'challenge') {
        const c = this.todayChallenge();
        this.setZone(c.zone);
        this.mode = 'challenge'; this.md = { wave: 1, rule: c.rule.id, ruleText: c.rule.text, target: G.CHALLENGE_WAVES };
      } else {
        const r = this.raidInfo();
        this.setZone(r.zone);
        this.mode = 'raid'; this.md = { wave: 10, t: G.RAID_TIME, dmg: 0, week: r.week };
      }
      this.prepareNext();
      this.dirty = true;
      G.bus.emit('zone');
    },
    exitMode() { this.mode = 'normal'; this.md = null; this.setZone(G.state.zone); G.bus.emit('zone'); },
    modeWaveCleared(w) {
      if (this.mode === 'challenge') {
        if (w >= this.md.target) {
          const s = G.state, z = this.zone; s.challengeDay = this.dayNum();
          const txt = G.Game.giveReward({ shards: 5 + z, essence: 200 * (z + 1), xp: 300 * (z + 1) });
          G.UI.modal({ title: '🗓️ Desafio diário concluído!', html: '<p>Regra de hoje: <b>' + this.md.ruleText + '</b></p><p>Recompensa: <b>' + txt + '</b></p>', buttons: [{ text: 'Voltar', cls: 'big' }] });
          G.Sfx.win(); this.exitMode(); return;
        }
        this.md.wave = w + 1;
      }
      this.phase = 'inter'; this.interT = 2.5; this.showMeter(); this.prepareNext(); G.bus.emit('wave');
    },
    modeFailed() {
      if (this.mode === 'raid') { this.endRaid(); return; }
      const was = this.mode;
      this.exitMode();
      if (was === 'challenge') G.UI.modal({ title: '🗓️ Desafio falhou', html: '<p>Você pode tentar de novo hoje. Dica: a regra de hoje muda o que funciona!</p>', buttons: [{ text: 'OK' }] });
    },
    endRaid() {
      const s = G.state, md = this.md, dmg = md.dmg;
      s.raid = s.raid || { week: -1, best: 0, rewarded: -1 };
      const record = dmg > (s.raid.best || 0);
      if (record) s.raid.best = dmg;
      let txt = 'Recompensa da semana já coletada (o recorde conta).';
      if (s.raid.rewarded !== md.week) {
        s.raid.rewarded = md.week;
        const shards = Math.max(1, Math.floor(2 * Math.log10(dmg + 1)));
        txt = G.Game.giveReward({ shards, essence: Math.floor(Math.pow(dmg, 0.35)), xp: shards * 60 });
      }
      G.UI.modal({ title: '🐉 Chefão semanal', html: '<p>Dano total em ' + G.RAID_TIME / 60 + ' min: <b>' + G.fmt(dmg) + '</b>' + (record ? ' 🏆 <b>novo recorde!</b>' : '') + '</p><p>Recorde: ' + G.fmt(s.raid.best) + '</p><p>' + txt + '</p>', buttons: [{ text: 'Voltar', cls: 'big' }] });
      G.Sfx.win();
      this.exitMode();
    },

    /* ---------- Auto-jogar: escolhe espaços que cobrem mais caminho ---------- */
    coverage(si, range) {
      const key = si + ':' + Math.round(range / 10); this._cov = this._cov || {};
      if (this._cov[key] != null) return this._cov[key];
      const sp = this.slots[si]; let n = 0;
      for (let d = 0; d < this.pathLen; d += 15) { const p = this.posAt(d); if (Math.hypot(p.x - sp.x, p.y - sp.y) <= range) n++; }
      return (this._cov[key] = n);
    },
    bestSlotFor(u) {
      const s = G.state, n = G.Game.slotCount(), st = G.unitStats(u), sup = G.UNITS[u.defId].role === 'support';
      let best = -1, bv = -1;
      for (let i = 0; i < n; i++) {
        if (s.placed[i] != null) continue;
        let v = this.coverage(i, st.range);
        if (sup) v = this.slots.reduce((a, sp, j) => a + (s.placed[j] != null && Math.hypot(sp.x - this.slots[i].x, sp.y - this.slots[i].y) < st.range + 20 ? 10 : 0), 0) + v * 0.1;
        if (v > bv) { bv = v; best = i; }
      }
      return best;
    },
    /* Escalar Top DPS (1 clique): coloca quem cabe, troca o mais fraco por alguém bem mais forte
       e depois usa até metade do ouro melhorando quem tem mais DPS. Devolve o que foi feito. */
    autoPlayStep() {
      const s = G.state, g = G.Game, n = g.slotCount(), dps = u => G.unitStats(u).dps;
      const res = { placed: 0, swapped: 0, upgraded: 0, noSlot: 0 };
      const team = g.teamUnits().filter(Boolean);
      const waiting = () => team.filter(u => s.placed.indexOf(u.uid) < 0)
        .sort((a, b) => (G.UNITS[b.defId].role === 'farm') - (G.UNITS[a.defId].role === 'farm') || dps(b) - dps(a));
      // 1) coloca nos espaços livres
      for (const u of waiting()) {
        const si = this.bestSlotFor(u);
        if (si < 0) { res.noSlot++; continue; }
        if (g.placeUnit(u.uid, si)) res.placed++;
      }
      // 2) sem espaço: troca o mais fraco em campo por quem tem DPS bem maior
      for (let k = 0; k < g.teamSize(); k++) {
        const cand = waiting().filter(u => !G.UNITS[u.defId].role)[0]; if (!cand) break;
        const weak = s.placed.slice(0, n).map((uid, i) => ({ i, u: uid != null ? g.unitByUid(uid) : null })).filter(o => o.u && !G.UNITS[o.u.defId].role)
          .sort((a, b) => dps(a.u) - dps(b.u))[0];
        if (!weak || dps(cand) <= dps(weak.u) * 1.3) break;
        g.unplace(weak.u.uid); if (g.placeUnit(cand.uid, weak.i)) { res.swapped++; res.noSlot = Math.max(0, res.noSlot - 1); } else break;
      }
      // 3) melhora quem tem mais DPS, gastando no máximo metade do ouro (o resto fica para rolar)
      const budget = s.gold / 2; let spent = 0;
      for (let k = 0; k < 60; k++) {
        const opt = s.placed.slice(0, n).map((uid, i) => ({ i, u: uid != null ? g.unitByUid(uid) : null }))
          .filter(o => o.u && (s.slotLvl[o.i] || 0) < G.MAX_SLOT_LVL && spent + g.slotUpgradeCost(o.i) <= budget)
          .sort((a, b) => dps(b.u) - dps(a.u))[0];
        if (!opt) break;
        const c = g.slotUpgradeCost(opt.i);
        if (g.upgradeSlot(opt.i, true)) { res.upgraded++; spent += c; } else break;
      }
      return res;
    },
    dropIn(si) { const rt = this.slotRt[si]; if (rt) { rt.dropT = 0.45; } },
    victory(z, stars, first) {
      const s = G.state;
      G.Sfx.win(); this.burstAt(W / 2, H / 2, ['#ffd23d', '#ffffff', '#ff5fa8'], 120);
      if (s.autoPlay && !first) { this.showBanner('VITÓRIA! ' + '⭐'.repeat(stars), 'Continuando no modo infinito', '#ffd23d', 2.5); return; }
      G.paused = true;
      const next = z < G.ZONES.length - 1 ? G.ZONES[z + 1] : null;
      G.UI.modal({ title: '🏆 VITÓRIA em ' + G.esc(G.ZONES[z].name) + '!', dismiss: false,
        html: '<div class="victory"><div class="vstars">' + [1, 2, 3].map(k => '<span class="' + (k <= stars ? 'on' : '') + '">★</span>').join('') + '</div>' +
          '<p>' + (stars === 3 ? 'Perfeito! Nenhuma vida perdida.' : stars === 2 ? 'Muito bem! Perdeu poucas vidas.' : 'Vitória apertada! Tente com menos vidas perdidas para 3 estrelas.') + '</p>' +
          (next && z === s.maxZone ? (next.reb > s.prestige ? '<p>🌅 <b>' + next.icon + ' ' + G.esc(next.name) + '</b> precisa de ' + next.reb + ' renascimento(s).</p>'
            : '<p>🔓 Próxima: <b>' + next.icon + ' ' + G.esc(next.name) + '</b> · 💰 ' + G.fmt(next.unlock) + (s.gold >= next.unlock ? '' : ' (faltam ' + G.fmt(next.unlock - s.gold) + ')') + '. Seus personagens vão junto.</p>') : '') + '</div>',
        buttons: [{ text: '♾️ Continuar aqui (infinito)', onClick: () => { G.paused = false; } }].concat(
          next && z === s.maxZone && next.reb <= s.prestige && s.gold >= next.unlock ? [{ text: '🔓 Ir para ' + G.esc(next.name) + '!', cls: 'primary big', onClick: () => { G.paused = false; s.announced = s.announced || {}; s.announced[z + 1] = 2; G.Game.unlockZone(z + 1); } }]
          : next && z < s.maxZone ? [{ text: '➡ Ir para ' + G.esc(next.name), cls: 'primary', onClick: () => { G.paused = false; G.Game.travel(z + 1); } }]
          : [{ text: '🗺️ Ver mapa', cls: 'primary', onClick: () => { G.paused = false; G.UI.setTab('map'); } }]) });
    },

    /* Monta a fila de uma onda sem efeitos colaterais (usada também na prévia) */
    buildWave(z, w) {
      const p = this.waveParams(z, w), Z = G.ZONES[z], q = [];
      if (this.mode === 'raid') return [{ boss: true, raid: true, hp: Infinity, gold: p.gold * 5, speed: 16, def: this.raidInfo().boss, r: 42 }];
      if (this.mode === 'challenge' && this.md && this.md.rule === 'fast') { const qq = this.buildWaveBase(z, w); qq.forEach(x => { x.speed *= 2; }); return qq; }
      return this.buildWaveBase(z, w);
    },
    buildWaveBase(z, w) {
      const p = this.waveParams(z, w), Z = G.ZONES[z], q = [];
      const pickMod = () => {
        if (w < 4) return null;
        const r = Math.random() * (1 - (this.mode === 'normal' ? G.DIFFS[G.state.diff || 0].mods : 0)), pool = [];
        pool.push(['armor', Math.min(0.3, 0.1 + w * 0.008)]);
        if (w >= 6 && (z >= 1 || w >= 12)) pool.push(['split', 0.08]);
        if (w >= 7) pool.push(['shield', Math.min(0.25, 0.06 + w * 0.006)]);
        if (w >= 9) pool.push(['camo', 0.1]);
        if (w >= 12) pool.push(['healer', 0.06]);
        let acc = 0; for (const [m, c] of pool) { acc += c; if (r < acc) return m; }
        const P = G.ZONES[z].pow;   // poder típico dos inimigos deste anime
        if (P && P.mod && Math.random() < 0.18 + w * 0.006) return P.mod;
        return null;
      };
      if (w % 10 === 0) {
        const bdef = Z.bossSeq ? Z.bossSeq[(w / 10 - 1) % Z.bossSeq.length] : Z.boss;   // um chefão diferente em cada marco
        q.push({ boss: true, mod: z >= 2 ? (z % 2 ? 'shield' : 'armor') : null, hp: p.hp * (w >= 20 ? 45 : 30), gold: p.gold * 40, speed: 24 + z * 2, def: bdef, r: 34 });
        for (let i = 0; i < Math.floor(p.count / 2); i++) q.push({ hp: p.hp, gold: p.gold, speed: p.speed, def: Z.enemy, r: 15 });
        return q;
      }
      for (let i = 0; i < p.count; i++) {
        if (w >= 5 && i % 6 === 5) { q.push({ hp: p.hp * 3, gold: p.gold * 2.5, speed: p.speed * 0.6, def: Z.tank || Z.enemy, r: 19, tank: true, mod: pickMod() }); continue; }
        if (w >= 8 && i % 7 === 4) { q.push({ hp: p.hp * 0.8, gold: p.gold * 1.4, speed: p.speed * 1.2, def: Z.fast, r: 13, fly: !Z.noFly }); continue; }
        const fast = w >= 3 && i % 4 === 3;
        q.push(fast
          ? { hp: p.hp * 0.6, gold: p.gold * 1.2, speed: p.speed * 1.55, def: Z.fast, r: 13, mod: pickMod() }
          : { hp: p.hp, gold: p.gold, speed: p.speed, def: Z.enemy, r: 15, mod: pickMod() });
      }
      if (w >= 15) q.splice(Math.floor(q.length / 2), 0, { hp: p.hp * 2, gold: p.gold * 5, speed: p.speed * 0.9, def: Z.enemy, r: 17, elite: 3 });
      if (Math.random() < 0.12) q.splice(Math.floor(Math.random() * q.length), 0,
        { hp: p.hp * 2.5, gold: p.gold * 20, speed: p.speed * 1.5, def: { name: 'Baú Dourado', kind: 'chest', color: '#ffd23d' }, r: 14, golden: true });
      return q;
    },
    /* Prévia da próxima onda (o que vem, para trocar o time antes) */
    prepareNext() {
      const z = this.zone, w = this.wave();
      this.nextQ = this.buildWave(z, w); this.nextKey = z + '-' + w;
      const c = { total: this.nextQ.length };
      this.nextQ.forEach(q => { if (q.boss) c.boss = 1; if (q.mod) c[q.mod] = (c[q.mod] || 0) + 1; if (q.tank) c.tank = (c.tank || 0) + 1; if (q.fly) c.fly = (c.fly || 0) + 1; if (q.elite) c.elite = (c.elite || 0) + 1; });
      this.preview = c;
      G.bus.emit('preview');
    },
    previewText() {
      const c = this.preview; if (!c) return '';
      const L = [['boss', '👑 Chefão'], ['armor', '🛡️'], ['shield', '🔮'], ['camo', '👻'], ['healer', '💚'], ['split', '🧬'], ['tank', '🐘'], ['fly', '🦇'], ['elite', '⭐']];
      return 'Próxima onda: ' + c.total + ' inimigos ' + L.filter(([k]) => c[k]).map(([k, t]) => t + (k === 'boss' ? '' : 'x' + c[k])).join(' ');
    },
    startWave() {
      const s = G.state, z = this.zone, w = this.wave(), Z = G.ZONES[z];
      this.spawnQ = (this.nextKey === z + '-' + w && this.nextQ) ? this.nextQ : this.buildWave(z, w);
      this.nextQ = null; this.preview = null;
      if (w % 10 === 0) {
        this.showBanner('⚠ CHEFÃO ⚠', Z.boss.name, '#ff4d6d', 2.8);
        this.shake = 0.5;
        G.Sfx.boss();
      } else {
        this.showBanner('ONDA ' + w, Z.name, '#ffffff', 1.4);
        G.Sfx.wave();
      }
      this.spawnT = 0.3; this.phase = 'spawning';
      this.waveTotal = this.spawnQ.length; this.waveKilled = 0;
      this.meter = {};
      G.bus.emit('wave');
    },
    spawn(q) {
      const e = {
        id: this.eid++, d: 0, hp: q.hp, max: q.hp, speed: q.speed, gold: q.gold, def: q.def, r: q.r * ((q.def && q.def.size) || 1),
        boss: !!q.boss, golden: !!q.golden, flash: 0, wob: Math.random() * 6, skillT: 5, dashT: 0, x: 0, y: 0,
        burnT: 0, burnDps: 0, burnTick: 0, slowT: 0, freezeT: 0, healT: 2,
        tank: !!q.tank, fly: !!q.fly, elite: q.elite || 0, enraged: false, raid: !!q.raid
      };
      if (q.mod) { e[q.mod] = true; this.introduceMod(q.mod); }
      const p = this.posAt(0); e.x = p.x; e.y = p.y;
      if (e.boss) this.boss = e;
      if (e.golden) this.floater('💰 Baú Dourado!', W / 2, 120, '#ffd23d', 22, 1.6);
      this.enemies.push(e);
      return e;
    },
    waveCleared(early) {
      const s = G.state, z = this.zone, w = this.wave();
      // chamando cedo, o bônus só é pago se pelo menos metade da onda já foi derrotada
      const earned = !early || (this.waveKilled || 0) >= (this.waveTotal || 0) / 2;
      const bonus = earned ? this.waveParams(z, w).gold * 4 * G.Game.goldMult() * (early ? 1.6 : 1) : 0;
      if (bonus) { G.Game.addGold(bonus); this.floater('+' + G.fmt(bonus) + (early ? ' bônus de pressa!' : ' bônus'), W / 2, 90, '#ffd23d', 26, 1.6); }
      else this.floater('Onda chamada sem bônus (derrote metade primeiro)', W / 2, 90, '#ff9b2f', 16, 1.6);
      // unidades de ouro (farm) e suportes que curam
      this.slotRt.forEach((rt, i) => {
        if (!rt.unit) return;
        const d = G.UNITS[rt.unit.defId], sp = this.slots[i];
        if (d.role === 'farm') {
          const g = G.Game.rollCostAt(z) * (d.farm || 1) * (1 + 0.5 * (s.slotLvl[i] || 0)) * (1 + rt.unit.evo) * G.Game.goldMult() * 0.25;
          G.Game.addGold(g); this.floater('💰+' + G.fmt(g), sp.x, sp.y - 50, '#ffd23d', 16, 1.4, true);
        }
        if (d.aura && d.aura.lives) { this.lives = Math.min(MAX_LIVES, this.lives + d.aura.lives); this.floater('❤+' + d.aura.lives, sp.x, sp.y - 34, '#ff7ab8', 14, 1.2, true); }
      });
      if (this.mode !== 'normal') { G.Progress.addXp(G.ACC.xp.wave * (z + 1)); this.modeWaveCleared(w); return; }
      s.zoneBest[z] = Math.max(s.zoneBest[z], w);
      s.runBest[z] = Math.max(s.runBest[z] || 0, w * G.DIFFS[s.diff || 0].stars); // dificuldades valem mais estrelas
      G.Progress.onWave(z, w);
      this.lives = Math.min(MAX_LIVES, this.lives + 2);
      if (w % 10 === 0) this.lives = MAX_LIVES;
      if (w === G.WAVES_PER_ZONE) { // fim da fase: vitória com 1 a 3 estrelas
        const first = !s.zoneCleared[z];
        s.zoneCleared[z] = true;
        const stars = this.lives >= MAX_LIVES ? 3 : this.lives >= MAX_LIVES / 2 ? 2 : 1, key = (s.diff || 0) + ':' + z;
        s.stageStars[key] = Math.max(s.stageStars[key] || 0, stars);
        this.victory(z, stars, first);
      }
      if (!s.settings.repeat || early) s.zoneWave[z] = w + 1;
      this.phase = 'inter'; this.interT = 3;
      this.showMeter();
      this.prepareNext();
      G.bus.emit('wave');
    },
    showMeter() {
      const m = this.meter || {}; this.meter = {};
      const list = Object.keys(m).map(k => {
        if (k === 'click') return { name: '👆 Seus toques', dmg: m[k], col: '#7df9ff' };
        const u = G.Game.unitByUid(+k); if (!u) return null;
        return { name: G.UNITS[u.defId].name, dmg: m[k], col: G.RARITIES[G.UNITS[u.defId].rarity].color, defId: u.defId, evo: u.evo };
      }).filter(Boolean).sort((a, b) => b.dmg - a.dmg).slice(0, 5);
      this.lastMeter = list;
      if (list.length) this.meterShow = { list, t: 0, dur: 3.2, total: list.reduce((a, b) => a + b.dmg, 0) };
    },
    defeatSummary(w) {
      const m = this.meter || {}; this.showMeter();
      const top = (this.lastMeter || []).filter(x => x.defId != null)[0];
      const hasE = this.slotRt.some(r => r.stats && r.stats.el === 'E'), hasF = this.slotRt.some(r => r.stats && r.stats.el === 'F');
      const det = this.slotRt.some(r => r.stats && r.stats.detect);
      const tips = [];
      if (!hasE) tips.push('Faltou dano de ✨ energia contra 🛡️ Blindados.');
      if (!hasF) tips.push('Faltou dano 👊 físico contra 🔮 Barreiras.');
      if (!det) tips.push('Ninguém enxerga 👻 Furtivos: use um Raro+ ou um suporte que revela.');
      if (!tips.length) tips.push('Evolua e melhore o nível em campo das suas melhores unidades.');
      const consolation = this.waveParams(this.zone, w).gold * 3 * G.Game.goldMult();
      G.Game.addGold(consolation, true);
      G.UI.modal({ title: '💥 Defesa rompida na onda ' + w,
        html: '<p>Recompensa parcial: <b>💰 ' + G.fmt(consolation) + '</b></p>' +
          (top ? '<p>Quem mais causou dano: <b>' + G.esc(top.name) + '</b> (' + G.fmt(top.dmg) + ')</p>' : '') +
          '<p>💡 ' + tips.join('<br>💡 ') + '</p>', buttons: [{ text: 'Tentar de novo', cls: 'primary' }] });
    },
    canCallEarly() { return (this.phase === 'fighting' && !this.boss) || this.phase === 'inter'; },
    callEarly() {
      if (this.phase === 'inter') { this.interT = 0; return true; }
      if (!this.canCallEarly()) { G.UI.toast('Só dá para chamar a próxima onda depois que todos os inimigos (e o chefão) aparecerem.', '#ff9b2f'); return false; }
      this.waveCleared(true);
      this.startWave();
      G.Sfx.wave();
      return true;
    },
    introduceMod(m) {
      const s = G.state; s.seenMods = s.seenMods || {};
      if (s.seenMods[m]) return;
      s.seenMods[m] = true;
      const txt = {
        armor: '🛡️ <b>Blindado</b>: resiste a dano <b>físico</b>. Use ataques de <b>energia</b>!',
        shield: '🔮 <b>Barreira</b>: resiste a dano de <b>energia</b>. Use ataques <b>físicos</b>!',
        camo: '👻 <b>Furtivo</b>: unidades Comuns e Incomuns não enxergam. Use Raros+ ou um suporte que revela.',
        healer: '💚 <b>Curandeiro</b>: cura os inimigos por perto. Derrote-o primeiro (mire no "Mais forte")!',
        split: '🧬 <b>Divisor</b>: ao morrer, se divide em dois menores.'
      }[m];
      if (txt) G.UI.toast('Novo inimigo! ' + txt, '#ff9b2f', 6500);
    },
    defeat() {
      const s = G.state, z = this.zone, w = this.wave();
      this.clearField();
      const back = w % 10 === 0 ? 1 : 2;
      if (this.mode !== 'normal') { this.modeFailed(); return; }
      s.zoneWave[z] = Math.max(1, w - back);
      this.lives = MAX_LIVES;
      this.showBanner('DEFESA ROMPIDA!', 'Recuando para a onda ' + s.zoneWave[z] + '. Role unidades mais fortes!', '#ff4d6d', 3);
      G.Sfx.error();
      this.phase = 'inter'; this.interT = 4;
      this.defeatSummary(w);
      this.prepareNext();
      G.bus.emit('wave');
    },

    /* ---------- Dano e status ---------- */
    inRange(x, y, r) { return this.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= r + e.r * 0.5); },
    area(x, y, r, fn) { for (const e of this.inRange(x, y, r)) fn(e); },

    /* ---------- Toques, combo e Fúria ---------- */
    update(realDt) {
      // câmera lenta durante o corte cinematográfico
      if (this.cutin) { this.cutin.t += realDt; if (this.cutin.t > this.cutin.dur) this.cutin = null; }
      const dt = this.cutin && this.cutin.t < 0.45 ? realDt * 0.2 : realDt;
      this.time += dt;
      if (this.recent) { const k = Math.exp(-dt / 5); for (const id in this.recent) this.recent[id] *= k; }
      this.cutinCd = Math.max(0, this.cutinCd - realDt);
      if (this.flash) { this.flash.t += realDt; if (this.flash.t > this.flash.dur) this.flash = null; }
      if (this.comboT > 0) { this.comboT -= realDt; if (this.comboT <= 0) this.combo = 0; }
      if (this.dirty) this.refreshSlots();
      const anyPlaced = this.slotRt.some(r => r.unit);
      if (this.phase === 'idle') { if (anyPlaced) this.startWave(); }
      else if (this.phase === 'spawning') {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.spawnQ.length) {
          const q = this.spawnQ.shift(); this.spawn(q);
          this.spawnT = q.boss ? 2.2 : (q.speed > 70 ? 0.55 : 0.85);
        }
        if (!this.spawnQ.length) this.phase = 'fighting';
      } else if (this.phase === 'inter') {
        this.interT -= dt;
        if (this.interT <= 0) { if (anyPlaced) this.startWave(); else this.phase = 'idle'; }
      }
      if (this.phase === 'fighting' && this.enemies.length === 0) this.waveCleared();

      // tarefas agendadas
      if (this.delayed.length) {
        const run = [];
        for (const t of this.delayed) { t.t -= dt; if (t.t <= 0) run.push(t); }
        this.delayed = this.delayed.filter(t => t.t > 0);
        run.forEach(t => t.fn());
      }

      // inimigos
      if (this.rallyT > 0) this.rallyT -= dt;
      if (this.mode === 'raid' && this.phase !== 'idle') { this.md.t -= dt; if (this.md.t <= 0) { this.endRaid(); return; } }
      const stopped = this.timeStop > 0;
      if (stopped) this.timeStop -= dt;
      for (const e of this.enemies.slice()) {
        if (e.hp <= 0) continue;
        e.flash = Math.max(0, e.flash - dt);
        if (e.burnT > 0) {
          e.burnT -= dt; e.burnTick -= dt;
          if (e.burnTick <= 0) { e.burnTick = 0.5; this.damage(e, e.burnDps * 0.5, false, null, true); if (e.hp <= 0) continue; }
        }
        e.slowT = Math.max(0, e.slowT - dt);
        e.freezeT = Math.max(0, e.freezeT - dt);
        if (e.healer && !stopped) {
          e.healT -= dt;
          if (e.healT <= 0) {
            e.healT = 2.5;
            this.addFx('ring', e.x, e.y, '#4dff88', 90, 0.6);
            for (const o of this.enemies) if (o !== e && o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < 90) o.hp = Math.min(o.max, o.hp + o.max * 0.06);
          }
        }
        if (stopped || e.freezeT > 0) continue;
        if (e.lungeT > 0) e.lungeT -= dt;
        this.enemyAttackTick(e, dt);
        if (e.atkPose) continue; // para no lugar enquanto prepara o ataque
        e.wob += dt * (e.speed / 12);
        let sp = e.speed;
        if (e.dashT > 0) { e.dashT -= dt; sp *= 3; }
        if (e.hasteT > 0) { e.hasteT -= dt; sp *= 1.5; }
        if (e.barrierT > 0) e.barrierT -= dt;
        if (e.slowT > 0) sp *= 0.5;
        if (this.auras && this.auras.some(a => Math.hypot(a.x - e.x, a.y - e.y) < a.r)) sp *= 0.6;
        e.d += sp * dt;
        const p = this.posAt(e.d); e.x = p.x; e.y = p.y;
        if (e.boss) { e.skillT -= dt; if (e.skillT <= 0) { e.skillT = e.enraged ? 4 : 6; this.bossSkill(e); if (e.enraged && Math.random() < 0.5) this.bossSkill(e); } }
        e.hitT = Math.max(0, (e.hitT || 0) - dt);
        if (e.raid && e.d >= this.pathLen) { e.d = 0; continue; }
        if (e.d >= this.pathLen) {
          this.enemies = this.enemies.filter(x => x !== e);
          if (e.boss) this.boss = null;
          if (this.mode === 'raid') continue; // no chefão semanal ninguém tira vidas
          this.lives -= e.boss ? 999 : 1;
          G.Sfx.leak(); this.shake = 0.25;
          if (this.lives <= 0) { this.defeat(); return; }
        }
      }
      this.updateUnits(dt);
      this.updateEprojs(dt);
      for (const dd of this.dying) dd.t += dt;
      this.dying = this.dying.filter(dd => dd.t < dd.dur);

      // projéteis
      for (const p of this.projs) {
        p.life += dt;
        if (p.pierce) {
          if (!p.vx && !p.vy) { const dx = p.t.x - p.x, dy = p.t.y - p.y, l = Math.hypot(dx, dy) || 1; p.vx = dx / l * p.speed; p.vy = dy / l * p.speed; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          for (const e of this.enemies.slice()) if (!p.hitSet.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 8 + p.big * 2) { p.hitSet.add(e); p.hit(e); this.addFx('hit', e.x, e.y, p.color, 16, 0.2); }
          if (Math.hypot(p.vx, p.vy) * p.life > p.max || p.x < -50 || p.x > W + 50 || p.y < -50 || p.y > H + 50) p.dead = true;
          continue;
        }
        const t = p.t;
        if (t.hp <= 0 || !this.enemies.includes(t)) { p.dead = true; continue; }
        const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy), step = p.speed * dt;
        if (d <= step + t.r * 0.6) {
          p.dead = true;
          if (p.explode) { this.addFx(p.shape === 'fire' ? 'fire' : 'explosion', t.x, t.y, p.color, p.explode, 0.4); this.area(t.x, t.y, p.explode, e => p.hit(e, e === t ? 1 : 0.6)); G.Sfx.boom(); }
          else { this.addFx('hit', t.x, t.y, p.color, 16, 0.2); G.Sfx.hit(); p.hit(t); }
        } else { p.x += dx / d * step; p.y += dy / d * step; p.ang = Math.atan2(dy, dx); }
      }
      this.projs = this.projs.filter(p => !p.dead);

      // ondas cortantes
      for (const w of this.waves) {
        w.x += w.vx * dt; w.y += w.vy * dt; w.dist += Math.hypot(w.vx, w.vy) * dt;
        for (const e of this.enemies.slice()) if (!w.hitSet.has(e) && Math.hypot(e.x - w.x, e.y - w.y) < w.w * 0.6 + e.r) { w.hitSet.add(e); w.hit(e); }
        if (w.dist > w.max) w.dead = true;
      }
      this.waves = this.waves.filter(w => !w.dead);

      // domínios
      for (const dm of this.domains) {
        dm.t += dt; dm.tick -= dt;
        if (dm.tick <= 0) {
          dm.tick = 0.25;
          this.area(dm.x, dm.y, dm.r, e => {
            if (dm.freeze) e.freezeT = Math.max(e.freezeT, 0.35);
            dm.hit(e, dm.mult * 0.25);
            if (dm.slashes) this.addFx('cleave', e.x + G.rand(-10, 10), e.y + G.rand(-10, 10), dm.color, 22, 0.2);
          });
          if (dm.slashes) G.Sfx.slash();
        }
      }
      this.domains = this.domains.filter(dm => dm.t < dm.dur);

      // tornados
      for (const tn of this.tornados) {
        tn.t += dt; if (tn.t < 0) continue; tn.d -= 260 * dt; tn.tick -= dt;
        const p = this.posAt(tn.d); tn.x = p.x; tn.y = p.y;
        if (tn.tick <= 0) { tn.tick = 0.15; this.area(tn.x, tn.y, 48, e => tn.hit(e, 0.35)); }
      }
      this.tornados = this.tornados.filter(tn => tn.t < tn.dur && tn.d > 0);

      for (const f of this.fx) f.t += realDt;
      this.fx = this.fx.filter(f => f.t < f.dur);
      for (const f of this.floaters) { f.t += realDt; f.y += f.vy * realDt; f.vy *= 0.96; }
      this.floaters = this.floaters.filter(f => f.t < f.dur);
      if (this.banner) { this.banner.t += realDt; if (this.banner.t > this.banner.dur) this.banner = null; }
      if (this.meterShow) { this.meterShow.t += realDt; if (this.meterShow.t > this.meterShow.dur) this.meterShow = null; }
      this.shake = Math.max(0, this.shake - realDt);
      for (const a of this.ambient) {
        a.x += a.vx * dt; a.y += a.vy * dt; a.life += dt;
        if (a.x < -20 || a.x > W + 20 || a.y < -20 || a.y > H + 20 || a.life > a.max) Object.assign(a, this.newAmbient(false));
      }
    },

    /* ---------- Efeitos ---------- */
    addFx(type, x, y, color, r, dur, extra) {
      if (this.fx.length > 160) return;
      this.fx.push(Object.assign({ type, x, y, color, r, dur, t: 0, rot: Math.random() * 6 }, extra || {}));
    },
    floater(text, x, y, color, size, dur, gold) { this.floaters.push({ text, x, y, color, size, dur, t: 0, vy: gold ? -50 : -70 }); },
    showBanner(text, sub, color, dur) { this.banner = { text, sub, color, dur, t: 0 }; },
    newAmbient(init) {
      const kind = G.ZONES[this.zone].ambient;
      const a = { kind, x: Math.random() * W, y: init ? Math.random() * H : -10, vx: 0, vy: 0, life: 0, max: 20, s: G.rand(2, 5), ph: Math.random() * 6 };
      if (kind === 'leaves') { a.vx = G.rand(15, 45); a.vy = G.rand(15, 35); }
      else if (kind === 'bubbles') { a.y = init ? a.y : H + 10; a.vx = G.rand(-6, 6); a.vy = G.rand(-30, -15); }
      else if (kind === 'ki') { a.y = Math.random() * H; a.vx = G.rand(-12, 12); a.vy = G.rand(-25, -8); a.max = G.rand(3, 7); }
      else if (kind === 'steam') { a.y = init ? a.y : H + 10; a.vx = G.rand(-8, 8); a.vy = G.rand(-30, -15); a.s = G.rand(8, 18); }
      else if (kind === 'sparks') { a.y = Math.random() * H; a.vx = G.rand(-8, 8); a.vy = G.rand(-20, -6); a.max = G.rand(2, 5); }
      else if (kind === 'sand') { a.x = init ? a.x : -10; a.y = Math.random() * H; a.vx = G.rand(70, 140); a.vy = G.rand(-6, 6); a.s = G.rand(1, 2.5); }
      else if (kind === 'neon') { a.y = Math.random() * H; a.vx = G.rand(-5, 5); a.vy = G.rand(-5, 5); a.max = G.rand(2, 5); }
      else { a.y = init ? a.y : H + 10; a.vx = G.rand(-10, 10); a.vy = G.rand(-40, -20); a.s = G.rand(1.5, 3.5); }
      return a;
    },

    /* ---------- Fundo pré-renderizado ---------- */
  };

  function ell2(ctx, x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
  function line2(ctx, x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
})();
