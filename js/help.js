/* =========================================================
   Ajuda ao passar o mouse: para cada recurso e botão importante,
   explica O QUE É, COMO CONSEGUIR e COMO USAR.
   ========================================================= */
window.G = window.G || {};

G.HELP = {
  gold: { icon: '💰', t: 'Ouro', what: 'A moeda do jogo. É uma só, a mesma em todas as ilhas.',
    get: 'Derrotando inimigos, concluindo ondas, com personagens de ouro (💰), vendendo personagens (devolve o preço da rolagem) e enquanto você está fora (AFK, até 10 h).',
    use: 'Rolar personagens, melhorar personagens no mapa (⬆), comprar na Árvore de Melhorias e abrir ilhas novas.',
    now: () => 'Rolar agora custa 💰 ' + G.fmt(G.Game.rollCost()) + '.' },
  shards: { icon: '💎', t: 'Fragmentos de Traço', what: 'Servem para dar um bônus permanente (traço) a um personagem.',
    get: 'Na 1ª vitória contra cada chefão, missões diárias, conquistas, subindo o nível da conta e na recompensa diária.',
    use: 'Em 🎒 Unidades, abra um personagem e toque em 🧬 Traço: sortear custa 💎' + 1 + ' (protegido 💎3). Durante eventos, também transformam personagens em variantes.' },
  ess: { icon: '✨', t: 'Essência', what: 'Material para evoluir e invocar personagens.',
    get: 'Vendendo personagens (raridades altas dão mais) e pela venda automática.',
    use: 'Completa a 🌟 Evolução quando faltam cópias, e no 📖 Índice invoca um personagem que você já descobriu.' },
  stars: { icon: '⭐', t: 'Estrelas', what: 'Pontos permanentes que ficam com você para sempre.',
    get: 'Renascendo (botão 🌅 Renascer). Quanto mais longe você chegou nas ilhas, mais estrelas ganha.',
    use: 'Na Loja de Estrelas (dentro do 🌅 Renascer): mais dano, ouro, sorte, piedade menor e outros bônus permanentes.' },
  free: { icon: '🎲', t: 'Rolagens grátis', what: 'Rolagens que não gastam ouro.',
    get: 'Subindo o nível da conta, na recompensa diária, em conquistas e com códigos (aba 📜 Missões).',
    use: 'São usadas sozinhas, antes do ouro, sempre que você toca em ROLAR.' },
  reb: { icon: '🌅', t: 'Renascer', what: 'Recomeça na ilha 1 trocando o progresso das ilhas por ⭐ estrelas. Você perde só o ouro; personagens, melhorias e o resto ficam.',
    get: 'Fica disponível (o botão brilha) quando renascer vale pelo menos 3 ⭐. Algumas ilhas só abrem depois de renascer.',
    use: 'Toque aqui para ver quantas estrelas ganha, o que perde e mantém, e a Loja de Estrelas.',
    now: () => G.Progress.canRebirth() ? 'Agora vale +' + G.Progress.rebirthGain() + ' ⭐.' : 'Agora vale ' + G.Progress.rebirthGain() + ' ⭐ (precisa de 3).' },
  acc: { icon: '⭐', t: 'Nível da conta', what: 'Seu nível como jogador (até 50).',
    get: 'Ganhe XP rolando, derrotando inimigos, vencendo ondas e descobrindo personagens novos.',
    use: 'Cada nível dá +0,5% de dano e de ouro e alguns liberam recursos: venda automática, velocidade x2 e x3, mira, desafios e as dificuldades Difícil e Pesadelo. Toque para ver tudo.',
    now: () => { const a = G.state.acc; return a.lvl >= G.ACC.maxLvl ? 'Nível máximo!' : 'Faltam ' + G.fmt(G.Progress.xpNeed(a.lvl) - a.xp) + ' XP para o nível ' + (a.lvl + 1) + '.'; } },
  help: { icon: '❓', t: 'Como jogar', what: 'A explicação do jogo, passo a passo.', get: 'Sempre disponível.', use: 'Toque para rever as regras quando quiser.' },
  buffs: { icon: '🍀', t: 'Bônus 2x', what: 'Bônus temporários que dobram ouro, XP, sorte ou fragmentos.',
    get: 'Completando missões diárias (aba 📜 Missões) e em algumas recompensas.', use: 'Funcionam sozinhos enquanto o tempo não acaba. O tempo de cada um aparece aqui.' },
  pause: { icon: '⏸', t: 'Pausar', what: 'Para a batalha.', get: 'Sempre disponível.', use: 'Toque (ou aperte P) para pausar e de novo para continuar.' },
  speed: { icon: '⏩', t: 'Velocidade', what: 'Acelera a batalha.', get: 'x2 libera no nível 5 da conta e x3 no nível 12 ou com 3 renascimentos.', use: 'Toque para alternar entre x1, x2 e x3.' },
  repeat: { icon: '🔁', t: 'Repetir onda', what: 'Fica jogando a mesma onda sem avançar.', get: 'Sempre disponível.', use: 'Bom para juntar ouro quando a próxima onda está difícil. Toque para ligar ou desligar.' },
  call: { icon: '⏭', t: 'Chamar onda', what: 'Traz a próxima onda antes do tempo.', get: 'Fica ativo entre uma onda e outra.', use: 'Chamar cedo dá ouro extra. Atalho: tecla N.' },
  full: { icon: '⛶', t: 'Tela cheia', what: 'Mostra o mapa da batalha em tela cheia.', get: 'Sempre disponível.', use: 'Toque para entrar ou sair da tela cheia.' },
  topdps: { icon: '⚡', t: 'Escalar Top DPS', what: 'Monta a equipe e posiciona sozinho.', get: 'Sempre disponível.',
    use: 'Um clique escolhe no inventário os personagens de maior DPS, coloca no caminho, troca o mais fraco e melhora quem mais causa dano (usa no máximo metade do seu ouro). Não fica ligado: clique de novo quando quiser.' },
  fury: { icon: '🔥', t: 'Fúria', what: 'Um golpe forte que acerta todos os inimigos na tela.',
    get: 'A barra enche quando você toca nos inimigos e quando seus personagens causam dano.', use: 'Quando chegar em 100%, toque aqui (ou aperte F) para soltar.' },
  editTeam: { icon: '✏️', t: 'Editar equipe', what: 'Leva para a tela 🎒 Unidades.', get: 'Sempre disponível.',
    use: 'Lá você escolhe quem vai para a batalha com ➕ Equipe (1 vaga por espaço liberado no caminho) ou toca em ⚡ Maiores DPS.' },
  roll: { icon: '🎲', t: 'Rolar', what: 'Sorteia 1 personagem do banner da ilha escolhida.', get: 'Usa rolagens grátis primeiro e depois ouro.',
    use: 'O personagem vai para o inventário e entra na equipe se houver vaga. Troque de banner com as setas ◀ ▶. Atalho: barra de espaço ou R.',
    now: () => 'Custa 💰 ' + G.fmt(G.Game.rollCost()) + ' neste banner.' },
  roll10: { icon: '🎲', t: 'Rolar x10', what: '10 rolagens de uma vez pelo preço de 9, com pelo menos 1 Raro garantido.', get: 'Libera com 1 renascimento.', use: 'Toque para rolar 10 vezes.' },
  auto: { icon: '🤖', t: 'Rolagem automática', what: 'Rola sozinho sem parar.', get: 'Libera com 2 renascimentos e é comprada na aba ⬆️ Melhorias.',
    use: 'Toque para ligar. Ela só para quando você tocar de novo; sem ouro ou com o inventário cheio, espera e continua.' },
  hist: { icon: '📜', t: 'Histórico', what: 'As últimas 50 rolagens.', get: 'Sempre disponível.', use: 'Toque para ver o que saiu.' },
  'tab-map': { icon: '🗺️', t: 'Mapa', what: 'As 16 ilhas, suas estrelas e o renascimento.', get: 'Sempre disponível.', use: 'Toque em ⚔️ Jogar ou 🎲 Rolar numa ilha, e abra ilhas novas.' },
  'tab-battle': { icon: '⚔️', t: 'Batalha', what: 'Onde os inimigos atacam.', get: 'Sempre disponível.', use: 'Coloque sua equipe nos espaços + e toque nos inimigos para ajudar.' },
  'tab-roll': { icon: '🎲', t: 'Rolar', what: 'Banner de personagens de cada ilha.', get: 'Sempre disponível.', use: 'Role, veja a chance de cada personagem e ligue a venda automática.' },
  'tab-inv': { icon: '🎒', t: 'Unidades', what: 'Todos os seus personagens.', get: 'Sempre disponível.', use: 'Monte a equipe, evolua, sorteie traços, trave e venda.' },
  'tab-upg': { icon: '⬆️', t: 'Melhorias', what: 'A árvore de melhorias comprada com ouro.', get: 'Sempre disponível.', use: 'Compre os nós de cima para liberar os de baixo.' },
  'tab-index': { icon: '📖', t: 'Índice', what: 'Todos os personagens do jogo, por ilha.', get: 'Sempre disponível.', use: 'Complete raridades para ganhar recompensas e invoque personagens com essência.' },
  'tab-quests': { icon: '📜', t: 'Missões', what: 'Missões diárias, conquistas e códigos.', get: 'Novas missões todo dia.', use: 'Complete e colete para ganhar bônus 2x. O campo de códigos fica aqui.' },
  'tab-cfg': { icon: '⚙️', t: 'Config', what: 'Som, perfil, salvar e resetar.', get: 'Sempre disponível.', use: 'Ajuste o jogo, exporte ou importe seu progresso.' }
};

/* Liga cada elemento à sua ajuda (sem a dica pequena do navegador, para não repetir) */
G.HELP_TARGETS = {
  '.rchip.gold': 'gold', '.rchip.shard': 'shards', '.rchip.ess': 'ess', '.rchip.star': 'stars', '.rchip.free': 'free',
  '#btnReb': 'reb', '#accBox': 'acc', '#btnHelp': 'help', '#buffBar': 'buffs',
  '#btnPause': 'pause', '#btnSpeed': 'speed', '#btnRepeat': 'repeat', '#btnCall': 'call', '#btnFull': 'full',
  '#btnAutoPlace': 'topdps', '#btnFury': 'fury', '#btnEditTeam': 'editTeam',
  '#rollBtn': 'roll', '#roll10Btn': 'roll10', '#btnAuto': 'auto', '#btnHist': 'hist'
};

G.helpHTML = function (k) {
  const H = G.HELP[k]; if (!H) return '';
  let now = ''; try { now = H.now ? H.now() : ''; } catch (e) { now = ''; }
  return '<div class="hp-head"><span>' + H.icon + '</span><b>' + H.t + '</b></div>' +
    '<p class="hp-what">' + H.what + '</p>' +
    '<div class="hp-row"><i>Como conseguir</i><span>' + H.get + '</span></div>' +
    '<div class="hp-row"><i>Como usar</i><span>' + H.use + '</span></div>' +
    (now ? '<div class="hp-now">' + now + '</div>' : '');
};

G.initHelp = function () {
  Object.keys(G.HELP_TARGETS).forEach(sel => document.querySelectorAll(sel).forEach(el => { el.dataset.help = G.HELP_TARGETS[sel]; el.removeAttribute('title'); }));
  document.querySelectorAll('#nav button').forEach(b => { b.dataset.help = 'tab-' + b.dataset.tab; b.removeAttribute('title'); });
};
