/* Batalha: mapa em Canvas, caminho (tapete vermelho), espaços, inimigos, ataques e efeitos */
window.G = window.G || {};

(function () {
  const W = 960, H = 540;
  const PATHS = [
    [[-40, 110], [260, 110], [260, 420], [560, 420], [560, 140], [800, 140], [800, 440], [1000, 440]],
    [[-40, 270], [180, 270], [180, 90], [460, 90], [460, 450], [740, 450], [740, 200], [1000, 200]],
    [[-40, 450], [220, 450], [220, 110], [480, 110], [480, 340], [720, 340], [720, 90], [1000, 90]],
    [[470, -40], [470, 120], [150, 120], [150, 420], [800, 420], [800, 170], [1000, 170]],
    [[-40, 90], [820, 90], [820, 260], [140, 260], [140, 440], [1000, 440]]
  ];
  const MAX_LIVES = 20;

  const B = G.Battle = {
    W, H, enemies: [], projs: [], fx: [], floaters: [], ambient: [], slots: [], slotRt: [],
    time: 0, phase: 'idle', spawnQ: [], spawnT: 0, interT: 0, banner: null, lives: MAX_LIVES,
    mouse: null, hoverSlot: -1, dirty: true, scale: 1, shake: 0, eid: 1,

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
      this.enemies = []; this.projs = []; this.fx = []; this.floaters = []; this.spawnQ = [];
      this.lives = MAX_LIVES; this.phase = 'idle'; this.boss = null; this.banner = null;
      this.ambient = [];
      for (let i = 0; i < 40; i++) this.ambient.push(this.newAmbient(true));
      this.dirty = true;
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
      for (const s of this.segs) {
        if (d <= s.start + s.len) { const dx = (s.b.x - s.a.x) / s.len, dy = (s.b.y - s.a.y) / s.len; return { x: -dy, y: dx }; }
      }
      return { x: 0, y: 1 };
    },
    distToPath(x, y) {
      let best = 1e9;
      for (const s of this.segs) {
        const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
        let t = ((x - s.a.x) * dx + (y - s.a.y) * dy) / (s.len * s.len);
        t = Math.max(0, Math.min(1, t));
        best = Math.min(best, Math.hypot(x - (s.a.x + dx * t), y - (s.a.y + dy * t)));
      }
      return best;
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
      this.slotRt = slots.map(() => ({ cd: 0, anim: 0, stun: 0, stats: null, uid: null }));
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
      const hp = 12 * Math.pow(5, z) * Math.pow(1.12, w - 1);
      const gold = 3 * Math.pow(10, z) * Math.pow(1.07, w - 1);
      const count = Math.min(22, 6 + Math.floor(w * 0.6));
      const speed = 42 + z * 4 + Math.min(18, w * 0.5);
      return { hp, gold, count, speed };
    },
    startWave() {
      const s = G.state, z = this.zone, w = s.zoneWave[z];
      const p = this.waveParams(z, w), Z = G.ZONES[z];
      const isBoss = w % 10 === 0;
      this.spawnQ = [];
      if (isBoss) {
        this.spawnQ.push({ boss: true, hp: p.hp * (w >= 20 ? 45 : 30), gold: p.gold * 40, speed: 24 + z * 2, def: Z.boss, r: 34 });
        for (let i = 0; i < Math.floor(p.count / 2); i++) this.spawnQ.push({ hp: p.hp, gold: p.gold, speed: p.speed, def: Z.enemy, r: 15 });
        this.showBanner('CHEFÃO!', Z.boss.name, '#ff4d6d', 2.6);
        G.Sfx.boss();
      } else {
        for (let i = 0; i < p.count; i++) {
          const fast = w >= 3 && i % 4 === 3;
          this.spawnQ.push(fast
            ? { hp: p.hp * 0.6, gold: p.gold * 1.2, speed: p.speed * 1.55, def: Z.fast, r: 12 }
            : { hp: p.hp, gold: p.gold, speed: p.speed, def: Z.enemy, r: 15 });
        }
        this.showBanner('ONDA ' + w, Z.name, '#ffffff', 1.4);
        G.Sfx.wave();
      }
      this.spawnT = 0.3; this.phase = 'spawning';
      G.bus.emit('wave');
    },
    spawn(q) {
      const e = {
        id: this.eid++, d: 0, hp: q.hp, max: q.hp, speed: q.speed, gold: q.gold, def: q.def, r: q.r,
        boss: !!q.boss, flash: 0, wob: Math.random() * 6, skillT: 5, dashT: 0, x: 0, y: 0
      };
      const p = this.posAt(0); e.x = p.x; e.y = p.y;
      if (e.boss) this.boss = e;
      this.enemies.push(e);
      return e;
    },
    waveCleared() {
      const s = G.state, z = this.zone, w = s.zoneWave[z];
      const bonus = this.waveParams(z, w).gold * 4 * G.Game.goldMult();
      G.Game.addGold(bonus);
      this.floater('+' + G.fmt(bonus) + ' bônus', W / 2, 90, '#ffd23d', 26, 1.6);
      s.zoneBest[z] = Math.max(s.zoneBest[z], w);
      this.lives = Math.min(MAX_LIVES, this.lives + 2);
      if (w % 10 === 0) this.lives = MAX_LIVES;
      if (w === G.WAVES_PER_ZONE && !s.zoneCleared[z]) {
        s.zoneCleared[z] = true;
        if (z < G.ZONES.length - 1) {
          G.UI.toast('🎉 Zona concluída! "' + G.ZONES[z + 1].name + '" pode ser desbloqueada na aba Zonas.', '#ffd23d', 6000);
          G.UI.markTab('zones');
        } else G.UI.toast('👑 Você conquistou o Castelo Sombrio! Continue nas ondas infinitas ou faça Prestígio.', '#ffd23d', 6000);
      }
      if (!s.settings.repeat) s.zoneWave[z] = w + 1;
      this.phase = 'inter'; this.interT = 1.5;
      G.bus.emit('wave');
    },
    defeat() {
      const s = G.state, z = this.zone, w = s.zoneWave[z];
      this.enemies = []; this.projs = []; this.spawnQ = []; this.boss = null;
      const back = w % 10 === 0 ? 1 : 2;
      s.zoneWave[z] = Math.max(1, w - back);
      this.lives = MAX_LIVES;
      this.showBanner('DEFESA ROMPIDA!', 'Recuando para a onda ' + s.zoneWave[z] + '. Role unidades mais fortes!', '#ff4d6d', 3);
      G.Sfx.error();
      this.phase = 'inter'; this.interT = 3;
      G.bus.emit('wave');
    },

    /* ---------- Combate ---------- */
    damage(e, amount, crit, src) {
      if (e.hp <= 0) return;
      e.hp -= amount; e.flash = 0.12;
      if (this.floaters.length < 70 || crit || src === 'click')
        this.floater(G.fmt(amount) + (crit ? '!' : ''), e.x + G.rand(-10, 10), e.y - e.r - 6,
          src === 'click' ? '#7df9ff' : crit ? '#ff9b2f' : '#ffffff', crit ? 22 : src === 'click' ? 19 : 15, 0.8);
      if (e.hp <= 0) this.kill(e, src);
    },
    kill(e, src) {
      const s = G.state;
      const goldMul = (src && src.gold) || 1;
      const gold = e.gold * G.Game.goldMult() * goldMul;
      G.Game.addGold(gold);
      s.stats.kills++;
      this.floater('+' + G.fmt(gold), e.x, e.y - 10, '#ffd23d', e.boss ? 28 : 16, 1.1, true);
      this.addFx('puff', e.x, e.y, e.def.color, e.r * 1.8, 0.4);
      G.Sfx.coin();
      if (e.boss) {
        this.boss = null;
        s.stats.bosses++;
        const shards = 1 + this.zone + (s.zoneWave[this.zone] > G.WAVES_PER_ZONE ? 1 : 0);
        s.shards += shards;
        this.showBanner('CHEFÃO DERROTADO!', '+' + shards + ' 💎 Fragmentos de Traço', '#ffd23d', 2.8);
        G.Sfx.win();
        for (let i = 0; i < 4; i++) this.addFx('ring', e.x, e.y, '#ffd23d', 40 + i * 30, 0.6 + i * 0.15);
        if (!s.firstBossBoost) { s.firstBossBoost = true; G.Game.activateBoost(5, true); }
        else if (Math.random() < 0.3) G.Game.activateBoost(3, true);
      }
      this.enemies = this.enemies.filter(x => x !== e);
    },
    clickAt(p) {
      let best = null, bd = 1e9;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < e.r + 16 && d < bd) { bd = d; best = e; }
      }
      if (!best) return false;
      const crit = Math.random() < 0.08;
      const dmg = G.Game.clickDmg() * (crit ? 2 : 1);
      G.state.stats.clicks++;
      this.addFx('hit', p.x, p.y, '#7df9ff', 22, 0.25);
      G.Sfx.click();
      this.damage(best, dmg, crit, 'click');
      G.bus.emit('click');
      return true;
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
        rt.uid = u ? uid : null; rt.unit = u; rt.stats = u ? G.unitStats(u) : null;
      }
      this.dirty = false;
    },

    updateUnits(dt) {
      for (let i = 0; i < this.slots.length; i++) {
        const rt = this.slotRt[i];
        if (!rt.unit) continue;
        rt.anim = Math.max(0, rt.anim - dt);
        if (rt.stun > 0) { rt.stun -= dt; continue; }
        rt.cd -= dt;
        if (rt.cd > 0) continue;
        const st = rt.stats, sp = this.slots[i];
        let target = null;
        for (const e of this.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - sp.x, e.y - sp.y) <= st.range + e.r * 0.5 && (!target || e.d > target.d)) target = e;
        }
        if (!target) { rt.cd = 0.05; continue; }
        rt.cd = 1 / st.spd; rt.anim = 0.22;
        const crit = st.crit > 0 && Math.random() < st.crit;
        const dmg = st.dmg * (crit ? st.critMult : 1);
        const color = G.UNITS[rt.unit.defId].look.eye;
        if (st.type === 'melee') {
          this.addFx('slash', target.x, target.y, color, 26 + rt.unit.evo * 6, 0.22);
          G.Sfx.hit();
          this.damage(target, dmg, crit, st);
        } else if (st.type === 'proj') {
          this.projs.push({ x: sp.x, y: sp.y - 20, t: target, dmg, crit, color, src: st, speed: 560, big: rt.unit.evo });
        } else {
          const R = 62 + rt.unit.evo * 10;
          this.addFx('boom', target.x, target.y, color, R, 0.35);
          G.Sfx.boom();
          const tx = target.x, ty = target.y;
          for (const e of this.enemies.slice()) if (Math.hypot(e.x - tx, e.y - ty) <= R + e.r * 0.5) this.damage(e, dmg, crit, st);
        }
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

    update(dt) {
      this.time += dt;
      if (this.dirty) this.refreshSlots();
      const s = G.state, z = this.zone;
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
      if ((this.phase === 'fighting') && this.enemies.length === 0) this.waveCleared();

      // inimigos
      for (const e of this.enemies.slice()) {
        e.flash = Math.max(0, e.flash - dt);
        e.wob += dt * (e.speed / 12);
        let sp = e.speed;
        if (e.dashT > 0) { e.dashT -= dt; sp *= 3; }
        e.d += sp * dt;
        const p = this.posAt(e.d); e.x = p.x; e.y = p.y;
        if (e.boss) { e.skillT -= dt; if (e.skillT <= 0) { e.skillT = 6; this.bossSkill(e); } }
        if (e.d >= this.pathLen) {
          this.enemies = this.enemies.filter(x => x !== e);
          if (e.boss) this.boss = null;
          this.lives -= e.boss ? 999 : 1;
          G.Sfx.leak(); this.shake = 0.25;
          if (this.lives <= 0) { this.defeat(); break; }
        }
      }
      this.updateUnits(dt);

      // projéteis
      for (const p of this.projs) {
        const t = p.t;
        if (!this.enemies.includes(t)) { p.dead = true; continue; }
        const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
        const step = p.speed * dt;
        if (d <= step + t.r * 0.6) { p.dead = true; this.addFx('hit', t.x, t.y, p.color, 16, 0.2); G.Sfx.hit(); this.damage(t, p.dmg, p.crit, p.src); }
        else { p.x += dx / d * step; p.y += dy / d * step; }
      }
      this.projs = this.projs.filter(p => !p.dead);
      for (const f of this.fx) f.t += dt;
      this.fx = this.fx.filter(f => f.t < f.dur);
      for (const f of this.floaters) { f.t += dt; f.y += f.vy * dt; f.vy *= 0.96; }
      this.floaters = this.floaters.filter(f => f.t < f.dur);
      if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
      this.shake = Math.max(0, this.shake - dt);
      for (const a of this.ambient) {
        a.x += a.vx * dt; a.y += a.vy * dt; a.life += dt;
        if (a.x < -20 || a.x > W + 20 || a.y < -20 || a.y > H + 20 || a.life > a.max) Object.assign(a, this.newAmbient(false));
      }
    },

    /* ---------- Efeitos ---------- */
    addFx(type, x, y, color, r, dur) { if (this.fx.length < 120) this.fx.push({ type, x, y, color, r, dur, t: 0, rot: Math.random() * 6 }); },
    floater(text, x, y, color, size, dur, gold) { this.floaters.push({ text, x, y, color, size, dur, t: 0, vy: gold ? -50 : -70 }); },
    showBanner(text, sub, color, dur) { this.banner = { text, sub, color, dur, t: 0 }; },
    newAmbient(init) {
      const kind = G.ZONES[this.zone].ambient;
      const a = { kind, x: Math.random() * W, y: init ? Math.random() * H : -10, vx: 0, vy: 0, life: 0, max: 20, s: G.rand(2, 5), ph: Math.random() * 6 };
      if (kind === 'petals') { a.vx = G.rand(10, 40); a.vy = G.rand(15, 35); }
      else if (kind === 'sand') { a.x = init ? a.x : -10; a.y = Math.random() * H; a.vx = G.rand(80, 160); a.vy = G.rand(-5, 5); a.s = G.rand(1, 2.5); }
      else if (kind === 'fireflies') { a.y = Math.random() * H; a.vx = G.rand(-12, 12); a.vy = G.rand(-12, 12); a.max = G.rand(4, 9); }
      else if (kind === 'snow') { a.vx = G.rand(-10, 10); a.vy = G.rand(25, 55); }
      else { a.y = init ? a.y : H + 10; a.vx = G.rand(-10, 10); a.vy = G.rand(-40, -20); a.s = G.rand(1.5, 3.5); }
      return a;
    },

    /* ---------- Fundo pré-renderizado ---------- */
    renderBackground(z) {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const ctx = c.getContext('2d'); ctx.scale(2, 2);
      const rnd = (() => { let sd = 1234 + z * 99; return () => (sd = (sd * 9301 + 49297) % 233280) / 233280; })();
      const grad = (a, b) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
      if (z === 0) {
        ctx.fillStyle = grad('#8fe36b', '#4fb54a'); ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 260; i++) { ctx.fillStyle = rnd() < 0.5 ? 'rgba(40,120,40,0.35)' : 'rgba(200,255,150,0.3)'; ctx.fillRect(rnd() * W, rnd() * H, 2, 5); }
        for (let i = 0; i < 40; i++) { ctx.fillStyle = ['#fff', '#ffe36b', '#ff9ccf'][i % 3]; ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 2.5, 0, 7); ctx.fill(); }
      } else if (z === 1) {
        ctx.fillStyle = grad('#ffd98a', '#e7a94f'); ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(200,130,50,0.25)'; ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 120, 30, 0, 0, 7); ctx.fill(); }
        for (let i = 0; i < 120; i++) { ctx.fillStyle = 'rgba(150,90,30,0.3)'; ctx.fillRect(rnd() * W, rnd() * H, 3, 2); }
      } else if (z === 2) {
        ctx.fillStyle = grad('#243b2f', '#16231d'); ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 18; i++) { ctx.fillStyle = 'rgba(120,80,200,0.12)'; ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 140, 50, 0, 0, 7); ctx.fill(); }
        for (let i = 0; i < 200; i++) { ctx.fillStyle = 'rgba(80,140,90,0.3)'; ctx.fillRect(rnd() * W, rnd() * H, 2, 5); }
      } else if (z === 3) {
        ctx.fillStyle = grad('#e9f6ff', '#b9dcf3'); ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 90, 25, 0, 0, 7); ctx.fill(); }
        for (let i = 0; i < 100; i++) { ctx.fillStyle = 'rgba(120,170,210,0.35)'; ctx.fillRect(rnd() * W, rnd() * H, 3, 3); }
      } else {
        ctx.fillStyle = grad('#2a1440', '#0f0618'); ctx.fillRect(0, 0, W, H);
        // lua
        ctx.fillStyle = 'rgba(255,240,220,0.9)'; ctx.beginPath(); ctx.arc(880, 60, 34, 0, 7); ctx.fill();
        ctx.fillStyle = '#2a1440'; ctx.beginPath(); ctx.arc(866, 52, 30, 0, 7); ctx.fill();
        // piso de pedra
        ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
        for (let y = 0; y < H; y += 30) for (let x = (y / 30) % 2 * 30; x < W; x += 60) ctx.strokeRect(x, y, 60, 30);
      }
      // decorações que evitam o caminho
      const deco = (fn, n, minD) => {
        let placed = 0, tries = 0;
        while (placed < n && tries++ < 600) {
          const x = rnd() * W, y = rnd() * H;
          if (this.distToPath(x, y) < minD) continue;
          if (this.slots.some(s => Math.hypot(s.x - x, s.y - y) < 48)) continue;
          fn(x, y); placed++;
        }
      };
      if (z === 0) deco((x, y) => {
        ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 4, y - 4, 8, 22);
        for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ffb7d5', '#ff9cc6', '#ffd1e4'][i % 3]; ctx.beginPath(); ctx.arc(x + Math.cos(i) * 14, y - 10 + Math.sin(i * 2) * 8, 14, 0, 7); ctx.fill(); }
      }, 11, 60);
      if (z === 1) deco((x, y) => {
        if (rnd() < 0.4) { ctx.fillStyle = '#d9a650'; ctx.beginPath(); ctx.moveTo(x - 34, y + 20); ctx.lineTo(x, y - 24); ctx.lineTo(x + 34, y + 20); ctx.fill(); ctx.fillStyle = '#c28c3c'; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x + 34, y + 20); ctx.lineTo(x + 8, y + 20); ctx.fill(); }
        else { ctx.fillStyle = '#3f9a4f'; ctx.beginPath(); ctx.roundRect(x - 5, y - 20, 10, 34, 5); ctx.fill(); ctx.beginPath(); ctx.roundRect(x - 15, y - 8, 8, 14, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(x + 7, y - 14, 8, 14, 4); ctx.fill(); }
      }, 10, 60);
      if (z === 2) deco((x, y) => {
        ctx.fillStyle = '#3b2a22'; ctx.fillRect(x - 4, y, 8, 18);
        ctx.fillStyle = ['#1d4a34', '#245c40', '#183d2b'][Math.floor(rnd() * 3)];
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 22 + i * 4, y + 4 - i * 12); ctx.lineTo(x, y - 26 - i * 12); ctx.lineTo(x + 22 - i * 4, y + 4 - i * 12); ctx.fill(); }
      }, 16, 58);
      if (z === 3) deco((x, y) => {
        ctx.fillStyle = '#8fb3cc'; ctx.beginPath(); ctx.moveTo(x - 40, y + 20); ctx.lineTo(x - 4, y - 34); ctx.lineTo(x + 36, y + 20); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 16, y - 16); ctx.lineTo(x - 4, y - 34); ctx.lineTo(x + 10, y - 14); ctx.lineTo(x, y - 18); ctx.lineTo(x - 8, y - 12); ctx.fill();
      }, 9, 64);
      if (z === 4) deco((x, y) => {
        // torre do castelo
        ctx.fillStyle = '#1c0f2a'; ctx.fillRect(x - 14, y - 30, 28, 50);
        for (let i = 0; i < 3; i++) ctx.fillRect(x - 14 + i * 11, y - 38, 6, 8);
        ctx.fillStyle = '#ffb347'; ctx.fillRect(x - 3, y - 18, 6, 9);
      }, 9, 62);

      // tapete vermelho
      ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
      const stroke = (w, col, dash) => {
        ctx.beginPath(); this.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.lineWidth = w; ctx.strokeStyle = col; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
      };
      stroke(66, 'rgba(0,0,0,0.25)');
      stroke(60, '#d9a520');
      stroke(52, '#a3122a');
      stroke(44, '#c41b37');
      stroke(2, 'rgba(255,215,120,0.55)', [10, 12]);
      return c;
    },

    /* ---------- Desenho ---------- */
    drawEnemy(ctx, e) {
      const k = e.def.kind, col = e.def.color, r = e.r, t = e.wob;
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, r * 0.9, r * 0.9, r * 0.28, 0, 0, 7); ctx.fill();
      const dark = G.shade(col, -0.4);
      ctx.lineWidth = 2; ctx.strokeStyle = dark;
      if (k === 'blob') {
        const sq = Math.sin(t * 2) * 0.12;
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, r * 0.15, r * (1 + sq), r * (0.85 - sq), 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.25, r * 0.25, r * 0.15, -0.5, 0, 7); ctx.fill();
      } else if (k === 'mummy') {
        ctx.translate(0, Math.sin(t * 2) * 1.5);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.75, -r, r * 1.5, r * 1.9, r * 0.5); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = G.shade(col, -0.2); ctx.lineWidth = 1.5;
        for (let i = -2; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.7, i * r * 0.28); ctx.lineTo(r * 0.7, i * r * 0.28 + r * 0.12); ctx.stroke(); }
      } else if (k === 'ghost') {
        ctx.translate(0, Math.sin(t * 2) * 4 - 4);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -r * 0.1, r, Math.PI, 0);
        for (let i = 0; i <= 4; i++) ctx.lineTo(r - i * r * 0.5, r * 0.8 + (i % 2 ? -r * 0.3 : 0) + Math.sin(t * 4 + i) * 2);
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
      } else if (k === 'golem') {
        ctx.translate(0, Math.abs(Math.sin(t * 2)) * -2);
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-r, r * 0.8); ctx.lineTo(-r * 0.9, -r * 0.5); ctx.lineTo(-r * 0.3, -r); ctx.lineTo(r * 0.5, -r * 0.9); ctx.lineTo(r, -r * 0.2); ctx.lineTo(r * 0.85, r * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.4); ctx.lineTo(-r * 0.2, -r * 0.8); ctx.lineTo(-r * 0.1, -r * 0.4); ctx.fill();
      } else { // knight
        ctx.translate(0, Math.sin(t * 3) * 1.5);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.6, r * 0.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = G.shade(col, 0.25); ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.7, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.moveTo(0, -r * 1.25); ctx.lineTo(r * 0.25, -r * 0.6); ctx.lineTo(-r * 0.25, -r * 0.6); ctx.fill();
      }
      // olhos
      const eyeY = k === 'blob' ? 0 : k === 'knight' ? -r * 0.4 : -r * 0.25;
      const eyeC = k === 'knight' || k === 'ghost' && e.boss ? '#ff3355' : '#1d1226';
      for (const s of [-1, 1]) {
        ctx.fillStyle = k === 'knight' ? '#000' : '#fff';
        ctx.beginPath(); ctx.ellipse(s * r * 0.33, eyeY, r * 0.2, r * 0.26, 0, 0, 7); ctx.fill();
        ctx.fillStyle = eyeC; ctx.beginPath(); ctx.arc(s * r * 0.33 + r * 0.05, eyeY + r * 0.04, r * 0.12, 0, 7); ctx.fill();
      }
      // sobrancelhas bravas
      ctx.strokeStyle = '#1d1226'; ctx.lineWidth = Math.max(1.5, r * 0.09);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.55, eyeY - r * 0.38); ctx.lineTo(s * r * 0.12, eyeY - r * 0.22); ctx.stroke(); }
      if (e.boss) {
        ctx.fillStyle = '#ffd23d'; ctx.strokeStyle = '#9c6a00'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.85); ctx.lineTo(-r * 0.6, -r * 1.35); ctx.lineTo(-r * 0.25, -r * 1.08); ctx.lineTo(0, -r * 1.45); ctx.lineTo(r * 0.25, -r * 1.08); ctx.lineTo(r * 0.6, -r * 1.35); ctx.lineTo(r * 0.55, -r * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      if (e.flash > 0) { ctx.globalAlpha = e.flash * 5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore();
      // barra de vida
      const bw = e.boss ? 70 : 32, by = e.y - r - (e.boss ? 26 : 12);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 6);
      const pct = Math.max(0, e.hp / e.max);
      ctx.fillStyle = pct > 0.5 ? '#4dff88' : pct > 0.25 ? '#ffd23d' : '#ff4d6d';
      ctx.fillRect(e.x - bw / 2, by, bw * pct, 4);
    },

    render() {
      const ctx = this.ctx, s = G.state;
      if (!this.bg) return;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      if (this.shake > 0) ctx.translate(G.rand(-4, 4) * this.shake * 4, G.rand(-4, 4) * this.shake * 4);
      ctx.drawImage(this.bg, 0, 0, W, H);
      const T = this.time;

      // ambiente
      for (const a of this.ambient) {
        if (a.kind === 'petals') { ctx.fillStyle = '#ffc2dd'; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s, a.s * 0.6, a.life * 2 + a.ph, 0, 7); ctx.fill(); }
        else if (a.kind === 'sand') { ctx.fillStyle = 'rgba(255,240,200,0.6)'; ctx.fillRect(a.x, a.y, a.s * 4, a.s * 0.6); }
        else if (a.kind === 'fireflies') { ctx.fillStyle = 'rgba(200,255,140,' + (0.4 + 0.5 * Math.sin(a.life * 4 + a.ph)) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, a.s * 0.7, 0, 7); ctx.fill(); }
        else if (a.kind === 'snow') { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(a.x, a.y, a.s * 0.7, 0, 7); ctx.fill(); }
        else { ctx.fillStyle = 'rgba(255,' + (90 + (a.ph * 20 | 0)) + ',60,0.8)'; ctx.fillRect(a.x, a.y, a.s, a.s); }
      }

      // portal de entrada e base
      const pin = this.posAt(28), pend = this.posAt(this.pathLen - 30);
      ctx.save(); ctx.translate(pin.x, pin.y);
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = ['#b05cff', '#ff5fa8', '#7df9ff'][i]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 22 - i * 6, T * (2 + i) + i, T * (2 + i) + i + 4.2); ctx.stroke(); }
      ctx.restore();
      ctx.save(); ctx.translate(pend.x, pend.y);
      ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#7df9ff'; ctx.beginPath(); ctx.moveTo(0, -30 + Math.sin(T * 2) * 3); ctx.lineTo(16, -6); ctx.lineTo(0, 18); ctx.lineTo(-16, -6); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(7, -6); ctx.lineTo(0, 4); ctx.fill();
      ctx.restore();
      this.pill(ctx, pend.x, pend.y + 34, '❤ ' + Math.max(0, this.lives) + '/' + MAX_LIVES, this.lives <= 5 ? '#ff4d6d' : '#ffffff');

      // espaços
      const nSlots = G.Game.slotCount();
      const selecting = G.UI.selUid != null;
      this.slots.forEach((sp, i) => {
        const locked = i >= nSlots, rt = this.slotRt[i];
        ctx.save(); ctx.translate(sp.x, sp.y);
        if (locked) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -3, 6, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-8, -3, 16, 12);
        } else {
          const pulse = selecting ? 0.5 + 0.5 * Math.sin(T * 6) : 0;
          ctx.fillStyle = selecting ? 'rgba(255,230,90,' + (0.25 + pulse * 0.3) + ')' : 'rgba(255,255,255,0.18)';
          ctx.beginPath(); ctx.ellipse(0, 14, 28, 11, 0, 0, 7); ctx.fill();
          ctx.setLineDash(rt.unit ? [] : [5, 5]); ctx.lineWidth = 2;
          ctx.strokeStyle = rt.unit ? G.RARITIES[G.UNITS[rt.unit.defId].rarity].color : selecting ? '#ffe65a' : 'rgba(255,255,255,0.8)';
          ctx.stroke(); ctx.setLineDash([]);
          if (!rt.unit) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = 'bold 18px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', 0, 20); }
        }
        ctx.restore();
      });

      // alcance (hover / selecionado)
      const showRange = i => {
        const rt = this.slotRt[i]; if (!rt || !rt.stats) return;
        const sp = this.slots[i];
        ctx.fillStyle = 'rgba(125,249,255,0.08)'; ctx.strokeStyle = 'rgba(125,249,255,0.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, rt.stats.range, 0, 7); ctx.fill(); ctx.stroke();
      };
      if (this.hoverSlot >= 0) showRange(this.hoverSlot);
      if (G.UI.infoSlot != null) showRange(G.UI.infoSlot);

      // unidades
      this.slots.forEach((sp, i) => {
        const rt = this.slotRt[i]; if (!rt.unit) return;
        const u = rt.unit, d = G.UNITS[u.defId], rar = G.RARITIES[d.rarity];
        const bob = Math.sin(T * 3 + i) * 2;
        const a = rt.anim / 0.22;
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
        ctx.drawImage(G.getUnitCanvas(u.defId, u.evo), -36, -66 + bob, 72, 72);
        ctx.restore();
        if (u.evo) { ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★'.repeat(u.evo), sp.x, sp.y + 34); }
        if (rt.stun > 0) {
          ctx.fillStyle = 'rgba(150,230,255,0.45)'; ctx.beginPath(); ctx.roundRect(sp.x - 24, sp.y - 50, 48, 64, 10); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❄', sp.x, sp.y - 54);
        }
      });

      // inimigos
      const sorted = this.enemies.slice().sort((a, b) => a.y - b.y);
      for (const e of sorted) this.drawEnemy(ctx, e);

      // projéteis
      for (const p of this.projs) {
        ctx.save(); ctx.shadowColor = p.color; ctx.shadowBlur = 10;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3 + p.big, 0, 7); ctx.fill();
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 5.5 + p.big * 1.5, 0, 7); ctx.globalAlpha = 0.6; ctx.fill();
        ctx.restore();
      }

      // efeitos
      for (const f of this.fx) {
        const k = f.t / f.dur;
        ctx.save(); ctx.globalAlpha = 1 - k;
        if (f.type === 'slash') {
          ctx.translate(f.x, f.y); ctx.rotate(f.rot);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - k) + 1; ctx.shadowColor = f.color; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(0, 0, f.r * (0.6 + k * 0.5), -0.9, 0.9); ctx.stroke();
          ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, f.r * (0.5 + k * 0.5), -0.7, 0.7); ctx.stroke();
        } else if (f.type === 'boom') {
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (0.4 + k * 0.6));
          g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, f.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + k * 0.6), 0, 7); ctx.fill();
        } else if (f.type === 'ring') {
          ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + k * 0.7), 0, 7); ctx.stroke();
        } else if (f.type === 'hit') {
          ctx.strokeStyle = f.color; ctx.lineWidth = 3;
          for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot, r1 = f.r * 0.3 * (1 + k), r2 = f.r * (0.6 + k * 0.6); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); ctx.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); ctx.stroke(); }
        } else if (f.type === 'puff') {
          ctx.fillStyle = f.color;
          for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.rot; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * f.r * k, f.y + Math.sin(a) * f.r * k, 5 * (1 - k) + 1, 0, 7); ctx.fill(); }
        }
        ctx.restore();
      }

      // números flutuantes
      ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      for (const f of this.floaters) {
        const k = f.t / f.dur;
        ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        const sc = k < 0.12 ? 0.6 + k / 0.12 * 0.4 : 1;
        ctx.font = '900 ' + Math.round(f.size * sc) + 'px Nunito, sans-serif';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      // HUD
      const z = this.zone, w = s.zoneWave[z];
      const wl = w <= G.WAVES_PER_ZONE ? 'Onda ' + w + '/' + G.WAVES_PER_ZONE : 'Onda ' + w + ' (infinita)';
      this.pill(ctx, 12, 18, G.ZONES[z].icon + ' ' + wl + (s.settings.repeat ? '  🔁' : ''), '#fff', 'left');

      if (this.boss) {
        const b = this.boss, bw = 420, bx = W / 2 - bw / 2, by = 40;
        ctx.fillStyle = 'rgba(10,5,20,0.75)'; ctx.beginPath(); ctx.roundRect(bx - 8, by - 26, bw + 16, 46, 10); ctx.fill();
        ctx.fillStyle = '#ff4d6d'; ctx.font = '900 15px Nunito, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('👑 ' + b.def.name, W / 2, by - 8);
        ctx.fillStyle = '#2a1030'; ctx.fillRect(bx, by, bw, 12);
        const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#ff2d55'); g.addColorStop(1, '#ff9b2f');
        ctx.fillStyle = g; ctx.fillRect(bx, by, bw * Math.max(0, b.hp / b.max), 12);
        ctx.fillStyle = '#fff'; ctx.font = '800 10px Nunito, sans-serif'; ctx.fillText(G.fmt(Math.max(0, b.hp)) + ' / ' + G.fmt(b.max), W / 2, by + 10);
      }

      if (this.phase === 'idle') {
        this.pill(ctx, W / 2, H / 2, this.slotRt.some(r => r.unit) ? 'Preparando...' : '🎲 Role e posicione uma unidade para começar!', '#ffe65a');
      }
      if (selecting) {
        const u = G.Game.unitByUid(G.UI.selUid);
        if (u) this.pill(ctx, W / 2, H - 22, 'Toque num espaço para posicionar: ' + G.unitName(u), '#ffe65a');
      }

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
    },

    pill(ctx, x, y, text, color, align) {
      ctx.font = '800 14px Nunito, sans-serif';
      const w = ctx.measureText(text).width + 20;
      const bx = Math.max(6, Math.min(W - w - 6, align === 'left' ? x : x - w / 2));
      ctx.fillStyle = 'rgba(15,8,30,0.7)'; ctx.beginPath(); ctx.roundRect(bx, y - 12, w, 24, 12); ctx.fill();
      ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.fillText(text, bx + 10, y + 5);
    }
  };
})();
