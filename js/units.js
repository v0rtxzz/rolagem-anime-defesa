/* Unidades: desenho chibi em Canvas (homenagens a personagens de anime), cache de imagens e atributos */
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
  function rgba(hex, a) {
    if (!hex || hex[0] !== '#') return 'rgba(255,255,255,' + a + ')';
    const [r, g, b] = hexToRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  G.shade = shade; G.rgba = rgba;

  function ell(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  function line(ctx, pts, color, w) {
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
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

  /* Visual efetivo (algumas unidades mudam de visual ao evoluir) */
  G.lookOf = function (def, evo) {
    const L = Object.assign({}, def.look);
    if (def.evoLook) for (let e = 1; e <= (evo || 0); e++) if (def.evoLook[e]) Object.assign(L, def.evoLook[e]);
    L.feat = L.feat || [];
    return L;
  };

  /* Desenha a unidade centrada em (0,0) numa caixa de ~100 unidades. Pés em y≈+47. */
  G.drawChibi = function (ctx, def, opt) {
    opt = opt || {};
    const evo = opt.evo || 0, t = opt.t || 0;
    const L = G.lookOf(def, evo);
    const F = k => L.feat.indexOf(k) >= 0;
    const rar = G.RARITIES[def.rarity];
    const split = L.hair === 'split';
    const hair = split ? '#f4f4ff' : L.hair;
    const hairDark = split ? '#9a9aa8' : shade(L.hair, -0.45);
    const skin = '#ffe1cc', skinDark = '#e3a68c';
    const outfit = L.outfit, outfitDark = shade(L.outfit, -0.4), outfit2 = L.outfit2 || shade(L.outfit, -0.3);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // ---- Aura de evolução ----
    if (evo >= 1) {
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 58 * pulse);
      g.addColorStop(0, rgba(rar.color, evo >= 2 ? 0.55 : 0.4)); g.addColorStop(1, rgba(rar.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 58 * pulse, 0, Math.PI * 2); ctx.fill();
    }
    if (evo >= 2) {
      ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = rgba(rar.color, 0.6);
      ctx.beginPath();
      const n = 14;
      for (let i = 0; i <= n * 2; i++) {
        const a = Math.PI + (i / (n * 2)) * Math.PI, r = i % 2 ? 40 : 56 + Math.sin(t * 8 + i) * 5;
        ctx.lineTo(Math.cos(a) * r * 0.9, 8 + Math.sin(a) * r * 1.05);
      }
      ctx.lineTo(44, 46); ctx.lineTo(-44, 46); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ell(ctx, 0, 47, 22, 5, 'rgba(0,0,0,0.25)');

    // ---- Stand (espírito lutador atrás) ----
    if (F('stand')) {
      ctx.save(); ctx.globalAlpha = 0.45;
      ell(ctx, 24, -26, 17, 17, '#b88bff'); ctx.fillStyle = '#8a5ad8'; ctx.beginPath(); ctx.roundRect(12, -12, 26, 30, 8); ctx.fill();
      ell(ctx, 19, -28, 2.5, 3, '#fff'); ell(ctx, 29, -28, 2.5, 3, '#fff');
      ctx.restore();
    }
    // ---- Capa ----
    if (L.acc === 'cape') {
      ctx.fillStyle = L.accC; ctx.strokeStyle = shade(L.accC, -0.3); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-15, 12); ctx.quadraticCurveTo(-30 + Math.sin(t * 3) * 3, 30, -26, 46); ctx.lineTo(26, 46); ctx.quadraticCurveTo(30 + Math.sin(t * 3 + 1) * 3, 30, 15, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // ---- Espadão nas costas ----
    if (F('bigsword')) {
      ctx.save(); ctx.translate(-4, 4); ctx.rotate(-0.6);
      ctx.fillStyle = '#1a1a1a'; ctx.fillRect(-6, -52, 12, 62); ctx.fillStyle = '#d0d8e0'; ctx.fillRect(-3, -52, 6, 60);
      ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-2, 10, 4, 14); ctx.restore();
    }

    // ---- Cabelo de trás ----
    ctx.fillStyle = hair; ctx.strokeStyle = hairDark; ctx.lineWidth = 2.5;
    if (L.style === 1) {
      ctx.beginPath(); ctx.moveTo(-33, -14); ctx.quadraticCurveTo(-40, 18, -30, 30);
      ctx.lineTo(-20, 24); ctx.lineTo(-10, 32); ctx.lineTo(0, 26); ctx.lineTo(10, 32); ctx.lineTo(20, 24); ctx.lineTo(30, 30);
      ctx.quadraticCurveTo(40, 18, 33, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (L.style === 2) {
      for (const s of [-1, 1]) {
        ctx.save(); ctx.translate(s * 36, 4); ctx.rotate(s * -0.25);
        ctx.beginPath(); ctx.ellipse(0, 6, 10, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    } else if (L.style === 6 || L.style === 7) {
      ctx.beginPath(); ctx.moveTo(-33, -14); ctx.lineTo(-33, 6); ctx.quadraticCurveTo(-28, 10, -22, 6);
      ctx.lineTo(22, 6); ctx.quadraticCurveTo(28, 10, 33, 6); ctx.lineTo(33, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (F('ponytail')) { ctx.beginPath(); ctx.ellipse(-30, 4, 6, 16, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    if (F('braid')) { for (let i = 0; i < 4; i++) ell(ctx, -6 + i * 2, 16 + i * 8, 5, 5, hair, hairDark, 1.5); }

    // ---- Pernas ----
    ctx.fillStyle = outfit2 && def.look.outfit2 ? shade(outfit2, -0.15) : shade(outfit, -0.55);
    ctx.beginPath(); ctx.roundRect(-12, 34, 9, 13, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(3, 34, 9, 13, 3); ctx.fill();
    ctx.fillStyle = '#2a1d12'; ctx.fillRect(-13, 44, 11, 4); ctx.fillRect(2, 44, 11, 4);

    // ---- Corpo ----
    const body = new Path2D();
    body.moveTo(-15, 12); body.lineTo(15, 12); body.lineTo(19, 39); body.quadraticCurveTo(0, 42, -19, 39); body.closePath();
    ctx.fillStyle = outfit; ctx.fill(body);
    if (L.pattern) {
      ctx.save(); ctx.clip(body);
      const [c1, c2] = L.patC;
      if (L.pattern === 'checker') {
        for (let x = -20; x < 20; x += 6) for (let y = 10; y < 42; y += 6) { ctx.fillStyle = ((x + y) / 6 | 0) % 2 ? c1 : c2; ctx.fillRect(x, y, 6, 6); }
      } else if (L.pattern === 'triangles') {
        for (let x = -20; x < 22; x += 8) for (let y = 12; y < 42; y += 9) {
          ctx.fillStyle = ((x + y) / 8 | 0) % 2 ? c1 : c2;
          ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x + 4, y); ctx.lineTo(x + 8, y + 9); ctx.fill();
        }
      } else if (L.pattern === 'clouds') {
        for (const [x, y] of [[-9, 22], [8, 32], [10, 17]]) {
          ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(x - 3, y, 4, 0, 7); ctx.arc(x + 3, y, 4, 0, 7); ctx.arc(x, y - 3, 4, 0, 7); ctx.fill();
          ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x - 3, y, 3, 0, 7); ctx.arc(x + 3, y, 3, 0, 7); ctx.arc(x, y - 3, 3, 0, 7); ctx.fill();
        }
      }
      // faixa interna (roupa de baixo)
      ctx.fillStyle = outfit; ctx.fillRect(-4, 12, 8, 28);
      ctx.restore();
    } else if (def.look.outfit2) {
      ctx.save(); ctx.clip(body); ctx.fillStyle = outfit2; ctx.fillRect(-20, 31, 40, 12); ctx.restore();
    }
    ctx.strokeStyle = outfitDark; ctx.lineWidth = 2; ctx.stroke(body);
    if (L.acc === 'rope') line(ctx, [[-17, 30], [17, 30]], L.accC, 5);
    else line(ctx, [[-17, 30], [17, 30]], shade(outfit, -0.3), 3);
    // gola em V
    line(ctx, [[-8, 13], [0, 22], [8, 13]], shade(outfit, 0.45), 2);
    if (F('straps')) { line(ctx, [[-14, 16], [10, 36]], '#5a3a22', 2); line(ctx, [[14, 16], [-10, 36]], '#5a3a22', 2); }
    if (F('cravat')) { ell(ctx, 0, 16, 6, 4, '#ffffff', '#ccc', 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-4, 17); ctx.lineTo(0, 27); ctx.lineTo(4, 17); ctx.fill(); }
    if (L.acc === 'tie') { ctx.fillStyle = '#fff'; ctx.fillRect(-4, 12, 8, 12); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-2, 13); ctx.lineTo(2, 13); ctx.lineTo(3, 24); ctx.lineTo(0, 27); ctx.lineTo(-3, 24); ctx.fill(); }
    if (F('chain')) line(ctx, [[-12, 14], [-6, 22], [0, 24]], '#ffd23d', 2);
    if (F('swords')) {
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(14 + i * 2, 30); ctx.rotate(0.9 + i * 0.12); ctx.fillStyle = ['#ffffff', '#111', '#c4182c'][i]; ctx.fillRect(-1.5, -2, 3, 24); ctx.restore(); }
    }

    // ---- Braços ----
    const armL = F('automail') ? '#b8c2cc' : skin;
    ell(ctx, -20, 26, 5.5, 5.5, skin, skinDark, 1.5);
    ell(ctx, 20, 26, 5.5, 5.5, armL, F('automail') ? '#6d7c91' : skinDark, 1.5);
    if (F('gauntlets')) { for (const s of [-1, 1]) { ell(ctx, s * 21, 26, 8, 7, '#ff8a1a', '#7a3a0a', 2); ell(ctx, s * 21, 26, 3, 3, '#ffd23d'); } }
    if (F('gloves')) { ell(ctx, -20, 26, 6.5, 6.5, '#c4182c', '#6a0a14', 1.5); ell(ctx, 20, 26, 6.5, 6.5, '#c4182c', '#6a0a14', 1.5); }
    if (F('wristbands')) { for (const s of [-1, 1]) { ctx.fillStyle = '#1e3a8a'; ctx.fillRect(s * 20 - 6, 19, 12, 4); } }

    // ---- Cabeça ----
    ell(ctx, 0, -12, 30, 29, skin, skinDark, 2);

    // ---- Olhos ----
    const eyeStyle = L.eyeStyle || 'normal';
    if (F('blindfold') && evo < 2) {
      ctx.fillStyle = '#111118'; ctx.beginPath(); ctx.roundRect(-31, -13, 62, 11, 4); ctx.fill();
    } else {
      for (const s of [-1, 1]) {
        const x = s * 11, y = -5;
        const ec = (L.eye2 && s < 0) ? L.eye2 : L.eye;
        if (eyeStyle === 'derp') {
          ell(ctx, x, y, 4, 4, '#ffffff', '#1d1226', 1.4); ell(ctx, x, y, 1.2, 1.2, '#1d1226');
          continue;
        }
        if (F('tired')) {
          ell(ctx, x, y + 2, 7, 6, '#1d1226');
          ell(ctx, x, y + 3, 5.4, 4.6, ec); ell(ctx, x, y + 3, 2, 2, '#1d1226');
          line(ctx, [[x - 8, y - 2], [x + 8, y - 2]], '#1d1226', 2.5);
          continue;
        }
        ell(ctx, x, y, 7, 9.5, '#1d1226');
        const ig = ctx.createLinearGradient(0, y - 7, 0, y + 8);
        ig.addColorStop(0, shade(ec, -0.45)); ig.addColorStop(1, shade(ec, 0.25));
        ell(ctx, x, y + 1.5, 5.6, 7.4, ig);
        ell(ctx, x, y + 2, 2.4, 3.2, '#1d1226');
        if (eyeStyle === 'tomoe') {
          ctx.strokeStyle = '#1d1226'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x, y + 2, 4, 0, 7); ctx.stroke();
          for (let k = 0; k < 3; k++) { const a = k * 2.094 + t; ell(ctx, x + Math.cos(a) * 4, y + 2 + Math.sin(a) * 4, 1.2, 1.2, '#1d1226'); }
        }
        ell(ctx, x - 2.2, y - 2.6, 2.4, 2.4, '#ffffff');
        ell(ctx, x + 2.2, y + 4, 1.1, 1.1, '#ffffff');
        ctx.strokeStyle = '#1d1226'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x - 7.5, y - 7); ctx.quadraticCurveTo(x, y - 12, x + 7.5, y - 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + s * 7.5, y - 7); ctx.lineTo(x + s * 10, y - 9); ctx.stroke();
      }
    }
    // sobrancelhas
    const brow = (F('angry') || F('scowl')) ? 1 : 0;
    if (!(F('blindfold') && evo < 2) && L.style !== 5) {
      for (const s of [-1, 1]) {
        const x = s * 11, y = -20;
        ctx.strokeStyle = split && s < 0 ? '#9a9aa8' : split ? '#a8222a' : hairDark; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(x - 5 * s, y - brow * 2); ctx.lineTo(x + 5 * s, y + brow * 3); ctx.stroke();
        if (F('curlbrow') && s > 0) { ctx.beginPath(); ctx.arc(x + 4, y - 1, 2.5, 0, 5); ctx.stroke(); }
      }
    }
    if (F('foureyes')) for (const s of [-1, 1]) { ell(ctx, s * 19, 1, 3, 2.2, '#1d1226'); ell(ctx, s * 19, 1, 1.8, 1.2, L.eye); }
    // marcas no rosto
    if (F('whiskers')) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) line(ctx, [[s * 15, 2 + k * 3], [s * 24, 1 + k * 3.5]], '#7a4a3a', 1.2);
    if (F('dots')) for (let k = 0; k < 6; k++) ell(ctx, -6 + (k % 3) * 6, -32 + Math.floor(k / 3) * 5, 1.2, 1.2, '#7a4a3a');
    if (F('diamond')) { ctx.fillStyle = '#8a3ac8'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(2.5, -21); ctx.lineTo(0, -18); ctx.lineTo(-2.5, -21); ctx.fill(); }
    if (F('scareye')) line(ctx, [[-11, -17], [-11, 6]], '#b85a4a', 1.6);
    if (F('scarunder')) { line(ctx, [[-16, 4], [-8, 4]], '#b85a4a', 1.5); for (let k = 0; k < 3; k++) line(ctx, [[-14 + k * 3, 2], [-14 + k * 3, 6]], '#b85a4a', 1); }
    if (F('scarforehead')) ell(ctx, -14, -22, 5, 3.5, 'rgba(180,40,40,0.75)');
    if (F('burnscar')) ell(ctx, -11, -6, 9, 10, 'rgba(170,40,40,0.45)');
    if (F('tattoo')) for (const s of [-1, 1]) { line(ctx, [[s * 6, 6], [s * 14, 7]], '#1d1226', 1.6); line(ctx, [[s * 7, -15], [s * 14, -14]], '#1d1226', 1.2); }
    if (F('lines')) for (const s of [-1, 1]) line(ctx, [[s * 8, 4], [s * 9, 9]], '#9a6a5a', 1.4);
    if (F('sweat')) { ctx.fillStyle = '#9fe3ff'; ctx.beginPath(); ctx.moveTo(24, -22); ctx.quadraticCurveTo(29, -14, 24, -12); ctx.quadraticCurveTo(19, -14, 24, -22); ctx.fill(); }
    // bochechas e boca
    if (!F('collar')) {
      ell(ctx, -18, 6, 5, 2.6, 'rgba(255,120,140,0.45)'); ell(ctx, 18, 6, 5, 2.6, 'rgba(255,120,140,0.45)');
      ctx.strokeStyle = '#7a3b3b'; ctx.lineWidth = 1.8; ctx.beginPath();
      if (F('angry') || F('scowl')) ctx.arc(0, 10, 3.4, 1.15 * Math.PI, 1.85 * Math.PI);
      else if (F('sweat')) { ctx.moveTo(-3, 7); ctx.lineTo(-1, 6); ctx.lineTo(1, 7); ctx.lineTo(3, 6); }
      else ctx.arc(0, 6, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    if (F('longnose')) { ctx.fillStyle = skin; ctx.strokeStyle = skinDark; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-2, -1); ctx.lineTo(16, 1); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (F('collar')) { ctx.fillStyle = outfit; ctx.beginPath(); ctx.roundRect(-22, 2, 44, 16, 6); ctx.fill(); ctx.strokeStyle = outfitDark; ctx.lineWidth = 1.5; ctx.stroke(); }
    if (F('mask')) {
      ctx.save(); ctx.beginPath(); ctx.arc(0, -12, 29, 0, 7); ctx.clip();
      ctx.fillStyle = 'rgba(245,245,245,0.92)'; ctx.fillRect(0, -42, 32, 60);
      line(ctx, [[4, -30], [12, 10]], '#c4182c', 2.5); line(ctx, [[14, -30], [20, 8]], '#c4182c', 2.5);
      ell(ctx, 11, -5, 5, 6, '#111'); ell(ctx, 11, -4, 2, 2.5, '#ffd23d');
      ctx.restore();
    }

    // ---- Cabelo da frente ----
    if (L.style !== 5) {
      const fill = split ? (() => { const g = ctx.createLinearGradient(-1, 0, 1, 0); g.addColorStop(0, '#f4f4ff'); g.addColorStop(0.5, '#f4f4ff'); g.addColorStop(0.5, '#d42a2a'); g.addColorStop(1, '#d42a2a'); return g; })() : hair;
      ctx.fillStyle = fill; ctx.strokeStyle = hairDark; ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (L.style === 0 || L.style === 3 || L.style === 4) {
        const wild = L.style === 3, messy = L.style === 4, tall = F('tallhair');
        const n = wild ? 8 : messy ? 12 : 10;
        const hi = tall ? 60 : wild ? 54 : messy ? 38 : 46, lo = wild ? 32 : 33;
        ctx.moveTo(-34, wild ? 2 : -2);
        if (wild) ctx.lineTo(-46, -8);
        for (let i = 0; i <= n; i++) {
          const a = Math.PI + (i / n) * Math.PI;
          const r = i % 2 ? hi : lo;
          ctx.lineTo(Math.cos(a) * r * (tall ? 0.8 : 1), -12 + Math.sin(a) * r * (wild ? 0.95 : 1));
        }
        if (wild) ctx.lineTo(46, -8);
        ctx.lineTo(34, wild ? 2 : -2);
      } else {
        ctx.moveTo(-34, 2); ctx.lineTo(-33, -14);
        ctx.arc(0, -12, 33.5, Math.PI * 1.03, Math.PI * 1.97);
        ctx.lineTo(34, 2);
      }
      if (L.style === 7) { // franja cobrindo um olho
        ctx.lineTo(30, 4); ctx.quadraticCurveTo(18, 6, 4, -14); ctx.lineTo(-6, -15); ctx.lineTo(-13, -21); ctx.lineTo(-19, -12); ctx.lineTo(-26, -15);
      } else if (L.style === 6) {
        ctx.lineTo(27, -14); ctx.lineTo(18, -16); ctx.lineTo(10, -14); ctx.lineTo(2, -17); ctx.lineTo(-6, -14); ctx.lineTo(-14, -17); ctx.lineTo(-22, -14); ctx.lineTo(-27, -15);
      } else {
        ctx.lineTo(27, -14); ctx.lineTo(20, -10); ctx.lineTo(15, -20); ctx.lineTo(7, -12);
        ctx.lineTo(1, -22); ctx.lineTo(-6, -13); ctx.lineTo(-13, -21); ctx.lineTo(-19, -10); ctx.lineTo(-26, -15);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -14, 24, Math.PI * 1.2, Math.PI * 1.45); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -14, 22, Math.PI * 1.2, Math.PI * 1.4); ctx.stroke();
    }
    if (F('ahoge')) { ctx.strokeStyle = hair; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -44); ctx.quadraticCurveTo(4, -60, 13, -56); ctx.quadraticCurveTo(8, -52, 5, -46); ctx.stroke(); }
    if (F('blindfold') && evo < 2) { ctx.fillStyle = '#111118'; ctx.beginPath(); ctx.roundRect(-33, -14, 66, 10, 4); ctx.fill(); }

    // ---- Acessórios ----
    const ac = L.accC || '#ffffff';
    switch (L.acc) {
      case 'plate':
        ctx.fillStyle = ac; ctx.beginPath(); ctx.moveTo(-31, -25); ctx.quadraticCurveTo(0, -35, 31, -25); ctx.lineTo(31, -19); ctx.quadraticCurveTo(0, -29, -31, -19); ctx.fill();
        ctx.fillStyle = '#c8d0dc'; ctx.strokeStyle = '#6d7c91'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-10, -33, 20, 10, 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -28, 3, 0, 5.5); ctx.stroke();
        line(ctx, [[-31, -22], [-42, -16 + Math.sin(t * 6) * 3]], ac, 3);
        break;
      case 'bandana':
        ctx.fillStyle = ac; ctx.beginPath(); ctx.arc(0, -14, 33, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(28, -26); ctx.quadraticCurveTo(0, -36, -28, -26); ctx.closePath(); ctx.fill();
        break;
      case 'strawhat':
        ell(ctx, 0, -36, 46, 10, ac, shade(ac, -0.35), 2);
        ctx.fillStyle = ac; ctx.beginPath(); ctx.ellipse(0, -42, 26, 18, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d42a2a'; ctx.fillRect(-26, -44, 52, 6);
        break;
      case 'cap':
        ctx.fillStyle = ac; ctx.beginPath(); ctx.ellipse(0, -30, 34, 18, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(-34, -32, 68, 6); ctx.fillRect(4, -30, 30, 4);
        ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(-10, -38, 4, 0, 7); ctx.fill();
        break;
      case 'scarf':
        ctx.fillStyle = ac; ctx.strokeStyle = shade(ac, -0.35); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-17, 10, 34, 8, 4); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-12, 15); ctx.quadraticCurveTo(-30, 22, -36 + Math.sin(t * 5) * 4, 30); ctx.lineTo(-30, 33); ctx.quadraticCurveTo(-22, 24, -6, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
    }
    if (F('goggles')) { ell(ctx, -9, -31, 6, 5, '#7cd4ff', '#5a3a22', 2); ell(ctx, 9, -31, 6, 5, '#7cd4ff', '#5a3a22', 2); }
    if (F('earrings')) for (let k = 0; k < 3; k++) ell(ctx, -30, -4 + k * 4, 1.6, 1.6, '#ffd23d');
    if (F('hanafuda')) for (const s of [-1, 1]) { ctx.fillStyle = '#f4f0e0'; ctx.fillRect(s * 30 - 3, -2, 6, 10); ctx.fillStyle = '#d42a2a'; ctx.beginPath(); ctx.arc(s * 30, 5, 2, 0, 7); ctx.fill(); }
    if (F('sparks')) {
      ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1, x = Math.cos(a) * 36, y = -10 + Math.sin(a) * 30; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x, y + 6); ctx.lineTo(x + 5, y + 11); ctx.stroke(); }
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
    ctx.translate(64, 69); ctx.scale(1.0, 1.0);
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

  // quanto cada tipo de ataque rende em média (para DPS e auto-posicionar)
  function atkFactor(a) {
    switch (a.k) {
      case 'melee': return a.splash ? 1.3 : 1;
      case 'proj': return (a.pierce ? 1.4 : 1) * (a.explode ? 1.6 : 1) * (a.burn ? 1.3 : 1);
      case 'beam': return 1.8;
      case 'chain': return 1 + 0.6 * (a.jumps || 2);
      case 'wave': return 1.8;
      case 'multi': return a.n * 0.8;
      case 'barrage': return a.n;
      case 'ground': return 1.8;
      case 'spikes': return 2.2;
    }
    return 1;
  }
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
    const ultF = 1 + (d.ult.mult || 4) / (d.ult.every || 6) * 0.6;
    return { dmg, spd, range, crit, critMult, gold, type: d.type, dps: dmg * spd * (1 + crit * (critMult - 1)) * atkFactor(d.atk) * ultF };
  };
  G.unitName = function (u) {
    const d = G.UNITS[u.defId];
    return d.name + (u.evo ? ' ' + G.EVO_NAMES[u.evo] : '');
  };
})();
