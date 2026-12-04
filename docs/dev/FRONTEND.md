# Frontend: design system e convenções

Vue 3 + TypeScript + Vite + Pinia + Tailwind v4. Este guia cobre o **visual** (tokens e componentes base) e onde colocar cada coisa.

## Regra de ouro: só cores semânticas

Os temas claro e escuro são feitos com **CSS vars** em [`src/assets/main.css`](../../frontend/src/assets/main.css), expostas ao Tailwind via `@theme inline`. Os componentes usam **só** as classes semânticas:

| Uso | Classes |
|---|---|
| Fundos | `bg-page` (página), `bg-surface` (cards), `bg-raised` (inputs, blocos internos) |
| Bordas | `border-line`, `border-line-strong` (hover/ênfase) |
| Texto | `text-fg`, `text-fg-muted`, `text-fg-faint` |
| Destaque (amber) | `text-accent`, `bg-accent-soft`, `bg-accent-bg` + `text-on-accent` (botão principal) |
| Estados | `danger`, `success`, `info` (cada um com `-soft` para fundos) |
| Recursos do jogo | `text-vitality`, `text-spark`, `text-ember`, `text-soul` |
| Arquétipos | `text-ashen`, `text-shard`, `text-lumen` |
| Títulos | `font-display` (Cinzel, servida localmente via `@fontsource`) |

❌ Não use `bg-slate-800`, `text-amber-400` etc. Essas cores fixas só funcionam num tema e foram a causa do tema claro quebrado.
Opacidade funciona normalmente: `ring-accent/60`, `bg-page/85`.

Para criar uma cor nova, defina `--c-nome` em `:root` (claro) e em `.dark` (escuro) e depois `--color-nome: var(--c-nome)` dentro do `@theme inline`.

## Componentes base (`src/components/ui/`)

| Componente | Para quê |
|---|---|
| `BaseButton` | `variant`: primary, secondary, ghost, danger, danger-ghost. `size`: sm, md, icon. `to` vira link do router. `loading`, `block` |
| `BaseInput` / `BaseTextarea` / `BaseSelect` | Campo com label, `hint`, `error`, `required` e slot `aside` ao lado do label. `type="number"` emite número |
| `BaseModal` | Diálogo acessível (Esc, clique fora, `aria-modal`). Vira bottom sheet no celular. Slots: default e `footer` |
| `BaseTabs` | Abas com `v-model` e navegação por setas. `badge` marca aba pendente |
| `BaseCard`, `BaseBadge`, `BaseAlert`, `SectionTitle` | Blocos visuais |
| `StateMessage` | Carregando / erro / vazio, com slot `action` |
| `AppIcon` | Ícones SVG inline (`name="edit"`…); adicione novos no mapa `ICONS` |
| `ThemeToggle`, `AppWordmark`, `AppToast` | Tema, marca e notificações |

## Onde fica cada coisa

- **Textos e agrupamentos do jogo** (nome das categorias de perícia, tipos de habilidade, arquétipos, atributos, "Grau"): [`src/domain/labels.ts`](../../frontend/src/domain/labels.ts). Nunca duplique esses mapas numa tela.
- **Regras de jogo espelhadas do backend** (prévia da Centelha): `src/utils/spark.ts`. Precisa ficar igual ao `SparkCalculator` do backend.
- **Chamadas HTTP**: `src/api/*`. **Estado compartilhado**: `src/stores/*` (Pinia setup stores).
- **Testes**: `src/tests/**`, espelhando a estrutura de `src/`. Componentes com `Teleport` usam `global: { stubs: { teleport: true } }`.

## Conferindo o visual

No ambiente de teste (`docker compose up`), entre com `teste@rpgmaker.local` / `teste123` e alterne o tema pelo ícone ☀/☾ da barra superior. Toda tela nova precisa ser conferida **nos dois temas** e em largura de celular.
