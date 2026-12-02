/* 6.17 Textos do jogo num só lugar (base para traduzir depois, ex.: G.TXT_EN) */
window.G = window.G || {};
G.TXT = {
  tabs: { inv: 'Unidades', upg: 'Melhorias', zones: 'Zonas', index: 'Índice', quests: 'Missões', cfg: 'Config' },
  buttons: { roll: 'ROLAR', free: 'GRÁTIS', call: '⏭ Chamar onda', autoPlace: '⚡ Escalar Top DPS', fullscreen: '⛶' },
  shortcuts: [
    ['Espaço / R', 'rolar'], ['F', 'soltar a Fúria'], ['N', 'chamar a próxima onda'], ['P', 'pausar'], ['Esc', 'cancelar seleção / fechar janela']
  ],
  intro: [
    { t: '🍥 Bem-vindo a Rolagem Anime: Defesa!', art: '🏝️⚔️🎲',
      h: '<p>Inimigos andam pelo <b>tapete vermelho</b> até a sua base. Seu trabalho é <b>parar todos eles</b>.</p><p>Para isso você <b>rola personagens de anime</b>, coloca eles ao lado do caminho e eles atacam sozinhos.</p><p>São <b>16 ilhas</b>, uma para cada anime, cada uma mais difícil que a anterior.</p>' },
    { t: '🎲 Rolagem por ilha', art: '🍃🏴‍☠️🐉🏯',
      h: '<p>Cada ilha tem o <b>seu próprio banner</b>: na ilha de Naruto só saem personagens de Naruto. Troque de banner com as setas ◀ ▶ na caixa de rolagem.</p><p>Raridades: <b style="color:#a3acb7">Comum</b> · <b style="color:#3fd174">Incomum</b> · <b style="color:#3d8bff">Raro</b> · <b style="color:#b05cff">Épico</b> · <b style="color:#ffc23d">Lendário</b> · <b style="color:#ff3d5a">Mítico</b>.</p><p><b>Piedade:</b> cada ilha garante um Épico a cada 100 rolagens e um Lendário a cada 500.</p>' },
    { t: '⚔️ Na batalha', art: '👆🔥⭐',
      h: '<p>Monte sua <b>equipe</b>: 1 personagem por espaço liberado no caminho (começa com 3). Na batalha, toque numa carta da equipe e depois num espaço <b>+</b> do mapa. Colocar é grátis; <b>melhorar no mapa custa 💰 ouro</b>.</p><p>Com pressa? Clique em <b>⚡ Escalar Top DPS</b>: seus personagens mais fortes entram em campo e sobem de nível (usa até metade do seu ouro). Cada <b>Melhorar</b> muda o visual dele no mapa.</p><p><b>Toque nos inimigos</b> para dar dano extra e encher a <b>🔥 Fúria</b>. Quando a barrinha embaixo de um personagem enche, ele solta o <b>ESPECIAL</b>.</p><p>A cada 10 ondas vem um <b>CHEFÃO</b>. Vença a onda 20 para ganhar até <b>3 estrelas</b> e liberar a próxima ilha no <b>🗺️ Mapa</b>.</p>' },
    { t: '💪 Ficando mais forte', art: '🌟✨⬆️',
      h: '<p><b>O poder depende da ilha:</b> personagens de ilhas mais avançadas são muito mais fortes. Um Mítico da 1ª ilha não carrega o jogo todo, então role nas ilhas novas!</p><p>🌟 <b>Evolua</b> juntando 3 iguais (ou com ✨ essência) · 🧬 <b>Traços</b> (com 💎) dão bônus fixos de dano, velocidade, alcance ou crítico · 🌳 <b>Árvore de Melhorias</b> com ouro · 🎨 <b>Eventos</b> transformam personagens em variantes (Diamante, Sombra...) · ⬆ <b>Melhore no mapa</b> tocando no personagem posicionado.</p>' },
    { t: '🌅 Renascimento e missões', art: '🌅⭐📜',
      h: '<p>Algumas ilhas só abrem depois de <b>renascer</b>. Renascer zera só o ouro e volta para a ilha 1, mas dá ⭐ <b>Estrelas</b> para melhorias permanentes, e você <b>mantém seus personagens</b>.</p><p>📜 <b>Missões diárias</b> dão bônus temporários: <b>2x Ouro, 2x XP, 2x Sorte ou 2x Fragmentos</b>. Os bônus ativos aparecem embaixo dos recursos, lá em cima.</p><p>⭐ O nível de conta vai até <b>50</b>.</p>' },
    { t: '💡 Dicas rápidas', art: '🧠✨',
      h: '<ul><li>🛡️ <b>Blindados</b> resistem a dano físico e 🔮 <b>Barreiras</b> a energia: misture o time.</li><li>🔗 2 ou mais do <b>mesmo anime</b> no mapa ganham bônus de dano.</li><li>💚 <b>Suportes</b> fortalecem quem está perto · 💰 <b>Unidades de ouro</b> rendem a cada onda.</li><li>Teclas: <b>Espaço</b> rola, <b>F</b> Fúria, <b>N</b> chama onda, <b>P</b> pausa.</li><li>Dúvidas? Toque em <b>❓ Como jogar</b> no topo a qualquer hora.</li></ul>' }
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
