/* Especiais: anúncio com corte cinematográfico e os ataques especiais de cada personagem (parte do G.Battle) */
window.G = window.G || {};

(function () {
  const W = 960, H = 540, MAX_LIVES = 20;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function ell2(ctx, x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
  function line2(ctx, x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  Object.assign(G.Battle, {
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
    }
  });
})();
