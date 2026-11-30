/* Unidades: desenho chibi em Canvas, cache de imagens e cálculo de atributos */
window.G = window.G || {};

(function () {
  function hexToRgb(hex) {
    const c = parseInt(hex.slice(1), 16);
    return [c >> 16, (c >> 8) & 255, c & 255];
  }
  function shade(hex, amt) {
    if (!hex || hex[0] !== '#') return hex;
    let [r, g, b] = hexToRgb(hex);
    if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
    else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  G.shade = shade; G.rgba = rgba;

  function ell(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function star(ctx, x, y, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  G.drawStar = star;

  function rainbow(ctx, y0, y1) {
    const g = ctx.createLinearGradient(-40, y0, 40, y1);
    ['#ff4d6d', '#ffb13d', '#fff35c', '#4dff88', '#4dc9ff', '#9b5cff', '#ff5cf0'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    return g;
  }

  /* Desenha a unidade centrada em (0,0) numa caixa de ~100 unidades. Pés em y≈+47. */
  G.drawChibi = function (ctx, def, opt) {
    opt = opt || {};
    const L = def.look, evo = opt.evo || 0, t = opt.t || 0;
    const rar = G.RARITIES[def.rarity];
    const isRainbow = L.hair === 'rainbow';
    const hair = isRainbow ? rainbow(ctx, -60, 20) : L.hair;
    const hairDark = isRainbow ? '#6a2fd0' : shade(L.hair, -0.4);
    const skin = '#ffe1cc', skinDark = '#e9a98f';
    const outfit = L.outfit, outfitDark = shade(L.outfit, -0.35);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // ---- Aura de evolução ----
    if (evo >= 1) {
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 58 * pulse);
      g.addColorStop(0, rgba(rar.color, evo >= 2 ? 0.55 : 0.4));
      g.addColorStop(1, rgba(rar.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 58 * pulse, 0, Math.PI * 2); ctx.fill();
    }
    if (evo >= 2) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = rgba(rar.color, 0.6);
      ctx.beginPath();
      const n = 14;
      for (let i = 0; i <= n * 2; i++) {
        const a = Math.PI + (i / (n * 2)) * Math.PI;
        const r = i % 2 ? 40 : 56 + Math.sin(t * 8 + i) * 5;
        ctx.lineTo(Math.cos(a) * r * 0.9, 8 + Math.sin(a) * r * 1.05);
      }
      ctx.lineTo(44, 46); ctx.lineTo(-44, 46);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // sombra
    ell(ctx, 0, 47, 22, 5, 'rgba(0,0,0,0.25)');

    // ---- Cabelo de trás ----
    ctx.fillStyle = hair; ctx.strokeStyle = hairDark; ctx.lineWidth = 2.5;
    if (L.style === 1) {
      ctx.beginPath();
      ctx.moveTo(-33, -14);
      ctx.quadraticCurveTo(-40, 18, -30, 30);
      ctx.lineTo(-20, 24); ctx.lineTo(-10, 32); ctx.lineTo(0, 26); ctx.lineTo(10, 32); ctx.lineTo(20, 24); ctx.lineTo(30, 30);
      ctx.quadraticCurveTo(40, 18, 33, -14);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (L.style === 2) {
      for (const s of [-1, 1]) {
        ctx.save(); ctx.translate(s * 36, 4); ctx.rotate(s * -0.25);
        ctx.beginPath(); ctx.ellipse(0, 6, 10, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        ell(ctx, s * 31, -18, 5, 5, L.accC && L.acc === 'none' ? '#ff6b9a' : '#ff6b9a');
      }
    } else if (L.style === 4) {
      ctx.beginPath();
      ctx.moveTo(-33, -14); ctx.lineTo(-34, 10); ctx.quadraticCurveTo(-30, 16, -22, 12);
      ctx.lineTo(22, 12); ctx.quadraticCurveTo(30, 16, 34, 10); ctx.lineTo(33, -14);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // ---- Pernas ----
    ctx.fillStyle = shade(outfit, -0.55);
    ctx.beginPath(); ctx.roundRect(-12, 34, 9, 13, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(3, 34, 9, 13, 3); ctx.fill();

    // ---- Corpo ----
    ctx.beginPath();
    ctx.moveTo(-15, 12); ctx.lineTo(15, 12); ctx.lineTo(19, 39); ctx.quadraticCurveTo(0, 42, -19, 39);
    ctx.closePath();
    ctx.fillStyle = outfit; ctx.fill(); ctx.strokeStyle = outfitDark; ctx.lineWidth = 2; ctx.stroke();
    // faixa / cinto
    ctx.strokeStyle = L.acc === 'scarf' ? outfitDark : (L.accC || outfitDark); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-17, 30); ctx.lineTo(17, 30); ctx.stroke();
    // gola em V
    ctx.strokeStyle = shade(outfit, 0.45); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, 13); ctx.lineTo(0, 22); ctx.lineTo(8, 13); ctx.stroke();

    // ---- Arma ----
    const bob = Math.sin(t * 3) * 2;
    if (def.type === 'melee') {
      ctx.save(); ctx.translate(22, 27); ctx.rotate(-0.75);
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(-2, -2, 4, 12);
      ctx.fillStyle = L.accC && L.accC !== '#ffffff' ? L.accC : '#ffd23d'; ctx.fillRect(-7, -5, 14, 4);
      const bl = ctx.createLinearGradient(-3, 0, 3, 0); bl.addColorStop(0, '#ffffff'); bl.addColorStop(1, '#a9b8cc');
      ctx.fillStyle = bl;
      ctx.beginPath(); ctx.moveTo(-3.5, -5); ctx.lineTo(-3.5, -40); ctx.lineTo(0, -46); ctx.lineTo(3.5, -40); ctx.lineTo(3.5, -5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6d7c91'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    } else if (def.type === 'proj') {
      ctx.strokeStyle = '#7a4f2a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-24, 44); ctx.lineTo(-25, -4); ctx.stroke();
      const og = ctx.createRadialGradient(-25, -9 + bob * 0.5, 1, -25, -9 + bob * 0.5, 9);
      og.addColorStop(0, '#ffffff'); og.addColorStop(0.4, L.eye); og.addColorStop(1, rgba(L.eye, 0));
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(-25, -9 + bob * 0.5, 9, 0, Math.PI * 2); ctx.fill();
    } else {
      const og = ctx.createRadialGradient(30, 6 + bob, 1, 30, 6 + bob, 11);
      og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, L.eye); og.addColorStop(1, rgba(L.eye, 0));
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(30, 6 + bob, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba(L.eye, 0.8); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(30, 6 + bob, 13, 4, t * 2, 0, Math.PI * 2); ctx.stroke();
    }

    // ---- Braços ----
    ell(ctx, -20, 26, 5.5, 5.5, skin, skinDark, 1.5);
    ell(ctx, 20, 26, 5.5, 5.5, skin, skinDark, 1.5);

    // ---- Cabeça ----
    ell(ctx, 0, -12, 30, 29, skin, skinDark, 2);

    // ---- Olhos ----
    for (const s of [-1, 1]) {
      const x = s * 11, y = -5;
      ell(ctx, x, y, 7, 9.5, '#1d1226');
      const ig = ctx.createLinearGradient(0, y - 7, 0, y + 8);
      ig.addColorStop(0, shade(L.eye, -0.45)); ig.addColorStop(1, shade(L.eye, 0.25));
      ell(ctx, x, y + 1.5, 5.6, 7.4, ig);
      ell(ctx, x, y + 2, 2.4, 3.2, '#1d1226');
      ell(ctx, x - 2.2, y - 2.6, 2.4, 2.4, '#ffffff');
      ell(ctx, x + 2.2, y + 4, 1.1, 1.1, '#ffffff');
      // cílios
      ctx.strokeStyle = '#1d1226'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 7.5, y - 7); ctx.quadraticCurveTo(x, y - 12, x + 7.5, y - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + s * 7.5, y - 7); ctx.lineTo(x + s * 10, y - 9); ctx.stroke();
      // sobrancelhas
      ctx.strokeStyle = hairDark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 5, y - 15 + (s > 0 ? 1 : 0)); ctx.lineTo(x + 5, y - 15 + (s > 0 ? 0 : 1)); ctx.stroke();
    }
    // bochechas e boca
    ell(ctx, -18, 6, 5, 2.6, 'rgba(255,120,140,0.45)');
    ell(ctx, 18, 6, 5, 2.6, 'rgba(255,120,140,0.45)');
    ctx.strokeStyle = '#7a3b3b'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 6, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    // ---- Cabelo da frente ----
    ctx.fillStyle = hair; ctx.strokeStyle = hairDark; ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (L.style === 0 || L.style === 3) {
      const wild = L.style === 3;
      const n = wild ? 8 : 10;
      ctx.moveTo(-34, wild ? 2 : -2);
      if (wild) ctx.lineTo(-46, -8);
      for (let i = 0; i <= n; i++) {
        const a = Math.PI + (i / n) * Math.PI;
        const r = i % 2 ? (wild ? 54 : 46) : (wild ? 32 : 33);
        ctx.lineTo(Math.cos(a) * r, -12 + Math.sin(a) * r * (wild ? 0.95 : 1));
      }
      if (wild) ctx.lineTo(46, -8);
      ctx.lineTo(34, wild ? 2 : -2);
    } else {
      ctx.moveTo(-34, 2);
      ctx.lineTo(-33, -14);
      ctx.arc(0, -12, 33.5, Math.PI * 1.03, Math.PI * 1.97);
      ctx.lineTo(34, 2);
    }
    // franja
    ctx.lineTo(27, -14); ctx.lineTo(20, -10); ctx.lineTo(15, -20); ctx.lineTo(7, -12);
    ctx.lineTo(1, -22); ctx.lineTo(-6, -13); ctx.lineTo(-13, -21); ctx.lineTo(-19, -10); ctx.lineTo(-26, -15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // brilho do cabelo
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -14, 24, Math.PI * 1.2, Math.PI * 1.45); ctx.stroke();
    if (L.style === 4) { // antena (ahoge)
      ctx.strokeStyle = hair; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.quadraticCurveTo(4, -60, 13, -56); ctx.quadraticCurveTo(8, -52, 5, -46); ctx.stroke();
    }

    // ---- Acessórios ----
    const ac = L.accC || '#ffffff';
    switch (L.acc) {
      case 'headband':
        ctx.strokeStyle = ac; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-31, -24); ctx.quadraticCurveTo(0, -36, 31, -24); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-31, -24); ctx.quadraticCurveTo(-42, -22, -46, -12 + Math.sin(t * 6) * 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-31, -24); ctx.quadraticCurveTo(-40, -16, -40, -4 + Math.sin(t * 6 + 1) * 3); ctx.stroke();
        break;
      case 'horns':
        for (const s of [-1, 1]) {
          ctx.fillStyle = ac; ctx.strokeStyle = shade(ac, -0.4); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(s * 12, -40); ctx.quadraticCurveTo(s * 18, -54, s * 26, -62); ctx.quadraticCurveTo(s * 25, -48, s * 22, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        break;
      case 'halo': {
        ctx.save(); ctx.shadowColor = ac; ctx.shadowBlur = 12;
        ctx.strokeStyle = ac; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(0, -54 + Math.sin(t * 3) * 1.5, 18, 5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore(); break;
      }
      case 'crown':
        ctx.fillStyle = ac; ctx.strokeStyle = shade(ac, -0.45); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-15, -40); ctx.lineTo(-17, -56); ctx.lineTo(-8, -47); ctx.lineTo(0, -60); ctx.lineTo(8, -47); ctx.lineTo(17, -56); ctx.lineTo(15, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
        ell(ctx, 0, -46, 2.6, 2.6, '#ff2d55'); ell(ctx, -9, -44, 1.8, 1.8, '#3df2ff'); ell(ctx, 9, -44, 1.8, 1.8, '#3df2ff');
        break;
      case 'ears':
        for (const s of [-1, 1]) {
          ctx.fillStyle = hair; ctx.strokeStyle = hairDark; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(s * 12, -38); ctx.lineTo(s * 28, -56); ctx.lineTo(s * 30, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffb3c8'; ctx.beginPath(); ctx.moveTo(s * 16, -38); ctx.lineTo(s * 26, -50); ctx.lineTo(s * 27, -36); ctx.closePath(); ctx.fill();
        }
        break;
      case 'scarf':
        ctx.fillStyle = ac; ctx.strokeStyle = shade(ac, -0.35); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-17, 10, 34, 8, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-12, 15); ctx.quadraticCurveTo(-30, 22, -36 + Math.sin(t * 5) * 4, 30); ctx.lineTo(-30, 33); ctx.quadraticCurveTo(-22, 24, -6, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      case 'glasses':
        ctx.strokeStyle = ac; ctx.lineWidth = 2;
        ell(ctx, -11, -4, 9, 9, 'rgba(180,220,255,0.18)', ac, 2);
        ell(ctx, 11, -4, 9, 9, 'rgba(180,220,255,0.18)', ac, 2);
        ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(2, -5); ctx.stroke();
        break;
      case 'flower':
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 2 / 5 + 0.3;
          ell(ctx, 22 + Math.cos(a) * 5, -32 + Math.sin(a) * 5, 4, 4, ac);
        }
        ell(ctx, 22, -32, 3, 3, '#ff8a3d');
        break;
      case 'moon':
        ctx.fillStyle = ac; ctx.beginPath(); ctx.arc(20, -36, 8, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(24, -39, 7, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        break;
      case 'star':
        star(ctx, -22, -36, 9, ac); star(ctx, -22, -36, 4, '#ffffff');
        break;
    }
    ctx.restore();
  };

  /* ---------- Cache de imagens ---------- */
  const canvasCache = {}, urlCache = {};
  G.getUnitCanvas = function (defId, evo, sil) {
    const key = defId + '_' + (evo || 0) + (sil ? 's' : '');
    if (canvasCache[key]) return canvasCache[key];
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.translate(64, 67); ctx.scale(1.05, 1.05);
    G.drawChibi(ctx, G.UNITS[defId], { evo: evo || 0, t: 0.6 });
    if (sil) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#1b1530'; ctx.fillRect(0, 0, 128, 128);
    }
    canvasCache[key] = c;
    return c;
  };
  G.getUnitImg = function (defId, evo, sil) {
    const key = defId + '_' + (evo || 0) + (sil ? 's' : '');
    if (!urlCache[key]) urlCache[key] = G.getUnitCanvas(defId, evo, sil).toDataURL();
    return urlCache[key];
  };

  /* ---------- Atributos ---------- */
  G.EVO_MULT = [1, 2.5, 6];
  G.EVO_NAMES = ['', 'Desperto', 'Ascendido'];
  G.unitStats = function (u) {
    const d = G.UNITS[u.defId];
    const ev = G.EVO_MULT[u.evo || 0];
    const t = u.trait ? G.TRAIT_BY_ID[u.trait] : null;
    const tr = k => (t && t[k]) || 0;
    const dmg = d.dmg * ev * (1 + tr('dmg')) * G.Game.dmgMult();
    const spd = d.spd * (1 + tr('spd')) * (1 + 0.05 * (u.evo || 0));
    const range = d.range * (1 + 0.08 * (u.evo || 0)) * (1 + tr('range'));
    const crit = tr('crit'), critMult = (t && t.critMult) || 2;
    const gold = 1 + tr('gold');
    const aoeF = d.type === 'aoe' ? 1.8 : 1;
    return { dmg, spd, range, crit, critMult, gold, type: d.type, dps: dmg * spd * (1 + crit * (critMult - 1)) * aoeF };
  };
  G.unitName = function (u) {
    const d = G.UNITS[u.defId];
    return d.name + (u.evo ? ' ' + G.EVO_NAMES[u.evo] : '');
  };
})();
