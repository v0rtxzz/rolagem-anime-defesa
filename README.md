# 🌸 Rolagem Anime: Defesa

Jogo web de **rolar unidades (RNG) estilo anime** e posicioná-las ao lado de um tapete vermelho para derrotar ondas de inimigos.
É feito só com **HTML + CSS + JavaScript puro**: não precisa de build, servidor nem instalação.

> Todos os personagens, nomes e visuais são **originais**. As unidades são desenhadas por código em Canvas, em estilo chibi.

---

## ▶️ Como abrir

1. Baixe/copie a pasta `rolagem-anime-defesa/`.
2. Dê dois cliques em **`index.html`** (abre direto no navegador, via `file://`).
   - Se preferir um servidor local: `python3 -m http.server` dentro da pasta e acesse `http://localhost:8000`.
3. Funciona em computador (mouse, com arrastar e soltar) e em celular (toque).

**Atalhos:** `Espaço` ou `R` = rolar · `Esc` = cancelar seleção.

---

## 🎮 Como jogar

1. Toque em **ROLAR** (a primeira rolagem é grátis e garante pelo menos uma unidade Incomum).
2. Toque numa unidade do inventário e depois num espaço **+** ao lado do tapete. No computador você também pode **arrastar** a unidade até o mapa.
3. As unidades atacam sozinhas. Toque nos inimigos para causar **dano de clique**.
4. Inimigos derrotados dão **OURO**, que serve para rolar, comprar melhorias e desbloquear zonas.
5. Nas ondas **10 e 20** de cada zona aparece um **CHEFÃO** com barra de vida grande e um poder especial. Chefões dão **💎 Fragmentos de Traço**.
6. Se 20 inimigos passarem pela base, a defesa é rompida e você recua algumas ondas.

Um tutorial curto, com setas, guia os primeiros passos.

---

## 🎲 Raridades

| Raridade  | Chance base | Cor              |
|-----------|-------------|------------------|
| Comum     | 60%         | Cinza            |
| Incomum   | 25%         | Verde            |
| Raro      | 10%         | Azul             |
| Épico     | 4%          | Roxo             |
| Lendário  | 0,9%        | Dourado          |
| Mítico    | 0,1%        | Vermelho / arco-íris |

- **Sorte** multiplica as chances de Raro para cima (Incomum recebe a raiz quadrada do bônus). As chances atuais aparecem embaixo do botão ROLAR.
- **Piedade:** após 99 rolagens seguidas sem Épico (ou melhor), a 100ª é um **Épico garantido**.
- **Impulso de Sorte x2** temporário: vem do primeiro chefão derrotado (5 min), tem 30% de chance em cada chefão seguinte (3 min) e também sai de missões e códigos.

## 🧑‍🎤 Unidades (24 originais)

Tipos de ataque: ⚔️ **Corpo a corpo** (alcance curto, golpe instantâneo) · 🏹 **Projétil** (longo alcance) · 💥 **Área** (atinge todos perto do alvo).

| Raridade | Unidade | Tipo | Dano | Vel. (ataques/s) | Alcance |
|---|---|---|---|---|---|
| Comum | Kenta Brasa | Corpo a corpo | 5 | 1,0 | 95 |
| Comum | Mirai Folha | Projétil | 4 | 1,2 | 170 |
| Comum | Tobi Pedrinha | Corpo a corpo | 7 | 0,7 | 90 |
| Comum | Yuki Garoa | Área | 3 | 0,8 | 140 |
| Incomum | Haru Vendaval | Projétil | 11 | 1,3 | 180 |
| Incomum | Rin Lâmina-Jade | Corpo a corpo | 15 | 1,1 | 100 |
| Incomum | Sora Faísca | Área | 8 | 0,9 | 150 |
| Incomum | Daiki Punho-Rocha | Corpo a corpo | 18 | 0,8 | 95 |
| Raro | Aoi Maré Azul | Projétil | 28 | 1,2 | 200 |
| Raro | Ryuuga Trovão | Corpo a corpo | 36 | 1,2 | 105 |
| Raro | Kaori Névoa | Área | 22 | 1,0 | 160 |
| Raro | Shin Arqueiro Lunar | Projétil | 34 | 1,0 | 240 |
| Épico | Akane Chama Violeta | Área | 55 | 1,1 | 165 |
| Épico | Zeno Sombra-Veloz | Corpo a corpo | 80 | 1,6 | 110 |
| Épico | Lumi Estelar | Projétil | 75 | 1,3 | 220 |
| Épico | Gouki Martelo Rúnico | Área | 70 | 0,8 | 140 |
| Lendário | Hikari Imperatriz Solar | Projétil | 220 | 1,4 | 240 |
| Lendário | Raijin-ko Tempestade | Área | 180 | 1,2 | 180 |
| Lendário | Kuro Ronin do Eclipse | Corpo a corpo | 300 | 1,5 | 115 |
| Lendário | Sakura Dragoa Celeste | Área | 200 | 1,3 | 190 |
| Mítico | Ourobo Devorador de Estrelas | Área | 700 | 1,3 | 210 |
| Mítico | Aurora Deusa do Prisma | Projétil | 800 | 1,6 | 260 |
| Mítico | Shinra Lâmina Infinita | Corpo a corpo | 1100 | 2,0 | 120 |
| Mítico | Nyx Rainha do Vazio | Área | 750 | 1,4 | 220 |

### 🌟 Evolução
Junte **3 unidades iguais do mesmo nível** (destravadas) para evoluir:
- ★ **Desperto:** dano x2,5, ganha aura.
- ★★ **Ascendido:** dano x6, aura flamejante, +alcance e +velocidade.

O botão **Evoluir tudo** faz todas as evoluções possíveis de uma vez.

### ✨ Traços
Gaste **1 💎 Fragmento de Traço** para rolar um traço aleatório numa unidade (substitui o anterior):

| Traço | Raridade | Chance | Efeito |
|---|---|---|---|
| Afiado | Comum | 30% | +10% dano |
| Ágil | Comum | 25% | +10% velocidade |
| Visão Aguçada | Incomum | 15% | +15% alcance |
| Forte | Incomum | 12% | +25% dano |
| Veloz | Raro | 8% | +30% velocidade |
| Crítico | Raro | 5% | 20% de chance de crítico x2,5 |
| Ganancioso | Épico | 3% | +50% ouro nos abates, +15% dano |
| Destruidor | Épico | 1,5% | +60% dano, +10% alcance |
| Celestial | Lendário | 0,45% | +100% dano, +25% vel., +20% alcance |
| Singularidade | Mítico | 0,05% | +200% dano, +50% vel., 25% crítico x3 |

---

## 🗺️ Zonas

Cada zona tem 20 ondas (chefões nas ondas 10 e 20) e depois continua em **modo infinito**. Concluir a onda 20 libera a compra da próxima zona.

| # | Zona | Custo | Inimigos | Chefão (poder) |
|---|---|---|---|---|
| 1 | 🌸 Vila das Cerejeiras | — | Slime Travesso, Slime Saltitante | Rei Slime Gorducho (invoca lacaios) |
| 2 | 🏜️ Deserto Escaldante | 4K | Múmia Resmungona, Escaravelho Veloz | Faraó Areia-Eterna (regenera vida) |
| 3 | 🌲 Floresta Assombrada | 150K | Espírito Errante, Fogo-Fátuo | Ancião Espectral (investida rápida) |
| 4 | 🏔️ Picos Congelados | 6M | Golem de Gelo, Lebre Nevada | Titã Glacial (congela unidades) |
| 5 | 🏰 Castelo Sombrio | 250M | Cavaleiro das Trevas, Morcego Abissal | Imperador do Abismo (todos os poderes) |

## ⬆️ Melhorias

| Melhoria | Efeito |
|---|---|
| 👆 Dano do Clique | Aumenta o dano dos toques nos inimigos |
| 💰 Ouro por Inimigo | +15% de ouro por nível (multiplicativo) |
| ⚡ Velocidade de Rolagem | Giro e rolagem automática mais rápidos (máx. 10) |
| 🍀 Sorte | +10% de sorte por nível (máx. 30) |
| 🧩 Espaços no Caminho | De 3 até 10 espaços |
| 🤖 Rolagem Automática | Compra única (400 de ouro); liga/desliga no botão **Auto** |

### ✨ Prestígio
Disponível depois de desbloquear a 3ª zona. Reseta **ouro, zonas e ondas** (mantém unidades, melhorias, fragmentos e Índice) e dá, por nível: **+50% ouro, +25% sorte e +20% dano**, permanentes.

---

## 🎁 Códigos

Digite na aba **Missões** (maiúsculas e minúsculas tanto faz; cada código vale uma vez por save):

| Código | Recompensa |
|---|---|
| `BEMVINDO` | Ouro equivalente a 10 rolagens |
| `SORTUDO` | Impulso de Sorte x2 por 10 minutos |
| `FRAGMENTOS` | 5 Fragmentos de Traço |
| `ROLAGRATIS` | 5 rolagens grátis |
| `DEFESAANIME` | Ouro de 25 rolagens + 3 fragmentos + 3 rolagens grátis |

Para criar novos códigos, edite `G.CODES` em `js/data.js`.

## 📜 Missões diárias
Todo dia são sorteadas 3 missões (ex.: rolar 50 vezes, derrotar 2 chefões, derrotar 300 inimigos, evoluir 1 unidade, rolar 3 traços). Elas dão ouro, fragmentos e Impulso de Sorte, e se renovam à meia-noite (horário local).

---

## 💾 Salvamento
- Salva automaticamente no `localStorage` **a cada 10 segundos** e ao fechar/ocultar a página.
- **Exportar/Importar** (aba Config): gera um texto que você pode copiar e colar em outro navegador.
- **Resetar**: pede para digitar `RESETAR` numa caixa da própria página.
- **Ganho offline:** ao voltar, você recebe 25% do seu ouro/segundo recente multiplicado pelo tempo fora (limite de **8 horas**).

---

## 📁 Estrutura

```
rolagem-anime-defesa/
├── index.html
├── README.md
├── css/
│   └── style.css      # visual, layout responsivo e animações
└── js/
    ├── data.js        # raridades, unidades, traços, zonas, melhorias, missões e códigos
    ├── state.js       # estado padrão, eventos e formatação
    ├── audio.js       # sons gerados com Web Audio API
    ├── units.js       # desenho chibi em Canvas, cache de imagens e atributos
    ├── save.js        # salvar, carregar, exportar, importar, resetar e ganho offline
    ├── battle.js      # mapa, caminho, espaços, inimigos, chefões, ataques e efeitos
    ├── roll.js        # sorteio, sorte, piedade, animação de cartas e partículas
    ├── ui.js          # barra superior, abas, inventário, modais e avisos
    └── main.js        # economia, melhorias, zonas, prestígio, missões, códigos, tutorial e laço principal
```

Os scripts são carregados como `<script>` comuns (não ES modules) para que o jogo abra por `file://` sem servidor. Todos compartilham o espaço de nomes global `G`.
