/* 6.17 Textos do jogo num só lugar (base para traduzir depois, ex.: G.TXT_EN) */
window.G = window.G || {};
G.TXT = {
  tabs: { inv: 'Unidades', upg: 'Melhorias', zones: 'Zonas', index: 'Índice', quests: 'Missões', cfg: 'Config' },
  buttons: { roll: 'ROLAR', free: 'GRÁTIS', call: '⏭ Chamar onda', autoPlace: '⚡ Auto-posicionar', fullscreen: '⛶' },
  shortcuts: [
    ['Espaço / R', 'rolar'], ['F', 'soltar a Fúria'], ['N', 'chamar a próxima onda'], ['P', 'pausar'], ['Esc', 'cancelar seleção / fechar janela']
  ],
  hints: {
    evolve: ['🌟 Evolução', 'Você tem uma unidade que pode <b>evoluir</b>! Junte 3 iguais (ou complete com ✨ essência) e toque em <b>Evoluir</b> no detalhe da unidade. Evoluir dá muito mais dano e um visual novo.'],
    trait: ['✨ Traços', 'Você tem 💎 <b>Fragmentos de Traço</b>. Abra uma unidade e toque em <b>Traço</b> para sortear um bônus (dano, velocidade, crítico...). O <b>Traço protegido</b> mantém o atual se o novo for pior.'],
    zone: ['🗺️ Nova fase!', 'Uma fase nova pode ser aberta na aba <b>Zonas</b>. Cada fase rende 10x mais ouro e tem inimigos e chefão próprios.'],
    rebirth: ['🌅 Renascimento', 'Você já pode <b>renascer</b> (aba Zonas). Você volta ao começo, mas ganha ⭐ <b>Estrelas</b> para melhorias permanentes muito fortes na Loja de Estrelas.'],
    support: ['💚 Suportes', 'Unidades de <b>suporte</b> fortalecem aliados dentro do seu alcance (mais dano, velocidade, alcance ou revelam furtivos). Posicione-as no meio do time!'],
    farm: ['💰 Unidades de ouro', 'Unidades de <b>ouro</b> rendem ouro a cada onda concluída. Coloque uma logo no começo da partida para acelerar tudo.']
  }
};
