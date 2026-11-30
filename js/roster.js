/* =========================================================
   Elenco ampliado: mais 88 personagens-homenagem (total 112).
   Cada um tem ataque e especial coerentes com o anime de origem.
   role: 'support' (fortalece aliados no alcance) | 'farm' (gera ouro a cada onda)
   el: 'F' físico | 'E' energia (blindados resistem a físico; barreiras resistem a energia)
   ========================================================= */
(function () {
  const L = (hair, style, eye, outfit, outfit2, acc, accC, feat, extra) =>
    Object.assign({ hair, style, eye, outfit, outfit2, acc: acc || 'none', accC: accC || '#ffffff', feat: feat ? feat.split(' ') : [] }, extra || {});
  const U = (name, anime, rarity, type, dmg, spd, range, atk, ult, look, extra) =>
    G.UNITS.push(Object.assign({ name, anime, rarity, type, dmg, spd, range, atk, ult, look }, extra || {}));
  // atalhos de ataque
  const M = (fx, color, name, o) => Object.assign({ k: 'melee', fx, color, name }, o);
  const P = (shape, color, name, o) => Object.assign({ k: 'proj', shape, color, name }, o);
  const BM = (color, name, o) => Object.assign({ k: 'beam', width: 26, color, name }, o);
  const CH = (jumps, color, name, o) => Object.assign({ k: 'chain', jumps, color, name }, o);
  const WV = (color, name, o) => Object.assign({ k: 'wave', width: 44, color, name }, o);
  const MU = (n, fx, color, name, o) => Object.assign({ k: 'multi', n, fx, color, name }, o);
  const BA = (n, fx, color, name, o) => Object.assign({ k: 'barrage', n, fx, color, name }, o);
  const GR = (fx, radius, color, name, o) => Object.assign({ k: 'ground', fx, radius, color, name }, o);
  const SP = (color, name, o) => Object.assign({ k: 'spikes', n: 5, color, name }, o);
  const NT = (color, name, o) => Object.assign({ k: 'note', color, name }, o);
  const X = (k, name, every, o) => Object.assign({ k, name, every }, o);

  /* ===================== COMUM ===================== */
  U('Rock Ly', 'Naruto', 0, 'melee', 3, 1.2, 95, BA(3, 'kick', '#3fbf6a', 'Furacão da Folha'), X('smash', 'Lótus Primária!', 7, { mult: 5, color: '#3fbf6a' }),
    L('#111118', 6, '#111118', '#3a8a3a', '#ff8a1a', 'plate', '#c4182c', 'bigbrows'));
  U('Hinatta', 'Naruto', 0, 'melee', 3, 1.1, 100, MU(2, 'punch', '#bfe0ff', 'Punho Gentil'), X('nova', 'Proteção das 64 Palmas!', 7, { mult: 3, radius: 95, fx: 'water', color: '#bfe0ff' }),
    L('#1a1a3a', 1, '#e8e0ff', '#e8e0f0', '#2a2a5a', 'none', '', '', { eyeStyle: 'pale' }));
  U('Shikamarru', 'Naruto', 0, 'aoe', 3, 0.7, 150, GR('shadow', 45, '#222233', 'Imitação de Sombra', { freeze: 0.8, el: 'E' }), X('freezeall', 'Possessão de Sombra em Massa!', 7, { mult: 1.5, dur: 2, color: '#333344' }),
    L('#2a2a2a', 6, '#2a2a2a', '#5a6a4a', '#3a3a3a', 'plate', '#1e2a5a', 'topknot tired'));
  U('Choujii', 'Naruto', 0, 'aoe', 4, 0.8, 95, GR('crack', 60, '#ff8a6a', 'Tanque de Carne'), X('tornado', 'Bola Expansiva!', 7, { mult: 2, dur: 2, color: '#ff8a6a' }),
    L('#c87a3a', 3, '#111118', '#c4182c', '#e8c88a', 'plate', '#7a7a7a', ''));
  U('Choppah', 'One Piece', 0, 'melee', 3, 1.0, 110, M('punch', '#ffb0c8', 'Chifrada'), X('nova', 'Ponto de Chifre!', 7, { mult: 3, radius: 90, fx: 'punch', color: '#ffb0c8' }),
    L('#7a4a2a', 6, '#111118', '#d0402a', '#2a5ab8', 'tophat', '#ff8ab0', ''), { role: 'support', aura: { spd: 0.08, lives: 1 } });
  U('Yamchá', 'Dragon Ball', 0, 'melee', 4, 1.1, 100, BA(2, 'claw', '#ffe14a', 'Punho do Lobo'), X('volley', 'Bola Sokidan!', 6, { n: 3, mult: 2, shape: 'orb', color: '#ffe14a' }),
    L('#111118', 3, '#111118', '#ff7a1a', '#1e3a8a', 'none', '', 'scareye scarunder'));
  U('Tenshin', 'Dragon Ball', 0, 'proj', 4, 0.9, 170, P('orb', '#ffe14a', 'Kikoho', { explode: 40 }), X('nova', 'Kikoho Máximo!', 7, { mult: 4, radius: 120, fx: 'explosion', color: '#ffe14a' }),
    L('#000000', 5, '#111118', '#2a8a3a', '#ffd23d', 'none', '', 'thirdeye'));
  U('Inossuke', 'Demon Slayer', 0, 'melee', 4, 1.2, 105, MU(2, 'claw', '#a8b0c0', 'Presas da Fera'), X('wave', 'Garra Giratória!', 6, { mult: 4, width: 55, color: '#d0d8e0' }),
    L('#1a2a4a', 4, '#3a8a3a', '#2a2a3a', '#5a4a3a', 'none', '', 'boar'));
  U('Kanaoh', 'Demon Slayer', 0, 'melee', 3, 1.3, 105, MU(2, 'slash', '#ff9cc8', 'Respiração da Flor'), X('wave', 'Olho Carmesim!', 6, { mult: 4, width: 50, color: '#ff5fa8' }),
    L('#15151f', 6, '#c8a8ff', '#1a1a22', '#ffffff', 'butterfly', '#ff8ab0', ''));
  U('Nobarah', 'Jujutsu Kaisen', 0, 'proj', 4, 1.1, 175, P('nail', '#c8a0ff', 'Pregos Amaldiçoados'), X('storm', 'Ressonância!', 6, { n: 5, mult: 2, color: '#c8a0ff' }),
    L('#c87a3a', 6, '#5a3a2a', '#1a1a2a', '#1a1a2a', 'none', '', ''));
  U('Megumy', 'Jujutsu Kaisen', 0, 'melee', 3, 1.0, 140, MU(2, 'claw', '#ffffff', 'Cães Divinos'), X('nova', 'Elefante Máximo!', 7, { mult: 3, radius: 110, fx: 'water', color: '#9fd8ff' }),
    L('#111118', 3, '#1a3a5a', '#1a1a2a', '#1a1a2a', 'none', '', ''));
  U('Armim', 'Attack on Titan', 0, 'proj', 3, 0.9, 165, P('bullet', '#d0d0d0', 'Sinalizador'), X('nova', 'Explosão Colossal!', 9, { mult: 5, radius: 140, fx: 'explosion', color: '#ffb34d' }),
    L('#ffd23d', 6, '#2a7bff', '#8a6a4a', '#e8e0d0', 'none', '', 'straps'), { role: 'support', aura: { range: 0.08 } });
  U('Jeann', 'Attack on Titan', 0, 'melee', 4, 1.0, 115, BA(2, 'slash', '#d0d8e0', 'Lâminas Duplas'), X('wave', 'Investida de Equipamento 3D!', 6, { mult: 4, width: 45, color: '#e8f4ff' }),
    L('#8a6a4a', 6, '#5a3a2a', '#8a6a4a', '#e8e0d0', 'none', '', 'straps'));
  U('Kirishimma', 'My Hero Academia', 0, 'melee', 5, 0.9, 95, M('punch', '#ff5a3a', 'Endurecer'), X('smash', 'Inquebrável!', 6, { mult: 5, color: '#ff5a3a' }),
    L('#e8323a', 0, '#c4182c', '#1a1a1a', '#e8323a', 'none', '', 'sharpteeth'));
  U('Urarakka', 'My Hero Academia', 0, 'aoe', 3, 0.8, 140, GR('gravity', 55, '#ff9cc8', 'Gravidade Zero', { freeze: 0.6, el: 'E' }), X('spirit', 'Chuva de Meteoros!', 8, { mult: 6, radius: 130, color: '#ff9cc8' }),
    L('#5a3a2a', 6, '#5a3a2a', '#ff9cc8', '#1a1a2a', 'none', '', ''));
  U('Tokoyamy', 'My Hero Academia', 0, 'melee', 4, 1.0, 130, MU(2, 'claw', '#5a3a8a', 'Sombra Negra'), X('nova', 'Abismo Negro!', 7, { mult: 3, radius: 110, fx: 'shadow', color: '#3a1a6a' }),
    L('#111118', 3, '#e01b2a', '#1a1a1a', '#5a3a8a', 'none', '', ''));
  U('Leório', 'Hunter x Hunter', 0, 'melee', 5, 0.8, 170, M('punch', '#7dd3ff', 'Soco Portal'), X('smash', 'Soco Teletransportado!', 6, { mult: 5, color: '#7dd3ff' }),
    L('#111118', 6, '#5a3a2a', '#1a2a4a', '#ffffff', 'glasses', '#111118', ''));
  U('Anyah', 'Spy x Family', 0, 'proj', 2, 1.0, 150, P('star', '#ffb3d9', 'Peanuts!'), X('volley', 'Telepatia: Waku Waku!', 6, { n: 4, mult: 1.5, shape: 'star', color: '#ffb3d9' }),
    L('#ffb3d9', 6, '#3fbf6a', '#1a1a2a', '#c4182c', 'none', '', 'hairhorns'), { role: 'support', aura: { detect: true, dmg: 0.05 } });
  U('Graay', 'Fairy Tail', 0, 'proj', 4, 1.0, 170, P('ice', '#9fe3ff', 'Lança de Gelo', { slow: 1, el: 'E' }), X('freezeall', 'Criação de Gelo: Prisão!', 7, { mult: 2, dur: 2, color: '#9fe3ff' }),
    L('#15151f', 3, '#1a1a3a', '#ffffff', '#1a1a2a', 'none', '', 'chain'));

  /* ===================== INCOMUM ===================== */
  U('Kakashy', 'Naruto', 1, 'melee', 16, 1.0, 120, CH(1, '#bfe9ff', 'Lâmina Relâmpago'), X('smash', 'Kamui!', 6, { mult: 6, color: '#8a5ad8' }),
    L('#e8e8f0', 0, '#1d1226', '#2a3a2a', '#4a5a3a', 'plate', '#1e2a5a', 'collar eyepatchplate'));
  U('Gaarah', 'Naruto', 1, 'proj', 12, 0.9, 175, P('sand', '#d9b77a', 'Shuriken de Areia', { explode: 40, el: 'F' }), X('freezeall', 'Funeral do Deserto!', 7, { mult: 4, dur: 2, color: '#d9b77a' }),
    L('#c4302a', 6, '#3fbfbf', '#8a3a2a', '#c8a87a', 'none', '', 'kanji gourd lines'));
  U('Nejii', 'Naruto', 1, 'aoe', 10, 0.9, 120, GR('water', 62, '#e8e0ff', 'Rotação Celestial', { kb: 25 }), X('nova', 'Oito Trigramas: 64 Palmas!', 7, { mult: 4, radius: 110, fx: 'punch', color: '#e8e0ff' }),
    L('#3a2a1a', 1, '#e8e0ff', '#e8e0d0', '#3a3a4a', 'plate', '#1e2a5a', '', { eyeStyle: 'pale' }));
  U('Nammi', 'One Piece', 1, 'aoe', 7, 0.9, 170, CH(2, '#7dd3ff', 'Clima-Tact'), X('storm', 'Tempo de Trovão!', 7, { n: 5, mult: 2, color: '#7dd3ff' }),
    L('#ff8a1a', 1, '#5a3a2a', '#2a5ab8', '#f0f0f0', 'none', '', ''), { role: 'farm', farm: 1.5 });
  U('Robinn', 'One Piece', 1, 'melee', 6, 1.1, 150, BA(3, 'fist', '#c8a0ff', 'Mil Flores'), X('smash', 'Clutch!', 6, { mult: 6, color: '#c8a0ff' }),
    L('#15151f', 1, '#2a5ab8', '#5a3a8a', '#1a1a2a', 'none', '', ''));
  U('Gohann', 'Dragon Ball', 1, 'proj', 14, 1.0, 200, BM('#ffe14a', 'Masenko'), X('beam', 'Kamehameha Pai e Filho!', 6, { mult: 5, width: 50, color: '#5ec8ff' }),
    L('#111118', 3, '#1d1226', '#5a3a8a', '#c4182c', 'none', '', ''));
  U('Piccollo', 'Dragon Ball', 1, 'proj', 18, 0.7, 220, BM('#ffe68a', 'Makankosappo', { width: 16 }), X('nova', 'Explosão Infernal!', 7, { mult: 4, radius: 120, fx: 'explosion', color: '#ffe14a' }),
    L('#000000', 5, '#1d1226', '#5a3a8a', '#3a8a3a', 'turban', '#ffffff', 'antennae elfears cape', { skin: '#7ad36f' }));
  U('Trunkz', 'Dragon Ball', 1, 'melee', 13, 1.2, 115, MU(2, 'slash', '#c8a0ff', 'Corte Veloz'), X('nova', 'Ataque Ardente!', 6, { mult: 4, radius: 100, fx: 'explosion', color: '#ffe14a' }),
    L('#c8a8e8', 6, '#2a7bff', '#2a3a6a', '#1a1a1a', 'none', '', 'swords'));
  U('Shinobou', 'Demon Slayer', 1, 'melee', 8, 1.4, 110, M('stab', '#c8a0ff', 'Ferrão Venenoso', { poison: 1.2 }), X('burnall', 'Dança da Libélula!', 6, { mult: 4, color: '#7a3aa8', poison: true }),
    L('#15151f', 6, '#c8a0ff', '#1a1a22', '#ffffff', 'butterfly', '#c8a0ff', ''));
  U('Guiyu', 'Demon Slayer', 1, 'melee', 12, 1.0, 120, WV('#4ab3ff', 'Corte da Superfície'), X('freezeall', 'Calmaria Absoluta!', 7, { mult: 3, dur: 2, color: '#4ab3ff' }),
    L('#15151f', 6, '#2a5ab8', '#8a1a2a', '#1a1a22', 'none', '', 'ponytail'));
  U('Yujii', 'Jujutsu Kaisen', 1, 'melee', 9, 1.2, 105, BA(2, 'punch', '#4ab3ff', 'Punho Divergente'), X('smash', 'Clarão Negro!', 6, { mult: 7, color: '#111118' }),
    L('#ff9cc8', 0, '#5a3a2a', '#1a1a2a', '#c4182c', 'none', '', ''));
  U('Todou', 'Jujutsu Kaisen', 1, 'melee', 16, 0.8, 110, M('punch', '#ffb34d', 'Soco Bruto', { big: true, kb: 20 }), X('knockall', 'Boogie Woogie!', 6, { mult: 2, kb: 90, color: '#ffe14a' }),
    L('#2a1d12', 6, '#2a1d12', '#1a1a2a', '#1a1a2a', 'none', '', 'topknot scareye'));
  U('Hanjii', 'Attack on Titan', 1, 'proj', 12, 0.8, 190, P('spear', '#ffb34d', 'Lança Relâmpago', { explode: 45 }), X('volley', 'Rajada de Lanças!', 6, { n: 4, mult: 2, shape: 'spear', color: '#ffb34d' }),
    L('#5a3a2a', 6, '#5a3a2a', '#8a6a4a', '#e8e0d0', 'none', '', 'goggles straps'));
  U('Dekku', 'My Hero Academia', 1, 'melee', 14, 1.0, 110, M('punch', '#3fbf6a', 'Smash', { splash: 35 }), X('wave', 'Smash Delaware!', 6, { mult: 5, width: 60, color: '#7dffb0' }),
    L('#1a4a2a', 4, '#3fbf6a', '#2a7a5a', '#1a1a1a', 'none', '', 'freckles'));
  U('Denkii', 'My Hero Academia', 1, 'aoe', 9, 1.0, 140, CH(4, '#ffe14a', 'Descarga Elétrica'), X('storm', 'Indiscriminado Shock!', 7, { n: 7, mult: 2, color: '#ffe14a' }),
    L('#ffd23d', 4, '#c9a000', '#1a1a1a', '#ffd23d', 'none', '', 'zigzag'));
  U('Lucyy', 'Fairy Tail', 1, 'proj', 10, 1.0, 180, P('star', '#ffe68a', 'Chicote Estelar'), X('storm', 'Urano Metria!', 7, { n: 7, mult: 2, color: '#ffe68a' }),
    L('#ffd23d', 2, '#5a3a2a', '#ffffff', '#2a5ab8', 'none', '', ''));
  U('Yunno', 'Black Clover', 1, 'proj', 12, 1.0, 185, WV('#7dffb0', 'Lâmina de Vento', { el: 'E' }), X('tornado', 'Tempestade Celestial!', 7, { mult: 2, dur: 2.2, color: '#7dffb0' }),
    L('#15151f', 6, '#d9b77a', '#1a1a2a', '#ffffff', 'none', '', ''));
  U('Loide', 'Spy x Family', 1, 'proj', 16, 0.7, 300, P('bullet', '#d0d0d0', 'Tiro de Precisão'), X('volley', 'Operação Strix!', 6, { n: 4, mult: 2, shape: 'bullet', color: '#d0d0d0' }),
    L('#ffd23d', 6, '#2a5ab8', '#1a2a4a', '#ffffff', 'none', '', 'cravat'));

  /* ===================== RARO ===================== */
  U('Aice', 'One Piece', 2, 'proj', 26, 1.0, 185, P('fire', '#ff7a1a', 'Punho de Fogo', { explode: 50, burn: 0.8 }), X('nova', 'Imperador das Chamas!', 6, { mult: 5, radius: 140, fx: 'fire', color: '#ff5a1a', burn: 1 }),
    L('#15151f', 4, '#2a1d12', '#ff8a1a', '#2a2a2a', 'cowboy', '#ff8a1a', 'freckles'));
  U('Lawh', 'One Piece', 2, 'melee', 18, 1.0, 150, MU(3, 'slash', '#7dd3ff', 'ROOM: Amputar'), X('knockall', 'Shambles!', 6, { mult: 3, kb: 120, color: '#7dd3ff' }),
    L('#15151f', 6, '#c9a000', '#ffd23d', '#1a1a2a', 'furhat', '#f4f0e0', 'goatee'));
  U('Vegetta', 'Dragon Ball', 2, 'proj', 30, 1.0, 210, BM('#c86bff', 'Galick Gun'), X('beam', 'Final Flash!', 6, { mult: 6, width: 70, color: '#ffe14a' }),
    L('#15151f', 0, '#1d1226', '#2a3a8a', '#ffffff', 'none', '', 'tallhair angry'));
  U('Rengokku', 'Demon Slayer', 2, 'melee', 30, 0.9, 140, WV('#ff7a1a', 'Respiração das Chamas', { burn: 0.6 }), X('nova', 'Nona Forma: Purgatório!', 6, { mult: 6, radius: 150, fx: 'fire', color: '#ff5a1a', burn: 1 }),
    L('#ffcc33', 3, '#ff7a1a', '#1a1a22', '#ffffff', 'cape', '#ff7a1a', 'redtips'));
  U('Nezukko', 'Demon Slayer', 2, 'melee', 24, 1.2, 105, M('kick', '#ff5fa8', 'Chute Demoníaco', { burn: 0.8 }), X('burnall', 'Sangue Explosivo!', 6, { mult: 5, color: '#ff5fa8' }),
    L('#15151f', 1, '#ff5fa8', '#ff9cc8', '#8a3a2a', 'none', '', 'bamboo'));
  U('Muichiru', 'Demon Slayer', 2, 'melee', 20, 1.3, 125, MU(3, 'slash', '#9fe3e8', 'Respiração da Névoa'), X('freezeall', 'Névoa Obscura!', 7, { mult: 3, dur: 2, color: '#9fe3e8' }),
    L('#15151f', 1, '#7ad3d3', '#1a1a22', '#1a1a22', 'none', '', ''));
  U('Nanamy', 'Jujutsu Kaisen', 2, 'melee', 30, 0.9, 110, M('slash', '#ffe14a', 'Proporção 7:3', { critBase: 0.35 }), X('nova', 'Colapso!', 6, { mult: 5, radius: 120, fx: 'crack', color: '#ffe14a' }),
    L('#ffd23d', 7, '#5a3a2a', '#e8d8b0', '#2a5ab8', 'glasses', '#d0b030', ''));
  U('Hawkz', 'My Hero Academia', 2, 'proj', 9, 1.3, 200, MU(3, 'feather', '#ff3d3d', 'Penas Afiadas'), X('volley', 'Tempestade de Penas!', 6, { n: 10, mult: 1.5, shape: 'feather', color: '#ff3d3d' }),
    L('#d9b77a', 4, '#ffd23d', '#5a3a2a', '#1a1a1a', 'none', '', 'wings'));
  U('Kurapikka', 'Hunter x Hunter', 2, 'melee', 24, 1.1, 150, CH(2, '#ffd23d', 'Corrente', { el: 'F', bossBonus: 1.5 }), X('smash', 'Corrente do Julgamento!', 6, { mult: 7, color: '#e01b2a' }),
    L('#ffd23d', 6, '#e01b2a', '#2a3a8a', '#ffd23d', 'none', '', 'chain'));
  U('Rukya', 'Bleach', 2, 'aoe', 20, 0.9, 160, GR('ice', 62, '#bfe9ff', 'Dança da Lua', { slow: 1 }), X('freezeall', 'Dança da Lua Branca!', 6, { mult: 4, dur: 2.2, color: '#bfe9ff' }),
    L('#15151f', 6, '#5a5aa8', '#121218', '#ffffff', 'none', '', ''));
  U('Toushirou', 'Bleach', 2, 'proj', 26, 1.0, 190, WV('#9fe3ff', 'Dragão de Gelo', { slow: 1, el: 'E' }), X('freezeall', 'Hyourinmaru!', 6, { mult: 4, dur: 2.5, color: '#9fe3ff' }),
    L('#f4f4ff', 0, '#3fbfbf', '#121218', '#ffffff', 'none', '', 'scowl'));
  U('Genus', 'One Punch Man', 2, 'proj', 28, 1.0, 200, BM('#ff9b2f', 'Incinerar', { burn: 0.5 }), X('beam', 'Canhão Máximo!', 6, { mult: 6, width: 70, color: '#ffcc33' }),
    L('#ffd23d', 4, '#ffcc33', '#1a1a1a', '#ffd23d', 'none', '', 'automail'));
  U('Powa', 'Chainsaw Man', 2, 'melee', 32, 0.8, 115, GR('crack', 55, '#c4182c', 'Martelo de Sangue', { el: 'F' }), X('nova', 'Super Martelo!', 6, { mult: 5, radius: 130, fx: 'crack', color: '#c4182c' }),
    L('#ffb3c8', 1, '#ffd23d', '#ffffff', '#1a1a2a', 'horns', '#c4182c', 'sharpteeth'));
  U('Astah', 'Black Clover', 2, 'melee', 30, 1.0, 120, WV('#111118', 'Espada Anti-Magia', { antiMagic: true }), X('wave', 'Divisor Negro!', 6, { mult: 6, width: 80, color: '#111118', antiMagic: true }),
    L('#e8e8e0', 3, '#2a8a3a', '#1a1a2a', '#3a3a3a', 'headband', '#3a3a4a', ''));
  U('Natsuh', 'Fairy Tail', 2, 'proj', 26, 1.0, 180, BM('#ff7a1a', 'Rugido do Dragão de Fogo', { burn: 0.6 }), X('nova', 'Lótus Explosiva!', 6, { mult: 5, radius: 130, fx: 'fire', color: '#ff5a1a', burn: 1 }),
    L('#ff8ab0', 0, '#2a1d12', '#1a1a2a', '#ffffff', 'scarf', '#f4f4ff', ''));
  U('Erzah', 'Fairy Tail', 2, 'melee', 18, 1.1, 150, MU(3, 'slash', '#e8e8f0', 'Troca de Armadura'), X('volley', 'Céu das Mil Espadas!', 6, { n: 12, mult: 1.5, shape: 'knife', color: '#e8e8f0' }),
    L('#c4182c', 1, '#5a3a2a', '#c8d0dc', '#2a2a5a', 'none', '', ''));
  U('Kiritto', 'Sword Art Online', 2, 'melee', 12, 1.3, 115, BA(2, 'slash', '#5ec8ff', 'Lâminas Gêmeas'), X('combo', 'Starburst Stream!', 7, { n: 16, mult: 1, fx: 'slash', color: '#5ec8ff' }),
    L('#15151f', 6, '#1d1226', '#15151f', '#15151f', 'none', '', 'swords'));
  U('Orihimme', 'Bleach', 2, 'proj', 8, 1.0, 170, P('orb', '#ffb34d', 'Tsubaki'), X('nova', 'Rejeição Escudo!', 7, { mult: 2, radius: 100, fx: 'ring', color: '#ffb34d' }),
    L('#ff8a1a', 1, '#5a3a2a', '#ffffff', '#5a3a8a', 'flower', '#7dd3ff', ''), { role: 'support', aura: { spd: 0.12, lives: 2, detect: true } });
  U('Bulmah', 'Dragon Ball', 2, 'proj', 10, 1.0, 180, P('bullet', '#7dd3ff', 'Pistola de Raios'), X('volley', 'Cápsula de Robôs!', 6, { n: 4, mult: 2, shape: 'orb', color: '#7dd3ff' }),
    L('#3fbfbf', 6, '#2a7bff', '#ff5fa8', '#1a1a2a', 'none', '', ''), { role: 'farm', farm: 3 });

  /* ===================== ÉPICO ===================== */
  U('Minatu', 'Naruto', 3, 'melee', 48, 1.2, 160, MU(4, 'slash', '#ffe14a', 'Deus do Trovão Voador'), X('storm', 'Teleporte Relâmpago Amarelo!', 6, { n: 12, mult: 2, color: '#ffe14a' }),
    L('#ffd23d', 0, '#2a7bff', '#2a3a2a', '#ffffff', 'cape', '#ffffff', ''));
  U('Jiraya', 'Naruto', 3, 'proj', 50, 0.9, 190, P('orb', '#7dd3ff', 'Rasengan Gigante', { explode: 55 }), X('burnall', 'Modo Sábio: Óleo em Chamas!', 6, { mult: 5, color: '#ff7a1a' }),
    L('#f4f4ff', 3, '#5a3a2a', '#3a6a3a', '#c4182c', 'plate', '#c4182c', 'lines'), { role: 'support', aura: { dmg: 0.2, range: 0.1 } });
  U('Erwinn', 'Attack on Titan', 3, 'proj', 40, 0.8, 200, P('bullet', '#e8e0d0', 'Sinalizador de Comando'), X('rally', 'Dediquem seus Corações!', 7, { dur: 5, color: '#ffd23d' }),
    L('#ffd23d', 6, '#2a7bff', '#8a6a4a', '#e8e0d0', 'cape', '#2f6b3a', 'bigbrows straps'), { role: 'support', aura: { dmg: 0.25 } });
  U('Dezoito', 'Dragon Ball', 3, 'proj', 55, 1.1, 200, P('disc', '#ffe14a', 'Disco de Energia', { pierce: true }), X('volley', 'Rajada Infinita!', 6, { n: 10, mult: 1.5, shape: 'orb', color: '#ffe14a' }),
    L('#ffe68a', 6, '#2a7bff', '#1a2a4a', '#ffffff', 'none', '', 'earrings'));
  U('Tengem', 'Demon Slayer', 3, 'aoe', 50, 1.1, 165, GR('explosion', 65, '#ff5fa8', 'Respiração do Som'), X('storm', 'Partitura Completa!', 6, { n: 10, mult: 2.5, color: '#ff5fa8' }),
    L('#f4f4ff', 1, '#c8a0ff', '#1a1a22', '#ffd23d', 'none', '', 'gems'));
  U('Gyomê', 'Demon Slayer', 3, 'aoe', 110, 0.6, 140, M('punch', '#c8b8a8', 'Mangual de Pedra', { big: true, splash: 55, kb: 30 }), X('storm', 'Chuva de Pedras!', 6, { n: 8, mult: 3, color: '#c8b8a8' }),
    L('#000000', 5, '#ffffff', '#5a4a3a', '#2a2a2a', 'none', '', 'scarforehead', { eyeStyle: 'pale' }));
  U('Yutah', 'Jujutsu Kaisen', 3, 'melee', 52, 1.1, 140, MU(3, 'slash', '#c8a0ff', 'Katana Amaldiçoada'), X('smash', 'Rika, venha!', 6, { mult: 9, color: '#c8a0ff' }),
    L('#15151f', 6, '#5a3a8a', '#ffffff', '#1a1a2a', 'none', '', 'tired'));
  U('Hissoka', 'Hunter x Hunter', 3, 'proj', 45, 1.2, 190, P('card', '#ff5fa8', 'Cartas Afiadas', { pierce: true }), X('knockall', 'Chiclete Elástico!', 6, { mult: 4, kb: 110, color: '#ff5fa8' }),
    L('#ff5a3a', 0, '#ffd23d', '#ffffff', '#5a3a8a', 'none', '', 'facestar'));
  U('Byakuyah', 'Bleach', 3, 'aoe', 18, 1.0, 190, MU(6, 'petal', '#ff9cc8', 'Senbonzakura', { el: 'E' }), X('domain', 'Senbonzakura Kageyoshi!', 7, { dur: 3, dps: 3, radius: 230, slashes: true, color: '#ff5fa8' }),
    L('#15151f', 1, '#5a5aa8', '#121218', '#ffffff', 'scarf', '#e8e8f0', 'kenseikan'));
  U('Kempachi', 'Bleach', 3, 'melee', 150, 0.7, 125, M('slash', '#ffe14a', 'Corte Selvagem', { big: true, splash: 45 }), X('wave', 'Golpe Kendo!', 6, { mult: 7, width: 100, color: '#ffe14a' }),
    L('#15151f', 3, '#5a3a2a', '#121218', '#ffffff', 'none', '', 'eyepatch bells scarforehead'));
  U('Giornno', 'JoJo', 3, 'melee', 30, 1.2, 120, BA(4, 'fist', '#ffd23d', 'MUDA MUDA', { shout: 'MUDA!' }), X('knockall', 'Requiem: Volta ao Zero!', 7, { mult: 3, kb: 200, color: '#ffd23d' }),
    L('#ffd23d', 6, '#2ad0c0', '#ff9cc8', '#1a1a2a', 'none', '', 'stand ladybug'));
  U('Tatsumakki', 'One Punch Man', 3, 'aoe', 45, 1.0, 190, GR('gravity', 70, '#7dffb0', 'Telecinese', { freeze: 0.5, el: 'E' }), X('tornado', 'Tornado do Terror!', 6, { mult: 3, dur: 3, color: '#7dffb0' }),
    L('#3fbf6a', 3, '#3fbf6a', '#15151f', '#15151f', 'none', '', ''));
  U('Denjy', 'Chainsaw Man', 3, 'melee', 30, 1.3, 115, BA(3, 'slash', '#ff7a1a', 'Motosserra'), X('tornado', 'Rodopio da Motosserra!', 6, { mult: 3, dur: 2.5, color: '#ff7a1a' }),
    L('#ffd23d', 4, '#c9a000', '#ffffff', '#1a1a2a', 'tie', '#1a1a1a', 'saw sharpteeth'));
  U('Mobb', 'Mob Psycho 100', 3, 'aoe', 48, 1.0, 180, GR('gravity', 70, '#c8a0ff', 'Poder Psíquico', { el: 'E' }), X('nova', '???%', 6, { mult: 7, radius: 200, fx: 'explosion', color: '#ff5fa8' }),
    L('#15151f', 6, '#1d1226', '#15151f', '#15151f', 'none', '', ''));
  U('Lightt', 'Death Note', 3, 'proj', 40, 0.6, 999, NT('#c4182c', 'Caderno da Morte'), X('execute', 'Escrever Nomes...', 6, { n: 4, mult: 10, color: '#c4182c', global: true }),
    L('#8a5a2a', 6, '#c4182c', '#5a3a2a', '#ffffff', 'tie', '#c4182c', ''));

  /* ===================== LENDÁRIO ===================== */
  U('Madarah', 'Naruto', 4, 'proj', 160, 1.0, 210, P('fire', '#ff5a1a', 'Grande Chama Destruidora', { explode: 70, burn: 0.8 }), X('spirit', 'Meteoro Celestial!', 6, { mult: 14, radius: 190, color: '#8a6a4a' }),
    L('#15151f', 3, '#e01b2a', '#c4182c', '#5a3a2a', 'none', '', '', { eyeStyle: 'tomoe' }));
  U('Paín', 'Naruto', 4, 'aoe', 140, 0.9, 200, GR('gravity', 80, '#c8a0ff', 'Shinra Tensei', { kb: 60, el: 'E' }), X('freezeall', 'Chibaku Tensei!', 6, { mult: 6, dur: 3, color: '#8a6a4a' }),
    L('#ff8a1a', 0, '#c8a0ff', '#15151f', '#ffffff', 'none', '', 'piercings', { eyeStyle: 'rings', pattern: 'clouds', patC: ['#d01b2a', '#ffffff'] }));
  U('Shankz', 'One Piece', 4, 'melee', 280, 1.0, 140, WV('#c4182c', 'Corte do Imperador'), X('freezeall', 'Haki do Rei!', 6, { mult: 4, dur: 3, color: '#c4182c', global: true }),
    L('#c4182c', 6, '#1d1226', '#ffffff', '#2a5ab8', 'cape', '#15151f', 'scareye3'));
  U('Barba-Alva', 'One Piece', 4, 'aoe', 230, 0.7, 170, GR('crack', 80, '#ffffff', 'Tremor', { kb: 35, el: 'F' }), X('nova', 'Terremoto!', 6, { mult: 6, radius: 600, fx: 'crack', color: '#ffffff' }),
    L('#e8e8e0', 5, '#5a3a2a', '#ffffff', '#1a1a2a', 'bandana', '#1a1a2a', 'mustache'));
  U('Diô', 'JoJo', 4, 'proj', 70, 1.2, 190, MU(4, 'knife', '#ffd23d', 'Facas Douradas'), X('timestop', 'ZA WARUDO!', 8, { dur: 3.5, color: '#ffd23d' }),
    L('#ffd23d', 6, '#c4182c', '#ffd23d', '#2a8a3a', 'none', '', 'heartband'));
  U('Brolly', 'Dragon Ball', 4, 'proj', 260, 0.9, 200, P('orb', '#7dffb0', 'Esfera Esmagadora', { explode: 70, big: true }), X('spirit', 'Meteoro Gigântico!', 6, { mult: 14, radius: 190, color: '#7dffb0' }),
    L('#c8ff5a', 3, '#1d1226', '#ffffff', '#c4182c', 'none', '', 'angry wristbands'));
  U('Aizem', 'Bleach', 4, 'melee', 90, 1.1, 170, MU(3, 'slash', '#c8a0ff', 'Kyoka Suigetsu'), X('domain', 'Hado 90: Caixão Negro!', 6, { dur: 3, dps: 4, radius: 230, freeze: true, color: '#1a0a2a' }),
    L('#5a3a2a', 7, '#5a3a2a', '#ffffff', '#121218', 'none', '', 'glasses2'));
  U('Netteru', 'Hunter x Hunter', 4, 'melee', 55, 1.0, 170, BA(6, 'fist', '#ffd23d', 'Cem Mãos do Guanyin'), X('nova', 'Mão Zero!', 7, { mult: 12, radius: 170, fx: 'explosion', color: '#ffd23d' }),
    L('#f4f4ff', 5, '#1d1226', '#f4f0e0', '#1a1a2a', 'none', '', 'mustache beard'));
  U('Garouh', 'One Punch Man', 4, 'melee', 75, 1.2, 130, BA(4, 'punch', '#7dd3ff', 'Punho da Água Corrente'), X('smash', 'Soco Cósmico do Medo!', 6, { mult: 12, color: '#5a3a8a' }),
    L('#e8e8f0', 3, '#ffd23d', '#1a1a2a', '#1a1a2a', 'none', '', 'sharpteeth'));
  U('Jinwu', 'Solo Leveling', 4, 'melee', 80, 1.3, 150, MU(3, 'slash', '#8a5ad8', 'Adagas Sombrias'), X('army', 'Levantem-se!', 6, { n: 4, mult: 2, dur: 3, color: '#5a3a8a' }),
    L('#15151f', 6, '#8a5ad8', '#15151f', '#15151f', 'none', '', ''));
  U('Megumim', 'Konosuba', 4, 'proj', 30, 0.8, 200, P('star', '#c4182c', 'Faísca Mágica'), X('nova', 'EXPLOSÃO!!', 5, { mult: 16, radius: 1200, fx: 'explosion', color: '#ff5a1a' }),
    L('#2a1d12', 6, '#c4182c', '#c4182c', '#1a1a1a', 'witchhat', '#1a1a1a', 'eyepatch'));

  /* ===================== MÍTICO ===================== */
  U('All Mighty', 'My Hero Academia', 5, 'melee', 2400, 0.6, 130, M('punch', '#ffd23d', 'Smash do Texas', { big: true, splash: 70, kb: 40 }), X('nova', 'United States of Smash!', 6, { mult: 8, radius: 260, fx: 'fist', color: '#2a5ab8' }),
    L('#ffd23d', 0, '#5ec8ff', '#2a5ab8', '#c4182c', 'none', '', 'antennahair'));
  U('Frierem', 'Frieren', 5, 'proj', 700, 1.1, 260, BM('#c8e8ff', 'Zoltraak'), X('storm', 'Chuva de Zoltraak!', 6, { n: 16, mult: 3, color: '#c8e8ff' }),
    L('#f4f4ff', 2, '#3fbf6a', '#ffffff', '#1a1a2a', 'none', '', 'elfears'));
  U('Rimurru', 'Tensei Slime', 5, 'aoe', 600, 1.2, 230, GR('water', 80, '#5ec8ff', 'Lâmina de Água'), X('execute', 'Predador: Devorar!', 6, { n: 6, mult: 15, color: '#2a5ab8' }),
    L('#7dd3ff', 1, '#ffd23d', '#1a1a2a', '#ffffff', 'none', '', ''));
  U('Muzam', 'Demon Slayer', 5, 'melee', 520, 1.4, 220, MU(5, 'cleave', '#c4182c', 'Chicotes de Carne'), X('domain', 'Biomassa Absoluta!', 6, { dur: 3.5, dps: 4, radius: 280, slashes: true, color: '#5a0010' }),
    L('#15151f', 4, '#e01b2a', '#f4f0e8', '#15151f', 'none', '', ''));
  U('Birus', 'Dragon Ball', 5, 'proj', 900, 0.9, 240, P('orb', '#c86bff', 'Esfera da Destruição', { explode: 80 }), X('execute', 'HAKAI!', 6, { n: 8, mult: 25, color: '#c86bff', global: true }),
    L('#000000', 5, '#ffd23d', '#ffd23d', '#c4182c', 'none', '', 'ears2', { skin: '#b89ad8' }));
  U('Yamamotto', 'Bleach', 5, 'aoe', 800, 1.0, 230, GR('fire', 85, '#ff5a1a', 'Ryujin Jakka', { burn: 1 }), X('burnall', 'Zanka no Tachi!', 6, { mult: 12, color: '#ff3d1a', global: true }),
    L('#f4f4ff', 5, '#1d1226', '#121218', '#ffffff', 'none', '', 'beard scarforehead'));

  G.UNITS.forEach((u, i) => { u.id = i; });
})();
