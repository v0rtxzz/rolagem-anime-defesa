# 🍥 Rolagem Anime: Defesa

Jogo web de **rolar personagens de anime (RNG)** e posicioná-los ao lado do caminho para derrotar ondas de inimigos.
Feito só com **HTML + CSS + JavaScript puro**: não precisa de build, servidor nem instalação.

🎮 **Jogar online:** https://v0rtxzz.github.io/rolagem-anime-defesa/

> Os personagens e fases são **homenagens/paródias** a animes famosos (Naruto, One Piece, Dragon Ball, Attack on Titan, Jujutsu Kaisen, Demon Slayer e outros). Os nomes são alterados no estilo dos jogos de anime do Roblox e toda a arte chibi é desenhada por código. Este é um projeto de fã, sem fins lucrativos e sem relação com os detentores dos direitos.

---

## ▶️ Como abrir

- Online: use o link acima.
- No computador: baixe a pasta e dê dois cliques em **`index.html`**.

**Atalhos:** `Espaço` ou `R` = rolar · `F` = Fúria · `N` = chamar onda · `P` = pausar · `Esc` = cancelar seleção / fechar janela.

---

## 🎮 Como jogar

1. Toque em **ROLAR** (a primeira rolagem é grátis e garante pelo menos um Incomum).
2. Toque no personagem no inventário e depois num espaço **+** ao lado do caminho. No computador você também pode **arrastar**.
3. Cada personagem ataca sozinho com um **golpe próprio do seu anime**. A barrinha embaixo dele enche a cada ataque; quando completa, ele solta o **ESPECIAL**. Nos Épicos, Lendários e Míticos o especial vem com **corte cinematográfico** e câmera lenta.
4. Toque nos inimigos para dar **dano de clique** e fazer **COMBO** (quanto maior o combo, mais forte o toque).
5. Tocar e derrotar inimigos enche a **🔥 Fúria**. Cheia, aperte o botão (ou `F`) para um golpe que atinge todos os inimigos da tela.
6. Às vezes aparece um **💰 Baú Dourado** correndo pelo caminho: ele vale 20x mais ouro.
7. Nas ondas **10 e 20** de cada fase aparece o **CHEFÃO** do anime, que dá **💎 Fragmentos de Traço**.
8. Se 20 inimigos passarem, a defesa é rompida e você recua algumas ondas.

---

## 🏰 Mecânicas inspiradas nos tower defense de sucesso

| Mecânica | Inspiração | Como funciona aqui |
|---|---|---|
| ⬆ **Melhorar unidade em campo** | Bloons TD 6, All Star Tower Defense | Toque no personagem no mapa e pague ouro para subir até o nível 5 (+20% dano, +3% alcance e +3% velocidade por nível; cada nível custa 2x o anterior). Os níveis zeram ao trocar de fase. |
| 🎯 **Prioridade de mira** | Bloons TD 6 | Escolha mirar no Primeiro, Último, Mais forte ou Mais perto. |
| 👊✨ **Dano físico × energia** | Kingdom Rush | 🛡️ Blindados resistem a físico e 🔮 Barreiras resistem a energia: monte um time misto. |
| 👻 **Inimigos especiais** | Bloons TD 6 (camuflados, que se dividem) | Furtivos (só Raros+ enxergam), Curandeiros e Divisores aparecem conforme as ondas avançam. |
| 💚 **Suportes** | All Star Tower Defense | Aumentam dano, velocidade e alcance dos aliados por perto, revelam furtivos e restauram vidas. |
| 💰 **Unidades de ouro** | Anime Adventures | Personagens como Nammi e Bulmah rendem ouro a cada onda concluída. |
| ⏭ **Chamar a onda cedo** | Kingdom Rush | Chame a próxima onda antes da hora para ganhar 60% a mais de bônus (tecla `N`). |
| 🌟 **Banner em destaque** | Jogos de gacha de anime | A cada hora, 3 personagens (Épico, Lendário e Mítico) ficam com chance aumentada. |
| ✨ **Brilhantes** | Anime Adventures | 2% das rolagens saem brilhantes: +15% de dano e brilho especial. |
| 🔗 **Sinergia de anime** | Auto chess / All Star TD | 2 unidades do mesmo anime no mapa: +10% de dano; 3: +20%; 4 ou mais: +30%. As sinergias ativas aparecem acima do mapa. |
| 👀 **Prévia da próxima onda** | Bloons TD 6 | Entre ondas aparece o que vem (🛡️ 🔮 👻 💚 🧬 🐘 tanque, 🦇 voador, ⭐ elite, 👑 chefão), para trocar o time antes. |
| 👑 **Chefão com fases** | Kingdom Rush | Barra com poder e quanto do caminho ele já andou (pisca acima de 75%). Com 50% de vida fica **Furioso** (+30% velocidade, poderes em dobro) e, nas fases avançadas, troca de resistência. |
| 🐘🦇⭐ **Inimigos novos** | Bloons TD 6 | Tanque (3x vida, lento), Voador (ataques corpo a corpo não acertam) e Elite (onda 15+, bloqueia os 3 primeiros golpes). |
| 📊 **Medidor de dano** | Bloons TD 6 | No fim de cada onda mostra quanto cada unidade causou. |
| 💥 **Derrota com resumo** | — | Ao perder: recompensa parcial, quem mais causou dano e uma dica do que faltou. |
| ⏸ **Pausa** | — | Botão ⏸ ou tecla `P`. |
| 🎲 **Rolar x10** | Gacha | 10 rolagens pelo preço de 9, com pelo menos um Raro garantido e resultado em grade. |
| 🎯 **Segunda piedade** | Gacha | Lendário garantido a cada 500 rolagens sem Lendário. |
| 🤖 **Filtros do auto** | Anime Adventures | A rolagem automática pode parar ao sair Lendário+, personagem novo ou brilhante. |
| 🗂️ **Repetidos agrupados** | — | "Narudo x7" no inventário; um toque expande. |
| ⏩ **Velocidade x1/x2/x3** | Bloons TD 6 | Acelere o jogo nas ondas fáceis. |
| 🔥 **Fúria e combos** | Clicker / habilidades do jogador | Toques enchem a Fúria e fazem combo; a Fúria atinge a tela inteira. |

## 📈 Progressão

O jogo tem três ritmos de progresso, para sempre ter algo enchendo:

### ⭐ Nível de Conta (minutos) — nunca reseta
- XP necessário: `100 × 1,18^(nível-1)`.
- Fontes de XP: inimigo 1 × fase · chefão 50 × fase · onda concluída 10 × fase · rolagem 2 · personagem novo 25 × raridade · missão 150.
- Bônus permanente: **+1% de dano e +1% de ouro por nível**.
- Recompensas: 1 rolagem grátis por nível, 2 fragmentos a cada 5 níveis e Sorte x2 por 10 min a cada 10.

| Nível | Desbloqueia |
|---|---|
| 3 | Venda automática |
| 5 | Velocidade x2 |
| 8 | Prioridade de mira |
| 12 | Velocidade x3 |
| 15 | 4ª missão diária |
| 20 | Pular animação de Épicos e acima |
| 4 · 10 | Desafio diário · Chefão semanal e Fúria Gélida |
| 18 · 30 | Modo Difícil · Modo Pesadelo |

### 🏁 Marcos de Fase (pagos uma vez por fase)
| Onda | Recompensa |
|---|---|
| 5 | 3 rolagens grátis |
| 10 | 2 fragmentos |
| 15 | 5 rolagens grátis |
| 20 | 5 fragmentos + 500 XP × fase |
| 30, 40, 50... (modo infinito) | 1 fragmento + 200 XP × fase |

Depois da onda 20 o ouro cresce 1,10x por onda (antes 1,07x), então vale a pena empurrar o recorde.

## 🏝️ As 16 ilhas (rolagem por ilha)

Cada ilha é um anime, com **cenário próprio**, inimigos, chefão e **banner de rolagem próprio**: na ilha de Naruto só saem personagens de Naruto. Escolha o banner com ◀ ▶ na caixa de rolagem. Cada ilha tem sua piedade (Épico a cada 100, Lendário a cada 500).

O **poder de cada personagem depende da raridade e da ilha**: cada ilha nova tem personagens 4x mais fortes, mas os inimigos ficam 4,9x mais resistentes. Um Mítico da 1ª ilha é ótimo lá, mas não carrega o jogo todo. É preciso rolar nas ilhas novas.

| # | Ilha | Anime | Cenário | Renascimentos para abrir |
|---|---|---|---|---|
| 1 | 🍃 Vila da Folha | Naruto | vila com rostos na montanha | 0 |
| 2 | 🏴‍☠️ Arquipélago Pirata | One Piece | mar, ilhas, navios | 0 |
| 3 | 🐉 Planeta Verde | Dragon Ball | grama verde-água, casas-cúpula | 0 |
| 4 | 🏯 Castelo Infinito | Demon Slayer | castelo de madeira, lanternas | 1 |
| 5 | 🦸 Cidade dos Heróis | My Hero Academia | cidade de dia, prédios coloridos | 1 |
| 6 | 🧱 Muralha dos Titãs | Attack on Titan | muralha e casas em ruínas | 2 |
| 7 | 🍀 Reino Clover | Black Clover | campos, torres, moinhos | 2 |
| 8 | 🧚 Magnólia | Fairy Tail | cidade de pedra e a guilda | 3 |
| 9 | 🐜 Floresta das Formigas | Hunter x Hunter | floresta densa | 3 |
| 10 | 🪚 Tóquio Demoníaca | Chainsaw Man | Tóquio à noite, lua vermelha | 4 |
| 11 | 🌙 Hueco Mundo | Bleach | deserto branco, céu negro | 5 |
| 12 | 🐞 Deserto do Cairo | JoJo | pirâmides ao pôr do sol | 6 |
| 13 | 🌃 Distrito Amaldiçoado | Jujutsu Kaisen | Shibuya com neon | 7 |
| 14 | ⚔️ Masmorra Vermelha | Solo Leveling | masmorra, cristais, portal | 8 |
| 15 | 👊 Cidade Z | One Punch Man | cidade destruída | 9 |
| 16 | 🌀 Portal Multiverso | vários | espaço e ilhas flutuantes | 10 |

## 🚫 Sem progresso infinito
- Nível de conta vai até **50**.
- Fragmentos de chefão só na **1ª vitória** de cada chefão por rodada; os marcos do modo infinito param na onda 50.
- **Missões diárias** só dão **bônus temporários de 2x** (Ouro, XP, Sorte ou Fragmentos). Os bônus ativos aparecem embaixo dos recursos, com contagem regressiva.
- Índice e conquistas não dão atributos permanentes que crescem sem fim.
- Melhorias com teto: Ouro por Inimigo (máx. 25), Dano do Clique (máx. 60).
- **Renascimento** destrava recursos: Rolar x10 (1), Rolagem automática (2), Velocidade x3 (3).
- **Rolagem automática** só para quando você clica em ⏹ Parar Auto. Sem ouro ou com o inventário cheio ela espera e volta sozinha.
- **Resetar** (aba Config) apaga tudo: save, backup, configurações e o cache offline.

## 🔥 Dificuldades: Normal, Difícil e Pesadelo
Cada fase pode ser jogada em 3 modos, com progresso de ondas separado. Um modo abre fase por fase: conclua a onda 20 da mesma fase no modo anterior.

| Modo | Conta | Vida dos inimigos | Ouro | Fragmentos e marcos | XP | Estrelas no Renascimento |
|---|---|---|---|---|---|---|
| 🟢 Normal | — | x1 | x1 | x1 | x1 | x1 |
| 🔥 Difícil | Nv 18 | x10 (+10% velocidade, mais modificadores) | x5 | x2 | x2 | x3 |
| 💀 Pesadelo | Nv 30 | x120 (+20% velocidade, ainda mais modificadores) | x30 | x4 | x4 | x9 |

## 🎬 Animações de ataque
- **Unidades**: cada golpe tem preparação, golpe e recuperação, e o boneco vira para o lado do alvo.
  - **Corpo a corpo:** avança até o inimigo com rastro.
  - **Rajadas:** tremem.
  - **Projéteis:** recuam com o disparo.
  - **Raios e energia:** carregam uma bola de energia na mão e dão um coice ao disparar.
  - **Golpes de área e lanças:** pulam e batem no chão levantando poeira.
  - **Especiais:** começam com uma aura de raios crescendo.
- **Inimigos**: andam dando passos, se encolhem ao levar golpe e morrem girando e sumindo. A partir da onda 3 eles **atacam as unidades** (inclinam e mostram **!** antes):

| Fase | Ataque | Efeito na unidade |
|---|---|---|
| Vila Ninja | Kunai | Atordoa 0,5 s |
| Arquipélago | Tiro de mosquete | Atordoa 0,4 s |
| Planeta Verde | Rajada de ki | Atordoa 0,6 s |
| Muralha | Pisão de titã (área) | Atordoa 0,8 s quem estiver perto |
| Distrito | Cuspe amaldiçoado | Ataca 50% mais devagar por 2,5 s |
| Castelo | Garra (investida) | Atordoa 0,5 s |

- **Chefões** mostram um círculo vermelho piscando com **!!** 1 segundo antes de usar o poder.

## 🗓️ Eventos, conquistas e recompensas diárias
- **Desafio diário** (conta nível 4): uma fase com regra especial que troca todo dia (só Comuns atacam, inimigos 2x mais rápidos ou sem clique). Vença 10 ondas para ganhar fragmentos, essência e XP.
- **Chefão semanal** (conta nível 10): um chefão gigante com vida infinita por 2 minutos. A recompensa (1x por semana) depende do dano total, e o recorde fica salvo.
- **Login de 7 dias**: recompensa a cada dia seguido; o dia 7 dá um **Épico garantido**. Se faltar um dia, recomeça.
- **Roda da sorte diária**: um giro grátis por dia (rolagens, fragmentos, essência, impulso).
- **38 conquistas** com fragmentos e XP. As conquistas viram **títulos** para o perfil.
- **Perfil**: nome, título, tempo jogado, maior golpe, melhor onda por fase e personagem favorito.

## 🎲 Rolagem e traços
- Animação padrão mais curta (2 s; Comuns e Incomuns ainda mais rápidos) e sem o efeito "quase!".
- **Histórico** das últimas 50 rolagens (aba Unidades).
- **Traço protegido** (💎2): se o novo for pior, mantém o atual. **Piedade de traço**: a cada 20 tentativas sem Épico+, o próximo é garantido.
- **Brilhantes** dão 3x essência ao vender e têm aura no mapa.
- Inventário com **busca**, **ordenação** (raridade, DPS, recente, nível), selo **⬆ pode evoluir**, **vender repetidos mantendo o melhor** e **desfazer venda** por 5 s. Épicos ou melhores pedem confirmação antes de vender.

## ⚔️ Batalha (extras)
- **Especial manual** (Config): Lendários e Míticos guardam o especial até você tocar neles.
- **Fúria** enche mais rápido (1,5% por abate) e, no nível 10, pode virar **Fúria Gélida** (congela todos por 4 s).
- Trocar uma unidade de lugar no meio da onda a deixa **3 s sem atacar**.
- Contagem regressiva entre ondas e botão para chamar a próxima.

## ⚙️ Técnico e acessibilidade
- Música de fundo gerada por código (um tema por fase) com volume separado de música e efeitos.
- Opção **Reduzir movimento** (e respeita `prefers-reduced-motion`), botões com `aria-label`, zoom liberado, botão de **tela cheia**.
- **Instalável como app** (manifest + ícones) e **funciona offline** (service worker; precisa abrir uma vez online).
- Backup automático do save (se o principal corromper, carrega o anterior) e aviso amigável se acontecer um erro.
- Depuração no console só com `?debug` na URL.
- **Simulador de balanceamento**: `node tools/sim.js 12` simula 12 h de jogo e mostra quando cada fase abre.
- Save na nuvem **não** foi implementado: precisaria de um servidor. Use Exportar/Importar na aba Config.

## 🗺️ Fases (cada uma baseada num anime)

Cada fase tem 20 ondas (chefões nas ondas 10 e 20) e depois continua em **modo infinito**. Concluir a onda 20 libera a compra da próxima.

| # | Fase | Anime | Custo | Inimigos | Chefão (poder) |
|---|---|---|---|---|---|
| 1 | 🍃 Vila Ninja da Folha | Naruto | — | Ninja Renegado, Ninja Mensageiro | Serpente Sannin (invoca lacaios) |
| 2 | 🏴‍☠️ Arquipélago Pirata | One Piece | 4K | Marinheiro Recruta, Pirata Saqueador | Almirante Magma (atordoa unidades) |
| 3 | 🐉 Torneio no Planeta Verde | Dragon Ball | 50K | Brotinho Alienígena, Soldado de Elite | Imperador Gélido (regenera vida) |
| 4 | 🧱 Muralha dos Titãs | Attack on Titan | 600K | Titã Puro, Titã Anormal | Titã Colossal (atordoa com vapor) |
| 5 | 🌃 Distrito Amaldiçoado | Jujutsu Kaisen | 7M | Maldição Menor, Maldição Veloz | Rei das Maldições (invoca maldições) |
| 6 | 🏯 Castelo Infinito | Demon Slayer | 80M | Oni Faminto, Oni da Lua Inferior | Lorde dos Demônios (todos os poderes) |

---

## 🎲 Raridades

| Raridade | Chance base | Cor |
|---|---|---|
| Comum | 60% | Cinza |
| Incomum | 25% | Verde |
| Raro | 10% | Azul |
| Épico | 4% | Roxo |
| Lendário | 0,9% | Dourado |
| Mítico | 0,1% | Vermelho / arco-íris |

- **Sorte** aumenta as chances das raridades altas (as chances atuais aparecem embaixo do botão ROLAR).
- **Piedade:** a 100ª rolagem seguida sem Épico garante um **Épico**.
- **Impulso de Sorte x2:** vem do primeiro chefão (5 min), tem 30% de chance nos chefões seguintes e sai de missões e códigos.

## 🧑‍🎤 Personagens (112) e seus golpes

São **112 personagens de 23 animes**. 💚 = suporte (fortalece aliados) · 💰 = unidade de ouro (rende ouro a cada onda).

| # | Raridade | Personagem | Inspirado em | Ataque | Especial |
|---|---|---|---|---|---|
| 1 | Comum | Narudo | Naruto | Soco Ninja | Multiclones das Sombras! |
| 2 | Comum | Sakurinha | Naruto | Soco Rachador | Soco Sísmico! |
| 3 | Comum | Usoppu | One Piece | Estilingue | Chuva de Estrelas de Fogo! |
| 4 | Comum | Kurilim | Dragon Ball | Disco Destruidor | Disco Destruidor Duplo! |
| 25 | Comum | Rock Ly | Naruto | Furacão da Folha | Lótus Primária! |
| 26 | Comum | Hinatta | Naruto | Punho Gentil | Proteção das 64 Palmas! |
| 27 | Comum | Shikamarru | Naruto | Imitação de Sombra | Possessão de Sombra em Massa! |
| 28 | Comum | Choujii | Naruto | Tanque de Carne | Bola Expansiva! |
| 29 | Comum | Choppah 💚 | One Piece | Chifrada | Ponto de Chifre! |
| 30 | Comum | Yamchá | Dragon Ball | Punho do Lobo | Bola Sokidan! |
| 31 | Comum | Tenshin | Dragon Ball | Kikoho | Kikoho Máximo! |
| 32 | Comum | Inossuke | Demon Slayer | Presas da Fera | Garra Giratória! |
| 33 | Comum | Kanaoh | Demon Slayer | Respiração da Flor | Olho Carmesim! |
| 34 | Comum | Nobarah | Jujutsu Kaisen | Pregos Amaldiçoados | Ressonância! |
| 35 | Comum | Megumy | Jujutsu Kaisen | Cães Divinos | Elefante Máximo! |
| 36 | Comum | Armim 💚 | Attack on Titan | Sinalizador | Explosão Colossal! |
| 37 | Comum | Jeann | Attack on Titan | Lâminas Duplas | Investida de Equipamento 3D! |
| 38 | Comum | Kirishimma | My Hero Academia | Endurecer | Inquebrável! |
| 39 | Comum | Urarakka | My Hero Academia | Gravidade Zero | Chuva de Meteoros! |
| 40 | Comum | Tokoyamy | My Hero Academia | Sombra Negra | Abismo Negro! |
| 41 | Comum | Leório | Hunter x Hunter | Soco Portal | Soco Teletransportado! |
| 42 | Comum | Anyah 💚 | Spy x Family | Peanuts! | Telepatia: Waku Waku! |
| 43 | Comum | Graay | Fairy Tail | Lança de Gelo | Criação de Gelo: Prisão! |
| 5 | Incomum | Zoroh | One Piece | Estilo Três Espadas | Santoryu: Onigiri! |
| 6 | Incomum | Sanjo | One Piece | Chute Flamejante | Perna do Diabo! |
| 7 | Incomum | Tanjirou | Demon Slayer | Respiração da Água | Dança do Deus do Fogo! |
| 8 | Incomum | Zenitsuu | Demon Slayer | Respiração do Trovão | Trovão: Golpe Divino! |
| 44 | Incomum | Kakashy | Naruto | Lâmina Relâmpago | Kamui! |
| 45 | Incomum | Gaarah | Naruto | Shuriken de Areia | Funeral do Deserto! |
| 46 | Incomum | Nejii | Naruto | Rotação Celestial | Oito Trigramas: 64 Palmas! |
| 47 | Incomum | Nammi 💰 | One Piece | Clima-Tact | Tempo de Trovão! |
| 48 | Incomum | Robinn | One Piece | Mil Flores | Clutch! |
| 49 | Incomum | Gohann | Dragon Ball | Masenko | Kamehameha Pai e Filho! |
| 50 | Incomum | Piccollo | Dragon Ball | Makankosappo | Explosão Infernal! |
| 51 | Incomum | Trunkz | Dragon Ball | Corte Veloz | Ataque Ardente! |
| 52 | Incomum | Shinobou | Demon Slayer | Ferrão Venenoso | Dança da Libélula! |
| 53 | Incomum | Guiyu | Demon Slayer | Corte da Superfície | Calmaria Absoluta! |
| 54 | Incomum | Yujii | Jujutsu Kaisen | Punho Divergente | Clarão Negro! |
| 55 | Incomum | Todou | Jujutsu Kaisen | Soco Bruto | Boogie Woogie! |
| 56 | Incomum | Hanjii | Attack on Titan | Lança Relâmpago | Rajada de Lanças! |
| 57 | Incomum | Dekku | My Hero Academia | Smash | Smash Delaware! |
| 58 | Incomum | Denkii | My Hero Academia | Descarga Elétrica | Indiscriminado Shock! |
| 59 | Incomum | Lucyy | Fairy Tail | Chicote Estelar | Urano Metria! |
| 60 | Incomum | Yunno | Black Clover | Lâmina de Vento | Tempestade Celestial! |
| 61 | Incomum | Loide | Spy x Family | Tiro de Precisão | Operação Strix! |
| 9 | Raro | Sasuky | Naruto | Lâmina Relâmpago | Kirin: Trovão do Céu! |
| 10 | Raro | Bakugon | My Hero Academia | Explosão | Impacto Obus! |
| 11 | Raro | Kilua | Hunter x Hunter | Garras de Assassino | Velocidade Divina! |
| 12 | Raro | Mikaza | Attack on Titan | Lâminas Duplas | Corte Giratório na Nuca! |
| 62 | Raro | Aice | One Piece | Punho de Fogo | Imperador das Chamas! |
| 63 | Raro | Lawh | One Piece | ROOM: Amputar | Shambles! |
| 64 | Raro | Vegetta | Dragon Ball | Galick Gun | Final Flash! |
| 65 | Raro | Rengokku | Demon Slayer | Respiração das Chamas | Nona Forma: Purgatório! |
| 66 | Raro | Nezukko | Demon Slayer | Chute Demoníaco | Sangue Explosivo! |
| 67 | Raro | Muichiru | Demon Slayer | Respiração da Névoa | Névoa Obscura! |
| 68 | Raro | Nanamy | Jujutsu Kaisen | Proporção 7:3 | Colapso! |
| 69 | Raro | Hawkz | My Hero Academia | Penas Afiadas | Tempestade de Penas! |
| 70 | Raro | Kurapikka | Hunter x Hunter | Corrente | Corrente do Julgamento! |
| 71 | Raro | Rukya | Bleach | Dança da Lua | Dança da Lua Branca! |
| 72 | Raro | Toushirou | Bleach | Dragão de Gelo | Hyourinmaru! |
| 73 | Raro | Genus | One Punch Man | Incinerar | Canhão Máximo! |
| 74 | Raro | Powa | Chainsaw Man | Martelo de Sangue | Super Martelo! |
| 75 | Raro | Astah | Black Clover | Espada Anti-Magia | Divisor Negro! |
| 76 | Raro | Natsuh | Fairy Tail | Rugido do Dragão de Fogo | Lótus Explosiva! |
| 77 | Raro | Erzah | Fairy Tail | Troca de Armadura | Céu das Mil Espadas! |
| 78 | Raro | Kiritto | Sword Art Online | Lâminas Gêmeas | Starburst Stream! |
| 79 | Raro | Orihimme 💚 | Bleach | Tsubaki | Rejeição Escudo! |
| 80 | Raro | Bulmah 💰 | Dragon Ball | Pistola de Raios | Cápsula de Robôs! |
| 13 | Épico | Itachy | Naruto | Bola de Fogo | Chamas Negras Eternas! |
| 14 | Épico | Edo Alquimista | Fullmetal Alchemist | Transmutação | Muralha de Lanças! |
| 15 | Épico | Todorokki | My Hero Academia | Gelo e Fogo | Geleira Colossal! |
| 16 | Épico | Gon Pedra | Hunter x Hunter | Soco Carregado | Jajanken: PEDRA! |
| 81 | Épico | Minatu | Naruto | Deus do Trovão Voador | Teleporte Relâmpago Amarelo! |
| 82 | Épico | Jiraya 💚 | Naruto | Rasengan Gigante | Modo Sábio: Óleo em Chamas! |
| 83 | Épico | Erwinn 💚 | Attack on Titan | Sinalizador de Comando | Dediquem seus Corações! |
| 84 | Épico | Dezoito | Dragon Ball | Disco de Energia | Rajada Infinita! |
| 85 | Épico | Tengem | Demon Slayer | Respiração do Som | Partitura Completa! |
| 86 | Épico | Gyomê | Demon Slayer | Mangual de Pedra | Chuva de Pedras! |
| 87 | Épico | Yutah | Jujutsu Kaisen | Katana Amaldiçoada | Rika, venha! |
| 88 | Épico | Hissoka | Hunter x Hunter | Cartas Afiadas | Chiclete Elástico! |
| 89 | Épico | Byakuyah | Bleach | Senbonzakura | Senbonzakura Kageyoshi! |
| 90 | Épico | Kempachi | Bleach | Corte Selvagem | Golpe Kendo! |
| 91 | Épico | Giornno | JoJo | MUDA MUDA | Requiem: Volta ao Zero! |
| 92 | Épico | Tatsumakki | One Punch Man | Telecinese | Tornado do Terror! |
| 93 | Épico | Denjy | Chainsaw Man | Motosserra | Rodopio da Motosserra! |
| 94 | Épico | Mobb | Mob Psycho 100 | Poder Psíquico | ???% |
| 95 | Épico | Lightt | Death Note | Caderno da Morte | Escrever Nomes... |
| 17 | Lendário | Luffo | One Piece | Metralhadora de Borracha | Punho do Gigante! |
| 18 | Lendário | Ichigu | Bleach | Corte de Lua | Getsuga Tenshou! |
| 19 | Lendário | Jotaru | JoJo | Rajada ORA ORA | O tempo parou! |
| 20 | Lendário | Levii | Attack on Titan | Golpe Relâmpago | Rodopio Ackerman! |
| 96 | Lendário | Madarah | Naruto | Grande Chama Destruidora | Meteoro Celestial! |
| 97 | Lendário | Paín | Naruto | Shinra Tensei | Chibaku Tensei! |
| 98 | Lendário | Shankz | One Piece | Corte do Imperador | Haki do Rei! |
| 99 | Lendário | Barba-Alva | One Piece | Tremor | Terremoto! |
| 100 | Lendário | Diô | JoJo | Facas Douradas | ZA WARUDO! |
| 101 | Lendário | Brolly | Dragon Ball | Esfera Esmagadora | Meteoro Gigântico! |
| 102 | Lendário | Aizem | Bleach | Kyoka Suigetsu | Hado 90: Caixão Negro! |
| 103 | Lendário | Netteru | Hunter x Hunter | Cem Mãos do Guanyin | Mão Zero! |
| 104 | Lendário | Garouh | One Punch Man | Punho da Água Corrente | Soco Cósmico do Medo! |
| 105 | Lendário | Jinwu | Solo Leveling | Adagas Sombrias | Levantem-se! |
| 106 | Lendário | Megumim | Konosuba | Faísca Mágica | EXPLOSÃO!! |
| 21 | Mítico | Gokku | Dragon Ball | Onda Kamehame | Genki Dama! |
| 22 | Mítico | Gojou | Jujutsu Kaisen | Vazio: Roxo | Expansão de Domínio: Vazio Infinito! |
| 23 | Mítico | Saitamo | One Punch Man | Soco Normal | Soco Sério! |
| 24 | Mítico | Sukunã | Jujutsu Kaisen | Desmantelar | Santuário Malevolente! |
| 107 | Mítico | All Mighty | My Hero Academia | Smash do Texas | United States of Smash! |
| 108 | Mítico | Frierem | Frieren | Zoltraak | Chuva de Zoltraak! |
| 109 | Mítico | Rimurru | Tensei Slime | Lâmina de Água | Predador: Devorar! |
| 110 | Mítico | Muzam | Demon Slayer | Chicotes de Carne | Biomassa Absoluta! |
| 111 | Mítico | Birus | Dragon Ball | Esfera da Destruição | HAKAI! |
| 112 | Mítico | Yamamotto | Bleach | Ryujin Jakka | Zanka no Tachi! |

### 🌟 Evolução
Junte **3 iguais do mesmo nível** (destravados): ★ **Desperto** (dano x2,2) e ★★ **Ascendido** (dano x4,5). O visual muda (aura e, em alguns, transformação: o cabelo do Gokku fica dourado, o Luffo fica branco, o Ichigu ganha máscara e o Gojou tira a venda).

### ✨ Traços
Gaste **1 💎** para rolar um traço numa unidade: Afiado, Ágil, Visão Aguçada, Forte, Veloz, Crítico, Ganancioso, Destruidor, Celestial e Singularidade (do mais comum ao mais raro).

## 🌳 Árvore de Melhorias (ouro)
Ganhos pequenos por nível e custo que cresce rápido (os números ficam em `G.UPG_EFF`, `G.FIELD` e `G.UPGRADES` no `js/data.js`). Ouro por Inimigo: ×1,13 por nível; Sorte: +8% por nível; Treino Pesado +4%. Traços custam 💎1 (protegido 💎3) e vão de +10% a +150% de dano.
Três galhos. O nó de baixo só abre quando o de cima chega ao nível indicado.

| Galho | Nós (em ordem) |
|---|---|
| ⚔️ Combate | Dano do Clique → Treino Pesado (+4% dano, Clique Nv 5) → Olhar de Águia (+2,5% alcance) → Golpe Certeiro (+1,5% crítico) |
| 🏯 Campo | Espaços no Caminho (3 a 10) → Treinador (−4% no custo de melhorar no mapa) → Recompensa (+4% de ouro) → Turno da Noite (+2,5% AFK) |
| 🍀 Fortuna | Ouro por Inimigo → Sorte → Velocidade de Rolagem → Alquimista (+10% essência) |

As melhorias ficam com você mesmo depois de renascer. Rolagem Automática continua sendo comprada à parte (2 renascimentos).

## 🏞️ Cenários
Cada ilha tem um caminho com cara de lugar de verdade: estrada de terra com marcas de roda e pedrinhas (Naruto, Black Clover, Hunter x Hunter, Attack on Titan), calçamento de pedra (Demon Slayer, Fairy Tail, Solo Leveling), asfalto com faixas (My Hero Academia, Chainsaw Man, Jujutsu Kaisen, One Punch Man), areia (One Piece, JoJo, Bleach) e energia (Multiverso). O chão tem textura, as árvores e construções têm sombra, e há luz do sol e vinheta nas bordas (mais escura nas ilhas noturnas).

## 👹 Vilões de cada anime
Cada ilha tem inimigos e chefão com nomes-homenagem aos vilões do anime e poderes do próprio anime. O chefão usa seus poderes em sequência (o próximo aparece na caixa de vida, no canto superior direito do mapa); os inimigos comuns usam com mais frequência o poder típico do anime.

| Ilha | Chefão | Poderes do chefão | Poder dos inimigos |
|---|---|---|---|
| Naruto | Orochimaro | Invocação: Serpentes · Troca de Pele | Névoa Oculta (furtivo) |
| One Piece | Almirante Akainô | Punho do Grande Vulcão · Chuva de Magma | Haki do Armamento (blindado) |
| Dragon Ball | Imperador Friezo | Forma Final (barreira) · Bola da Morte | Barreira de Ki |
| Demon Slayer | Kokushibô | Lua Crescente · Regeneração Demoníaca | Regeneração Oni |
| My Hero Academia | Overhol | Reconstrução (barreira) · Espinhos de Pedra | Pele Reforçada |
| Attack on Titan | Titãs transformados, um por marco: Encouraçado (onda 10), Colossal (onda 20), Bestial e Fêmea (infinito) | Endurecimento · Investida Blindada / Explosão de Vapor · Chuva de Titãs / Arremesso de Pedras / Corrida Implacável · Cristalização | Pele de Titã (inimigos: Titã Puro, Titã Anormal e Titã de 15 Metros, maiores e sem voar) |
| Black Clover | Lucífero | Gravidade Absoluta · Ordem do Rei Diabo | Barreira de Mana |
| Fairy Tail | Mard Gir | Invocar Etherias · Prisão de Espinhos | Magia de Ilusão (se divide) |
| Hunter x Hunter | Neferpitô | Doutor Blythe · Salto Felino | Carapaça que se fecha |
| Chainsaw Man | Demônio da Arma | Rajada de Mil Balas · Massacre | Contrato Demoníaco |
| Bleach | Ulquiorrá | Hierro (barreira) · Cero Oscuras | Hierro |
| JoJo | Karss | Lâminas de Luz · Forma Suprema | Camuflagem Vampírica |
| Jujutsu Kaisen | Mahitô | Transfiguração · Remodelar a Alma | Corpo Distorcido |
| Solo Leveling | Dragão Kamishe | Rugido do Dragão · Mergulho Flamejante | Escamas de Pedra |
| One Punch Man | Lorde Boross | Armadura de Energia · Colapso Estelar | Corpo Monstruoso |
| Multiverso | Devorador de Mundos | todos | Pele do Vazio |

Poderes novos: **Barreira** (o chefão leva só 15% do dano por 3 s, com bolha azul) e **Comando** (inimigos em campo ficam 50% mais rápidos e se curam).

## 🗺️ Telas e equipe (Parte 2)
- Telas separadas: **Mapa**, **Batalha**, **Rolar**, **Unidades**, **Melhorias**, Índice, Missões e Config (barra fixa embaixo no celular).
- **Mapa das ilhas**: trilha com as 16 ilhas, estrelas (1 a 3) de cada fase e botões Jogar/Rolar. Quando a próxima ilha pode ser aberta, aparece o aviso **NOVA ILHA LIBERADA!** com o botão "Abrir e ir agora".
- **Equipe**: 1 vaga por espaço liberado no caminho (começa com 3; cada "Espaços no Caminho" comprado abre mais uma vaga e já põe o próximo maior DPS). Só ela vai para o mapa. Colocar é grátis; **melhorar no mapa custa 💰 ouro** (o ouro é a única moeda). Novos personagens entram na equipe se houver vaga.
- **⚡ Escalar Top DPS** (botão de clique, não fica ligado): escolhe no inventário os personagens de maior DPS para preencher a equipe, coloca os mais fortes no caminho, troca o mais fraco por alguém bem mais forte e melhora quem tem mais DPS usando no máximo metade do seu ouro (o resto fica para rolar). Quem prefere escolher na mão usa **➕ Equipe** em cada card da tela Unidades e depois toca na carta e num espaço **+** na Batalha (tocar perto do espaço já encaixa no mais próximo; tocar num espaço vazio sem escolher ninguém coloca o melhor da equipe que está fora).
- **Trocar de ilha mantém os personagens no mapa com os níveis** que você comprou.
- **➡ Próxima ilha sem ir ao Mapa**: botão em cima do mapa da batalha ("Abrir e ir para..." quando dá para pagar), aviso automático quando você junta o ouro e opção "Ir para..." na janela de vitória. Comprar uma ilha no Mapa já leva direto para a batalha nela.
- **Fase com fim**: vencer a onda 20 dá de 1 a 3 estrelas conforme as vidas perdidas; depois dá para continuar no modo infinito.
- **Visual por nível em campo**: cada "Melhorar" muda o personagem no mapa (círculo no chão, runas girando, aura, partículas e coroa com chamas no MÁX).
- **Traços** têm janela própria (🧬): mostra o que o traço atual dá, o DPS sem e com traço e a tabela de todos os traços com chances.
- **Ficha curta no mapa**: passando o mouse num personagem colocado aparece só o essencial: nível em campo, **DPS atual** (com nível, sinergia e suportes), quanto está causando agora e quanto o próximo "Melhorar" dá de DPS e custa.
- **Ajuda ao passar o mouse** nos recursos (ouro, fragmentos, essência, estrelas, rolagens grátis), no nível, no Renascer, nas abas e nos botões da batalha e da rolagem: um cartão explica o que é, como conseguir e como usar (textos em `js/help.js`).
- **Ficha ao passar o mouse** em qualquer personagem: raridade, ilha, dano, DPS, brilhante, variante, traço e evolução.
- **Eventos de variante** (a cada 45 min, duram 15 min): Diamante, Dourado, Sombra, Inferno, Gelo, Cósmico, Arco-íris e Sakura. Durante o evento, 10% das rolagens saem com a variante e dá para transformar um personagem com 💎.
- **Personagem secreto** (categoria própria, na cor preta, com filtro "Secreto" na tela Unidades): cada ilha tem 1 (Kaguyah, Rogger, Zenô, Yoriichy, All For Onne, Ymirr, Lúcius, Acnológuia, Kurollo, Pochitta, Yhwachh, Padre Puchi, Kenjako, Ashborne, Blasto, Haruhy). Chance de 1 em 2.500 por rolagem (a sorte ajuda), cerca de 2x a força de um Mítico e não conta para completar o Índice.
- **Vender devolve o que você pagou na rolagem**: o preço de 1 rolagem no banner da ilha do personagem (evoluídos ★ valem 3 rolagens e ★★ valem 9), mais ✨ essência.
- **Venda automática** fica na tela Rolar: escolha as raridades; nunca vende novos, brilhantes, variantes ou travados.

## 🌅 Renascimento e ⭐ Loja de Estrelas (dias)
- Fácil de achar: botão **🌅 Renascer** no topo (brilha quando dá para renascer) e cartão no começo do **🗺️ Mapa**. A janela mostra quantas ⭐ você ganha, o que perde, o que mantém e a Loja de Estrelas.
- Pontos da rodada = soma de (melhor onda desta rodada na fase × 3^fase). Estrelas ganhas = `floor(2 × √(pontos / 20))`. Só libera com ganho de 3 ⭐ ou mais.
- Perde: o ouro (volta a 50) e o progresso das ilhas (volta para a ilha 1).
- Mantém: personagens, equipe, fragmentos, essência, todas as melhorias, Nível de Conta, Índice, Auto-roll e estrelas. Cada renascimento dá +10% de ouro passivo.

| Item | Efeito por nível | Custo | Máx |
|---|---|---|---|
| ⚔️ Força Lendária | +10% dano | 2 + nível | 40 |
| 💰 Tesouro | +12% ouro | 2 + nível | 20 |
| 🍀 Bênção | +4% sorte | 3 + nível | 20 |
| 🗺️ Atalho | renasce com mais uma fase aberta | 5 × (nível+1) | 4 |
| 🎯 Destino | piedade −10 (100 → 50) | 4 + 2×nível | 5 |
| 💎 Caçador | +1 fragmento por chefão | 3 + 2×nível | 5 |
| 🌙 Vigília | +5% de rendimento AFK (limite fixo de 10 h) | 3 + 2×nível | 4 |
| 🛡️ Veterano | −5% no custo de melhorar no mapa | 4 + 2×nível | 5 |
| ✨ Alquimia | +15% essência | 3 + nível | 8 |
| 👊 Mão Pesada | +30% dano de clique e de Fúria | 2 + nível | 20 |

## ✨ Essência (horas)
- Vender dá ouro **e essência**: Comum 1, Incomum 3, Raro 10, Épico 40, Lendário 200, Mítico 1000 (x3 no Desperto, x9 no Ascendido, x3 se for brilhante).
- **Evoluir com essência:** cada cópia que falta pode ser trocada por 20 / 60 / 200 / 800 / 4.000 / 20.000 (por raridade) × (evolução+1).
- **Invocar:** na aba Índice, qualquer personagem já descoberto pode ser comprado por 5x o custo de uma cópia.

## 📖 Índice com recompensas
- Cada personagem descoberto dá **+0,5% de dano** permanente (112 = +56%).
- Completar um anime dá **+10% de dano** às unidades daquele anime.

| Raridade completa | Recompensa (coletar uma vez) |
|---|---|
| Comum | 10 rolagens grátis |
| Incomum | 5 fragmentos |
| Raro | 10 fragmentos + Sorte x2 por 30 min |
| Épico | +10% sorte permanente |
| Lendário | +25% dano permanente |
| Mítico | +50% dano e moldura arco-íris |

## 🎁 Códigos (aba Missões)

| Código | Recompensa |
|---|---|
| `BEMVINDO` | Ouro equivalente a 10 rolagens |
| `SORTUDO` | Impulso de Sorte x2 por 10 minutos |
| `FRAGMENTOS` | 5 Fragmentos de Traço |
| `ROLAGRATIS` | 5 rolagens grátis |
| `DEFESAANIME` | Ouro de 25 rolagens + 3 fragmentos + 3 rolagens grátis |
| `PLUSULTRA` | Impulso de Sorte x2 por 15 minutos + 2 fragmentos |

### 🛠️ Código de administrador
`ADM` libera tudo de uma vez (pede confirmação e pode ser usado de novo): todas as ilhas e dificuldades com 3 estrelas, todos os personagens (inclusive os secretos, já ★★), Índice completo, todas as melhorias e a Loja de Estrelas no máximo, nível de conta 50, 10 renascimentos, rolagem automática e muitos recursos. Também aumenta o inventário para 400. Para voltar ao normal, use **Resetar** na Config. O valor do código fica em `G.ADMIN_CODE` (`js/data.js`).

## 📜 Missões diárias
3 missões por dia (rolar, derrotar chefões, usar especiais, usar a Fúria, evoluir...), renovadas à meia-noite.

## 💾 Salvamento
- Automático a cada 10 segundos e ao fechar.
- Exportar/Importar e Resetar (com confirmação) na aba Config.
- Ganho AFK (offline): 25% do ouro/segundo recente, até **10 horas** (limite fixo).

---

## 📁 Estrutura

```
index.html
css/style.css
js/data.js     # raridades, 24 personagens base, traços, fases, melhorias, missões, códigos
js/roster.js   # mais 88 personagens (total 112) com golpes, especiais, suportes e unidades de ouro
js/state.js    # estado padrão, eventos e formatação
js/audio.js    # sons gerados com Web Audio API
js/units.js    # desenho chibi dos personagens em Canvas e atributos
js/screens.js  # telas: mapa, equipe, rolar, unidades, árvore, traços, ficha, eventos
js/save.js     # salvar, carregar, exportar, importar, resetar, ganho offline
js/text.js     # textos da interface (G.TXT), base para tradução
js/progress.js # nível de conta, marcos, renascimento, essência, Índice, conquistas, login e roda
js/battle.js   # núcleo da batalha: mapa, caminho, ondas, desafio diário, chefão semanal e laço
js/enemies.js  # inimigos: dano, resistências, status, chefões e desenho
js/attacks.js  # toques, Fúria, sinergias, mira e golpes básicos das unidades
js/ults.js     # especiais e cortes cinematográficos
js/render.js   # desenho do cenário, efeitos, HUD, prévia de onda e medidor de dano
tools/sim.js   # simulador de balanceamento (node tools/sim.js)
sw.js, manifest.json, icons/  # app instalável e modo offline
js/roll.js     # sorteio, sorte, piedade, animação de cartas e partículas
js/ui.js       # interface, abas, inventário, modais e avisos
js/main.js     # economia, melhorias, zonas, prestígio, missões, códigos, tutorial e laço principal
```
