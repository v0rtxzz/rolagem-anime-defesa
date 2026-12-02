/* =========================================================
   Ilhas (uma por anime) — cada ilha tem fase, inimigos, chefão,
   visual próprio e uma rolagem que só dá personagens dela.
   O poder de cada personagem depende da raridade E do nível da ilha:
   um Mítico da ilha 1 é forte na ilha 1, mas fraco na ilha 8.
   ========================================================= */
(function () {
  /* ---------- 25 personagens novos (para todas as ilhas terem todas as raridades) ---------- */
  const L = (hair, style, eye, outfit, outfit2, acc, accC, feat, extra) =>
    Object.assign({ hair, style, eye, outfit, outfit2, acc: acc || 'none', accC: accC || '#ffffff', feat: feat ? feat.split(' ') : [] }, extra || {});
  const U = (name, anime, type, spd, range, atk, ult, look, extra) =>
    G.UNITS.push(Object.assign({ name, anime, rarity: 0, type, dmg: 1, spd, range, atk, ult, look }, extra || {}));
  const M = (fx, color, name, o) => Object.assign({ k: 'melee', fx, color, name }, o);
  const P = (shape, color, name, o) => Object.assign({ k: 'proj', shape, color, name }, o);
  const BM = (color, name, o) => Object.assign({ k: 'beam', width: 26, color, name }, o);
  const CH = (jumps, color, name, o) => Object.assign({ k: 'chain', jumps, color, name }, o);
  const WV = (color, name, o) => Object.assign({ k: 'wave', width: 44, color, name }, o);
  const MU = (n, fx, color, name, o) => Object.assign({ k: 'multi', n, fx, color, name }, o);
  const BA = (n, fx, color, name, o) => Object.assign({ k: 'barrage', n, fx, color, name }, o);
  const GR = (fx, radius, color, name, o) => Object.assign({ k: 'ground', fx, radius, color, name }, o);
  const X = (k, name, every, o) => Object.assign({ k, name, every }, o);

  // One Punch Man
  U('Mumen Raido', 'One Punch Man', 'melee', 0.9, 100, M('punch', '#ffd23d', 'Soco de Justiça'), X('smash', 'Bicicleta da Justiça!', 7, { mult: 4, color: '#ffd23d' }),
    L('#5a3a2a', 6, '#5a3a2a', '#e8e8f0', '#3a3a4a', 'cap', '#e8e8f0', 'goggles'));
  U('Sonico', 'One Punch Man', 'melee', 1.6, 120, MU(3, 'slash', '#c8a0ff', 'Lâmina Explosiva'), X('clones', 'Corte da Imagem Residual!', 6, { dur: 4, color: '#c8a0ff' }),
    L('#15151f', 6, '#c8a0ff', '#1a1a2a', '#5a3a8a', 'scarf', '#e8e8f0', 'ponytail'));
  // Fairy Tail
  U('Gildartes', 'Fairy Tail', 'aoe', 0.8, 160, GR('crack', 75, '#d9c7a8', 'Esmagamento'), X('nova', 'Desmontar!', 6, { mult: 7, radius: 170, fx: 'crack', color: '#ffe68a' }),
    L('#8a5a2a', 1, '#5a3a2a', '#3a2a1a', '#8a6a4a', 'cape', '#5a4a3a', 'beard'));
  U('Zerefe', 'Fairy Tail', 'aoe', 1.0, 220, GR('shadow', 80, '#3a0a3a', 'Magia da Morte'), X('domain', 'Ankhseram: Morte Negra!', 6, { dur: 3.5, dps: 4, radius: 280, color: '#2a0a2a' }),
    L('#111118', 4, '#c4182c', '#111118', '#ffd23d', 'none', '', 'collar'));
  // JoJo
  U('Kakyon', 'JoJo', 'proj', 1.1, 200, P('orb', '#3fbf6a', 'Esmeralda Esmagadora'), X('volley', 'Esmeralda Splash!', 6, { n: 8, mult: 1.5, shape: 'orb', color: '#3fbf6a' }),
    L('#c4182c', 7, '#5a3a8a', '#2f6b3a', '#1a1a1a', 'none', '', 'earrings stand'));
  U('Polnaref', 'JoJo', 'melee', 1.5, 120, MU(3, 'slash', '#e8e8f0', 'Carruagem Prateada'), X('clones', 'Imagens Residuais!', 6, { dur: 4, color: '#e8e8f0' }),
    L('#f4f4ff', 0, '#5ec8ff', '#1a1a2a', '#ffd23d', 'none', '', 'tallhair earrings stand'));
  U('Jossuke', 'JoJo', 'melee', 1.2, 115, BA(4, 'fist', '#ff9cc8', 'DORA DORA', { shout: 'DORA!' }), X('nova', 'Diamante Inquebrável!', 6, { mult: 6, radius: 110, fx: 'fist', color: '#ff9cc8' }),
    L('#2a1d12', 3, '#5a3a8a', '#1a1a3a', '#ffd23d', 'none', '', 'heartband stand'));
  // Black Clover
  U('Magnah', 'Black Clover', 'proj', 1.0, 180, P('fire', '#ff7a1a', 'Bola de Fogo Mágica', { explode: 40, burn: 0.5 }), X('volley', 'Canhão de Fogo!', 7, { n: 4, mult: 2, shape: 'fire', color: '#ff7a1a' }),
    L('#ffd23d', 4, '#5a3a2a', '#1a1a2a', '#c4182c', 'glasses', '#111118', 'angry'));
  U('Lak', 'Black Clover', 'melee', 1.6, 130, CH(2, '#ffe14a', 'Lobo Relâmpago'), X('storm', 'Ataque do Trovão!', 6, { n: 7, mult: 2, color: '#ffe14a' }),
    L('#e8e8e0', 3, '#5ec8ff', '#1a1a2a', '#ffd23d', 'none', '', 'sharpteeth'));
  U('Noéli', 'Black Clover', 'aoe', 1.0, 170, GR('water', 70, '#4ab3ff', 'Prisão de Água'), X('nova', 'Valquíria da Água!', 6, { mult: 6, radius: 150, fx: 'water', color: '#5ec8ff' }),
    L('#e8e8f0', 2, '#c8a0ff', '#2a5ab8', '#1a1a2a', 'crown', '#c8d0dc', ''));
  U('Yamy', 'Black Clover', 'melee', 1.0, 140, WV('#2a0a3a', 'Corte das Trevas', { el: 'E' }), X('wave', 'Corte Dimensional!', 6, { mult: 7, width: 90, color: '#111118' }),
    L('#15151f', 6, '#5a3a2a', '#1a1a2a', '#e8e8e0', 'none', '', 'scowl'));
  // Chainsaw Man
  U('Kobenni', 'Chainsaw Man', 'melee', 1.4, 110, MU(2, 'stab', '#ff9cc8', 'Faca Nervosa'), X('clones', 'Esquiva Desesperada!', 7, { dur: 3, color: '#ff9cc8' }),
    L('#8a5a2a', 6, '#5a3a2a', '#ffffff', '#1a1a2a', 'tie', '#1a1a1a', 'sweat'));
  U('Akki', 'Chainsaw Man', 'melee', 1.1, 125, M('slash', '#c8d0dc', 'Katana Amaldiçoada'), X('smash', 'Demônio do Futuro!', 6, { mult: 7, color: '#c8a0ff' }),
    L('#15151f', 6, '#2a3a5a', '#1a1a2a', '#ffffff', 'tie', '#1a1a1a', 'topknot'));
  U('Kishibê', 'Chainsaw Man', 'melee', 1.4, 120, BA(3, 'stab', '#e8e8f0', 'Facas do Veterano'), X('combo', 'Caçador Mais Forte!', 6, { n: 10, mult: 1, fx: 'stab', color: '#e8e8f0' }),
    L('#9aa3b0', 6, '#3a3a4a', '#1a1a2a', '#ffffff', 'tie', '#1a1a1a', 'scareye scarunder tired'));
  U('Makimma', 'Chainsaw Man', 'aoe', 1.2, 240, GR('gravity', 80, '#c4182c', 'Controle'), X('execute', 'Bang.', 6, { n: 6, mult: 15, color: '#c4182c', global: true }),
    L('#ff8a5a', 1, '#ffd23d', '#ffffff', '#1a1a2a', 'tie', '#1a1a1a', 'braid', { eyeStyle: 'rings' }));
  // Solo Leveling
  U('Jinhu', 'Solo Leveling', 'proj', 1.0, 170, P('bullet', '#ffd23d', 'Escudo e Tiro'), X('volley', 'Ataque de Cobertura!', 7, { n: 3, mult: 2, shape: 'bullet', color: '#ffd23d' }),
    L('#ffd23d', 6, '#5a3a2a', '#2a3a6a', '#ffffff', 'none', '', ''));
  U('Baekk', 'Solo Leveling', 'melee', 1.3, 115, BA(3, 'claw', '#e8e8f0', 'Forma de Fera'), X('smash', 'Garra do Tigre Branco!', 6, { mult: 6, color: '#e8e8f0' }),
    L('#f4f4ff', 3, '#ffd23d', '#e8e8f0', '#1a1a2a', 'none', '', 'sharpteeth'));
  U('Hae-Inn', 'Solo Leveling', 'melee', 1.3, 130, MU(3, 'slash', '#ffe68a', 'Espada Dançante'), X('wave', 'Corte da Dançarina!', 6, { mult: 6, width: 70, color: '#ffe68a' }),
    L('#ffe68a', 1, '#c8a0ff', '#e8e8f0', '#c8d0dc', 'none', '', ''));
  U('Igriz', 'Solo Leveling', 'melee', 1.2, 130, MU(2, 'slash', '#c4182c', 'Cavaleiro Sangrento'), X('wave', 'Golpe do Comandante!', 6, { mult: 7, width: 80, color: '#c4182c' }),
    L('#c4182c', 0, '#ff3d3d', '#2a2a3a', '#c4182c', 'horns', '#c4182c', '', { skin: '#3a3a4a' }));
  U('Beru', 'Solo Leveling', 'melee', 1.6, 130, BA(4, 'claw', '#8a5ad8', 'Garras da Formiga Rainha'), X('combo', 'Rei Formiga!', 6, { n: 12, mult: 1, fx: 'claw', color: '#8a5ad8' }),
    L('#1a1a2a', 5, '#ff3d3d', '#2a1a3a', '#5a3a8a', 'none', '', 'antennae', { skin: '#3a2a4a' }));
  // Hunter x Hunter
  U('Biskui', 'Hunter x Hunter', 'melee', 1.4, 110, BA(3, 'punch', '#ff9cc8', 'Soco da Mestra'), X('smash', 'Forma Verdadeira!', 6, { mult: 7, color: '#ff9cc8' }),
    L('#ffd23d', 2, '#c8a0ff', '#ff9cc8', '#ffffff', 'flower', '#ff5fa8', ''));
  U('Meruen', 'Hunter x Hunter', 'melee', 1.5, 160, MU(4, 'claw', '#3fbf6a', 'Cauda do Rei'), X('nova', 'Fúria do Rei Formiga!', 6, { mult: 9, radius: 200, fx: 'explosion', color: '#3fbf6a' }),
    L('#000000', 5, '#ff3d3d', '#2a5a3a', '#1a1a1a', 'none', '', 'antennae elfears', { skin: '#7ab86a' }));
  // Attack on Titan
  U('Erem', 'Attack on Titan', 'aoe', 0.9, 230, GR('crack', 85, '#e8d8c8', 'Titã de Ataque'), X('nova', 'O Ribombar!', 6, { mult: 12, radius: 1200, fx: 'crack', color: '#e8d8c8' }),
    L('#5a3a2a', 1, '#3fbf6a', '#8a6a4a', '#e8e0d0', 'none', '', 'lines straps'));
  // My Hero Academia
  U('Shigarakki', 'My Hero Academia', 'aoe', 1.0, 200, GR('crack', 80, '#9aa3b0', 'Decadência'), X('nova', 'Decadência Total!', 6, { mult: 9, radius: 240, fx: 'crack', color: '#5a5a6a' }),
    L('#c8d0dc', 4, '#c4182c', '#1a1a1a', '#3a3a4a', 'none', '', 'scareye'));
  // Bleach
  U('Chadu', 'Bleach', 'melee', 0.9, 110, M('punch', '#ffffff', 'Braço do Gigante', { splash: 35 }), X('smash', 'El Directo!', 6, { mult: 5, color: '#ffffff' }),
    L('#3a2a1a', 3, '#2a1d12', '#3a2a1a', '#8a6a4a', 'none', '', '', { skin: '#c8906a' }));

  /* ---------- Ilhas (ordem = dificuldade) ---------- */
  const I = (name, anime, icon, theme, ambient, enemy, fast, boss, skill, roster, extra) => Object.assign({ name, anime, icon, theme, ambient, enemy, fast, boss, skill, roster }, extra || {});
  const E = (name, kind, color, accent) => ({ name, kind, color, accent });
  G.ZONES = [
    I('Vila da Folha', 'Naruto', '🍃', 'village', 'leaves', E('Ninja Renegado', 'ninja', '#5a5a7a'), E('Ninja Mensageiro', 'ninja', '#7a4a9a'), E('Serpente Sannin', 'ninja', '#e8e0f0', '#7a3aa8'), 'summon',
      { 0: ['Rock Ly', 'Hinatta', 'Shikamarru', 'Choujii', 'Sakurinha'], 1: ['Kakashy', 'Gaarah', 'Nejii'], 2: ['Narudo', 'Sasuky'], 3: ['Itachy', 'Jiraya', 'Minatu'], 4: ['Paín'], 5: ['Madarah'] }),
    I('Arquipélago Pirata', 'One Piece', '🏴‍☠️', 'sea', 'bubbles', E('Marinheiro Recruta', 'marine', '#f0f4ff'), E('Pirata Saqueador', 'marine', '#c4182c'), E('Almirante Magma', 'marine', '#ff5a1a', '#8a1a0a'), 'stun',
      { 0: ['Usoppu', 'Choppah'], 1: ['Nammi', 'Robinn', 'Sanjo'], 2: ['Zoroh', 'Aice'], 3: ['Lawh'], 4: ['Shankz', 'Barba-Alva'], 5: ['Luffo'] }),
    I('Planeta Verde', 'Dragon Ball', '🐉', 'namek', 'ki', E('Brotinho Alienígena', 'alien', '#6fd36f'), E('Soldado de Elite', 'alien', '#c86bff'), E('Imperador Gélido', 'alien', '#f4f0ff', '#a855ff'), 'heal',
      { 0: ['Kurilim', 'Yamchá', 'Tenshin'], 1: ['Bulmah', 'Piccollo', 'Trunkz'], 2: ['Gohann', 'Dezoito'], 3: ['Vegetta'], 4: ['Brolly', 'Birus'], 5: ['Gokku'] }),
    I('Castelo Infinito', 'Demon Slayer', '🏯', 'castle', 'embers', E('Oni Faminto', 'oni', '#8a3a5a'), E('Oni da Lua Inferior', 'oni', '#3a4a8a'), E('Lorde dos Demônios', 'oni', '#1a0a14', '#ff2a55'), 'dash',
      { 0: ['Inossuke', 'Kanaoh'], 1: ['Zenitsuu', 'Shinobou', 'Nezukko'], 2: ['Tanjirou', 'Guiyu', 'Muichiru'], 3: ['Rengokku', 'Tengem'], 4: ['Gyomê'], 5: ['Muzam'] }, { reb: 1 }),
    I('Cidade dos Heróis', 'My Hero Academia', '🦸', 'heroes', 'sparks', E('Robô de Treino', 'robot', '#9aa3b0'), E('Nomu Veloz', 'beast', '#4a3a6a'), E('Nomu Supremo', 'beast', '#2a1a3a', '#ff3d3d'), 'summon',
      { 0: ['Kirishimma', 'Urarakka', 'Tokoyamy'], 1: ['Dekku', 'Denkii'], 2: ['Bakugon', 'Hawkz'], 3: ['Todorokki'], 4: ['Shigarakki'], 5: ['All Mighty'] }, { reb: 1 }),
    I('Muralha dos Titãs', 'Attack on Titan', '🧱', 'walls', 'steam', E('Titã Puro', 'titan', '#e8b89a'), E('Titã Anormal', 'titan', '#d49a80'), E('Titã Colossal', 'titan', '#c8463a', '#ffe0c8'), 'stun',
      { 0: ['Armim', 'Jeann'], 1: ['Hanjii'], 2: ['Mikaza'], 3: ['Erwinn'], 4: ['Levii'], 5: ['Erem'] }, { reb: 2 }),
    I('Reino Clover', 'Black Clover', '🍀', 'clover', 'leaves', E('Mago Bandido', 'devil', '#5a4a6a'), E('Diabinho', 'devil', '#8a2a3a'), E('Rei Diabo', 'devil', '#1a0a14', '#3fbf6a'), 'heal',
      { 0: ['Magnah'], 1: ['Lak'], 2: ['Noéli'], 3: ['Yamy'], 4: ['Yunno'], 5: ['Astah'] }, { reb: 2 }),
    I('Magnólia', 'Fairy Tail', '🧚', 'magnolia', 'sparks', E('Mago das Trevas', 'devil', '#3a2a5a'), E('Fera Vulcânica', 'beast', '#c86a3a'), E('Dragão Negro', 'beast', '#1a1a2a', '#5ec8ff'), 'dash',
      { 0: ['Graay'], 1: ['Lucyy'], 2: ['Natsuh'], 3: ['Erzah'], 4: ['Gildartes'], 5: ['Zerefe'] }, { reb: 3 }),
    I('Floresta das Formigas', 'Hunter x Hunter', '🐜', 'jungle', 'leaves', E('Formiga Soldado', 'beast', '#6a7a3a'), E('Formiga Veloz', 'beast', '#8a6a2a'), E('Guarda Real', 'beast', '#3a2a5a', '#c8a0ff'), 'summon',
      { 0: ['Leório'], 1: ['Biskui'], 2: ['Kilua', 'Kurapikka'], 3: ['Hissoka', 'Gon Pedra'], 4: ['Netteru'], 5: ['Meruen'] }, { reb: 3 }),
    I('Tóquio Demoníaca', 'Chainsaw Man', '🪚', 'devilcity', 'embers', E('Demônio Menor', 'devil', '#5a2a2a'), E('Zumbi Demoníaco', 'devil', '#5a6a4a'), E('Demônio da Arma', 'devil', '#2a2a2a', '#ff7a1a'), 'stun',
      { 0: ['Kobenni'], 1: ['Akki'], 2: ['Powa'], 3: ['Kishibê'], 4: ['Denjy'], 5: ['Makimma'] }, { reb: 4 }),
    I('Hueco Mundo', 'Bleach', '🌙', 'hueco', 'steam', E('Hollow', 'hollow', '#e8e8f0'), E('Hollow Veloz', 'hollow', '#c8c8d8'), E('Espada Arrancar', 'hollow', '#f4f4ff', '#2a8ad8'), 'heal',
      { 0: ['Chadu'], 1: ['Rukya'], 2: ['Toushirou', 'Orihimme'], 3: ['Byakuyah', 'Kempachi'], 4: ['Ichigu', 'Aizem'], 5: ['Yamamotto'] }, { reb: 5 }),
    I('Deserto do Cairo', 'JoJo', '🐞', 'egypt', 'sand', E('Zumbi Vampiro', 'oni', '#6a7a5a'), E('Usuário de Stand', 'ninja', '#5a3a6a'), E('Vampiro Imortal', 'oni', '#ffd23d', '#2a8a3a'), 'dash',
      { 0: ['Kakyon'], 1: ['Polnaref'], 2: ['Jossuke'], 3: ['Giornno'], 4: ['Jotaru'], 5: ['Diô'] }, { reb: 6 }),
    I('Distrito Amaldiçoado', 'Jujutsu Kaisen', '🌃', 'shibuya', 'neon', E('Maldição Menor', 'curse', '#6a7a5a'), E('Maldição Veloz', 'curse', '#8a5aa8'), E('Rei das Maldições', 'curse', '#3a0a1a', '#ff3355'), 'summon',
      { 0: ['Nobarah', 'Megumy'], 1: ['Yujii', 'Todou'], 2: ['Nanamy'], 3: ['Yutah'], 4: ['Gojou'], 5: ['Sukunã'] }, { reb: 7 }),
    I('Masmorra Vermelha', 'Solo Leveling', '⚔️', 'dungeon', 'embers', E('Soldado de Pedra', 'beast', '#6a6a7a'), E('Lobo de Gelo', 'beast', '#9fd8ff'), E('Monarca das Feras', 'beast', '#2a1a1a', '#ff3d3d'), 'stun',
      { 0: ['Jinhu'], 1: ['Baekk'], 2: ['Hae-Inn'], 3: ['Igriz'], 4: ['Beru'], 5: ['Jinwu'] }, { reb: 8 }),
    I('Cidade Z', 'One Punch Man', '👊', 'cityz', 'steam', E('Monstro Nível Lobo', 'beast', '#8a5a5a'), E('Monstro Nível Tigre', 'beast', '#c87a3a'), E('Lorde Boros', 'robot', '#5ec8ff', '#ffd23d'), 'all',
      { 0: ['Mumen Raido'], 1: ['Sonico'], 2: ['Genus'], 3: ['Tatsumakki'], 4: ['Garouh'], 5: ['Saitamo'] }, { reb: 9 }),
    I('Portal Multiverso', 'Multiverso', '🌀', 'portal', 'sparks', E('Sombra do Multiverso', 'curse', '#5a3a8a'), E('Eco Dimensional', 'devil', '#3a5a8a'), E('Devorador de Mundos', 'curse', '#1a0a2a', '#ff5cf0'), 'all',
      { 0: ['Anyah'], 1: ['Loide'], 2: ['Kiritto', 'Edo Alquimista'], 3: ['Mobb', 'Lightt'], 4: ['Megumim'], 5: ['Rimurru', 'Frierem'] }, { reb: 10 })
  ];

  /* ---------- Vilões de cada anime (nomes-homenagem) e seus poderes ---------- */
  const VIL = [
    ['Ninja do Som', 'Ninja da Névoa', 'Orochimaro', [['summon', 'Invocação: Serpentes!'], ['heal', 'Troca de Pele!']], 'camo', 'Jutsu da Névoa Oculta'],
    ['Marinheiro Recruta', 'Pirata Rival', 'Almirante Akainô', [['dash', 'Punho do Grande Vulcão!'], ['stun', 'Chuva de Magma!']], 'armor', 'Haki do Armamento'],
    ['Soldado do Império', 'Saibamen', 'Imperador Friezo', [['barrier', 'Forma Final!'], ['stun', 'Bola da Morte!']], 'shield', 'Barreira de Ki'],
    ['Oni Faminto', 'Lua Inferior', 'Kokushibô', [['dash', 'Lua Crescente: Mil Lâminas!'], ['heal', 'Regeneração Demoníaca!']], 'healer', 'Regeneração Oni'],
    ['Nomu', 'Nomu Alado', 'Overhol', [['barrier', 'Reconstrução!'], ['stun', 'Espinhos de Pedra!']], 'armor', 'Pele Reforçada'],
    ['Titã Puro', 'Titã Anormal', 'Titã Bestial Zekke', [['stun', 'Chuva de Pedras!'], ['summon', 'Grito: Titãs Puros!']], 'armor', 'Pele de Titã'],
    ['Mago da Noite Branca', 'Diabinho', 'Lucífero', [['barrier', 'Gravidade Absoluta!'], ['rally', 'Ordem do Rei Diabo!']], 'shield', 'Barreira de Mana'],
    ['Mago das Trevas', 'Demônio de Zeref', 'Mard Gir', [['summon', 'Invocar Etherias!'], ['barrier', 'Prisão de Espinhos!']], 'split', 'Magia de Ilusão'],
    ['Formiga Soldado', 'Formiga Voadora', 'Neferpitô', [['heal', 'Doutor Blythe!'], ['dash', 'Salto Felino!']], 'healer', 'Carapaça que se fecha'],
    ['Demônio Menor', 'Zumbi Demoníaco', 'Demônio da Arma', [['stun', 'Rajada de Mil Balas!'], ['rally', 'Massacre!']], 'split', 'Contrato Demoníaco'],
    ['Hollow', 'Menos Grande', 'Ulquiorrá', [['barrier', 'Hierro!'], ['stun', 'Cero Oscuras!']], 'shield', 'Hierro'],
    ['Zumbi Vampiro', 'Usuário de Stand', 'Karss', [['dash', 'Lâminas de Luz!'], ['heal', 'Forma Suprema!']], 'camo', 'Camuflagem Vampírica'],
    ['Maldição Menor', 'Transfigurado', 'Mahitô', [['summon', 'Transfiguração!'], ['heal', 'Remodelar a Alma!']], 'split', 'Corpo Distorcido'],
    ['Soldado de Pedra', 'Lobo de Gelo', 'Dragão Kamishe', [['stun', 'Rugido do Dragão!'], ['dash', 'Mergulho Flamejante!']], 'armor', 'Escamas de Pedra'],
    ['Monstro Nível Lobo', 'Monstro Nível Tigre', 'Lorde Boross', [['barrier', 'Armadura de Energia!'], ['stun', 'Canhão do Colapso Estelar!']], 'armor', 'Corpo Monstruoso'],
    ['Sombra do Multiverso', 'Eco Dimensional', 'Devorador de Mundos', [['summon', 'Rasgo Dimensional!'], ['barrier', 'Casulo do Vazio!'], ['rally', 'Fim de Todos os Mundos!'], ['stun', 'Olhar do Vazio!']], 'shield', 'Pele do Vazio']
  ];
  /* Attack on Titan: titãs de verdade (grandes, sem voar) e um titã transformado diferente em cada marco */
  const AOT = {
    enemy: { name: 'Titã Puro', kind: 'titan', color: '#e8b89a', hair: '#5a3a2a', size: 1.3 },
    fast:  { name: 'Titã Anormal', kind: 'titan', color: '#d9a488', hair: '#2a1a12', size: 1.2, shape: 'thin' },
    tank:  { name: 'Titã de 15 Metros', kind: 'titan', color: '#d49a80', hair: '#8a6a3a', size: 1.5 },
    bosses: [
      { name: 'Titã Encouraçado', kind: 'titan', color: '#e0c8a8', accent: '#f4ecdc', hair: '#e8d8a8', size: 1.35, shape: 'armored',
        skills: [['barrier', 'Endurecimento!'], ['dash', 'Investida Blindada!']] },
      { name: 'Titã Colossal', kind: 'titan', color: '#c8463a', accent: '#ffe0c8', size: 1.6, shape: 'colossal',
        skills: [['stun', 'Explosão de Vapor!'], ['summon', 'Chuva de Titãs Puros!']] },
      { name: 'Titã Bestial', kind: 'titan', color: '#9a7a5a', accent: '#c8a878', hair: '#6a4a2a', size: 1.45, shape: 'beast',
        skills: [['stun', 'Arremesso de Pedras!'], ['summon', 'Grito: Titãs Puros!']] },
      { name: 'Titã Fêmea', kind: 'titan', color: '#f0c8b0', accent: '#ffe08a', hair: '#ffd86a', size: 1.3, shape: 'female',
        skills: [['dash', 'Corrida Implacável!'], ['barrier', 'Cristalização!'], ['rally', 'Grito: Chamar Titãs!']] }
    ]
  };

  G.ZONES.forEach((Z, i) => {
    const v = VIL[i]; if (!v) return;
    Z.enemy = Object.assign({}, Z.enemy, { name: v[0] });
    Z.fast = Object.assign({}, Z.fast, { name: v[1] });
    Z.boss = Object.assign({}, Z.boss, { name: v[2] });
    Z.pow = { skills: v[3], mod: v[4], modName: v[5] };
    if (Z.anime === 'Attack on Titan') {
      Z.enemy = AOT.enemy; Z.fast = AOT.fast; Z.tank = AOT.tank; Z.noFly = true;
      Z.bossSeq = AOT.bosses; Z.boss = AOT.bosses[0];
      Z.pow.skills = AOT.bosses[0].skills;
    }
  });

  /* ---------- Raridade dentro da ilha e poder pelo nível da ilha ---------- */
  const byName = {};
  G.UNITS.forEach(u => { byName[u.name] = u; });
  G.ZONES.forEach((z, zi) => {
    z.unlock = zi === 0 ? 0 : Math.round(G.ISLAND.unlockBase * Math.pow(G.ISLAND.goldGrowth, zi - 1));
    z.reb = z.reb || 0;
    z.units = [];
    Object.keys(z.roster).forEach(r => z.roster[r].forEach(n => {
      const u = byName[n];
      if (!u) { console.warn('Personagem não encontrado:', n); return; }
      u.rarity = +r; u.island = zi; z.units.push(u.id === undefined ? u : u);
    }));
  });
  /* ---------- 1 personagem SECRETO por ilha: raríssimo (G.SECRET.chance), fica fora da lista do banner ---------- */
  const SEC = [
    ['Kaguyah', 'Naruto', 'aoe', 0.9, 170, GR('ice', 80, '#f4f0ff', 'Ossos Totais'), X('nova', 'Expansão Infinita do Tsukuyomi!', 6, { mult: 8, radius: 200, fx: 'water', color: '#e8e0ff' }),
      L('#f4f4ff', 1, '#c8a0ff', '#f4f0ff', '#8a6ad8', 'horns', '#f4f4ff', 'tallhair')],
    ['Rogger', 'One Piece', 'melee', 1.1, 130, M('slash', '#ff3d3d', 'Kamusari'), X('smash', 'Fim do Mundo Divino!', 6, { mult: 9, color: '#ff3d3d' }),
      L('#15151f', 0, '#3a2a1a', '#c4182c', '#f0e8d0', 'cape', '#c4182c', 'beard')],
    ['Zenô', 'Dragon Ball', 'ranged', 0.8, 220, P('orb', '#ffffff', 'Apagar'), X('nova', 'Apagar Tudo!', 7, { mult: 10, radius: 230, color: '#ffffff' }),
      L('#a855ff', 2, '#15151f', '#ff7ab8', '#ffd23d', 'none', '#ffffff', 'antennae')],
    ['Yoriichy', 'Demon Slayer', 'melee', 1.3, 140, MU(3, 'slash', '#ff7a1a', 'Dança do Sol'), X('burnall', 'Respiração do Sol: 13ª Forma!', 6, { mult: 6, color: '#ff7a1a' }),
      L('#3a0a0a', 3, '#ff3d3d', '#a82a2a', '#2a1a1a', 'none', '#ffffff', 'earrings')],
    ['All For Onne', 'My Hero Academia', 'ranged', 1.0, 190, CH(4, '#3a0a2a', 'Roubo de Individualidade'), X('storm', 'Combinação de Mil Poderes!', 6, { n: 7, mult: 3, color: '#a8003a' }),
      L('#15151f', 6, '#ff3d3d', '#15151f', '#3a3a4a', 'tie', '#ffffff', 'scareye')],
    ['Ymirr', 'Attack on Titan', 'aoe', 0.7, 180, GR('crack', 85, '#ffe0a8', 'Caminhos'), X('knockall', 'O Estrondo!', 7, { mult: 7, color: '#ffe0a8' }),
      L('#e8d8b0', 4, '#5ec8ff', '#f0e8d0', '#c8b890', 'none', '#ffffff', 'braid')],
    ['Lúcius', 'Black Clover', 'ranged', 1.0, 200, BM('#ffd23d', 'Magia da Alma'), X('beam', 'Paladino Supremo!', 6, { mult: 7, width: 60, color: '#ffd23d' }),
      L('#f4f0ff', 2, '#ffd23d', '#f4f4ff', '#ffd23d', 'crown', '#ffd23d', '')],
    ['Acnológuia', 'Fairy Tail', 'aoe', 0.8, 200, WV('#2a3a8a', 'Rugido do Dragão Negro'), X('nova', 'Fim do Mundo!', 6, { mult: 9, radius: 210, color: '#5ec8ff' }),
      L('#15151f', 5, '#5ec8ff', '#1a1a2a', '#2a8ad8', 'cape', '#15151f', 'tattoo')],
    ['Kurollo', 'Hunter x Hunter', 'ranged', 1.1, 180, P('star', '#c8a0ff', 'Livro do Ladrão'), X('execute', 'Indoor Fish!', 6, { n: 5, mult: 10, color: '#c8a0ff', global: true }),
      L('#15151f', 6, '#15151f', '#15151f', '#f0e8d0', 'none', '#ffffff', 'tattoo')],
    ['Pochitta', 'Chainsaw Man', 'melee', 1.5, 110, MU(4, 'cleave', '#ff7a1a', 'Motosserra Infernal'), X('smash', 'Herói do Inferno!', 5, { mult: 10, color: '#ff3d3d' }),
      L('#ff7a1a', 6, '#ffd23d', '#2a2a2a', '#ff7a1a', 'none', '#ffffff', 'sharpteeth')],
    ['Yhwachh', 'Bleach', 'ranged', 0.9, 210, BA(5, 'slash', '#5ec8ff', 'Flechas Sagradas'), X('timestop', 'O Todo-Poderoso!', 7, { dur: 3.5, color: '#5ec8ff' }),
      L('#15151f', 5, '#ff3d3d', '#f0f0f8', '#1a1a2a', 'cape', '#f0f0f8', 'beard')],
    ['Padre Puchi', 'JoJo', 'ranged', 1.2, 190, P('disc', '#ffffff', 'Disco do Stand'), X('timestop', 'Made in Heaven!', 7, { dur: 4, color: '#ffffff' }),
      L('#f4f4ff', 0, '#3a2a1a', '#1a1a2a', '#c8a0ff', 'none', '#ffffff', 'scowl')],
    ['Kenjako', 'Jujutsu Kaisen', 'ranged', 1.0, 200, CH(5, '#3a5a3a', 'Manipulação de Maldições'), X('domain', 'Expansão: Útero Maldito!', 7, { dur: 3.5, dps: 4, radius: 240, color: '#5a8a3a' }),
      L('#15151f', 3, '#15151f', '#3a2a1a', '#f0e8d0', 'none', '#ffffff', 'scareye')],
    ['Ashborne', 'Solo Leveling', 'aoe', 0.9, 190, GR('shadow', 80, '#5a3aa8', 'Exército das Sombras'), X('storm', 'Ascensão do Monarca!', 6, { n: 8, mult: 3, color: '#8a5ad8' }),
      L('#15151f', 1, '#5ec8ff', '#15151f', '#3a2a5a', 'cape', '#1a0a2a', '')],
    ['Blasto', 'One Punch Man', 'ranged', 1.1, 200, BM('#5ec8ff', 'Fenda Dimensional'), X('beam', 'Rajada do Herói Nº 1!', 6, { mult: 8, width: 60, color: '#5ec8ff' }),
      L('#15151f', 0, '#5ec8ff', '#15151f', '#5ec8ff', 'none', '#ffffff', '')],
    ['Haruhy', 'Multiverso', 'aoe', 1.0, 210, WV('#ffd23d', 'Realidade Reescrita'), X('nova', 'Mundo Remodelado!', 6, { mult: 10, radius: 240, color: '#ffd23d' }),
      L('#8a5a2a', 4, '#5a3a2a', '#f0e8d0', '#ff7a1a', 'flower', '#ffd23d', '')]
  ];
  SEC.forEach((a, zi) => {
    U(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], { secret: true });
    const u = G.UNITS[G.UNITS.length - 1];
    u.rarity = 5; u.island = zi; G.ZONES[zi].units.push(u);
  });

  // personagens que não entraram em nenhuma ilha saem do jogo
  G.UNITS = G.UNITS.filter(u => u.island !== undefined);
  G.UNITS.forEach((u, i) => { u.id = i; });
  G.ZONES.forEach(z => { z.units = G.UNITS.filter(u => z.units.indexOf(u) >= 0); z.secret = z.units.find(u => u.secret); });

  // dano normalizado: raridade × nível da ilha ÷ quanto o tipo de ataque rende (todos da mesma raridade/ilha têm DPS parecido)
  const atkF = a => ({ melee: a.splash ? 1.3 : 1, proj: (a.pierce ? 1.4 : 1) * (a.explode ? 1.6 : 1) * (a.burn ? 1.3 : 1), beam: 1.8, chain: 1 + 0.6 * (a.jumps || 2), wave: 1.8, multi: (a.n || 1) * 0.8, barrage: a.n || 1, ground: 1.8, spikes: 2.2, note: 2.5 })[a.k] || 1;
  const ach = G.ACHIEVEMENTS && G.ACHIEVEMENTS.find(a => a.id === 'c112'); if (ach) ach.n = G.UNITS.length;
  G.UNITS.forEach(u => {
    const base = G.ISLAND.rarityDps[u.rarity] * Math.pow(G.ISLAND.unitGrowth, u.island);
    u.dmg = Math.max(1, Math.round(base / u.spd / atkF(u.atk) * (u.role ? 0.6 : 1) * (u.secret ? G.SECRET.power : 1) * 10) / 10);
  });
})();
