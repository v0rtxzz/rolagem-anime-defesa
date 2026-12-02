/* Desenho: cenário de cada fase, efeitos, HUD, prévia de onda, medidor de dano e pausa (parte do G.Battle) */
window.G = window.G || {};

(function () {
  const W = 960, H = 540, MAX_LIVES = 20;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function ell2(ctx, x, y, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); }
  function line2(ctx, x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  Object.assign(G.Battle, {
    renderBackground(z) {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const ctx = c.getContext('2d'); ctx.scale(2, 2);
      const rnd = (() => { let sd = 1234 + z * 99; return () => (sd = (sd * 9301 + 49297) % 233280) / 233280; })();
      const grad = (a, b) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
      const specks = (n, col, w, h) => { for (let i = 0; i < n; i++) { ctx.fillStyle = col; ctx.fillRect(rnd() * W, rnd() * H, w, h); } };
      const T = (G.ZONES[z] && G.ZONES[z].theme) || 'village';
      const fill = (a, b) => { ctx.fillStyle = grad(a, b); ctx.fillRect(0, 0, W, H); groundTexture(); };
      const NIGHT = ['castle', 'devilcity', 'shibuya', 'dungeon', 'portal'].indexOf(T) >= 0;
      const GREEN = ['village', 'clover', 'jungle', 'namek'].indexOf(T) >= 0;
      // textura do chão: manchas grandes claras/escuras + granulado fino + tufos de grama
      const groundTexture = () => {
        for (let i = 0; i < 46; i++) {
          const x = rnd() * W, y = rnd() * H, r = 40 + rnd() * 110, dark = rnd() < 0.55;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, dark ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        }
        for (let i = 0; i < 5200; i++) { const v = rnd(); ctx.fillStyle = v < 0.5 ? 'rgba(0,0,0,' + (0.04 + v * 0.08) + ')' : 'rgba(255,255,255,' + ((v - 0.5) * 0.1) + ')'; ctx.fillRect(rnd() * W, rnd() * H, 1.2, 1.2); }
        if (GREEN) for (let i = 0; i < 420; i++) {
          const x = rnd() * W, y = rnd() * H, h = 3 + rnd() * 5; ctx.strokeStyle = rnd() < 0.5 ? 'rgba(20,70,20,0.35)' : 'rgba(170,230,120,0.30)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y - h); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - h * 1.1); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - h * 0.8); ctx.stroke();
        }
      };
      const deco = (fn, n, minD) => {
        let placed = 0, tries = 0;
        while (placed < n && tries++ < 800) {
          const x = rnd() * W, y = rnd() * H;
          if (this.distToPath(x, y) < minD) continue;
          if (this.slots.some(s => Math.hypot(s.x - x, s.y - y) < 50)) continue;
          // sombra projetada (luz vindo do alto à esquerda)
          ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 6; ctx.shadowBlur = 7;
          fn(x, y); ctx.restore(); placed++;
        }
      };
      const tree = (x, y, cols, r) => {   // copa com volume: base escura, folhas e brilho do sol
        ctx.fillStyle = '#4a3020'; ctx.fillRect(x - 3.5, y - 2, 7, 20); ctx.fillStyle = '#6a4630'; ctx.fillRect(x - 3.5, y - 2, 3, 20);
        const dk = G.shade(cols[0], -0.35);
        for (let i = 0; i < 7; i++) { ctx.fillStyle = dk; ctx.beginPath(); ctx.arc(x + Math.cos(i * 0.9) * r * 0.75, y - r * 0.55 + Math.sin(i * 0.9) * r * 0.55, r * 0.72, 0, 7); ctx.fill(); }
        for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.1) * r * 0.55 - 1, y - r * 0.7 + Math.sin(i * 1.1) * r * 0.45 - 1, r * 0.6, 0, 7); ctx.fill(); }
        ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,220,0.22)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 1.05, r * 0.45, 0, 7); ctx.fill(); ctx.restore();
      };
      const building = (x, y, w, h, body, win, lit) => {
        ctx.fillStyle = body; ctx.fillRect(x - w / 2, y - h, w, h);
        for (let yy = y - h + 6; yy < y - 6; yy += 9) for (let xx = x - w / 2 + 5; xx < x + w / 2 - 5; xx += 8) { ctx.fillStyle = rnd() < lit ? win : 'rgba(0,0,0,0.25)'; ctx.fillRect(xx, yy, 4, 4); }
      };
      const moon = (x, y, r, col, cut) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); if (cut) { ctx.fillStyle = cut; ctx.beginPath(); ctx.arc(x - r * 0.4, y - r * 0.25, r * 0.9, 0, 7); ctx.fill(); } };
      switch (T) {
        case 'village': // Naruto: vila com telhados coloridos e árvores
          fill('#8fdc6b', '#4fa84a'); specks(260, 'rgba(40,110,40,0.35)', 2, 5);
          // rostos esculpidos na montanha
          ctx.fillStyle = '#b89a7a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 22); ctx.quadraticCurveTo(W / 2, 40, 0, 22); ctx.fill();
          deco((x, y) => {
            if (rnd() < 0.5) { ctx.fillStyle = '#f0e0c0'; ctx.fillRect(x - 18, y - 8, 36, 24); ctx.fillStyle = ['#d0402a', '#3a7ad0', '#e08a2a'][Math.floor(rnd() * 3)]; ctx.beginPath(); ctx.moveTo(x - 24, y - 6); ctx.lineTo(x, y - 24); ctx.lineTo(x + 24, y - 6); ctx.fill(); ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 4, y + 4, 8, 12); }
            else tree(x, y, ['#2f8a3a', '#3fa84a', '#257a30'], 13);
          }, 12, 62); break;
        case 'sea': // One Piece: mar, ilhas de areia, navios e palmeiras
          fill('#3fb3e8', '#1a6fb8');
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
          for (let i = 0; i < 60; i++) { const x = rnd() * W, y = rnd() * H; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
          ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.beginPath(); this.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
          ctx.lineWidth = 150; ctx.strokeStyle = '#f3dc9a'; ctx.stroke(); ctx.lineWidth = 130; ctx.strokeStyle = '#f7e6b0'; ctx.stroke();
          deco((x, y) => {
            if (rnd() < 0.5) { ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x + 26, y); ctx.lineTo(x + 18, y + 12); ctx.lineTo(x - 18, y + 12); ctx.fill(); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 2, y - 34, 4, 34); ctx.fillStyle = '#f4f0e0'; ctx.fillRect(x - 16, y - 30, 32, 20); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x, y - 20, 5, 0, 7); ctx.fill(); }
            else { ctx.fillStyle = '#f7e6b0'; ctx.beginPath(); ctx.ellipse(x, y + 12, 26, 9, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.quadraticCurveTo(x + 4, y - 8, x - 2, y - 24); ctx.stroke(); ctx.fillStyle = '#2f9a4a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x - 2 + Math.cos(i * 1.25) * 10, y - 24 + Math.sin(i * 1.25) * 5, 12, 4, i * 1.25, 0, 7); ctx.fill(); } }
          }, 10, 90); break;
        case 'namek': // Dragon Ball: grama azul-esverdeada, árvores-bola e casas-cúpula
          fill('#9fe3c0', '#5cbf8f'); specks(150, 'rgba(30,120,90,0.3)', 3, 3);
          deco((x, y) => {
            if (rnd() < 0.55) { ctx.strokeStyle = '#6a5a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.lineTo(x, y - 8); ctx.stroke(); ctx.fillStyle = '#3fa8a0'; ctx.beginPath(); ctx.arc(x, y - 16, 12, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x - 4, y - 20, 4, 0, 7); ctx.fill(); }
            else { ctx.fillStyle = '#f0f4e8'; ctx.beginPath(); ctx.arc(x, y + 8, 18, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#4a6a5a'; ctx.beginPath(); ctx.arc(x - 6, y + 2, 3, 0, 7); ctx.arc(x + 6, y + 2, 3, 0, 7); ctx.fill(); }
          }, 14, 58); break;
        case 'castle': // Demon Slayer: castelo infinito, piso de madeira, portas de papel e lanternas
          fill('#3a1a2a', '#150812');
          ctx.strokeStyle = 'rgba(255,200,150,0.06)'; ctx.lineWidth = 1; for (let y = 0; y < H; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          moon(890, 55, 30, 'rgba(255,240,220,0.9)');
          deco((x, y) => {
            if (rnd() < 0.5) { ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - 18, y - 22, 36, 34); ctx.strokeStyle = '#3a1a0a'; ctx.lineWidth = 2; ctx.strokeRect(x - 18, y - 22, 36, 34); ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x, y + 12); ctx.moveTo(x - 18, y - 5); ctx.lineTo(x + 18, y - 5); ctx.stroke(); }
            else { ctx.fillStyle = 'rgba(255,180,80,0.25)'; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.ellipse(x, y, 9, 12, 0, 0, 7); ctx.fill(); }
          }, 12, 60); break;
        case 'heroes': // My Hero Academia: cidade de dia, prédios coloridos e a escola de heróis
          fill('#c8d8e8', '#8aa0b4'); specks(120, 'rgba(255,255,255,0.35)', 3, 3);
          ctx.fillStyle = '#d8e0e8'; ctx.fillRect(0, 0, W, 30); for (let x = 20; x < W; x += 120) building(x, 30, 60, 30, '#9fb4c8', '#ffffff', 0.6);
          deco((x, y) => {
            if (rnd() < 0.7) building(x, y + 14, 26 + rnd() * 18, 40 + rnd() * 26, ['#e85a5a', '#5a8ae8', '#e8c85a', '#5ac88a'][Math.floor(rnd() * 4)], '#e8f4ff', 0.7);
            else tree(x, y, ['#4fa84a', '#3f8a3a'], 11);
          }, 13, 62); break;
        case 'walls': // Attack on Titan: muralha, casas em ruínas
          fill('#d9c7a0', '#b39a6e'); specks(200, 'rgba(110,80,40,0.3)', 3, 2);
          ctx.fillStyle = '#8a7a6a'; ctx.fillRect(0, 0, W, 26);
          ctx.strokeStyle = 'rgba(0,0,0,0.2)'; for (let x = 0; x < W; x += 30) { ctx.strokeRect(x, 0, 30, 13); ctx.strokeRect(x + 15, 13, 30, 13); }
          deco((x, y) => { ctx.fillStyle = '#a8826a'; ctx.fillRect(x - 16, y - 10, 32, 24); ctx.fillStyle = '#6a3a2a'; ctx.beginPath(); ctx.moveTo(x - 20, y - 8); ctx.lineTo(x - 2, y - 26); ctx.lineTo(x + 14, y - 14); ctx.lineTo(x + 20, y - 8); ctx.fill(); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 2, y + 2, 8, 12); }, 11, 62); break;
        case 'clover': // Black Clover: campos do reino, torres de pedra com bandeiras e moinhos
          fill('#b8e07a', '#6aa84a'); specks(220, 'rgba(60,120,40,0.35)', 2, 5);
          deco((x, y) => {
            const r = rnd();
            if (r < 0.4) { ctx.fillStyle = '#a8a8b8'; ctx.fillRect(x - 10, y - 34, 20, 46); ctx.fillStyle = '#3a4a8a'; ctx.beginPath(); ctx.moveTo(x - 13, y - 34); ctx.lineTo(x, y - 52); ctx.lineTo(x + 13, y - 34); ctx.fill(); ctx.fillStyle = '#3fbf6a'; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x + 14, y - 47); ctx.lineTo(x, y - 42); ctx.fill(); }
            else if (r < 0.65) { ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - 6, y - 26, 12, 36); ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + Math.cos(a) * 20, y - 26 + Math.sin(a) * 20); ctx.stroke(); } }
            else tree(x, y, ['#2f8a3a', '#4fb84a'], 12);
          }, 13, 62); break;
        case 'magnolia': // Fairy Tail: cidade de pedra, casas de telhado azul e a guilda com bandeira
          fill('#efe0cc', '#c8b098');
          ctx.strokeStyle = 'rgba(120,90,60,0.18)'; ctx.lineWidth = 1; for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 * 12; x < W; x += 24) ctx.strokeRect(x, y, 24, 16);
          deco((x, y) => {
            if (rnd() < 0.2) { ctx.fillStyle = '#e8c8a0'; ctx.fillRect(x - 26, y - 22, 52, 34); ctx.fillStyle = '#c4182c'; ctx.beginPath(); ctx.moveTo(x - 30, y - 22); ctx.lineTo(x, y - 44); ctx.lineTo(x + 30, y - 22); ctx.fill(); ctx.fillStyle = '#ffd23d'; ctx.fillRect(x - 2, y - 62, 3, 20); ctx.fillStyle = '#ff5fa8'; ctx.fillRect(x + 1, y - 62, 14, 9); }
            else { ctx.fillStyle = '#f4ecdc'; ctx.fillRect(x - 15, y - 10, 30, 22); ctx.fillStyle = ['#3a6ad0', '#8a4ad0', '#2a9a8a'][Math.floor(rnd() * 3)]; ctx.beginPath(); ctx.moveTo(x - 19, y - 9); ctx.lineTo(x, y - 26); ctx.lineTo(x + 19, y - 9); ctx.fill(); ctx.fillStyle = '#7dd3ff'; ctx.fillRect(x - 9, y - 4, 6, 6); ctx.fillRect(x + 3, y - 4, 6, 6); }
          }, 12, 62); break;
        case 'jungle': // Hunter x Hunter: floresta densa com árvores gigantes
          fill('#2f6a3a', '#183a22'); specks(260, 'rgba(120,200,100,0.18)', 3, 3);
          deco((x, y) => { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 6, y - 4, 12, 26); for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#1f5a2a', '#2f7a3a', '#3f8a3a'][i % 3]; ctx.beginPath(); ctx.arc(x + Math.cos(i) * 18, y - 16 + Math.sin(i * 2) * 10, 17, 0, 7); ctx.fill(); } }, 15, 60);
          deco((x, y) => { ctx.strokeStyle = '#4f9a3a'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + k * 8, y - 10, x + k * 12, y - 6); ctx.stroke(); } }, 25, 45); break;
        case 'devilcity': // Chainsaw Man: Tóquio à noite com janelas vermelhas e postes
          fill('#2a1418', '#120708'); moon(860, 60, 34, 'rgba(255,120,90,0.85)');
          deco((x, y) => {
            if (rnd() < 0.75) building(x, y + 10, 30 + rnd() * 20, 40 + rnd() * 34, '#1e1418', '#ff3d3d', 0.35);
            else { ctx.strokeStyle = '#3a2a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x, y - 30); ctx.moveTo(x - 12, y - 24); ctx.lineTo(x + 12, y - 24); ctx.stroke(); }
          }, 13, 60);
          for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(160,20,30,0.25)'; ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 18, 7, 0, 0, 7); ctx.fill(); } break;
        case 'hueco': // Bleach: deserto branco, céu negro, lua crescente e árvores de quartzo
          fill('#ece8e0', '#c8c0b0');
          ctx.fillStyle = '#0a0a12'; ctx.fillRect(0, 0, W, 60); moon(840, 30, 22, '#f4f4ff', '#0a0a12');
          deco((x, y) => {
            if (rnd() < 0.5) { ctx.strokeStyle = '#f4f4ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x, y - 18); ctx.lineTo(x - 12, y - 30); ctx.moveTo(x, y - 10); ctx.lineTo(x + 12, y - 24); ctx.stroke(); }
            else { ctx.fillStyle = '#dcd6cc'; ctx.fillRect(x - 7, y - 30, 14, 42); ctx.fillStyle = '#b8b0a4'; ctx.fillRect(x - 9, y - 34, 18, 5); }
          }, 12, 60); break;
        case 'egypt': // JoJo: deserto do Cairo ao pôr do sol, pirâmides, obeliscos e palmeiras
          fill('#ffb86a', '#c8823a'); specks(180, 'rgba(120,70,20,0.3)', 3, 2);
          ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.beginPath(); ctx.arc(120, 40, 26, 0, 7); ctx.fill();
          deco((x, y) => {
            const r = rnd();
            if (r < 0.4) { ctx.fillStyle = '#d9a650'; ctx.beginPath(); ctx.moveTo(x - 34, y + 18); ctx.lineTo(x, y - 26); ctx.lineTo(x + 34, y + 18); ctx.fill(); ctx.fillStyle = '#b8803a'; ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + 34, y + 18); ctx.lineTo(x + 8, y + 18); ctx.fill(); }
            else if (r < 0.65) { ctx.fillStyle = '#e8c88a'; ctx.beginPath(); ctx.moveTo(x - 5, y + 14); ctx.lineTo(x - 3, y - 30); ctx.lineTo(x, y - 36); ctx.lineTo(x + 3, y - 30); ctx.lineTo(x + 5, y + 14); ctx.fill(); }
            else { ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.quadraticCurveTo(x + 4, y - 6, x - 2, y - 22); ctx.stroke(); ctx.fillStyle = '#3f8a3a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x - 2 + Math.cos(i * 1.25) * 10, y - 22 + Math.sin(i * 1.25) * 5, 12, 4, i * 1.25, 0, 7); ctx.fill(); } }
          }, 11, 70); break;
        case 'shibuya': // Jujutsu Kaisen: Shibuya à noite com neon
          fill('#2a2a3a', '#14141e');
          ctx.strokeStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          deco((x, y) => { const w = 30 + rnd() * 20, h = 36 + rnd() * 30; building(x, y, w, h, '#1e1e2a', '#ffe68a', 0.5); ctx.fillStyle = ['#ff3d9a', '#3df2ff', '#a855ff'][Math.floor(rnd() * 3)]; ctx.fillRect(x - w / 2, y - h - 4, w, 3); }, 13, 60); break;
        case 'dungeon': // Solo Leveling: masmorra de pedra, cristais brilhantes e o portal vermelho
          fill('#2a2a35', '#121218');
          ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; for (let y = 0; y < H; y += 30) for (let x = (y / 30) % 2 * 30; x < W; x += 60) ctx.strokeRect(x, y, 60, 30);
          const gate = ctx.createRadialGradient(W - 60, 60, 4, W - 60, 60, 70); gate.addColorStop(0, 'rgba(255,60,60,0.9)'); gate.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = gate; ctx.beginPath(); ctx.arc(W - 60, 60, 70, 0, 7); ctx.fill();
          deco((x, y) => { const c = ['#5ec8ff', '#a855ff', '#3df2ff'][Math.floor(rnd() * 3)]; const g = ctx.createRadialGradient(x, y - 8, 1, x, y - 8, 26); g.addColorStop(0, G.rgba(c, 0.5)); g.addColorStop(1, G.rgba(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8, 26, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 8, y + 8); ctx.lineTo(x - 3, y - 22); ctx.lineTo(x + 4, y - 12); ctx.lineTo(x + 9, y + 8); ctx.fill(); }, 14, 58); break;
        case 'cityz': // One Punch Man: cidade destruída, crateras e prédios quebrados
          fill('#b8a898', '#7a6a5a'); specks(220, 'rgba(60,40,30,0.3)', 3, 2);
          deco((x, y) => {
            if (rnd() < 0.55) { const w = 30 + rnd() * 16, h = 30 + rnd() * 30; ctx.fillStyle = '#6a6a72'; ctx.beginPath(); ctx.moveTo(x - w / 2, y + 10); ctx.lineTo(x - w / 2, y - h); ctx.lineTo(x - w / 6, y - h + 10); ctx.lineTo(x + w / 6, y - h - 6); ctx.lineTo(x + w / 2, y - h + 14); ctx.lineTo(x + w / 2, y + 10); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 4; k++) ctx.fillRect(x - w / 2 + 5 + k * 7, y - h / 2, 4, 4); }
            else { ctx.fillStyle = 'rgba(60,40,30,0.45)'; ctx.beginPath(); ctx.ellipse(x, y, 26, 11, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(40,30,20,0.6)'; ctx.lineWidth = 2; ctx.stroke(); }
          }, 13, 62); break;
        case 'portal': // Multiverso: espaço, nebulosas e ilhas flutuantes
          fill('#1a0a3a', '#05020f');
          for (let i = 0; i < 160; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd() * 0.7) + ')'; ctx.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
          for (let i = 0; i < 5; i++) { const x = rnd() * W, y = rnd() * H, c = ['#ff5cf0', '#5ec8ff', '#a855ff'][i % 3]; const g = ctx.createRadialGradient(x, y, 4, x, y, 120); g.addColorStop(0, G.rgba(c, 0.25)); g.addColorStop(1, G.rgba(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 120, 0, 7); ctx.fill(); }
          deco((x, y) => { ctx.fillStyle = '#4a3a6a'; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.lineTo(x + 6, y + 18); ctx.lineTo(x - 8, y + 14); ctx.fill(); ctx.fillStyle = '#6fd36f'; ctx.fillRect(x - 22, y - 4, 44, 5); }, 10, 60); break;
      }

      // caminho com cara de lugar de verdade (terra, pedra, asfalto, areia...)
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const pathLine = () => { ctx.beginPath(); this.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); };
      const stroke = (w, col, dash) => { pathLine(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
      const ROAD = {
        village: ['dirt', '#9a7a52', '#6e5434'], clover: ['dirt', '#a8865a', '#74583a'], jungle: ['dirt', '#6a5236', '#463624'], walls: ['dirt', '#a08a66', '#6a5a40'],
        namek: ['dirt', '#c8d8a8', '#8aa078'], sea: ['sand', '#e8d29a', '#b89a62'], egypt: ['sand', '#e2b46e', '#a87a3e'], hueco: ['sand', '#d8d2c6', '#a8a094'],
        castle: ['stone', '#6a4a3a', '#3a2620'], magnolia: ['stone', '#b0a08a', '#786a58'], dungeon: ['stone', '#4a4a56', '#26262e'],
        heroes: ['asphalt', '#5a5e66', '#3a3d44'], devilcity: ['asphalt', '#3a3436', '#1e1a1c'], shibuya: ['asphalt', '#3a3a46', '#1e1e28'], cityz: ['asphalt', '#6a625c', '#3e3834'],
        portal: ['void', '#3a2a6a', '#1a0f3a']
      }[T] || ['dirt', '#9a7a52', '#6e5434'];
      const [kind, base, edge] = ROAD;
      stroke(74, 'rgba(0,0,0,0.30)');            // sombra/borda externa
      stroke(66, edge);
      // o miolo do caminho é desenhado numa camada própria e recortado no formato exato da estrada
      const L = document.createElement('canvas'); L.width = W * 2; L.height = H * 2;
      const main = ctx; const lc = L.getContext('2d'); lc.scale(2, 2); lc.lineJoin = 'round'; lc.lineCap = 'round';
      const pl = () => { lc.beginPath(); this.pts.forEach((p, i) => i ? lc.lineTo(p.x, p.y) : lc.moveTo(p.x, p.y)); };
      const st = (w, col, dash) => { pl(); lc.lineWidth = w; lc.strokeStyle = col; lc.setLineDash(dash || []); lc.stroke(); lc.setLineDash([]); };
      const along = (step, fn) => { for (let d = 0; d < this.pathLen; d += step) { const p = this.posAt(d), q = this.posAt(Math.min(this.pathLen, d + 2)); fn(p, Math.atan2(q.y - p.y, q.x - p.x), d); } };
      const speck = (n, spread, a1, a2) => { for (let i = 0; i < n; i++) { const p = this.posAt(rnd() * this.pathLen); lc.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,' + a1 + ')' : 'rgba(255,255,255,' + a2 + ')'; lc.fillRect(p.x + (rnd() - 0.5) * spread, p.y + (rnd() - 0.5) * spread, 1.6, 1.6); } };
      st(80, base);
      if (kind === 'dirt' || kind === 'sand') {
        if (kind === 'dirt') { st(31, 'rgba(40,25,10,0.20)'); st(21, base); }   // marcas de roda (paralelas perfeitas)
        speck(1800, 60, 0.14, 0.12);
        along(17, (p, a) => { if (rnd() < 0.75) { const o = (rnd() - 0.5) * 48; lc.fillStyle = kind === 'dirt' ? 'rgba(125,115,105,0.85)' : 'rgba(150,110,60,0.35)'; lc.beginPath(); lc.ellipse(p.x - Math.sin(a) * o, p.y + Math.cos(a) * o, 1.6 + rnd() * 2.6, 1.2 + rnd() * 2, rnd() * 3, 0, 7); lc.fill(); } });
        if (kind === 'sand') along(16, (p, a) => { lc.strokeStyle = 'rgba(120,80,30,0.16)'; lc.lineWidth = 1.4; const o = (rnd() - 0.5) * 40; lc.beginPath(); lc.arc(p.x - Math.sin(a) * o, p.y + Math.cos(a) * o, 8, a + 0.3, a + 2.6); lc.stroke(); });
      } else if (kind === 'stone') {
        along(10.5, (p, a, d) => { for (let k = -3; k <= 3; k++) { const o = k * 10 + ((Math.round(d / 10.5)) % 2 ? 5 : 0);
          lc.save(); lc.translate(p.x - Math.sin(a) * o, p.y + Math.cos(a) * o); lc.rotate(a); lc.fillStyle = G.shade(base, (rnd() - 0.5) * 0.35); lc.strokeStyle = 'rgba(0,0,0,0.35)'; lc.lineWidth = 1;
          lc.beginPath(); lc.roundRect(-5, -4.5, 10, 9, 2.2); lc.fill(); lc.stroke(); lc.restore(); } });
      } else if (kind === 'asphalt') {
        speck(2600, 60, 0.16, 0.07);
        st(48.5, 'rgba(235,235,235,0.6)'); st(45.5, base);                     // faixas laterais
        speck(900, 44, 0.12, 0.05);
        st(2.5, 'rgba(255,214,90,0.8)', [14, 12]);                              // faixa central
        if (T === 'cityz') for (let i = 0; i < 12; i++) { const p = this.posAt(rnd() * this.pathLen); lc.strokeStyle = 'rgba(0,0,0,0.5)'; lc.lineWidth = 1.2; lc.beginPath(); lc.moveTo(p.x, p.y); for (let k = 0; k < 4; k++) lc.lineTo(p.x + (rnd() - 0.5) * 34, p.y + (rnd() - 0.5) * 34); lc.stroke(); }
      } else { st(44, 'rgba(160,110,255,0.25)'); st(3, 'rgba(220,190,255,0.7)', [6, 10]); }
      // sombra interna nas bordas (dá volume)
      st(56, 'rgba(0,0,0,0)');
      lc.globalCompositeOperation = 'destination-in'; st(56, '#000'); lc.globalCompositeOperation = 'source-over';
      main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.drawImage(L, 0, 0); main.restore();
      { const g2 = ctx; pathLine(); g2.lineWidth = 56; g2.strokeStyle = 'rgba(0,0,0,0.10)'; g2.stroke(); pathLine(); g2.lineWidth = 50; g2.strokeStyle = 'rgba(0,0,0,0)'; }
      // iluminação: luz do alto à esquerda + vinheta nas bordas
      const sun = ctx.createLinearGradient(0, 0, W, H);
      sun.addColorStop(0, NIGHT ? 'rgba(120,150,255,0.10)' : 'rgba(255,240,200,0.16)'); sun.addColorStop(0.6, 'rgba(0,0,0,0)'); sun.addColorStop(1, NIGHT ? 'rgba(0,0,20,0.25)' : 'rgba(0,0,0,0.12)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
      vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, NIGHT ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.28)');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
      return c;
    },

    /* ---------- Desenho de inimigos ---------- */

    /* Calcula deslocamento, giro e escala do boneco conforme a fase do ataque */
    poseOf(rt, sp) {
      const P = rt.pose, o = { ox: 0, oy: 0, rot: 0, sx: 1, sy: 1, alpha: 1, charge: 0, trail: 0, flare: 0, slam: 0 };
      if (!P) return o;
      const t = P.t, w = P.wind, af = t - w, face = rt.face || 1;
      const dx = P.tx - sp.x, dy = P.ty - sp.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      const cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
      if (P.ult && t < w) { const k = t / w; o.flare = k; o.sx = o.sy = 1 + 0.22 * k; o.oy = -8 * k; }
      switch (P.k) {
        case 'melee': case 'barrage': case 'multi': {
          const reach = Math.min(L * (P.k === 'multi' ? 0.8 : 0.6), P.k === 'multi' ? 120 : 58);
          if (t < w) { const k = t / w; o.ox -= ux * 7 * k; o.oy -= uy * 7 * k; o.rot = -0.18 * k * face; o.sx *= 1 - 0.06 * k; }
          else if (af < 0.07) { const k = af / 0.07; o.ox = ux * reach * k; o.oy = uy * reach * k; o.trail = 1; o.rot = 0.22 * face; o.sx *= 1.12; o.sy *= 0.9; if (P.k === 'multi') o.alpha = 0.55; }
          else { const k = cl((af - 0.07) / 0.27); o.ox = ux * reach * (1 - k); o.oy = uy * reach * (1 - k); o.trail = k < 0.4 ? 0.6 : 0; o.rot = 0.22 * face * (1 - k); }
          if (P.k === 'barrage' && af >= 0 && af < 0.38) { o.ox += G.rand(-3, 3); o.oy += G.rand(-3, 3); }
          break;
        }
        case 'proj': case 'note': {
          if (t < w) { o.charge = t / w; o.ox = -ux * 4 * (t / w); o.rot = -0.12 * face * (t / w); }
          else { const k = cl(af / 0.22); o.ox = -ux * 8 * (1 - k); o.oy = -uy * 8 * (1 - k); o.rot = 0.08 * face * (1 - k); }
          break;
        }
        case 'beam': case 'chain': case 'wave': {
          if (t < w) { const k = t / w; o.charge = k; o.sx *= 1 + 0.08 * k; o.sy *= 1 - 0.05 * k; o.ox = -ux * 5 * k; o.oy += Math.sin(t * 60) * k * 1.2; }
          else { const k = cl(af / 0.26); o.ox = -ux * 13 * (1 - k); o.oy = -uy * 13 * (1 - k); o.rot = (P.k === 'wave' ? 0.7 : 0.15) * face * (1 - k); o.trail = P.k === 'wave' && k < 0.3 ? 0.5 : 0; }
          break;
        }
        case 'ground': case 'spikes': {
          if (t < w) { const k = t / w; o.oy -= Math.sin(k * Math.PI * 0.5) * 24; o.sx *= 0.92; o.sy *= 1.1; o.charge = P.k === 'spikes' ? k : 0; }
          else { const k = cl(af / 0.22); o.oy -= 24 * (1 - cl(af / 0.06)); if (af > 0.06) { o.sx *= 1 + 0.28 * (1 - k); o.sy *= 1 - 0.22 * (1 - k); o.slam = 1 - k; } }
          break;
        }
      }
      return o;
    },
    /* Visual que muda a cada "Melhorar" no mapa:
       Nv1 círculo no chão · Nv2 runas girando · Nv3 aura · Nv4 partículas subindo · Nv5 coroa e chamas */
    lvlColor(lv, rar) { return ['#ffffff', '#7df9ff', '#4dff88', '#b05cff', '#ff5fa8', '#ffd23d'][lv] || rar.color; },
    drawLevelBack(ctx, rt, sp, d, rar) {
      const lv = rt.lv, T = this.time; if (!lv) return;
      const c = this.lvlColor(lv, rar);
      ctx.save(); ctx.translate(sp.x, sp.y + 12);
      ctx.strokeStyle = G.rgba(c, 0.8); ctx.lineWidth = 2 + lv * 0.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 24 + lv * 2, 8 + lv * 0.7, 0, 0, 7); ctx.stroke();
      if (lv >= 2) {
        ctx.fillStyle = c;
        for (let k = 0; k < 4 + lv; k++) { const a = T * 1.5 + k * Math.PI * 2 / (4 + lv); ctx.beginPath(); ctx.arc(Math.cos(a) * (24 + lv * 2), Math.sin(a) * (8 + lv * 0.7), 2.2, 0, 7); ctx.fill(); }
      }
      ctx.restore();
      if (lv >= 3) {
        const r = 40 + lv * 4 + Math.sin(T * 3) * 4, g = ctx.createRadialGradient(sp.x, sp.y - 22, 6, sp.x, sp.y - 22, r);
        g.addColorStop(0, G.rgba(c, 0.38)); g.addColorStop(1, G.rgba(c, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sp.x, sp.y - 22, r, 0, 7); ctx.fill();
      }
      if (lv >= 5) { // chamas douradas atrás
        ctx.save(); ctx.globalAlpha = 0.55;
        for (let k = 0; k < 7; k++) {
          const x = sp.x - 24 + k * 8, h = 26 + 14 * Math.abs(Math.sin(T * 6 + k * 1.3));
          ctx.fillStyle = k % 2 ? '#ffd23d' : '#ff7a2f'; ctx.beginPath(); ctx.moveTo(x - 6, sp.y + 10); ctx.quadraticCurveTo(x, sp.y + 10 - h * 1.6, x + 6, sp.y + 10); ctx.fill();
        }
        ctx.restore();
      }
      if (rt.lvlT > 0) { // onda ao subir de nível
        const k = 1 - rt.lvlT / 0.8; ctx.strokeStyle = G.rgba(c, 1 - k); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sp.x, sp.y - 20, 20 + k * 60, 0, 7); ctx.stroke();
      }
    },
    drawLevelFront(ctx, rt, sp, d, rar) {
      const lv = rt.lv, T = this.time; if (!lv) return;
      const c = this.lvlColor(lv, rar);
      if (lv >= 4) {
        for (let k = 0; k < 5; k++) {
          const ph = (T * 0.8 + k / 5) % 1, x = sp.x + Math.sin(k * 2.3 + T) * 22, y = sp.y + 8 - ph * 70;
          ctx.globalAlpha = 1 - ph; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (lv >= 5) { // coroa
        const y = sp.y - 78 + Math.sin(T * 3) * 2;
        ctx.fillStyle = '#ffd23d'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(sp.x - 11, y + 8); ctx.lineTo(sp.x - 11, y); ctx.lineTo(sp.x - 5, y + 4); ctx.lineTo(sp.x, y - 4); ctx.lineTo(sp.x + 5, y + 4); ctx.lineTo(sp.x + 11, y); ctx.lineTo(sp.x + 11, y + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff3d5a'; ctx.beginPath(); ctx.arc(sp.x, y + 4, 1.8, 0, 7); ctx.fill();
      }
    },
    drawUnitPose(ctx, rt, sp, img, bob, d, rar) {
      const o = this.poseOf(rt, sp), face = rt.face || 1, P = rt.pose;
      // entrada: cai do céu e amassa ao tocar o chão
      if (rt.dropT > 0) { const k = rt.dropT / 0.45; o.oy -= 260 * k * k; o.sy *= 1 + 0.25 * k; o.sx *= 1 - 0.15 * k; }
      // pulinho ao derrotar um inimigo
      if (rt.hopT > 0) { const k = rt.hopT / 0.35; o.oy -= Math.sin(k * Math.PI) * 12; }
      // giro ao subir de nível
      if (rt.spinT > 0) { o.sx *= Math.cos((1 - rt.spinT / 0.5) * Math.PI * 4); }
      // cresce um pouco a cada nível em campo
      if (rt.lv) { o.sx *= 1 + 0.04 * rt.lv; o.sy *= 1 + 0.04 * rt.lv; }
      // respirando quando parado
      if (!P && !(rt.dropT > 0)) { const b = Math.sin(this.time * 2.2 + sp.x * 0.05); o.sy *= 1 + b * 0.025; o.sx *= 1 - b * 0.015; }
      const bx = sp.x + o.ox, by = sp.y + 14 + o.oy;
      // aura crescente do especial
      if (o.flare > 0) {
        ctx.save(); ctx.translate(bx, by - 30);
        ctx.globalAlpha = 0.35 + 0.4 * o.flare;
        for (let k = 0; k < 12; k++) { ctx.rotate(Math.PI / 6 + this.time * 0.6); ctx.fillStyle = k % 2 ? P.color : '#ffffff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-5, -34 - 26 * o.flare); ctx.lineTo(5, -34 - 26 * o.flare); ctx.fill(); }
        ctx.restore();
      }
      // rastro (afterimages) no avanço
      if (o.trail > 0) {
        ctx.save();
        for (let k = 1; k <= 3; k++) {
          ctx.globalAlpha = 0.18 * o.trail * (4 - k) / 3;
          ctx.save(); ctx.translate(sp.x + o.ox * (1 - k * 0.25), sp.y + 14 + o.oy * (1 - k * 0.25)); ctx.scale(face, 1); ctx.drawImage(img, -36, -68 + bob, 72, 72); ctx.restore();
        }
        ctx.restore();
      }
      // poeira da pancada no chão
      if (o.slam > 0) { ctx.save(); ctx.globalAlpha = o.slam * 0.6; ctx.fillStyle = '#d8c8b0'; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.arc(sp.x + k * 9 * (1.5 - o.slam), sp.y + 20 - Math.abs(k) * 2 * o.slam, 4 + 3 * o.slam, 0, 7); ctx.fill(); } ctx.restore(); }
      // boneco
      ctx.save(); ctx.globalAlpha = o.alpha; ctx.translate(bx, by); ctx.rotate(o.rot); ctx.scale(face * o.sx, o.sy);
      ctx.drawImage(img, -36, -68 + bob, 72, 72);
      ctx.restore();
      // energia carregando na mão
      if (o.charge > 0) {
        const hx = bx + face * 20, hy = by - 26 + bob, r = 3 + 13 * o.charge;
        const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 1.8);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, P.color); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, r * 1.8, 0, 7); ctx.fill();
        ctx.strokeStyle = P.color; ctx.lineWidth = 1.5;
        for (let k = 0; k < 4; k++) { const a = this.time * 9 + k * 1.57, rr = 22 * (1 - o.charge) + r; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr); ctx.lineTo(hx + Math.cos(a) * (rr - 6), hy + Math.sin(a) * (rr - 6)); ctx.stroke(); }
      }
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

    render() {
      const ctx = this.ctx, s = G.state;
      if (!this.bg) return;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      if (this.shake > 0 && !G.reducedMotion()) ctx.translate(G.rand(-4, 4) * this.shake * 4, G.rand(-4, 4) * this.shake * 4);
      ctx.drawImage(this.bg, 0, 0, W, H);
      const T = this.time;

      for (const a of this.ambient) {
        if (a.kind === 'leaves') { ctx.fillStyle = '#5fbf4a'; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s, a.s * 0.5, a.life * 2 + a.ph, 0, 7); ctx.fill(); }
        else if (a.kind === 'bubbles') { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, 7); ctx.stroke(); }
        else if (a.kind === 'ki') { ctx.fillStyle = 'rgba(255,240,120,' + (0.4 + 0.5 * Math.sin(a.life * 5 + a.ph)) + ')'; ctx.beginPath(); ctx.arc(a.x, a.y, a.s * 0.6, 0, 7); ctx.fill(); }
        else if (a.kind === 'steam') { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(a.x, a.y, a.s, 0, 7); ctx.fill(); }
        else if (a.kind === 'sparks') { const k = 0.5 + 0.5 * Math.sin(a.life * 6 + a.ph); G.drawStar(ctx, a.x, a.y, 2 + k * 2, 'rgba(255,250,200,' + (0.3 + 0.6 * k) + ')'); }
        else if (a.kind === 'sand') { ctx.fillStyle = 'rgba(255,230,180,0.6)'; ctx.fillRect(a.x, a.y, a.s * 4, a.s * 0.6); }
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
          ctx.strokeStyle = rt.unit ? (G.UNITS[rt.unit.defId].secret ? '#ffffff' : G.rarOf(G.UNITS[rt.unit.defId]).color) : selecting ? '#ffe65a' : 'rgba(255,255,255,0.8)';
          ctx.stroke(); ctx.setLineDash([]);
          if (!rt.unit) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'bold 18px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('+', 0, 20); }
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
        const u = rt.unit, d = G.UNITS[u.defId], rar = G.rarOf(d);
        const bob = Math.sin(T * 3 + i) * 2;
        const a = rt.anim / 0.22;
        const img = G.getUnitCanvas(u.defId, u.evo, false, u.variant);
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
            ctx.fillStyle = d.secret ? (k % 2 ? '#000000' : '#ffffff') : d.rarity === 5 ? 'hsl(' + ((T * 120 + k * 120) % 360) + ',100%,65%)' : rar.color;
            ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 7); ctx.fill();
          }
        }
        ctx.restore();
        rt.lv = (s.slotLvl && s.slotLvl[i]) || 0;
        this.drawLevelBack(ctx, rt, sp, d, rar);
        this.drawUnitPose(ctx, rt, sp, img, bob, d, rar);
        this.drawLevelFront(ctx, rt, sp, d, rar);
        // barrinha de carga do especial
        const ch = (rt.count % d.ult.every) / d.ult.every;
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sp.x - 16, sp.y + 26, 32, 4);
        ctx.fillStyle = ch > 0.75 ? '#ffe65a' : '#b88bff'; ctx.fillRect(sp.x - 16, sp.y + 26, 32 * ch, 4);
        if (u.evo) { ctx.fillStyle = '#ffd23d'; ctx.font = 'bold 11px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('★'.repeat(u.evo), sp.x, sp.y + 41); }
        const lv = (s.slotLvl && s.slotLvl[i]) || 0;
        { // selo de nível bem visível (também no nível 0); maior no celular
          const us = this.uiScale || 1; ctx.save(); ctx.translate(sp.x + 10, sp.y - 40); ctx.scale(us, us); ctx.translate(-(sp.x + 10), -(sp.y - 40));
          const mx = lv >= G.MAX_SLOT_LVL, txt = mx ? 'MÁX' : 'Nv ' + lv, bw = mx ? 40 : 34, bx = sp.x + 10, byy = sp.y - 58;
          ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.roundRect(bx - 1, byy + 1, bw + 2, 20, 7); ctx.fill();
          ctx.fillStyle = mx ? '#ffd23d' : lv ? ['#ffffff', '#7df9ff', '#4dff88', '#b77bff', '#ff6fb1'][lv] : '#3a3450';
          ctx.strokeStyle = '#120b20'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(bx, byy, bw, 18, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = lv ? '#120b20' : '#d8d2e8'; ctx.font = '900 13px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText(txt, bx + bw / 2, byy + 14);
          ctx.restore();
        }
        if (d.role) { ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.role === 'farm' ? '💰' : '💚', sp.x - 24, sp.y - 34); }
        if (u.shiny) { const sg = ctx.createRadialGradient(sp.x, sp.y - 20, 4, sp.x, sp.y - 20, 40); sg.addColorStop(0, 'rgba(255,246,160,0.45)'); sg.addColorStop(1, 'rgba(255,246,160,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sp.x, sp.y - 20, 40, 0, 7); ctx.fill(); }
        if (u.shiny) { ctx.fillStyle = 'hsl(' + ((T * 200) % 360) + ',100%,75%)'; G.drawStar(ctx, sp.x + 20 * Math.cos(T * 3), sp.y - 30 + 10 * Math.sin(T * 3), 4, ctx.fillStyle); }
        if (rt.reposT > 0) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(sp.x, sp.y - 20, 26, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 13px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('⏳ ' + rt.reposT.toFixed(1), sp.x, sp.y - 16); }
        if (rt.ultReady) { const pz = 0.5 + 0.5 * Math.sin(T * 8); ctx.strokeStyle = 'rgba(255,230,90,' + (0.5 + pz * 0.5) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sp.x, sp.y - 20, 34 + pz * 4, 0, 7); ctx.stroke(); ctx.fillStyle = '#ffe65a'; ctx.font = '900 13px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('⚡ TOQUE', sp.x, sp.y - 60); }
        if (this.mode === 'challenge' && this.md.rule === 'commons' && d.rarity > 0) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(sp.x, sp.y - 20, 28, 0, 7); ctx.fill(); ctx.fillStyle = '#ff9b2f'; ctx.font = '900 11px ' + G.FONT; ctx.textAlign = 'center'; ctx.fillText('🚫 só Comuns', sp.x, sp.y - 16); }
        if (rt.stun > 0) { // estrelinhas girando na cabeça
          for (let k = 0; k < 3; k++) { const a = T * 6 + k * 2.09; G.drawStar(ctx, sp.x + Math.cos(a) * 18, sp.y - 52 + Math.sin(a) * 5, 5, '#ffe14a'); }
        }
        if (rt.slowT > 0) { ctx.fillStyle = 'rgba(122,211,111,0.35)'; ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 12, 24, 9, 0, 0, 7); ctx.fill(); for (let k = 0; k < 3; k++) { ctx.fillStyle = '#7ad36f'; ctx.beginPath(); ctx.arc(sp.x - 12 + k * 12, sp.y - 30 + ((T * 30 + k * 10) % 30), 2.5, 0, 7); ctx.fill(); } }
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
      for (const e of sorted) {
        if (e.lungeT > 0 && e.lungeDir) { const L = Math.hypot(e.lungeDir.x, e.lungeDir.y) || 1, k = Math.sin(e.lungeT / 0.25 * Math.PI) * 18; ctx.save(); ctx.translate(e.lungeDir.x / L * k, e.lungeDir.y / L * k); this.drawEnemy(ctx, e); ctx.restore(); }
        else this.drawEnemy(ctx, e);
        if (e.barrierT > 0) { const k = 0.5 + 0.5 * Math.sin(this.time * 10); ctx.strokeStyle = 'rgba(159,232,255,' + (0.5 + 0.4 * k) + ')'; ctx.fillStyle = 'rgba(159,232,255,0.12)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y - e.r * 0.3, e.r * 1.6, 0, 7); ctx.fill(); ctx.stroke(); }
        if (e.hasteT > 0) { ctx.strokeStyle = 'rgba(255,155,47,0.7)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(e.x - e.r - 6 - k * 6, e.y - 6 + k * 6); ctx.lineTo(e.x - e.r - 16 - k * 6, e.y - 6 + k * 6); ctx.stroke(); } }
      }
      // animação de morte: sobe, gira, encolhe e some
      for (const dd of this.dying) {
        const e = dd.e, k = dd.t / dd.dur;
        ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(e.x, e.y - k * 16); ctx.rotate(dd.dir * k * (e.boss ? 1 : 2.5)); const sc = k < 0.2 ? 1 + k * 1.5 : 1.3 * (1 - (k - 0.2) / 0.8); ctx.scale(sc, sc); ctx.translate(-e.x, -e.y);
        e.flash = 0.2 * (1 - k); this.drawEnemy(ctx, e, { noBar: true }); ctx.restore();
      }
      for (const p of this.eprojs) this.drawEproj(ctx, p);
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
        ctx.font = '900 ' + Math.round(f.size * sc) + 'px ' + G.FONT;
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
      const z = this.zone, w = this.wave();
      const wl = w <= G.WAVES_PER_ZONE ? 'Onda ' + w + '/' + G.WAVES_PER_ZONE : 'Onda ' + w + ' (infinita)';
      if (this.mode === 'challenge') this.pill(ctx, 12, 18, '🗓️ Desafio: ' + this.md.ruleText + ' · Onda ' + w + '/' + this.md.target, '#ffe65a', 'left');
      else if (this.mode === 'raid') this.pill(ctx, 12, 18, '🐉 Chefão semanal · ⏱ ' + G.fmtTime(this.md.t) + ' · Dano: ' + G.fmt(this.md.dmg), '#ff9b2f', 'left');
      else this.pill(ctx, 12, 18, (s.diff ? G.DIFFS[s.diff].icon + ' ' : '') + G.ZONES[z].icon + ' ' + wl + (s.settings.repeat ? '  🔁' : ''), '#fff', 'left');
      if (this.combo >= 3) {
        ctx.save(); ctx.textAlign = 'right'; ctx.font = '900 36px ' + G.FONT;
        ctx.lineWidth = 6; ctx.strokeStyle = '#1a0a2a'; const txt = 'COMBO x' + this.combo;
        const cy = this.boss ? 112 : 52; ctx.strokeText(txt, W - 16, cy); ctx.fillStyle = this.combo >= 30 ? '#ff5fa8' : this.combo >= 15 ? '#ffd23d' : '#7df9ff'; ctx.fillText(txt, W - 16, cy);
        ctx.restore();
      }
      if (this.boss) {   // vida do chefão: caixa pequena no canto superior direito
        const b = this.boss, bw = 220, bx = W - bw - 14, by = 12, prog = Math.min(1, b.d / this.pathLen), danger = prog > 0.75;
        ctx.save(); ctx.globalAlpha = this.slots.some((sp, i) => G.state.placed[i] != null && sp.x > bx - 30 && sp.y < by + 90) ? 0.55 : 0.92;
        ctx.fillStyle = 'rgba(12,10,22,0.88)'; ctx.beginPath(); ctx.roundRect(bx - 8, by, bw + 16, 62, 8); ctx.fill();
        ctx.strokeStyle = danger ? '#ff4d6d' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '900 13px ' + G.FONT;
        ctx.fillText(b.def.name + (b.enraged ? '  (furioso)' : ''), bx, by + 16);
        ctx.fillStyle = '#2a1d2e'; ctx.fillRect(bx, by + 22, bw, 9);
        ctx.fillStyle = b.barrierT > 0 ? '#9fe8ff' : '#e8424f'; ctx.fillRect(bx, by + 22, bw * Math.max(0, b.hp / b.max), 9);
        ctx.fillStyle = '#d8d2e8'; ctx.font = '800 10px ' + G.FONT;
        ctx.fillText(G.fmt(Math.max(0, b.hp)) + ' / ' + G.fmt(b.max), bx, by + 43);
        ctx.textAlign = 'right'; ctx.fillStyle = danger ? '#ff6b7a' : '#a89cc4';
        ctx.fillText((danger ? 'perto da base ' : 'caminho ') + Math.round(prog * 100) + '%', bx + bw, by + 43);
        ctx.textAlign = 'left'; ctx.fillStyle = '#ffcf6a'; ctx.font = '800 10px ' + G.FONT;
        const P = G.ZONES[this.zone].pow, SL = b.def.skills || (P && P.skills), nextSk = SL ? SL[((b.skillIdx == null ? -1 : b.skillIdx) + 1) % SL.length][1] : '';
        ctx.fillText(b.barrierT > 0 ? 'Barreira ativa!' : 'Próximo poder: ' + nextSk, bx, by + 56);
        ctx.restore();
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
        ctx.fillStyle = '#ffd0ea'; ctx.font = '900 12px ' + G.FONT; ctx.textAlign = 'left'; ctx.fillText('📊 Dano nesta onda', mx + 10, my + 16);
        M.list.forEach((it, i) => {
          const y = my + 24 + i * 22, frac = it.dmg / M.list[0].dmg;
          ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(mx + 10, y, 230, 18);
          ctx.fillStyle = G.rgba(it.col, 0.55); ctx.fillRect(mx + 10, y, 230 * frac, 18);
          ctx.fillStyle = '#fff'; ctx.font = '800 11px ' + G.FONT; ctx.fillText(it.name, mx + 14, y + 13);
          ctx.textAlign = 'right'; ctx.fillText(G.fmt(it.dmg) + ' (' + Math.round(it.dmg / M.total * 100) + '%)', mx + 236, y + 13); ctx.textAlign = 'left';
        });
        ctx.restore();
      }
      if (G.paused) {
        ctx.fillStyle = 'rgba(10,5,20,0.55)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.font = '900 56px ' + G.FONT; ctx.lineWidth = 8; ctx.strokeStyle = '#1a0a2a';
        ctx.strokeText('⏸ PAUSADO', W / 2, H / 2); ctx.fillStyle = '#fff'; ctx.fillText('⏸ PAUSADO', W / 2, H / 2);
        ctx.font = '800 16px ' + G.FONT; ctx.fillText('Toque em ⏸ ou aperte P para continuar', W / 2, H / 2 + 34);
      }
      if (this.phase === 'idle') this.pill(ctx, W / 2, H / 2, this.slotRt.some(r => r.unit) ? 'Preparando...' : (G.state.team.some(x => x != null) ? '👉 Toque numa carta da equipe e num espaço +, ou em ⚡ Escalar Top DPS' : '🎲 Role personagens na aba Rolar para montar sua equipe'), '#ffe65a');
      if (selecting) { const u = G.Game.unitByUid(G.UI.selUid); if (u) this.pill(ctx, W / 2, H - 78, 'Toque num espaço para posicionar: ' + G.unitName(u), '#ffe65a'); }

      if (this.banner) {
        const b = this.banner, k = b.t / b.dur;
        const alpha = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1;
        const sc = k < 0.15 ? 1.4 - k / 0.15 * 0.4 : 1;
        ctx.save(); ctx.globalAlpha = alpha; ctx.translate(W / 2, H / 2 - 40); ctx.scale(sc, sc);
        ctx.textAlign = 'center';
        ctx.font = '900 48px ' + G.FONT; ctx.lineWidth = 8; ctx.strokeStyle = '#1a0a2a';
        ctx.strokeText(b.text, 0, 0); ctx.fillStyle = b.color; ctx.fillText(b.text, 0, 0);
        if (b.sub) { ctx.font = '900 18px ' + G.FONT; ctx.lineWidth = 5; ctx.strokeText(b.sub, 0, 30); ctx.fillStyle = '#fff'; ctx.fillText(b.sub, 0, 30); }
        ctx.restore();
      }
      if (this.cutin) this.drawCutin(ctx, this.cutin);
      if (this.flash && !G.reducedMotion()) { ctx.globalAlpha = 0.6 * (1 - this.flash.t / this.flash.dur); ctx.fillStyle = this.flash.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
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
      if (!c.player) { ctx.font = '900 22px ' + G.FONT; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(c.who, 330, 225); ctx.fillStyle = '#fff'; ctx.fillText(c.who, 330, 225); }
      let size = 54; ctx.font = '900 ' + size + 'px ' + G.FONT;
      while (ctx.measureText(c.name).width > 600 && size > 26) { size -= 2; ctx.font = '900 ' + size + 'px ' + G.FONT; }
      const sc = 1 + Math.max(0, 0.3 - c.t) * 1.5;
      ctx.save(); ctx.translate(330, 290); ctx.scale(sc, sc);
      ctx.lineWidth = 9; ctx.strokeStyle = '#1a0a2a'; ctx.strokeText(c.name, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillText(c.name, 0, 0);
      ctx.restore();
      ctx.restore();
    },

    pill(ctx, x, y, text, color, align) {
      ctx.font = '800 14px ' + G.FONT;
      const w = ctx.measureText(text).width + 20;
      const bx = Math.max(6, Math.min(W - w - 6, align === 'left' ? x : x - w / 2));
      // fica quase transparente se houver um personagem atrás (nunca esconde quem está em campo)
      const st = G.state, behind = this.slots.some((sp, i) => st.placed[i] != null && sp.x + 30 > bx && sp.x - 30 < bx + w && sp.y + 20 > y - 12 && sp.y - 80 < y + 12);
      ctx.save(); if (behind) ctx.globalAlpha = 0.3;
      ctx.fillStyle = 'rgba(15,8,30,0.7)'; ctx.beginPath(); ctx.roundRect(bx, y - 12, w, 24, 12); ctx.fill();
      ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.fillText(text, bx + 10, y + 5);
      ctx.restore();
    }
  });
})();
