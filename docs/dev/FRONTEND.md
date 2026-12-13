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
| Janelas da Mesa | `FloatingPanel` já vem com a moldura (`wood-panel`) e o conteúdo numa folha (`panel-sheet`); `bare` tira a folha (o chat). Cabeçalhos e botões sobre a madeira usam `text-panel-fg`, `text-panel-muted`, `text-panel-accent`, `bg-panel-shade`, `hover:bg-panel-active`, `border-panel-line` / `border-panel-edge` (variáveis `--tbl-*`, que mudam com a escolha "Madeira da mesa"). Nada de `text-wood-*` nas janelas: aquilo é do menu lateral |
| Cores do chat | `--chat-master` e `--chat-1`…`--chat-8` (um tom no claro, outro nos escuros), via `domain/chat-colors.ts` e as classes `chat-card` (faixa + fundo tingido; leva a borda toda) e `chat-name` (etiqueta sólida com `--chat-ink`) |
| Superfícies especiais | `frame` (painel: cards, modais, toasts), `board` (fundo de tabuleiro com grade), grade da Mesa desenhada em canvas por `TableCanvas` (tokens `--grid-line` e `--grid-line-strong`, linha forte a cada 5 casas), `wood` (madeira do menu; texto com `text-wood-fg` / `text-wood-fg-muted`) |

❌ Não use `bg-slate-800`, `text-amber-400` etc. Essas cores fixas só funcionam num tema e foram a causa do tema claro quebrado.
Opacidade funciona normalmente: `ring-accent/60`, `bg-page/85`.

Para criar uma cor nova, defina `--c-nome` em `:root` (claro) e em `.dark` (escuro) e depois `--color-nome: var(--c-nome)` dentro do `@theme inline`.

### Estilo visual

**Mesa de jogo**: o menu lateral (`AppLayout`) é a madeira da borda da mesa e o conteúdo fica sobre o tabuleiro. A madeira fica no menu, na barra do celular e em **tudo que flutua sobre o tabuleiro da Mesa**: as barras (`.hud`: nome, menus de cima e "Mais", ferramentas, bandeja de dados, batalha) e as janelas (painéis e cartão da peça, `.wood-panel` com o conteúdo numa `.panel-sheet`). Pedido e aprovado pelo autor em 2026-12-06. Em Configurações → Tema → **Madeira da mesa**: **acompanha o tema** (padrão: `.wood-light` nos temas claros, `isLightWood` em `theme.store.ts`; nos temas de madeira fica ao contrário do fundo: `madeira` → janelas claras, `madeira-clara` → escuras), escura (`--hud-wood`), clara (`.wood-light`, carvalho com texto escuro) ou o **Clássico** de antes (`.hud-classic`). Tudo passa pelas variáveis `--tbl-*` (fim de `main.css`). O miolo das janelas (`.panel-sheet`) fica transparente sobre a madeira e troca os tokens `--c-*` pela **paleta de madeira** (a mesma dos temas `madeira` / `madeira-clara`, no fim de `main.css`), então os componentes de dentro continuam usando só `bg-surface`, `text-fg` etc. Janela movida pela pessoa ganha `margin: 0` (`useMovablePanel`), para a margem que desvia do chat não impedir de levá-la para o outro lado. O resto do app é neutro (cinza claro / grafite): páginas, cartões e modais. Nos temas de madeira, os `.frame` (cartões, modais, toasts) recebem a paleta da madeira oposta ao fundo. Os tons são dessaturados de propósito; evite cores vivas. **Contraste moderado, pensado para sessões longas**: não há branco nem preto puros. O texto principal fica em torno de 10:1, `text-fg-muted` ≥ 6,5:1 e `text-fg-faint` ≥ 5:1; nada abaixo de 4,5:1 (WCAG AA). Ao mudar um token, meça o contraste nos dois temas. Não use opacidade para "apagar" texto (`text-fg/60` etc.), nem `text-white`/`bg-white` (use `text-on-accent` / `text-on-danger`). Os cantos são pouco arredondados (`rounded-md`). Para ornamento, use `SectionTitle` (losango + filete) e `OrnamentDivider`; não invente enfeites novos por tela.

**Mesa em tela cheia** (`TableView` com `AppLayout immersive`): o tabuleiro ocupa a tela e o menu vira gaveta. Tudo que fica por cima (nome, painéis, barra de ferramentas, cartão da peça) vive num contêiner `pointer-events-none`, e cada elemento reativa com `pointer-events-auto`, para que os cliques nos espaços vazios cheguem ao tabuleiro. Painéis novos usam `FloatingPanel` (janela à direita no computador, ou no canto inferior esquerdo com `dock="bottom-left"`, como o chat; gaveta de baixo no celular). Ele já vem móvel (`useMovablePanel`: arrastar pelo título no computador, alça de altura; a largura é fixa) e guarda o lugar pelo título ou por `layoutKey`. Os menus de cima ficam em `TablePanelBar` (fixados × "Mais", `domain/table-panels.ts`). Camadas: painéis `z-30`, animação dos dados e avisos de rolagem `z-35`, menu do app `z-40`/`z-50`, janelas de confirmação `z-50`, toasts `z-[60]`. A câmera (`domain/board.ts`) é `{ x, y, scale }` em casas: converta com `screenToWorld`/`worldToScreen` e não guarde posições em pixels. O tabuleiro tem quatro camadas: o mapa de fundo (`<img>` com o mesmo transform das peças; regras em `domain/board-map.ts`), o canvas (grade opcional + desenhos), as peças e, por cima, o canvas da névoa (`domain/fog.ts`; opaca para o jogador, com um furo em volta das peças dele; translúcida para o Mestre). Tudo isso é da cena na tela: os avisos em tempo real de outra `sceneId` são ignorados. Cada jogador vê uma cena só (o servidor escolhe qual e manda só os avisos dela); o Mestre abre qualquer uma (`previewSceneId`) e escolhe quem vai para onde no painel Cenas (`domain/scenes.ts`). Uma `<img>` dentro de um plano sem largura precisa de `max-w-none`, senão o `max-width: 100%` do Tailwind a encolhe.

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
