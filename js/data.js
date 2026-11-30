/* =========================================================
   Rolagem Anime: Defesa — dados estáticos do jogo
   Todos os personagens, nomes e visuais são ORIGINAIS.
   ========================================================= */
window.G = window.G || {};

G.INV_MAX = 200;
G.PITY = 100;          // garante um Épico a cada 100 rolagens sem Épico+
G.WAVES_PER_ZONE = 20; // chefões nas ondas 10 e 20; depois disso a zona fica infinita

G.RARITIES = [
  { id: 0, name: 'Comum',    chance: 60,  color: '#a3acb7', dark: '#5d6670', sell: 5 },
  { id: 1, name: 'Incomum',  chance: 25,  color: '#3fd174', dark: '#1d7a40', sell: 15 },
  { id: 2, name: 'Raro',     chance: 10,  color: '#3d8bff', dark: '#1b4c9c', sell: 60 },
  { id: 3, name: 'Épico',    chance: 4,   color: '#b05cff', dark: '#5c2296', sell: 300 },
  { id: 4, name: 'Lendário', chance: 0.9, color: '#ffc23d', dark: '#9c6a00', sell: 2000 },
  { id: 5, name: 'Mítico',   chance: 0.1, color: '#ff3d5a', dark: '#8c0a1f', sell: 25000 }
];

G.ATTACK_TYPES = {
  melee: { name: 'Corpo a corpo', icon: '⚔️' },
  proj:  { name: 'Projétil',      icon: '🏹' },
  aoe:   { name: 'Área',          icon: '💥' }
};

/* look: hair (cor ou 'rainbow'), style (0 espetado, 1 longo, 2 maria-chiquinha, 3 selvagem, 4 curtinho c/ antena),
         eye, outfit, acc (acessório), accC (cor do acessório) */
G.UNITS = [
  // ---------- Comum ----------
  { name: 'Kenta Brasa',        rarity: 0, type: 'melee', dmg: 5,   spd: 1.0, range: 95,  look: { hair: '#ff7a1a', style: 0, eye: '#e2452b', outfit: '#3a4a6b', acc: 'headband', accC: '#e33b3b' } },
  { name: 'Mirai Folha',        rarity: 0, type: 'proj',  dmg: 4,   spd: 1.2, range: 170, look: { hair: '#6fcf5a', style: 1, eye: '#2e9e4f', outfit: '#8b6f47', acc: 'flower',   accC: '#ffe36b' } },
  { name: 'Tobi Pedrinha',      rarity: 0, type: 'melee', dmg: 7,   spd: 0.7, range: 90,  look: { hair: '#8a6e55', style: 4, eye: '#6b4a2b', outfit: '#7d7d7d', acc: 'scarf',    accC: '#b33a3a' } },
  { name: 'Yuki Garoa',         rarity: 0, type: 'aoe',   dmg: 3,   spd: 0.8, range: 140, look: { hair: '#a9d8ff', style: 2, eye: '#4aa3ff', outfit: '#dfeeff', acc: 'none',     accC: '#fff' } },
  // ---------- Incomum ----------
  { name: 'Haru Vendaval',      rarity: 1, type: 'proj',  dmg: 11,  spd: 1.3, range: 180, look: { hair: '#9ef0d8', style: 3, eye: '#18b38a', outfit: '#2f6f5e', acc: 'scarf',    accC: '#ffffff' } },
  { name: 'Rin Lâmina-Jade',    rarity: 1, type: 'melee', dmg: 15,  spd: 1.1, range: 100, look: { hair: '#1e8a5a', style: 1, eye: '#39d98a', outfit: '#262833', acc: 'headband', accC: '#39d98a' } },
  { name: 'Sora Faísca',        rarity: 1, type: 'aoe',   dmg: 8,   spd: 0.9, range: 150, look: { hair: '#ffe14a', style: 0, eye: '#ffb000', outfit: '#3b3bd1', acc: 'glasses',  accC: '#222' } },
  { name: 'Daiki Punho-Rocha',  rarity: 1, type: 'melee', dmg: 18,  spd: 0.8, range: 95,  look: { hair: '#5a3a22', style: 3, eye: '#b05a2b', outfit: '#b33a1b', acc: 'headband', accC: '#ffffff' } },
  // ---------- Raro ----------
  { name: 'Aoi Maré Azul',      rarity: 2, type: 'proj',  dmg: 28,  spd: 1.2, range: 200, look: { hair: '#2b7bff', style: 1, eye: '#00c3ff', outfit: '#f4f8ff', acc: 'flower',   accC: '#7cd4ff' } },
  { name: 'Ryuuga Trovão',      rarity: 2, type: 'melee', dmg: 36,  spd: 1.2, range: 105, look: { hair: '#f4f4ff', style: 0, eye: '#ffe600', outfit: '#1d2a6b', acc: 'headband', accC: '#ffd400' } },
  { name: 'Kaori Névoa',        rarity: 2, type: 'aoe',   dmg: 22,  spd: 1.0, range: 160, look: { hair: '#c7b7ff', style: 2, eye: '#8f6bff', outfit: '#554c8a', acc: 'ears',     accC: '#c7b7ff' } },
  { name: 'Shin Arqueiro Lunar',rarity: 2, type: 'proj',  dmg: 34,  spd: 1.0, range: 240, look: { hair: '#cfd8ff', style: 4, eye: '#6aa0ff', outfit: '#263238', acc: 'moon',     accC: '#fff3a8' } },
  // ---------- Épico ----------
  { name: 'Akane Chama Violeta',rarity: 3, type: 'aoe',   dmg: 55,  spd: 1.1, range: 165, look: { hair: '#c13cff', style: 3, eye: '#ff4be0', outfit: '#2a0f3d', acc: 'horns',    accC: '#ff9df0' } },
  { name: 'Zeno Sombra-Veloz',  rarity: 3, type: 'melee', dmg: 80,  spd: 1.6, range: 110, look: { hair: '#2a2a3a', style: 0, eye: '#ff2a55', outfit: '#141418', acc: 'scarf',    accC: '#cc1133' } },
  { name: 'Lumi Estelar',       rarity: 3, type: 'proj',  dmg: 75,  spd: 1.3, range: 220, look: { hair: '#ffd6f5', style: 2, eye: '#b56cff', outfit: '#fff3c4', acc: 'star',     accC: '#ffd23d' } },
  { name: 'Gouki Martelo Rúnico',rarity: 3,type: 'aoe',   dmg: 70,  spd: 0.8, range: 140, look: { hair: '#ff5533', style: 3, eye: '#ffa600', outfit: '#5a4630', acc: 'horns',    accC: '#e8e0d0' } },
  // ---------- Lendário ----------
  { name: 'Hikari Imperatriz Solar', rarity: 4, type: 'proj', dmg: 220, spd: 1.4, range: 240, look: { hair: '#ffcc33', style: 1, eye: '#ff8a00', outfit: '#ffffff', acc: 'crown', accC: '#ffcf3d' } },
  { name: 'Raijin-ko Tempestade',    rarity: 4, type: 'aoe',  dmg: 180, spd: 1.2, range: 180, look: { hair: '#4be1ff', style: 0, eye: '#fff26b', outfit: '#1a237e', acc: 'horns', accC: '#ffd400' } },
  { name: 'Kuro Ronin do Eclipse',   rarity: 4, type: 'melee',dmg: 300, spd: 1.5, range: 115, look: { hair: '#15151f', style: 1, eye: '#ffcc00', outfit: '#3a1020', acc: 'scarf', accC: '#ffcc00' } },
  { name: 'Sakura Dragoa Celeste',   rarity: 4, type: 'aoe',  dmg: 200, spd: 1.3, range: 190, look: { hair: '#ff8fc8', style: 2, eye: '#3fffd1', outfit: '#2b6b7f', acc: 'horns', accC: '#ffffff' } },
  // ---------- Mítico ----------
  { name: 'Ourobo Devorador de Estrelas', rarity: 5, type: 'aoe',   dmg: 700,  spd: 1.3, range: 210, look: { hair: '#3d0066', style: 3, eye: '#ff00ff', outfit: '#0b0020', acc: 'star',  accC: '#ff66ff' } },
  { name: 'Aurora Deusa do Prisma',       rarity: 5, type: 'proj',  dmg: 800,  spd: 1.6, range: 260, look: { hair: 'rainbow', style: 1, eye: '#5ee7ff', outfit: '#ffffff', acc: 'halo', accC: '#fff6a0' } },
  { name: 'Shinra Lâmina Infinita',       rarity: 5, type: 'melee', dmg: 1100, spd: 2.0, range: 120, look: { hair: '#ffffff', style: 0, eye: '#ff1e1e', outfit: '#8a0000', acc: 'halo',  accC: '#ff3d3d' } },
  { name: 'Nyx Rainha do Vazio',          rarity: 5, type: 'aoe',   dmg: 750,  spd: 1.4, range: 220, look: { hair: '#2a0055', style: 2, eye: '#a100ff', outfit: '#050008', acc: 'crown', accC: '#b84dff' } }
];
G.UNITS.forEach((u, i) => { u.id = i; });

/* Traços: bônus aplicados à unidade. chance em % */
G.TRAITS = [
  { id: 'afiado',   name: 'Afiado',        rarity: 0, chance: 30,   desc: '+10% dano',                         dmg: 0.10 },
  { id: 'agil',     name: 'Ágil',          rarity: 0, chance: 25,   desc: '+10% velocidade',                   spd: 0.10 },
  { id: 'visao',    name: 'Visão Aguçada', rarity: 1, chance: 15,   desc: '+15% alcance',                      range: 0.15 },
  { id: 'forte',    name: 'Forte',         rarity: 1, chance: 12,   desc: '+25% dano',                         dmg: 0.25 },
  { id: 'veloz',    name: 'Veloz',         rarity: 2, chance: 8,    desc: '+30% velocidade',                   spd: 0.30 },
  { id: 'critico',  name: 'Crítico',       rarity: 2, chance: 5,    desc: '20% de chance de crítico x2,5',     crit: 0.20, critMult: 2.5 },
  { id: 'ganancia', name: 'Ganancioso',    rarity: 3, chance: 3,    desc: '+50% ouro nos abates, +15% dano',   gold: 0.5, dmg: 0.15 },
  { id: 'destrui',  name: 'Destruidor',    rarity: 3, chance: 1.5,  desc: '+60% dano, +10% alcance',           dmg: 0.60, range: 0.10 },
  { id: 'celeste',  name: 'Celestial',     rarity: 4, chance: 0.45, desc: '+100% dano, +25% vel., +20% alcance', dmg: 1.0, spd: 0.25, range: 0.20 },
  { id: 'singular', name: 'Singularidade', rarity: 5, chance: 0.05, desc: '+200% dano, +50% vel., 25% crítico x3', dmg: 2.0, spd: 0.5, crit: 0.25, critMult: 3 }
];
G.TRAIT_BY_ID = {};
G.TRAITS.forEach(t => { G.TRAIT_BY_ID[t.id] = t; });

/* Zonas: o último é um castelo sombrio */
G.ZONES = [
  { name: 'Vila das Cerejeiras', icon: '🌸', unlock: 0,
    enemy: { name: 'Slime Travesso', kind: 'blob', color: '#6fe0a0' },
    fast:  { name: 'Slime Saltitante', kind: 'blob', color: '#ffb3d9' },
    boss:  { name: 'Rei Slime Gorducho', kind: 'blob', color: '#ff5fa8' },
    skill: 'summon', ambient: 'petals' },
  { name: 'Deserto Escaldante', icon: '🏜️', unlock: 4000,
    enemy: { name: 'Múmia Resmungona', kind: 'mummy', color: '#eadcb5' },
    fast:  { name: 'Escaravelho Veloz', kind: 'blob', color: '#3bb0a0' },
    boss:  { name: 'Faraó Areia-Eterna', kind: 'mummy', color: '#ffd36b' },
    skill: 'heal', ambient: 'sand' },
  { name: 'Floresta Assombrada', icon: '🌲', unlock: 150000,
    enemy: { name: 'Espírito Errante', kind: 'ghost', color: '#c4b5ff' },
    fast:  { name: 'Fogo-Fátuo', kind: 'ghost', color: '#7dffcf' },
    boss:  { name: 'Ancião Espectral', kind: 'ghost', color: '#8f6bff' },
    skill: 'dash', ambient: 'fireflies' },
  { name: 'Picos Congelados', icon: '🏔️', unlock: 6e6,
    enemy: { name: 'Golem de Gelo', kind: 'golem', color: '#9fe3ff' },
    fast:  { name: 'Lebre Nevada', kind: 'blob', color: '#ffffff' },
    boss:  { name: 'Titã Glacial', kind: 'golem', color: '#4fc3ff' },
    skill: 'stun', ambient: 'snow' },
  { name: 'Castelo Sombrio', icon: '🏰', unlock: 2.5e8,
    enemy: { name: 'Cavaleiro das Trevas', kind: 'knight', color: '#6b3a9e' },
    fast:  { name: 'Morcego Abissal', kind: 'ghost', color: '#ff4d6d' },
    boss:  { name: 'Imperador do Abismo', kind: 'knight', color: '#2a0d40' },
    skill: 'all', ambient: 'embers' }
];

G.SKILL_NAMES = { summon: 'Invocação!', heal: 'Regeneração!', dash: 'Investida!', stun: 'Congelar!' };

G.UPGRADES = [
  { id: 'click', icon: '👆', name: 'Dano do Clique',  base: 25,  mult: 1.55, max: 200, desc: 'Aumenta o dano ao tocar nos inimigos.' },
  { id: 'gold',  icon: '💰', name: 'Ouro por Inimigo', base: 50,  mult: 1.7,  max: 150, desc: '+15% de ouro por inimigo (multiplicativo).' },
  { id: 'speed', icon: '⚡', name: 'Velocidade de Rolagem', base: 100, mult: 2.2, max: 10, desc: 'Animação e rolagem automática mais rápidas.' },
  { id: 'luck',  icon: '🍀', name: 'Sorte',            base: 200, mult: 1.9,  max: 30,  desc: '+10% de Sorte (aumenta chance de raridades altas).' },
  { id: 'slots', icon: '🧩', name: 'Espaços no Caminho', base: 150, mult: 3.2, max: 7,  desc: '+1 espaço para posicionar unidades (máx. 10).' }
];
G.AUTO_ROLL_COST = 400;

G.QUEST_POOL = [
  { id: 'roll50',   text: 'Role 50 vezes',               stat: 'rolls',   target: 50,  reward: { shards: 2, goldRolls: 5 } },
  { id: 'roll150',  text: 'Role 150 vezes',              stat: 'rolls',   target: 150, reward: { shards: 4, boost: 5 } },
  { id: 'boss2',    text: 'Derrote 2 chefões',           stat: 'bosses',  target: 2,   reward: { shards: 3, goldRolls: 5 } },
  { id: 'kill300',  text: 'Derrote 300 inimigos',        stat: 'kills',   target: 300, reward: { goldRolls: 8, shards: 1 } },
  { id: 'click200', text: 'Toque 200 vezes em inimigos', stat: 'clicks',  target: 200, reward: { goldRolls: 4, shards: 1 } },
  { id: 'evolve1',  text: 'Evolua 1 unidade',            stat: 'evolves', target: 1,   reward: { shards: 2, boost: 5 } },
  { id: 'trait3',   text: 'Role 3 traços',               stat: 'traits',  target: 3,   reward: { shards: 2, goldRolls: 3 } }
];

/* Códigos de recompensa (documentados no README) */
G.CODES = {
  BEMVINDO:    { desc: 'Ouro equivalente a 10 rolagens', goldRolls: 10 },
  SORTUDO:     { desc: 'Impulso de Sorte x2 por 10 minutos', boost: 10 },
  FRAGMENTOS:  { desc: '5 Fragmentos de Traço', shards: 5 },
  ROLAGRATIS:  { desc: '5 rolagens grátis', freeRolls: 5 },
  DEFESAANIME: { desc: 'Ouro de 25 rolagens + 3 fragmentos + 3 rolagens grátis', goldRolls: 25, shards: 3, freeRolls: 3 }
};
