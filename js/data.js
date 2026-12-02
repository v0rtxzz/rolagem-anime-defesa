/* =========================================================
   Rolagem Anime: Defesa — dados do jogo
   Personagens e fases são HOMENAGENS/PARÓDIAS a animes reais
   (nomes alterados, arte chibi desenhada por código).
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
  proj:  { name: 'À distância',   icon: '🏹' },
  aoe:   { name: 'Área',          icon: '💥' }
};

/*
  atk  = ataque básico   { k: tipo, ...parâmetros }
  ult  = especial        { k: tipo, name, every (a cada N ataques), mult, ... }
  Tipos de ataque: melee, proj, beam, chain, wave, multi, barrage, ground, spikes
  Tipos de especial: clones, nova, volley, wave, beam, storm, burnall, freezeall, smash, timestop, tornado, spirit, domain
  look = visual chibi: hair, style (0 espetado, 1 longo, 2 chiquinhas, 3 selvagem, 4 bagunçado, 5 careca, 6 curto, 7 franja de lado),
         eye, eyeStyle, outfit, outfit2, pattern, acc, accC, feat[]
*/
G.UNITS = [
  // ===================== COMUM =====================
  { name: 'Narudo', anime: 'Naruto', rarity: 0, type: 'melee', dmg: 5, spd: 1.1, range: 100,
    atk: { k: 'melee', fx: 'punch', color: '#ff9b2f', name: 'Soco Ninja' },
    ult: { k: 'clones', name: 'Multiclones das Sombras!', every: 6, dur: 5, color: '#ffd23d' },
    look: { hair: '#ffd23d', style: 0, eye: '#2a7bff', outfit: '#ff8a1a', outfit2: '#24243a', acc: 'plate', accC: '#1e2a5a', feat: ['whiskers'] } },
  { name: 'Sakurinha', anime: 'Naruto', rarity: 0, type: 'aoe', dmg: 4, spd: 0.8, range: 95,
    atk: { k: 'ground', fx: 'crack', radius: 55, color: '#ff9cc8', name: 'Soco Rachador' },
    ult: { k: 'nova', name: 'Soco Sísmico!', every: 7, mult: 4, radius: 115, fx: 'crack', color: '#ff5fa8' },
    look: { hair: '#ff9cc8', style: 6, eye: '#3fbf6a', outfit: '#d6263f', outfit2: '#2a2a2a', acc: 'plate', accC: '#d6263f', feat: ['diamond'] } },
  { name: 'Usoppu', anime: 'One Piece', rarity: 0, type: 'proj', dmg: 4, spd: 1.2, range: 195,
    atk: { k: 'proj', shape: 'rock', color: '#c9a46a', name: 'Estilingue' },
    ult: { k: 'volley', name: 'Chuva de Estrelas de Fogo!', every: 6, n: 6, mult: 1.6, shape: 'star', burn: 0.6, color: '#ff7a1a' },
    look: { hair: '#2a1d12', style: 3, eye: '#3a2a1a', outfit: '#c9a46a', outfit2: '#6b4a2b', acc: 'bandana', accC: '#efe6cc', feat: ['longnose', 'goggles'] } },
  { name: 'Kurilim', anime: 'Dragon Ball', rarity: 0, type: 'proj', dmg: 5, spd: 0.8, range: 185,
    atk: { k: 'proj', shape: 'disc', pierce: true, color: '#ffe14a', name: 'Disco Destruidor' },
    ult: { k: 'volley', name: 'Disco Destruidor Duplo!', every: 6, n: 2, mult: 3, shape: 'disc', pierce: true, color: '#fff26b' },
    look: { hair: '#000000', style: 5, eye: '#1d1226', outfit: '#ff7a1a', outfit2: '#1e3a8a', acc: 'none', feat: ['dots'] } },

  // ===================== INCOMUM =====================
  { name: 'Zoroh', anime: 'One Piece', rarity: 1, type: 'melee', dmg: 9, spd: 1.0, range: 120,
    atk: { k: 'multi', n: 3, fx: 'slash', color: '#3fbf6a', name: 'Estilo Três Espadas' },
    ult: { k: 'wave', name: 'Santoryu: Onigiri!', every: 6, mult: 5, width: 60, color: '#7dffb0' },
    look: { hair: '#3fbf6a', style: 6, eye: '#1d1226', outfit: '#f0f0f0', outfit2: '#2f6b3a', acc: 'none', feat: ['scareye', 'earrings', 'swords'] } },
  { name: 'Sanjo', anime: 'One Piece', rarity: 1, type: 'melee', dmg: 13, spd: 1.3, range: 105,
    atk: { k: 'melee', fx: 'kick', burn: 0.5, color: '#ff7a1a', name: 'Chute Flamejante' },
    ult: { k: 'nova', name: 'Perna do Diabo!', every: 7, mult: 4, radius: 105, burn: 1, fx: 'fire', color: '#ff4d1a' },
    look: { hair: '#ffd23d', style: 7, eye: '#2a7bff', outfit: '#1a1a22', outfit2: '#ffffff', acc: 'tie', accC: '#1a1a22', feat: ['curlbrow'] } },
  { name: 'Tanjirou', anime: 'Demon Slayer', rarity: 1, type: 'aoe', dmg: 9, spd: 0.9, range: 135,
    atk: { k: 'ground', fx: 'water', radius: 70, color: '#4ab3ff', name: 'Respiração da Água' },
    ult: { k: 'nova', name: 'Dança do Deus do Fogo!', every: 6, mult: 4, radius: 125, burn: 1, fx: 'fire', color: '#ff7a1a' },
    look: { hair: '#8a2a2a', style: 0, eye: '#b83a3a', outfit: '#1a1a22', pattern: 'checker', patC: ['#1d8a5a', '#111'], acc: 'none', feat: ['hanafuda', 'scarforehead'] } },
  { name: 'Zenitsuu', anime: 'Demon Slayer', rarity: 1, type: 'melee', dmg: 22, spd: 0.6, range: 160,
    atk: { k: 'beam', width: 22, fx: 'dash', color: '#ffe14a', name: 'Respiração do Trovão' },
    ult: { k: 'beam', name: 'Trovão: Golpe Divino!', every: 5, mult: 6, width: 52, fx: 'dash', color: '#fff26b' },
    look: { hair: '#ffd23d', style: 0, eye: '#c9a000', outfit: '#1a1a22', pattern: 'triangles', patC: ['#ffb000', '#ffffff'], acc: 'none', feat: ['sweat'] } },

  // ===================== RARO =====================
  { name: 'Sasuky', anime: 'Naruto', rarity: 2, type: 'aoe', dmg: 24, spd: 1.0, range: 175,
    atk: { k: 'chain', jumps: 3, color: '#7dd3ff', name: 'Lâmina Relâmpago' },
    ult: { k: 'storm', name: 'Kirin: Trovão do Céu!', every: 7, n: 8, mult: 3, color: '#bfe9ff' },
    look: { hair: '#1a1a2e', style: 3, eye: '#e01b2a', eyeStyle: 'tomoe', outfit: '#e8e8f0', outfit2: '#6a3aa8', acc: 'rope', accC: '#7a4ac8', feat: [] } },
  { name: 'Bakugon', anime: 'My Hero Academia', rarity: 2, type: 'aoe', dmg: 22, spd: 1.1, range: 150,
    atk: { k: 'ground', fx: 'explosion', radius: 62, color: '#ff9b2f', name: 'Explosão' },
    ult: { k: 'nova', name: 'Impacto Obus!', every: 6, mult: 5, radius: 145, fx: 'explosion', color: '#ffcc33' },
    look: { hair: '#f5ecb0', style: 3, eye: '#e01b2a', outfit: '#1a1a1a', outfit2: '#ff8a1a', acc: 'none', feat: ['angry', 'gauntlets'] } },
  { name: 'Kilua', anime: 'Hunter x Hunter', rarity: 2, type: 'melee', dmg: 20, spd: 1.4, range: 145,
    atk: { k: 'multi', n: 2, fx: 'claw', color: '#9fd8ff', name: 'Garras de Assassino' },
    ult: { k: 'storm', name: 'Velocidade Divina!', every: 6, n: 10, mult: 2, color: '#7dd3ff' },
    look: { hair: '#f4f4ff', style: 3, eye: '#4aa3ff', outfit: '#eef0ff', outfit2: '#3a3a6a', acc: 'none', feat: ['sparks'] } },
  { name: 'Mikaza', anime: 'Attack on Titan', rarity: 2, type: 'melee', dmg: 17, spd: 1.1, range: 135,
    atk: { k: 'barrage', n: 2, fx: 'slash', bossBonus: 1.6, color: '#d0d8e0', name: 'Lâminas Duplas' },
    ult: { k: 'wave', name: 'Corte Giratório na Nuca!', every: 6, mult: 6, width: 50, color: '#e8f4ff' },
    look: { hair: '#15151f', style: 6, eye: '#3a3a4a', outfit: '#8a6a4a', outfit2: '#e8e0d0', acc: 'scarf', accC: '#c4182c', feat: ['straps'] } },

  // ===================== ÉPICO =====================
  { name: 'Itachy', anime: 'Naruto', rarity: 3, type: 'proj', dmg: 45, spd: 1.0, range: 195,
    atk: { k: 'proj', shape: 'fire', explode: 45, burn: 1.2, color: '#3a0a3a', name: 'Bola de Fogo' },
    ult: { k: 'burnall', name: 'Chamas Negras Eternas!', every: 6, mult: 4, color: '#1a001a' },
    look: { hair: '#111118', style: 1, eye: '#e01b2a', eyeStyle: 'tomoe', outfit: '#15151f', pattern: 'clouds', patC: ['#d01b2a', '#ffffff'], acc: 'plate', accC: '#3a3a4a', feat: ['lines', 'ponytail'] } },
  { name: 'Edo Alquimista', anime: 'Fullmetal Alchemist', rarity: 3, type: 'aoe', dmg: 48, spd: 0.8, range: 175,
    atk: { k: 'spikes', n: 5, color: '#c9b49a', name: 'Transmutação' },
    ult: { k: 'nova', name: 'Muralha de Lanças!', every: 6, mult: 4, radius: 150, fx: 'spikes', color: '#d9c7a8' },
    look: { hair: '#ffd23d', style: 1, eye: '#ffb000', outfit: '#c4182c', outfit2: '#1a1a1a', acc: 'none', feat: ['ahoge', 'automail', 'braid'] } },
  { name: 'Todorokki', anime: 'My Hero Academia', rarity: 3, type: 'aoe', dmg: 50, spd: 1.0, range: 175,
    atk: { k: 'ground', fx: 'ice', radius: 66, slow: 1, alt: { fx: 'fire', burn: 0.8, color: '#ff5a1a' }, color: '#9fe3ff', name: 'Gelo e Fogo' },
    ult: { k: 'freezeall', name: 'Geleira Colossal!', every: 6, mult: 3, dur: 2.5, color: '#9fe3ff' },
    look: { hair: 'split', style: 6, eye: '#4aa3ff', eye2: '#3a3a4a', outfit: '#1a2a4a', outfit2: '#e8e8f0', acc: 'none', feat: ['burnscar'] } },
  { name: 'Gon Pedra', anime: 'Hunter x Hunter', rarity: 3, type: 'melee', dmg: 140, spd: 0.5, range: 115,
    atk: { k: 'melee', fx: 'punch', big: true, splash: 45, color: '#ffd23d', name: 'Soco Carregado' },
    ult: { k: 'smash', name: 'Jajanken: PEDRA!', every: 5, mult: 10, color: '#ffe14a' },
    look: { hair: '#15201a', style: 0, eye: '#6b4a2b', outfit: '#3a8a3a', outfit2: '#1a1a1a', acc: 'none', feat: ['tallhair'] } },

  // ===================== LENDÁRIO =====================
  { name: 'Luffo', anime: 'One Piece', rarity: 4, type: 'melee', dmg: 55, spd: 1.0, range: 195,
    atk: { k: 'barrage', n: 4, fx: 'fist', color: '#ffcfa8', name: 'Metralhadora de Borracha' },
    ult: { k: 'nova', name: 'Punho do Gigante!', every: 6, mult: 9, radius: 125, fx: 'fist', color: '#ff3d3d' },
    look: { hair: '#15151a', style: 4, eye: '#1d1226', outfit: '#e8323a', outfit2: '#2a5ab8', acc: 'strawhat', accC: '#f0d27a', feat: ['scarunder'] }, evoLook: { 2: { hair: '#f4f4ff', outfit: '#f4f4ff' } } },
  { name: 'Ichigu', anime: 'Bleach', rarity: 4, type: 'proj', dmg: 180, spd: 1.1, range: 185,
    atk: { k: 'wave', width: 44, color: '#8fd0ff', name: 'Corte de Lua' },
    ult: { k: 'wave', name: 'Getsuga Tenshou!', every: 5, mult: 5, width: 115, color: '#2a0010' },
    look: { hair: '#ff8a1a', style: 0, eye: '#6b4a2b', outfit: '#121218', outfit2: '#e8e8e8', acc: 'none', feat: ['scowl', 'bigsword'] }, evoLook: { 2: { eye: '#ffd23d', feat: ['scowl', 'bigsword', 'mask'] } } },
  { name: 'Jotaru', anime: 'JoJo', rarity: 4, type: 'melee', dmg: 55, spd: 1.2, range: 125,
    atk: { k: 'barrage', n: 5, fx: 'fist', shout: 'ORA!', color: '#b88bff', name: 'Rajada ORA ORA' },
    ult: { k: 'timestop', name: 'O tempo parou!', every: 9, dur: 3, color: '#ffe14a' },
    look: { hair: '#111118', style: 4, eye: '#2ad0c0', outfit: '#1a1a3a', outfit2: '#ffd23d', acc: 'cap', accC: '#1a1a3a', feat: ['chain', 'stand'] } },
  { name: 'Levii', anime: 'Attack on Titan', rarity: 4, type: 'melee', dmg: 150, spd: 1.3, range: 145,
    atk: { k: 'multi', n: 3, fx: 'slash', bossBonus: 1.5, color: '#e8f4ff', name: 'Golpe Relâmpago' },
    ult: { k: 'tornado', name: 'Rodopio Ackerman!', every: 6, mult: 2, dur: 2.6, color: '#c8e8ff' },
    look: { hair: '#111118', style: 6, eye: '#5a5a6a', outfit: '#f0f0f0', outfit2: '#6a4a2a', acc: 'cape', accC: '#2f6b3a', feat: ['cravat', 'straps', 'tired'] } },

  // ===================== MÍTICO =====================
  { name: 'Gokku', anime: 'Dragon Ball', rarity: 5, type: 'proj', dmg: 650, spd: 1.0, range: 235,
    atk: { k: 'beam', width: 32, color: '#5ec8ff', name: 'Onda Kamehame' },
    ult: { k: 'spirit', name: 'Genki Dama!', every: 6, mult: 15, radius: 175, color: '#9fe3ff' },
    look: { hair: '#111118', style: 3, eye: '#1d1226', outfit: '#ff7a1a', outfit2: '#1e3a8a', acc: 'none', feat: ['wristbands'] }, evoLook: { 1: { hair: '#ffe14a', eye: '#2ad0c0' }, 2: { hair: '#ffe14a', eye: '#2ad0c0', feat: ['wristbands', 'sparks'] } } },
  { name: 'Gojou', anime: 'Jujutsu Kaisen', rarity: 5, type: 'proj', dmg: 700, spd: 1.0, range: 245, passive: 'infinity',
    atk: { k: 'proj', shape: 'orb', pierce: true, big: true, color: '#a855ff', name: 'Vazio: Roxo' },
    ult: { k: 'domain', name: 'Expansão de Domínio: Vazio Infinito!', every: 7, dur: 3.5, dps: 2.5, radius: 270, freeze: true, color: '#3a6bff' },
    look: { hair: '#f4f4ff', style: 0, eye: '#5ee7ff', outfit: '#15151f', outfit2: '#15151f', acc: 'none', feat: ['blindfold', 'collar'] }, evoLook: { 2: { feat: ['collar'] } } },
  { name: 'Saitamo', anime: 'One Punch Man', rarity: 5, type: 'melee', dmg: 3000, spd: 0.4, range: 125,
    atk: { k: 'melee', fx: 'punch', big: true, execute: true, color: '#ffd23d', name: 'Soco Normal' },
    ult: { k: 'nova', name: 'Soco Sério!', every: 5, mult: 6, radius: 1200, fx: 'fist', color: '#ffffff' },
    look: { hair: '#000000', style: 5, eye: '#1d1226', eyeStyle: 'derp', outfit: '#ffd23d', outfit2: '#c4182c', acc: 'cape', accC: '#ffffff', feat: ['gloves'] } },
  { name: 'Sukunã', anime: 'Jujutsu Kaisen', rarity: 5, type: 'aoe', dmg: 320, spd: 1.5, range: 215,
    atk: { k: 'multi', n: 4, fx: 'cleave', color: '#ff3355', name: 'Desmantelar' },
    ult: { k: 'domain', name: 'Santuário Malevolente!', every: 6, dur: 3.5, dps: 4, radius: 300, slashes: true, color: '#8a0011' },
    look: { hair: '#ffb3c8', style: 0, eye: '#e01b2a', outfit: '#f0ece0', outfit2: '#2a2a2a', acc: 'none', feat: ['tattoo', 'foureyes'] } }
];
G.UNITS.forEach((u, i) => { u.id = i; });

/* Traços */
G.TRAITS = [
  { id: 'afiado',   name: 'Afiado',        rarity: 0, chance: 30,   desc: '+10% dano',                         dmg: 0.10 },
  { id: 'agil',     name: 'Ágil',          rarity: 0, chance: 25,   desc: '+10% velocidade',                   spd: 0.10 },
  { id: 'visao',    name: 'Visão Aguçada', rarity: 1, chance: 15,   desc: '+15% alcance',                      range: 0.15 },
  { id: 'forte',    name: 'Forte',         rarity: 1, chance: 12,   desc: '+25% dano',                         dmg: 0.25 },
  { id: 'veloz',    name: 'Veloz',         rarity: 2, chance: 8,    desc: '+30% velocidade',                   spd: 0.30 },
  { id: 'critico',  name: 'Crítico',       rarity: 2, chance: 5,    desc: '20% de chance de crítico x2,5',     crit: 0.20, critMult: 2.5 },
  { id: 'ganancia', name: 'Ganancioso',    rarity: 3, chance: 3,    desc: '+30% ouro nos abates, +10% dano',   gold: 0.3, dmg: 0.10 },
  { id: 'destrui',  name: 'Destruidor',    rarity: 3, chance: 1.5,  desc: '+50% dano, +10% alcance',           dmg: 0.50, range: 0.10 },
  { id: 'celeste',  name: 'Celestial',     rarity: 4, chance: 0.45, desc: '+80% dano, +20% vel., +15% alcance', dmg: 0.8, spd: 0.2, range: 0.15 },
  { id: 'singular', name: 'Singularidade', rarity: 5, chance: 0.05, desc: '+150% dano, +35% vel., 20% crítico x2,5', dmg: 1.5, spd: 0.35, crit: 0.20, critMult: 2.5 }
];
G.TRAIT_COST = { roll: 1, protect: 3 };   // fragmentos para sortear traço
G.TRAIT_BY_ID = {};
G.TRAITS.forEach(t => { G.TRAIT_BY_ID[t.id] = t; });

/* Zonas inspiradas em fases de animes — a última é um castelo sombrio */
G.ZONES = [
  { name: 'Vila Ninja da Folha', anime: 'Naruto', icon: '🍃', unlock: 0,
    enemy: { name: 'Ninja Renegado', kind: 'ninja', color: '#5a5a7a' },
    fast:  { name: 'Ninja Mensageiro', kind: 'ninja', color: '#7a4a9a' },
    boss:  { name: 'Serpente Sannin', kind: 'ninja', color: '#e8e0f0', accent: '#7a3aa8' },
    skill: 'summon', ambient: 'leaves' },
  { name: 'Arquipélago Pirata', anime: 'One Piece', icon: '🏴‍☠️', unlock: 4000,
    enemy: { name: 'Marinheiro Recruta', kind: 'marine', color: '#f0f4ff' },
    fast:  { name: 'Pirata Saqueador', kind: 'marine', color: '#c4182c' },
    boss:  { name: 'Almirante Magma', kind: 'marine', color: '#ff5a1a', accent: '#8a1a0a' },
    skill: 'stun', ambient: 'bubbles' },
  { name: 'Torneio no Planeta Verde', anime: 'Dragon Ball', icon: '🐉', unlock: 50000,
    enemy: { name: 'Brotinho Alienígena', kind: 'alien', color: '#6fd36f' },
    fast:  { name: 'Soldado de Elite', kind: 'alien', color: '#c86bff' },
    boss:  { name: 'Imperador Gélido', kind: 'alien', color: '#f4f0ff', accent: '#a855ff' },
    skill: 'heal', ambient: 'ki' },
  { name: 'Muralha dos Titãs', anime: 'Attack on Titan', icon: '🧱', unlock: 600000,
    enemy: { name: 'Titã Puro', kind: 'titan', color: '#e8b89a' },
    fast:  { name: 'Titã Anormal', kind: 'titan', color: '#d49a80' },
    boss:  { name: 'Titã Colossal', kind: 'titan', color: '#c8463a', accent: '#ffe0c8' },
    skill: 'stun', ambient: 'steam' },
  { name: 'Distrito Amaldiçoado', anime: 'Jujutsu Kaisen', icon: '🌃', unlock: 7e6,
    enemy: { name: 'Maldição Menor', kind: 'curse', color: '#6a7a5a' },
    fast:  { name: 'Maldição Veloz', kind: 'curse', color: '#8a5aa8' },
    boss:  { name: 'Rei das Maldições', kind: 'curse', color: '#3a0a1a', accent: '#ff3355' },
    skill: 'summon', ambient: 'neon' },
  { name: 'Castelo Infinito', anime: 'Demon Slayer', icon: '🏯', unlock: 8e7,
    enemy: { name: 'Oni Faminto', kind: 'oni', color: '#8a3a5a' },
    fast:  { name: 'Oni da Lua Inferior', kind: 'oni', color: '#3a4a8a' },
    boss:  { name: 'Lorde dos Demônios', kind: 'oni', color: '#1a0a14', accent: '#ff2a55' },
    skill: 'all', ambient: 'embers' }
];

G.FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";   // fonte do sistema (sem baixar nada)
G.SKILL_NAMES = { summon: 'Invocação!', heal: 'Regeneração!', dash: 'Investida!', stun: 'Atordoar!' };

/* Árvore de melhorias (compradas com ouro). Cada galho começa numa raiz;
   os nós de baixo só abrem quando o nó de cima chega ao nível pedido (req). */
/* Personagem secreto: 1 por ilha. Chance por rolagem (a sorte ajuda pela raiz) e força em relação a um Mítico */
G.SECRET = { chance: 1 / 2500, power: 2.2 };
/* O Secreto é uma categoria própria, na cor preta */
G.SECRET_RAR = { id: 6, name: 'Secreto', color: '#0b0b10', dark: '#000000', light: '#ffffff' };
G.rarOf = d => d && d.secret ? G.SECRET_RAR : G.RARITIES[d.rarity];

/* Quanto cada melhoria dá POR NÍVEL (ganhos pequenos; o custo cresce rápido) */
G.UPG_EFF = {
  click: 4, clickGrowth: 1.10,   // dano do clique = (5 + 4×nível) × 1,10^nível
  power: 0.04, range: 0.025, crit: 0.015, discount: 0.04, bounty: 0.04, afk: 0.025, essence: 0.07,
  gold: 1.13,                    // Ouro por Inimigo: ×1,13 por nível
  luck: 0.08                     // +8% de sorte por nível
};
/* Melhorar personagem no mapa (níveis 0 a 5) */
G.FIELD = { dmg: 0.20, range: 0.03, spd: 0.03, costBase: 2.5, costGrowth: 2.0 };

G.UPG_BRANCHES = [
  { id: 'atk',  icon: '⚔️', name: 'Combate',  color: '#ff5f6d' },
  { id: 'camp', icon: '🏯', name: 'Campo',    color: '#7df9ff' },
  { id: 'luck', icon: '🍀', name: 'Fortuna',  color: '#4dff88' }
];
G.UPGRADES = [
  { id: 'click',   br: 'atk',  icon: '👆', name: 'Dano do Clique',    base: 25,   mult: 1.6,  max: 40, desc: 'Mais dano ao tocar nos inimigos.' },
  { id: 'power',   br: 'atk',  icon: '💪', name: 'Treino Pesado',     base: 500,  mult: 2.0,  max: 20, req: ['click', 5],  desc: '+4% de dano para todos os personagens.' },
  { id: 'range',   br: 'atk',  icon: '🎯', name: 'Olhar de Águia',    base: 4000, mult: 2.4,  max: 10, req: ['power', 4],  desc: '+2,5% de alcance para todos.' },
  { id: 'crit',    br: 'atk',  icon: '💥', name: 'Golpe Certeiro',    base: 15000, mult: 2.6, max: 10, req: ['range', 3],  desc: '+1,5% de chance de crítico (x2) para todos.' },
  { id: 'slots',   br: 'camp', icon: '🧩', name: 'Espaços no Caminho', base: 200, mult: 3.3,  max: 7,  desc: '+1 espaço no caminho e +1 vaga na equipe (máx. 10).' },
  { id: 'discount', br: 'camp', icon: '🏷️', name: 'Treinador',        base: 800,  mult: 2.2,  max: 10, req: ['slots', 1],  desc: '−4% no custo de melhorar personagens no mapa.' },
  { id: 'bounty',  br: 'camp', icon: '🪙', name: 'Recompensa',        base: 3000, mult: 2.3,  max: 10, req: ['discount', 3], desc: '+4% de ouro.' },
  { id: 'afk',     br: 'camp', icon: '🌙', name: 'Turno da Noite',    base: 8000, mult: 2.4,  max: 10, req: ['bounty', 3], desc: '+2,5% de rendimento AFK (limite de 10 h).' },
  { id: 'gold',    br: 'luck', icon: '💰', name: 'Ouro por Inimigo',  base: 50,   mult: 1.7,  max: 25, desc: '×1,13 de ouro por nível.' },
  { id: 'luck',    br: 'luck', icon: '🍀', name: 'Sorte',             base: 300,  mult: 1.9,  max: 30, req: ['gold', 2],   desc: '+8% de Sorte (mais chance de raridades altas).' },
  { id: 'speed',   br: 'luck', icon: '⚡', name: 'Velocidade de Rolagem', base: 150, mult: 2.4, max: 10, req: ['luck', 2], desc: 'Rolagem e rolagem automática mais rápidas.' },
  { id: 'essence', br: 'luck', icon: '✨', name: 'Alquimista',        base: 5000, mult: 2.3,  max: 10, req: ['speed', 3],  desc: '+7% de essência ao vender.' }
];
G.UPG_BY_ID = {}; G.UPGRADES.forEach(u => { G.UPG_BY_ID[u.id] = u; });
G.AUTO_ROLL_COST = 400;

G.QUEST_POOL = [
  // missões diárias dão só bônus temporários (2x) — nada permanente
  { id: 'roll50',   text: 'Role 50 vezes',               stat: 'rolls',   target: 50,  reward: { buff: 'luck', min: 15 } },
  { id: 'roll150',  text: 'Role 150 vezes',              stat: 'rolls',   target: 150, reward: { buff: 'luck', min: 30 } },
  { id: 'boss2',    text: 'Derrote 2 chefões',           stat: 'bosses',  target: 2,   reward: { buff: 'shards', min: 20 } },
  { id: 'kill300',  text: 'Derrote 300 inimigos',        stat: 'kills',   target: 300, reward: { buff: 'gold', min: 20 } },
  { id: 'kill1000', text: 'Derrote 1.000 inimigos',      stat: 'kills',   target: 1000, reward: { buff: 'gold', min: 40 } },
  { id: 'click200', text: 'Toque 200 vezes em inimigos', stat: 'clicks',  target: 200, reward: { buff: 'xp', min: 20 } },
  { id: 'ults20',   text: 'Use 20 ataques especiais',    stat: 'ults',    target: 20,  reward: { buff: 'xp', min: 30 } },
  { id: 'fury3',    text: 'Use a Fúria 3 vezes',         stat: 'furies',  target: 3,   reward: { buff: 'gold', min: 15 } },
  { id: 'evolve1',  text: 'Evolua 1 unidade',            stat: 'evolves', target: 1,   reward: { buff: 'xp', min: 20 } },
  { id: 'trait3',   text: 'Role 3 traços',               stat: 'traits',  target: 3,   reward: { buff: 'luck', min: 20 } }
];
/* Bônus temporários (todos 2x) */
G.BUFFS = {
  luck:   { icon: '🍀', name: 'Sorte x2',       color: '#4dff88' },
  gold:   { icon: '💰', name: 'Ouro x2',        color: '#ffd23d' },
  xp:     { icon: '⭐', name: 'XP x2',          color: '#7df9ff' },
  shards: { icon: '💎', name: 'Fragmentos x2',  color: '#c8a0ff' }
};

/* Códigos de recompensa (documentados no README) */
G.ADMIN_CODE = 'ADM';   // código de administrador: libera tudo (ver G.Game.adminAll)
G.CODES = {
  BEMVINDO:    { desc: 'Ouro equivalente a 10 rolagens', goldRolls: 10 },
  SORTUDO:     { desc: 'Impulso de Sorte x2 por 10 minutos', boost: 10 },
  FRAGMENTOS:  { desc: '5 Fragmentos de Traço', shards: 5 },
  ROLAGRATIS:  { desc: '5 rolagens grátis', freeRolls: 5 },
  DEFESAANIME: { desc: 'Ouro de 25 rolagens + 3 fragmentos + 3 rolagens grátis', goldRolls: 25, shards: 3, freeRolls: 3 },
  PLUSULTRA:   { desc: 'Impulso de Sorte x2 por 15 minutos + 2 fragmentos', boost: 15, shards: 2 }
};

/* =========================================================
   Progressão gradual
   ========================================================= */
/* 3.1 Nível de Conta: nunca reseta */
G.ACC = {
  xpBase: 100, xpGrowth: 1.15,          // XP do próximo nível = round(xpBase * xpGrowth^(nível-1))
  maxLvl: 50,                           // teto: não dá para passar do nível 50
  dmgPerLvl: 0.005, goldPerLvl: 0.005,  // +0,5% de dano e de ouro por nível (no máximo +24,5%)
  xp: { kill: 1, boss: 50, wave: 10, roll: 2, discover: 25, quest: 150 }  // kill/boss/wave × (fase+1); discover × (raridade+1)
};
/* Recursos liberados pelo nível da conta */
G.UNLOCKS = {
  autoSell: { lvl: 3,  name: '💰 Venda automática' },
  speed2:   { lvl: 5,  name: '⏩ Velocidade x2' },
  target:   { lvl: 8,  name: '🎯 Prioridade de mira' },
  speed3:   { lvl: 12, name: '⏩ Velocidade x3' },
  quest4:   { lvl: 15, name: '📜 4ª missão diária' },
  skipEpic: { lvl: 20, name: '⏭ Pular animação de Épicos e acima' },
  challenge:  { lvl: 4,  name: '🗓️ Desafio diário' },
  furyFreeze: { lvl: 10, name: '❄ Fúria Gélida (congela todos por 4 s)' },
  raid:       { lvl: 10, name: '🐉 Chefão semanal' },
  hard:       { lvl: 18, name: '🔥 Modo Difícil' },
  nightmare:  { lvl: 30, name: '💀 Modo Pesadelo' }
};
/* 3.5 Marcos de fase (pagos uma vez por fase, nunca resetam) */
G.MILESTONES = {
  5:  { freeRolls: 3 },
  10: { shards: 2 },
  15: { freeRolls: 5 },
  20: { shards: 5, xpZone: 500 }      // xpZone × (fase+1)
};
G.INFINITE_MILESTONE = { every: 10, shards: 1, xpZone: 200, maxWave: 50 }; // só até a onda 50: nada infinito
G.GOLD_GROWTH = { normal: 1.07, infinite: 1.10 };   // crescimento do ouro por onda (até a 20 / depois da 20)
G.GOLD_UPG_SOFTCAP = { lvl: 50, mult: 1.05 };       // Ouro por Inimigo: depois do nível 50 cada nível dá 1,05x

/* Dificuldades de cada fase */
G.DIFFS = [
  { id: 0, name: 'Normal',   icon: '🟢', hp: 1,   gold: 1,  shards: 1, spd: 1,    mods: 0,    xp: 1, stars: 1, color: '#4dff88' },
  { id: 1, name: 'Difícil',  icon: '🔥', hp: 10,  gold: 5,  shards: 2, spd: 1.1,  mods: 0.06, xp: 2, stars: 3, color: '#ff9b2f', unlock: 'hard' },
  { id: 2, name: 'Pesadelo', icon: '💀', hp: 120, gold: 30, shards: 4, spd: 1.2,  mods: 0.12, xp: 4, stars: 9, color: '#ff3d5a', unlock: 'nightmare' }
];

/* Ataques dos inimigos (atrapalham as unidades) */
G.ENEMY_ATK = {
  ninja:  { kind: 'kunai', stun: 0.5, color: '#c8d0dc', name: 'Kunai' },
  marine: { kind: 'shot',  stun: 0.4, color: '#ffe68a', name: 'Mosquete' },
  alien:  { kind: 'ki',    stun: 0.6, color: '#ffe14a', name: 'Rajada de Ki' },
  titan:  { kind: 'stomp', stun: 0.8, radius: 110, color: '#e8b89a', name: 'Pisão' },
  curse:  { kind: 'spit',  slow: 2.5, color: '#7ad36f', name: 'Cuspe Amaldiçoado' },
  oni:    { kind: 'claw',  stun: 0.5, color: '#ff3355', name: 'Garra' }
};

/* Conquistas: get(state) devolve o progresso atual */
(function () {
  const st = k => s => s.stats[k] || 0;
  const disc = s => Object.keys(s.discovered).length;
  const ownR = r => s => s.units.some(u => G.UNITS[u.defId].rarity >= r) || Object.keys(s.discovered).some(id => G.UNITS[id] && G.UNITS[id].rarity >= r) ? 1 : 0;
  const zc = (d, z) => s => { const arr = s.diff === d ? s.zoneCleared : ((s.diffData || {})[d] || {}).zoneCleared; return arr && arr[z] ? 1 : 0; };
  const isl = (s, d) => { const arr = s.diff === d ? s.zoneCleared : ((s.diffData || {})[d] || {}).zoneCleared; return arr ? arr.filter(Boolean).length : 0; };
  const anyD = d => s => { const arr = s.diff === d ? s.zoneCleared : ((s.diffData || {})[d] || {}).zoneCleared; return arr && arr.some(Boolean) ? 1 : 0; };
  G.ACHIEVEMENTS = [
    { id: 'k100',   name: 'Primeiro Sangue',       desc: 'Derrote 100 inimigos',      get: st('kills'),   n: 100,    rw: { shards: 1 } },
    { id: 'k1k',    name: 'Caçador',               desc: 'Derrote 1.000 inimigos',    get: st('kills'),   n: 1000,   rw: { shards: 2, freeRolls: 3 } },
    { id: 'k10k',   name: 'Exterminador',          desc: 'Derrote 10.000 inimigos',   get: st('kills'),   n: 10000,  rw: { shards: 5, freeRolls: 5 } },
    { id: 'k100k',  name: 'Lenda Viva',            desc: 'Derrote 100.000 inimigos',  get: st('kills'),   n: 100000, rw: { shards: 15, buff: 'gold', min: 30 } },
    { id: 'r50',    name: 'Viciado em Gacha',      desc: 'Role 50 vezes',             get: st('rolls'),   n: 50,     rw: { freeRolls: 3 } },
    { id: 'r500',   name: 'Rolador Profissional',  desc: 'Role 500 vezes',            get: st('rolls'),   n: 500,    rw: { shards: 5 } },
    { id: 'r5k',    name: 'Mestre da Sorte',       desc: 'Role 5.000 vezes',          get: st('rolls'),   n: 5000,   rw: { buff: 'luck', min: 30, shards: 10 } },
    { id: 'b5',     name: 'Matador de Chefões',    desc: 'Derrote 5 chefões',         get: st('bosses'),  n: 5,      rw: { shards: 3 } },
    { id: 'b50',    name: 'Pesadelo dos Vilões',   desc: 'Derrote 50 chefões',        get: st('bosses'),  n: 50,     rw: { shards: 10 } },
    { id: 'b250',   name: 'Fim dos Tempos',        desc: 'Derrote 250 chefões',       get: st('bosses'),  n: 250,    rw: { shards: 25 } },
    { id: 'c10',    name: 'Colecionador',          desc: 'Descubra 10 personagens',   get: disc,          n: 10,     rw: { freeRolls: 5 } },
    { id: 'c40',    name: 'Otaku',                 desc: 'Descubra 40 personagens',   get: disc,          n: 40,     rw: { shards: 5 } },
    { id: 'c80',    name: 'Enciclopédia Anime',    desc: 'Descubra 80 personagens',   get: disc,          n: 80,     rw: { shards: 12 } },
    { id: 'c112',   name: 'Completou o Índice!',   desc: 'Descubra todos os personagens', get: disc,      n: 136,    rw: { shards: 40, buff: 'luck', min: 60 } },
    { id: 'leg',    name: 'Brilho Dourado',        desc: 'Consiga um Lendário',       get: ownR(4),       n: 1,      rw: { shards: 5 } },
    { id: 'myth',   name: 'Milagre',               desc: 'Consiga um Mítico',         get: ownR(5),       n: 1,      rw: { shards: 10 } },
    { id: 'shiny',  name: 'Que Brilho!',           desc: 'Consiga um Brilhante',      get: s => s.units.some(u => u.shiny) ? 1 : 0, n: 1, rw: { shards: 3 } },
    { id: 'e1',     name: 'Despertar',             desc: 'Evolua 1 personagem',       get: st('evolves'), n: 1,      rw: { shards: 2 } },
    { id: 'e25',    name: 'Ascensão em Massa',     desc: 'Evolua 25 personagens',     get: st('evolves'), n: 25,     rw: { shards: 10 } },
    { id: 'u100',   name: 'Golpe Especial!',       desc: 'Use 100 especiais',         get: st('ults'),    n: 100,    rw: { shards: 2 } },
    { id: 'u2k',    name: 'Plus Ultra',            desc: 'Use 2.000 especiais',       get: st('ults'),    n: 2000,   rw: { shards: 10 } },
    { id: 'f10',    name: 'Fúria do Mestre',       desc: 'Use a Fúria 10 vezes',      get: st('furies'),  n: 10,     rw: { shards: 3 } },
    { id: 'i1',     name: 'Primeira Ilha',          desc: 'Conclua 1 ilha',            get: s => isl(s, 0), n: 1,  rw: { shards: 3 } },
    { id: 'i4',     name: 'Navegador',              desc: 'Conclua 4 ilhas',           get: s => isl(s, 0), n: 4,  rw: { shards: 6 } },
    { id: 'i8',     name: 'Explorador',             desc: 'Conclua 8 ilhas',           get: s => isl(s, 0), n: 8,  rw: { shards: 10, buff: 'luck', min: 30 } },
    { id: 'i12',    name: 'Conquistador',           desc: 'Conclua 12 ilhas',          get: s => isl(s, 0), n: 12, rw: { shards: 15 } },
    { id: 'i16',    name: 'Senhor do Multiverso',   desc: 'Conclua as 16 ilhas',       get: s => isl(s, 0), n: 16, rw: { shards: 30, buff: 'gold', min: 120 } },
    { id: 'hard1',  name: 'Sem Medo',              desc: 'Conclua uma fase no Difícil', get: anyD(1),     n: 1,      rw: { shards: 10 } },
    { id: 'hard6',  name: 'Veterano',              desc: 'Conclua 6 ilhas no Difícil', get: s => isl(s, 1), n: 6,      rw: { shards: 25 } },
    { id: 'night1', name: 'Sobrevivente',          desc: 'Conclua uma fase no Pesadelo', get: anyD(2),    n: 1,      rw: { shards: 25 } },
    { id: 'night6', name: 'Deus da Defesa',        desc: 'Conclua 6 ilhas no Pesadelo', get: s => isl(s, 2), n: 6,      rw: { shards: 80, buff: 'gold', min: 120 } },
    { id: 'lv10',   name: 'Aprendiz',              desc: 'Conta nível 10',            get: s => s.acc.lvl, n: 10,   rw: { shards: 5 } },
    { id: 'lv25',   name: 'Mestre',                desc: 'Conta nível 25',            get: s => s.acc.lvl, n: 25,   rw: { shards: 15 } },
    { id: 'lv50',   name: 'Grão-Mestre',           desc: 'Conta nível 50',            get: s => s.acc.lvl, n: 50,   rw: { shards: 40 } },
    { id: 'ul60',   name: 'Treinamento Completo',  desc: 'Leve um personagem ao nível 60', get: s => Math.max(0, ...s.units.map(u => u.lvl || 1)), n: 60, rw: { shards: 20 } },
    { id: 'p1',     name: 'Renascido',             desc: 'Faça 1 Prestígio',          get: s => s.prestige, n: 1,    rw: { shards: 10 } },
    { id: 'p5',     name: 'Ciclo Eterno',          desc: 'Faça 5 Prestígios',         get: s => s.prestige, n: 5,    rw: { shards: 30 } }
  ];
})();

/* 3.2 Renascimento com Estrelas (substitui o Prestígio) */
G.REBIRTH = {
  zoneBase: 2,       // pontos = Σ melhorOndaDaRodada[z] × 2^z (16 ilhas)
  divisor: 20,       // estrelas = floor(2 × sqrt(pontos / 20))
  minStars: 3,       // só libera com ganho de pelo menos 3 estrelas
  passiveGold: 0.05  // +5% de ouro passivo por renascimento
};
G.STAR_SHOP = [
  { id: 'dano',      icon: '⚔️', name: 'Força Lendária', desc: '+10% de dano',                                   max: 40, cost: n => 2 + n,     val: 0.10 },
  { id: 'ouro',      icon: '💰', name: 'Tesouro',        desc: '+12% de ouro',                                   max: 20, cost: n => 2 + n,     val: 0.12 },
  { id: 'sorte',     icon: '🍀', name: 'Bênção',         desc: '+4% de sorte',                                   max: 20, cost: n => 3 + n,     val: 0.04 },
  { id: 'atalho',    icon: '🗺️', name: 'Atalho',         desc: 'Renasce com mais uma fase já aberta',            max: 4,  cost: n => 5 * (n + 1), val: 1 },
  { id: 'piedade',   icon: '🎯', name: 'Destino',        desc: 'Piedade do Épico −10 rolagens (100 → 50)',       max: 5,  cost: n => 4 + 2 * n, val: 10 },
  { id: 'fragmento', icon: '💎', name: 'Caçador',        desc: '+1 fragmento por chefão',                         max: 5,  cost: n => 3 + 2 * n, val: 1 },
  { id: 'offline',   icon: '🌙', name: 'Vigília',        desc: '+5% de rendimento AFK (limite fixo de 10 h)',   max: 4,  cost: n => 3 + 2 * n, val: 1 },
  { id: 'campo',     icon: '🛡️', name: 'Veterano',       desc: '−5% no custo de melhorar no mapa',               max: 5,  cost: n => 4 + 2 * n, val: 0.05 },
  { id: 'essencia',  icon: '✨', name: 'Alquimia',       desc: '+15% de essência',                                max: 8,  cost: n => 3 + n,     val: 0.15 },
  { id: 'clique',    icon: '👊', name: 'Mão Pesada',     desc: '+30% de dano de clique e de Fúria',              max: 20, cost: n => 2 + n,     val: 0.3 }
];

/* 3.3 Essência */
G.ESSENCE = {
  sell: [1, 3, 10, 40, 200, 1000],       // por raridade ao vender
  evoMult: [1, 3, 9],
  shinyMult: 3,
  copy: [20, 60, 200, 800, 4000, 20000], // custo de cada cópia que falta na evolução × (evo+1)
  summonMult: 5                           // invocar um personagem descoberto = 5 × custo de cópia
};

/* 3.4 Índice com recompensas */
G.INDEX_BONUS = {
  perUnit: 0,       // sem bônus permanente por personagem
  anime: 0.10,      // ilha completa no Índice: +10% de dano só para as unidades daquela ilha (limitado)
  rarity: [
    { freeRolls: 10, text: '10 rolagens grátis' },
    { shards: 5, text: '5 fragmentos' },
    { shards: 8, buff: 'luck', min: 30, text: '8 fragmentos + Sorte x2 por 30 min' },
    { shards: 10, buff: 'gold', min: 60, text: '10 fragmentos + Ouro x2 por 1 h' },
    { shards: 15, buff: 'xp', min: 60, text: '15 fragmentos + XP x2 por 1 h' },
    { shards: 25, frame: true, text: '25 fragmentos e moldura arco-íris' }
  ]
};

/* 4.1 Sinergia de anime: bônus de dano por quantidade do mesmo anime no mapa */
G.SYNERGY = { 2: 0.10, 3: 0.20, 4: 0.30 };
/* 5.2 Segunda piedade */
G.PITY_LEG = 500;

/* 5.7 Piedade de traço: a cada 20 tentativas sem Épico+, o próximo é garantido */
G.TRAIT_PITY = 20;
/* 5.8 Roda da sorte diária */
G.WHEEL = [
  { text: '🎲 3 rolagens', freeRolls: 3, w: 25, color: '#3d8bff' },
  { text: '💎 2 fragmentos', shards: 2, w: 20, color: '#b05cff' },
  { text: '✨ 50 essência', essence: 50, w: 20, color: '#e8c8ff' },
  { text: '🍀 Sorte x2 10min', boost: 10, w: 15, color: '#3fd174' },
  { text: '💰 10 rolagens de ouro', goldRolls: 10, w: 15, color: '#ffc23d' },
  { text: '💎 6 fragmentos', shards: 6, w: 4, color: '#ff5fa8' },
  { text: '🎲 15 rolagens', freeRolls: 15, w: 1, color: '#ff3d5a' }
];
/* 6.2 Login de 7 dias (reinicia se faltar um dia); dia 7 = Épico garantido */
G.LOGIN = [
  { text: '🎲 3 rolagens grátis', freeRolls: 3 },
  { text: '💎 2 fragmentos', shards: 2 },
  { text: '✨ 100 essência', essence: 100 },
  { text: '🎲 5 rolagens grátis', freeRolls: 5 },
  { text: '🍀 Sorte x2 por 20 min', boost: 20 },
  { text: '💎 5 fragmentos', shards: 5 },
  { text: '🟣 Épico garantido', epic: 1 }
];

/* 6.1 XP extra de cada conquista */
G.ACH_XP = 200;

/* 4.10 Desafio diário */
G.CHALLENGE_RULES = [
  { id: 'commons', text: 'Só unidades Comuns atacam' },
  { id: 'fast',    text: 'Inimigos 2x mais rápidos' },
  { id: 'noclick', text: 'Sem clique' }
];
G.CHALLENGE_WAVES = 10;
/* 4.11 Chefão semanal */
G.RAID_TIME = 120;
/* 4.12 Fúria */
G.FURY_PER_KILL = 1.5;

/* Ataques inimigos: a partir de qual onda, alcance, tempo de aviso; aviso do poder do chefão */
G.ENEMY_ATK_FROM = 3;
G.ENEMY_ATK_RANGE = 160;
G.ENEMY_WIND = 0.5;
G.BOSS_WARN = 1.0;

/* =========================================================
   Ilhas: crescimento de poder, vida dos inimigos e economia
   ========================================================= */
G.ISLAND = {
  rarityDps: [6, 13, 28, 60, 130, 280], // DPS base de cada raridade na ilha 1 (antes de evoluir/traços)
  unitGrowth: 4.0,    // personagens de cada ilha nova são 4x mais fortes
  hpBase: 30,         // vida do inimigo na onda 1 da ilha 1
  hpGrowth: 4.9,      // vida cresce 4,9x por ilha (um pouco mais que as unidades: força rolar nas ilhas novas)
  hpWave: 1.13,       // vida cresce 13% por onda
  goldGrowth: 6,      // ouro, custo de rolagem e de abrir ilha crescem 6x por ilha
  rollBase: 40,       // custo de uma rolagem na ilha 1
  unlockBase: 2500,   // custo para abrir a ilha 2 (depois x6 por ilha)
  bossFirstOnly: true // fragmentos de chefão só na primeira vitória de cada chefão (por rodada e dificuldade)
};
G.ENEMY_ATK.robot = { kind: 'ki', stun: 0.5, color: '#ff3d3d', name: 'Laser' };
G.ENEMY_ATK.devil = { kind: 'spit', slow: 2.5, color: '#c86bff', name: 'Maldição' };
G.ENEMY_ATK.beast = { kind: 'claw', stun: 0.5, color: '#ffb34d', name: 'Investida' };
G.ENEMY_ATK.hollow = { kind: 'ki', stun: 0.7, color: '#ff3d5a', name: 'Cero' };
/* Renascimentos destravam recursos */
G.REB_UNLOCKS = {
  x10:    { reb: 1, name: '🎲 Rolar x10' },
  auto:   { reb: 2, name: '🤖 Rolagem automática' },
  speed3: { reb: 3, name: '⏩ Velocidade x3' }
};

/* =========================================================
   Partida: equipe (1 vaga por espaço liberado)
   ========================================================= */
G.TEAM_SIZE = 10;   // máximo; a equipe tem 1 vaga por espaço liberado no caminho (3 a 10)

/* =========================================================
   Variantes (estilos únicos) e eventos de transformação
   Um evento começa a cada 45 min e dura 15 min. Durante o evento:
   - rolagens têm 10% de chance de sair com a variante do evento
   - dá para transformar um personagem que você já tem (custa fragmentos)
   ========================================================= */
G.VARIANTS = {
  diamond: { name: 'Diamante',   icon: '💎', color: '#9fe8ff', dmg: 0.25, desc: '+25% de dano' },
  gold:    { name: 'Dourado',    icon: '👑', color: '#ffd23d', dmg: 0.20, gold: 0.25, desc: '+20% de dano e +25% de ouro nos abates' },
  shadow:  { name: 'Sombrio',    icon: '🌑', color: '#8a3ad8', dmg: 0.30, desc: '+30% de dano' },
  inferno: { name: 'Infernal',   icon: '🔥', color: '#ff5a1a', dmg: 0.25, burn: 0.3, desc: '+25% de dano e queima os inimigos' },
  frost:   { name: 'Glacial',    icon: '❄️', color: '#bfe9ff', dmg: 0.20, slow: true, desc: '+20% de dano e deixa os inimigos lentos' },
  cosmic:  { name: 'Cósmico',    icon: '🌌', color: '#5a7aff', dmg: 0.35, desc: '+35% de dano' },
  rainbow: { name: 'Arco-íris',  icon: '🌈', color: '#ff5cf0', dmg: 0.30, desc: '+30% de dano' },
  sakura:  { name: 'Sakura',     icon: '🌸', color: '#ff9cc8', dmg: 0.20, spd: 0.15, desc: '+20% de dano e +15% de velocidade' }
};
G.EVENT = {
  period: 45 * 60000,      // um evento novo a cada 45 minutos
  duration: 15 * 60000,    // cada evento dura 15 minutos
  rollChance: 0.10,        // chance de a rolagem sair com a variante do evento
  transformCost: [1, 2, 3, 5, 8, 12] // fragmentos para transformar, por raridade
};
