/* Batalha: mapa em Canvas, caminho (tapete vermelho), espaços, inimigos, ataques únicos, especiais e efeitos */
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
    domains: [], tornados: [], delayed: [], time: 0, phase: 'idle', spawnQ: [], spawnT: 0, interT: 0, banner: null,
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
    setZone(z) {
      this.zone = z;
      this.pts = PATHS[z].map(p => ({ x: p[0], y: p[1] }));
      this.segs = []; let acc = 0;
      for (let i = 0; i < this.pts.length - 1; i++) {
        const a = this.pts[i], b = this.pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
        this.segs.push({ a, b, len, start: acc }); acc += len;
      }
      this.pathLen = acc;
      this.computeSlots();
      this.bg = this.renderBackground(z);
      this.clearField();
      this.lives = MAX_LIVES; this.phase = 'idle'; this.banner = null;
      if (G.state.slotLvl && !G.Progress.star('campo')) G.state.slotLvl = G.state.slotLvl.map(() => 0);
      this.ambient = [];
      for (let i = 0; i < 40; i++) this.ambient.push(this.newAmbient(true));
      this.dirty = true;
      this.prepareNext();
    },
    clearField() {
      this.enemies = []; this.projs = []; this.waves = []; this.fx = []; this.floaters = []; this.spawnQ = [];
      this.domains = []; this.tornados = []; this.delayed = []; this.boss = null; this.timeStop = 0; this.cutin = null; this.rallyT = 0;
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
      for (let i = 0; i < this.slots.length; i++) if (Math.hypot(this.slots[i].x - x, this.slots[i].y - y) < 34) return i;
      return -1;
    },
    slotAtClient(cx, cy) {
      const r = this.canvas.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return -1;
      const p = { x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H };
      let best = -1, bd = 60;
      this.slots.forEach((s, i) => { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = i; } });
      return best;
    },

    /* ---------- Ondas ---------- */
    waveParams(z, w) {
      return {
        hp: 12 * Math.pow(5, z) * Math.pow(1.12, w - 1),
        gold: 3 * Math.pow(10, z) * (w <= 20 ? Math.pow(G.GOLD_GROWTH.normal, w - 1) : Math.pow(G.GOLD_GROWTH.normal, 19) * Math.pow(G.GOLD_GROWTH.infinite, w - 20)),
        count: Math.min(22, 6 + Math.floor(w * 0.6)),
        speed: 42 + z * 4 + Math.min(18, w * 0.5)
      };
    },
    /* Monta a fila de uma onda sem efeitos colaterais (usada também na prévia) */
    buildWave(z, w) {
      const p = this.waveParams(z, w), Z = G.ZONES[z], q = [];
      const pickMod = () => {
        if (w < 4) return null;
        const r = Math.random(), pool = [];
        pool.push(['armor', Math.min(0.3, 0.1 + w * 0.008)]);
        if (w >= 6 && (z >= 1 || w >= 12)) pool.push(['split', 0.08]);
        if (w >= 7) pool.push(['shield', Math.min(0.25, 0.06 + w * 0.006)]);
        if (w >= 9) pool.push(['camo', 0.1]);
        if (w >= 12) pool.push(['healer', 0.06]);
        let acc = 0; for (const [m, c] of pool) { acc += c; if (r < acc) return m; }
        return null;
      };
      if (w % 10 === 0) {
        q.push({ boss: true, mod: z >= 2 ? (z % 2 ? 'shield' : 'armor') : null, hp: p.hp * (w >= 20 ? 45 : 30), gold: p.gold * 40, speed: 24 + z * 2, def: Z.boss, r: 34 });
        for (let i = 0; i < Math.floor(p.count / 2); i++) q.push({ hp: p.hp, gold: p.gold, speed: p.speed, def: Z.enemy, r: 15 });
        return q;
      }
      for (let i = 0; i < p.count; i++) {
        if (w >= 5 && i % 6 === 5) { q.push({ hp: p.hp * 3, gold: p.gold * 2.5, speed: p.speed * 0.6, def: Z.enemy, r: 19, tank: true, mod: pickMod() }); continue; }
        if (w >= 8 && i % 7 === 4) { q.push({ hp: p.hp * 0.8, gold: p.gold * 1.4, speed: p.speed * 1.2, def: Z.fast, r: 13, fly: true }); continue; }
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
      const z = this.zone, w = G.state.zoneWave[z];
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
      const s = G.state, z = this.zone, w = s.zoneWave[z], Z = G.ZONES[z];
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
        id: this.eid++, d: 0, hp: q.hp, max: q.hp, speed: q.speed, gold: q.gold, def: q.def, r: q.r,
        boss: !!q.boss, golden: !!q.golden, flash: 0, wob: Math.random() * 6, skillT: 5, dashT: 0, x: 0, y: 0,
        burnT: 0, burnDps: 0, burnTick: 0, slowT: 0, freezeT: 0, healT: 2,
        tank: !!q.tank, fly: !!q.fly, elite: q.elite || 0, enraged: false
      };
      if (q.mod) { e[q.mod] = true; this.introduceMod(q.mod); }
      const p = this.posAt(0); e.x = p.x; e.y = p.y;
      if (e.boss) this.boss = e;
      if (e.golden) this.floater('💰 Baú Dourado!', W / 2, 120, '#ffd23d', 22, 1.6);
      this.enemies.push(e);
      return e;
    },
    waveCleared(early) {
      const s = G.state, z = this.zone, w = s.zoneWave[z];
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
          const g = G.Game.rollCost() * d.farm * (1 + 0.5 * (s.slotLvl[i] || 0)) * (1 + rt.unit.evo) * G.Game.goldMult() * 0.25;
          G.Game.addGold(g); this.floater('💰+' + G.fmt(g), sp.x, sp.y - 50, '#ffd23d', 16, 1.4, true);
        }
        if (d.aura && d.aura.lives) { this.lives = Math.min(MAX_LIVES, this.lives + d.aura.lives); this.floater('❤+' + d.aura.lives, sp.x, sp.y - 34, '#ff7ab8', 14, 1.2, true); }
      });
      s.zoneBest[z] = Math.max(s.zoneBest[z], w);
      s.runBest[z] = Math.max(s.runBest[z] || 0, w);
      G.Progress.onWave(z, w);
      this.lives = Math.min(MAX_LIVES, this.lives + 2);
      if (w % 10 === 0) this.lives = MAX_LIVES;
      if (w === G.WAVES_PER_ZONE && !s.zoneCleared[z]) {
        s.zoneCleared[z] = true;
        if (z < G.ZONES.length - 1) {
          G.UI.toast('🎉 Fase concluída! "' + G.ZONES[z + 1].name + '" pode ser desbloqueada na aba Zonas.', '#ffd23d', 6000);
          G.UI.markTab('zones');
        } else G.UI.toast('👑 Você conquistou o Castelo Infinito! Continue nas ondas infinitas ou faça Prestígio.', '#ffd23d', 6000);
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
      const s = G.state, z = this.zone, w = s.zoneWave[z];
      this.clearField();
      const back = w % 10 === 0 ? 1 : 2;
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
    damage(e, amount, crit, src, quiet) {
      if (!e || e.hp <= 0) return;
      if (e.elite > 0 && src && !quiet) { e.elite--; this.floater('🛡 bloqueou', e.x, e.y - e.r - 14, '#ffd23d', 13, 0.6); this.addFx('ring', e.x, e.y, '#ffd23d', e.r + 10, 0.25); return; }
      let resisted = false;
      if (src && typeof src === 'object') {
        if (e.armor && src.el === 'F') { amount *= 0.4; resisted = true; }
        if (e.shield && src.el === 'E' && !src.antiMagic) { amount *= 0.4; resisted = true; }
        if (e.shield && src.antiMagic) amount *= 1.5;
      }
      if (resisted && !quiet && Math.random() < 0.3) this.floater('resistiu', e.x, e.y - e.r - 20, '#9aa3b0', 12, 0.6);
      const dealt = Math.min(amount, e.hp);
      const mk = src === 'click' ? 'click' : (src && src.uid) || null;
      if (mk && this.meter) this.meter[mk] = (this.meter[mk] || 0) + dealt;
      e.hp -= amount; e.flash = 0.12; e.hitT = 0.12;
      if (!quiet && (this.floaters.length < 70 || crit || src === 'click'))
        this.floater(G.fmt(amount) + (crit ? '!' : ''), e.x + G.rand(-12, 12), e.y - e.r - 6,
          src === 'click' ? '#7df9ff' : crit ? '#ff9b2f' : '#ffffff', crit ? 22 : src === 'click' ? 19 : 15, 0.8);
      if (e.boss && !e.enraged && e.hp > 0 && e.hp < e.max / 2) this.enrage(e);
      if (e.hp <= 0) this.kill(e, src);
    },
    enrage(e) {
      e.enraged = true; e.speed *= 1.3; e.skillT = Math.min(e.skillT, 1.5);
      if (this.zone >= 3 && (e.armor || e.shield)) { const a = e.armor; e.armor = !a; e.shield = a; this.floater(a ? 'Agora com 🔮 Barreira!' : 'Agora 🛡️ Blindado!', e.x, e.y - 70, '#ffd23d', 18, 1.6); }
      this.showBanner('😡 FURIOSO!', e.def.name + ' ficou mais rápido e mais forte', '#ff4d6d', 2);
      this.shake = 0.4; G.Sfx.boss();
    },
    status(e, a, dm) {
      if (!e || e.hp <= 0) return;
      if (a.burn || a.poison) { e.burnDps = Math.max(e.burnDps * (e.burnT > 0 ? 1 : 0), dm * (a.burn || a.poison) * 0.5); e.burnT = 3; e.poisoned = !!a.poison; }
      if (a.kb) { e.d = Math.max(0, e.d - a.kb * (e.boss ? 0.25 : 1)); const p = this.posAt(e.d); e.x = p.x; e.y = p.y; }
      if (a.slow) e.slowT = 2;
      if (a.freeze) e.freezeT = Math.max(e.freezeT, a.freeze);
    },
    kill(e, src) {
      const s = G.state;
      const goldMul = (src && src.gold) || 1;
      const gold = e.gold * G.Game.goldMult() * goldMul;
      G.Game.addGold(gold);
      s.stats.kills++;
      this.waveKilled = (this.waveKilled || 0) + 1;
      G.Progress.onKill(e, this.zone);
      this.fury = Math.min(100, this.fury + (e.boss ? 25 : 0.6));
      this.floater('+' + G.fmt(gold), e.x, e.y - 10, '#ffd23d', e.boss || e.golden ? 28 : 16, 1.1, true);
      this.addFx('puff', e.x, e.y, e.def.color, e.r * 1.8, 0.4);
      if (e.golden) { G.FX && G.FX.burst && this.burstAt(e.x, e.y, ['#ffd23d', '#fff8c4'], 40); G.Sfx.win(); }
      G.Sfx.coin();
      if (e.boss) {
        this.boss = null;
        s.stats.bosses++;
        const shards = 1 + this.zone + (s.zoneWave[this.zone] > G.WAVES_PER_ZONE ? 1 : 0) + G.Progress.starVal('fragmento');
        s.shards += shards;
        this.showBanner('CHEFÃO DERROTADO!', '+' + shards + ' 💎 Fragmentos de Traço', '#ffd23d', 2.8);
        G.Sfx.win();
        this.burstAt(e.x, e.y, ['#ffd23d', '#ffffff', '#ff5fa8'], 90);
        for (let i = 0; i < 4; i++) this.addFx('ring', e.x, e.y, '#ffd23d', 40 + i * 30, 0.6 + i * 0.15);
        if (!s.firstBossBoost) { s.firstBossBoost = true; G.Game.activateBoost(5, true); }
        else if (Math.random() < 0.3) G.Game.activateBoost(3, true);
      }
      this.enemies = this.enemies.filter(x => x !== e);
      if (e.split && !e.boss) {
        for (const off of [-10, 10]) {
          const m = this.spawn({ hp: e.max * 0.35, gold: e.gold * 0.3, speed: e.speed * 1.2, def: e.def, r: Math.max(9, e.r * 0.72) });
          m.d = Math.max(0, e.d + off); const pp = this.posAt(m.d); m.x = pp.x; m.y = pp.y;
        }
        this.addFx('ring', e.x, e.y, '#c86bff', 30, 0.4);
      }
    },
    burstAt(x, y, colors, n) {
      const c = this.clientPos(x, y);
      G.FX.burst(c.x, c.y, colors, n, 8);
    },
    inRange(x, y, r) { return this.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= r + e.r * 0.5); },
    area(x, y, r, fn) { for (const e of this.inRange(x, y, r)) fn(e); },

    /* ---------- Toques, combo e Fúria ---------- */
    clickAt(p) {
      let best = null, bd = 1e9;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < e.r + 16 && d < bd) { bd = d; best = e; }
      }
      if (!best) return false;
      this.combo++; this.comboT = 1.5;
      const crit = Math.random() < 0.08;
      const dmg = G.Game.clickDmg() * (crit ? 2 : 1) * (1 + Math.min(1.5, this.combo * 0.04));
      G.state.stats.clicks++;
      this.fury = Math.min(100, this.fury + 3);
      this.addFx('hit', p.x, p.y, '#7df9ff', 22, 0.25);
      G.Sfx.click();
      this.damage(best, dmg, crit, 'click');
      G.bus.emit('click');
      return true;
    },
    furyAttack() {
      if (this.fury < 100) { G.UI.toast('A Fúria enche tocando nos inimigos e derrotando-os.', '#ff9b2f'); return; }
      if (!this.enemies.length) { G.UI.toast('Espere os inimigos aparecerem!', '#ff9b2f'); return; }
      this.fury = 0;
      G.state.stats.furies = (G.state.stats.furies || 0) + 1;
      this.cutin = { player: true, name: 'FÚRIA DO MESTRE!', color: '#ff5fa8', t: 0, dur: 1.3 };
      this.cutinCd = 2;
      G.Sfx.ult();
      const base = G.Game.clickDmg() * 40; // clickDmg já inclui Mão Pesada
      this.delayed.push({ t: 0.5, fn: () => {
        for (const e of this.enemies.slice()) {
          this.addFx('bolt', e.x, e.y, '#ff5fa8', 30, 0.5);
          this.damage(e, base + e.max * (e.boss ? 0.04 : 0.12), true, 'click');
        }
        this.shake = 0.6; this.flash = { color: '#ff5fa8', t: 0, dur: 0.5 };
        G.Sfx.boom();
      } });
    },
    handleTap(p) {
      const si = this.slotAt(p.x, p.y);
      const sel = G.UI.selUid;
      if (sel != null && si >= 0) { G.Game.placeUnit(sel, si); return; }
      if (this.clickAt(p)) return;
      if (si >= 0) {
        if (si >= G.Game.slotCount()) { G.UI.toast('🔒 Compre mais espaços na aba Melhorias.', '#ff9b2f'); G.Sfx.error(); }
        else if (G.state.placed[si] != null) G.UI.showSlotInfo(si);
        else G.UI.toast('Selecione uma unidade no inventário e depois toque aqui.', '#7df9ff');
        return;
      }
      this.addFx('ring', p.x, p.y, 'rgba(255,255,255,0.6)', 18, 0.25);
    },

    refreshSlots() {
      const s = G.state, n = G.Game.slotCount();
      for (let i = 0; i < this.slots.length; i++) {
        const rt = this.slotRt[i];
        let uid = i < n ? s.placed[i] : null;
        const u = uid != null ? G.Game.unitByUid(uid) : null;
        if (uid != null && !u) { s.placed[i] = null; uid = null; }
        if (rt.uid !== (u ? uid : null)) { rt.count = 0; rt.cloneT = 0; }
        rt.uid = u ? uid : null; rt.unit = u; rt.stats = u ? G.unitStats(u, (s.slotLvl && s.slotLvl[i]) || 0) : null;
        rt.buff = { dmg: 0, spd: 0, range: 0, detect: false };
      }
      // suportes fortalecem aliados dentro do seu alcance
      this.slotRt.forEach((rt, i) => {
        if (!rt.unit) return;
        const d = G.UNITS[rt.unit.defId];
        if (d.role !== 'support' || !d.aura) return;
        const boost = 1 + 0.25 * rt.unit.evo + 0.1 * ((s.slotLvl && s.slotLvl[i]) || 0);
        this.slotRt.forEach((o, j) => {
          if (!o.unit || j === i || dist(this.slots[i], this.slots[j]) > rt.stats.range + 20) return;
          o.buff.dmg += (d.aura.dmg || 0) * boost; o.buff.spd += (d.aura.spd || 0) * boost; o.buff.range += (d.aura.range || 0) * boost;
          if (d.aura.detect) o.buff.detect = true;
        });
      });
      // sinergia de anime: 2 do mesmo anime +10%, 3 +20%, 4+ +30%
      const cnt = {};
      this.slotRt.forEach(rt => { if (rt.unit) { const a = G.UNITS[rt.unit.defId].anime; cnt[a] = (cnt[a] || 0) + 1; } });
      this.synergies = Object.keys(cnt).filter(a => cnt[a] >= 2).map(a => ({ anime: a, n: cnt[a], bonus: G.SYNERGY[Math.min(cnt[a], 4)] }));
      this.slotRt.forEach(rt => {
        if (!rt.unit) return;
        const b = rt.buff, st = rt.stats;
        st.uid = rt.unit.uid;
        const syn = cnt[G.UNITS[rt.unit.defId].anime] >= 2 ? G.SYNERGY[Math.min(cnt[G.UNITS[rt.unit.defId].anime], 4)] : 0;
        st.dmg *= (1 + b.dmg) * (1 + syn); st.spd *= 1 + b.spd; st.range *= 1 + b.range;
        if (b.detect) st.detect = true;
      });
      G.bus.emit('synergy');
      this.auras = this.slots.map((sp, i) => {
        const rt = this.slotRt[i];
        return rt.unit && G.UNITS[rt.unit.defId].passive === 'infinity' ? { x: sp.x, y: sp.y, r: rt.stats.range } : null;
      }).filter(Boolean);
      this.dirty = false;
    },

    /* ---------- Ataques das unidades ---------- */
    updateUnits(dt) {
      for (let i = 0; i < this.slots.length; i++) {
        const rt = this.slotRt[i];
        if (!rt.unit) continue;
        rt.anim = Math.max(0, rt.anim - dt);
        rt.cloneT = Math.max(0, rt.cloneT - dt);
        if (rt.stun > 0) { rt.stun -= dt; continue; }
        rt.cd -= dt;
        if (rt.cd > 0) continue;
        const st = rt.stats, sp = this.slots[i];
        const mode = (G.state.slotTarget && G.state.slotTarget[i]) || 'first';
        let target = null, best = -Infinity;
        for (const e of this.enemies) {
          if (e.hp <= 0 || (e.camo && !st.detect) || (e.fly && st.melee)) continue;
          const dd = Math.hypot(e.x - sp.x, e.y - sp.y);
          if (dd > st.range + e.r * 0.5) continue;
          const score = mode === 'last' ? -e.d : mode === 'strong' ? e.hp + (e.boss ? 1e15 : 0) + (e.healer ? 1e14 : 0) : mode === 'close' ? -dd : e.d;
          if (score > best) { best = score; target = e; }
        }
        if (!target) { rt.cd = 0.05; continue; }
        rt.cd = 1 / (st.spd * (rt.cloneT > 0 ? 2.5 : 1) * (this.rallyT > 0 ? 1.8 : 1)); rt.anim = 0.22;
        this.attack(i, rt, target);
      }
    },
    attack(i, rt, target) {
      const d = G.UNITS[rt.unit.defId];
      rt.count++;
      if (rt.count % d.ult.every === 0) { this.doUlt(i, rt, target); return; }
      let a = d.atk;
      if (a.alt) { rt.alt = !rt.alt; if (rt.alt) a = Object.assign({}, a, a.alt, { slow: 0 }); }
      this.doAtk(i, rt, target, a, 1);
      if (rt.cloneT > 0 && Math.random() < 0.7) { // clones também batem
        const others = this.inRange(this.slots[i].x, this.slots[i].y, rt.stats.range).filter(e => e !== target);
        if (others.length) this.doAtk(i, rt, G.pick(others), a, 0.6);
      }
    },
    hitter(rt, a, mult) {
      const st = rt.stats;
      return (e, extra) => {
        if (!e || e.hp <= 0 || (e.fly && st.melee)) return;
        const crit = st.crit > 0 && Math.random() < st.crit;
        let dm = st.dmg * mult * (extra || 1) * (crit ? st.critMult : 1);
        if (a.bossBonus && e.boss) dm *= a.bossBonus;
        if (a.execute && !e.boss) dm = Math.max(dm, e.hp + 1);
        this.damage(e, dm, crit, st);
        this.status(e, a, dm);
      };
    },
    doAtk(i, rt, target, a, mult) {
      const st = rt.stats, sp = this.slots[i], ox = sp.x, oy = sp.y - 22;
      const hit = this.hitter(rt, a, mult);
      const big = mult > 1;
      switch (a.k) {
        case 'melee':
          this.addFx(a.fx, target.x, target.y, a.color, (a.big ? 40 : 26) + rt.unit.evo * 6, a.big ? 0.4 : 0.25);
          if (a.fx === 'kick' && a.burn) this.addFx('fire', target.x, target.y, '#ff7a1a', 26, 0.4);
          a.big ? (G.Sfx.punch(), this.shake = Math.max(this.shake, 0.15)) : G.Sfx.hit();
          hit(target);
          if (a.splash) this.area(target.x, target.y, a.splash, e => { if (e !== target) hit(e, 0.5); });
          break;
        case 'proj':
          this.projs.push({ x: ox, y: oy, t: target, hit, color: a.color, shape: a.shape, pierce: a.pierce, explode: a.explode, big: (a.big ? 3 : 0) + rt.unit.evo,
            speed: a.pierce ? 520 : 560, vx: 0, vy: 0, life: 0, max: st.range * 1.6, hitSet: new Set(), atk: a });
          if (a.shape === 'orb') G.Sfx.beam(); else G.Sfx.shoot();
          break;
        case 'beam': {
          const dx = target.x - ox, dy = target.y - oy, l = Math.hypot(dx, dy) || 1;
          const len = Math.max(st.range * 1.25, l + 40), ex = ox + dx / l * len, ey = oy + dy / l * len;
          const w = (a.width || 24) * (big ? 1 : 1);
          for (const e of this.enemies.slice()) if (this.segDist(e.x, e.y, ox, oy, ex, ey) <= w / 2 + e.r) hit(e);
          this.addFx(a.fx === 'dash' ? 'dash' : 'beam', ox, oy, a.color, w, big ? 0.6 : 0.3, { x2: ex, y2: ey });
          G.Sfx.beam();
          if (big) this.shake = 0.35;
          break;
        }
        case 'chain': {
          const chain = [target], seen = new Set([target]);
          let cur = target;
          for (let k = 0; k < (a.jumps || 2); k++) {
            let nx = null, nd = 120;
            for (const e of this.enemies) if (!seen.has(e) && e.hp > 0) { const d2 = dist(e, cur); if (d2 < nd) { nd = d2; nx = e; } }
            if (!nx) break; chain.push(nx); seen.add(nx); cur = nx;
          }
          const pts = [{ x: ox, y: oy }].concat(chain.map(e => ({ x: e.x, y: e.y })));
          this.addFx('zap', 0, 0, a.color, 0, 0.3, { pts });
          chain.forEach((e, k) => hit(e, Math.pow(0.85, k)));
          G.Sfx.zap();
          break;
        }
        case 'wave': {
          const dx = target.x - ox, dy = target.y - oy, l = Math.hypot(dx, dy) || 1;
          this.waves.push({ x: ox, y: oy, vx: dx / l * 480, vy: dy / l * 480, dist: 0, max: st.range * 1.5 + (big ? 200 : 0), w: a.width || 44, color: a.color, hit, hitSet: new Set(), big });
          G.Sfx.slash();
          break;
        }
        case 'multi': {
          const ts = this.inRange(sp.x, sp.y, st.range).sort((x, y) => y.d - x.d).slice(0, a.n);
          ts.forEach((e, k) => this.delayed.push({ t: k * 0.06, fn: () => { this.addFx(a.fx, e.x, e.y, a.color, 30 + rt.unit.evo * 5, 0.28); hit(e); } }));
          G.Sfx.slash();
          break;
        }
        case 'barrage': {
          if (a.shout) this.floater(a.shout, sp.x + G.rand(-20, 20), sp.y - 56, a.color, 18, 0.7);
          for (let k = 0; k < a.n; k++) this.delayed.push({ t: k * 0.07, fn: () => {
            const e = target.hp > 0 && this.enemies.includes(target) ? target : this.inRange(sp.x, sp.y, st.range)[0];
            if (!e) return;
            this.addFx(a.fx, e.x + G.rand(-10, 10), e.y + G.rand(-10, 10), a.color, 20, 0.2);
            G.Sfx.punch(); hit(e);
          } });
          break;
        }
        case 'ground':
          this.addFx(a.fx, target.x, target.y, a.color, a.radius, 0.45);
          if (a.fx === 'explosion') { G.Sfx.boom(); this.shake = Math.max(this.shake, 0.12); } else G.Sfx.hit();
          this.area(target.x, target.y, a.radius, e => hit(e));
          break;
        case 'note': {
          const pool = this.enemies.filter(e => e.hp > 0);
          const e = pool.length ? G.pick(pool) : target;
          this.addFx('note', e.x, e.y - 30, a.color, 20, 0.8);
          if (!e.boss && Math.random() < 0.15) { this.floater('✍ ' + e.def.name, e.x, e.y - 40, '#c4182c', 14, 1); this.delayed.push({ t: 0.5, fn: () => { if (e.hp > 0) this.damage(e, e.hp + 1, true, st); } }); }
          else hit(e);
          break;
        }
        case 'spikes': {
          const seen = new Set();
          for (let k = -2; k <= 2; k++) {
            const p = this.posAt(target.d + k * 30);
            this.delayed.push({ t: (k + 2) * 0.05, fn: () => {
              this.addFx('spikes', p.x, p.y, a.color, 26, 0.5);
              this.area(p.x, p.y, 28, e => { if (!seen.has(e)) { seen.add(e); hit(e); } });
            } });
          }
          G.Sfx.boom();
          break;
        }
      }
    },
    announce(rt, u, sp) {
      const d = G.UNITS[rt.unit.defId];
      G.state.stats.ults = (G.state.stats.ults || 0) + 1;
      if (d.rarity >= 3 && this.cutinCd <= 0 && !(d.id === this.lastCut && Math.random() < 0.75)) {
        this.lastCut = d.id;
        this.cutin = { defId: d.id, evo: rt.unit.evo, name: u.name, who: d.name, color: u.color, rar: d.rarity, t: 0, dur: 1.3 };
        this.cutinCd = 6;
        G.Sfx.ult();
      } else {
        this.floater(u.name, sp.x, sp.y - 62, '#ffe65a', 17, 1.3);
        G.Sfx.wave();
      }
    },
    doUlt(i, rt, target) {
      const d = G.UNITS[rt.unit.defId], u = d.ult, st = rt.stats, sp = this.slots[i];
      const m = u.mult || 1;
      this.announce(rt, u, sp);
      const hit = this.hitter(rt, u, m);
      const delay = this.cutin && this.cutin.defId === d.id && this.cutin.t === 0 ? 0.45 : 0;
      const go = fn => delay ? this.delayed.push({ t: delay, fn }) : fn();
      switch (u.k) {
        case 'clones':
          rt.cloneT = u.dur;
          this.addFx('puff', sp.x, sp.y, '#ffffff', 50, 0.5);
          break;
        case 'nova': go(() => {
          const x = target.x, y = target.y;
          this.addFx('nova', x, y, u.color, u.radius, 0.7);
          if (u.fx) this.addFx(u.fx, x, y, u.color, Math.min(u.radius, 160), 0.6);
          this.area(x, y, u.radius, e => hit(e));
          this.shake = 0.45; G.Sfx.boom();
        }); break;
        case 'volley': {
          const ts = this.inRange(sp.x, sp.y, st.range * 1.3);
          for (let k = 0; k < u.n; k++) {
            const e = ts.length ? ts[k % ts.length] : target;
            this.delayed.push({ t: k * 0.08, fn: () => {
              if (e.hp <= 0) return;
              this.projs.push({ x: sp.x, y: sp.y - 22, t: e, hit, color: u.color, shape: u.shape, pierce: u.pierce, explode: 30, big: 2, speed: 600, vx: 0, vy: 0, life: 0, max: 600, hitSet: new Set(), atk: u });
              G.Sfx.shoot();
            } });
          }
          break;
        }
        case 'wave': go(() => this.doAtk(i, rt, target.hp > 0 ? target : (this.enemies[0] || target), { k: 'wave', width: u.width, color: u.color }, m)); break;
        case 'beam': go(() => this.doAtk(i, rt, target.hp > 0 ? target : (this.enemies[0] || target), { k: 'beam', width: u.width, fx: u.fx, color: u.color }, m)); break;
        case 'storm':
          for (let k = 0; k < u.n; k++) this.delayed.push({ t: delay + k * 0.09, fn: () => {
            const e = this.enemies.length ? G.pick(this.enemies) : null; if (!e) return;
            this.addFx('bolt', e.x, e.y, u.color, 30, 0.35); G.Sfx.zap(); hit(e);
          } });
          break;
        case 'burnall': go(() => {
          (u.global ? this.enemies.slice() : this.inRange(sp.x, sp.y, st.range * 1.4)).forEach(e => {
            this.addFx('blackfire', e.x, e.y, u.color, 30, 0.8); e.poisoned = !!u.poison;
            e.burnDps = Math.max(e.burnDps, st.dmg * m / 3); e.burnT = 3;
          });
          G.Sfx.boom();
        }); break;
        case 'freezeall': go(() => {
          this.addFx('nova', sp.x, sp.y, u.color, u.global ? 900 : st.range * 1.4, 0.7);
          (u.global ? this.enemies.slice() : this.inRange(sp.x, sp.y, st.range * 1.4)).forEach(e => { e.freezeT = Math.max(e.freezeT, u.dur); this.addFx('ice', e.x, e.y, u.color, 28, 0.6); hit(e); });
          G.Sfx.zap();
        }); break;
        case 'smash': go(() => {
          const ts = this.inRange(sp.x, sp.y, st.range * 1.2).sort((a, b) => b.hp - a.hp);
          const e = ts[0] || target; if (e.hp <= 0) return;
          this.addFx('punch', e.x, e.y, u.color, 70, 0.6); this.addFx('nova', e.x, e.y, u.color, 90, 0.5);
          hit(e); this.shake = 0.5; G.Sfx.boom();
        }); break;
        case 'timestop':
          this.timeStop = u.dur;
          G.Sfx.timestop();
          break;
        case 'tornado': go(() => {
          this.tornados.push({ d: Math.min(this.pathLen, target.d + 60), t: 0, dur: u.dur, dmg: st.dmg * m, hit, tick: 0, color: u.color });
          G.Sfx.slash();
        }); break;
        case 'spirit': {
          const x = target.x, y = target.y;
          this.addFx('gather', x, y - 120, u.color, u.radius * 0.5, 1.2);
          this.delayed.push({ t: 1.2, fn: () => {
            this.addFx('nova', x, y, u.color, u.radius, 0.9);
            this.area(x, y, u.radius, e => hit(e));
            this.shake = 0.7; this.flash = { color: '#ffffff', t: 0, dur: 0.4 }; G.Sfx.boom();
          } });
          break;
        }
        case 'execute': go(() => {
          const pool = (u.global ? this.enemies.slice() : this.inRange(sp.x, sp.y, st.range * 1.3)).filter(e => e.hp > 0).sort((a, b) => b.hp - a.hp);
          pool.slice(0, u.n).forEach((e, k) => this.delayed.push({ t: k * 0.12, fn: () => {
            if (e.hp <= 0) return;
            this.addFx('nova', e.x, e.y, u.color, 50, 0.5); this.addFx('cleave', e.x, e.y, u.color, 26, 0.4);
            if (e.boss) hit(e); else this.damage(e, e.hp + 1, true, st);
          } }));
          G.Sfx.boom();
        }); break;
        case 'knockall': go(() => {
          this.addFx('nova', sp.x, sp.y, u.color, st.range * 1.5, 0.6);
          this.area(sp.x, sp.y, st.range * 1.5, e => { hit(e); this.status(e, { kb: u.kb }, 0); });
          this.shake = 0.3; G.Sfx.boom();
        }); break;
        case 'rally':
          this.rallyT = u.dur;
          this.slots.forEach((p2, j) => { if (this.slotRt[j].unit) this.addFx('ring', p2.x, p2.y, u.color, 40, 0.8); });
          G.Sfx.win();
          break;
        case 'army': go(() => {
          for (let k = 0; k < u.n; k++) this.tornados.push({ d: Math.min(this.pathLen, target.d + 40 + k * 70), t: -k * 0.2, dur: u.dur, hit, tick: 0, color: u.color, shadow: true });
          G.Sfx.slash();
        }); break;
        case 'combo': go(() => this.doAtk(i, rt, target.hp > 0 ? target : (this.enemies[0] || target), { k: 'barrage', n: u.n, fx: u.fx, color: u.color }, m)); break;
        case 'domain': go(() => {
          this.domains.push({ x: sp.x, y: sp.y, r: u.radius, t: 0, dur: u.dur, mult: u.dps, freeze: u.freeze, slashes: u.slashes, color: u.color, hit: this.hitter(rt, {}, 1), tick: 0 });
          G.Sfx.timestop();
        }); break;
      }
    },

    bossSkill(e) {
      let sk = G.ZONES[this.zone].skill;
      if (sk === 'all') sk = G.pick(['summon', 'heal', 'dash', 'stun']);
      this.floater(G.SKILL_NAMES[sk], e.x, e.y - 60, '#ff4d6d', 24, 1.4);
      if (sk === 'summon') {
        for (let i = 0; i < 4; i++) {
          const p = this.waveParams(this.zone, G.state.zoneWave[this.zone]);
          const m = this.spawn({ hp: p.hp * 0.8, gold: p.gold * 0.5, speed: p.speed * 1.1, def: G.ZONES[this.zone].fast, r: 12 });
          m.d = Math.max(0, e.d - 15 - i * 22); const pp = this.posAt(m.d); m.x = pp.x; m.y = pp.y;
        }
        this.addFx('ring', e.x, e.y, '#ff5fa8', 80, 0.6);
      } else if (sk === 'heal') {
        e.hp = Math.min(e.max, e.hp + e.max * 0.1);
        this.addFx('ring', e.x, e.y, '#4dff88', 70, 0.7);
        this.floater('+10% vida', e.x, e.y - 40, '#4dff88', 18, 1.2);
      } else if (sk === 'dash') {
        e.dashT = 1.2;
        this.addFx('ring', e.x, e.y, '#c4b5ff', 70, 0.5);
      } else if (sk === 'stun') {
        this.slots.forEach((sp, i) => { if (Math.hypot(sp.x - e.x, sp.y - e.y) < 260 && this.slotRt[i].unit) this.slotRt[i].stun = 2; });
        this.addFx('ring', e.x, e.y, '#7df9ff', 260, 0.8);
        G.Sfx.zap();
      }
    },

    /* ---------- Atualização ---------- */
    update(realDt) {
      // câmera lenta durante o corte cinematográfico
      if (this.cutin) { this.cutin.t += realDt; if (this.cutin.t > this.cutin.dur) this.cutin = null; }
      const dt = this.cutin && this.cutin.t < 0.45 ? realDt * 0.2 : realDt;
      this.time += dt;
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
        e.wob += dt * (e.speed / 12);
        let sp = e.speed;
        if (e.dashT > 0) { e.dashT -= dt; sp *= 3; }
        if (e.slowT > 0) sp *= 0.5;
        if (this.auras && this.auras.some(a => Math.hypot(a.x - e.x, a.y - e.y) < a.r)) sp *= 0.6;
        e.d += sp * dt;
        const p = this.posAt(e.d); e.x = p.x; e.y = p.y;
        if (e.boss) { e.skillT -= dt; if (e.skillT <= 0) { e.skillT = e.enraged ? 4 : 6; this.bossSkill(e); if (e.enraged && Math.random() < 0.5) this.bossSkill(e); } }
        e.hitT = Math.max(0, (e.hitT || 0) - dt);
        if (e.d >= this.pathLen) {
          this.enemies = this.enemies.filter(x => x !== e);
          if (e.boss) this.boss = null;
          this.lives -= e.boss ? 999 : 1;
          G.Sfx.leak(); this.shake = 0.25;
          if (this.lives <= 0) { this.defeat(); return; }
        }
      }
      this.updateUnits(dt);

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
      else if (kind === 'neon') { a.y = Math.random() * H; a.vx = G.rand(-5, 5); a.vy = G.rand(-5, 5); a.max = G.rand(2, 5); }
      else { a.y = init ? a.y : H + 10; a.vx = G.rand(-10, 10); a.vy = G.rand(-40, -20); a.s = G.rand(1.5, 3.5); }
      return a;
    },

    /* ---------- Fundo pré-renderizado ---------- */
    renderBackground(z) {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const ctx = c.getContext('2d'); ctx.scale(2, 2);
      const rnd = (() => { let sd = 1234 + z * 99; return () => (sd = (sd * 9301 + 49297) % 233280) / 233280; })();
      const grad = (a, b) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
      const specks = (n, col, w, h) => { for (let i = 0; i < n; i++) { ctx.fillStyle = col; ctx.fillRect(rnd() * W, rnd() * H, w, h); } };
      if (z === 0) { ctx.fillStyle = grad('#8fdc6b', '#4fa84a'); ctx.fillRect(0, 0, W, H); specks(260, 'rgba(40,110,40,0.35)', 2, 5); }
      else if (z === 1) {
        ctx.fillStyle = grad('#3fb3e8', '#1a6fb8'); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
        for (let i = 0; i < 60; i++) { const x = rnd() * W, y = rnd() * H; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
        // ilhas de areia sob o caminho
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.beginPath(); this.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.lineWidth = 150; ctx.strokeStyle = '#f3dc9a'; ctx.stroke();
        ctx.lineWidth = 130; ctx.strokeStyle = '#f7e6b0'; ctx.stroke();
      }
      else if (z === 2) { ctx.fillStyle = grad('#9fe3c0', '#5cbf8f'); ctx.fillRect(0, 0, W, H); specks(150, 'rgba(30,120,90,0.3)', 3, 3); }
      else if (z === 3) { ctx.fillStyle = grad('#d9c7a0', '#b39a6e'); ctx.fillRect(0, 0, W, H); specks(200, 'rgba(110,80,40,0.3)', 3, 2); }
      else if (z === 4) {
        ctx.fillStyle = grad('#2a2a3a', '#14141e'); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      } else {
        ctx.fillStyle = grad('#3a1a2a', '#150812'); ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,200,150,0.06)'; ctx.lineWidth = 1;
        for (let y = 0; y < H; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,240,220,0.9)'; ctx.beginPath(); ctx.arc(890, 55, 30, 0, 7); ctx.fill();
      }
      const deco = (fn, n, minD) => {
        let placed = 0, tries = 0;
        while (placed < n && tries++ < 800) {
          const x = rnd() * W, y = rnd() * H;
          if (this.distToPath(x, y) < minD) continue;
          if (this.slots.some(s => Math.hypot(s.x - x, s.y - y) < 50)) continue;
          fn(x, y); placed++;
        }
      };
      if (z === 0) deco((x, y) => { // casinhas da vila ninja e árvores
        if (rnd() < 0.5) {
          ctx.fillStyle = '#f0e0c0'; ctx.fillRect(x - 18, y - 8, 36, 24);
          ctx.fillStyle = ['#d0402a', '#3a7ad0', '#e08a2a'][Math.floor(rnd() * 3)];
          ctx.beginPath(); ctx.moveTo(x - 24, y - 6); ctx.lineTo(x, y - 24); ctx.lineTo(x + 24, y - 6); ctx.fill();
          ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 4, y + 4, 8, 12);
        } else {
          ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - 4, y - 2, 8, 20);
          for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#2f8a3a', '#3fa84a', '#257a30'][i % 3]; ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.3) * 12, y - 12 + Math.sin(i * 2) * 7, 13, 0, 7); ctx.fill(); }
        }
      }, 12, 62);
      if (z === 1) deco((x, y) => { // navios e palmeiras
        if (rnd() < 0.5) {
          ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x + 26, y); ctx.lineTo(x + 18, y + 12); ctx.lineTo(x - 18, y + 12); ctx.fill();
          ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 2, y - 34, 4, 34);
          ctx.fillStyle = '#f4f0e0'; ctx.fillRect(x - 16, y - 30, 32, 20);
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x, y - 20, 5, 0, 7); ctx.fill();
        } else {
          ctx.fillStyle = '#f7e6b0'; ctx.beginPath(); ctx.ellipse(x, y + 12, 26, 9, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.quadraticCurveTo(x + 4, y - 8, x - 2, y - 24); ctx.stroke();
          ctx.fillStyle = '#2f9a4a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x - 2 + Math.cos(i * 1.25) * 10, y - 24 + Math.sin(i * 1.25) * 5, 12, 4, i * 1.25, 0, 7); ctx.fill(); }
        }
      }, 10, 90);
      if (z === 2) deco((x, y) => { // árvores-bola e casas-cúpula
        if (rnd() < 0.55) {
          ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.lineTo(x, y - 8); ctx.stroke();
          ctx.fillStyle = '#3fa8a0'; ctx.beginPath(); ctx.arc(x, y - 16, 12, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x - 4, y - 20, 4, 0, 7); ctx.fill();
        } else {
          ctx.fillStyle = '#f0f4e8'; ctx.beginPath(); ctx.arc(x, y + 8, 18, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#4a6a5a'; ctx.beginPath(); ctx.arc(x - 6, y + 2, 3, 0, 7); ctx.arc(x + 6, y + 2, 3, 0, 7); ctx.fill();
        }
      }, 14, 58);
      if (z === 3) {
        // muralha gigante no topo
        ctx.fillStyle = '#8a7a6a'; ctx.fillRect(0, 0, W, 26);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; for (let x = 0; x < W; x += 30) { ctx.strokeRect(x, 0, 30, 13); ctx.strokeRect(x + 15, 13, 30, 13); }
        deco((x, y) => { // casas em ruínas
          ctx.fillStyle = '#a8826a'; ctx.fillRect(x - 16, y - 10, 32, 24);
          ctx.fillStyle = '#6a3a2a'; ctx.beginPath(); ctx.moveTo(x - 20, y - 8); ctx.lineTo(x - 2, y - 26); ctx.lineTo(x + 14, y - 14); ctx.lineTo(x + 20, y - 8); ctx.fill();
          ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 2, y + 2, 8, 12);
        }, 11, 62);
      }
      if (z === 4) deco((x, y) => { // prédios com neon
        const w = 30 + rnd() * 20, h = 36 + rnd() * 30;
        ctx.fillStyle = '#1e1e2a'; ctx.fillRect(x - w / 2, y - h, w, h);
        for (let yy = y - h + 6; yy < y - 6; yy += 9) for (let xx = x - w / 2 + 5; xx < x + w / 2 - 5; xx += 8) { ctx.fillStyle = rnd() < 0.5 ? '#ffe68a' : '#2a2a3a'; ctx.fillRect(xx, yy, 4, 4); }
        ctx.fillStyle = ['#ff3d9a', '#3df2ff', '#a855ff'][Math.floor(rnd() * 3)]; ctx.fillRect(x - w / 2, y - h - 4, w, 3);
      }, 13, 60);
      if (z === 5) deco((x, y) => { // portas de papel e lanternas
        if (rnd() < 0.5) {
          ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - 18, y - 22, 36, 34); ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 2; ctx.strokeRect(x - 18, y - 22, 36, 34);
          ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x, y + 12); ctx.moveTo(x - 18, y - 5); ctx.lineTo(x + 18, y - 5); ctx.stroke();
        } else {
          ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.ellipse(x, y, 9, 12, 0, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,180,80,0.25)'; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
        }
      }, 12, 60);

      // tapete vermelho
      ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
      const stroke = (w, col, dash) => {
        ctx.beginPath(); this.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.lineWidth = w; ctx.strokeStyle = col; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
      };
      stroke(66, 'rgba(0,0,0,0.25)'); stroke(60, '#d9a520'); stroke(52, '#a3122a'); stroke(44, '#c41b37');
      stroke(2, 'rgba(255,215,120,0.55)', [10, 12]);
      return c;
    },

    /* ---------- Desenho de inimigos ---------- */
    drawEnemy(ctx, e) {
      const k = e.def.kind, col = e.def.color, r = e.r, t = e.wob, acc = e.def.accent || '#ff3355';
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.fly) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, r * 1.3, r * 0.7, r * 0.2, 0, 0, 7); ctx.fill(); ctx.translate(0, -14 + Math.sin(this.time * 6 + e.id) * 3);
        for (const sd of [-1, 1]) { ctx.fillStyle = 'rgba(60,40,80,0.85)'; ctx.beginPath(); ctx.moveTo(sd * r * 0.4, -r * 0.2); ctx.quadraticCurveTo(sd * r * 1.6, -r * (1 + Math.sin(this.time * 14) * 0.5), sd * r * 1.5, r * 0.3); ctx.closePath(); ctx.fill(); } }
      if (e.hitT > 0) ctx.scale(1 + e.hitT * 1.2, 1 - e.hitT * 1.2);
      if (e.camo) ctx.globalAlpha = 0.45 + 0.1 * Math.sin(this.time * 4);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, r * 0.9, r * 0.9, r * 0.28, 0, 0, 7); ctx.fill();
      if (e.boss) {
        const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.8);
        g.addColorStop(0, G.rgba(acc, 0.45)); g.addColorStop(1, G.rgba(acc, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, 7); ctx.fill();
      }
      const dark = G.shade(col, -0.45);
      ctx.lineWidth = 2; ctx.strokeStyle = dark;
      const bob = Math.sin(t * 2);
      let eyeY = -r * 0.25, eyeW = '#fff', pupil = '#1d1226', eyeSep = 0.33;
      if (k === 'ninja') {
        ctx.translate(0, bob * 1.5);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.7, -r * 0.2, r * 1.4, r * 1.1, r * 0.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe1cc'; ctx.beginPath(); ctx.arc(0, -r * 0.45, r * 0.65, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -r * 0.45, r * 0.66, Math.PI * 0.05, Math.PI * 0.95); ctx.fill(); // máscara
        ctx.fillStyle = e.boss ? acc : '#2a2a3a'; ctx.fillRect(-r * 0.68, -r * 0.95, r * 1.36, r * 0.22);
        ctx.fillStyle = '#c8d0dc'; ctx.fillRect(-r * 0.2, -r * 0.95, r * 0.4, r * 0.22);
        line2(ctx, -r * 0.3, -r * 0.84, r * 0.3, -r * 0.84, '#555', 1);
        eyeY = -r * 0.55; eyeSep = 0.25;
        if (e.boss) { ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 0.6, 0); ctx.quadraticCurveTo(r * 1.4, -r * 0.4 + bob * 4, r * 1.2, -r); ctx.stroke(); }
      } else if (k === 'marine') {
        ctx.translate(0, bob * 1.5);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.7, -r * 0.15, r * 1.4, r * 1.05, r * 0.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2a5ab8'; ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.15); ctx.lineTo(0, r * 0.25); ctx.lineTo(r * 0.5, -r * 0.15); ctx.fill();
        ctx.fillStyle = '#ffe1cc'; ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.62, 0, 7); ctx.fill(); ctx.strokeStyle = '#c8907a'; ctx.stroke();
        ctx.fillStyle = e.boss ? acc : '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -r * 1.02, r * 0.55, r * 0.22, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#999'; ctx.stroke();
        if (e.boss) { for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(255,120,40,0.7)'; ctx.beginPath(); ctx.arc(G.rand(-r, r), G.rand(-r, r * 0.6), 4, 0, 7); ctx.fill(); } }
        eyeY = -r * 0.5; eyeSep = 0.25;
      } else if (k === 'alien') {
        ctx.translate(0, bob * 2);
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -r * 0.1, r * 0.8, r, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = G.shade(col, -0.2); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * r * 0.35, -r * 0.75, r * 0.12, 0, 7); ctx.fill(); }
        if (e.boss) { ctx.fillStyle = acc; ctx.beginPath(); ctx.ellipse(0, -r * 0.75, r * 0.5, r * 0.3, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 0.6, r * 0.5); ctx.quadraticCurveTo(r * 1.4, r * 0.6 + bob * 5, r * 1.3, -r * 0.2); ctx.stroke(); }
        eyeW = '#ff3355'; pupil = '#2a0010'; eyeY = -r * 0.25;
      } else if (k === 'titan') {
        ctx.translate(0, Math.abs(bob) * -3);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.75, -r * 0.1, r * 1.5, r * 1.05, r * 0.4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.7, r * 0.6, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(-r * 0.45, -r * 0.3, r * 0.9, r * 0.18);
        ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.12, -r * 0.3); ctx.lineTo(i * r * 0.12, -r * 0.12); ctx.stroke(); }
        if (e.boss) { ctx.strokeStyle = acc; ctx.lineWidth = 1.5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.6 + i * r * 0.3, -r * 1.1); ctx.lineTo(-r * 0.6 + i * r * 0.3, r * 0.6); ctx.stroke(); } ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(G.rand(-r, r), -r * 1.2 - G.rand(0, 10), 8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
        eyeY = -r * 0.7; eyeSep = 0.3;
      } else if (k === 'curse') {
        ctx.translate(0, bob * 2);
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, rr = r * (0.9 + Math.sin(a * 3 + t * 3) * 0.15); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.9); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.45, r * 0.13, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.45, r * 0.06, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#2a0010'; ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.35, r * 0.15, 0, 0, 7); ctx.fill();
        if (e.boss) { ctx.strokeStyle = acc; ctx.lineWidth = 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.2, -r * 0.4); ctx.lineTo(s * r * 0.6, -r * 0.5); ctx.stroke(); } }
        eyeY = -r * 0.25;
      } else if (k === 'oni') {
        ctx.translate(0, bob * 1.5);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.7, -r * 0.15, r * 1.4, r * 1.05, r * 0.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f0d8d0'; ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 0.62, 0, 7); ctx.fill(); ctx.strokeStyle = '#a07a70'; ctx.stroke();
        ctx.fillStyle = e.boss ? '#111' : '#2a1a2a'; ctx.beginPath(); ctx.arc(0, -r * 0.6, r * 0.64, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
        ctx.fillStyle = '#f4f0e0'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.3, -r * 1.05); ctx.lineTo(s * r * 0.45, -r * 1.5); ctx.lineTo(s * r * 0.55, -r * 1.0); ctx.fill(); }
        ctx.strokeStyle = '#c4182c'; ctx.lineWidth = 1.5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.45, -r * 0.2); ctx.lineTo(s * r * 0.3, -r * 0.05); ctx.stroke(); }
        eyeY = -r * 0.5; eyeSep = 0.25; eyeW = '#ffe14a'; pupil = '#8a0011';
        if (e.boss) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 0.9, r * 0.2, 0, 0, 7); ctx.fill(); }
      } else if (k === 'chest') {
        ctx.translate(0, -Math.abs(bob) * 4);
        ctx.fillStyle = '#8a4a1a'; ctx.beginPath(); ctx.roundRect(-r, -r * 0.4, r * 2, r * 1.3, 3); ctx.fill();
        ctx.fillStyle = '#a85a22'; ctx.beginPath(); ctx.ellipse(0, -r * 0.4, r, r * 0.6, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffd23d'; ctx.fillRect(-r, -r * 0.45, r * 2, r * 0.2); ctx.fillRect(-r * 0.15, -r * 0.6, r * 0.3, r * 0.7);
        ctx.fillStyle = 'rgba(255,240,150,' + (0.4 + 0.4 * Math.sin(t * 6)) + ')'; ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, 7); ctx.fill();
        eyeY = null;
      }
      if (eyeY != null) {
        for (const s of [-1, 1]) {
          ctx.fillStyle = eyeW; ctx.beginPath(); ctx.ellipse(s * r * eyeSep, eyeY, r * 0.15, r * 0.19, 0, 0, 7); ctx.fill();
          ctx.fillStyle = pupil; ctx.beginPath(); ctx.arc(s * r * eyeSep + r * 0.04, eyeY + r * 0.03, r * 0.08, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = '#1d1226'; ctx.lineWidth = Math.max(1.5, r * 0.08);
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * (eyeSep + 0.2), eyeY - r * 0.3); ctx.lineTo(s * r * (eyeSep - 0.12), eyeY - r * 0.18); ctx.stroke(); }
      }
      // modificadores
      if (e.armor) { ctx.strokeStyle = '#c8d0dc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.05, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); ctx.fillStyle = '#9aa3b0'; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 1.25); ctx.lineTo(r * 0.3, -r * 1.25); ctx.lineTo(r * 0.3, -r * 0.95); ctx.lineTo(0, -r * 0.8); ctx.lineTo(-r * 0.3, -r * 0.95); ctx.fill(); }
      if (e.shield) { ctx.strokeStyle = 'rgba(120,180,255,0.9)'; ctx.fillStyle = 'rgba(120,180,255,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -r * 0.15, r * 1.2, 0, 7); ctx.fill(); ctx.stroke(); }
      if (e.healer) { ctx.fillStyle = '#4dff88'; ctx.fillRect(-2.5, -r * 1.45, 5, 12); ctx.fillRect(-6, -r * 1.45 + 3.5, 12, 5); }
      if (e.tank) { ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.08, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      if (e.elite > 0) { for (let k = 0; k < e.elite; k++) { ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(-8 + k * 8, -r * 1.55, 3.5, 0, 7); ctx.fill(); } ctx.strokeStyle = 'rgba(255,210,61,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.25, 0, 7); ctx.stroke(); }
      if (e.enraged) { ctx.strokeStyle = 'rgba(255,40,60,' + (0.5 + 0.4 * Math.sin(this.time * 10)) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.35, 0, 7); ctx.stroke(); }
      if (e.split) { ctx.strokeStyle = '#c86bff'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.1, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      // status visuais
      if (e.burnT > 0) {
        for (let i = 0; i < 3; i++) {
          const fx = Math.sin(this.time * 9 + i * 2) * r * 0.5, fy = -r * 0.6 - ((this.time * 40 + i * 12) % 20);
          ctx.fillStyle = e.poisoned ? (i % 2 ? 'rgba(160,80,220,0.85)' : 'rgba(80,220,120,0.8)') : (i % 2 ? 'rgba(255,120,30,0.85)' : 'rgba(80,0,80,0.85)');
          ctx.beginPath(); ctx.arc(fx, fy, 4, 0, 7); ctx.fill();
        }
      }
      if (e.freezeT > 0 || this.timeStop > 0) {
        ctx.fillStyle = this.timeStop > 0 && !e.freezeT ? 'rgba(255,230,100,0.25)' : 'rgba(170,230,255,0.55)';
        ctx.beginPath(); ctx.roundRect(-r, -r * 1.2, r * 2, r * 2.2, 5); ctx.fill();
      } else if (e.slowT > 0) { ctx.fillStyle = 'rgba(120,200,255,0.25)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
      if (e.flash > 0) { ctx.globalAlpha = e.flash * 5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -r * 0.3, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore();
      // barra de vida
      const bw = e.boss ? 70 : 32, by = e.y - r - (e.boss ? 30 : 16);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 6);
      const pct = Math.max(0, e.hp / e.max);
      ctx.fillStyle = pct > 0.5 ? '#4dff88' : pct > 0.25 ? '#ffd23d' : '#ff4d6d';
      ctx.fillRect(e.x - bw / 2, by, bw * pct, 4);
    },

    drawFx(ctx, f) {
      const k = f.t / f.dur, r = f.r;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k);
      switch (f.type) {
        case 'note':
          ctx.translate(f.x, f.y - k * 20); ctx.fillStyle = '#111'; ctx.fillRect(-9, -11, 18, 22); ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✍', 0, 4);
          break;
        case 'shadow': case 'gravity': {
          ctx.translate(f.x, f.y);
          const rr = r * (1 - k * 0.6);
          ctx.fillStyle = f.type === 'shadow' ? 'rgba(10,10,20,0.6)' : G.rgba(f.color[0] === '#' ? f.color : '#c8a0ff', 0.35);
          ctx.beginPath(); ctx.ellipse(0, 4, rr, rr * 0.5, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = f.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, rr, 0, 7); ctx.stroke();
          break;
        }
        case 'stab': case 'feather': case 'knife': case 'petal':
          ctx.translate(f.x, f.y); ctx.rotate(f.rot);
          ctx.fillStyle = f.color; ctx.shadowColor = f.color; ctx.shadowBlur = 8;
          if (f.type === 'petal') { for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.ellipse(Math.cos(q * 1.6) * 8 * (1 + k), Math.sin(q * 1.6) * 8 * (1 + k), 4, 2, q, 0, 7); ctx.fill(); } }
          else { ctx.beginPath(); ctx.moveTo(-r * 0.7, -2); ctx.lineTo(r * 0.7, 0); ctx.lineTo(-r * 0.7, 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
          break;
        case 'slash': case 'claw':
          ctx.translate(f.x, f.y); ctx.rotate(f.rot);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - k) + 1; ctx.shadowColor = f.color; ctx.shadowBlur = 12;
          if (f.type === 'claw') { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.7, i * 7 - r * 0.4); ctx.lineTo(r * 0.7, i * 7 + r * 0.4); ctx.stroke(); } }
          else { ctx.beginPath(); ctx.arc(0, 0, r * (0.6 + k * 0.5), -0.9, 0.9); ctx.stroke(); ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r * (0.5 + k * 0.5), -0.7, 0.7); ctx.stroke(); }
          break;
        case 'cleave':
          ctx.translate(f.x, f.y); ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.shadowColor = '#ff0033'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r, r); ctx.moveTo(r, -r * 0.6); ctx.lineTo(-r * 0.6, r); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
          break;
        case 'punch': case 'fist': case 'kick': {
          ctx.translate(f.x, f.y);
          const rr = r * (0.5 + k * 0.7);
          ctx.fillStyle = f.color; ctx.beginPath();
          for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + f.rot, q = i % 2 ? rr * 0.5 : rr; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, rr * 0.35, 0, 7); ctx.fill();
          if (f.type === 'fist' && r > 50) { ctx.fillStyle = '#ffcfa8'; ctx.strokeStyle = '#8a4a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-r * 0.45, -r * 0.35, r * 0.9, r * 0.7, r * 0.2); ctx.fill(); ctx.stroke(); }
          break;
        }
        case 'crack':
          ctx.translate(f.x, f.y); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
          for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.rot; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); ctx.lineTo(Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r); ctx.stroke(); }
          ctx.strokeStyle = f.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * k, 0, 7); ctx.stroke();
          break;
        case 'water':
          ctx.translate(f.x, f.y); ctx.rotate(k * 4);
          ctx.strokeStyle = f.color; ctx.lineWidth = 7 * (1 - k) + 2;
          ctx.beginPath(); ctx.arc(0, 0, r * (0.4 + k * 0.6), 0, Math.PI * 1.5); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * (0.3 + k * 0.6), 0.5, Math.PI * 1.3); ctx.stroke();
          break;
        case 'explosion': case 'boom': case 'fire': case 'nova': {
          const rr = r * (0.35 + k * 0.65);
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
          if (f.type === 'fire') { g.addColorStop(0, 'rgba(255,240,150,0.9)'); g.addColorStop(0.5, f.color); }
          else { g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.45, f.color); }
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 7); ctx.fill();
          if (f.type === 'nova') { ctx.strokeStyle = f.color; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.arc(f.x, f.y, r * k * 1.05, 0, 7); ctx.stroke(); }
          break;
        }
        case 'ice':
          ctx.translate(f.x, f.y); ctx.fillStyle = f.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
          for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.15) * r * 0.5, Math.sin(a - 0.15) * r * 0.5); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + 0.15) * r * 0.5, Math.sin(a + 0.15) * r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          break;
        case 'spikes': {
          ctx.translate(f.x, f.y); const h = r * Math.min(1, k * 4) * 1.4;
          ctx.fillStyle = f.color; ctx.strokeStyle = G.shade(f.color, -0.4); ctx.lineWidth = 1.5;
          for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.35 - 6, 8); ctx.lineTo(i * r * 0.35, 8 - h * (1 - Math.abs(i) * 0.2)); ctx.lineTo(i * r * 0.35 + 6, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          break;
        }
        case 'beam': case 'dash': {
          ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
          ctx.lineCap = 'round';
          if (f.type === 'dash') {
            ctx.strokeStyle = f.color; ctx.lineWidth = Math.max(3, r * 0.25); ctx.shadowColor = f.color; ctx.shadowBlur = 16;
            ctx.beginPath(); ctx.moveTo(f.x, f.y);
            const n = 8; for (let i = 1; i <= n; i++) { const q = i / n; ctx.lineTo(f.x + (f.x2 - f.x) * q + G.rand(-10, 10), f.y + (f.y2 - f.y) * q + G.rand(-10, 10)); }
            ctx.stroke();
          } else {
            const w = r * (1 - k * 0.5);
            ctx.shadowColor = f.color; ctx.shadowBlur = 25;
            ctx.strokeStyle = f.color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.4; ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, w * 0.7, 0, 7); ctx.fill();
          }
          break;
        }
        case 'zap':
          ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.shadowColor = f.color; ctx.shadowBlur = 14;
          ctx.beginPath();
          f.pts.forEach((p, i) => {
            if (!i) { ctx.moveTo(p.x, p.y); return; }
            const q = f.pts[i - 1];
            for (let s = 1; s <= 4; s++) ctx.lineTo(q.x + (p.x - q.x) * s / 4 + (s < 4 ? G.rand(-8, 8) : 0), q.y + (p.y - q.y) * s / 4 + (s < 4 ? G.rand(-8, 8) : 0));
          });
          ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
          break;
        case 'bolt':
          ctx.strokeStyle = f.color; ctx.lineWidth = 4; ctx.shadowColor = f.color; ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.moveTo(f.x + G.rand(-20, 20), 0);
          for (let s = 1; s <= 6; s++) ctx.lineTo(f.x + G.rand(-14, 14) * (1 - s / 6), f.y * s / 6);
          ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.x, f.y, r * (1 - k), 0, 7); ctx.fill();
          break;
        case 'blackfire':
          ctx.translate(f.x, f.y);
          for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#1a001a' : '#5a0a5a'; ctx.beginPath(); ctx.ellipse(Math.sin(i * 2 + f.t * 8) * 8, -k * 20 - i * 4, 7, 12, 0, 0, 7); ctx.fill(); }
          break;
        case 'gather': {
          ctx.globalAlpha = 1;
          const rr = r * Math.min(1, k * 1.2);
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, f.color); g.addColorStop(1, 'rgba(100,200,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y + k * 100, rr, 0, 7); ctx.fill();
          break;
        }
        case 'ring':
          ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, r * (0.3 + k * 0.7), 0, 7); ctx.stroke();
          break;
        case 'hit':
          ctx.strokeStyle = f.color; ctx.lineWidth = 3;
          for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot, r1 = r * 0.3 * (1 + k), r2 = r * (0.6 + k * 0.6); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); ctx.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); ctx.stroke(); }
          break;
        case 'puff':
          ctx.fillStyle = f.color;
          for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * r * k, f.y + Math.sin(a) * r * k, 5 * (1 - k) + 1, 0, 7); ctx.fill(); }
          break;
      }
      ctx.restore();
    },

    drawProj(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y);
      const s = 1 + p.big * 0.35;
      ctx.shadowColor = p.color; ctx.shadowBlur = 10;
      switch (p.shape) {
        case 'rock': ctx.fillStyle = '#8a7a6a'; ctx.beginPath(); ctx.arc(0, 0, 4 * s, 0, 7); ctx.fill(); break;
        case 'disc':
          ctx.rotate(this.time * 20); ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, 10 * s, 4 * s, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); break;
        case 'star': G.drawStar(ctx, 0, 0, 7 * s, p.color); break;
        case 'nail': case 'bullet': case 'knife': case 'spear': case 'card': case 'feather': case 'ice': {
          ctx.rotate(p.ang || Math.atan2(p.vy, p.vx) || 0);
          ctx.fillStyle = p.color;
          if (p.shape === 'card') { ctx.rotate(this.time * 15); ctx.fillStyle = '#fff'; ctx.fillRect(-5, -7, 10, 14); ctx.fillStyle = p.color; ctx.fillRect(-2, -3, 4, 6); }
          else if (p.shape === 'feather') { ctx.beginPath(); ctx.ellipse(0, 0, 10, 3, 0, 0, 7); ctx.fill(); }
          else if (p.shape === 'spear') { ctx.fillStyle = '#8a6a4a'; ctx.fillRect(-14, -1.5, 18, 3); ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(12, 0); ctx.lineTo(4, 4); ctx.fill(); }
          else if (p.shape === 'ice') { ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(10, 0); ctx.lineTo(-10, 3); ctx.fill(); }
          else { ctx.beginPath(); ctx.moveTo(-8 * s, -2); ctx.lineTo(8 * s, 0); ctx.lineTo(-8 * s, 2); ctx.fill(); }
          break;
        }
        case 'sand': ctx.fillStyle = p.color; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(Math.cos(k * 1.3 + this.time * 9) * 5, Math.sin(k * 1.3 + this.time * 9) * 5, 3, 0, 7); ctx.fill(); } break;
        case 'fire': {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 10 * s);
          g.addColorStop(0, '#ffb000'); g.addColorStop(0.5, p.color === '#3a0a3a' ? '#ff5a1a' : p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 10 * s, 0, 7); ctx.fill(); break;
        }
        default: {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 8 * s);
          g.addColorStop(0, '#fff'); g.addColorStop(0.5, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 8 * s, 0, 7); ctx.fill();
        }
      }
      ctx.restore();
    },

    /* ---------- Render ---------- */
    render() {
      const ctx = this.ctx, s = G.state;
      if (!this.bg) return;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      if (this.shake > 0) ctx.translate(G.rand(-4, 4) * this.shake * 4, G.rand(-4, 4) * this.shake * 4);
      ctx.drawImage(this.bg, 0, 0, W, H);
      const T = this.time;

      for (const a of this.ambient) {
        if (a.kind === 'leaves') { ctx.fillStyle = '#5fbf4a'; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s, a.s * 0.5, a.life * 2 + a.ph, 0, 7); ctx.fill(); }
        else if (a.kind === 'bubbles') { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, 7); ctx.stroke(); }
        else if (a.kind === 'ki') { ctx.fillStyle = 'rgba(255,240,120,' + (0.4 + 0.5 * Math.sin(a.life * 5 + a.ph)) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, a.s * 0.6, 0, 7); ctx.fill(); }
        else if (a.kind === 'steam') { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, 7); ctx.fill(); }
        else if (a.kind === 'neon') { ctx.fillStyle = ['rgba(255,60,150,0.6)', 'rgba(60,240,255,0.6)', 'rgba(170,85,255,0.6)'][Math.floor(a.ph) % 3]; ctx.fillRect(a.x, a.y, 2, 2); }
        else { ctx.fillStyle = 'rgba(255,' + (90 + (a.ph * 20 | 0)) + ',60,0.8)'; ctx.fillRect(a.x, a.y, a.s, a.s); }
      }

      // portal e base
      const pin = this.posAt(28), pend = this.posAt(this.pathLen - 30);
      ctx.save(); ctx.translate(pin.x, pin.y);
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = ['#b05cff', '#ff5fa8', '#7df9ff'][i]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 22 - i * 6, T * (2 + i) + i, T * (2 + i) + i + 4.2); ctx.stroke(); }
      ctx.restore();
      ctx.save(); ctx.translate(pend.x, pend.y);
      ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#7df9ff'; ctx.beginPath(); ctx.moveTo(0, -30 + Math.sin(T * 2) * 3); ctx.lineTo(16, -6); ctx.lineTo(0, 18); ctx.lineTo(-16, -6); ctx.closePath(); ctx.fill();
      ctx.restore();
      this.pill(ctx, pend.x, pend.y + 34, '❤ ' + Math.max(0, this.lives) + '/' + MAX_LIVES, this.lives <= 5 ? '#ff4d6d' : '#ffffff');

      // domínios (embaixo de tudo)
      for (const dm of this.domains) {
        const k = dm.t / dm.dur, a = k < 0.1 ? k / 0.1 : k > 0.85 ? (1 - k) / 0.15 : 1;
        ctx.save(); ctx.globalAlpha = a * 0.55;
        const g = ctx.createRadialGradient(dm.x, dm.y, 10, dm.x, dm.y, dm.r);
        g.addColorStop(0, dm.slashes ? 'rgba(40,0,0,0.9)' : 'rgba(255,255,255,0.9)'); g.addColorStop(0.6, dm.color); g.addColorStop(1, 'rgba(0,0,0,0.2)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dm.x, dm.y, dm.r, 0, 7); ctx.fill();
        ctx.globalAlpha = a; ctx.strokeStyle = dm.slashes ? '#ff3355' : '#bfe0ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(dm.x, dm.y, dm.r, 0, 7); ctx.stroke();
        if (!dm.slashes) { for (let i = 0; i < 30; i++) { const ang = i * 2.4 + T, rr = (i * 37 % dm.r); ctx.fillStyle = '#fff'; ctx.fillRect(dm.x + Math.cos(ang) * rr, dm.y + Math.sin(ang) * rr, 2, 2); } }
        ctx.restore();
      }
      // auras do Infinito
      if (this.auras) for (const a of this.auras) { ctx.strokeStyle = 'rgba(120,160,255,0.25)'; ctx.setLineDash([4, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, T, T + 6.28); ctx.stroke(); ctx.setLineDash([]); }

      // espaços
      const nSlots = G.Game.slotCount();
      const selecting = G.UI.selUid != null;
      this.slots.forEach((sp, i) => {
        const locked = i >= nSlots, rt = this.slotRt[i];
        ctx.save(); ctx.translate(sp.x, sp.y);
        if (locked) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -3, 6, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-8, -3, 16, 12);
        } else {
          const pulse = selecting ? 0.5 + 0.5 * Math.sin(T * 6) : 0;
          ctx.fillStyle = selecting ? 'rgba(255,230,90,' + (0.25 + pulse * 0.3) + ')' : 'rgba(255,255,255,0.18)';
          ctx.beginPath(); ctx.ellipse(0, 14, 28, 11, 0, 0, 7); ctx.fill();
          ctx.setLineDash(rt.unit ? [] : [5, 5]); ctx.lineWidth = 2;
          ctx.strokeStyle = rt.unit ? G.RARITIES[G.UNITS[rt.unit.defId].rarity].color : selecting ? '#ffe65a' : 'rgba(255,255,255,0.8)';
          ctx.stroke(); ctx.setLineDash([]);
          if (!rt.unit) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'bold 18px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', 0, 20); }
        }
        ctx.restore();
      });
      const showRange = i => {
        const rt = this.slotRt[i]; if (!rt || !rt.stats) return;
        const sp = this.slots[i];
        const sup = rt.unit && G.UNITS[rt.unit.defId].role === 'support';
        ctx.fillStyle = sup ? 'rgba(77,255,136,0.08)' : 'rgba(125,249,255,0.08)'; ctx.strokeStyle = sup ? 'rgba(77,255,136,0.6)' : 'rgba(125,249,255,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, rt.stats.range, 0, 7); ctx.fill(); ctx.stroke();
      };
      if (this.hoverSlot >= 0) showRange(this.hoverSlot);
      if (selecting && this.hoverSlot >= 0 && this.hoverSlot < nSlots) {
        const u = G.Game.unitByUid(G.UI.selUid);
        if (u) { const st = G.unitStats(u), sp = this.slots[this.hoverSlot], sup = G.UNITS[u.defId].role === 'support';
          ctx.fillStyle = sup ? 'rgba(77,255,136,0.1)' : 'rgba(255,230,90,0.1)'; ctx.strokeStyle = sup ? 'rgba(77,255,136,0.7)' : 'rgba(255,230,90,0.7)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, st.range, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
      }
      if (G.UI.infoSlot != null) showRange(G.UI.infoSlot);

      // unidades
      this.slots.forEach((sp, i) => {
        const rt = this.slotRt[i]; if (!rt.unit) return;
        const u = rt.unit, d = G.UNITS[u.defId], rar = G.RARITIES[d.rarity];
        const bob = Math.sin(T * 3 + i) * 2;
        const a = rt.anim / 0.22;
        const img = G.getUnitCanvas(u.defId, u.evo);
        if (rt.cloneT > 0) {
          ctx.save(); ctx.globalAlpha = 0.5;
          for (const off of [-26, 26]) ctx.drawImage(img, sp.x + off - 30, sp.y - 44 + Math.sin(T * 5 + off) * 2, 60, 60);
          ctx.restore();
        }
        ctx.save(); ctx.translate(sp.x, sp.y + 14);
        if (u.evo >= 1) {
          const g = ctx.createRadialGradient(0, -24, 4, 0, -24, 44 + Math.sin(T * 4) * 4);
          g.addColorStop(0, G.rgba(rar.color, 0.45)); g.addColorStop(1, G.rgba(rar.color, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -24, 48, 0, 7); ctx.fill();
        }
        if (d.rarity >= 4) {
          for (let k = 0; k < 3; k++) {
            const ang = T * 2 + k * 2.1, px = Math.cos(ang) * 26, py = -20 + Math.sin(ang) * 10;
            ctx.fillStyle = d.rarity === 5 ? 'hsl(' + ((T * 120 + k * 120) % 360) + ',100%,65%)' : rar.color;
            ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 7); ctx.fill();
          }
        }
        ctx.scale(1 + a * 0.15, 1 - a * 0.1);
        ctx.drawImage(img, -36, -68 + bob, 72, 72);
        ctx.restore();
        // barrinha de carga do especial
        const ch = (rt.count % d.ult.every) / d.ult.every;
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sp.x - 16, sp.y + 26, 32, 4);
        ctx.fillStyle = ch > 0.75 ? '#ffe65a' : '#b88bff'; ctx.fillRect(sp.x - 16, sp.y + 26, 32 * ch, 4);
        if (u.evo) { ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 11px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★'.repeat(u.evo), sp.x, sp.y + 41); }
        const lv = (s.slotLvl && s.slotLvl[i]) || 0;
        if (lv) { ctx.fillStyle = lv >= G.MAX_SLOT_LVL ? '#ff5fa8' : '#3d8bff'; ctx.beginPath(); ctx.roundRect(sp.x + 14, sp.y - 46, 24, 14, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 10px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(lv >= G.MAX_SLOT_LVL ? 'MÁX' : 'Nv' + lv, sp.x + 26, sp.y - 36); }
        if (d.role) { ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.role === 'farm' ? '💰' : '💚', sp.x - 24, sp.y - 34); }
        if (u.shiny) { ctx.fillStyle = 'hsl(' + ((T * 200) % 360) + ',100%,75%)'; G.drawStar(ctx, sp.x + 20 * Math.cos(T * 3), sp.y - 30 + 10 * Math.sin(T * 3), 4, ctx.fillStyle); }
        if (rt.stun > 0) {
          ctx.fillStyle = 'rgba(150,230,255,0.45)'; ctx.beginPath(); ctx.roundRect(sp.x - 24, sp.y - 50, 48, 64, 10); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💫', sp.x, sp.y - 54);
        }
      });

      // tornados
      for (const tn of this.tornados) {
        ctx.save(); ctx.translate(tn.x, tn.y);
        if (tn.t < 0) { ctx.restore(); continue; }
        if (tn.shadow) { ctx.fillStyle = 'rgba(40,10,70,0.75)'; ctx.beginPath(); ctx.ellipse(0, -10, 14, 22, 0, 0, 7); ctx.fill(); ell2(ctx, -5, -18, '#8a5ad8'); ell2(ctx, 5, -18, '#8a5ad8'); }
        for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? (tn.shadow ? '#8a5ad8' : '#ffffff') : tn.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -i * 10 + 10, 14 + i * 7, 5 + i * 1.5, 0, T * 12 + i, T * 12 + i + 4.5); ctx.stroke(); }
        ctx.restore();
      }

      const sorted = this.enemies.slice().sort((a, b) => a.y - b.y);
      for (const e of sorted) this.drawEnemy(ctx, e);
      for (const p of this.projs) this.drawProj(ctx, p);
      // ondas cortantes (crescentes)
      for (const w of this.waves) {
        const ang = Math.atan2(w.vy, w.vx);
        ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(ang);
        ctx.shadowColor = w.color; ctx.shadowBlur = 18;
        ctx.fillStyle = w.color; ctx.beginPath(); ctx.arc(0, 0, w.w * 0.6, -1.3, 1.3); ctx.arc(-w.w * 0.25, 0, w.w * 0.55, 1.3, -1.3, true); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, w.w * 0.6, -1.2, 1.2); ctx.stroke();
        ctx.restore();
      }
      for (const f of this.fx) this.drawFx(ctx, f);

      // números
      ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      for (const f of this.floaters) {
        const k = f.t / f.dur;
        ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        const sc = k < 0.12 ? 0.6 + k / 0.12 * 0.4 : 1;
        ctx.font = '900 ' + Math.round(f.size * sc) + 'px Nunito, sans-serif';
        const hw = ctx.measureText(f.text).width / 2 + 4, fx = Math.max(hw, Math.min(W - hw, f.x)), fy = Math.max(16, f.y);
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(f.text, fx, fy);
        ctx.fillStyle = f.color; ctx.fillText(f.text, fx, fy);
      }
      ctx.globalAlpha = 1;

      if (this.rallyT > 0) this.pill(ctx, W / 2, 106, '📯 Tropas inspiradas: velocidade x1,8 (' + this.rallyT.toFixed(1) + 's)', '#ffd23d');
      // tempo parado
      if (this.timeStop > 0) {
        ctx.fillStyle = 'rgba(40,20,80,0.25)'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,230,100,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H / 2, 200 + Math.sin(T * 3) * 10, 0, 7); ctx.stroke();
        this.pill(ctx, W / 2, 80, '⏸ O TEMPO PAROU ' + this.timeStop.toFixed(1) + 's', '#ffe14a');
      }

      // HUD
      const z = this.zone, w = s.zoneWave[z];
      const wl = w <= G.WAVES_PER_ZONE ? 'Onda ' + w + '/' + G.WAVES_PER_ZONE : 'Onda ' + w + ' (infinita)';
      this.pill(ctx, 12, 18, G.ZONES[z].icon + ' ' + wl + (s.settings.repeat ? '  🔁' : ''), '#fff', 'left');
      if (this.combo >= 3) {
        ctx.save(); ctx.textAlign = 'right'; ctx.font = '36px Bangers, Impact, sans-serif';
        ctx.lineWidth = 6; ctx.strokeStyle = '#1a0a2a'; const txt = 'COMBO x' + this.combo;
        ctx.strokeText(txt, W - 16, 52); ctx.fillStyle = this.combo >= 30 ? '#ff5fa8' : this.combo >= 15 ? '#ffd23d' : '#7df9ff'; ctx.fillText(txt, W - 16, 52);
        ctx.restore();
      }
      if (this.boss) {
        const b = this.boss, bw = 420, bx = W / 2 - bw / 2, by = 40;
        ctx.fillStyle = 'rgba(10,5,20,0.75)'; ctx.beginPath(); ctx.roundRect(bx - 8, by - 26, bw + 16, 46, 10); ctx.fill();
        ctx.fillStyle = '#ff4d6d'; ctx.font = '900 15px Nunito, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('👑 ' + b.def.name, W / 2, by - 8);
        ctx.fillStyle = '#2a1030'; ctx.fillRect(bx, by, bw, 12);
        const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#ff2d55'); g.addColorStop(1, '#ff9b2f');
        ctx.fillStyle = g; ctx.fillRect(bx, by, bw * Math.max(0, b.hp / b.max), 12);
        ctx.fillStyle = '#fff'; ctx.font = '800 10px Nunito, sans-serif'; ctx.fillText(G.fmt(Math.max(0, b.hp)) + ' / ' + G.fmt(b.max), W / 2, by + 10);
        const sk = G.ZONES[this.zone].skill, prog = Math.min(1, b.d / this.pathLen), danger = prog > 0.75;
        ctx.fillStyle = 'rgba(10,5,20,0.75)'; ctx.beginPath(); ctx.roundRect(bx - 8, by + 18, bw + 16, 18, 8); ctx.fill();
        ctx.fillStyle = danger && Math.sin(this.time * 12) > 0 ? '#ff2d55' : 'rgba(255,255,255,0.25)'; ctx.fillRect(bx, by + 24, bw * prog, 6);
        ctx.fillStyle = danger ? '#ff4d6d' : '#cfc6e8'; ctx.font = '800 10px Nunito, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('Poder: ' + (G.SKILL_NAMES[sk] || 'Todos os poderes') + (b.enraged ? ' · 😡 Furioso' : ''), bx, by + 46);
        ctx.textAlign = 'right'; ctx.fillText((danger ? '⚠ PERTO DA BASE! ' : 'Caminho: ') + Math.round(prog * 100) + '%', bx + bw, by + 46);
        if (danger && Math.sin(this.time * 8) > 0) { ctx.strokeStyle = 'rgba(255,40,60,0.6)'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8); }
      }
      // prévia da próxima onda
      if ((this.phase === 'inter' || this.phase === 'idle') && this.preview && this.slotRt.some(r => r.unit)) {
        this.pill(ctx, W / 2, H - 50, this.previewText(), '#ffe65a');
        if (this.phase === 'inter') this.pill(ctx, W / 2, H - 22, 'Próxima onda em ' + Math.max(0, this.interT).toFixed(1) + 's · ⏭ Chamar agora', '#ffffff');
      }
      // medidor de dano
      if (this.meterShow) {
        const M = this.meterShow, k = M.t / M.dur, a = k > 0.85 ? (1 - k) / 0.15 : 1;
        ctx.save(); ctx.globalAlpha = a;
        const mx = 12, my = H - 30 - M.list.length * 22 - 20;
        ctx.fillStyle = 'rgba(10,5,20,0.8)'; ctx.beginPath(); ctx.roundRect(mx, my, 250, M.list.length * 22 + 26, 10); ctx.fill();
        ctx.fillStyle = '#ffd0ea'; ctx.font = '900 12px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('📊 Dano nesta onda', mx + 10, my + 16);
        M.list.forEach((it, i) => {
          const y = my + 24 + i * 22, frac = it.dmg / M.list[0].dmg;
          ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(mx + 10, y, 230, 18);
          ctx.fillStyle = G.rgba(it.col, 0.55); ctx.fillRect(mx + 10, y, 230 * frac, 18);
          ctx.fillStyle = '#fff'; ctx.font = '800 11px Nunito, sans-serif'; ctx.fillText(it.name, mx + 14, y + 13);
          ctx.textAlign = 'right'; ctx.fillText(G.fmt(it.dmg) + ' (' + Math.round(it.dmg / M.total * 100) + '%)', mx + 236, y + 13); ctx.textAlign = 'left';
        });
        ctx.restore();
      }
      if (G.paused) {
        ctx.fillStyle = 'rgba(10,5,20,0.55)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.font = '56px Bangers, Impact, sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1a0a2a';
        ctx.strokeText('⏸ PAUSADO', W / 2, H / 2); ctx.fillStyle = '#fff'; ctx.fillText('⏸ PAUSADO', W / 2, H / 2);
        ctx.font = '800 16px Nunito, sans-serif'; ctx.fillText('Toque em ⏸ ou aperte P para continuar', W / 2, H / 2 + 34);
      }
      if (this.phase === 'idle') this.pill(ctx, W / 2, H / 2, this.slotRt.some(r => r.unit) ? 'Preparando...' : '🎲 Role e posicione uma unidade para começar!', '#ffe65a');
      if (selecting) { const u = G.Game.unitByUid(G.UI.selUid); if (u) this.pill(ctx, W / 2, H - 78, 'Toque num espaço para posicionar: ' + G.unitName(u), '#ffe65a'); }

      if (this.banner) {
        const b = this.banner, k = b.t / b.dur;
        const alpha = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
        const sc = k < 0.15 ? 1.4 - k / 0.15 * 0.4 : 1;
        ctx.save(); ctx.globalAlpha = alpha; ctx.translate(W / 2, H / 2 - 40); ctx.scale(sc, sc);
        ctx.textAlign = 'center';
        ctx.font = '48px Bangers, Impact, sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1a0a2a';
        ctx.strokeText(b.text, 0, 0); ctx.fillStyle = b.color; ctx.fillText(b.text, 0, 0);
        if (b.sub) { ctx.font = '900 18px Nunito, sans-serif'; ctx.lineWidth = 5; ctx.strokeText(b.sub, 0, 30); ctx.fillStyle = '#fff'; ctx.fillText(b.sub, 0, 30); }
        ctx.restore();
      }
      if (this.cutin) this.drawCutin(ctx, this.cutin);
      if (this.flash) { ctx.globalAlpha = 0.6 * (1 - this.flash.t / this.flash.dur); ctx.fillStyle = this.flash.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    },

    /* Corte cinematográfico estilo anime ao usar especial */
    drawCutin(ctx, c) {
      const k = c.t / c.dur;
      const slide = Math.min(1, c.t / 0.15), out = k > 0.82 ? (1 - k) / 0.18 : 1;
      const rarC = c.player ? '#ff5fa8' : G.RARITIES[c.rar].color;
      ctx.save();
      ctx.globalAlpha = 0.45 * out; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = out;
      const off = (1 - slide) * -W;
      ctx.translate(off, 0);
      ctx.beginPath(); ctx.moveTo(0, 190); ctx.lineTo(W, 150); ctx.lineTo(W, 350); ctx.lineTo(0, 390); ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, G.shade(rarC, -0.6)); g.addColorStop(0.5, rarC); g.addColorStop(1, G.shade(rarC, -0.6));
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) { const y = 150 + (i * 53 % 240), x = ((i * 97 + c.t * 2400) % (W + 300)) - 150; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120 + (i % 3) * 60, y - 6); ctx.stroke(); }
      if (!c.player) ctx.drawImage(G.getUnitCanvas(c.defId, c.evo), 40, 130, 260, 260);
      else { ctx.font = '160px serif'; ctx.textAlign = 'center'; ctx.fillText('👊', 170, 330); }
      ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 190); ctx.lineTo(W, 150); ctx.moveTo(0, 390); ctx.lineTo(W, 350); ctx.stroke();
      ctx.textAlign = 'left'; ctx.lineJoin = 'round';
      if (!c.player) { ctx.font = '900 22px Nunito, sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(c.who, 330, 225); ctx.fillStyle = '#fff'; ctx.fillText(c.who, 330, 225); }
      let size = 54; ctx.font = size + 'px Bangers, Impact, sans-serif';
      while (ctx.measureText(c.name).width > 600 && size > 26) { size -= 2; ctx.font = size + 'px Bangers, Impact, sans-serif'; }
      const sc = 1 + Math.max(0, 0.3 - c.t) * 1.5;
      ctx.save(); ctx.translate(330, 290); ctx.scale(sc, sc);
      ctx.lineWidth = 9; ctx.strokeStyle = '#1a0a2a'; ctx.strokeText(c.name, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillText(c.name, 0, 0);
      ctx.restore();
      ctx.restore();
    },

    pill(ctx, x, y, text, color, align) {
      ctx.font = '800 14px Nunito, sans-serif';
      const w = ctx.measureText(text).width + 20;
      const bx = Math.max(6, Math.min(W - w - 6, align === 'left' ? x : x - w / 2));
      ctx.fillStyle = 'rgba(15,8,30,0.7)'; ctx.beginPath(); ctx.roundRect(bx, y - 12, w, 24, 12); ctx.fill();
      ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.fillText(text, bx + 10, y + 5);
    }
  };

  function ell2(ctx, x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
  function line2(ctx, x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
})();
