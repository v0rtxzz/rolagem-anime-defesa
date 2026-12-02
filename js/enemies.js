/* Inimigos: dano, resistências, status, chefões (fúria e poderes) e desenho dos inimigos (parte do G.Battle) */
window.G = window.G || {};

(function () {
  const W = 960, H = 540, MAX_LIVES = 20;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function ell2(ctx, x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
  function line2(ctx, x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  Object.assign(G.Battle, {
    damage(e, amount, crit, src, quiet) {
      if (!e || e.hp <= 0) return;
      if (e.elite > 0 && src && !quiet) { e.elite--; this.floater('🛡 bloqueou', e.x, e.y - e.r - 14, '#ffd23d', 13, 0.6); this.addFx('ring', e.x, e.y, '#ffd23d', e.r + 10, 0.25); return; }
      let resisted = false;
      if (e.barrierT > 0 && src !== 'true') { amount *= 0.15; if (!quiet && Math.random() < 0.15) this.floater('barreira', e.x, e.y - e.r - 20, '#9fe8ff', 12, 0.5); }
      if (src && typeof src === 'object') {
        if (e.armor && src.el === 'F') { amount *= 0.4; resisted = true; }
        if (e.shield && src.el === 'E' && !src.antiMagic) { amount *= 0.4; resisted = true; }
        if (e.shield && src.antiMagic) amount *= 1.5;
      }
      if (resisted && !quiet && Math.random() < 0.3) this.floater('resistiu', e.x, e.y - e.r - 20, '#9aa3b0', 12, 0.6);
      const dealt = Math.min(amount, e.hp);
      if (e.raid && this.md) this.md.dmg += amount;
      const mk = src === 'click' ? 'click' : (src && src.uid) || null;
      if (mk && this.meter) this.meter[mk] = (this.meter[mk] || 0) + dealt;
      if (mk) { this.recent = this.recent || {}; this.recent[mk] = (this.recent[mk] || 0) + dealt; }
      if (amount > (G.state.stats.maxHit || 0) && isFinite(amount)) G.state.stats.maxHit = amount;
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
      // pulinho de comemoração de quem derrotou
      if (src && src.uid) { const rt = this.slotRt.find(r => r.uid === src.uid); if (rt) rt.hopT = 0.35; }
      G.Progress.onKill(e, this.zone);
      this.fury = Math.min(100, this.fury + (e.boss ? 25 : G.FURY_PER_KILL));
      this.floater('+' + G.fmt(gold), e.x, e.y - 10, '#ffd23d', e.boss || e.golden ? 28 : 16, 1.1, true);
      this.addFx('puff', e.x, e.y, e.def.color, e.r * 1.8, 0.4);
      if (e.golden) { G.FX && G.FX.burst && this.burstAt(e.x, e.y, ['#ffd23d', '#fff8c4'], 40); G.Sfx.win(); }
      G.Sfx.coin();
      if (e.boss) {
        this.boss = null;
        s.stats.bosses++;
        // fragmentos só na 1ª vitória de cada chefão (por rodada e dificuldade): nada de farm infinito
        const bkey = (s.diff || 0) + ':' + this.zone + ':' + this.wave();
        const paid = this.mode !== 'normal' || s.bossPaid[bkey];
        if (this.mode === 'normal') s.bossPaid[bkey] = true;
        const shards = paid ? 0 : G.Game.buffMult('shards') * Math.round((1 + this.zone + (this.wave() > G.WAVES_PER_ZONE ? 1 : 0) + G.Progress.starVal('fragmento')) * (this.mode === 'normal' ? G.DIFFS[s.diff || 0].shards : 1));
        s.shards += shards;
        this.showBanner('CHEFÃO DERROTADO!', shards ? '+' + shards + ' 💎 Fragmentos de Traço' : 'Fragmentos deste chefão já coletados nesta rodada', '#ffd23d', 2.8);
        G.Sfx.win();
        this.burstAt(e.x, e.y, ['#ffd23d', '#ffffff', '#ff5fa8'], 90);
        for (let i = 0; i < 4; i++) this.addFx('ring', e.x, e.y, '#ffd23d', 40 + i * 30, 0.6 + i * 0.15);
        if (!s.firstBossBoost) { s.firstBossBoost = true; G.Game.activateBoost(5, true); }
        else if (Math.random() < 0.3) G.Game.activateBoost(3, true);
      }
      this.enemies = this.enemies.filter(x => x !== e);
      if (this.dying.length < 40) this.dying.push({ e, t: 0, dur: e.boss ? 0.9 : 0.42, dir: Math.random() < 0.5 ? -1 : 1 });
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

    /* Ataques dos inimigos contra as unidades (com aviso antes) */
    enemyAttackTick(e, dt) {
      const A = G.ENEMY_ATK[e.def.kind];
      if (!A || e.golden || e.raid || this.wave() < G.ENEMY_ATK_FROM) return;
      if (e.atkPose) {
        e.atkPose.t += dt;
        if (e.atkPose.t >= G.ENEMY_WIND) {
          const i = e.atkPose.slot, sp = this.slots[i]; e.atkPose = null;
          if (!sp || !this.slotRt[i].unit) return;
          if (A.kind === 'stomp') {
            this.addFx('nova', e.x, e.y, A.color, A.radius, 0.5); this.addFx('crack', e.x, e.y, '#8a6a4a', 60, 0.5); this.shake = Math.max(this.shake, 0.2); G.Sfx.boom();
            this.slots.forEach((s2, j) => { if (this.slotRt[j].unit && Math.hypot(s2.x - e.x, s2.y - e.y) < A.radius + 30) this.stunUnit(j, A.stun); });
          } else {
            e.lungeT = A.kind === 'claw' ? 0.25 : 0; e.lungeDir = { x: sp.x - e.x, y: sp.y - e.y };
            this.eprojs.push({ x: e.x, y: e.y - e.r * 0.6, slot: i, kind: A.kind, color: A.color, stun: A.stun, slow: A.slow, speed: A.kind === 'claw' ? 900 : A.kind === 'shot' ? 700 : 380, spin: 0 });
            G.Sfx.shoot();
          }
        }
        return;
      }
      e.atkCd = (e.atkCd == null ? G.rand(2, 5) : e.atkCd) - dt;
      if (e.atkCd > 0) return;
      let best = -1, bd = A.kind === 'stomp' ? A.radius + 30 : G.ENEMY_ATK_RANGE;
      this.slots.forEach((sp, i) => { if (!this.slotRt[i].unit) return; const d2 = Math.hypot(sp.x - e.x, sp.y - e.y); if (d2 < bd) { bd = d2; best = i; } });
      e.atkCd = G.rand(5, 8) * (e.boss ? 0.6 : 1);
      if (best < 0) return;
      e.atkPose = { t: 0, slot: best, dir: this.slots[best].x < e.x ? -1 : 1 };
    },
    stunUnit(i, sec) {
      const rt = this.slotRt[i]; if (!rt.unit) return;
      rt.stun = Math.max(rt.stun, sec * (G.state.diff ? 1 : 1));
      this.floater('💫 Atordoado', this.slots[i].x, this.slots[i].y - 56, '#ff9b2f', 13, 0.9);
    },
    updateEprojs(dt) {
      for (const p of this.eprojs) {
        const sp = this.slots[p.slot], tx = sp.x, ty = sp.y - 22;
        const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), step = p.speed * dt;
        p.spin += dt * 20; p.ang = Math.atan2(dy, dx);
        if (d <= step + 8) {
          p.dead = true;
          const rt = this.slotRt[p.slot];
          if (!rt.unit) continue;
          this.addFx('hit', tx, ty, p.color, 20, 0.3); G.Sfx.hit();
          if (p.stun) this.stunUnit(p.slot, p.stun);
          if (p.slow) { rt.slowT = Math.max(rt.slowT || 0, p.slow); this.floater('🟢 Lento', tx, ty - 34, '#7ad36f', 13, 0.9); }
        } else { p.x += dx / d * step; p.y += dy / d * step; }
      }
      this.eprojs = this.eprojs.filter(p => !p.dead);
    },
    drawEproj(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y);
      if (p.kind === 'kunai') { ctx.rotate(p.ang); ctx.fillStyle = '#c8d0dc'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-2, -3.5); ctx.lineTo(-2, 3.5); ctx.fill(); ctx.fillStyle = '#3a2a4a'; ctx.fillRect(-9, -1.5, 8, 3); ctx.strokeStyle = '#c8d0dc'; ctx.beginPath(); ctx.arc(-11, 0, 2.5, 0, 7); ctx.stroke(); }
      else if (p.kind === 'shot') { ctx.fillStyle = '#ffe68a'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(200,200,200,0.4)'; ctx.beginPath(); ctx.arc(-Math.cos(p.ang) * 8, -Math.sin(p.ang) * 8, 5, 0, 7); ctx.fill(); }
      else if (p.kind === 'ki') { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 10); g.addColorStop(0, '#fff'); g.addColorStop(0.5, p.color); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); }
      else if (p.kind === 'spit') { ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, 7, 5, p.spin, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(122,211,111,0.5)'; ctx.beginPath(); ctx.arc(-Math.cos(p.ang) * 7, -Math.sin(p.ang) * 7 + 3, 3, 0, 7); ctx.fill(); }
      else if (p.kind === 'claw') { ctx.rotate(p.ang); ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.shadowColor = p.color; ctx.shadowBlur = 8; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-12, k * 5 - 4); ctx.lineTo(8, k * 5 + 4); ctx.stroke(); } }
      ctx.restore();
    },
    bossSkill(e) {
      const Z = G.ZONES[this.zone], list = e.def.skills || (Z.pow && Z.pow.skills) || [[Z.skill === 'all' ? G.pick(['summon', 'heal', 'dash', 'stun']) : Z.skill, null]];
      e.skillIdx = ((e.skillIdx == null ? -1 : e.skillIdx) + 1) % list.length;   // usa os poderes em sequência
      const [sk, nm] = list[e.skillIdx];
      e.lastSkill = nm || G.SKILL_NAMES[sk];
      this.floater(e.lastSkill, e.x, e.y - 60, '#ff4d6d', 22, 1.4);
      if (sk === 'barrier') {   // quase invulnerável por um tempo
        e.barrierT = 3; this.addFx('ring', e.x, e.y, '#9fe8ff', 90, 0.8); G.Sfx.zap(); return;
      }
      if (sk === 'rally') {     // acelera e cura os inimigos em campo
        this.enemies.forEach(o => { o.hasteT = 3; if (!o.boss) o.hp = Math.min(o.max, o.hp + o.max * 0.15); });
        this.addFx('ring', e.x, e.y, '#ff9b2f', 200, 0.8); return;
      }
      if (sk === 'summon') {
        for (let i = 0; i < 4; i++) {
          const p = this.waveParams(this.zone, this.wave());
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

    drawEnemy(ctx, e, opts) {
      const k = e.def.kind, col = e.def.color, r = e.r, t = e.wob, acc = e.def.accent || '#ff3355';
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.fly) { ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, r * 1.3, r * 0.7, r * 0.2, 0, 0, 7); ctx.fill(); ctx.translate(0, -14 + Math.sin(this.time * 6 + e.id) * 3);
        for (const sd of [-1, 1]) { ctx.fillStyle = 'rgba(60,40,80,0.85)'; ctx.beginPath(); ctx.moveTo(sd * r * 0.4, -r * 0.2); ctx.quadraticCurveTo(sd * r * 1.6, -r * (1 + Math.sin(this.time * 14) * 0.5), sd * r * 1.5, r * 0.3); ctx.closePath(); ctx.fill(); } }
      if (e.hitT > 0) ctx.scale(1 + e.hitT * 1.2, 1 - e.hitT * 1.2);
      // passos (andando) — some quando congelado ou com o tempo parado
      if (!e.fly && k !== 'curse' && k !== 'chest') {
        const moving = !(e.freezeT > 0 || this.timeStop > 0), st = moving ? Math.sin(t * 2.4) : 0;
        ctx.fillStyle = G.shade(col, -0.55);
        ctx.beginPath(); ctx.ellipse(-r * 0.35, r * 0.82 - Math.max(0, st) * 4, r * 0.22, r * 0.13, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * 0.35, r * 0.82 - Math.max(0, -st) * 4, r * 0.22, r * 0.13, 0, 0, 7); ctx.fill();
      }
      // preparando ataque: inclina para trás e brilha em vermelho
      if (e.atkPose) {
        const k = Math.min(1, e.atkPose.t / G.ENEMY_WIND);
        ctx.rotate(-0.28 * k * (e.atkPose.dir || 1));
        ctx.save(); ctx.globalAlpha = 0.35 * k; ctx.fillStyle = '#ff2d55'; ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 1.3, 0, 7); ctx.fill(); ctx.restore();
      }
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
      } else if (k === 'titan') {   // titãs: corpo humano grande, sorriso, cabelo; transformados com visual próprio
        const D = e.def, sh = D.shape || '', hair = D.hair;
        ctx.translate(0, Math.abs(bob) * -3);
        if (sh === 'thin') ctx.scale(0.82, 1.12);
        const sk = col, skD = G.shade(col, -0.25);
        // braços pendurados balançando
        ctx.strokeStyle = skD; ctx.lineCap = 'round'; ctx.lineWidth = r * (sh === 'thin' ? 0.22 : 0.3);
        for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * r * 0.7, r * 0.05); ctx.quadraticCurveTo(sd * r * 1.05, r * 0.5, sd * r * (0.85 + Math.sin(t * 2.4 + sd) * 0.08), r * (sh === 'thin' ? 1.0 : 0.85)); ctx.stroke(); }
        ctx.lineCap = 'butt'; ctx.strokeStyle = '#1a0a14'; ctx.lineWidth = 2;
        ctx.fillStyle = sk; ctx.beginPath(); ctx.roundRect(-r * 0.75, -r * 0.1, r * 1.5, r * 1.05, r * 0.4); ctx.fill(); ctx.stroke();
        if (sh === 'beast') { ctx.fillStyle = hair; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(i * r * 0.22, 0, r * 0.18, r * 0.32, 0, 0, 7); ctx.fill(); } }
        ctx.fillStyle = sk; ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.7, r * 0.6, 0, 0, 7); ctx.fill(); ctx.stroke();
        // cabelo
        if (hair && sh !== 'beast') {
          ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(0, -r * 0.9, r * 0.68, r * 0.32, 0, Math.PI, 0); ctx.fill();
          if (sh === 'female') for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * r * 0.6, -r * 0.35, r * 0.18, r * 0.5, 0, 0, 7); ctx.fill(); }
        }
        if (sh === 'beast') { ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(0, -r * 0.95, r * 0.75, r * 0.35, 0, Math.PI, 0); ctx.fill(); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * r * 0.62, -r * 0.55, r * 0.2, r * 0.35, 0, 0, 7); ctx.fill(); } }
        // sorriso de titã (ou mandíbula fechada nos transformados)
        if (sh === 'colossal' || sh === 'armored') { ctx.fillStyle = '#5a1a14'; ctx.fillRect(-r * 0.4, -r * 0.28, r * 0.8, r * 0.14); ctx.fillStyle = '#fff'; for (let i = -3; i <= 3; i++) ctx.fillRect(i * r * 0.11 - r * 0.03, -r * 0.28, r * 0.06, r * 0.14); }
        else { ctx.fillStyle = '#fff'; ctx.fillRect(-r * 0.45, -r * 0.3, r * 0.9, r * 0.18); ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 1; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.12, -r * 0.3); ctx.lineTo(i * r * 0.12, -r * 0.12); ctx.stroke(); } }
        if (sh === 'armored') {   // placas de cristal
          ctx.fillStyle = acc; ctx.strokeStyle = '#8a7a60'; ctx.lineWidth = 1.2;
          for (const [x, y, w2, h2] of [[-0.55, 0.0, 0.5, 0.45], [0.05, 0.0, 0.5, 0.45], [-0.5, -1.0, 1.0, 0.28], [-0.62, -0.62, 0.22, 0.32], [0.4, -0.62, 0.22, 0.32]]) { ctx.beginPath(); ctx.roundRect(x * r, y * r, w2 * r, h2 * r, 3); ctx.fill(); ctx.stroke(); }
        }
        if (sh === 'colossal') {   // músculos expostos e vapor
          ctx.strokeStyle = acc; ctx.lineWidth = 1.5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.6 + i * r * 0.3, -r * 1.1); ctx.lineTo(-r * 0.6 + i * r * 0.3, r * 0.6); ctx.stroke(); }
        }
        if (e.boss || sh === 'colossal') { ctx.globalAlpha = 0.45; ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const ph = (this.time * 0.8 + i * 0.25) % 1; ctx.beginPath(); ctx.arc(Math.sin(i * 2.1 + this.time) * r * 0.7, -r * 1.1 - ph * r * 1.2, r * 0.18 * (1 + ph), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
        eyeY = -r * 0.7; eyeSep = 0.3;
        if (sh === 'female') { eyeW = '#bfe6ff'; pupil = '#1a3a6a'; }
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
      } else if (k === 'robot') {
        ctx.translate(0, Math.abs(bob) * -2);
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-r * 0.8, -r * 0.3, r * 1.6, r * 1.2, r * 0.15); ctx.fill(); ctx.stroke();
        ctx.fillStyle = G.shade(col, -0.2); ctx.beginPath(); ctx.roundRect(-r * 0.6, -r * 1.05, r * 1.2, r * 0.8, r * 0.15); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff3d3d'; ctx.fillRect(-r * 0.45, -r * 0.8, r * 0.9, r * 0.2);
        ctx.strokeStyle = G.shade(col, -0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -r * 1.05); ctx.lineTo(0, -r * 1.35); ctx.stroke();
        ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(0, -r * 1.4, r * 0.1 + Math.abs(bob) * 1.5, 0, 7); ctx.fill();
        for (let i = -1; i <= 1; i += 2) { ctx.fillStyle = '#3a3a4a'; ctx.fillRect(i * r * 0.95 - r * 0.15, -r * 0.1, r * 0.3, r * 0.7); }
        if (e.boss) { ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -r * 0.5, r * 1.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
        eyeY = null;
      } else if (k === 'devil') {
        ctx.translate(0, bob * 2);
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * 0.95, 0, 0, 7); ctx.fill(); ctx.stroke();
        for (const sd of [-1, 1]) { ctx.fillStyle = e.boss ? acc : G.shade(col, 0.3); ctx.beginPath(); ctx.moveTo(sd * r * 0.3, -r * 0.7); ctx.quadraticCurveTo(sd * r * 0.9, -r * 1.2, sd * r * 0.7, -r * 1.55); ctx.lineTo(sd * r * 0.55, -r * 0.8); ctx.fill(); }
        ctx.fillStyle = G.shade(col, -0.3); ctx.beginPath(); ctx.moveTo(r * 0.7, r * 0.4); ctx.quadraticCurveTo(r * 1.4, r * 0.3 + bob * 4, r * 1.2, -r * 0.2); ctx.lineTo(r * 1.35, -r * 0.35); ctx.lineTo(r * 1.05, -r * 0.25); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-r * 0.3, r * 0.3); ctx.lineTo(r * 0.3, r * 0.3); ctx.lineTo(0, r * 0.5); ctx.fill();
        eyeW = '#ffe14a'; pupil = '#8a0011'; eyeY = -r * 0.2;
      } else if (k === 'beast') {
        ctx.translate(0, Math.abs(bob) * -3);
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, r * 0.1, r * 0.95, r * 0.75, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(r * 0.45, -r * 0.45, r * 0.55, r * 0.5, 0, 0, 7); ctx.fill(); ctx.stroke();
        for (const sd of [-1, 1]) { ctx.fillStyle = G.shade(col, -0.3); ctx.beginPath(); ctx.moveTo(r * 0.3 + sd * r * 0.25, -r * 0.85); ctx.lineTo(r * 0.3 + sd * r * 0.4, -r * 1.25); ctx.lineTo(r * 0.3 + sd * r * 0.05, -r * 0.9); ctx.fill(); }
        ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(r * 0.55 + i * r * 0.15, -r * 0.2); ctx.lineTo(r * 0.62 + i * r * 0.15, -r * 0.02); ctx.lineTo(r * 0.69 + i * r * 0.15, -r * 0.2); ctx.fill(); }
        if (e.boss) { ctx.strokeStyle = acc; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.6 + i * r * 0.3, -r * 0.5); ctx.lineTo(-r * 0.7 + i * r * 0.3, -r * 1.0); ctx.stroke(); } }
        eyeW = '#ffe14a'; pupil = '#2a0010'; eyeY = -r * 0.5; eyeSep = 0.15;
        ctx.translate(r * 0.45, 0);
      } else if (k === 'hollow') {
        ctx.translate(0, bob * 2);
        ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.85, r * 0.8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f4f4ff'; ctx.strokeStyle = '#9aa3b0'; ctx.beginPath(); ctx.ellipse(0, -r * 0.35, r * 0.75, r * 0.7, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, r * 0.05, r * 0.18, 0, 7); ctx.fill();
        ctx.strokeStyle = e.boss ? acc : '#c4182c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.95); ctx.lineTo(-r * 0.2, -r * 0.1); ctx.moveTo(r * 0.3, -r * 0.95); ctx.lineTo(r * 0.2, -r * 0.1); ctx.stroke();
        ctx.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.12 - r * 0.05, r * 0.15); ctx.lineTo(i * r * 0.12, r * 0.32); ctx.lineTo(i * r * 0.12 + r * 0.05, r * 0.15); ctx.fill(); }
        eyeW = '#111'; pupil = '#ffd23d'; eyeY = -r * 0.45;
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
      if (e.boss && e.skillT < G.BOSS_WARN && !this.timeStop) {
        const k = 1 - e.skillT / G.BOSS_WARN;
        ctx.strokeStyle = 'rgba(255,45,85,' + (0.4 + 0.5 * Math.sin(this.time * 18)) + ')'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(0, -r * 0.1, r * (1.6 + 1.2 * (1 - k)), 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#ff2d55'; ctx.font = '900 ' + Math.round(r * 0.7) + 'px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('!!', 0, -r * 2.1);
      }
      if (e.atkPose) { ctx.fillStyle = '#ff2d55'; ctx.font = '900 ' + Math.round(r) + 'px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('!', 0, -r * 1.6 - Math.sin(this.time * 20) * 2); }
      ctx.restore();
      if (opts && opts.noBar) return;
      // barra de vida fininha, só depois de levar dano (a do chefão fica no canto da tela)
      if (e.boss && !e.raid || e.hp >= e.max || !isFinite(e.max)) return;
      const bw = e.boss ? 60 : 26, by = e.y - r - 12;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 5);
      const pct = Math.max(0, e.hp / e.max);
      ctx.fillStyle = pct > 0.5 ? '#6be08a' : pct > 0.25 ? '#ffd23d' : '#ff4d6d';
      ctx.fillRect(e.x - bw / 2, by, bw * pct, 3);
    }
  });
})();
