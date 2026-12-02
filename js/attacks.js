/* Ataques: toques do jogador, Fúria, sinergias/suportes, mira e golpes básicos das unidades (parte do G.Battle) */
window.G = window.G || {};

(function () {
  const W = 960, H = 540, MAX_LIVES = 20;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function ell2(ctx, x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
  function line2(ctx, x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  Object.assign(G.Battle, {
    clickAt(p) {
      if (this.mode === 'challenge' && this.md.rule === 'noclick') { this.floater('Sem clique hoje!', p.x, p.y, '#ff9b2f', 14, 0.8); return false; }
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
      if (G.state.settings.furyMode === 'freeze' && G.Progress.unlocked('furyFreeze')) {
        this.cutin.name = 'FÚRIA GÉLIDA!'; this.cutin.color = '#7df9ff';
        this.delayed.push({ t: 0.5, fn: () => {
          for (const e of this.enemies) { e.freezeT = Math.max(e.freezeT, 4); this.addFx('ice', e.x, e.y, '#9fe3ff', 28, 0.6); this.damage(e, base * 0.3, false, 'click', true); }
          this.flash = { color: '#bfe9ff', t: 0, dur: 0.5 }; G.Sfx.timestop();
        } });
        return;
      }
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
      if (sel != null) {   // personagem escolhido: coloca no espaço tocado ou no livre mais perto
        const g = G.Game, n = g.slotCount();
        let t = si >= 0 && si < n ? si : this.nearestFreeSlot(p, 200);
        if (t < 0 && si >= n) { G.UI.toast('🔒 Esse espaço está trancado. Compre mais em Melhorias → Espaços no Caminho.', '#ff9b2f'); G.Sfx.error(); return; }
        if (t < 0) t = this.nearestFreeSlot(p);
        if (t < 0) { G.UI.toast('Todos os espaços estão ocupados: toque num personagem do mapa para trocar, ou compre mais espaços.', '#ff9b2f', 3500); return; }
        g.placeUnit(sel, t); return;
      }
      if (si >= 0 && this.slotRt[si] && this.slotRt[si].ultReady) {
        const rt = this.slotRt[si], sp = this.slots[si];
        const tg = this.inRange(sp.x, sp.y, rt.stats.range).sort((a, b) => b.d - a.d)[0];
        if (tg) { rt.ultReady = false; const w = this.startPose(si, rt, tg, true); this.delayed.push({ t: w, fn: () => this.doUlt(si, rt, tg.hp > 0 ? tg : (this.inRange(sp.x, sp.y, rt.stats.range)[0] || tg)) }); } else G.UI.toast('Nenhum inimigo no alcance para o especial.', '#ff9b2f');
        return;
      }
      if (this.clickAt(p)) return;
      if (si >= 0) {
        if (si >= G.Game.slotCount()) { G.UI.toast('🔒 Compre mais espaços na aba Melhorias.', '#ff9b2f'); G.Sfx.error(); }
        else if (G.state.placed[si] != null) G.UI.showSlotInfo(si);
        else { // espaço vazio sem ninguém escolhido: coloca o melhor da equipe que está fora do mapa
          const g = G.Game, w = g.teamUnits().filter(u => u && G.state.placed.indexOf(u.uid) < 0).sort((a, b) => G.unitStats(b).dps - G.unitStats(a).dps)[0];
          if (w) g.placeUnit(w.uid, si);
          else G.UI.toast(G.state.team.some(x => x != null) ? 'Toda a sua equipe já está no mapa.' : 'Sua equipe está vazia: role personagens na aba 🎲 Rolar.', '#7df9ff', 3000);
        }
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
        rt.effMult = (1 + b.dmg) * (1 + syn) * (1 + b.spd); rt.syn = syn;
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
        if (rt.pose) { rt.pose.t += dt; if (rt.pose.t > rt.pose.dur) rt.pose = null; }
        if (rt.dropT > 0) { rt.dropT -= dt; if (rt.dropT <= 0) { this.addFx('puff', this.slots[i].x, this.slots[i].y + 12, '#e8dcc8', 34, 0.45); this.shake = Math.max(this.shake, 0.08); } }
        if (rt.hopT > 0) rt.hopT -= dt;
        if (rt.spinT > 0) rt.spinT -= dt;
        if (rt.lvlT > 0) rt.lvlT -= dt;
        rt.cloneT = Math.max(0, rt.cloneT - dt);
        if (rt.stun > 0) { rt.stun -= dt; continue; }
        if (rt.reposT > 0) { rt.reposT -= dt; continue; }
        if (this.mode === 'challenge' && this.md.rule === 'commons' && G.UNITS[rt.unit.defId].rarity > 0) continue;
        if (rt.slowT > 0) rt.slowT -= dt;
        rt.cd -= dt * (rt.slowT > 0 ? 0.5 : 1);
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
    /* Animação de ataque: preparação (wind-up) → golpe → recuperação. O dano sai no fim da preparação. */
    startPose(i, rt, target, ult) {
      const d = G.UNITS[rt.unit.defId], sp = this.slots[i];
      const WIND = { melee: 0.11, multi: 0.09, barrage: 0.07, proj: 0.09, beam: 0.24, chain: 0.15, wave: 0.13, ground: 0.18, spikes: 0.16, note: 0.22 };
      const wind = Math.min(ult ? 0.34 : (WIND[d.atk.k] || 0.09), 0.7 / Math.max(0.3, rt.stats.spd));
      rt.face = target.x < sp.x ? -1 : 1;
      rt.pose = { k: d.atk.k, t: 0, wind, dur: wind + 0.34, tx: target.x, ty: target.y, ult, color: ult ? d.ult.color : d.atk.color };
      return wind;
    },
    attack(i, rt, target) {
      const d = G.UNITS[rt.unit.defId], uid = rt.uid;
      rt.count++;
      let ult = false;
      if (rt.count % d.ult.every === 0) {
        // 4.9 especial manual: Lendários e Míticos guardam o especial até o jogador tocar
        if (d.rarity >= 4 && G.state.settings.manualUlt) { if (!rt.ultReady) { rt.ultReady = true; this.floater('⚡ Especial pronto! Toque', this.slots[i].x, this.slots[i].y - 60, '#ffe65a', 14, 1.2); } }
        else ult = true;
      }
      const wind = this.startPose(i, rt, target, ult);
      this.delayed.push({ t: wind, fn: () => {
        if (rt.uid !== uid || !rt.unit) return;
        let tg = target;
        if (tg.hp <= 0 || !this.enemies.includes(tg)) { tg = this.inRange(this.slots[i].x, this.slots[i].y, rt.stats.range).filter(e => !(e.fly && rt.stats.melee))[0]; if (!tg) return; }
        if (ult) { this.doUlt(i, rt, tg); return; }
        let a = d.atk;
        if (a.alt) { rt.alt = !rt.alt; if (rt.alt) a = Object.assign({}, a, a.alt, { slow: 0 }); }
        this.doAtk(i, rt, tg, a, 1);
        if (rt.pose && (a.k === 'ground' || a.k === 'spikes')) this.addFx('ring', this.slots[i].x, this.slots[i].y + 12, 'rgba(255,255,255,0.7)', 30, 0.3);
        if (rt.cloneT > 0 && Math.random() < 0.7) { // clones também batem
          const others = this.inRange(this.slots[i].x, this.slots[i].y, rt.stats.range).filter(e => e !== tg);
          if (others.length) this.doAtk(i, rt, G.pick(others), a, 0.6);
        }
      } });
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
        if (st.vBurn) this.status(e, { burn: st.vBurn }, dm);
        if (st.vSlow && Math.random() < 0.35) this.status(e, { slow: 1 }, dm);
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
  });
})();
