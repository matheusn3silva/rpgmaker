# Frontend: design system e convenções

Vue 3 + TypeScript + Vite + Pinia + Tailwind v4. Este guia cobre o **visual** (tokens e componentes base) e onde colocar cada coisa.

## Regra de ouro: só cores semânticas

Os temas (claro, escuro, roxo, madeira escura e madeira clara) são feitos com **CSS vars** em [`src/assets/main.css`](../../frontend/src/assets/main.css), expostas ao Tailwind via `@theme inline`. Os componentes usam **só** as classes semânticas:

| Uso | Classes |
|---|---|
| Fundos | `bg-page` (página), `bg-surface` (cards), `bg-raised` (inputs, blocos internos), `bg-hud` / `hover:bg-hud-hover` (barras e abas que flutuam sobre o tabuleiro da Mesa, mais claras que o fundo) |
| Bordas | `border-line`, `border-line-strong` (hover/ênfase) |
| Texto | `text-fg`, `text-fg-muted`, `text-fg-faint` |
| Destaque (latão suave) | `text-accent`, `bg-accent-soft`, `bg-accent-bg` + `text-on-accent` (botão principal) |
| Estados | `danger`, `success`, `info` (cada um com `-soft` para fundos); fundo forte `bg-danger-bg` + `text-on-danger` |
| Recursos do jogo | `text-vitality`, `text-spark`, `text-ember`, `text-soul`; `bg-shield` (escudo: trecho cinza depois da barra de Vida, na Mesa) |
| Arquétipos | `text-ashen`, `text-shard`, `text-lumen` |
| Fontes | `font-sans` = Source Sans 3 (texto, padrão), `font-display` = Cinzel (títulos, botões, abas), `font-decorative` = Cinzel Decorative (só o logotipo). Todas servidas localmente via `@fontsource` |
| Barras da Mesa (HUD) | `hud` (fundo e borda da barra), `hud-btn` + `hud-btn-on` (botão e botão ativo), `hud-sep` (risquinho entre grupos), `hud-text` / `hud-muted` / `hud-accent` (textos e ícone). Use estas classes em barras novas sobre o tabuleiro: o visual delas fica só em `main.css` |
| Painéis da Mesa | `TableDrawer` já vem com a moldura (`.vtt-panel`: `bg-surface` + `border-line`), o cabeçalho e o corpo com rolagem própria. Dentro, use os tokens de sempre (`bg-surface`, `bg-raised`, `text-fg`, `border-line`…): na Mesa eles já são a paleta Moderna. Os antigos `text-panel-*` / `bg-panel-*` continuam valendo e apontam para os mesmos tokens. Ações só do Mestre podem usar `text-master` (dourado; `BaseBadge tone="master"`, só na Mesa) |
| Miolo dos painéis da Mesa | `.vtt-label` (título de seção: pequeno, em maiúsculas), `.vtt-card` (cartão: `bg-raised` + borda discreta), `.vtt-tile` (cartão que se toca: atributo, perícia, ataque; realça em azul), `.vtt-step` (botão de − e +). Formulários ficam só com a borda (`rounded-lg border border-line`), sem fundo, para os campos não sumirem no cartão; dentro de um cartão, o realce do mouse dos ícones é `hover:bg-surface`. Barras de recurso: `bg-bar-vitality`, `bg-bar-spark`, `bg-bar-ember` (as cores vivas da imagem de referência, `#E5484D`, `#3B82F6` e `#F59E0B`, nos dois temas); a Vida por um fio fica em `bg-danger-bg`. Abas dentro de um painel (as da Ficha): a aberta com `border-accent/60 bg-accent-soft text-accent`; as do chat, com o texto azul e um risco `bg-accent` embaixo |
| Dicas dos botões da Mesa | `data-tip="Texto"` mostra a dica ao passar o mouse ou com o foco do teclado (CSS em `main.css`; não aparece em telas de toque). Abre para cima; dentro de `.tips-down`, para baixo; `data-tip-end` alinha pela direita. Botão só com ícone precisa também de `aria-label`. A dica não escapa de um pai com `overflow` (rolagem): nesses lugares, prefira quebrar a linha (`flex-wrap`) |
| Cores do chat | `--chat-master` e `--chat-1`…`--chat-8` (um tom no claro, outro nos escuros), via `domain/chat-colors.ts` e as classes `chat-name` (o nome na cor da pessoa) e `chat-avatar` (círculo sólido com a inicial em `--chat-ink`); o Mestre (`MASTER_COLOR`) tem a coroa dourada no lugar da inicial. A cor entra por `--who` no `<li>` da mensagem (`ChatMessageCard`) |
| Superfícies especiais | `frame` (painel: cards, modais, toasts), `board` (fundo de tabuleiro com grade), grade da Mesa desenhada em canvas por `TableCanvas` (tokens `--grid-line` e `--grid-line-strong`, linha forte a cada 5 casas), `wood` (madeira do menu; texto com `text-wood-fg` / `text-wood-fg-muted`) |

❌ Não use `bg-slate-800`, `text-amber-400` etc. Essas cores fixas só funcionam num tema e foram a causa do tema claro quebrado.
Opacidade funciona normalmente: `ring-accent/60`, `bg-page/85`.

Para criar uma cor nova, defina `--c-nome` em `:root` (claro) e em `.dark` (escuro) e depois `--color-nome: var(--c-nome)` dentro do `@theme inline`.

### Estilo visual

**Mesa de jogo**: o menu lateral (`AppLayout`) é a madeira da borda da mesa e o conteúdo fica sobre o tabuleiro. **A Mesa em si tem um visual só, o Moderno** (decisão do autor em 2026-12-13; a "Madeira da mesa" e o Clássico saíram): o `TableView` põe a classe `vtt` no `<html>` enquanto está aberto e `html.vtt` (fim de `main.css`) troca os tokens `--c-*` pela paleta Moderna, nas cores da imagem de referência do autor (2026-12-13): azul-marinho `#0D131C` (mapa), `#0F1621` (barras, `--c-hud`), `#121A26` (painéis) e `#1A2432` (cartões), bordas `#243146`, texto `#DDE4EE`/`#9AA8BA`, azul `#5B9CFF` no texto e `#2563EB` no fundo dos botões (o `#3B82F6` da imagem com texto branco dá só 3,7:1; ele fica nas barras) e dourado `#F5B942` para o Mestre (`text-master`). Nos temas claros vale a versão clara (fundo `#E6EBF2`, painéis `#F7F9FC`, azul `#1D5BD0`, botões `#2563EB`). O ativo das barras (`hud-btn-on`) é o fundo azul suave com o ícone azul. O seletor vence os temas (`.dark.roxo`, `.dark.madeira`) e o `.frame` repete as cores, então dentro da Mesa nada fica "ao contrário". Lá, `font-display` vira a Source Sans 3 (sem Cinzel). Os componentes de dentro continuam usando só `bg-surface`, `text-fg` etc. O resto do app é neutro (cinza claro / grafite): páginas, cartões e modais. Nos temas de madeira, os `.frame` (cartões, modais, toasts) recebem a paleta da madeira oposta ao fundo. Os tons são dessaturados de propósito; evite cores vivas. **Contraste moderado, pensado para sessões longas**: não há branco nem preto puros. O texto principal fica em torno de 10:1, `text-fg-muted` ≥ 6,5:1 e `text-fg-faint` ≥ 5:1 (na Mesa, a pedido do autor, o texto vai a ≈ 13,7:1, como na imagem); nada abaixo de 4,5:1 (WCAG AA). Ao mudar um token, meça o contraste nos dois temas. Não use opacidade para "apagar" texto (`text-fg/60` etc.), nem `text-white`/`bg-white` (use `text-on-accent` / `text-on-danger`). Os cantos são pouco arredondados (`rounded-md`). Para ornamento, use `SectionTitle` (losango + filete) e `OrnamentDivider`; não invente enfeites novos por tela.

**Mesa em tela cheia** (`TableView` com `AppLayout immersive`): o menu do app vira gaveta. Em cima fica a `TableTopBar` (menu do app, nome, papel, "Ao vivo"; no meio a `TablePanelBar`, só ícones com dica, fixados × "Mais", `domain/table-panels.ts`; à direita, no computador, quem está online `onlinePresence`, o chat e a Mesa: `TOPBAR_ASIDE`; o chat fica no canto também no celular, `TOPBAR_CORNER`). Embaixo dela, uma fileira: **gaveta da esquerda** (o painel aberto: Peças, Ficha, Batalha…) | **mapa** (`flex-1`, no mínimo 320 px) | **chat** à direita (abas Chat e Dados; as duas listas ficam montadas e a escondida só some, para não perder a rolagem; as dicas de rolagem ficam no (i) do cabeçalho; embaixo, o campo com o botão de enviar, os dados, as rolagens rápidas e "Rolar como"; no cartão da rolagem, o d20 desenhado é o `DieFaceView plain` e Vantagem/Desvantagem vão ao lado de "Resultado", sem a fórmula). A Ficha tem três abas (`SheetPanel`: Atributos; `SheetSkillsTab` e `SheetInventoryTab`, sem gaveta própria): a aba aberta é o próprio `panel` do `TableView` (`sheet`, `skills` ou `inventory`; `SHEET_TABS`, `barPanelOf` e `nextPanel` em `domain/table-panels.ts`), então os atalhos H e I abrem a Ficha na aba, e só a Ficha aparece na barra. A Mesa faz o mesmo com Jogadores | Mesa (`TableSettingsPanel` + `TablePlayersTab`; `TABLE_TABS`, `players` ou `table`): o atalho J e as bolinhas de quem está online abrem a aba Jogadores. As duas fileiras de abas são o `PanelTabs` (`v-model` genérico, `role="tablist"`). No cartão da peça, a Visão é o `TokenVisionPicker` (`VISION_CHOICES` e `typedVision` em `domain/fog.ts`): passar o mouse (ou focar) numa escolha manda `preview-vision`, e o `TableCanvas` desenha o círculo (`visionPreview`). As peças animam o movimento e o tamanho (`TOKEN_TRANSITION`), menos enquanto são arrastadas. Painéis novos usam `TableDrawer` (`side="left"` ou `"right"`): no computador ele entra no fluxo, da barra de cima até o pé da tela, e o mapa encolhe; a borda de dentro muda a largura (salva por lado em `rpgmaker.table.width.left|right`, `domain/panel-layout.ts` + `useDockedPanel`; duplo clique volta ao padrão, que acompanha a tela: gaveta 320–380 px, chat 300–350 px). Se a gaveta e o chat não couberem juntos, os dois encolhem até o mínimo de cada lado. No celular, `TableDrawer` é a gaveta de baixo, com a alça de altura (salva por painel). Quando a borda esquerda do mapa anda (abriu a gaveta), a câmera anda junto (`keepOnScreen` em `domain/board.ts`), para o mapa não pular. O que fica por cima do mapa (avisos, barra de ferramentas, cartão da peça) vive num contêiner `pointer-events-none` do tamanho do mapa, e cada elemento reativa com `pointer-events-auto`, para que os cliques nos espaços vazios cheguem ao tabuleiro. Só o cartão da peça (`TokenCard`) continua móvel (`useMovablePanel`). Camadas: painéis `z-20` (gaveta do celular `z-30`), animação dos dados e avisos de rolagem `z-35`, barra de cima `z-40`, menu do app `z-40`/`z-50`, janelas de confirmação `z-50`, toasts `z-[60]`. A câmera (`domain/board.ts`) é `{ x, y, scale }` em casas: converta com `screenToWorld`/`worldToScreen` e não guarde posições em pixels. O tabuleiro tem quatro camadas: o mapa de fundo (`<img>` com o mesmo transform das peças; regras em `domain/board-map.ts`), o canvas (grade opcional + desenhos), as peças e, por cima, o canvas da névoa (`domain/fog.ts`; opaca para o jogador, com um furo em volta das peças dele; translúcida para o Mestre). Tudo isso é da cena na tela: os avisos em tempo real de outra `sceneId` são ignorados. Cada jogador vê uma cena só (o servidor escolhe qual e manda só os avisos dela); o Mestre abre qualquer uma (`previewSceneId`) e escolhe quem vai para onde no painel Cenas (`domain/scenes.ts`). Uma `<img>` dentro de um plano sem largura precisa de `max-w-none`, senão o `max-width: 100%` do Tailwind a encolhe.

### Celular

Muitos jogadores usam só o celular. Por isso:
- campos com **16px ou mais** no celular (`text-base sm:text-sm`), senão o iPhone dá zoom ao tocar;
- barras fixas no rodapé usam `env(safe-area-inset-bottom)`;
- rótulos longos de botão ganham versão curta no celular;
- confira toda tela em **360px** de largura.

## Componentes base (`src/components/ui/`)

| Componente | Para quê |
|---|---|
| `BaseButton` | `variant`: primary, secondary, ghost, danger, danger-ghost. `size`: sm, md, icon. `to` vira link do router. `loading`, `block` |
| `BaseInput` / `BaseTextarea` / `BaseSelect` | Campo com label, `hint`, `error`, `required` e slot `aside` ao lado do label. `type="number"` emite número |
| `BaseModal` | Diálogo acessível (Esc, clique fora, `aria-modal`). Vira bottom sheet no celular. Slots: default e `footer` |
| `BaseTabs` | Abas com `v-model` e navegação por setas. `badge` marca aba pendente |
| `BaseCard`, `BaseBadge`, `BaseAlert`, `SectionTitle`, `OrnamentDivider` | Blocos visuais e ornamentos |
| `StateMessage` | Carregando / erro / vazio, com slot `action` |
| `AppIcon` | Ícones SVG inline (`name="edit"`…); adicione novos no mapa `ICONS` |
| `ThemeToggle`, `AppWordmark`, `AppToast` | Tema, marca e notificações |

## Onde fica cada coisa

- **Textos e agrupamentos do jogo** (nome das categorias de perícia, tipos de habilidade, arquétipos, atributos, "Grau"): [`src/domain/labels.ts`](../../frontend/src/domain/labels.ts). Nunca duplique esses mapas numa tela.
- **Regras de jogo espelhadas do backend** (prévia da Centelha): `src/utils/spark.ts`. Precisa ficar igual ao `SparkCalculator` do backend.
- **Chamadas HTTP**: `src/api/*`. **Estado compartilhado**: `src/stores/*` (Pinia setup stores).
- **Tutorial**: textos em [`src/domain/tutorial.ts`](../../frontend/src/domain/tutorial.ts) e uma cena animada por tema em `components/tutorial/TutorialAnimation.vue` (SVG + `@keyframes`; o estado sem animação é o fim da cena, para quem usa "reduzir movimento"). Com "reduzir movimento", `TutorialTopicView` mostra a cena parada, o aviso "Animação reduzida pelo seu aparelho" e o botão **Ver animação** no lugar do Pausar; o toque põe a classe `motion` no SVG, que desliga o `@media (prefers-reduced-motion)` da cena, e vale para todos os temas até recarregar (`composables/useReducedMotion.ts`). Os dados da mesa (`DiceRollOverlay`) fazem o mesmo: parados por padrão, com o aviso e o **Ver animação** embaixo do cartão (props `still`/`motion`; com `motion`, as classes `animate-dice-*` entram sem o `motion-safe:`). A escolha é uma só para o tutorial e os dados. **Mudou um botão ou fluxo? Atualize o texto do tutorial.** Tema novo: adicione o id em `TUTORIAL_TOPIC_IDS`, o conteúdo em `TUTORIAL_TOPICS` e uma cena (o teste exige uma cena por tema).
- **Testes**: `src/tests/**`, espelhando a estrutura de `src/`. Componentes com `Teleport` usam `global: { stubs: { teleport: true } }`.

## Conferindo o visual

No ambiente de teste (`docker compose up`), entre com `teste@rpgmaker.local` / `teste123` e alterne o tema pelo ícone ☀/☾ da barra superior. Toda tela nova precisa ser conferida **nos dois temas** e em largura de celular (360px).
