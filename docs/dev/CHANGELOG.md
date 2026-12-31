# Changelog técnico (DEV)

Registro **técnico** das mudanças: o que mudou, onde e por quê. A versão para jogadores está em [/CHANGELOG.md](../../CHANGELOG.md).

Formato de cada entrada:

```
### <tipo>: <resumo>  (PR #, branch)
- Onde: arquivos/módulos afetados
- O quê: mudança feita
- Por quê: motivação / problema resolvido
- Impacto: migrations, variáveis de ambiente, quebra de contrato, testes
```

Tipos: `feat`, `fix`, `refactor`, `security`, `docs`, `test`, `infra`, `breaking`.

---

## [Não lançado]

Nada ainda.

## [2.4.2] — 2026-12-31

### docs: versão 2.4.2  (branch `docs/versao-2.4.2`)
- **Onde:**
  - `CHANGELOG.md`: a seção "Próxima versão" vira 2.4.2.
  - Este arquivo: o que estava em "Não lançado" vira 2.4.2.
  - `CLAUDE.md`: a versão atual.
  - `backend/package.json`, `frontend/package.json` e os dois `package-lock.json`: 2.4.1 → 2.4.2.
- **O quê:** marca a versão com o #122 (história longa e peças 2×2).
- **Por quê:** pedido do autor em 2026-12-31 (lançar e atualizar a produção).
- **Impacto:** só documentação e número de versão; sem migration.

### feat: peças novas entram com 2×2 casas  (branch `fix/historia-longa-e-pecas-2x2`)
- **Onde:**
  - Backend: `tables/domain/board-rules.ts` (`TOKEN_SIZE.initial = 2`), `tables.service.ts` (`placeToken`), `dto/table-input.dto.ts` e o comentário de `TableToken.size` no schema.
  - Frontend: `domain/board.ts` (`fitTokens`), `domain/tutorial.ts`, `types/table.types.ts`.
- **O quê:**
  - Sem `size` no pedido, `POST /tables/:id/tokens` coloca a peça com lado 2 (era 1): personagem, criatura avulsa, do bestiário e NPC. Com `size`, vale o pedido.
  - `fitTokens` ("Mostrar todas as peças") passa a contar o tamanho da peça; antes, supunha 1 casa.
- **Por quê:** pedido do autor em 2026-12-31: com 1 casa, era preciso aproximar muito para ver a foto.
- **Impacto:**
  - Sem migration. O padrão da coluna continua 1, mas a API sempre informa o tamanho. As peças já colocadas, e as trazidas de outra cena, mantêm o tamanho.
  - Testes: tamanho inicial e tamanho pedido em `table-combat.e2e-spec.ts`; `tables` e `table-scenes` ajustados às casas que a peça 2×2 ocupa; `board.test.ts`.

### fix: história longa não salvava e aparecia grudada  (branch `fix/historia-longa-e-pecas-2x2`)
- **Onde:**
  - Backend: `app.setup.ts` (`JSON_BODY_LIMIT`), `common/filters/http-exception.filter.ts`, `characters/domain/history.ts` (novo), `characters/dto/character-input.dto.ts`, `characters/character.mapper.ts`.
  - Frontend: `utils/markdown.ts`, `components/ui/LongText.vue` (novo), `FormHistory.vue`, `TabHistory.vue`, `domain/character-transfer.ts`, `composables/useCharacterImport.ts`, `domain/tutorial.ts`.
- **O quê:**
  - O corpo JSON aceita até 4 MB (`useBodyParser`, depois do CORS). A história tem limite próprio: `HISTORY_MAX` = 1.000.000 de caracteres (400 acima).
  - O erro do body-parser (`entity.too.large`, que não é `HttpException`) vira 413 com mensagem em português; antes, saía como 500 "Erro interno do servidor".
  - `GET /characters` manda só os primeiros 1.000 caracteres da história (`historySummary`); o cartão usa uma linha. A história inteira vai em `GET /characters/:id`.
  - `renderMarkdown`: cada quebra de linha vira um `<p>`, e o título "sublinhado" do Markdown (`lheading`) foi desligado, então `---` abaixo de um texto é sempre `<hr>`.
  - `LongText`: texto com rolagem própria (até 65% da altura da tela), foco pelo teclado e "Voltar ao início".
  - O arquivo importado pode ter até 4 MB (era 512 KB). O formato não mudou (v9).
- **Por quê:** erro de produção relatado pelo autor em 2026-12-31, com uma história de 204 mil caracteres (210 KB).
  - O padrão do body-parser é 100 KB, e ninguém o tinha mudado.
  - Colado do Word, o texto tem um Enter por parágrafo, e o Markdown padrão junta linhas seguidas num parágrafo só. Um `---` no meio transformava tudo o que vinha antes em título.
  - A página crescia com o texto (mais de 100 mil pixels), sem jeito rápido de voltar ao topo.
- **Impacto:**
  - Sem migration nem variável nova. O Caddy já aceita 8 MB.
  - Muda o contrato da lista (`history` cortada) e a aparência de todo texto em Markdown do app: Enter agora separa parágrafos também em mundos, sistemas, bestiário, conteúdos e diário.
  - Testes: `history.spec.ts`, `character.mapper.spec.ts`, `http-exception.filter.spec.ts`, `characters.e2e-spec.ts` (300 KB, 400 e 413 com CORS), `markdown.test.ts`, `long-text.test.ts`.

## [2.4.1] — 2026-12-24

### docs: versão 2.4.1  (branch `docs/versao-2.4.1`)
- **Onde:**
  - `CHANGELOG.md`: a seção "Próxima versão" vira 2.4.1.
  - Este arquivo: o que estava em "Não lançado" vira 2.4.1.
  - `CLAUDE.md`: a versão atual.
  - `backend/package.json`, `frontend/package.json` e os dois `package-lock.json`: 2.4.0 → 2.4.1.
- **O quê:** marca a correção. O #119 (bestiário carregando para sempre) já está na `develop`, que vai para a `main`.
- **Por quê:** pedido do autor em 2026-12-24 ("faça como 2.4.1 e coloque em produção").
- **Impacto:** só documentação e número de versão; sem migration.

### fix: bestiário carregando para sempre ao abrir "Novo" ou uma criatura  (branch `fix/bestiario-carregando`)
- **Onde:** `frontend/src/views/bestiary/CreatureEditView.vue` (o watch dos Pulsos); teste novo `frontend/src/tests/views/creature-edit-view.test.ts`; aviso em `docs/dev/FRONTEND.md`.
- **O quê:** o watch que põe os custos das Habilidades de Pulso dentro da faixa passou a ter uma fonte por número: `watch([() => form.value.pulses, () => form.value.emberPulses], …)`, no lugar de `() => [pulses, emberPulses]`.
- **Por quê:** bug de produção relatado pelo autor em 2026-12-24.
  - A causa: o getter devolvia uma lista nova a cada leitura, que o Vue sempre considera "mudada", e o callback trocava o `form` inteiro (`normalizeSheet`). Trocar o `form` disparava o watch de novo, sem fim.
  - Em desenvolvimento, o Vue corta em 100 voltas ("Maximum recursive updates exceeded in component <CreatureEditView>") e a tela abre; na produção não há esse limite e a página trava.
  - Começou com as fichas dos PDFs (#113, c713d5f), que criou esse watch. Não tem relação com a ficha atualizada na mesa (#114).
- **Impacto:**
  - Só o frontend, sem migration. As outras telas de edição (NPC, Classe, Personagem, Sistema, Mundo) foram conferidas no navegador e não têm o laço.
  - Testes: a tela abre "Nova criatura" e uma criatura salva sem laço (o teste falhava antes da correção, com o mesmo erro), e menos Pulsos ainda trazem o custo para dentro da faixa.

---

## [2.4.0] — 2026-12-24

### docs: versão 2.4.0  (branch `docs/versao-2.4.0`)
- **Onde:**
  - `CHANGELOG.md`: a seção "Próxima versão" vira 2.4.0.
  - Este arquivo: o que estava em "Não lançado" vira 2.4.0.
  - `CLAUDE.md`: a versão atual.
  - `backend/package.json`, `frontend/package.json` e os dois `package-lock.json`: 2.3.0 → 2.4.0.
- **O quê:** marca o lançamento.
  - Os PRs #112 a #116 já estão na `develop`, que vai para a `main`.
  - Eles trazem: o efeito do uso aprimorado; as fichas de criaturas e NPCs dos PDFs; a Defesa no dano, a Vida de todos e o dano e cura em várias peças; a mesa mais limpa; e a batalha nos retratos.
- **Por quê:** pedido do autor em 2026-12-24 ("junte a develop na main como 2.4.0").
- **Impacto:**
  - Só documentação e número de versão.
  - A única migration da versão, `20261231900000_fichas_dos_pdfs` (#113), já foi aplicada na produção, que roda a `develop` desde 2026-12-24.

### feat: a batalha nos retratos da Vida, sem o painel Batalha  (branch `feat/batalha-no-hud`)
- **Onde:**
  - Regras: `domain/party-hud.ts` (`hudGroups` com `combat`: grupos `battle`, na ordem da fila, e `outside`; `HUD_COLLAPSED`; `dragIndex` e `battleDropPosition`).
  - HUD: `components/table/PartyHud.vue`.
    - A lista segue a fila e mostra o resultado da iniciativa enquanto todos rolam (`party-initiative`).
    - O botão **Batalha** (Mestre, sem batalha) emite `battle-mode`; os escolhidos ganham o ✓ (`mark: 'join'`, `.party-frame-join`).
    - O Mestre arrasta os retratos para mudar a fila: pela alça `party-reorder-*` (`touch-none`, também com as setas do teclado) ou, com o mouse, pelo retrato todo. Emite `move(tokenId, position)`.
    - Os grupos recolhíveis ficaram genéricos (`party-hud-creature-toggle`, `party-hud-outside-toggle`). `endBusy` virou `battleBusy`, e a largura máxima no computador foi para `sm:max-w-64`.
  - Rodada: `components/table/BattleBar.vue` (menu do Mestre `battle-menu`, com `finish`, `next-round` e `end-battle`; o jogador vê só a rodada, sem botão).
  - Começar: `components/table/BattleStartBar.vue` (novo; a barra de quem entra, como a `HitBar`).
  - Combate: `components/table/TokenCombat.vue` e `SheetPanel.vue` (prop `battle`: `'in' | 'out' | null`; evento `battle(join)`).
  - Mapa: `components/table/TableCanvas.vue` (prop `aimMark`: a mira vermelha ou o ✓ azul).
  - Tela: `views/tables/TableView.vue`.
    - O modo `enlisting` funciona como o `hitting`; `aimTargets` cobre os três modos e `picking` esconde as outras barras de baixo.
    - Novos: `moveInBattle`, `setInBattle` e `sheetBattle`. O `battleAction` agora devolve `boolean`. O `BattlePanel` saiu.
  - Menus e atalhos: `domain/table-panels.ts` e `domain/shortcuts.ts` (sem o `battle`: painel, `DEFAULT_PINNED.master` e o atalho B).
  - Estilo: `assets/main.css` (`.party-frame-join`, `.party-frame-lifted`, `.party-reorder`).
  - Textos: `domain/tutorial.ts` (Batalha, atalhos, Vida de todos, Dano e cura) e `components/tutorial/TutorialAnimation.vue` (a cena da batalha virou os retratos na ordem da fila).
  - Removidos: `components/table/BattlePanel.vue` e `tests/components/battle-panel.test.ts`.
- **O quê:** o painel Batalha saiu, e a batalha passou para o HUD de Vida e para a barra da rodada.
  - Na batalha, o HUD lista as peças na ordem da fila, com as de fora num grupo recolhido; quando a batalha acaba, ele volta aos grupos.
  - Para começar, o Mestre toca em **Batalha** no HUD: as peças vivas vêm marcadas (`defaultCombatants`) e ele confirma em **Rolar iniciativa**.
  - O menu da rodada tem **Passar rodada** ou **Definir a ordem agora**, e **Finalizar batalha**, que abre a mesma confirmação de antes.
  - A ordem muda arrastando os retratos; tirar ou pôr uma peça fica na aba Combate da Ficha.
  - O **Dano e cura** do HUD e a `HitBar` passaram a usar o ícone de mira.
- **Por quê:** pedido do autor em 2026-12-24: "a ordem dos personagens no token deve ser a ordem da batalha, acho que podemos remover a aba de batalha e manter só os tokens. Ao acabar a batalha, deixe dessa maneira". Ele escolheu três coisas: voltar aos grupos no fim, o menu na rodada e arrastar no HUD.
- **Impacto:**
  - Sem backend nem migration: usa as rotas da batalha que já existiam (`POST /combat`, `PUT`/`POST`/`DELETE …/combat/entries`).
  - Menus fixados e atalhos salvos com `battle` são ignorados ao ler, e o B fica livre.
  - Testes novos ou atualizados: `domain/party-hud` (fila, névoa, fim da batalha, `dragIndex`, `battleDropPosition`), `components/party-hud` (ordem, iniciativa, alça, arrasto, botão Batalha), `battle-bar` (menu do Mestre), `battle-start-bar`, `token-combat` (pôr e tirar), `table-panels` e `shortcuts` (o `battle` antigo é ignorado).
  - Conferido no Docker de teste: computador 1400×860 (fila rolando, rodada com o menu, arrasto real com o servidor gravando a ordem, modo de começar) e celular 390×844.

### refactor: mesa mais limpa (revisão do autor) e Finalizar ação com a espada na pedra  (branch `feat/mesa-mais-limpa`)
- **Onde:**
  - Ícone e Finalizar ação: `components/ui/AppIcon.vue` (ícone `sword-stone`), `domain/battle.ts` (`END_TURN`; saiu `initiativeAsked`), `components/table/PartyHud.vue` e `BattleBar.vue` (o ícone novo, `max-sm:hidden`).
  - Tela da Mesa: `views/tables/TableView.vue` (botão do celular `mobile-end-turn`; saíram `popups`, o "Dano e cura" da barra de seleção, o aviso da iniciativa e o do dano em várias peças; barra de seleção `sm:hidden` com uma peça só).
  - Peças e menus: `components/table/PiecesPanel.vue` (sem a aba "Na mesa" e sem os props `canControl`/`selected`; sem abas para o jogador), `domain/table-panels.ts` (`PiecesTab` sem `board`; `DEFAULT_PINNED.player` sem `battle`).
  - Mapa e barras: `components/table/TableCanvas.vue` (sem barra de Vida e efeitos na peça; nome só ao passar o mouse; anel da vez parado), `TableTopBar.vue` (sem o "Ao vivo"), `BoardToolbar.vue` (sem os nomes e sem o `zoomPercent`).
  - Textos: `components/tutorial/TutorialAnimation.vue` (combate: a Vida no retrato do canto) e `domain/tutorial.ts`.
- **O quê:** os 12 itens da revisão da Mesa (repetições e excessos), aplicados todos a pedido do autor.
  - **Finalizar ação** ganhou o ícone da espada na pedra com brilho.
  - No computador, ele continua só ícone (HUD ou `BattleBar`).
  - No celular, vira um botão com o nome, embaixo do mapa, em cima das ferramentas, porque o polegar alcança e o HUD do topo é pequeno.
- **Por quê:** pedido do autor em 2026-12-24: "todos, aplique tudo num PR só"; "o botão de finalizar ação, troque por um ícone divertido de RPG"; "para celular… coloque a descrição junta do botão; apenas no computador deve ser um ícone".
- **Impacto:**
  - Só frontend.
  - O padrão dos menus fixos do jogador mudou, mas quem já salvou a sua escolha continua com ela.
  - Testes:
    - `pieces-panel.test.ts`, `table-panels.test.ts`, `table-top-bar.test.ts` e `board-toolbar.test.ts`;
    - `battle.test.ts` (sem `initiativeAsked`).

### feat: HUD com altura ajustável e batalha mais limpa  (branch `feat/mesa-mais-limpa`)
- **Onde:**
  - `frontend/src/components/table/PartyHud.vue`: alça de altura, `v-model:open`, botão de finalizar a ação, `end-visible`, criaturas abertas na vez de uma criatura, frames com `p-1.5`.
  - `frontend/src/domain/party-hud.ts`: `HUD_HEIGHT_KEY`, `HUD_HEIGHT_MIN`, `HUD_HEIGHT_STEP`, `clampHudHeight`, `readHudHeight`, `writeHudHeight`.
  - `components/table/BattleBar.vue`: só a rodada, a vez na dica, o finalizar como ícone.
  - `domain/battle.ts`: `battleStatus` sem "Vez de", `battleTurnLabel` novo.
  - `views/tables/TableView.vue`: `hudOpen`, `hudEndShown`.
  - `assets/main.css` (`.party-hud-grip`) e `domain/tutorial.ts`.
- **O quê:**
  - **Altura do HUD:** a lista do HUD ganhou uma alça embaixo, que funciona com o ponteiro (com captura) e com as setas do teclado (de 24 em 24 px). A altura vai de 72 px até o espaço que sobra no mapa e é lembrada em `rpgmaker.table.hud.height`. Dois toques voltam ao automático: 30vh no celular e 50vh no computador. A largura não muda.
  - **Barra da batalha:** mostra só "Rodada N". A dica mostra "Vez de X".
  - **Finalizar ação:** virou um botão redondo, só com o ícone, posicionado fora da lista (`absolute left-full`, alinhado ao meio do retrato da vez). Fica fora da lista porque o `overflow` dela cortaria a dica.
  - **Quando o botão aparece:** só na sua vez. Some se o retrato sair da vista pela rolagem. O HUD avisa (`end-visible`) se o botão está à vista; quando não está (HUD recolhido, retrato escondido ou fora da vista), a `BattleBar` mostra o mesmo botão.
- **Por quê:** pedido do autor em 2026-12-24.
  - Pedido: "adicione um padding… deixe ajustável o tamanho… da altura que quiserem, largura não mexe" e, sobre a barra da batalha, "mostre apenas a rodada; o botão de finalizar ação no lado direito dos tokens, só o ícone, com a descrição ao passar o mouse".
- **Impacto:**
  - Sem backend.
  - Testes:
    - `party-hud.test.ts` (domínio: altura; componente: alça, finalizar, criaturas na vez, `update:open`);
    - `battle.test.ts` (`battleStatus`, `battleTurnLabel`);
    - `battle-panel.test.ts` (`BattleBar`).

### feat: Defesa no dano, Vida de todos na mesa, dano e cura em várias peças e fichas de criaturas/NPCs ao vivo  (branch `feat/defesa-e-vida-na-mesa`)
- **Onde:**
  - Backend:
    - `tables/domain/damage-defense.ts` (novo: `DAMAGE_TYPES`, `SKILL_DAMAGE_TYPES`, `DEFAULT_DAMAGE_TYPE` = FISICO, `DEFAULT_SKILL_DAMAGE_TYPE` = SOBRENATURAL, `damageAfterDefense`) e `tables/domain/piece-sync.ts` (novo: `renamedPiece`, `hpWithinMax`).
    - `tables/board.mapper.ts` (`defensesOf`; o `TOKEN_INCLUDE` lê as Defesas da criatura, que não saem na resposta).
    - `tables/table-combat.service.ts`: `hit` e `applySkill` descontam a Defesa antes do escudo.
    - `tables/dto/combat-input.dto.ts` (`HitTokenDto.damageType`), `tables/dto/skill-targeting.dto.ts` e `tables/domain/skill-targeting.ts` (`targeting.damageType`), `table-play.service.ts`.
    - `tables/table-sheet-sync.service.ts` (`pieceSaved`, `pieceRemoved`), `tables/realtime/table-events.ts` (`pieceSheetChanged`), `creatures/creatures.service.ts` e `npcs/npcs.service.ts`.
  - Frontend:
    - Regras: `domain/damage-defense.ts` (espelho), `domain/party-hud.ts` (`hudGroups`, `hudBars`, `readHudOpen`/`writeHudOpen`), `domain/hp-floats.ts` (`hpChange`, `hpChangeLabel`), `domain/sheet-sync.ts` (`creatureId`/`npcId` no aviso; `pieceListToReload`), `domain/skill-targeting.ts` (`damageType`), `domain/character-transfer.ts` (formato v9).
    - Componentes: `components/table/HitControls.vue` (novo: número com − e +, atalhos 1/2/5/10, tipo do dano, Dano e Curar), `HitBar.vue` (novo: barra do modo de dano e cura), `PartyHud.vue` (novo: HUD de Vida), `TokenCombat.vue` (usa o `HitControls`; o tipo só em criaturas e NPCs), `TableCanvas.vue` (números que sobem da peça), `TokenPortrait.vue` e `character/CharacterAvatar.vue` (tamanho `xs`), `character/SkillModal.vue` ("Tipo do dano").
    - Tela: `views/tables/TableView.vue` (`hitting`, `startHitting`, `stopHitting`, `hitMany`, `pickFromHud`, `pickTokens`, `pickedIds`; `aimTargets` serve aos dois modos; `onSheetChanged` recarrega o bestiário/NPCs do Mestre).
    - Estilos e textos: `assets/main.css` (`.party-*`, `.hp-float`, animações `hp-float`/`hp-fade`), `domain/tutorial.ts`.
- **O quê:**
  - **Defesa no dano:** `POST …/tokens/:tokenId/hit` aceita `damageType` (`FISICO`, o padrão, `SOBRENATURAL` ou `IGNORA`). No dano, desconta `⌊Defesa/3⌋` da Defesa daquele tipo (nunca abaixo de 0) e só então o escudo e a Vida. A Defesa vem da criatura do bestiário (`physicalDefense`/`supernaturalDefense`) ou da ficha do NPC (a `defense` antiga vale para as duas). Personagens e criaturas avulsas não têm Defesa. A cura e o dano por turno não passam por ela.
  - **Habilidades com alvos:** `targeting.damageType` (`FISICO` ou `SOBRENATURAL`; o padrão e as antigas = `SOBRENATURAL`; `IGNORA` não vale aqui), e o desconto é feito em cada alvo.
  - **Sincronia:** salvar a criatura ou o NPC atualiza as peças dele em todas as mesas, com `token:updated`:
    - nome: `renamedPiece` troca "Lobo" e "Lobo N" e deixa os nomes à mão;
    - `maxHp`, com a Vida atual cortada pelo máximo novo (`hpWithinMax`);
    - `dexterity`.
  - **Avisos da sincronia:** a imagem e os Pulsos chegam pelo `token:updated`. Além disso, `sheet:changed` `{ creatureId | npcId, byUserId, fromEditor: true }` vai às mesas com peças dele e às mesas onde o dono é Mestre, para o bestiário e os NPCs da tela recarregarem. Excluir avisa do mesmo jeito.
  - **HUD de Vida:** retratos das peças da cena sobre o mapa, sem painel. Aparecem em grupos, sem as escondidas pela névoa, com a Vida só para quem a vê (`hpVisible`). Tocar escolhe a peça e dois toques abrem a Ficha; mirando ou no modo de dano e cura, tocar põe ou tira o alvo.
  - **Modo de dano e cura:** escolhe alvos como a mira das habilidades e aplica o golpe em todos com `Promise.allSettled` (um aviso só, se alguma falhar).
  - **Números na peça:** sobem da peça quando a Vida + o escudo caem ou a Vida sobe. Só para quem vê a Vida, e com "reduzir movimento" só aparecem e somem.
- **Por quê:** pedido do autor em 2026-12-24.
  - Pedido: "faça o desconto automático da Defesa no dano", "verifique se a atualização das fichas de monstros, NPC e chefes atualizam na mesa igual o personagem" (não atualizavam: as listas do Mestre carregavam uma vez e salvar não avisava as mesas) e "mude a maneira de curar e dar dano, deixe mais dinâmica… uma aba de vida de todos os jogadores e NPC sem fundo igual um RPG… usar eles como alvo também".
  - Escolhas dele: Física, Sobrenatural ou Ignora no dano à mão; a habilidade escolhe o seu tipo; o dano por turno não desconta; sincronia de tudo, como no personagem.
- **Impacto:**
  - Sem migration (o tipo da habilidade fica dentro do JSON `targeting`).
  - Contrato:
    - `hit` aceita `damageType` (400 se for outro valor);
    - `targeting.damageType` opcional na entrada e sempre presente na saída;
    - o aviso `sheet:changed` pode vir sem `characterId`;
    - exportação `rpgmaker.character` v9 (lê v1 a v8; sem tipo = sobrenatural).
  - Testes:
    - backend `damage-defense.spec.ts`, `piece-sync.spec.ts`, `skill-targeting.spec.ts`, `board.mapper.spec.ts` e `test/defense-and-pieces.e2e-spec.ts` (novo);
    - frontend `damage-defense.test.ts`, `party-hud.test.ts` (domínio e componentes, com o `HitBar`), `hp-floats.test.ts`, `sheet-sync.test.ts`, `skill-targeting.test.ts`, `token-combat.test.ts`, `sheet-panel.test.ts`, `character-transfer.test.ts`, `classes.test.ts` e `character-sheet.test.ts`.

### feat!: fichas de criaturas e NPCs iguais às dos PDFs do sistema  (branch `feat/fichas-dos-pdfs`)
- **Onde:**
  - Banco: migration `20261231900000_fichas_dos_pdfs` (`Creature`: + `physicalDefense`, `supernaturalDefense`, `hitValue`; − `defense`, `spark`, `embers`; a `defense` antiga é copiada para as duas Defesas; `notes` = '' fora do Chefão; no JSON `Npc.sheet`, `defense` vira `physicalDefense` + `supernaturalDefense`).
  - Backend: `creatures/domain/combat-sheet.ts` (novo, usado também pelos NPCs: `COMBAT_LIMITS`, `DEFENSE_PER_POINT` = 3, `defenseReduction`, `statOf`, `normalizeAttacks`, `normalizePulseAbilities`), `creatures/domain/creature-sheet.ts` (`KIND_RULES` com `abilities`, `abilityCost`, `storyRole`, `notes`; `notesFor`), `creature.mapper.ts`, `creatures.service.ts`, `dto/creature-input.dto.ts` (`Stat`, `CreatureAttackDto.hit`, `CreatureAbilityDto` sem `kind`, com `hit`, custos de 0 a 3), `npcs/domain/npc-sheet.ts` (`NPC_PULSES` = [0, 2, 3], `NPC_EMBER_PULSES_MAX` = 2, `npcPulses`), `npcs/dto/npc-input.dto.ts`, `tables/board.mapper.ts` (`pulseMaximums`: os Pulsos da peça vêm da criatura ou da ficha do NPC, que não sai na resposta), `tables/tables.service.ts`.
  - Frontend: `domain/combat-sheet.ts` (espelho + `COMBAT_HINTS` com os textos dos PDFs, `hitOf`, `pulseUseProblem`, `pulseUseLabel`, `statInput`), `domain/bestiary.ts` (`KIND_RULES`, `KIND_INFO`, `abilitiesTitle`; saíram `ABILITY_INFO`, `canAddAbility`, `newAbility`), `domain/npc.ts` (`npcPulseRules`, `sheetPayload`, `validateNpcForm`), `components/bestiary/PulseAbilityEditor.vue` (no lugar do `AbilityListEditor.vue`), `AttackListEditor.vue` (Acerto), `CreatureCard.vue`, `components/table/PulseCombatView.vue` (novo: Defesas, Acerto, Pulsos, ataques e Habilidades de Pulso na mesa), `CreatureSheetView.vue`, `SheetPanel.vue`, `components/npc/NpcSheetForm.vue` e `NpcSheetView.vue`, `views/bestiary/CreatureEditView.vue`, `views/npcs/NpcEditView.vue`, `views/tables/TableView.vue` (`creatureAbility(token, ability, upgrade)`; `updateToken` devolve se salvou), `components/ui/BaseInput.vue` (`nullable`: o número opcional vazio fica vazio, não 0), `domain/tutorial.ts`.
- **O quê:** as fichas seguem os 5 PDFs do autor (Monstros, Mini-Chefes, Chefões/Inteligentes, NPCs Secundários e Importantes). Combate comum: Vitalidade, Defesa Física, Defesa Sobrenatural, Movimento, Valor de Acerto e ataques `{ name, hit, damage, effect }` (`hit` nulo = usa o Valor de Acerto). Habilidade de Pulso `{ name, hit, effect, cost, upgradeCost, upgrade }`: Mini-chefe 1 (custo 1, sem aprimoramento); Chefão até 3 (custo de 1 aos Pulsos; aprimoramento só com Pulso de Brasa, custo de 1 aos Pulsos de Brasa); NPC Importante igual ao Chefão, com Pulso 0, 2 ou 3 e Pulso de Brasa 0 a 2. Habilidades antigas (com `kind`) são lidas: `CENTELHA` sai, `PULSO_BRASA` vira o aprimoramento da habilidade de Pulso seguinte. Na mesa, Usar soma o `cost` em `pulsesUsed` e Aprimorar soma também o `upgradeCost` em `emberPulsesUsed`; a rolagem/chat leva o custo e o Acerto. A redução de dano da Defesa é só mostrada (o dano da aba Combate não a aplica sozinho).
- **Por quê:** pedido do autor em 2026-12-24 ("atualizar essas fichas e deixar exatamente como essas"). Decisões dele: tirar Centelha, Brasa e as habilidades com Centelha do Chefão; tirar as Notas do Mestre do Monstro e do Mini-chefe; manter a DES (iniciativa), a imagem e a categoria do NPC; copiar a Defesa antiga para as duas.
- **Impacto:** migration com perda: `Creature.spark`, `Creature.embers` e as notas de Monstros e Mini-chefes são apagadas (o `deploy/export.sh` guarda a cópia antes). Contrato: `defense`, `spark` e `embers` saem de `/creatures` e `defense` de `/npcs` (o `ValidationPipe` com `whitelist` descarta quem ainda mandar); entram `physicalDefense`, `supernaturalDefense`, `hitValue` (e `pulses`, `emberPulses`, `abilities` nos NPCs); `abilities[].kind` sai. A peça de NPC Importante passa a ter `pulses`/`emberPulses`. Testes: `combat-sheet.spec.ts`, `creature-sheet.spec.ts`, `npc-sheet.spec.ts`, `board.mapper.spec.ts`, `test/creatures.e2e-spec.ts`, `test/npcs.e2e-spec.ts`; frontend `combat-sheet.test.ts`, `bestiary.test.ts`, `npc.test.ts`, `sheet-panel.test.ts`, `gallery-cards.test.ts`, `base-components.test.ts`.

### feat: efeito do uso aprimorado nas habilidades com alvos  (branch `feat/efeito-do-aprimoramento`)
- **Onde:** backend `tables/domain/skill-targeting.ts` (`SkillTargeting.upgradeEffect`, `skillTargetUse`), `tables/dto/skill-targeting.dto.ts` (`upgradeEffect`), `table-play.service.ts` (`useSkill`); frontend `domain/skill-targeting.ts` (espelho: `readSkillTargeting`, `skillTargetUse`, `targetingError`, `targetingPayload`, `targetingSummary`), `components/character/SkillModal.vue`, `components/table/SheetSkillsTab.vue`, `views/tables/TableView.vue`, `domain/character-transfer.ts` (formato v8), `domain/tutorial.ts`.
- **O quê:** o `targeting` (JSON em `Skill` e `CharacterSkill`) ganha `upgradeEffect`: o efeito posto nos alvos quando a habilidade é usada **aprimorada** (`upgrade: true`, só com Brasa). `null` = o aprimorado põe o mesmo `effect`. `skillTargetUse(targeting, upgrade)` diz o que cada uso faz (`{ roll, effect }`): o aprimorado troca o efeito; um uso sem dado nem efeito devolve `null` (o normal de uma habilidade que só tem efeito aprimorada rola sem alvos: o servidor responde 400 "Esta habilidade só tem alvos quando aprimorada" se vierem alvos, e a tela não entra na mira). O `roll` (Dano/Cura) é o mesmo nos dois usos; o dado do aprimorado continua vindo do texto do aprimoramento (`skillUseFormula`). No editor, a chave "Outro efeito ao aprimorar" aparece só com Brasa (`showCosts`) e o texto do aprimoramento preenchido; ligada, começa da cópia do efeito de cima. Fora do RPG Maker, `targetingPayload` não leva o `upgradeEffect`. A mira mostra o resumo do uso escolhido e "(aprimorada)" no nome. Exportação v8 (lê v1–v7; nos v7, `upgradeEffect` = `null`).
- **Por quê:** pedido do autor em 2026-12-14: "como configuramos o aprimoramento no alvo na mira? Na habilidade não configuramos o aprimoramento do efeito". Ele escolheu configurar na própria habilidade (não na hora da mira), para a batalha continuar rápida.
- **Impacto:** sem migration (campo novo dentro do JSON; os guardados sem ele leem `upgradeEffect: null`). Contrato: `targeting.upgradeEffect` opcional na entrada e sempre presente na saída (`null` sem ele). Testes: `skill-targeting.spec.ts` (normalização e `skillTargetUse`), `test/skill-targeting.e2e-spec.ts` (uso normal × aprimorado, efeito só no aprimorado, cópia de classe), `skill-targeting.test.ts`, `character-sheet.test.ts` (`SkillModal`), `character-transfer.test.ts` (v8 e leitura do v7), `classes.test.ts`.

---

## [2.3.0] — 2026-12-14

### docs: versão 2.3.0  (branch `docs/versao-2.3.0`)
- **Onde:** `CHANGELOG.md` (a seção "Próxima versão" vira 2.3.0); este arquivo (o que estava em "Não lançado" vira 2.3.0); `CLAUDE.md` (versão atual); `backend/package.json`, `frontend/package.json` e os dois `package-lock.json` (2.2.0 → 2.3.0).
- **O quê:** marca o lançamento. Os PRs #107 a #109 (fundo com runas, dados e mapas; efeito "Perde a vez"; habilidades com alvos) foram mesclados na `develop`, em ordem, e a `develop` vai para a `main`.
- **Por quê:** pedido do autor em 2026-12-14, depois de testar ("junta as PR e poste do main"). A produção é atualizada a partir da `main`.
- **Impacto:** só documentação e número de versão. A atualização da produção aplica a migration `20261231800000_alvos_das_habilidades`.

### feat: habilidades com alvos (dano, cura e efeito nas peças escolhidas)  (branch `feat/efeitos-nas-habilidades`)
- **Onde:**
  - Banco: migration `20261231800000_alvos_das_habilidades` (`Skill.targeting` e `CharacterSkill.targeting`, JSONB, nulo = sem alvos).
  - Backend: `tables/domain/skill-targeting.ts` (`normalizeSkillTargeting`, `targetsError`, `targetsMessage`, `joinNames`; `SKILL_TARGETS_MAX` = 20), `tables/dto/skill-targeting.dto.ts` (`SkillTargetingDto`, o efeito reusa o `AddEffectDto`), `tables/skill-targeting-json.ts` (`targetingJson`: nulo vira `Prisma.DbNull`), `characters/dto/skill-input.dto.ts` e `classes/dto/class-input.dto.ts` (`targeting`), `characters/character-skills.service.ts` (grava; confere de novo se os alvos ou o tipo mudarem), `classes/domain/class-rules.ts`, `classes.service.ts` (salvar e copiar) e `class.mapper.ts`, `tables/dto/play-input.dto.ts` (`RollDto.targetTokenIds`), `tables/table-combat.service.ts` (`checkSkillTargets`: mesma cena e quem usa pode afetar; `applySkill`: efeito e depois dano/cura, numa gravação otimista por peça; `affect` aceita "nada a mudar"), `tables/table-play.service.ts` (`useSkill` confere os alvos antes de gastar, aplica depois de rolar, guarda `targetRoll`, `targets` e `effect` no `roll.skill`; `pickSkill` leva `targeting` para a Ficha da mesa).
  - Frontend: `domain/skill-targeting.ts` (espelho: `readSkillTargeting`, `targetingError`, `targetingPayload`, `targetingSummary`, `toggleTarget`, `targetsCountLabel`), `domain/token-effects.ts` (`effectFromForm`), `components/table/EffectForm.vue` (campos do efeito tirados do `TokenCombat`, reusados no editor da habilidade), `components/character/SkillModal.vue` ("Alvos na mesa"), `SkillCard.vue` e `table/SheetSkillsTab.vue` (resumo com o ícone de mira), `components/table/SkillAimBar.vue` (barra do modo de mirar), `TableCanvas.vue` (`aimTargets`/`aim`: tocar ou Enter numa peça marca o alvo, sem escolher nem arrastar; mira vermelha), `views/tables/TableView.vue` (`startAiming`, `aimAt`, `confirmAim`, `stopAiming`; Esc cancela; no celular a gaveta fecha e volta), `RollResultView.vue` ("Cura" e o efeito nos alvos), `domain/character-form.ts`, `domain/classes.ts`, `domain/character-transfer.ts` (formato v7), tipos e `domain/tutorial.ts`.
- **O quê:** a habilidade (do personagem ou da classe) pode ter alvos: o que o dado da descrição faz em cada alvo (`DANO`, `CURA` ou `NENHUM`) e um efeito pronto (o mesmo da aba Combate, com "Perde a vez"). Na mesa, **Usar** entra no modo de mirar; ao confirmar, o servidor gasta os custos, rola uma vez e aplica o mesmo resultado em cada peça (peça morta fica de fora; peça com 12 efeitos só não ganha o efeito). A mensagem do chat diz os alvos sem números.
- **Por quê:** pedido do autor em 2026-12-14 ("ao clicar usar em uma habilidade com efeito, escolhemos quais peças serão afetadas, já definido dano/cura ou pular turno… evitando do jogador ou mestre ter que colocar 1 por 1"). Escolhas do autor: aplicar o dano nos alvos (com cura como opção), nas habilidades do personagem e das classes, e escolher os alvos tocando no mapa.
- **Impacto:** migration nova (colunas nulas, nada muda para as habilidades antigas). `POST /tables/:id/rolls` aceita `targetTokenIds` (400 sem alvos na habilidade, repetidos, mais de 20 ou de outra cena; 404 em peça que a pessoa não vê). Exportação `rpgmaker.character` v7 (lê v1 a v6). Testes: `skill-targeting.spec.ts`, `class-rules.spec.ts`, `test/skill-targeting.e2e-spec.ts`, `tests/domain/skill-targeting.test.ts`, `character-transfer.test.ts`, `classes.test.ts`, `character-sheet.test.ts`, `skill-aim-bar.test.ts`, `table-canvas-selection.test.ts` e `roll-result.test.ts`.

### feat: efeito que faz a peça perder a vez na batalha  (branch `feat/pular-turno`)
- **Onde:**
  - Backend: `tables/domain/token-effects.ts` (`TokenEffect.skipTurn`, `normalizeEffect`, `skipTurnEffect`), `tables/domain/initiative.ts` (`combatMessages.skipped`), `tables/dto/combat-input.dto.ts` (`AddEffectDto.skipTurn`, opcional, booleano), `tables/table-combat.service.ts` (`addEffect` guarda; `turnStart` devolve `skipBy`), `tables/table-battle.service.ts` (`change` publica a fila e, se a vez mudou, chama `startTurn`, que agora devolve a fila final; a peça que perde a vez termina o turno sozinha, com um limite de pulos igual ao tamanho da fila).
  - Frontend: `types/table.types.ts` (`TokenEffect.skipTurn`), `domain/token-effects.ts` (`emptyEffect`, `SKIP_TURN_LABEL`, `perTurnLabel`, `effectDetails` com "Perde a vez" primeiro, `effectAriaLabel`), `components/table/TokenCombat.vue` (chave `BaseSwitch` "Perde a vez" no efeito novo), `components/table/EffectList.vue` (o texto do leitor de tela vem de `effectAriaLabel`), `domain/tutorial.ts`.
- **O quê:** o efeito pode ter `skipTurn`. Quando a vez chega numa peça viva com um efeito assim, o servidor aplica o começo do turno (dano/cura por turno, como antes), escreve no chat "X perde a vez (Efeito)." e termina o turno dela (o `turns` dos efeitos cai, como num turno normal). Se a próxima também perde a vez, o pulo continua; depois de pular tantas vezes quanto o tamanho da fila, a vez fica com quem estiver.
- **Por quê:** pedido do autor em 2026-12-14 (efeitos de habilidade com "dano/cura ou pular turno"); este PR é a base do efeito nas habilidades.
- **Impacto:** sem migration (o efeito é JSON em `TableToken.effects`; efeitos antigos leem `skipTurn: false`). A resposta de `end-turn`/`next-round`/início da batalha já vem com a vez depois dos pulos. Testes: `token-effects.spec.ts` ("perde a vez"), `initiative.spec.ts`, `board.mapper.spec.ts`, `test/table-battle.e2e-spec.ts` ("batalha: perde a vez"), `tests/domain/token-effects.test.ts` e `tests/components/token-combat.test.ts`.

### feat: fundo animado com runas, dados e mapas no lugar das brasas  (branch `feat/fundo-de-runas`)
- **Onde:**
  - `domain/embers.ts` → `domain/backdrop.ts`: os desenhos (`GLYPHS`: 13 runas do alfabeto rúnico antigo, d20, d8 e d6 com os pontos, mapa com trilha pontilhada e X, rosa dos ventos; caminhos SVG numa caixa 24 × 24), o sorteio por tipo (`GLYPH_KIND_WEIGHTS`: metade runas, 30% dados, 20% mapas; `pickGlyph`), quantos cabem (`markCount`: um a cada 70 mil px², entre 6 e 18), o nascimento num lugar livre (`spawnMark`, tamanho por tipo em `MARK_SIZES`), a deriva (`stepMark`), o aparecer e sumir (`markAlpha`, suave nas pontas) e a preferência (`backdropEnabled`, `savedBackdropChoice`, que lê também a chave antiga `rpgmaker.embers`).
  - `components/ui/EmberBackground.vue` → `components/ui/RpgBackdrop.vue`: `Path2D` montados uma vez, traço de 1,5 px, pontilhado na trilha do mapa, 30 quadros por segundo (`BACKDROP_FRAME_MS`), parado com a aba escondida.
  - `stores/embers.store.ts` → `stores/backdrop.store.ts` (`useBackdropStore`, `rpgmaker.backdrop`).
  - `assets/main.css`: `--c-embers`/`--embers-opacity` → `--c-backdrop`/`--backdrop-opacity` (dourado, lilás no Roxo, entalhe nas madeiras).
  - `layouts/AppLayout.vue`, `layouts/AuthLayout.vue`, `views/settings/AccountSettingsView.vue` (texto da chave; `backdrop-switch`), `domain/tutorial.ts`, `README.md`, `CLAUDE.md` e `docs/dev/FRONTEND.md`.
- **O quê:** o fundo animado deixa de ser brasas subindo e passa a ser runas, dados e mapas que aparecem num lugar livre, ficam alguns segundos (7 a 12 s de vida) e somem, derivando um pouco para cima; os dados giram devagar.
- **Por quê:** pedido do autor em 2026-12-14 ("não gostei da brasa, altere para runas, dados e mapas RPG aparecendo e sumindo").
- **Impacto:** só visual. A escolha salva na versão com brasas continua valendo. Testes: `tests/domain/backdrop.test.ts` (desenhos, sorteio, lugar livre, ciclo, preferência, store e `BaseSwitch`).

---

## [2.2.0] — 2026-12-14

### docs: versão 2.2.0  (branch `docs/versao-2.2.0`)
- **Onde:** `CHANGELOG.md` (a seção "Próxima versão" vira 2.2.0); este arquivo (o que estava em "Não lançado" vira 2.2.0); `CLAUDE.md` (versão atual); `backend/package.json`, `frontend/package.json` e os dois `package-lock.json` (2.1.0 → 2.2.0).
- **O quê:** marca o lançamento. Os PRs #101 a #104 (ficha em tempo real na mesa, NPCs e Bestiário em cartões com a categoria do NPC, cor por menu e o cursor de mão, fundo animado) foram mesclados na `develop`, em ordem, e a `develop` vai para a `main`.
- **Por quê:** pedido do autor em 2026-12-14 ("junte na develop e na main como 2.2.0"). A produção já roda esse código desde o mesmo dia (`BRANCH=feat/fundo-de-brasas`, com a migration `20261231700000_categoria_dos_npcs`).
- **Impacto:** só documentação e número de versão.

### feat: fundo animado de brasas subindo  (branch `feat/fundo-de-brasas`)
- **Onde:**
  - `domain/embers.ts` (novo): a preferência (`embersEnabled`, `EMBERS_STORAGE_KEY`), quantas brasas cabem na área (`emberCount`: uma a cada 28 mil px², entre 10 e 48), nascimento, passo, balanço, brilho e fim de cada brasa (`spawnEmber`, `stepEmber`, `emberDrawX`, `emberAlpha`, `isEmberGone`), a leitura da cor (`parseRgbTriplet`), o limite de densidade de pixels (`MAX_EMBER_DPR`) e o maior passo de tempo (`MAX_FRAME_SECONDS`).
  - `components/ui/EmberBackground.vue` (novo): `<canvas>` num `<div>` sem cliques. O brilho é desenhado uma vez (gradiente radial) e copiado com `drawImage`. Para com a aba escondida (`visibilitychange`), acompanha o tamanho (`ResizeObserver`) e refaz a cor ao trocar o tema.
  - `stores/embers.store.ts` (novo): a escolha, salva no aparelho (`rpgmaker.embers`).
  - `composables/useReducedMotion.ts`: `prefersReducedMotion()` exportado, usado pelas duas stores (saiu a cópia do `dice3d.store.ts`).
  - `components/ui/BaseSwitch.vue` (novo, saiu do `TableSettings`): a chave com nome e explicação, usada nos Dados 3D e no Fundo animado.
  - `layouts/AppLayout.vue` (fundo fixo ao lado do menu, fora da Mesa) e `layouts/AuthLayout.vue`. `views/settings/AccountSettingsView.vue` (chave na aba Tema, com o aviso de "reduzir movimento").
  - `assets/main.css`: `--c-embers` e `--embers-opacity` por tema.
  - `domain/tutorial.ts` (Configurações), `README.md`, `CLAUDE.md` e `docs/dev/FRONTEND.md`.
- **O quê:** brasas subindo atrás do conteúdo em todas as telas menos a Mesa, com a cor do tema. Ligado por padrão, menos em quem pede "reduzir movimento" (como os Dados 3D); a chave fica em Configurações → Tema.
- **Por quê:** pedido do autor em 2026-12-14 ("da pra colocar um fundo animado que lembre rpg na tela?"). Ele escolheu "brasas subindo", em todas as telas menos a Mesa, com a chave em Configurações e desligado com "reduzir movimento".
- **Impacto:** só visual. Até 48 brasas por quadro, num canvas com no máximo 1,5× de densidade, parado com a aba escondida. No PC do autor (Windows com "reduzir movimento") o fundo começa desligado. Testes: `tests/domain/embers.test.ts` (regras, store e `BaseSwitch`); `table-settings.test.ts` segue passando com o `BaseSwitch`.

### feat: uma cor e um ícone para cada menu, e o cursor de mão nos botões  (branch `feat/cor-por-menu`)
- **Onde:**
  - `domain/sections.ts` (novo): `SECTION_KEYS`, `SECTIONS` (nome, ícone, caminho e o nome da cor de cada menu), `NAV_SECTIONS` e `sectionForPath(path)`.
  - `assets/main.css`: `--c-sec-*` por tema (`:root`, `.dark`, `.dark.roxo`, madeira escura e madeira clara, com o `.frame` e o `.wood` invertidos nas madeiras); `[data-section=…]` liga `--c-section`, refeito em `.frame` e `.wood`; `--color-section` no `@theme inline` (`text-section`, `bg-section/12`…; sem seção, o destaque); regra de `cursor: pointer` (botões, papéis de botão, `select`, `summary`, caixas de marcar) e `not-allowed` nos desligados, no `@layer base`. Saiu o `--wood-on-active`, que ficou sem uso.
  - `components/ui/PageTitle.vue` (novo): título com o ícone do menu na cor dele. Usado nas listas (Personagens, Mesas, Mundos, Sistemas, Classes, NPCs, Bestiário), no Tutorial, em Configurações e nos formulários de personagem, classe, NPC, criatura, sistema e mundo.
  - `layouts/AppLayout.vue`: o menu vem de `NAV_SECTIONS`; cada item com `data-section` e o ícone `text-section`; o aberto com `bg-section/15` e o risco na cor; o `<main>` com o `data-section` da página. Saiu o ramo "Em breve", sem uso.
  - Detalhes na cor do menu: `components/ui/SectionTitle.vue` (losango e texto), `GalleryCard.vue` (borda ao passar o mouse), `CharacterCard.vue` (selo do Grau), `views/{tables/TableList,worlds/WorldList,systems/SystemList}View.vue` (ícone, borda e título ao passar o mouse) e `views/classes/ClassListView.vue` (faixa de cima).
  - `README.md`, `CLAUDE.md` e `docs/dev/FRONTEND.md`.
- **O quê:** cada menu tem uma cor e um ícone próprios (Personagens azul, Mesas verde, Mundos turquesa, Sistemas roxo, Classes dourado, NPCs laranja, Bestiário vermelho; Tutorial e Configurações neutros), no título da página, no menu lateral e nos detalhes dos cartões. Todo botão mostra a mão; os desligados, o "não pode".
- **Por quê:** pedido do autor em 2026-12-14 ("coloque um estilo único para cada aba"; ele escolheu "cor e ícone por menu" e as cores) e "alguns botões… não têm o pointer… verifique todos os botões" (o Tailwind v4 deixa o cursor comum nos botões; uma regra só resolve o app todo, e quem precisa de outro cursor, como arrastar ou a ferramenta da Mesa, continua com a sua classe `cursor-*`, que vence a base).
- **Impacto:** só visual; nenhuma regra muda. As cores ficam ≥ 4,5:1 sobre o cartão de cada tema. Testes: `tests/domain/sections.test.ts` (caminhos, menus, cores e o `PageTitle`).

### feat: NPCs e Bestiário em cartões, com a categoria do NPC  (branch `feat/npcs-e-bestiario-em-cartoes`)
- **Onde:**
  - Backend: migration `20261231700000_categoria_dos_npcs` (enum `NpcCategory` VILAO/ALIADO/NEUTRO, `Npc.category` com padrão NEUTRO); `npcs/domain/npc-rules.ts` (`NPC_CATEGORIES`, `DEFAULT_NPC_CATEGORY`); `dto/npc-input.dto.ts` (`category`, `@IsIn`); `npcs.service.ts` (criar com o padrão; editar sem ela mantém); `npc.mapper.ts` (`category`).
  - Frontend: `components/ui/GalleryCard.vue` e `GalleryGrid.vue` (novos, saíram do `CharacterCard`: imagem `portrait` 3:4 ou `landscape` 4:3, selo, Editar/Excluir, `accent` na borda e na faixa; a grade com `@container`); `layouts/AppLayout.vue` (`gallery`: `max-w-[80.75rem]`, 4 cartões de 18rem + as margens); `CharacterCard.vue` refeito sobre o `GalleryCard` (o selo passou a `character-badge`); `components/npc/NpcCard.vue` e `components/bestiary/CreatureCard.vue` (novos); `views/npcs/NpcListView.vue`, `views/bestiary/BestiaryView.vue` e `views/characters/CharacterListView.vue` (`AppLayout gallery` + `GalleryGrid`); `views/npcs/NpcEditView.vue` (Categoria em `ChoiceCards`); `components/ui/ChoiceCards.vue` (`selectedClass` e `dotClass` por opção); `components/npc/NpcSheetView.vue` (selo da categoria); `domain/npc.ts` (`NPC_CATEGORIES`, `CATEGORY_INFO`, `npcCategory`; formulário e envio; a busca acha pela categoria); `domain/bestiary.ts` (`KIND_STYLE`); `assets/main.css` (`--color-npc-villain|ally|neutral` = perigo, informação e Brasa de cada tema); `types/npc.types.ts`.
  - `domain/tutorial.ts` (NPCs e Bestiário), `README.md`, `CLAUDE.md`, `docs/dev/BACKEND.md`, `docs/dev/FRONTEND.md`.
- **O quê:** os NPCs e o bestiário viram galerias como a de Meus personagens (2, 3 ou 4 por linha, cartão de até 18rem); o bestiário com a foto mais baixa (4:3). O NPC ganha uma categoria (Vilão, Aliado ou Neutro), escolhida no formulário, que pinta o selo, a borda e a faixa do cartão (vermelho, azul e âmbar) e aparece na ficha de NPC (só o Mestre vê). A categoria não vai para a peça.
- **Por quê:** pedido do autor em 2026-12-14 ("na aba npc, faça o mesmo estilo dos personagens, coloque categoria de vilão, aliado, neutro… com cores específicas"; "a parte de monstros também, mas deixe a altura das fotos menores"). Ele escolheu as cores vermelho, azul e âmbar. A categoria é separada da "Relação com o grupo" da ficha do RPG Maker: ela é o papel do NPC na história e vale para todos os sistemas.
- **Impacto:**
  - Migration nova (coluna com padrão, sem perda de dados). A API aceita e devolve `category` nos NPCs.
  - Testes: `npc-rules.spec.ts`, `test/npcs.e2e-spec.ts` (padrão, edição, 400), `npc.test.ts` (formulário, envio, busca, cores), `gallery-cards.test.ts` (NpcCard e CreatureCard) e `CharacterCard.test.ts`.

### fix: ficha salva na tela do personagem atualiza a mesa em tempo real  (branch `fix/ficha-em-tempo-real-na-mesa`)
- **Onde:**
  - Backend: `tables/table-sheet-sync.service.ts` (novo: `TableSheetSync.characterSaved(characterId, byUserId, { tokens })`, exportado pelo `TablesModule`); `tables/realtime/table-events.ts` (`sheetChanged(..., fromEditor)`); `characters/characters.service.ts` (`update` e `updatePhotoUrl` → `tokens: true`); `characters/character-skills.service.ts` (criar, editar e apagar → `tokens: false`); `characters/characters.module.ts` (comentário).
  - Frontend: `domain/sheet-sync.ts` (novo: `shouldReloadSheet`, `SHEET_RELOAD_DELAY_MS` = 300); `views/tables/TableView.vue` (`onSheetChanged` usa a regra e `reloadSheetSoon` junta os avisos numa recarga); `composables/useTableRealtime.ts` (tipo `SheetChangedNotice`).
  - `CLAUDE.md`, `docs/dev/BACKEND.md` (eventos do servidor).
- **O quê:** salvar a ficha fora da mesa (os dados, a foto e as habilidades) avisa as mesas onde o personagem tem peça: `sheet:changed { characterId, byUserId, fromEditor: true }`, uma vez por mesa, e, menos nas habilidades (que não aparecem na peça), `token:updated` de cada peça (nome, foto, Grau, classe e máximos), com o público da cena (`audienceOf`). Na mesa, a Ficha aberta recarrega com o `fromEditor` até para quem salvou, já que a mesa pode estar noutra aba ou aparelho; sem ele, continua ignorando os próprios avisos (o que se muda na mesa já aparece no painel). O editor salva a ficha, cada habilidade e a foto em chamadas separadas, então a recarga espera 300 ms para juntá-las. Falha ao avisar não desfaz o que foi salvo (só registra no log).
- **Por quê:** o autor pediu em 2026-12-14 para verificar se a ficha atualiza em tempo real na mesa. Não atualizava: só as ações feitas na própria mesa e a edição de classes avisavam, então a peça e a Ficha ficavam com os dados antigos até recarregar a página. O teste com o WebSocket não recebeu nenhum aviso ao salvar a ficha, criar ou apagar uma habilidade.
- **Impacto:**
  - Sem migration. O `sheet:changed` ganha o campo opcional `fromEditor`; quem não o conhece continua funcionando.
  - Testes: `table-sheet-sync.service.spec.ts` (um aviso por mesa, peças com o público da cena, habilidades só na Ficha, falha sem erro), `test/tables.realtime.e2e-spec.ts` (o Mestre recebe a peça renomeada e o aviso da Ficha; criar habilidade avisa a Ficha) e `sheet-sync.test.ts`.

---

## [2.1.0] — 2026-12-14

### docs: versão 2.1.0  (branch `docs/versao-2.1.0`)
- **Onde:** `CHANGELOG.md` (a seção "Próxima versão" vira 2.1.0; sai o "Em breve", porque as fichas montadas pela tela e os Mundos já existem); este arquivo (o que estava em "Não lançado" vira 2.1.0); `CLAUDE.md` (versão atual); `backend/package.json`, `frontend/package.json` e os dois `package-lock.json` (2.0.0 → 2.1.0).
- **O quê:** marca o lançamento. Os PRs #74 a #98 (a pilha desde as regras oficiais até os personagens em cartões) foram mesclados na `develop`, em ordem, e a `develop` vai para a `main`.
- **Por quê:** pedido do autor em 2026-12-14 ("junte os PRs na develop e na main"); ele escolheu o número 2.1.0. A produção já roda esse código desde o mesmo dia (`BRANCH=feat/personagens-em-cartoes`, com as 7 migrations novas).
- **Impacto:** só documentação e número de versão.

### feat: Meus personagens em cartões com retrato grande e busca pelo nome  (branch `feat/personagens-em-cartoes`)
- **Onde:**
  - Backend: `characters/domain/list-filter.ts` (novo, puro: `characterListWhere`, `searchTerm`, `CHARACTER_SEARCH_MAX` = 60), usado em `characters.service.ts` (`list`); `dto/list-characters.query.ts` ganha `search` (`@IsString`, `@MaxLength(60)`); `characters.controller.ts` passa o `search`.
  - `frontend/src/domain/character-list.ts` (novo): `searchQuery`, `characterSubtitle`, `CHARACTER_SEARCH_MAX`, `CHARACTER_SEARCH_DELAY_MS`.
  - `api/characters.api.ts`: `getAll(..., search)` e `CHARACTERS_PER_PAGE` = 12. `stores/character.store.ts`: `search`.
  - `components/character/CharacterCard.vue`: refeito como cartão de galeria. Em cima, o retrato `aspect-[3/4]` (sem foto, a inicial sobre a cor do arquétipo), o selo do Grau e Editar/Excluir (`z-10`, por cima do link que cobre o cartão). Embaixo, o nome, raça · classe, uma linha da história e o pé com os recursos e os ícones do sistema e do mundo.
  - `views/characters/CharacterListView.vue`: a busca (`BaseInput`, com espera de 300 ms, volta à página 1), a galeria e os filtros lado a lado no celular. A galeria fica num `@container`: as colunas seguem a largura da lista, não a da tela (2; 3 a partir de `@xl`, 36rem; 4 a partir de `@4xl`, 56rem), porque o menu lateral aparece no meio do caminho. A página inteira tem `max-w-[75.75rem]` (4 cartões de 18rem + os espaços) e fica centralizada: em telas grandes o cartão para em 18rem (a pedido do autor: 4 por linha, com um tamanho máximo).
  - `domain/tutorial.ts` (Personagens), `README.md`, `CLAUDE.md`, `docs/dev/BACKEND.md`.
- **O quê:** a lista de personagens vira uma galeria de cartões com o retrato grande, o nome e uma linha de descrição, com a busca e os botões em cima.
- **Por quê:** pedido do autor em 2026-12-14 (imagem de referência de uma lista de personagens). Ele escolheu "Personagens nesse estilo". A busca vai ao servidor porque a lista é paginada: no navegador, ela acharia só os da página aberta.
- **Impacto:**
  - Sem migration. A rota ganha um parâmetro opcional; o padrão do backend continua 6 por página, e o app pede 12.
  - A busca não ignora acentos ("iris" não acha "Íris"): o Postgres compara com `ILIKE`, sem a extensão `unaccent`.
  - Testes: `list-filter.spec.ts`, `characters.e2e-spec.ts` (busca, total e limite), `CharacterCard.test.ts`, `character-list.test.ts` e `character.store.test.ts` (busca).

### feat: Mesa com tudo da peça na Ficha, Visão em cima das ferramentas, batalha no canto de cima e Ctrl+C / Ctrl+V  (branch `feat/mesa-ficha-fixa`)
- **Onde:**
  - `components/table/TokenCard.vue`, `composables/useMovablePanel.ts` e `tests/components/token-card.test.ts`: apagados. `domain/panel-layout.ts`: saem `clampPlace`, `clampHeight`, `isCustomLayout` e `PANEL_LAYOUT.margin` (só o cartão usava; o formato salvo continua o mesmo).
  - `components/table/SheetPanel.vue`: props `isMaster`, `isMine`, `ownerName`, `creature`, `npc` e `npcFields`; emits `death`, `center`, `duplicate`, `remove`, `attack` e `ability`; abas: personagem que você controla → as 4; criatura do bestiário ou NPC que você controla (o Mestre) → **Ficha** (`CreatureSheetView`/`NpcSheetView`) + **Combate**; o resto → só o Combate (`shownTab` cai na primeira aba que a peça tem). No topo: selo "Morto", "Cópia", o dono do personagem de outra pessoa e a ocupação do NPC. Sai o parágrafo "Toque num atributo ou perícia…"; as dicas vão para o slot `#tips`.
  - `components/table/SheetTokenActions.vue` (novo): tamanho (− e +), centralizar, duplicar, a ficha completa e tirar, em ícones com `data-tip`, no pé do cartão do topo da Ficha.
  - `components/table/TokenCombat.vue`: a faixa da morte (`token-death`, Morreu/Reviver só do Mestre), prop `isMaster` e emit `death`; a dica de "Mais opções" foi para o (i) da Ficha.
  - `components/table/TokenVisionPicker.vue`: vira a barra `hud` em cima da `BoardToolbar` (sem o número para digitar; as setas do teclado mudam de 1 em 1), com a trilha desenhada e as marcas de `VISION_MARKS` (`domain/fog.ts`: 12, 24, 36 e 48).
  - `components/table/TableDrawer.vue`: slot `tips` + prop `tipsTitle`, com o botão (i) (`panel-tips-toggle`) e o cartão `panel-tips`, fechado ao abrir. `ChatPanel.vue` passa a usá-lo; `BattlePanel`, `CampaignPanel`, `JournalTab`, `ScenesPanel`, `TableSettingsPanel`, `TablePlayersTab`, `PiecesPanel`, `SheetSkillsTab` e `SheetStatusEditor` levam as descrições para lá (ou as tiram, como o texto da rodada na Batalha).
  - `components/table/TableCanvas.vue`: `tapToken` (dois toques na mesma peça em até `DOUBLE_TAP_MS` = 350 ms → `pick` + emit `open`); Enter na peça já escolhida emite `open`.
  - `domain/selection.ts`: `DOUBLE_TAP_MS`, `isDoubleTap`, `copyPasteShortcut` e `tokensToPaste`.
  - `views/tables/TableView.vue`: sem o `TokenCard`; `sheetOptions` = as peças que você controla, `sheetFull` = personagem que você controla; `sheetCreature`/`sheetNpc` (no lugar de `selectedCreature`/`selectedNpc`); `openSheetFor`; o `watch(selectedToken)` troca a Ficha em qualquer aba; `duplicateTokens` (uma cópia por vez, as cópias ficam escolhidas) e o atalho `onCopyPasteKey` (não age ao digitar nem com texto marcado); os avisos do Mestre e a `BattleBar` (`tips-down`) num contêiner no alto do mapa.
  - `components/table/BattleBar.vue`: botões numa linha só (`whitespace-nowrap`) e a dica da iniciativa alinhada à direita.
  - `domain/dice-tray.ts`: `dieShape` > 20 → `d20` (o d100 deixa de usar o d10). `DieFaceView.vue`: comentário.
  - `components/settings/ShortcutSettings.vue`: os atalhos fixos (Ctrl+C, Ctrl+V e Ctrl+Z). `SheetPicker.vue`, `BoardToolbar.vue`, `EffectList.vue`, `TokenPortrait.vue`, `domain/table-panels.ts`: textos e comentários.
  - `domain/tutorial.ts` (Bestiário, NPCs, Tabuleiro, Peças, Combate, Batalha, Névoa, Paredes e Chat), `README.md`, `CLAUDE.md`, `docs/dev/FRONTEND.md`.
- **O quê:** o cartão solto da peça sai e tudo vai para a Ficha fixa (dois toques abrem). A Visão vira uma barra com marcas em cima das ferramentas e a barra da batalha vai para o canto de cima, à direita. Ctrl+C / Ctrl+V duplicam as peças escolhidas. As descrições dos painéis vão para o (i). No chat, os dados maiores que o d20 usam o desenho dele.
- **Por quê:** pedido do autor em 2026-12-14 ("a parte circulada por vermelho não deve mais existir. Toda parte de ficha e combate ficará na aba fixa"; "mantenha a interface mais limpa possível"). Nas perguntas, ele escolheu: tudo na Ficha; um toque seleciona e dois toques abrem a Ficha; o Ctrl+V cola ao lado da original.
- **Impacto:**
  - Sem backend: o Ctrl+V usa a mesma rota do Duplicar (`POST …/tokens/:tokenId/copy`), uma vez por peça.
  - A chave `rpgmaker.table.layout.token-card` do navegador deixa de ser usada (fica lá sem efeito).
  - O número para digitar a Visão saiu: o mesmo valor (0 a 60, de 1 em 1) continua pela barra e pelas setas do teclado.
  - Testes: `selection.test.ts` (toque duplo, Ctrl+C/V), `token-vision-picker.test.ts` (novo), `sheet-panel.test.ts` (criatura, NPC, ações, morte e dicas), `table-drawer.test.ts` (dicas), `battle-panel.test.ts`, `chat-panel.test.ts`, `roll-result.test.ts`, `dice-tray.test.ts` e `panel-layout.test.ts`.

### feat: visual Moderno da Mesa no app todo nos temas Claro e Escuro  (branch `feat/estilo-moderno-no-app`)
- **Onde:**
  - `frontend/src/assets/main.css`: os tokens `--c-*` do `:root` e do `.dark` passam a ser a paleta da Mesa, com o seletor junto de `html.vtt` (o bloco antigo da Mesa no fim do arquivo saiu); blocos "só da página" com `--board-line: transparent`, o menu liso (`--wood-*`, `--wood-edge`, `--wood-logo`, `--wood-on-active`) e as fontes (`--f-display`, `--f-decorative`); `@theme inline` com `--font-display: var(--f-display)` e `--font-decorative: var(--f-decorative)`; os veios do `.wood` só em `:is(.roxo, .madeira, .madeira-clara)`; bloco `.roxo, .madeira, .madeira-clara` com Cinzel, a borda escura e o logo branco; `--wood-line`/`--wood-active` explícitos nas madeiras (antes vinham do claro/escuro); `letter-spacing: normal` e a seleção azul nos temas Moderno e na Mesa.
  - `layouts/AppLayout.vue`: borda do menu em `var(--wood-edge)` e o item ativo em `var(--wood-on-active)`. `components/ui/AppWordmark.vue`: o logo do menu com `.wood-logo`. `components/ui/BaseButton.vue`: comentário.
  - `stores/theme.store.ts`: `BROWSER_BAR_COLORS` do `dark` (`#0f1621`) e do `light` (`#f7f9fc`); `index.html`: o `theme-color` inicial.
  - `views/settings/AccountSettingsView.vue`: miniaturas do Claro e do Escuro e o aviso `table-look`.
  - `domain/tutorial.ts` (Conta), `README.md`, `CLAUDE.md`, `docs/dev/FRONTEND.md`.
- **O quê:** Claro e Escuro deixam o visual de mesa de jogo (cinza neutro, latão, madeira, grade e Cinzel) e passam a usar o visual Moderno da Mesa no app todo. Roxo, Madeira escura e Madeira clara não mudam (conferido nas capturas de tela), e a Mesa também não.
- **Por quê:** pedido do autor em 2026-12-14 ("replique o estilo no app todo"); entre as opções, ele escolheu "Claro e Escuro viram Moderno", mantendo o Roxo e as madeiras.
- **Impacto:**
  - Só visual: sem backend, sem mudança de componentes ou regras.
  - Os componentes continuam usando só os tokens.
  - Quem estava no Claro ou no Escuro vê o app azul-marinho na próxima vez que abrir.
  - Teste: `theme.store.test.ts` (cores da barra do navegador).

### feat: Mesa com dados 3D (three.js) e cada dado desenhado no chat  (branch `feat/mesa-dados-3d`)
- **Onde:**
  - `frontend/package.json`: `three` 0.187 (e `@types/three` no dev).
  - `domain/dice-3d.ts` (novo, puro): tipos dos dados (`d10t`/`d10u` = o d100 em dois d10), números de cada face (`DICE3D_LABELS`), `toDice3D` (faces do servidor → dados 3D, no máximo `MAX_DICE3D` = 12), `allIn3D`, posições (`dice3DLayout`/`dice3DBounds`), tempos (`DICE3D_THROW_MS`, `DICE3D_STAGGER_MS`, `dice3DSettleMs`), curvas (`easeOutCubic`, `bounceHeight`) e a preferência (`dice3DEnabled`, chave `rpgmaker.dice3d`).
  - `components/table/dice3d/dice-geometry.ts` (novo): os sólidos (tetraedro, cubo, octaedro, trapezoedro pentagonal montado à mão para o d10, dodecaedro e icosaedro), faces agrupadas pela normal, coordenadas do atlas por face e `faceUpRotation` (a face sorteada para a câmera, com o número em pé).
  - `components/table/dice3d/dice-scene.ts` (novo): `WebGLRenderer` transparente, câmera que enquadra os dados, atlas dos números num `<canvas>` por tipo e cor (6 e 9 sublinhados, menos no d6), animação do arremesso (entra por baixo, quica e desacelera até a rotação final) e para o `requestAnimationFrame` quando todos param.
  - `components/table/Dice3DOverlay.vue` (novo): `<canvas>` `pointer-events-none` sobre o mapa; `import()` do three.js quando a Mesa abre (pedaço separado no build) e a cena só na primeira rolagem; sem WebGL, emite `failed`.
  - `stores/dice3d.store.ts` (novo) e `components/settings/TableSettings.vue` (novo, aba **Mesa** em `AccountSettingsView`, chave `role="switch"`).
  - `views/tables/TableView.vue`: `dice3DOn` (preferência e sem falha), `dice3DRoll`; em 3D, o cartão espera `dice3DSettleMs`; `hideDice` limpa o 3D; se o 3D falhar no meio, o cartão volta aos dados desenhados.
  - `components/table/DiceRollOverlay.vue`: `DiceShow.dice3d` (`all`/`some`): some enquanto o 3D rola e depois fica em `top-[74%]`, sem a fileira de dados quando todos estão em 3D; sem o aviso de "reduzir movimento" em 3D.
  - `components/table/DieFaceView.vue`: um contorno e as facetas por formato (d4, d6, d8, d10, d12, d20), com `label=""` para o desenho sem número. `RollResultView.vue`: vários dados viram um desenho com "×N". `domain/dice-tray.ts`: `dieShape(100)` = `d10`.
  - `domain/tutorial.ts` (Conta e Chat), `README.md`, `CLAUDE.md`, `docs/dev/FRONTEND.md`.
- **O quê:** as rolagens da mesa passam a mostrar dados 3D girando sobre o mapa, que param na face sorteada pelo servidor; o cartão do resultado aparece embaixo deles. Configurações ganha a aba Mesa com a chave Dados 3D. No chat, cada dado ganha o desenho do seu formato.
- **Por quê:** pedido do autor em 2026-12-14 ("um dado 3D rodando na tela", com todos os dados do d20 para baixo; "os outros dados no chat ficou feio"). A chave em Configurações foi a opção escolhida por ele.
- **Impacto:**
  - Sem backend nem migration. O sorteio continua no servidor (o 3D só gira até a face sorteada).
  - O three.js fica num pedaço à parte (`dice-scene-*.js`, ≈ 535 kB, 135 kB gzip), baixado só ao abrir a Mesa com os Dados 3D ligados; o Vite avisa do tamanho do pedaço, sem efeito no resto do app.
  - Sem WebGL (aparelho antigo ou bloqueado), a Mesa volta sozinha aos dados desenhados.
  - Testes: `dice-3d.test.ts`, `dice-geometry.test.ts` (faces de cada sólido, atlas dentro da imagem, cada face virada para a câmera com o número em pé), `dice3d-overlay.test.ts` (sem WebGL → `failed`), `table-settings.test.ts` (chave e "reduzir movimento"), `dice-roll-overlay.test.ts` (cartão com 3D) e `roll-result.test.ts` (formatos e ×N).

### feat: Mesa com Peças em abas, cores na fila da batalha, Visão em barra (só com névoa) e ajustes do celular  (branch `feat/mesa-ajustes-pecas-visao`)
- **Onde:**
  - `components/table/TokenCard.vue`: sem a linha de combate (`token-combat-row`, o emit `combat` e o `EffectList`); prop `fogOn`, e a Visão só com ela.
  - `views/tables/TableView.vue`: o cartão com `relative z-10`; sai o `openCombat` e entra um `watch(selectedToken)` que troca a Ficha na aba Combate; `fog-on`; `members` no `BattlePanel`; saem a bandeja (`diceOpen`, `rollTray`, `tumbleUntil`) e as props de presença da `TableTopBar`.
  - `components/table/EffectBadge.vue`: `xs` sólido (`bg-danger`/`bg-success`, `ring-surface`); `TableCanvas.vue` sem o fundo extra.
  - `components/table/TableTopBar.vue`: sem as bolinhas (`topbar-players`; props `members`/`online`); título `max-sm:hidden` e ponto de "conectando" no menu. `domain/table.ts`: sai `onlinePresence`.
  - `components/table/TablePanelBar.vue`: no celular, `flex-1 justify-between` + `scrollbar-none` (utilitário novo em `assets/main.css`).
  - `components/table/BoardToolbar.vue`: sem Dados (`DiceTray`, model `dice`, prop `rolling`, emit `roll-dice`); a linha principal é `flex-nowrap` no celular, com `justify-center-safe`, rolagem sem barra e botões de 32 px (`rowButton`). `components/table/DiceTray.vue` apagado.
  - `domain/dice-tray.ts`: saem `DICE_TRAY`, `clampDiceCount`, `trayFormula` e `pendingFaces`. `domain/dice.ts`: `CHAT_DICE = [4, 6, 8, 10, 12, 20]` (sai `ROLL_DICE`).
  - `components/table/TokenVisionPicker.vue`: barra `range` 0–60 + número, com `draft` local até a visão salva chegar. `domain/fog.ts`: sai `VISION_CHOICES`.
  - `components/table/PiecesPanel.vue`: abas com `PanelTabs` (`piecesTabs`/`PiecesTab` em `domain/table-panels.ts`; a última aba fica num `ref` do módulo); Criatura avulsa (`pieces-loose-creature`) embaixo de todas.
  - `components/table/BattlePanel.vue`: faixa `border-l-4` e etiqueta (`combatant-who`) na cor de `combatantColor` (`domain/battle.ts`, com `combatantKind` e `COMBATANT_KIND_LABELS`); a lista "Quem entra" mostra NPC como NPC.
  - `domain/tutorial.ts` e `components/tutorial/TutorialAnimation.vue` (Peças, Combate, Batalha, Cenas, Paredes, Chat, Jogadores, Tabuleiro); `README.md`, `CLAUDE.md`, `docs/dev/FRONTEND.md`.
- **O quê:**
  - o combate sai de vez do cartão da peça, que passa a ficar acima da barra da batalha;
  - os ícones de efeito no mapa ficam sólidos;
  - Peças vira abas;
  - a fila da batalha ganha as cores;
  - os dados saem da barra de ferramentas (no chat, d4 a d20);
  - a Visão vira barra e só aparece com névoa;
  - a barra de cima perde as bolinhas de presença e, no celular, o nome;
  - a barra de ferramentas não quebra a linha no celular.
- **Por quê:** pedidos do autor em 2026-12-14, com imagens:
  - "pedi para tirar essa aba" (o combate no cartão) e "ficou por cima" (a barra da batalha sobre o cartão);
  - "o ícone dos efeitos está estranho";
  - "remova o ícone da parte de jogadores";
  - "coloque abas um do lado do outro com ícones… mantenha apenas as criaturas avulsas em todas as abas";
  - "coloque as cores dos jogadores, para monstros vermelho e para NPC laranja";
  - "remova dados" da barra e "todos os dados de 20 para baixo";
  - "a parte de visão… deve aparecer apenas quando a névoa tiver ligada… uma barra";
  - "no celular… remova o nome da mesa" e "ajuste para não quebrar".
  - Nas perguntas, ele escolheu a aba própria "Na mesa" e a barra deitada.
- **Impacto:**
  - Só frontend, sem migration nem mudança de API.
  - Removidos: a bandeja de dados (a rolagem livre segue pelo chat e pela fórmula), `onlinePresence`, `VISION_CHOICES` e os helpers da bandeja.
  - Testes:
    - `token-card.test.ts`: cartão sem combate; barra da Visão, prévia, salvar, 0 = só a peça, número, sem névoa;
    - `pieces-panel.test.ts`: abas, conteúdo por aba, Criatura avulsa em todas, Na mesa;
    - `battle-panel.test.ts` e `battle.test.ts`: cores;
    - `table-top-bar.test.ts`: sem presença, título escondido no celular, ponto de conexão;
    - `board-toolbar.test.ts`: sem Dados, uma linha no celular;
    - `chat-panel.test.ts`: d4 a d20;
    - `table-panels.test.ts`: `piecesTabs`;
    - `fog.test.ts`, `dice-tray.test.ts` e `table.test.ts`: sem os helpers removidos.

### feat: Combate na Ficha (aba `combat`), efeitos com ícones e dano/cura/efeitos para qualquer membro  (branch `feat/mesa-combate-na-ficha`)
- **Onde:**
  - **Backend:** `tables/domain/table-policy.ts` (`canAffectToken`: Mestre ou Jogador); `table-access.service.ts` (`affectableToken`: membro que vê a cena da peça, 404 fora dela); `table-combat.service.ts` (`hit`, `addEffect` e `removeEffect` passam por `affect`, que devolve `tokenForViewer`; `setDeath` continua só do Mestre; o escudo continua no `PATCH …/tokens/:tokenId`, de quem controla); `domain/token-effects.ts` (`EFFECT_ICONS`, `TokenEffect.icon`, `normalizeEffect` guarda só ícone da lista, senão `null`); `dto/combat-input.dto.ts` (`AddEffectDto.icon` opcional, `IsIn(EFFECT_ICONS)`);
  - **Frontend:** `domain/table-panels.ts` (`combat` em `TABLE_PANEL_IDS` e `SHEET_TABS`, rótulo "Combate"); `domain/shortcuts.ts` (X); `domain/token-effects.ts` (`EFFECT_PRESETS` = ícone, nome e tipo; `effectIconName`, `pickPreset`, `effectDetails`, `effectTooltip`, `perTurnBadge`; `emptyEffect` com `icon: null`); `types/table.types.ts` (`EffectIcon`, `TokenEffect.icon`); `components/ui/AppIcon.vue` (flask, droplet, snowflake, zap, ghost, frown, arrow-down-line, trending-down, trending-up, target, wind);
  - `components/table/EffectBadge.vue` (novo: bolinha do efeito e o selo do dano/cura por turno), `EffectList.vue` (novo: a lista com a dica alinhada pela borda, tocável ou só de ver), `TokenPortrait.vue` (novo: retrato da peça, tirado do `TokenCard`); `TokenCombat.vue` (dano/cura para todos, escudo só com `canControl`, efeitos em ícones com o quadro de detalhes e "Tirar", formulário com a grade de ícones, duração, por turno e "Mais opções"); `SheetPanel.vue` (props `others`, `fullSheet`, `canControl`, `showHp`, `combatBusy`; cartão da peça sem ficha; aba Combate; abas `stacked` com quatro; só o título "Combate" quando é a única); `SheetPicker.vue` ("Peça", com "Fichas" e "Outras peças (só o Combate)"); `PanelTabs.vue` (`stacked`); `TokenCard.vue` (sem o bloco Combate: os efeitos em ícones e o botão `combat`); `TableCanvas.vue` (ícones `xs` no canto da peça); `views/tables/TableView.vue` (`sheetOthers`, `sheetFull`, `openCombat`; `loadSheet` não busca a ficha das outras peças); `assets/main.css` (`data-tip-start`);
  - `domain/tutorial.ts` (Combate, Ficha, Tabuleiro), `README.md`, `CLAUDE.md`, `docs/dev/BACKEND.md`, `docs/dev/FRONTEND.md`.
- **O quê:** o combate saiu do cartão da peça e virou a aba Combate da Ficha, que também abre para criaturas, NPCs e personagens dos outros; qualquer membro dá dano, cura e efeitos em qualquer peça que vê; os efeitos viraram ícones (dica "Nome - N turnos", selo do por turno, detalhes ao tocar); os prontos não trazem mais números; Vida máx., Centelha máx. e Testes ficam em "Mais opções".
- **Por quê:** pedidos do autor em 2026-12-13 (imagem 6): "quero que essa parte vá para a ficha, uma aba ao lado do inventário Combate", "coloque ícones… o dano ou cura fica num mini ícone de círculo", "tire as descrições e não defina turnos e danos para os efeitos… outros jogadores podem adicionar efeitos a outros personagens". Nas perguntas: combate "Só na Ficha, criaturas também"; efeitos, dano e cura para todos ("ficaria meio travado e demora só o mestre poder tirar a vida dos monstros e npcs"); Vida máx. em "Mais opções".
- **Impacto:** **mudança de permissão**: `POST …/hit`, `POST …/effects` e `DELETE …/effects/:id` deixam de dar 403 para o jogador em peças que não são dele (agora 201/200; fora da cena, 404). A resposta esconde a Vida secreta (antes só quem controlava chamava). Sem migration (o ícone fica no JSON `effects`; efeitos antigos leem `icon: null` e mostram a inicial). O escudo, a Vida digitada e a morte não mudaram. Testes: `table-policy.spec.ts`, `token-effects.spec.ts` (ícone), `board.mapper.spec.ts`, `test/table-combat.e2e-spec.ts` (jogador acerta o Lobo sem ver a Vida; escudo 403; ícone inválido 400; efeito com ícone), `token-effects.test.ts`, `token-combat.test.ts`, `sheet-panel.test.ts` (quatro abas, só Combate para a criatura), `token-card.test.ts`, `table-panels.test.ts`, `tutorial.test.ts`.

### feat: Mesa: dicas do chat no (i), d20 desenhado, Jogadores dentro da Mesa, Visão com escolhas prontas e animação do tamanho  (branch `feat/mesa-chat-e-mesa`)
- **Onde:**
  - `domain/table-panels.ts`: `TABLE_TABS` (`players`, `table`), `isTableTab`, `isPanelTab` e `parentOf` (aba → menu: Habilidades/Inventário → Ficha, Jogadores → Mesa); `BAR_PANEL_IDS` = os menus sem pai; `barPanelOf` e `nextPanel` valem para as duas famílias de abas; `DEFAULT_PINNED.master` ganha `table` (no celular a Mesa tem o convite); `readPinned` troca a aba salva pelo menu dela (`players` → `table`); `TOPBAR_ASIDE` = `chat`, `table`;
  - `components/table/PanelTabs.vue` (novo): a fileira de abas com ícone (`role="tablist"`, `v-model` genérico), usada pela Ficha e pela Mesa (a da Ficha estava escrita dentro do `SheetPanel`);
  - `PlayersPanel.vue` → `TablePlayersTab.vue` (`git mv`, sem `TableDrawer`); `TableSettingsPanel.vue`: abas Jogadores | Mesa (`v-model:tab`, `table-tab-*`) e as props/eventos dos Jogadores; `TableView.vue`: um `TableSettingsPanel` só (`tablePanelOpen`, `tableTab`), `onShortcutKey` com `isPanelTab`, o selo de quem está online vai para a Mesa; `TableTopBar.vue`: as bolinhas emitem `players` (abrem a Mesa nessa aba) e não acendem sozinhas;
  - `ChatPanel.vue`: botão (i) no cabeçalho (`chat-tips-toggle`, `aria-expanded`) e o cartão `chat-tips` com as fórmulas; a linha "Dica:" do rodapé saiu;
  - `DieFaceView.vue`: d20 com as faces do icosaedro e a prop `plain` (contorno na cor do texto, sem preenchimento); `RollResultView.vue`: o dado grande `plain` com os descartados pequenos ao lado (`dropped-die`), "Resultado · Vantagem/Desvantagem" (`roll-label`, `roll-mode`), sem a linha da fórmula; os dados um a um só aparecem quando há mais de um termo ou nenhum dado desenhado; a repetida mostra "3 rolagens";
  - `domain/fog.ts`: `VISION_CHOICES` (`null`, 2, 4, 6, 8, 12, 20) e `typedVision` (campo "Outro": vazio/0 = só a peça; inteiro de 1 a 60; o resto não muda nada) no lugar de `stepVision`; `TokenVisionPicker.vue` (novo): os botões (`aria-pressed`, metros no `title`), o campo Outro e os eventos `preview`/`preview-end`; `TokenCard.vue` usa o picker e emite `preview-vision`; `TableView.vue` guarda `previewVision` (zera ao trocar de peça) e passa `visionPreview` ao `TableCanvas.vue`, que desenha o círculo tracejado (`vision-preview`) com o raio de `visionRadius`, por baixo das peças;
  - `TableCanvas.vue`: `TOKEN_TRANSITION` anima `left`/`top` (200 ms) e `width`/`height` (350 ms, com um leve pulo); sem transição ao arrastar a peça ou a alça do tamanho;
  - `domain/tutorial.ts` (Mesas, Tabuleiro, Cenas, Paredes, Chat, Jogadores e Configurar a mesa), `docs/dev/FRONTEND.md`, `CLAUDE.md`.
- **O quê:** as dicas de rolagem saíram do rodapé do chat para um (i); o cartão da rolagem mostra o d20 desenhado, o número grande e o nível do teste, com Vantagem/Desvantagem ao lado de "Resultado" no lugar da fórmula; Jogadores virou uma aba do menu Mesa; a Visão da peça é escolhida em botões prontos, com a prévia do círculo no mapa; a peça anima ao mudar de tamanho.
- **Por quê:** pedidos do autor em 2026-12-13 (imagens 5 e 6): "tire esse texto, coloque um ícone (i) de dicas", "coloque aquele desenho do dado… Sucesso, Bom, Ruim", "tire esse número, coloque vantagem/desvantagem ao lado do texto Resultado", "mude o formato de alterar a visão do personagem, pela ficha não fica muito claro", "o tamanho dos personagens precisa de uma animação" e "a aba jogadores e mesa, junta apenas em mesa". Na Visão, ele escolheu os botões prontos.
- **Impacto:** só frontend, sem mudança de contrato, de regra ou de tempo real. O atalho J e as bolinhas continuam abrindo os Jogadores (agora a aba da Mesa); quem tinha fixado "Jogadores" na barra passa a ter a Mesa. Os limites da visão não mudaram (1 a 60 casas; o servidor continua validando). A animação do tamanho, como a do movimento das peças, não olha o "reduzir movimento" do aparelho. Testes: `table-panels.test.ts` (Jogadores dentro da Mesa, abas da Mesa), `fog.test.ts` (`VISION_CHOICES`, `typedVision`), `token-card.test.ts` (botões, campo Outro, prévia), `roll-result.test.ts` (Vantagem ao lado de Resultado, sem fórmula, dado descartado), `chat-panel.test.ts` (dicas no (i)), `table-settings-panel.test.ts` (novo: abas Jogadores | Mesa), `table-players-tab.test.ts` (renomeado), `table-top-bar.test.ts`.

### feat: Mesa com visual Moderno, parte 3: no estilo da imagem de referência; Habilidades e Inventário dentro da Ficha  (branch `feat/mesa-visual-referencia`)
- **Onde:**
  - `domain/table-panels.ts`: `SHEET_TABS` (`sheet`, `skills`, `inventory`), `isSheetTab`, `BAR_PANEL_IDS` (sem `skills` e `inventory`), `barPanelOf` (as abas acendem a Ficha na barra) e `nextPanel` (a Ficha fecha de qualquer aba; o atalho de uma aba troca para ela); `DEFAULT_PINNED` sem as duas; `readPinned`/`togglePinned` usam `BAR_PANEL_IDS` (o que foi fixado antes é ignorado);
  - `views/tables/TableView.vue`: `PANELS` sai de `BAR_PANEL_IDS`; um `SheetPanel` só (`v-model:tab` = o próprio `panel`, via `sheetTab`) no lugar de `SheetPanel` + `SkillsPanel` + `InventoryPanel`; `togglePanel` usa `nextPanel`; `onShortcutKey` aceita as abas da Ficha mesmo fora de `visiblePanels`; `:open` da barra = `barPanelOf(panel)`;
  - `components/table/SheetPanel.vue`: retrato `size="card"`, nome, classe • Grau, Movimento (`sheet-movement`, sem barra), barras; abas `sheet-tab-*` (`role="tablist"`; "Atributos", ou "Ficha" quando o sistema não tem os Atributos); Alma e Dano Extra na aba Atributos (a Brasa máxima já está na barra); atributos com o nome inteiro; repassa os eventos das abas (`use-skill`, `roll-macro`, `add-macro`, `remove-macro`, `save-inventory`);
  - `SkillsPanel.vue` → `SheetSkillsTab.vue` e `InventoryPanel.vue` → `SheetInventoryTab.vue` (`git mv`): sem `TableDrawer` nem `SheetPicker`; o inventário recebe `tokenId` como prop (salva o texto da peça anterior ao trocar, e ao desmontar); saíram os chips de Centelha/Brasa das Habilidades (as barras ficam no alto da Ficha);
  - `ChatMessageCard.vue`: avatar (`chat-avatar`, coroa para `MASTER_COLOR`), nome em `chat-name`, hora, balão (`chat-bubble`) e cartão da rolagem (`roll-card`); `ChatPanel.vue`: abas com risco azul, campo "Mensagem…" com o botão enviar (ícone `send`), dados embaixo do campo, "Rolar como" e "Esconder dados" na linha de baixo (`chat-footer`);
  - `RollResultView.vue`: o dado desenhado (`DieFaceView`, quando há um dado só que conta; senão, o ícone de dados), "Resultado" (ou `totalLabel`, "Dano" nas habilidades) e o total grande em `text-accent` (verde no crítico, vermelho no desastre), com o selo do teste ao lado (`roll-total`); os dados um a um ficam pequenos embaixo só quando dizem algo a mais; a linha da rolagem repetida (`compact`) não mudou;
  - `BoardToolbar.vue`: os botões principais mostram o nome embaixo do ícone a partir de `sm` (`mainButton`, `MAIN_LABEL`); `TablePanelBar.vue`: o risco do aberto desce até a borda da barra; `TableTopBar.vue`: fundo `bg-hud`;
  - `assets/main.css`: paletas `html.vtt` e `html.vtt.dark` nas cores da imagem (azul-marinho `#0D131C`/`#121A26`/`#1A2432`, azul `#5B9CFF` e `#2563EB`, Vida `#F0686C`, Brasa `#F5A524`, Mestre `#F5B942`; barras `#E5484D`, `#3B82F6`, `#F59E0B` nos dois temas; claro com `#F7F9FC` e azul `#1D5BD0`); `.hud-btn-on` com fundo `accent-soft` e cor `accent`; `.chat-card` saiu, `.chat-name` virou só a cor e entrou `.chat-avatar`;
  - `components/ui/AppIcon.vue`: ícones `send` e `footprints`;
  - `domain/tutorial.ts` (Mesa, Ficha, Habilidades, Inventário e Chat), `README.md`, `docs/dev/FRONTEND.md`, `CLAUDE.md`.
- **O quê:** a Mesa ficou parecida com a imagem de referência do autor: paleta azul-marinho, Ficha com retrato, barras com ícone e as abas Atributos | Habilidades | Inventário, chat com avatar, nome colorido, balão e o cartão do resultado, e a barra de ferramentas com o nome embaixo do ícone.
- **Por quê:** pedido do autor em 2026-12-13 ("Quero que fique mais parecido com isso. Como o inventário e habilidades ficam dentro da ficha, remova da aba de cima. O chat, deixe do jeito que tá na imagem. Coloque as cores no mesmo estilo").
- **Impacto:** só frontend, sem mudança de contrato, de regra ou de tempo real. Nenhuma função saiu: o inventário continua salvando sozinho, as habilidades e as rolagens prontas continuam iguais, e "Rolar como", as rolagens rápidas e "Esconder dados" só mudaram de lugar. O que a imagem tinha e o app não tem (grade de itens com peso, ações do turno, tela cheia, metros no Movimento) não foi inventado. Contraste: o texto da Mesa sobe para ≈ 13,7:1 (pedido do autor: as cores da imagem); tudo fica ≥ 4,5:1. Testes: `table-panels.test.ts` (abas da Ficha fora da barra, `barPanelOf`, `nextPanel`, pinos antigos ignorados), `chat-panel.test.ts` (avatar com coroa e inicial, balão, cartão "Resultado", "Rolar como" embaixo, "Mensagem…" e enviar).

### feat: Mesa com visual Moderno, parte 2: miolo dos painéis e chat só com o resultado do teste  (branch `feat/mesa-moderna-paineis`)
- **Onde:**
  - `assets/main.css`: `.vtt-label`, `.vtt-card`, `.vtt-tile` e `.vtt-step` (`@layer components`); tokens `--c-bar-vitality|spark|ember` nas paletas `html.vtt` (claro: `#cf6159`, `#3f82c8`, `#c98a24`; escuro: os mesmos do texto) e `--color-bar-*` no `@theme` (fora da Mesa, caem nas cores dos recursos);
  - `components/table/RollResultView.vue`: sai a linha `{nome} {valor} · describeTest(...)`; o resultado vira um selo (`test-outcome`) com o tom do nível; o `describeTest` continua no `title` dos atributos e perícias da Ficha;
  - `ResourceBar.vue`: ícone por recurso (coração, faísca, chama), barra fina (`h-2.5`, `rounded-full`, trilho `bg-page`), Vida em `bg-bar-vitality` e, por um fio (`hpTone` = `critical`, a mesma faixa do tabuleiro), `bg-danger-bg` com o número em `text-danger` (`resource-fill`, `resource-value`); antes era verde/âmbar/vermelho;
  - `SheetPanel.vue` (cartão `sheet-hero` com nome e barras; status em `vtt-card` com cor por status e colunas `auto-fit`; tipo de teste em controle segmentado; atributos, perícias e campos do sistema em `vtt-tile`/`vtt-card`), `SheetPicker.vue` (`fieldClasses`), `SheetStatusEditor.vue`;
  - `BattlePanel.vue`: cada peça num `vtt-card`, número da ordem num círculo, nome na linha toda e "Na vez"/resultado/"Rolar"/"Esperando…" embaixo (os `data-testid` não mudaram);
  - `PlayersPanel.vue` (inicial na cor do chat, `chatColors` + `initialOf`; `BaseBadge tone="master"`, tom novo em `ui/BaseBadge.vue`; convite em `vtt-card`), `SkillsPanel.vue`, `InventoryPanel.vue` (`fieldClasses`), `PiecesPanel.vue`, `CampaignPanel.vue`, `JournalTab.vue`, `ScenesPanel.vue`, `TableSettingsPanel.vue`, `TokenCard.vue` (Tamanho e Visão num cartão `token-piece`), `TokenCombat.vue`, `CreatureSheetView.vue`;
  - o botão de − e + repetido em `ResourceBar`, `TokenCard` e `TokenCombat` virou a classe `.vtt-step`;
  - `docs/dev/FRONTEND.md`, `CLAUDE.md`.
- **O quê:** a Etapa 2 do redesign: cartões com borda discreta, títulos de seção iguais, cores fixas por recurso (Vida vermelho suave, Centelha azul, Brasa âmbar, Alma lilás, Movimento cinza claro, Mestre dourado) e a fila da batalha sem nomes cortados. No chat, o teste mostra só o dado e o resultado.
- **Por quê:** pedido do autor em 2026-12-13 ("faça a etapa 2"; "tire essa parte do dados … deixe só o dado e o resultado").
- **Impacto:** só frontend, sem mudança de contrato, de regra ou de tempo real (`hpTone` e `describeTest` não mudaram). Os painéis de NPC e da ficha do sistema que vêm de `components/npc` e `components/system` (também usados fora da Mesa) não mudaram. Testes: `roll-result.test.ts` (o valor e a tabela não aparecem), `token-combat.test.ts` (cores das barras e Vida por um fio), `players-panel.test.ts` (novo: cor e inicial de cada pessoa, selo dourado do Mestre, aviso de quem está na mesa, convite e remover só para o Mestre).

### feat: Mesa com visual Moderno, parte 1: estrutura (barra de cima, gaveta, mapa, chat e ferramentas)  (branch `feat/mesa-moderna`)
- **Onde:**
  - `assets/main.css`: `html.vtt` / `html.vtt.dark` (paleta Moderna clara e escura nos tokens `--c-*`, que o seletor e o `.frame` aplicam por cima de `.dark.roxo`, `.dark.madeira` e da inversão `.madeira-clara .frame`), `--color-master`, `.font-display` sem Cinzel na Mesa, `::selection`; `.hud*` reescritos com os tokens (sem textura de madeira); `.vtt-panel` no lugar de `.wood-panel`/`.panel-sheet`; dicas `[data-tip]` (CSS, `.tips-down`, `data-tip-end`, escondidas em `(hover: none)`); saíram `--hud-wood`, `--tbl-*`, `--wood-light-*`, `.wood-light`, `.hud-classic` e o miolo de madeira das janelas; os `--color-panel*` agora apontam para os tokens `--c-*`;
  - `stores/theme.store.ts`: saíram `HUD_STYLES`, `hudStyle`, `setHudStyle`, `isLightWood`, `isWoodTheme` (a chave `hud-style` é apagada do `localStorage`); `views/settings/AccountSettingsView.vue`: a seção "Madeira da mesa" virou um aviso (`table-look`);
  - `components/table/TableTopBar.vue` (novo): nome, papel (`text-master` para o Mestre), "Ao vivo", `TablePanelBar` no meio, presença (`onlinePresence`, `initialOf` em `domain/table.ts`; cores do chat), chat (com o contador) e Mesa;
  - `components/table/TablePanelBar.vue`: só ícones com `aria-label` + `data-tip` (`panelTip`), risco embaixo do aberto; props `aside` (`sm:hidden`: no canto só no computador) e `corner` (`hidden`: no canto sempre); `domain/table-panels.ts`: `panelTip`, `TOPBAR_ASIDE`, `TOPBAR_CORNER`;
  - `components/table/TableDrawer.vue` (era `FloatingPanel.vue`, `git mv`): painel encaixado (`side` left/right), no fluxo no computador (`sm:relative`, altura toda, pode encolher até o mínimo do lado) e gaveta de baixo no celular; alça lateral (arrastar, setas, duplo clique = padrão), botão de voltar ao padrão, `hideTitle`, Esc fecha; todos os painéis passaram a usá-lo; `composables/useDockedPanel.ts` (novo) e `domain/panel-layout.ts` (`DESKTOP_QUERY`, `DOCK_WIDTH`, `dockWidthKey`, `defaultDockWidth`, `clampDockWidth`, `readDockWidth`); `useMovablePanel` fica só para o `TokenCard`;
  - `components/table/ChatPanel.vue`: `TableDrawer side="right"`, abas Chat e Dados (`chat-tab-*`; duas listas montadas, a escondida com `invisible`, para guardar a rolagem), dados e rolagens rápidas com dica; `ChatMessageCard.vue` (novo: o cartão da mensagem, usado nas duas abas);
  - `views/tables/TableView.vue`: coluna com `TableTopBar` e a fileira gaveta | mapa (`flex-1`, `sm:min-w-80`, com a camada `pointer-events-none` dos avisos, da animação dos dados e da barra de ferramentas) | chat; classe `vtt` no `<html>` enquanto a mesa está aberta; saíram o bloco do nome no canto e as margens que desviavam do chat;
  - `components/table/TableCanvas.vue` + `domain/board.ts` (`keepOnScreen`): quando a borda esquerda do mapa anda, a câmera anda junto;
  - `BoardToolbar.vue` (só ícones, `data-tip`, divisória antes dos dados, fora do celular; quebra linha se o mapa ficar estreito), `DiceTray.vue`, `BattleBar.vue` e `TokenCard.vue` (`vtt-panel`, cabeçalho sem a faixa de madeira): `title` → `data-tip`; os outros painéis (Peças, Ficha, Batalha, Habilidades, Inventário, Jogadores, Campanha, Cenas, Mesa, Ajuda) só trocaram `FloatingPanel` por `TableDrawer`: o miolo deles fica para a Etapa 2;
  - `domain/tutorial.ts` (Conta, Tabuleiro, Chat, Jogadores e Mesa), `README.md`, `CLAUDE.md`, `docs/dev/FRONTEND.md`.
- **O quê:** a Etapa 1 do redesign pedido pelo autor ("Modern Dark VTT"): barra de cima com os menus em ícones, gaveta da esquerda com largura ajustável, mapa no meio sem nada por cima, chat à direita com as abas Chat e Dados, e barra de ferramentas embaixo, tudo na paleta Moderna (clara e escura).
- **Por quê:** pedido do autor em 2026-12-13, com as decisões: só o visual Moderno na Mesa (sem madeira nem Clássico), versão clara nos temas claros, painéis encaixados com largura ajustável (as janelas não se movem mais) e só a Mesa por enquanto. A Etapa 2 (o miolo da Ficha, Inventário, Habilidades, Batalha e dos outros painéis) vem no próximo PR.
- **Impacto:** só frontend, sem mudança de contrato, de regra ou de tempo real. Os lugares salvos das janelas antigas (`rpgmaker.table.layout.*` com `place`) são ignorados no computador; a altura da gaveta do celular continua valendo. A cor de fundo dos botões azuis no escuro é `#3474B0` (o `#438DD0` do pedido com texto branco dá 3,2:1). Testes: `table-drawer.test.ts` (era `floating-panel`), `table-top-bar.test.ts` (novo), `chat-panel`, `table-panel-bar`, `board-toolbar`, `pieces-panel`, `theme.store`, `domain/panel-layout`, `table-panels`, `table`, `board`.

### feat: botão "Ver animação" nos dados da mesa com "reduzir movimento"  (branch `feat/dados-ver-animacao`)
- **Onde:** `frontend/src/components/table/DiceRollOverlay.vue` (a raiz vira um contêiner `pointer-events-none` com o cartão, que fecha ao toque, e embaixo o aviso com o botão; props `still`/`motion` e evento `motion`; com `motion`, `animate-dice-roll`/`animate-dice-land` sem o `motion-safe:`), `views/tables/TableView.vue` (troca o `matchMedia` fixo por `useReducedMotion`; `land(show, wait)` concentra o "rola e para"; `showDiceMotion` libera a animação e rola de novo o resultado na tela), `composables/useReducedMotion.ts` (comentários); `docs/dev/FRONTEND.md`, `CLAUDE.md`.
- **O quê:** com "reduzir movimento" no aparelho, os dados da mesa continuam parados por padrão, com o aviso "Animação reduzida pelo seu aparelho" e o botão **Ver animação**. A escolha é a mesma do tutorial (vale para a sessão).
- **Por quê:** pedido do autor depois do PR do tutorial ("faça o mesmo botão para os dados da mesa").
- **Impacto:** só frontend. O `aria-label` e o toque para fechar o cartão não mudam. Testes: `tests/components/dice-roll-overlay.test.ts` (aviso e botão, o botão não fecha o cartão, classes com e sem `motion`; o `z-35` agora fica no contêiner).

### feat: botão "Ver animação" no tutorial com "reduzir movimento"  (branch `feat/tutorial-ver-animacao`)
- **Onde:** `frontend/src/composables/useReducedMotion.ts` (novo: `matchMedia('(prefers-reduced-motion: reduce)')` reativo, que para de ouvir ao desmontar; a escolha "Ver animação" fica num `ref` do módulo, `setMotionAllowed`), `components/tutorial/TutorialTopicView.vue` (aviso + botão no `<figcaption>`; o Pausar só aparece com a cena animando), `components/tutorial/TutorialAnimation.vue` (prop `motion` → classe `motion` no SVG; o `@media (prefers-reduced-motion: reduce)` vale só para `.tut:not(.motion)`); `docs/dev/FRONTEND.md`, `CLAUDE.md`.
- **O quê:** com "reduzir movimento" ligado no aparelho, o tutorial continua parado por padrão, mas mostra "Animação reduzida pelo seu aparelho" e o botão **Ver animação**, que anima as cenas mesmo assim (em todos os temas, até recarregar a página). O botão Pausar some enquanto a cena está parada.
- **Por quê:** pendência D4. O autor viu o tutorial parado em produção: era o Windows dele com "Efeitos de animação" desligado. Sem aviso, parecia defeito, e o botão "Pausar" aparecia com tudo parado. Decisão do autor (2026-12-13): manter parado por padrão e oferecer o botão.
- **Impacto:** só frontend, sem mudança de contrato. O giro dos dados na mesa (`TableView`, `reduceMotion`) continua respeitando o aparelho, sem botão. Testes: `tests/components/tutorial.test.ts` (aviso e botão, animar ao tocar, escolha mantida entre temas, sem aviso sem o pedido, troca da configuração ao vivo e limpeza do ouvinte).

### feat: listas na ficha do sistema (linhas com colunas e a rolagem de cada linha)  (branch `feat/listas-na-ficha`)
- **Onde:**
  - `systems/domain/sheet-template.ts` (+ `sheet-list.spec.ts`): tipo `LISTA` com `columns` (`SheetColumn { id, label, type: TEXTO | NUMERO | ROLAGEM }`, 1 a 6, nome ≤ 30, ids estáveis `k1`, `k2`…); `SheetValue` aceita `ListRow[]` (até 30 linhas; texto ≤ 100, números ±9.999; linhas vazias e colunas desconhecidas saem; o guardado é lido sem erro) e `listRollCell` (célula Rolagem da linha e o nome para o chat: a primeira coluna Texto preenchida ou "Armas 2", com " · Dano");
  - `systems/domain/sheet-formula.ts`: `listRollsError` (dados e `{campos}` das linhas, conferidos ao salvar a ficha) e `listRollFormula`; `rollSyntaxError` compartilhado com a Rolagem; `system-access.ts` (`systemSheetData` confere as rolagens das linhas, com `{FOR}`… só na ficha de personagem com os Atributos); `dto/system-input.dto.ts` (`columns`); `tables/dto/play-input.dto.ts` (`listRow`, `listColumn`) e `table-play.service.ts` (`sheetDiceRoll`: ROLAGEM ou linha da LISTA, de personagem ou de NPC);
  - frontend: `domain/system-sheet.ts` (tipo e dica, `COLUMN_TYPES`, `newColumnId`, `listRows`, `listRowTitle`, `listCellText`, payload das linhas, validação das colunas, `sheetContext.roll`), `domain/sheet-formula.ts` (`resolveRoll`), `domain/systems.ts` (payload com `columns`), `components/system/SheetListRows.vue` (novo: as linhas só leitura, com um botão por coluna Rolagem), `SheetFieldsEditor` (colunas da Lista), `FormSystemSheet` (adicionar, preencher e remover linhas), `TabSystemSheet`, `SheetPanel` e `NpcSheetView` (emitem `roll-list`), `TokenCard`, `TableView` (`rollSheetList`), tipos; tutorial.
- **O quê:** a ficha do sistema (e a de NPC) ganha a **Lista**: o dono do sistema cria as colunas, o jogador preenche as linhas e, na mesa, cada linha rola a sua coluna Rolagem no chat.
- **Por quê:** quarto e último PR da Fase 6b (fichas montadas pela tela), um dos "3 pontos" que o autor pediu junto com as pendências.
- **Impacto:** sem migration (colunas no JSON dos campos; linhas no JSON da ficha). Contrato: `SheetField` ganha `columns`; `systemSheet` aceita arrays de linhas; `POST /tables/:id/rolls` aceita `listRow`/`listColumn` com o `sheetField` de uma LISTA (linha, coluna ou dados inexistentes = 404). Remover uma coluna esconde os valores dela nas fichas. Testes: `sheet-list.spec.ts` (novo), `test/sheet-lists.e2e-spec.ts` (novo); frontend `sheet-list.test.ts` (novo), `sheet-panel.test.ts`, `sheet-fields-editor.test.ts`.

### feat: campos com fórmula (Calculado e Rolagem) na ficha do sistema  (branch `feat/campos-com-formula`)
- **Onde:**
  - `systems/domain/sheet-formula.ts` (novo, + spec): referências `{nome}` (pelo nome ou pela sigla entre parênteses, sem acentos/maiúsculas; `{FOR}`… da ficha base só com `baseAttributes`), `parseCalc` (+ − × ÷, parênteses, vírgula decimal; descida recursiva com limite de profundidade), `formulasError` (conta/rolagem certa, campo existe e tem número, sem usar o próprio campo, sem círculo entre Calculados), `sheetNumbers` (números de todos os campos, Calculados com `Math.floor` e limite de ±9.999; círculo vale 0) e `sheetRollFormula` (troca os campos e acerta os sinais: `1d20+-2` → `1d20-2`);
  - `systems/domain/sheet-template.ts` (tipos `CALCULADO` e `ROLAGEM`, `SheetField.formula` com até 100 caracteres, `FORMULA_TYPES`, `hasStoredValue`: Seção e fórmulas não guardam valor), `dto/system-input.dto.ts` (`formula`), `systems.service.ts` (`sheetShape` confere as fórmulas quando mudam os campos ou as partes da ficha base; na ficha de NPC, sem `{FOR}`), `tables/table-play.service.ts` (`sheetField` de uma ROLAGEM, de personagem ou de NPC, rola a fórmula pronta no chat, sem teste; no personagem, `{FOR}`… vêm de `CharacterAttributes`);
  - frontend: `domain/sheet-formula.ts` (espelho, com `formulaNames` para a dica do editor e `formulaLengthError`), `domain/system-sheet.ts` (tipos e dicas, `sheetContext`, `displayValue(…, context)`, `fieldDetail` mostra a fórmula, `sheetFieldsError(fields, scope)`), `domain/systems.ts` (payload com `formula`; validação com `baseAttributes` = sistema com os Atributos), `SheetFieldsEditor` (campo da fórmula e "Pode usar: {…}"; prop `baseAttributes`), `FormSystemSheet` e `TabSystemSheet` (prop `base`: atributos da ficha base), `SheetPanel` (Rolagem é um botão que rola sem gastar a vantagem escolhida), `NpcSheetView`, `CharacterEditView`/`CharacterDetailsView` (passam os atributos), tipos; tutorial.
- **O quê:** a ficha do sistema (e a de NPC) ganha o **Calculado** (uma conta com outros campos, só leitura) e a **Rolagem** (dados com campos, rolada no chat da mesa). Nada é guardado: o valor sai na hora, dos outros campos.
- **Por quê:** terceiro PR da Fase 6b (fichas montadas pela tela), um dos "3 pontos" que o autor pediu junto com as pendências.
- **Impacto:** sem migration (a fórmula fica no JSON de `sheetFields`/`npcFields`). Contrato: `SheetField` ganha `formula`; `type` aceita `CALCULADO` e `ROLAGEM`; valores enviados para eles são descartados; `POST /tables/:id/rolls` com `sheetField` de uma ROLAGEM devolve uma rolagem comum (sem `roll.test`), e um CALCULADO dá 404. Renomear um campo usado numa fórmula, ou desligar os Atributos com `{FOR}` numa fórmula, dá 400 ao salvar o sistema até a fórmula ser corrigida. Testes: `sheet-formula.spec.ts` (novo), `test/sheet-formulas.e2e-spec.ts` (novo); frontend `sheet-formula.test.ts` (novo), `sheet-panel.test.ts`, `sheet-fields-editor.test.ts`.

### feat: seções e prévia na ficha do sistema  (branch `feat/secoes-e-previa`)
- **Onde:**
  - `systems/domain/sheet-template.ts` (+ spec): tipo `SECAO` (só nome; não guarda valor: `normalizeSheetValues` e `readSheetValues` pulam; não rola nem muda na mesa; conta no limite de 60 campos);
  - frontend: `domain/system-sheet.ts` (`SECTION_INFO`, `isSection`, `usesSections`, `sheetSections`, `previewFields`, `moveTo`; `displayValue` e `sheetValuesPayload` pulam a seção; `SHEET_FIELD_TYPES` continua sem ela), `SheetFieldsEditor` (linha de seção, **Adicionar seção**, alça de arrastar com Pointer Events e a regra da metade, prévia ao vivo com `preview`: ao lado a partir do `xl`, abas **Campos | Prévia** abaixo disso), `FormSystemSheet` (por seção e campo a campo; `@container` para caber na prévia; sem `systemName`, sem a frase de abertura), `TabSystemSheet`, `SheetPanel`, `NpcSheetView` e `SystemDetailView` (por seção; com seções, o tipo junto do nome), `SystemEditView` (`AppLayout wide` com `max-w-4xl xl:max-w-6xl`; prévia nas duas fichas; dica da Seção), tipos; tutorial (Sistemas).
- **O quê:** o dono do sistema divide a ficha (e a ficha de NPC) em seções com nome, na ordem que quiser, arrastando ou com as setas; sem seções, a ficha continua agrupada pelo tipo. O editor mostra a prévia ao vivo da ficha.
- **Por quê:** segundo PR da Fase 6b (fichas montadas pela tela), um dos "3 pontos" que o autor pediu junto com as pendências.
- **Impacto:** sem migration (a seção é um campo no JSON de `sheetFields`/`npcFields`, na posição dela). Contrato: `SheetField.type` aceita `SECAO`; valores enviados para uma seção são descartados; `sheet-resource` numa seção = 404 e a seção não pode ser a Vida nem a iniciativa (400). Fichas antigas não mudam. Testes: `sheet-template.spec.ts`, `test/sheet-field-types.e2e-spec.ts`; frontend `system-sheet.test.ts`, `sheet-panel.test.ts`, `sheet-fields-editor.test.ts` (novo).

### feat: campos Marcador, Escolha e Marcas na ficha do sistema  (branch `feat/campos-marcador-escolha-marcas`)
- **Onde:**
  - `systems/domain/sheet-template.ts` (+ spec): tipos `MARCADOR`, `ESCOLHA` (`SheetField.options`: 1 a 20, cada uma ≤ 40, limpas) e `MARCAS` (`SheetField.marks`: 1 a 10, padrão 3) em `normalizeSheetFields`, `readSheetFields`, `normalizeSheetValues` e `readSheetValues` (`SheetValue` aceita `boolean`); `TABLE_EDITABLE_TYPES` e `tableFieldValue`; `dto/system-input.dto.ts` (`options`, `marks`); `tables/table-play.service.ts` (`updateSheetResource` muda RECURSO, MARCAS e MARCADOR) e o comentário do controller;
  - frontend: `domain/system-sheet.ts` (tipos, `cleanOptions`, `marksOf`, `fieldDetail`, `checkedValue`, `marksValue`, `displayValue`, `sheetValuesPayload`, `sheetFieldsError`, `tableFieldValue`, `marksAfterTap`), `domain/systems.ts` (o payload leva `options` e `marks`), `components/system/SheetMarks.vue` (novo: as bolinhas), `SheetFieldsEditor` (quantas marcas e as opções, uma por linha), `FormSystemSheet` (caixinha, lista e bolinhas), `SheetPanel` (Marcador e Marcas com toque), `TableView` (valor otimista por tipo com `tableFieldValue`), `SystemDetailView` (opções e marcas junto do nome), `api/tables.api.ts`, tipos; tutorial.
- **O quê:** a ficha do sistema (e a ficha de NPC) ganha três tipos de campo. Na mesa, Marcador e Marcas mudam com um toque pelo mesmo `PUT …/sheet-resource` (`current` = quantas marcas ou 1/0).
- **Por quê:** primeiro PR da Fase 6b (fichas montadas pela tela), um dos "3 pontos" que o autor pediu para fazer junto com as pendências.
- **Impacto:** sem migration (os campos e os valores ficam no JSON). Contrato: `SheetField` ganha `options`/`marks`; os valores podem ser `boolean`; `PUT /tables/:id/tokens/:tokenId/sheet-resource` aceita campos MARCAS e MARCADOR (a resposta `value` pode ser número ou booleano; a mensagem de campo inválido virou "Campo não encontrado na ficha"). Uma opção que sai da lista some das fichas. Testes: `sheet-template.spec.ts`, `test/sheet-field-types.e2e-spec.ts` (novo); frontend `system-sheet.test.ts`, `sheet-panel.test.ts`.

### feat: ficha de NPC por sistema  (branch `feat/ficha-de-npc-por-sistema`)
- **Onde:**
  - migration `20261231600000_ficha_de_npc_por_sistema`: `RpgSystem.npcFields` (JSON, padrão `[]`; o D&D 5e e o Chamado de Cthulhu recebem os campos da ficha de personagem sem o `lifeField`); `Npc.systemId` (obrigatório, `Restrict`, índice; os NPCs atuais ficam no RPGMAKER) e `Npc.systemSheet` (JSON, padrão `{}`);
  - `npcs/domain/npc-system-sheet.ts` (+ spec): `readNpcSystemSheet`, `npcRollableField`, `npcInitiativeValue`; `npcs/dto/npc-input.dto.ts` (`systemId`, `systemSheet`), `npc.mapper.ts` (`system { id, key, name, official }` e os valores conferidos contra os `npcFields`), `npcs.service.ts` (criar com `usableSystemId(…, { forSheet: true })`; editar troca o sistema e guarda só os valores que a nova ficha de NPC também tem);
  - `systems/`: `dto/system-input.dto.ts` (`npcFields`), `systems.service.ts` (`sheetShape` normaliza os `npcFields` com `normalizeSheetFields`; a cópia leva; excluir com NPCs = 409), `system.mapper.ts` (detalhe com `npcFields`), `system-access.ts` (`systemSheetData(…, { npc })`);
  - `tables/`: `tables.service.ts` (NPC de outro sistema = 400 `OTHER_SYSTEM_NPC`; o detalhe da mesa traz `system.npcFields`), `table-play.service.ts` (`sheetField` numa peça de NPC rola o teste pelos `npcFields` do sistema do NPC; `sheetFieldTest` compartilhado com o personagem), `combat.mapper.ts` (a iniciativa do NPC usa o Atributo de iniciativa da ficha de NPC, quando preenchido; senão, a DES dele);
  - `test/helpers.ts` (`clearDatabase` apaga os NPCs antes dos usuários, por causa do `Restrict`);
  - frontend: `components/system/SheetFieldsEditor.vue` (novo: a lista de campos que o `SystemEditView` tinha, usada nas duas fichas), `SystemEditView` (card **Ficha de NPC** e "Começar com os campos da ficha do sistema"), `SystemDetailView` (card da ficha de NPC), `domain/system-sheet.ts` (`npcFieldsFromSheet`), `domain/systems.ts` (`npcFields` no formulário, na validação e no payload), `domain/npc.ts` (`usesPdfSheet`, `npcInitiativeInput`, `npcSystemFilterOptions`, `matchesNpcSystem`; `npcPayload(form, fields?)`; o tipo do NPC só filtra os do RPG Maker), `NpcEditView` (select **Sistema**, ficha de NPC do sistema com o `FormSystemSheet`, campo de iniciativa conforme o sistema), `NpcSheetForm`/`NpcSheetView` (`pdf`: fora do RPG Maker, só notas e ataques; a leitura mostra os campos do sistema e emite `roll-field`), `NpcListView` (sistema no cartão e filtro), `TokenCard` (`npcFields`, `roll-field`), `TableView` (o painel Peças mostra só os NPCs do sistema da mesa; teste do campo do NPC), tipos e api; tutorial (NPCs e Sistemas).
- **O quê:** cada NPC é de um sistema. O RPG Maker mantém a ficha de NPC do PDF; nos outros, o dono do sistema monta a ficha de NPC (`npcFields`) com os tipos de campo da ficha do sistema, e na mesa os Atributos e as Perícias do NPC rolam o teste pela regra da mesa.
- **Por quê:** decisão do autor (2026-12-12) sobre "NPC (fichas personalizáveis também)": "Ficha de NPC por sistema".
- **Impacto:** migration com dados (NPCs atuais → RPG Maker; ficha de NPC dos sistemas prontos). Contrato: `GET /npcs` ganha `system` e `systemSheet`; `POST/PATCH /npcs` aceitam `systemId` e `systemSheet`; `GET/POST/PATCH /systems` ganham `npcFields`; `GET /tables/:id` ganha `system.npcFields`; `POST /tables/:id/tokens` com `npcId` de outro sistema = 400; `DELETE /systems/:id` com NPCs = 409. Testes: `npc-system-sheet.spec.ts` (novo), `test/npc-system-sheets.e2e-spec.ts` (novo, 8); frontend `npc.test.ts`, `system-sheet.test.ts`, `token-card.test.ts` e os dados de exemplo dos NPCs.

### feat: habilidades fora do RPG Maker gastam um Recurso da ficha do sistema  (branch `feat/habilidades-com-recurso`)
- **Onde:**
  - migration `20261231500000_habilidades_com_recurso`: `Skill` e `CharacterSkill` ganham `resourceField` (id do campo RECURSO, até 40) e `resourceCost` (padrão 0);
  - `systems/domain/skill-resource.ts` (+ spec): `skillResourceFields` (RECURSOs menos o `lifeField`), `systemSkillResources` (`null` com ARQUETIPO), `normalizeSkillResource` (0–99; passiva e RPG Maker = nenhum; Recurso fora da ficha = 400), `skillResourceUse`, `resourceShortage`;
  - `classes/domain/class-rules.ts` (`normalizeClassSkills(input, withSpark, resources)`), `class-input.dto.ts`, `class.mapper.ts` (detalhe com `skills[].resourceField/resourceCost` e `resources`; só o detalhe lê a ficha do sistema), `classes.service.ts` (criar, editar e copiar levam o Recurso); `characters/character-skills.service.ts` e `dto/skill-input.dto.ts` (confere contra o sistema da ficha; na edição, de novo só se o Recurso, o custo ou o tipo mudarem); `tables/table-play.service.ts` (`useSkill` gasta do `Character.systemSheet`, avisa `sheet:changed` e põe `skill.resource { label, cost }` na mensagem; a ficha da mesa traz `resourceField`/`resourceCost` das habilidades);
  - frontend: `domain/skill-resource.ts` (espelho: `skillResources`, `skillResourceCost`, `resourceUseProblem`, `skillResourcePayload`), `skill-use.ts` (`skillUseProblem(…, sheet)`), `SkillModal` (**Recurso gasto** e **Custo**), `SkillCard` ("Gasta 3 Mana ao usar"), `FormSkills`, `TabSkills`, `ClassDetailModal`, `ClassEditView` (Recursos do sistema escolhido), `useCharacterForm` (`lifeField` no cache; `skillResourceOptions`), `character-form.ts` (`toSkillPayload(skill, resources?)`: sem os campos carregados, o Recurso não vai), `classes.ts` (`classPayload(…, resources)`), `CharacterEditView`, `CharacterDetailsView`, `SkillsPanel` (custo, valores atuais e aviso de falta), `RollResultView` ("−3 Mana"), `TableView` (recarrega a ficha depois de gastar), `system-sheet.ts` (texto do Recurso), tipos; tutorial.
- **O quê:** nos sistemas sem Centelha (todos menos o RPG Maker), cada habilidade de classe ou do personagem pode escolher um Recurso da ficha do sistema e quanto gasta. Na mesa, **Usar** confere e gasta esse Recurso; sem o bastante, 400.
- **Por quê:** resposta do autor (2026-12-12) na conversa da A1: "As habilidades dos jogadores ou classes, não usam Brasa ou centelha, isso é uma energia definida ao sistema do RPGMaker, normalmente se usa, ENERGIA, MANA…", e "Escolhe o Recurso em cada habilidade".
- **Impacto:** migration só com colunas novas (as habilidades atuais ficam sem Recurso). Contrato: habilidades (`/characters/:id/skills`, `/classes`, ficha da mesa) ganham `resourceField`/`resourceCost`; `GET /classes/:id` ganha `resources`; a mensagem do chat pode ter `roll.skill.resource`. O Recurso que é a Vida da peça (`lifeField`) não pode ser gasto por habilidade. Se o Recurso sair da ficha do sistema, a habilidade passa a não gastar nada. O arquivo de personagem continua v6: ele não leva a ficha do sistema, então as habilidades importadas vêm sem Recurso. Testes: `skill-resource.spec.ts` (novo), `class-rules.spec.ts`, `test/skill-resources.e2e-spec.ts` (novo); frontend `skill-resource.test.ts` (novo), `skill-use.test.ts`, `classes.test.ts`, `character-form.test.ts`, `character-sheet.test.ts` e os dados de exemplo das habilidades.

### fix: distâncias das habilidades oficiais em casas (1 casa = 1,5 m)  (branch `fix/distancias-em-casas`)
- **Onde:** `backend/prisma/seed.js` (Passo Ágil: "Move-se 1 casa a mais"; Reflexo das Sombras: "Move-se 1 casa", aprimoramento "Move-se 2 casas"); `tables/domain/skill-use.spec.ts` (exemplo sem dano em casas).
- **O quê:** os textos em metros (2 m e 3 m) viram casas do tabuleiro, arredondando para a casa mais perto: 2 m → 1 casa e 3 m → 2 casas.
- **Por quê:** resposta C10 do autor (2026-12-12): manter 1 casa = 1,5 m e mudar as descrições das habilidades "para bater certinho com cada casa".
- **Impacto:** só texto. O seed atualiza as habilidades oficiais no próximo deploy (as fichas usam o texto da classe, então mudam todas). Sem migration nem mudança de contrato.

### feat: classes criadas pelos usuários (RPG Maker com o atributo da Centelha; outros sistemas só com nome, descrição e habilidades)  (branch `feat/classes`)
- **Onde:**
  - migration `20261231400000_classes_dos_usuarios`: `RPGClass` ganha `description` (padrão ""), `sparkAttribute` (`constitution`/`dexterity`/`intelligence`), `isPublic`, `systemId` (obrigatório, `Cascade`), `ownerId` (nulo nas oficiais, `Cascade`) e datas; `archetype` passa a ser opcional (único, só nas 3 oficiais); sai `sparkFormula` (as oficiais recebem `systemId` do RPGMAKER e o `sparkAttribute` do arquétipo); `Skill.classId` com `Cascade`; fichas de sistemas que não são o RPG Maker ficam com `classId = NULL` e Centelha/Brasa 0 (peças: `spark`/`embers` nulos); `ARQUETIPO` sai do `baseParts` desses sistemas e o padrão da coluna vira `ATRIBUTOS, PERICIAS, HABILIDADES`;
  - `classes/` reescrito: `domain/class-rules.ts` (+ spec: `CLASS_LIMITS`, `ClassPolicy` com `isOfficial`/`isOwner`/`canEdit`/`canUse`, `copyClassName`, `normalizeClassSkills`), `class-access.ts` (`masterIdsOf`, `usableClassWhere`), `class.mapper.ts` (`toClassSummary`, `toClassDetail`; `usesSpark` = sistema com ARQUETIPO), `dto/class-input.dto.ts`, `classes.service.ts` (listar com `?systemId=`, ver, criar até 50 por pessoa, editar com as habilidades trocadas numa transação e aviso `sheet:changed` às mesas, excluir com 409 em uso, copiar) e `classes.controller.ts` (`GET/POST /classes`, `GET/PATCH/DELETE /classes/:id`, `POST /classes/:id/copy`);
  - `characters/domain/spark-calculator.ts` (+ spec: `SPARK_ATTRIBUTES`, `sparkFormulaLabel`, `SparkCalculator.calculate(atributo, atributos)`), `derived-stats.ts` e `character.mapper.ts` (`calculatedStatus`/`toStatus` recebem o atributo da Centelha), `characters.service.ts` (`withClass`: no RPG Maker a classe é obrigatória e precisa ser do sistema e usável; nos outros, classe de outro sistema vira `null`; manter a atual sempre vale; a ficha devolve `sparkAttribute` e `sparkFormula`);
  - `systems/domain/base-parts.ts` (+ spec: `USER_BASE_PARTS`, `userBaseParts`; `ARQUETIPO` só no oficial; `HABILIDADES` não depende mais dele), `systems.service.ts` (sistema novo e cópia sem `ARQUETIPO`); `table-play.service.ts` (habilidades da classe em qualquer sistema; Centelha só com `ARQUETIPO`, senão custo 0; aprimorar sem `ARQUETIPO` = 400) e `board.mapper.ts` (a peça mostra a classe em qualquer sistema); `seed.js` e `test/helpers.ts`;
  - frontend: `domain/classes.ts` (listas, busca, grupos, opções do campo Classe, formulário e payload), `views/classes/{ClassListView,ClassEditView}.vue`, rotas `/classes`, `/classes/new` e `/classes/:id`, item **Classes** no menu (ícone `swords`), `api/classes.api.ts`, `utils/spark.ts`, `types/character.types.ts` (`RPGClass` novo, `ClassInput`), `domain/system-sheet.ts` (`USER_BASE_PARTS`, `userBaseParts`), `domain/systems.ts`, `SystemEditView`, `domain/editable-status.ts`, `domain/character-form.ts`, `useCharacterForm` (classes do sistema da ficha; trocar de sistema tira a classe de outro), `FormGeneral` (campo Classe: obrigatório no RPG Maker, "Sem classe" nos outros), `FormAttributes`, `FormSkills`, `SkillCard`, `SkillModal` e `TabSkills` (`showCosts`), `ClassDetailModal`, `CharacterDetailsView`, `CharacterCard`, `TabAttributes`, `OfficialRulebook`, `domain/skill-use.ts` e `SkillsPanel` (sem Centelha, **Usar** não gasta nada e não há **Aprimorar**), `TableCanvas`; tutorial (tema **Classes** com animação; textos de Personagens, Sistemas e Habilidades).
- **O quê:** qualquer usuário cria classes, privadas ou públicas, e copia qualquer uma (inclusive as oficiais). No RPG Maker a classe escolhe o atributo da Centelha (CON, DES ou INT) e as habilidades têm Centelha, Brasa e aprimoramento; nos outros sistemas a classe tem nome, descrição e habilidades, sem esses custos. A classe é de um sistema (não muda) e a ficha só escolhe classes do sistema dela. O Arquétipo vira parte exclusiva do RPG Maker.
- **Por quê:** resposta A1 do autor (2026-12-12): "Classes são livres para os jogadores e mestres"; no RPG Maker a classe escolhe o atributo da Centelha entre os 3 dos arquétipos; nos outros sistemas, "Não são chamados de arquetipos e sim classes" e as habilidades "não usam Brasa ou centelha, isso é uma energia definida ao sistema do RPGMaker"; a classe de outro sistema tem "Nome, descrição e habilidades"; os usuários têm liberdade total e "Apenas o RPGMaker será o padrão do sistema". O gasto de um Recurso do sistema por habilidade fica para o próximo PR.
- **Impacto:** migration com dados: fichas de sistemas dos usuários perdem a classe e a Centelha/Brasa (o Arquétipo deixou de existir fora do RPG Maker); `ARQUETIPO` sai desses sistemas. Contrato: `GET /classes` muda de forma (`archetype` opcional, `sparkAttribute`, `sparkFormula` calculada, `usesSpark`, `isPublic`, `official`, `isMine`, `ownerName`, `system`, `skillCount`, `characterCount`) e só lista as classes usáveis; `GET /classes/:id` ganha `skills` e `canEdit` (404 para quem não pode ver); `POST /systems` e `PUT /systems/:id` com `ARQUETIPO` = 400; `Character` ganha `sparkAttribute`/`sparkFormula`; `BoardToken.class.archetype` pode ser `null`. Testes: `class-rules.spec.ts` (novo), `spark-calculator.spec.ts`, `derived-stats.spec.ts`, `character.mapper.spec.ts`, `base-parts.spec.ts`, `board.mapper.spec.ts`, `test/classes.e2e-spec.ts` (novo), `test/system-base-parts.e2e-spec.ts`, `test/characters.e2e-spec.ts`; frontend `classes.test.ts` (novo), `spark.test.ts`, `editable-status.test.ts`, `skill-use.test.ts`, `system-sheet.test.ts`, `systems.test.ts`, `character-form.test.ts`, `useCharacterForm.test.ts`, `status-editing.test.ts`, `character-transfer.test.ts`, `tutorial.test.ts`.

### feat: NPCs do Mestre (menu próprio, ficha de NPC do PDF; fora das fichas de personagem)  (branch `feat/npcs-do-mestre`)
- **Onde:**
  - migration `20261231300000_npcs_do_mestre`: tabela `Npc` (nome, ocupação, personalidade, imagem, `maxHp`, `movement`, `dexterity`, `sheet` JSON, dono, mundo) e `TableToken.npcId` (`SetNull`); os personagens com `kind = NPC` viram `Npc` (foto → imagem; Vida, Movimento e DES da ficha; a ficha de NPC vai para `sheet`; a história entra nas Notas do Mestre como "História: …") e as peças deles viram peças de NPC (cópias guardam o próprio nome); depois saem as fichas antigas, `Character.kind`, `Character.npc` e o enum `CharacterKind`;
  - módulo novo `npcs/` (`/npcs`, `/npcs/:id`, `/npcs/:id/image`; só o dono vê e mexe, 404 para os outros; até 300 por pessoa): `domain/npc-sheet.ts` (veio de `characters/domain`; `normalizeNpcSheet`, `npcSheetOf`, `pickSheetFields`; Notas do Mestre até 5000), `domain/npc-rules.ts` (`NPC_ENTITY_LIMITS`, `tokenFromNpc`), `dto/npc-input.dto.ts` (`CreateNpcDto` = ficha de NPC + nome, ocupação, personalidade, Vida, Movimento, DES, mundo), `npc.mapper.ts`, `npcs.service.ts`, `npcs.controller.ts`; `StorageService.uploadNpcImage` (`npcs/<dono>/<id>/image`);
  - `tables`: `PlaceTokenDto.npcId` (só o Mestre, só NPC dele, mundo da mesa: `OTHER_WORLD_NPC`); `TOKEN_INCLUDE`/`toBoardToken` com `npc: { id, imageUrl }`; `copyToken` leva o `npcId`; `hpPublic` = peça de personagem (NPC não é mais personagem); ficha da mesa sem `kind`/`npc`; `characters` sem `kind`/`npc` (DTO, mapper, lista; `?kind=` é ignorado);
  - frontend: `types/npc.types.ts`, `api/npcs.api.ts`, `domain/npc.ts` (reescrito: formulário, validação, payload, busca, filtro por tipo), `components/npc/` (`NpcImage`, `NpcSheetView` e `NpcSheetForm`, que vieram de `components/character/`), `views/npcs/{NpcListView,NpcEditView}.vue`, rotas `/npcs`, `/npcs/new` e `/npcs/:id`, item **NPCs** no menu (ícone `mask`), `PiecesPanel` (seção **NPCs** do Mestre), `TokenCard` (imagem e **Ficha de NPC** para o Mestre, ataques rolam o dano), `TableView` (carrega os NPCs do Mestre), `TableCanvas` (rótulo "(NPC)"); saem o tipo e a ficha de NPC de `CharacterListView`, `CharacterEditView`, `CharacterDetailsView`, `CharacterCard`, `FormGeneral`, `SheetPanel`, `character-form.ts`, `useCharacterForm`, `character.store.ts`, `characters.api.ts` e `board.ts` (`hpVisible`); `character-transfer.ts` v6; tutorial (tema **NPCs** com animação).
- **O quê:** o NPC deixa de ser uma ficha de personagem com `tipo = NPC` e vira uma ficha própria do Mestre, só com a ficha de NPC do PDF (Secundário ou Importante) e Vida, Movimento e DES digitados. Tem menu próprio e entra na mesa pela aba Peças, como as criaturas. O jogador vê só a peça.
- **Por quê:** resposta A2 do autor (2026-12-12): menu próprio, ficha refeita só com o PDF de NPC ("o atual está com dados de ficha de jogador"), só o Mestre faz a ficha, entra pela aba Peças como as criaturas, e NPC não vira jogador nem o contrário. DES pela decisão C2 (teste de iniciativa).
- **Impacto:** migration com dados: os NPCs antigos mudam sozinhos, mas os atributos, perícias, habilidades e macros deles saem (o autor pediu a ficha só com o PDF). Contrato: `Character`/`CharacterSummary`/ficha da mesa perdem `kind` e `npc`; `BoardToken` ganha `npc`; `GET /characters?kind=` deixa de filtrar; arquivo de personagem v6 (lê v1–v5; tipo e ficha de NPC antigos são ignorados). Testes: `npc-sheet.spec.ts`, `npc-rules.spec.ts`, `board.mapper.spec.ts`, `character.mapper.spec.ts`, `test/npcs.e2e-spec.ts` (novo), `test/characters.e2e-spec.ts`, `test/table-play.e2e-spec.ts`; frontend `npc.test.ts` (reescrito), `pieces-panel.test.ts` (novo), `token-card.test.ts`, `character-form.test.ts`, `character-transfer.test.ts`, `character.store.test.ts`, `board.test.ts`, `tutorial.test.ts`.

### feat: iniciativa por teste (DES no RPG Maker; o sistema escolhe o atributo)  (branch `feat/iniciativa-por-teste`)
- **Onde:**
  - migration `20261231200000_iniciativa_por_teste`: tira `CharacterStatus.initiative`; `Creature.dexterity` e `TableToken.dexterity` (padrão 10; peças do bestiário copiam a da criatura); `RpgSystem.initiativeField` (D&D e Cthulhu = `des`);
  - `tables/domain/initiative.ts` (+ spec): rodada 0 = rolando (`rollingCombat`, `pendingEntries`, `recordInitiative`, `beginCombat`); `initiative: null` = ainda não rolou (fica no fim, sem vez); `setInitiative` e `startCombat` saíram. `domain/initiative-roll.ts` (+ spec): `initiativeFormula`, `initiativeRoll`, `initiativeScore` (nível × 1000 + dado; no d100, o dado menor primeiro; regras sem níveis: total × 1000 + dado; sem atributo: 1d20) e `initiativeTest` (o chat mostra como teste de atributo);
  - `combat.mapper.ts` (`initiativeRules`; `initiativeValueOf`: DES da ficha, Atributo do sistema ou DES da criatura; `toBoardCombat` com `rolling` e `entries[].rolled/roll`); `table-battle.service.ts` (`start` cria na rodada 0; `rollInitiative`, `finishInitiative`; `settle` a cada mudança: se ninguém com a mesa aberta e vendo a cena falta rolar, o servidor rola pelos outros e a batalha começa; peça que entra no meio rola na hora se o dono não está); `realtime/table-events.ts` (`onlineUserIds`); `dto/combat-input.dto.ts` (`RollInitiativeDto`; `initiative` saiu de `AddCombatantDto` e `UpdateCombatantDto`); rotas `POST /tables/:id/combat/initiative` e `…/initiative/finish`;
  - `systems/domain/base-parts.ts` (+ spec: `normalizeInitiativeField`, `readInitiativeField`, `initiativeSource`), DTO, serviço e mapper (`initiativeField`; a cópia leva); `creatures` (DTO, serviço, mapper e `tokenFromCreature` com `dexterity`); `characters` (sem `initiative` no DTO, no mapper e na lista); `table-play.service.ts` (ficha da mesa sem `initiative`); `seed-demo.js`;
  - frontend: `domain/battle.ts` (+ teste: `rollLabel`, `myPendingRolls`, `initiativeAsked`, `battleStatus` na rolagem; `initiativeValue` saiu), `BattlePanel.vue` (**Rolar iniciativa**, **Rolar** por peça, **Definir a ordem agora**, resultado na fila, sem o número digitado), `BattleBar.vue` (pedido de rolagem), `TableView.vue` (aviso "Role a iniciativa"), `api/tables.api.ts`, `types`; `system-sheet.ts` (`initiativeFieldOptions`, `validInitiativeField`, `initiativeAttributeLabel`), `systems.ts`, `SystemEditView` (**Iniciativa na mesa**), `SystemDetailView`; `bestiary.ts` e `CreatureEditView` (DES); ficha sem Iniciativa (`character-form.ts`, `FormAttributes`, `CharacterCard`, `CharacterDetailsView`, `SheetPanel`, `character-transfer.ts`: deixa de exportar e ignora ao importar; o formato continua v5); tutorial.
- **O quê:** a iniciativa deixa de ser um número digitado na ficha e vira um teste rolado na mesa. O Mestre escolhe as peças; os jogadores recebem o pedido; o Mestre rola as criaturas; quando ninguém com a mesa aberta falta rolar, a ordem sai sozinha. Depois da rolagem, o Mestre ainda reordena à mão.
- **Por quê:** resposta C2 do autor (2026-12-12): a iniciativa é um teste de DES, na ordem Crítico > Extremo > Bom > Normal > Fracasso > Desastre (empate: o maior dado); botão para rolar, pedido automático para os jogadores, o Mestre rola NPCs e criaturas, e a ordem sai quando todos os jogadores online rolarem. O campo Iniciativa sai da ficha; criaturas ganham DES (padrão 10). Pela "liberdade total" dos sistemas, cada um escolhe o atributo.
- **Impacto:** a migration apaga a Iniciativa digitada das fichas (decisão do autor). Batalhas em andamento continuam (filas antigas valem como já roladas; o resultado aparece como "—"). Contrato: `BoardCombat` troca `entries[].initiative` por `rolled`/`roll` e ganha `rolling`; `POST /tables/:id/combat` pode responder na rodada 0; `PATCH …/entries/:tokenId` só aceita `position` (o `whitelist` descarta `initiative`) e responde 409 durante a rolagem, como `end-turn` e `next-round`. `GET /creatures` e `GET /systems/:id` ganham `dexterity` e `initiativeField`. Testes: `initiative.spec.ts`, `initiative-roll.spec.ts`, `base-parts.spec.ts`, `creature-rules.spec.ts`, `character.mapper.spec.ts`, `test/table-battle.e2e-spec.ts` (sistema "d20 + valor" com DES 200/100/10, para a ordem ser previsível), `test/tables.realtime.e2e-spec.ts` (com o jogador conectado, a batalha espera a rolagem dele), `test/creatures.e2e-spec.ts`, `test/system-base-parts.e2e-spec.ts`, `test/ready-systems.e2e-spec.ts`; frontend `battle.test.ts`, `battle-panel.test.ts`, `system-sheet.test.ts`, `systems.test.ts`, `bestiary.test.ts`, `character-form.test.ts`, `character-transfer.test.ts`.

### feat: status calculados só na criação; depois, editados à mão (e pelo Mestre na mesa)  (branch `feat/status-editaveis`)
- **Onde:**
  - backend `characters/domain/derived-stats.ts` (+ spec): `EDITABLE_STATUS_KEYS`, `MAX_STATUS_VALUE` (9999), `resolveStatus(enviado, base, temArquétipo)`; `character.mapper.ts` (`toStatus(dto, archetype, base?)`); `characters.service.ts` (criação: base = cálculo; edição: base = status salvo, e quem ganhou arquétipo agora recebe Centelha/Brasa do cálculo); `dto/character-input.dto.ts` (`vitality`, `spark`, `embers`, `soul`, `movement` opcionais, 0–9999);
  - mesa: `tables/domain/sheet-status.ts` (+ spec: `sheetStatusKeys` pelas partes da ficha, `sheetStatusChange`), `PUT /tables/:id/tokens/:tokenId/sheet-status` (`UpdateSheetStatusDto`; dono ou Mestre; avisa `sheet:changed` e `token:updated` das peças do personagem), `GET …/sheet` → `status` ganha `vitality` e `spark`;
  - frontend: `domain/editable-status.ts` (+ teste: `calculatedStatus`, `clampStatus`, `statusFrom`, `statusChanges`), `character-form.ts` (`form.status`: `null` = ficha nova; o payload achata e limita), `FormAttributes.vue` (campos com "Pelo cálculo: X" e **Usar o cálculo dos atributos**), `SheetStatusEditor.vue` + `SheetPanel.vue` (**Editar máximos**), `api/tables.api.ts` (`updateSheetStatus`), `TableView.vue`, `character-transfer.ts` (formato **v5**: status importados como estão; v1–v4 = cálculo), tutorial.
- **O quê:** o cálculo de Vida, Centelha, Brasa, Alma e Movimento vale só na criação. Depois, o jogador edita na ficha e o dono ou o Mestre mudam pela mesa.
- **Por quê:** resposta A4 do autor (2026-12-12): "quando os jogadores evoluírem, seus status podem aumentar ou diminuir… o cálculo vale apenas na criação da ficha; após isso, coloque a opção de editar sem o cálculo" e "o Mestre muda na mesa". Os efeitos da mesa (buff/debuff de máximos) continuam como estão.
- **Impacto:** sem migration (as colunas já existiam). Contrato: `POST/PUT /characters` aceitam os 5 status (antes eram descartados); sem eles, criação calcula e edição mantém. Endpoint novo `PUT …/sheet-status`. Arquivo exportado v5. Testes: `derived-stats.spec.ts`, `character.mapper.spec.ts`, `sheet-status.spec.ts`, `test/characters.e2e-spec.ts`, `test/table-play.e2e-spec.ts`, `editable-status.test.ts`, `character-form.test.ts`, `character-transfer.test.ts`, `status-editing.test.ts`.

### feat: tipos de habilidade do personagem (ação, movimento, reação, ação bônus, passiva)  (branch `feat/tipos-de-habilidade`)
- **Onde:**
  - migration `20261231100000_tipo_de_habilidade_movimento`: `SkillType` ganha `ATIVA_MOVIMENTO`;
  - backend: `characters/domain/skill-types.ts` (+ spec: `SKILL_TYPES` na ordem da tela, `DEFAULT_SKILL_TYPE`, `isSkillType`), `dto/skill-input.dto.ts` (`type` opcional, `@IsIn`), `character-skills.service.ts` (cria com o tipo escolhido, padrão Ação; a edição troca o tipo); `test/characters.e2e-spec.ts`;
  - frontend: `domain/labels.ts` (`SKILL_TYPES` com `label` curto e `option` "Ativa (…)", `SKILL_TYPE_OPTIONS`, `DEFAULT_SKILL_TYPE`, `isSkillType`), `types/character.types.ts` (`SkillDraft.type`), `character-form.ts` (`skillDraftFrom`/`toSkillPayload` levam o tipo), `SkillModal.vue` (select **Tipo**; passiva esconde custos e salva 0/0/sem aprimoramento), `SkillCard.vue`, `FormSkills.vue`, `character-transfer.ts` (formato **v4**: `skills[].type`; arquivos v1–v3 e tipos desconhecidos viram Ação), tutorial.
- **O quê:** o jogador escolhe o tipo da habilidade que cria. Antes toda `CharacterSkill` era `ATIVA_ACAO`.
- **Por quê:** pedido do autor (lista "coisas a melhorar 2.0" e resposta A3 de 2026-12-12: Ativa (ação), Ativa (movimento), Ativa (reação), Ativa (ação bônus) e Passiva; o RPG Maker usa ação bônus).
- **Impacto:** migration nova (só um valor no enum). Contrato: `POST/PUT /characters/:id/skills` aceitam `type` (inválido = 400 "Tipo de habilidade inválido"). Arquivo exportado v4. Na mesa nada muda: passiva continua sem "Usar". Testes: `skill-types.spec.ts`, `test/characters.e2e-spec.ts`, `labels.test.ts`, `character-form.test.ts`, `character-transfer.test.ts`, `character-sheet.test.ts`, `useCharacterForm.test.ts`.

### feat: regras oficiais dos PDFs de 2026-12-10 (Brasa calculada, Ashen com CON, habilidades sem teste)  (branch `feat/regras-oficiais`)
- **Onde:**
  - backend `characters/domain`: `spark-calculator.ts` (ASHEN → `constitution`), `derived-stats.ts` (`maxEmbers` = ⌊POD/2⌋; `calculatedStatus` devolve `embers`, 0 sem arquétipo; `DamageBonus` sem `build`), `attributes.ts` (`ManualStatusValues` só com `initiative`); `character.mapper.ts` e `dto/character-input.dto.ts` (`embers` saiu do payload: o `whitelist` descarta se vier);
  - `tables/domain/skill-use.ts` (sem `skillTestAttribute` e `damageApplies`) e `table-play.service.ts` (`useSkill`: sem teste; a rolagem da mensagem é o dano, ou `{ formula: '', terms: [], total: 0 }` sem dado; `derived` = `{ damageBonus }`);
  - `prisma/seed.js`: textos das classes e habilidades dos PDFs; Têmpera, Passo Ágil e Chama Interior (+3) 0/0; Instinto de Ferro, Reflexo das Sombras e Expulsão 2/2; `sparkFormula` do Ashen `CON+POD/2`; o `upsert` agora atualiza (`update: data`) em vez de só criar. `seed-demo.js` acompanha;
  - migration `20261231000000_regras_oficiais_brasa`: recalcula `CharacterStatus.embers` (⌊POD/2⌋, 0 sem classe) e a `spark` dos Ashen;
  - frontend: `utils/spark.ts`, `domain/derived-stats.ts` (`maxEmbers`, `damageTableRows` sem Corpo), `character-form.ts` e `character-transfer.ts` (`embers` fora do formulário; o arquivo exportado continua com `status.embers`, formato v3), `FormAttributes.vue` (Brasa calculada, sem Corpo), `TabAttributes.vue` e `SheetPanel.vue` (sem Corpo), `SkillsPanel.vue` (texto sem teste), `RollResultView.vue` (formato novo + mensagens antigas), `types/play.types.ts`, `labels.ts` (foco do Ashen: Resistência), `OfficialRulebook.vue` (POD, Brasa, gastos de Centelha, uso sem teste), `tutorial.ts`.
- **O quê:** aplica os PDFs novos do sistema: Brasa calculada, Ashen com CON, habilidades que não falham, custos das reações, Chama Interior +3, textos das classes; tira o Corpo (não usado por nenhuma regra). O gasto mínimo de 1 Centelha por uso fica só como texto no livro (o autor corrigiu em 2026-12-12: o 1 é o mínimo, não o máximo).
- **Por quê:** o autor enviou os PDFs oficiais (Ashen, Shard, Lumen, Perícias, Feridas, Cenas e Ação, Dever do Mestre) e aprovou este pacote como PR 1. O resto (tipos de habilidade, bônus nos máximos, NPCs, classes de usuário) espera as respostas dele.
- **Impacto:** migration nova (só `UPDATE`). O seed passa a sobrescrever textos e custos das classes e habilidades oficiais a cada deploy. Contrato: `POST/PUT /characters` ignora `embers`; a mensagem de habilidade no chat não tem mais `roll.test` nem `roll.damage` (as antigas continuam aparecendo); `GET …/sheet` → `derived` sem `build`. Peças na mesa: a Brasa atual é limitada ao máximo novo na leitura. Testes: `spark-calculator.spec.ts`, `derived-stats.spec.ts`, `character.mapper.spec.ts`, `skill-use.spec.ts`, `test/characters.e2e-spec.ts`, `test/table-play.e2e-spec.ts`; frontend `derived-stats`, `spark`, `character-form`, `character-transfer`, `roll-result` e o novo `official-rulebook.test.ts`.

### feat: fichas e criaturas de um mundo (Mundos, parte 2)  (branch `feat/mundos-fichas`)
- **Onde:**
  - migration `20261230000000_mundos_fichas`: `Character.worldId` e `Creature.worldId` (opcionais, `ON DELETE SET NULL`, com índice);
  - `worlds/domain/world-policy.ts` (+ spec): `tableWorldError` virou `ownedWorldError` (mesa e criatura); novos `sheetWorldError` (ficha: um seu ou o de uma mesa onde joga) e `fitsTable`; `world-access.ts`: `ownedWorldId` e `sheetWorldId`;
  - `characters`: DTO `worldId` (`null` tira; sem ele, mantém), `GET /characters?worldId=` (`0` = sem mundo), `world` na lista e no detalhe; `creatures`: DTO `worldId`, `world` na resposta; `tables.service.ts` (`placeToken`): ficha ou criatura de outro mundo = 400; `test/world-sheets.e2e-spec.ts`;
  - frontend: `domain/worlds.ts` (+ teste: `sheetWorldOptions`, `worldSelectFilterOptions`, `worldQuery`, `matchesWorld`, `fitsTableWorld`), `character-form.ts` (`worldId` no formulário e no payload) + teste, `useCharacterForm` (lista de mundos; `initialWorldId` vindo de `?worldId=`), `FormGeneral` (select **Mundo**), `CharacterListView` + `character.store` (filtro por mundo) + teste, `CharacterCard` (mundo), `bestiary.ts` (`creatureToForm` troca `world` por `worldId`) + teste, `CreatureEditView` (select **Mundo**), `BestiaryView` (filtro e mundo no cartão), `TableView` + `PiecesPanel` (só fichas e criaturas que cabem na mesa; "Criar uma" leva o mundo; criatura salva da mesa vai para o mundo dela); tutorial (Mundos).
- **O quê:** fichas e criaturas também podem ser de um mundo, e a mesa de um mundo só aceita as dele (ou sem mundo). Conclui a Fase 6c.
- **Por quê:** completa o pedido "Mundos separados": sem isso, as fichas e o bestiário de campanhas diferentes continuariam misturados.
- **Impacto:** migration nova (só colunas opcionais). Contrato: `GET /characters` e `GET /creatures` ganham `world`; `POST/PUT /characters` e `POST/PATCH /creatures` aceitam `worldId`. Peças já no tabuleiro não mudam. Testes: `world-policy.spec.ts`, `test/world-sheets.e2e-spec.ts`, `worlds.test.ts`, `character-form.test.ts`, `character.store.test.ts`, `bestiary.test.ts`.

### feat: Mundos (o cenário das campanhas; a mesa pode ser de um mundo)  (branch `feat/mundos`)
- **Onde:**
  - migration `20261229000000_mundos`: tabela `World` (`ownerId` em cascata, `name`, `description`, `lore`) e `GameTable.worldId` (opcional, `ON DELETE SET NULL`, com índice);
  - backend `modules/worlds`: `domain/world-policy.ts` (+ spec: `canView`, `canEdit`, `tableWorldError`, `sortWorlds`, `WORLD_LIMITS`), `world-access.ts` (`tableWorldId`, usado por `tables.service.ts`), `world.mapper.ts`, `worlds.service.ts` (lista os seus e os das mesas onde joga; `tableCount` = mesas do mundo em que você está; editar ou excluir avisa as mesas), `worlds.controller.ts` (`/worlds`, `/worlds/:id`), DTOs; `WorldsModule` em `app.module.ts`;
  - `tables`: `CreateTableDto.worldId`, `UpdateTableDto.worldId` (`null` tira); `listForUser` e `findOne` devolvem `world: { id, name } | null`; `test/worlds.e2e-spec.ts`;
  - frontend: `types/world.types.ts`, `api/worlds.api.ts`, `domain/worlds.ts` (+ teste: formulário, grupos, `worldOptions`, `worldIdPayload`, filtro das mesas), `views/worlds/{List,Detail,Edit}View`, rotas `/worlds…`, item **Mundos** no menu (ícone `globe` novo em `AppIcon`), `TableFormModal` (select **Mundo** quando há mundos), `TableSettingsPanel` (Mestre troca; todos veem e abrem **Ler o livro do mundo** em outra aba), `TableListView` (mundo no cartão + `FilterChips` por mundo), tutorial (aba **Mundos** com animação; Mesas e Config. da mesa citam o mundo) + teste.
- **O quê:** o Mestre cria mundos com livro em Markdown e liga as mesas a eles. Quem joga numa mesa do mundo vê e lê o mundo (404 para os outros); só o dono edita. Primeira parte da Fase 6c; a segunda (`feat/mundos-fichas`) liga fichas e criaturas ao mundo.
- **Por quê:** pedido do autor ("Mundos separados. (faça)"). O modelo foi definido por mim: o mundo é o cenário da campanha e separa as mesas (e, na parte 2, as fichas e as criaturas) de campanhas diferentes.
- **Impacto:** migration nova (tabela e coluna opcional; nada muda nas mesas existentes). Contrato: `GET /tables` e `GET /tables/:id` ganham `world`. Testes: `world-policy.spec.ts`, `test/worlds.e2e-spec.ts`, `worlds.test.ts`, `tutorial.test.ts`.

### docs: decisões de 2026-12-06 (sem Admin, temas de madeira mantidos, fichas pela tela e Mundos no ROADMAP)  (branch `docs/decisoes-2026-12-06`)
- **Onde:** `docs/dev/ROADMAP.md` (Fase 5: o Admin não é necessário; nova Fase 6b, as fichas montadas pela tela, em 4 partes; nova Fase 6c, os Mundos, em 2 PRs); `CLAUDE.md`; `FRONTEND.md`, `main.css` e `theme.store.ts` (comentários sem "em teste").
- **O quê:** registra as decisões do autor e a definição das fichas pela tela (tipos Marcador, Escolha e Marcas; seções e prévia ao vivo; campos Calculado e Rolagem; Listas).
- **Por quê:** o autor respondeu às pendências: "não precisa de um usuário admin", "mantem os temas", pediu que eu definisse o que os usuários fariam nas fichas pela tela e que os Mundos fossem feitos.
- **Impacto:** só documentação e comentários.

---

## [2.0.0] — 2026-12-06

### docs: versão 2.0.0  (branch `docs/versao-2.0.0`)
- **Onde:** `CHANGELOG.md` (seção "Próxima versão" vira 2.0.0; "Em breve" sem os Conteúdos, que já existem); este arquivo (o que estava em "Não lançado" vira 2.0.0); `CLAUDE.md` (versão atual); `frontend/package.json` e `package-lock.json` (0.0.0 → 2.0.0, igual ao backend).
- **O quê:** marca o lançamento. A `develop` foi mesclada na `main` pelo autor (#68) e a produção passou a rodar a partir da `main`.
- **Por quê:** o CHANGELOG ainda tratava como "em revisão" o que já está no ar desde 2026-12-06.
- **Impacto:** só documentação e número de versão. A branch saiu da `main`, então o PR também traz para a `develop` os commits de merge #61 e #68.

### feat: sistemas prontos só com regras oficiais grátis (sai Ordem Paranormal)  (branch `feat/sistemas-so-gratis`)
- **Onde:** migration `20261228000000_tirar_ordem_paranormal` (DELETE do `RpgSystem` com `key = 'ORDEM_PARANORMAL'` se nenhuma `GameTable` nem `Character` o usa; a ligação é `RESTRICT`); `test/ready-systems.e2e-spec.ts` (a lista de prontos é só `RPGMAKER`, `DND5E`, `CTHULHU7`; o teste de edição/cópia passou para o D&D; a regra `D20_DADOS_ATRIBUTO` é testada num sistema do usuário); `test/systems.e2e-spec.ts`; comentário de `system-policy.ts`; tutorial, README, CLAUDE.md, BACKEND.md, ROADMAP.
- **O quê:** ficam só D&D 5e (SRD 5.1) e Chamado de Cthulhu (7ª edição). A regra `D20_DADOS_ATRIBUTO` continua, para os sistemas dos usuários. As cópias já feitas pelos usuários não mudam.
- **Por quê:** pedido do autor ("tire o ordem paranormal, mantenha só os gratis"): as regras de Ordem Paranormal são de um livro pago.
- **Impacto:** migration só de dados. As migrations `20261226…` e `20261227…` não foram editadas (o Prisma confere o checksum das já aplicadas); numa base nova o sistema entra e sai na mesma subida. A produção ainda não tem os sistemas prontos.

### feat: links das regras oficiais nos sistemas prontos  (branch `feat/sistemas-links-oficiais`)
- **Onde:** migration `20261227000000_links_regras_oficiais` (UPDATE do `rules` de `DND5E`, `ORDEM_PARANORMAL` e `CTHULHU7`: seção "Regras oficiais" antes de "Créditos", só se ainda não existir); `utils/markdown.ts` (hook do DOMPurify: links `http(s)` ganham `target="_blank"` e `rel="noopener noreferrer"`) + `markdown.test.ts`; `test/ready-systems.e2e-spec.ts`.
- **O quê:** D&D → dndbeyond.com/srd e as regras gratuitas; Ordem Paranormal → página do livro na Jambô; Chamado de Cthulhu → Quick-Start grátis e página do jogo na Chaosium. Links conferidos em 2026-12-06.
- **Por quê:** pedido do autor ("coloque os links das regras oficiais de cada sistema"). Os links abrem em outra aba para não tirar o jogador do app.
- **Impacto:** migration só de dados. Vale também para os links da história do personagem e dos livros dos sistemas dos usuários.

### style: nos temas de madeira, cartões e janelas ao contrário do fundo  (branch `style/madeira-contraste`)
- **Onde:** `assets/main.css` (a paleta clara vale para `.dark.madeira .frame` e a escura para `.madeira-clara .frame`, com `color-scheme` próprio); `stores/theme.store.ts` (`isLightWood`: com "Madeira (acompanha o tema)", o tema `madeira` dá janelas claras e o `madeira-clara`, escuras; os outros temas seguem iguais) + `theme.store.test.ts`; dica da opção em `AccountSettingsView.vue`; tutorial (Conta), CLAUDE.md, FRONTEND.md.
- **O quê:** fundo escuro → cartões, modais, avisos e janelas da mesa claros; fundo claro → escuros.
- **Por quê:** pedido do autor ("fundo escuro, aba clara, fundo claro, aba escuro"); na escolha, "Cartões e janelas" (o menu lateral fica como estava).
- **Impacto:** só visual. `.frame` é usada por `BaseCard`, `BaseModal`, toasts e cards das listas; dentro de um `.frame` invertido os tokens `--c-*` são os da outra madeira, então os componentes não mudam. A variante `dark:` do Tailwind (só no `AppWordmark`, fora dos cartões) continua seguindo o `<html>`.

### feat: sistemas prontos (D&D 5e SRD, Ordem Paranormal, Chamado de Cthulhu) e atributo das perícias  (branch `feat/sistemas-prontos`)
- **Onde:**
  - migration `20261226000000_sistemas_prontos`: insere `DND5E`, `ORDEM_PARANORMAL` e `CTHULHU7` em `RpgSystem` (sem dono, `baseParts = []`, `lifeField = 'pv'`, campos, rolagens rápidas e livro com créditos; `ON CONFLICT DO NOTHING`);
  - `systems/domain/system-policy.ts` (+ spec): `isOfficial` = só `RPGMAKER`; novo `isBuiltIn` (`key` preenchida); `systems.service.ts` recusa editar/excluir pronto (403) e ordena oficial → prontos → seus → comunidade; `system.mapper.ts` devolve `builtIn`;
  - `systems/domain/test-rules.ts` (+ spec): `D20_MODIFICADOR` (1d20 + ⌊(v−10)/2⌋; perícia = valor + modificador do atributo dela; 20/1 decidem) e `D20_DADOS_ATRIBUTO` (v d20, fica o maior; 0 → 2d20 fica o menor; vantagem ±1 dado; perícia = dados do atributo + valor; até 20 dados; o Mestre decide); `testFormula` recebe `TestContext { kind, attribute }`;
  - `systems/domain/sheet-template.ts` (+ spec) e DTO: `SheetField.attribute` (só PERICIA, aponta para um ATRIBUTO da lista; segue o id trocado; ligação inválida some);
  - `tables/table-play.service.ts`: teste de perícia do sistema leva o valor do atributo dela (`test.attribute`);
  - frontend: `domain/test-rules.ts` (+ teste: regras, `abilityModifier`, `modifierBonus`, `attributeDiceCount`, `describeTest` com contexto), `domain/system-sheet.ts` (+ teste: `attributeOptions`, `fieldAttribute`, `fieldAttributeLabel`, `fieldAttributeShort`), `domain/systems.ts` (+ teste: grupo `ready` "Prontos para usar", selo "Pronto", `OFFICIAL_SYSTEM_KEY`, ficha sem sistema só conta como do oficial), `SystemEditView` (select **Atributo** nas perícias), `SystemListView`/`SystemDetailView`, `SheetPanel` (sigla do atributo e descrição pelo contexto), `RollResultView`, `FormSystemSheet`, `CharacterCard`, tipos.
- **O quê:** três sistemas prontos, só leitura e copiáveis, e duas regras de teste que dependem do atributo de cada perícia.
- **Por quê:** pedido do autor ("Coloque os sistemas de D&D, Ordem paranormal e outro famoso"). O terceiro escolhido foi Chamado de Cthulhu, que usa a regra d100 que já existia (e inspira o RPG Maker). D&D e Ordem Paranormal precisavam do atributo da perícia para rolar certo.
- **Impacto:** migration (só insere). `official` passa a ser só o RPG Maker; quem precisa de "veio com o app" usa `builtIn`. Conteúdo: o D&D usa termos do SRD 5.1 (CC BY 4.0, com a atribuição no livro); Ordem Paranormal e Chamado de Cthulhu trazem só nomes de campos e um resumo próprio de como rolar no app (fichas não oficiais, sem texto dos livros). Testes: `test-rules.spec.ts`, `sheet-template.spec.ts`, `system-policy.spec.ts`, `test/ready-systems.e2e-spec.ts`, `test/systems.e2e-spec.ts`, `test-rules.test.ts`, `system-sheet.test.ts`, `systems.test.ts`.

### feat: o sistema escolhe as partes da ficha base  (branch `feat/sistemas-partes-da-ficha`)
- **Onde:**
  - `prisma/schema.prisma` + migration `20261225000000_partes_da_ficha_por_sistema`: `RpgSystem.baseParts TEXT[]` (padrão: as 4 partes), `RpgSystem.lifeField VARCHAR(20)`, `Character.classId` opcional (FK `ON DELETE SET NULL`);
  - `systems/domain/base-parts.ts` (+ spec): `normalizeBaseParts` (Arquétipo precisa de Atributos; Habilidades precisam do Arquétipo), `readBaseParts` (fora do formato = todas), `normalizeLifeField`/`readLifeField` (só um RECURSO, só sem ATRIBUTOS), `sheetMaxLife`;
  - `systems.service.ts`/DTO/mapper: `baseParts` e `lifeField` no criar/editar/copiar/detalhe; edição parcial com campo de Vida removido vira `null` sem erro;
  - `characters.service.ts`, `character.mapper.ts`, `domain/derived-stats.ts`, DTO: sem ARQUETIPO a ficha não guarda classe (`classId = null`, Centelha 0); com ele, `classId` continua obrigatório (400 "Escolha o arquétipo"); o sistema da ficha (detalhe e lista) leva `baseParts`/`lifeField`;
  - `tables/board.mapper.ts`: Vida máxima da peça pelos Atributos ou pelo Recurso `lifeField` (0 = sem Vida); sem ARQUETIPO, Centelha/Brasa `null` e `character.class = null`; `systemSheet` e `system` não vão para a peça;
  - `tables/table-play.service.ts`: testes de atributo/perícia e habilidades de partes desligadas = 400; `GET …/sheet` com `baseParts` e só as partes usadas (`status` com `null` no que não vale; `systemSheet.lifeField`);
  - frontend: `domain/system-sheet.ts` (+ teste: `partsOf`, `toggleBasePart`, `lifeFieldOptions`, `validLifeField`, `newFieldId`), `domain/systems.ts`, `domain/character-form.ts` (classe só com ARQUETIPO), `useCharacterForm`, `SystemEditView` (card **Ficha base do RPG Maker** + **Vida na mesa**; campos novos com id do navegador), `SystemDetailView`, `CharacterEditView`/`CharacterDetailsView` (abas e status pelas partes), `FormGeneral` (sem o select de classe), `CharacterCard`, `CharacterAvatar` (aro neutro sem arquétipo), `TabSkills`, `TabAttributes`, `SheetPanel` (sem Atributos/Perícias desligados; o Recurso da Vida sai da lista), `TokenCard`, `TableCanvas`, `SkillsPanel`, `PiecesPanel`, `character-transfer.ts` (ficha sem classe não gera aviso).
- **O quê:** o dono do sistema liga/desliga Arquétipo, Atributos, Perícias e Habilidades; sem os Atributos escolhe o Recurso que é a Vida da peça na mesa.
- **Por quê:** pedido do autor ("comece a criar a parte dos outros sistemas"; opção "Escolher partes"): sistemas de outros jogos não usam a ficha do RPG Maker.
- **Impacto:** migration (sistemas antigos ficam com as 4 partes; nenhuma ficha muda). `classId`/`class_name`/`archetype` podem ser `null` nas respostas de fichas e `character.class` pode ser `null` na peça. Testes: `base-parts.spec.ts`, `board.mapper.spec.ts`, `character.mapper.spec.ts`, `test/system-base-parts.e2e-spec.ts`, `system-sheet.test.ts`, `systems.test.ts`, `character-form.test.ts`.

### style: madeira no miolo das janelas, madeira que acompanha o tema e temas de madeira  (branch `style/madeira-pagina`)
- **Onde:**
  - `assets/main.css`: paletas de madeira (escura e clara) com todos os tokens `--c-*`, aplicadas aos temas `.dark.madeira` / `.madeira-clara` e ao `.panel-sheet` das janelas da Mesa (que fica transparente sobre a madeira; o Clássico continua como era); veio de madeira no `.board` dos temas de madeira;
  - `stores/theme.store.ts` (+ testes): `THEMES` ganha `madeira` e `madeira-clara`; `toggledTheme` (☀/☾: madeira ↔ madeira-clara; claro ↔ último entre escuro/roxo); `HUD_STYLES` = `madeira` (acompanha o tema, `isLightWood`) | `madeira-escura` | `madeira-clara` | `classico`;
  - `AccountSettingsView.vue`: os dois temas novos e as quatro opções de madeira da mesa;
  - `composables/useMovablePanel.ts` (+ teste em `floating-panel.test.ts`): janela movida ganha `margin: 0`;
  - tutorial (tema Conta), README, CLAUDE.md, FRONTEND.md.
- **Por quê:** pedidos do autor: o miolo das janelas deve ser madeira como as bordas; ver o app todo em madeira; madeira clara no tema claro e escura no escuro; a ficha da peça não passava para a esquerda do chat (a margem `sm:ml-[22.75rem]` que desvia do chat continuava valendo com `position: fixed`).
- **Impacto:** sem backend. Quem tinha "Madeira escura" salva (`hud-style = madeira`) passa a ter a madeira que acompanha o tema (é o pedido). Contraste: madeira escura, texto ≈ 9,4:1; clara, ≈ 9,6:1 (apagado ≥ 4,7:1).

### feat: cada jogador numa cena, escolhida pelo Mestre  (branch `feat/cenas-por-jogador`)
- **Onde:**
  - `prisma/schema.prisma` + migration `20261224000000_cena_de_cada_jogador`: `TableMember.sceneId` (`null` = a principal, `GameTable.activeSceneId`; FK `ON DELETE SET NULL`, índice);
  - `tables/domain/scene-rules.ts` (+ spec): `placeOf`, `playersIn`, `sceneAudience` (`'all'` ou `{ players }`), `audienceIncludes`, `audienceHasPlayers`, `storedPlace`;
  - `table-access.service.ts`: `sceneOf(me)` (Mestre → principal; jogador → a dele), `seesScene`, `players(tableId)`; `sceneFor` usa a cena do membro e devolve 403 em outra; peça de outra cena continua 404;
  - `table-scenes.service.ts` / controller: `activate` sem corpo (vira a principal, todos os `sceneId` voltam a `null`, as peças não se mexem); `POST /tables/:id/scenes/:sceneId/players { userIds }` (só jogadores da mesa, senão 400); `summaries` com `playerIds`; apagar uma cena avisa quem estava nela; `saveExplored` só na cena do jogador;
  - `realtime/table-events.ts` e `tables.gateway.ts`: avisos e régua pelo público da cena (`audienceIncludes`); `scene:activated { sceneId, userIds }`;
  - `table-battle.service.ts`: mensagens da batalha no chat de qualquer cena com jogadores (o chat é um só);
  - frontend: `domain/scenes.ts` (+ teste), `ScenesPanel.vue` (+ teste: quem está em cada cena, **Levar jogadores**, **Abrir**, sem a opção de levar as peças), `TableView.vue` (aviso "Você está em X. Nela: …", `assignPlayers`, `onSceneActivated` só recarrega para os `userIds`), `api/tables.api.ts` (`assignScenePlayers`), `types/table.types.ts` (`SceneSummary.playerIds`), tutorial.
- **Por quê:** pedido do autor: cada cena com a sua configuração (sem trazer os personagens) e o Mestre escolhendo quais jogadores veem cada cena. O chat (inclusive as batalhas de outras cenas) continua junto.
- **Impacto:** migration nova (aditiva). **Quebra de contrato:** `POST …/activate` não aceita mais `bringCharacters` (400) e `scene:activated` ganhou `userIds`. Testes: `scene-rules.spec.ts`, `test/table-scenes.e2e-spec.ts` e `test/tables.realtime.e2e-spec.ts` atualizados.

### feat: atalhos de teclado para as abas da mesa  (branch `feat/atalhos`)
- **Onde:**
  - `domain/shortcuts.ts` (+ teste): `DEFAULT_SHORTCUTS` (P, B, F, H, I, C, J, A, E, M, ?), `comboFromEvent` (letras/números pelo `code`, `Alt+`/`Shift+` na frente; Shift não conta em símbolos; Ctrl/⌘, Esc, Enter, Tab, Espaço, Backspace/Delete e setas recusados), `isCombo`, `readShortcuts` (escolhas salvas, inclusive `null`, + padrões ainda livres, sem repetir), `actionFor`, `assignShortcut` (devolve a aba que perdeu a tecla);
  - `stores/shortcuts.store.ts`: `localStorage['rpgmaker.shortcuts']`; `set` / `reset`;
  - `components/settings/ShortcutSettings.vue` (+ teste) na nova aba **Atalhos** de `AccountSettingsView` (aceita `?tab=shortcuts`): toque e aperte a tecla; Esc cancela, Backspace tira, aviso quando outra aba perde a tecla;
  - `domain/table-panels.ts`: `PANEL_LABELS` e `MASTER_ONLY_PANELS` (o `PANELS` do TableView passa a usá-los);
  - `TableView.vue`: `onShortcutKey` no `window` (ignora repetição, campos de texto e diálogos abertos; só abas visíveis para o papel) → `togglePanel`;
  - `TablePanelBar.vue` (+ teste): prop `shortcuts`; dica "Ficha (atalho: F)", `aria-keyshortcuts` e `<kbd>` na lista "Mais"; no TableView a barra ganhou `z-35` (a lista "Mais" abria atrás das janelas abertas, `z-30`);
  - `domain/tutorial.ts`: temas Tabuleiro (lista de atalhos) e Conta (Madeira da mesa e Atalhos).
- **Por quê:** pedido do autor: atalhos para cada aba da mesa, configuráveis em Configurações, com padrões definidos.
- **Impacto:** sem backend. Os atalhos ficam no navegador (por aparelho, não por conta).

### style: madeira em todas as janelas da mesa, madeira clara e ajustes  (branch `style/madeira-padrao`)
- **Onde:**
  - `assets/main.css`: variáveis `--tbl-*` (madeira da mesa: escura = `--hud-wood`/`--wood-*`; `.wood-light` = carvalho `#cfab82` com texto `#2a1b0e` ≈ 7,8:1; `.hud-classic` = papel/grafite) e tokens Tailwind `panel*`; `.hud*` e `.wood-panel` passam a usar as variáveis; `.panel-sheet` (folha do conteúdo; no Clássico ocupa tudo); botão ativo marrom na madeira clara; `.chat-card` / `.chat-name` e as cores `--chat-*` (claro e escuros);
  - `stores/theme.store.ts`: `HUD_STYLES` = `madeira` | `madeira-clara` | `classico` (classes `wood-light` / `hud-classic`); `AccountSettingsView`: "Madeira da mesa" com três miniaturas;
  - `FloatingPanel.vue`: sempre `wood-panel`; corpo em `panel-sheet` (prop `bare` tira; o chat usa); a prop `wood` saiu;
  - `TokenCard.vue`: mesma moldura; `TablePanelBar.vue`: o menu "Mais" usa as classes `hud*`;
  - `domain/chat-colors.ts`: as cores viraram variáveis CSS (`var(--chat-master)`, `var(--chat-1..8)`); `ChatPanel.vue`: `chat-card` com `--who` no style e o nome em `chat-name`;
  - `domain/dice.ts`: `CHAT_DICE` (sem o d6) numa grade de 6 colunas;
  - `domain/board.ts`: `resizeHandlePx(lado da peça na tela)` = 30%, entre 8 e 18 px; usado em `TableCanvas.handleStyle`;
  - `TableView.vue`: o contêiner de baixo não tem mais `pl-[22.75rem]` com o chat aberto; o cartão e a barra de seleção ganham `CHAT_SIDE` (`sm:ml-[22.75rem]`) e a batalha e as ferramentas `CHAT_CENTER` (`sm:max-2xl:ml-[22.75rem]`): centralizadas na tela a partir de 1536px.
- **Por quê:** o autor aprovou a madeira e pediu o mesmo visual em todas as janelas, mais uma madeira clara; as cores do chat (tokens do tema) ficavam fracas, principalmente o Mestre em latão sobre o roxo; com o chat aberto a barra de baixo saía do centro; a alça de 18 px fixos ficava maior que a peça com pouco zoom; d6 fora do chat para caber numa linha.
- **Impacto:** sem backend. A escolha antiga `hud-style` continua valendo (`madeira` / `classico`). Testes: `theme.store`, `floating-panel`, `chat-panel`, `chat-colors`, `board` (alça). A decisão pendente do PR anterior (madeira × clássico) foi tomada: fica a madeira, com o Clássico como opção.

### feat: cores no chat, chat em madeira e várias peças de uma vez  (branch `feat/chat-e-selecao`)
- **Onde (backend):**
  - `tables/domain/group-move.ts` (+ spec): `groupMoveConflict(moves, sceneTokens)`, `GROUP_MOVE_LIMIT = 50`;
  - `table-access.service.ts`: `controllableTokens(userId, tableId, ids)` (todas existem, são da mesma cena, você controla e a cena não está só em preparo);
  - `tables.service.ts` (`moveTokens`), `tables.controller.ts` (`POST /tables/:id/tokens/move`), `dto/table-input.dto.ts` (`MoveTokensDto`, 1 a 50 `{ id, x, y }`);
  - `test/tables.e2e-spec.ts`: grupo andando em fila; 403/409/400/404 sem mover nada.
- **Onde (frontend):**
  - `domain/selection.ts` (+ teste): `toggleInSelection`, `tokensInRect` (pelo centro da peça), `groupMoves`, `groupMoveBlocked` (espelha o servidor);
  - `TableCanvas.vue`: `v-model:selection`, prop `multiSelect`, emit `move-group`; gesto `marquee` (Ctrl/Shift/Meta ou `multiSelect` + arrastar no vazio, ferramenta Mover); arrastar uma peça escolhida leva o grupo (prévia com uma casa de destino por peça); setas movem o grupo; tocar no vazio com várias escolhidas solta a seleção; + teste de montagem `table-canvas-selection.test.ts`;
  - `TableView.vue`: barra `selection-bar` (contagem, **Selecionar várias**/**Pronto**, **Soltar**), `moveGroup` otimista (reverte tudo se o servidor recusar); com várias escolhidas o cartão da peça some; `api/tables.api.ts`: `moveTokens`;
  - `domain/chat-colors.ts` (+ teste): Mestre em latão (`MASTER_COLOR`), jogadores numa paleta de 8 cores do tema, na ordem da mesa; quem saiu da mesa ganha uma cor fixa pelo id;
  - `ChatPanel.vue`: `FloatingPanel wood`; mensagens em cartas (`border-l-4` na cor do autor, nome na mesma cor); o "rolar em nome de" (`roll-as`) foi para o cabeçalho e a contagem de mensagens saiu; área dos dados recolhível (`dice-toggle`, `localStorage['rpgmaker.chat.dice']`); + teste `chat-panel.test.ts`;
  - `FloatingPanel.vue`: prop `wood`; `main.css`: `.wood-panel` (madeira com veio vertical, independente de `hud-classic`);
  - `TablePanelBar.vue`: tirado o `relative` da raiz (anulava o `absolute` do TableView e jogava a barra para a esquerda); + teste de regressão;
  - `domain/tutorial.ts`: temas **Peças** (várias de uma vez) e **Chat e dados** (seletor no alto, dados recolhíveis, cores).
- **O quê / Por quê:** pedidos do autor: cor por jogador no chat; madeira **no chat** (onde ficam os dados), com as rolagens em cartas claras para se destacarem; o seletor no lugar da contagem; dados minimizáveis; mover várias peças "como no Windows"; e o conserto da barra de cima.
- **Por que uma rota em lote:** mover as peças uma a uma faria cada uma bater nas posições antigas das outras (uma fila andando uma casa). `POST …/tokens/move` confere tudo de uma vez contra as posições finais e grava numa transação: todas ou nenhuma. Os avisos continuam `token:updated` (um por peça), sem evento novo.
- **Impacto:** sem migration. Rota nova (`POST /tables/:id/tokens/move`). Testes: backend unit (`group-move.spec.ts`) e e2e (`tables`); frontend `selection`, `chat-colors`, `chat-panel`, `table-canvas-selection`, `table-panel-bar`.

### style: barras da mesa em madeira, com o visual clássico guardado como opção  (branch `style/barras-madeira`)
- **Onde:** `assets/main.css`:
  - `.hud*` passam a ser madeira: veio horizontal, borda escura, brilho em cima e botão ativo em latão (`--c-accent-bg` com sombra interna);
  - token novo `--hud-wood` (no claro, `#6b4e33`, um tom abaixo do menu; no escuro e no roxo, igual a `--wood-base`);
  - `.hud-accent` para ícones em destaque;
  - o visual anterior fica em `.hud-classic .hud*`.

  Outros arquivos:
  - `stores/theme.store.ts`: `hudStyle` (`madeira` | `classico`, `localStorage['hud-style']`, classe `hud-classic` no `<html>`); + teste.
  - `AccountSettingsView`: **Barras da mesa**, com miniaturas pintadas pelas variáveis do tema.
  - `.hud` aplicado também em `DiceTray`, `BattleBar` e no nome da mesa (`TableView`). O "Ao vivo" deixou o texto verde (baixo contraste na madeira); a bolinha continua verde.
- **O quê / Por quê:** pedido do autor, que achou que o fundo de madeira deixa os menus mais fáceis de ver. As referências consultadas sobre HUD de jogos e mesas virtuais apontam na mesma direção (diretriz de contraste do Xbox e diretrizes de acessibilidade de jogos):
  - fundo sólido atrás dos controles;
  - contorno e sombra para separar do cenário;
  - contraste medido contra a pior parte do fundo;
  - contraste moderado e, de preferência, ajustável.

  Contraste do texto na madeira: claro 6,6:1, escuro 10:1, roxo 10,7:1. O ícone em latão fica acima de 3:1. O autor pediu para **guardar o visual anterior**: até ele decidir, os dois existem e são escolhidos em Configurações.
- **Impacto:** só frontend.
  - **Para desfazer a madeira:** trocar o padrão de `hudStyle` para `classico`.
  - **Para remover o clássico:** apagar o bloco `.hud-classic` do `main.css`, o `HUD_STYLES`/`hudStyle` do store e a seção em Configurações.

### feat: mesa mais organizada — animação da rolagem repetida, menus recolhíveis, ferramentas agrupadas, "Ver como jogador" e janelas móveis  (branch `feat/mesa-organizada`)
- **Onde (só frontend):**
  - **Dados:** `domain/dice-tray.ts` (`rollLines`, `RollLine`, `MAX_ANIMATED_LINES`, `MAX_LINE_DICE`; `rollFaces` junta os dados de todas as repetições; + testes), `DiceRollOverlay` (linhas numeradas com o total de cada repetição, `aria-label` em `computed`, `z-35`; + teste novo `dice-roll-overlay.test.ts`), `TableView` (`animateRoll` manda `lines`; os avisos de rolagem também em `z-35`).
  - **Menus de cima:** `domain/table-panels.ts` (`TABLE_PANEL_IDS`, `DEFAULT_PINNED` por papel, `readPinned`, `togglePinned`, `splitPanels`; + testes) e `components/table/TablePanelBar.vue` (barra com os fixados + "Mais" com alfinete por menu; badges; + teste). O `TableView` deixou de ter a `<nav>` própria: guarda a escolha em `localStorage` (`rpgmaker.table.pinned.<master|player>`) **só quando a pessoa muda** (quem nunca mexeu acompanha o padrão) e monta os badges (`panelBadges`).
  - **Ferramentas:** `BoardToolbar` agrupa `erase` em **Desenhar** (Lápis/Borracha + **Limpar tudo** do Mestre) e `walls` em **Névoa** (Névoa/Paredes + **Ver como jogador**); `pick` lembra a última escolha de cada grupo. Os valores de `BoardTool` não mudaram (o `TableCanvas` continua igual nisso). + teste `board-toolbar.test.ts`.
  - **Ver como jogador:** `useFogVision` ganhou `previewIds` (Mestre: peças de onde ele olha; a prévia não grava penumbra; + testes). `TableCanvas` troca `isMaster` por `seeThrough` (= Mestre sem `visionAreas`) na opacidade, na penumbra e no recorte da visão. `TableView`: `fogPreview`, `fogPreviewIds` (peça selecionada ou, sem seleção, as peças de personagens) e o aviso **Vendo como jogador · Sair**.
  - **Janelas móveis:** `domain/panel-layout.ts` (`clampPlace`, `clampHeight`, `clampSheetHeight`, `readLayout`, `isCustomLayout`; + testes) e `composables/useMovablePanel.ts` (arrastar pelo título no computador, alça de altura embaixo no computador e em cima no celular, setas do teclado, `reset`, reencaixe ao redimensionar a tela; sem `matchMedia` vale como computador). Aplicado no `FloatingPanel` (chave = `layoutKey` ou o título; botão "voltar ao lugar") e no `TokenCard` (cabeçalho fixo e corpo com rolagem própria). Guardado em `rpgmaker.table.layout.<chave>`. + teste `floating-panel.test.ts`.
  - **Visual:** classes `.hud`, `.hud-btn`, `.hud-btn-on`, `.hud-sep`, `.hud-text`, `.hud-muted` em `assets/main.css` (mesmo visual de antes, agora num lugar só) usadas pela barra de cima e pela barra de ferramentas. Ícones novos: `more`, `pin`, `pin-off`, `grip`, `reset`.
  - **Tutorial:** tema novo `walls` (texto em `domain/tutorial.ts` e cena animada em `TutorialAnimation.vue`), `topicForPanel(null, 'walls')` → `walls`; textos de Desenhar, Cenas, Peças, Jogadores, Mesa e Tabuleiro citam os botões novos.
- **O quê / Por quê (pedidos do autor):**
  - `2#d20+3` aparecia certo no chat, mas a animação usava só `roll.terms` (a 1ª repetição) e o total dela.
  - No celular, a animação (`z-20`) ficava atrás das gavetas (`FloatingPanel`, `z-30`). Agora `z-35`: acima dos painéis, abaixo do menu do app (`z-40`/`z-50`) e das janelas de confirmação.
  - As paredes funcionavam (e2e e testes do `useFogVision`), mas o Mestre não tinha como ver o efeito: ele enxerga através da névoa e, sem **Visão** na peça, ela só vê a si mesma. "Ver como jogador" e o tutorial resolvem isso.
  - Menos botões na barra de baixo e nos menus de cima (o jogador quase não usa Peças; o Mestre mexe pouco em Mesa).
  - Janelas móveis com altura ajustável e largura fixa (o conteúdo foi desenhado para 22rem/20rem).
- **Impacto:** sem backend, sem migration. Duas chaves novas no `localStorage`. Os botões de ferramenta mudaram (testes de ponta a ponta futuros devem usar Desenhar → Borracha e Névoa → Paredes).

### feat: rolagem repetida `N#fórmula`  (branch `feat/dados-repetidos`)
- **Onde:**
  - **Backend:** `tables/domain/dice.ts` (`DICE_LIMITS.maxRepeat`, `parseRepeatFormula`, `rollRepeated`, `RepeatedRollResult`; + spec) e `table-play.service.ts` (`roll` e `addMacro` usam a leitura com repetição). E2e em `test/table-play.e2e-spec.ts`.
  - **Frontend:** `domain/dice.ts` (`looksLikeRoll`, `MAX_REPEAT`; `parseChatInput` e `describeRoll` entendem a repetição; + testes), `RollResultView` (uma linha numerada por resultado, prop `compact`; + teste), `SkillsPanel` (rolagem pronta aceita `N#`), dica no `ChatPanel`, tipo `RollResult.repeat`, tutorial.
- **O quê:** `3#1d20+3` rola `1d20+3` três vezes e publica **uma** mensagem no chat. `roll.formula` = `3#1d20+3`, `roll.repeat` = os três resultados (cada um com `formula: '1d20+3'`) e, em cima, o primeiro (quem não conhece `repeat` ainda mostra algo certo). Sem `#`, ou com `1#`, é a rolagem comum. Repete de 1 a 20 vezes; o limite de 100 dados soma as repetições. Vale no chat (`3#1d20+3`, `/r 3#1d20+3 Ataques`) e nas rolagens prontas; os testes de perícia, atributo e habilidade não repetem. Os ataques do bestiário continuam com a fórmula simples (`looksLikeFormula`).
- **Por quê:** pedido do autor (exemplo: `3#1d20+3` → três linhas `1d20+3`, cada uma com o total).
- **Impacto:** `POST /tables/:id/rolls` e `POST …/macros` aceitam `N#`. Mensagens novas podem trazer `roll.repeat`; as antigas não mudam. Sem migration.

### feat: névoa com paredes, linha de visão e penumbra  (branch `feat/nevoa-obstaculos`)
- **Onde:**
  - **Banco:** migration `20261223000000_obstaculos_e_penumbra` (aditiva): `TableScene.walls` (JSON `[{ id, x1, y1, x2, y2 }]`), `TableScene.fogVersion` e o modelo `TableSceneMemory` (o que cada jogador viu em cada cena: `spans` = faixas `[y, x0, x1, …]`, `version`; único por cena e usuário, cascade).
  - **Backend:** `tables/domain/walls.ts` (`snapHalf`, `normalizeWall`, `addWalls`, `removeWall`, `readWalls`; + spec), `domain/explored.ts` (`readExplored`, `mergeExplored`; + spec), `table-scenes.service.ts` (`addWalls`/`removeWall`/`clearWalls` com a cena travada por `SELECT … FOR UPDATE`; `saveExplored` com concorrência otimista; `updateFog` com `reset` apaga as memórias e sobe `fogVersion`; `board()` devolve `explored` de quem olha), `table-scenes.controller.ts`, DTOs (`WallDto`, `AddWallsDto`, `SaveExploredDto`), `board.mapper.ts` (`toBoardScene` com `walls` e `fog.version`). E2e em `test/table-scenes.e2e-spec.ts`.
  - **Frontend:** `domain/vision.ts` (`wallFromDrag`, `wallAt`, `visibilityPolygon`, `pointInPolygon`, `polygonSpans`, `mergeExplored`, `newSpans`, `pointVisible`; + testes), `composables/useFogVision.ts` (visão das peças do jogador, peças escondidas, envio da penumbra com espera de 1 s; + testes), `TableCanvas` (ferramenta `walls`, desenho das paredes para o Mestre, penumbra, polígonos de visão no lugar dos círculos, `hiddenTokenIds`), `BoardToolbar` (ferramenta **Paredes** com **Tirar todas**), `TableView` (`changeWalls`, `addWall`, `removeWall`, `clearWalls`, modal **Tirar todas as paredes**; `setScene` esquece a penumbra quando `fog.version` muda), `tables.api.ts`, tipos (`Wall`, `BoardScene.walls`, `BoardFog.version`, `Board.explored`), ícone `wall`, tutorial.
- **O quê:**
  - **Paredes:** segmentos com as pontas de meia em meia casa (até 200 casas de comprimento, 1.000 por cena, 50 por envio; repetidas ficam de fora). Só o Mestre põe e tira; os jogadores recebem as paredes (para calcular a visão), mas não as veem desenhadas.
  - **Linha de visão:** calculada no navegador: raios em volta do centro da peça (72 no círculo + rentes às pontas das paredes), cortados pela primeira parede. O raio é o da visão da peça (PR 5).
  - **Penumbra (regra do autor):** o que o jogador já viu fica com o mapa à vista e mais escuro; as peças dos outros só aparecem dentro da visão atual ou de uma área revelada pelo Mestre. O navegador manda só as casas novas (`POST …/explored`, 3.000 faixas por envio; até 10.000 guardadas). Só a cena ativa e a versão atual da névoa são guardadas (aviso atrasado é ignorado). "Cobrir tudo" começa outra versão.
  - Peças fora da vista não são desenhadas para o jogador (antes, ficavam só por baixo da névoa e o nome aparecia ao passar o mouse).
- **Por quê:** PR 6 de 6 do combate no tabuleiro (ROADMAP 4i), pedido do autor.
- **Impacto:**
  - migration aditiva;
  - rotas novas `POST|DELETE /tables/:id/scenes/:sceneId/walls`, `DELETE …/walls/:wallId` (Mestre) e `POST …/explored` (todos, 204);
  - `board.walls`, `board.fog.version` e `board.explored` no tabuleiro; `board:scene` leva `walls` e `fog.version`.
  - Continua só visual: as peças continuam chegando a todos pela API, e quem abrir o código da página vê tudo.

### feat: névoa com pincel redondo e visão das peças  (branch `feat/nevoa-pincel-e-visao`)
- **Onde:**
  - **Banco:** `TableToken.vision Int?` (migration `20261222000000_visao_das_pecas`, aditiva). A névoa (`TableScene.fog`, JSON) passa a aceitar pinceladas ao lado dos retângulos (sem migration).
  - **Backend:** `tables/domain/scene-rules.ts` (`FogBrush`, `FogShape`, `isBrush`, `normalizeFogBrush`, `fogBounds`, `brushPointCount`, `pushFogShape` no lugar de `pushFogRect`, `readFog` lê as duas formas; + spec), `domain/board-rules.ts` (`TOKEN_VISION`, `clampVision`; + spec), `dto/scene-input.dto.ts` (`FogBrushDto`, `UpdateFogDto.brush`), `dto/table-input.dto.ts` (`UpdateTokenDto.vision`), `table-scenes.service.ts` (`updateFog` com `brush`), `tables.service.ts` (`updateToken`: visão só do Mestre, 403; `copyToken` copia a visão), `board.mapper.ts` (`vision` na peça). E2e em `test/table-scenes.e2e-spec.ts`.
  - **Frontend:** `domain/fog.ts` (espelho das regras + `addBrushPoint`, `shapeContains`, `isPointFogged`, `visionRadius`, `visionLabel`, `stepVision`; + testes), `BoardToolbar` (Retângulo / Pincel pequeno, médio e grande), `TableCanvas` (gesto do pincel, traço de pontas redondas na névoa, contorno do pincel sob o mouse, círculo de visão das peças do jogador), `TokenCard` (**Visão** com − e +, só para o Mestre; + teste), `TableView` (`fogBrush`, `onFogShape`), tipos (`FogBrush`, `FogShape`, `BoardToken.vision`), tutorial.
- **O quê:**
  - **Pincel:** a pincelada é um traço grosso de pontas redondas: `{ shape: 'brush', points: [x0, y0, …], r, reveal }`, em casas. Um ponto só = um círculo. Raio de 0,5 a 10 casas, até 400 pontos por pincelada e 20.000 na cena; o cliente só guarda pontos afastados (`max(0,2; r × 0,35)` casa). Um retângulo novo tira as formas que ficam inteiras por baixo dele.
  - **Visão:** raio em casas a partir da borda da peça (1 a 60; `null` = só a peça, como antes). Só o Mestre define. Com a névoa ligada, o jogador vê esse círculo em volta das peças que controla. Os botões andam de 1 em 1 até 10 e depois de 5 em 5.
  - **Régua:** 1 casa = 1,5 m foi confirmado pelo autor (deixou de ser provisório).
- **Por quê:** PR 5 de 6 do combate no tabuleiro (ROADMAP 4i), pedido do autor.
- **Impacto:**
  - migration aditiva;
  - `PATCH /tables/:id/scenes/:sceneId/fog` aceita `brush`;
  - `PATCH /tables/:id/tokens/:tokenId` aceita `vision` (número ou `null`, só o Mestre);
  - `board.fog.rects` pode trazer pinceladas, e todas as peças trazem `vision`.

### feat: batalha — fila de iniciativa, rodadas e efeitos por turno  (branch `feat/mesa-combate`)
- **Onde:**
  - **Banco:** modelo `TableCombat` (um por cena, `sceneId` único, cascade; `round`, `turn`, `entries` JSON, `updatedAt` para concorrência otimista). Migration `20261221000000_batalha_e_iniciativa` (aditiva). Os efeitos (JSON) ganharam `perTurn` e `turns` (sem migration: lidos com padrão 0/null).
  - **Backend:** `tables/domain/initiative.ts` (+ spec: `startCombat`, `endTurn`, `nextRound`, `addEntry`, `removeEntry`, `pruneEntries`, `moveEntry`, `setInitiative`, `turnChanged`, `combatMessages`); `token-effects.ts` (`perTurn`, `turns`, `startOfTurn`, `endOfTurn`, `tickMessage`; + spec). `combat.mapper.ts` (`BATTLE_TOKEN_SELECT`, `entryFor`, `liveCombat`, `toBoardCombat`, `boardCombat`). `TableBattleService` + `TableBattleController` (`/tables/:id/combat`). `TableCombatService`: `turnStart`/`turnEnd` (sem checar quem controla) e `write` com `null` = nada a gravar; `AddEffectDto.perTurn/turns`. `TablesService.removeToken` tira a peça da fila (`battle.tokensGone`). `table-scenes.service.ts`: o tabuleiro leva `combat`. `board.mapper.ts`: `tokenName` exportado; `tokenForViewer` zera `perTurn` na Vida secreta. Evento `combat:changed`. E2e: `test/table-battle.e2e-spec.ts` (novo) e um caso em `tables.realtime.e2e-spec`.
  - **Frontend:** `domain/battle.ts` (+ teste), `domain/token-effects.ts` (modelos com dano/cura por turno e duração, `effectSummary`, `effectError`; + testes), `BattlePanel.vue` (novo painel **Batalha**; + teste), `BattleBar.vue` (barra "Rodada · Vez de…" com **Finalizar ação**), `TokenCombat` (campos **Por turno**, **Quanto** e **Duração (turnos)**), `TableCanvas` (anel tracejado na peça da vez), `TableView` (`combat`, `battleAction`, `startBattle`, `endTurn`, `nextRound`, `endBattle`, aviso "Sua vez", modal **Finalizar batalha**), `tables.api.ts`, `useTableRealtime` (`onCombat`), tipos (`BoardCombat`, `TokenEffect.perTurn/turns`), tutorial (tópico **Batalha** + animação; Combate cita os efeitos por turno).
- **O quê:**
  - **Fila (regras do autor):** ordem pela Iniciativa da ficha, empate pela DES; criaturas começam em 0 e o Mestre digita (a peça muda de lugar sozinha); o Mestre reordena à mão. 1 rodada = todos agiram: depois do último, a rodada vira sozinha. Peça morta fica na fila, mas a vez pula por ela. Peça que sai do tabuleiro sai da fila (se era a vez dela, a vez passa adiante).
  - **Quem faz o quê:** o Mestre começa, organiza, passa a rodada e termina; quem controla a peça da vez (ou o Mestre) finaliza a ação. `end-turn` leva o `tokenId` da vez e `next-round` a rodada atual (409 se já passou: dois cliques não pulam ninguém).
  - **Efeitos por turno:** dano (negativo, passa pelo escudo) ou cura no **início do turno do alvo**; a duração conta os turnos do alvo e acaba no **fim** do último. O chat registra o começo, as rodadas, o que os efeitos fizeram (sem números na Vida secreta) e o fim. Batalha numa cena em preparo não escreve no chat.
- **Por quê:** PR 4 de 6 do combate no tabuleiro (ROADMAP 4i), pedido do autor.
- **Impacto:**
  - migration aditiva; rotas novas `POST|DELETE /tables/:id/combat`, `POST …/combat/end-turn`, `POST …/combat/next-round`, `POST …/combat/entries`, `PATCH|DELETE …/combat/entries/:tokenId` (todas aceitam `?sceneId=`);
  - `board.combat` no `GET /tables/:id`; evento `combat:changed { sceneId, combat | null, byUserId }`;
  - efeitos agora têm `perTurn` e `turns` (os antigos chegam com 0 e `null`).

### feat: régua, Ctrl+Z nos desenhos e README  (branch `feat/mesa-regua`)
- **Onde:**
  - **Banco:** `TableDrawing.removedAt` (DateTime?) e `TableDrawing.cleared` (bool, false). Migration `20261220000000_lixeira_de_desenhos` (aditiva).
  - **Backend:** `tables/domain/drawing-rules.ts` (`DRAWING_TRASH_MS`, `trashCutoff`; + spec), `tables/domain/ruler.ts` (`parseRuler`; + spec). `tables.service.ts`: `removeDrawing` vira "mandar para a lixeira"; `restoreDrawing`, `restoreClearedDrawings`, `erasableDrawing`, `emptyTrash`; `clearDrawings` guarda a limpeza (`cleared`) e descarta a anterior; contagem e leitura ignoram a lixeira (`table-scenes.service.ts`). Rotas `POST /tables/:id/drawings/restore` e `POST /tables/:id/drawings/:drawingId/restore`. `realtime/table-events.ts`: `drawingsRestored` (`drawing:restored`) e `ruler`. `realtime/tables.gateway.ts`: `@SubscribeMessage('ruler:move')`, `stopMeasuring` ao soltar/sair/cair. E2e em `tables.e2e-spec` (desfazer) e `tables.realtime.e2e-spec` (régua).
  - **Frontend:** `domain/ruler.ts` (`cellCenter`, `rulerCells`, `formatDistance`, `METERS_PER_CELL`, `sameRuler`; + teste), `domain/drawing-history.ts` (`pushUndo`, `replaceUndoId`, `isUndoShortcut`, `isTypingTarget`; + teste). `TableCanvas` (ferramenta `ruler`, camada SVG com a sua régua e as dos outros, rótulo de distância ao arrastar peça, evento `ruler`), `BoardToolbar` (**Régua** e **Desfazer**), `useTableRealtime` (`onRuler`, `onDrawingsRestored`, `sendRuler`), `TableView` (pilha `undoStack` por cena, Ctrl+Z na janela fora de campos de texto, réguas dos outros com nome), `tables.api.ts` (`restoreDrawing`, `restoreClearedDrawings`), `AppIcon` (`ruler`, `undo`), tutorial (tópico **Régua** + animação; dicas de Ctrl+Z em Desenhar).
  - **Docs:** README reescrito na explicação, nas funcionalidades, na stack e no resumo das rotas; regra nova no CLAUDE.md (README sempre atualizado).
- **O quê:**
  - **Régua** (como no Owlbear): liga o centro de uma casa ao de outra; a diagonal conta 1 casa; mostra casas e metros. Não é salva: vai pelo WebSocket só quando muda de casa; os outros veem com o nome de quem mede.
  - **Ctrl+Z / Desfazer:** cada pessoa desfaz o que fez na cena (desenhar, apagar e, para o Mestre, limpar tudo). O desenho apagado volta igual (mesmo autor e id), enquanto estiver na lixeira (1h).
- **Por quê:** PR 3 de 6 do combate no tabuleiro (ROADMAP 4i) + pedido do autor (Ctrl+Z na limpeza dos desenhos e README atualizado).
- **Impacto:**
  - migration aditiva; desenhos apagados continuam no banco por até 1h (fora da contagem de 1.000);
  - novas rotas `POST …/drawings/restore` e `POST …/drawings/:drawingId/restore`; novos eventos `drawing:restored` e `ruler`; o cliente passa a emitir `ruler:move`;
  - 1 casa = 1,5 m é provisório (a confirmar com o autor; constante `METERS_PER_CELL`).

### feat: morte, tamanho e cópias das peças  (branch `feat/mesa-morte-e-tamanho`)
- **Onde:**
  - **Banco:** `TableToken.dead` (bool, false) e `TableToken.size` (int, 1). Migration `20261219000000_morte_e_tamanho_da_peca` (aditiva). `TableToken.clone` (bool, false) e o índice único `(tableId, characterId)` virou índice comum: migration `20261219100000_copias_de_pecas`.
  - **Cópias (backend):** `tables/domain/token-copy.ts` (+ spec: `nextCopyName`, "Lobo" → "Lobo 2"; copiar "Lobo 2" gera "Lobo 3"). `TablesService.copyToken` + `POST /tables/:id/tokens/:tokenId/copy` (quem controla a peça; ao lado, na casa livre mais próxima). `placeToken` só conta o personagem **original** (`clone: false`) como "já está na mesa". `TOKENS_PER_SCENE` exportado. Mapper: a cópia usa o próprio nome (`clone && name`) e expõe `clone`. E2e "cópias de peças" em `table-combat`.
  - **Cópias e alça (frontend):** `TableView.copyToken` (no lugar de `duplicateCreature`), `TokenCard` (**Duplicar** para qualquer peça controlável; "Cópia · " no subtítulo), `PiecesPanel` (ignora as cópias ao marcar o personagem como "na mesa"), `tables.api.ts` (`copyToken`), tipo `BoardToken.clone`. `TableCanvas`: alça de redimensionar no canto da peça selecionada (gesto `resize`, prévia tracejada, vermelha se não couber, evento `resize`); regra pura `sizeFromCorner` em `domain/board.ts` (+ teste). Testes de cópia em `token-card.test.ts`.
  - **Backend:** `tables/domain/token-death.ts` (+ spec: `deathError`, `deathMessage`, `DEAD_TOKEN`); `board-rules.ts` (`TOKEN_SIZE`, `clampTokenSize`, `overlaps`; `isOccupied` e `nearestFreeCell` consideram a área N×N; + spec). `TableCombatService.setDeath` + `POST /tables/:id/tokens/:tokenId/death` (`TokenDeathDto`). `tables.service.ts`: `UpdateTokenDto.size` e `PlaceTokenDto.size` (checa a área inteira; 409 se não couber), recursos bloqueados em peça morta; `bringToken` e `table-scenes.service.ts` (`activate`) levam o tamanho. `table-combat.service.ts`: dano/cura recusados em peça morta. `table-play.service.ts`: testes, rolagens prontas e usar habilidade recusados em peça morta. Mapper com `size` e `dead`. E2e em `table-combat`.
  - **Frontend:** `domain/board.ts` (`TOKEN_SIZE`, `tokenSize`, `overlaps`, `isOccupied` com área, `centerOn` no meio da peça grande; + testes), `TableCanvas` (peça N×N, área de destino do arrasto, caveira e cinza na peça morta, sem barra de Vida, furo da névoa proporcional), `TokenCard` (aviso **Morreu?** / **Reviver** do Mestre, selo **Morto**, nome riscado, controle **Tamanho**; + teste `token-card`), `TokenCombat` (sem dano/cura/escudo na peça morta), `PiecesPanel` (riscado + "morto"), `PlayersPanel` ("(morto)"), `TableView` (`setDeath`; duplicar mantém o tamanho), `tables.api.ts`, tipos, tutorial (Peças e Combate).
- **O quê:**
  - **Morte (regra do autor):** com a Vida em 0, o Mestre decide; vale só para a peça nesta mesa (a ficha não muda) e pode ser desfeita. Peça morta não muda Vida/Centelha/Brasa/escudo (400) e não rola testes nem usa habilidade (400); ainda move e recebe efeitos. Marcar/desmarcar publica no chat ("X morreu." / "X voltou à vida."), só quando o estado muda.
  - **Tamanho:** lado de 1 a 5 casas a partir de (x, y). Duas peças não se sobrepõem; crescer, mover, colocar e trazer de outra cena procuram/checam a área inteira. Pelo mouse/dedo: a peça selecionada mostra uma alça no canto (como no Owlbear); o canto de cima à esquerda fica parado e o lado segue o maior eixo arrastado.
  - **Cópias (pedido do autor: clonagem):** qualquer peça controlável pode ser copiada. A cópia herda tamanho, Vida, Centelha, Brasa, escudo, efeitos e Pulsos, não nasce morta, tem o mesmo dono e, se for de personagem, a mesma ficha (`clone: true`, Vida/Centelha próprias). O personagem original continua um por mesa.
- **Por quê:** PR 2 de 6 do combate no tabuleiro (ROADMAP 4i), pedido do autor; a alça e as cópias foram pedidas junto com o PR 3.
- **Impacto:**
  - migration aditiva;
  - nova rota `POST /tables/:id/tokens/:tokenId/death { dead }` (Mestre);
  - `PATCH /tables/:id/tokens/:tokenId` e `POST /tables/:id/tokens` aceitam `size`;
  - a peça ganhou `size`, `dead` e `clone`; `isOccupied`/`nearestFreeCell` agora recebem áreas (`size` opcional, padrão 1);
  - nova rota `POST /tables/:id/tokens/:tokenId/copy`; o "um por mesa" do personagem agora é só regra do código (sem índice único): duas colocações no mesmo instante poderiam passar, como já acontece com a mesma casa.

### feat: combate na mesa — escudo, dano/cura e efeitos  (branch `feat/mesa-efeitos`)
- **Onde:**
  - **Banco:** `TableToken.shield` (int, 0) e `TableToken.effects` (JSON, `[]`). Migration `20261218000000_escudo_e_efeitos` (aditiva).
  - **Backend:** `tables/domain/token-effects.ts` (+ spec): `applyDamage`, `applyHealing`, `normalizeEffect`, `readEffects`, `effectModifiers`, `modifiedMax`, `storedAfterMaxChange`, `testModeWithEffects`, `testEffectNames`. Novo `TableCombatService` + `TableCombatController` (`POST /tables/:id/tokens/:tokenId/hit`, `POST …/effects`, `DELETE …/effects/:effectId`), `dto/combat-input.dto.ts`. `board.mapper.ts`: `baseMaximums` + `tokenMaximums` com os efeitos, peça com `shield` e `effects`, `tokenForViewer` zera escudo e números dos efeitos quando a Vida é secreta. `UpdateTokenDto.shield`. `table-play.service.ts`: testes (perícia, atributo, campo do sistema, usar habilidade) juntam a vantagem/desvantagem dos efeitos e levam `test.effects`. E2e `table-combat`.
  - **Frontend:** `domain/token-effects.ts` (+ teste: modelos prontos, validação, `hpWithShield`, `testModeWithEffects`), `TokenCombat.vue` (Dano/Cura, Escudo, Efeitos; + teste), `TokenCard` (seção **Combate**), `ResourceBar` (`shield`: trecho cinza), `TableCanvas` (barra com escudo e bolinhas dos efeitos), `SheetPanel` (aviso dos efeitos nos testes), `RollResultView` (efeitos no resultado), `TableView` (`hitToken`, `addEffect`, `removeEffect`), `tables.api.ts`, tipos, token de cor `--c-shield`/`bg-shield` nos três temas, ícones `shield` e `swords`, tema **Combate** no tutorial (texto + animação).
- **O quê:**
  - **Escudo:** absorve o dano antes da Vida; não volta com a cura; o dono ou o Mestre ajustam com −/+.
  - **Dano/cura** calculados no servidor. A gravação é otimista com `updatedAt` (`updateMany` com o `updatedAt` lido, até 3 tentativas): danos simultâneos não se perdem (409 se a peça mudar 3 vezes no meio).
  - **Efeitos** `{ id, name, kind: BUFF|DEBUFF, maxHp, maxSpark, test: VANTAGEM|DESVANTAGEM|null }`, até 12 por peça, modificadores ±999. Os máximos da peça somam os modificadores (nunca < 0). Máximo que sobe faz o atual subir junto; máximo que desce só limita o atual; `null` (cheio) continua cheio. Criaturas não ganham Centelha.
  - **Testes:** vantagem e desvantagem (escolhida + efeitos) se anulam; várias da mesma não somam.
  - Os efeitos são públicos (todos veem os nomes); o escudo e os números seguem a regra da Vida secreta.
  - A regra de usar habilidade foi **confirmada** pelo autor: saiu "provisória" do código e do livro oficial.
- **Por quê:** pedido do autor (buffs/debuffs, mudar Vida/energia, escudo como barra cinza). É o PR 1 de 6 do pacote de combate do tabuleiro (ver ROADMAP, 4i).
- **Impacto:**
  - migration aditiva;
  - novas rotas: `POST /tables/:id/tokens/:tokenId/hit`, `POST /tables/:id/tokens/:tokenId/effects`, `DELETE /tables/:id/tokens/:tokenId/effects/:effectId`; `PATCH /tables/:id/tokens/:tokenId` aceita `shield`;
  - a peça (`BoardToken`) ganhou `shield` e `effects`; `roll.test` pode trazer `effects` (nomes);
  - `tokenMaximums` agora recebe `effects` (quem chama precisa passar a linha inteira da peça).

### infra: menos memória no Docker  (branch `infra/menos-memoria`)
- **Onde:** `docker-compose.yaml`, `docker-compose.override.yml`, `docker-compose.prod.yml`, `backend/Dockerfile`, `docs/dev/DEPLOY.md`, `CLAUDE.md`.
- **O quê:**
  - **teste:** os containers perderam o `restart: unless-stopped`; não sobem mais sozinhos quando o Docker abre;
  - **produção:** teto de memória por container (`mem_limit`: banco e API 512 MB, túnel/Caddy/backup 128 MB, site 64 MB); `NODE_OPTIONS=--max-old-space-size=384`; `connection_limit=10` no Prisma e `max_connections=40` no Postgres;
  - **imagem da API:** sobe com `sh -c "… && exec node dist/main.js"` em vez de `npm run start:prod` (mesmos passos, sem o npm aberto, e o node recebe o sinal de parada);
  - **DEPLOY.md:** `.wslconfig` (6 GB, devolve o cache ao Windows) e pasta da produção dentro do usuário.
- **Por quê:** o autor notou o Docker usando muita memória. A máquina virtual do WSL2 reservava 14,6 GB (metade da RAM) e segurava ~4 GB sem nenhum container; o ambiente de teste (Vite e Nest em modo watch com polling) subia sozinho; o Prisma abriria 33 conexões (2 × 16 CPUs + 1).
- **Impacto:** quem usa o ambiente de teste precisa rodar `docker compose up -d` depois de abrir o Docker. Na produção, um container que passar do teto reinicia sozinho.

### fix: importação do Supabase com as cenas e regra do idioma  (branch `infra/producao-no-pc`)
- **Onde:** `deploy/import-supabase.sh`, `docs/dev/DEPLOY.md`, `CLAUDE.md`.
- **O quê:**
  - a cópia das fotos buscava `GameTable.backgroundUrl`, que saiu nas cenas (#44); agora busca `TableScene.backgroundUrl` e também `TableContent.imageUrl`;
  - o DEPLOY.md explica como subir uma branch antes da `main` (`BRANCH=`) e como repetir a importação no dia da troca do DNS;
  - o CLAUDE.md ganhou a regra de sempre falar com o autor em português.
- **Por quê:** a consulta das fotos falharia inteira (coluna inexistente), e nenhuma foto seria copiada. O autor vai subir a produção no PC antes de mesclar os PRs.
- **Impacto:** nenhum no app; só nos scripts de produção.

### feat: ficha com campos próprios por sistema  (branch `feat/ficha-por-sistema`)
- **Onde:**
  - **Banco:** `RpgSystem.sheetFields` (JSON, `[]`) e `Character.systemSheet` (JSON, `{}`). Migration `20261217000000_ficha_por_sistema` (aditiva).
  - **Backend:** `systems/domain/sheet-template.ts` (tipos ATRIBUTO, PERICIA, RECURSO, NUMERO, TEXTO; `normalizeSheetFields`, `normalizeSheetValues`, `readSheetFields`, `readSheetValues`, `readResource`; + spec), `dto/system-input.dto.ts` (`SheetFieldDto`), `systems.service.ts` (criar/editar/copiar), `system.mapper.ts` (`sheetFields` no detalhe), `system-access.ts` (`systemSheetData`), `characters.service.ts` + DTO (`systemSheet`), `table-play.service.ts` (ficha da mesa com `systemSheet`, `RollDto.sheetField`, `updateSheetResource`), `table-play.controller.ts` (`PUT /tables/:id/tokens/:tokenId/sheet-resource`); e2e `system-sheets`.
  - **Frontend:** `types/system.types.ts`, `domain/system-sheet.ts` (+ teste), `domain/systems.ts` (formulário), `SystemEditView` (seção **Ficha do sistema**: adicionar, ordenar, remover), `SystemDetailView`, `useCharacterForm` (busca os campos do sistema escolhido; + testes), `FormSystemSheet.vue` e `TabSystemSheet.vue` (aba **Ficha do sistema**), `SheetPanel` (seção na mesa; + teste), `ResourceBar` (`kind: 'custom'`), `TableView`, `AppIcon` (`chevron-up/down`), tutorial.
- **O quê:**
  - O dono do sistema define até 60 campos `{ id, label, type }`. O id é estável: renomear não perde os valores; campos novos ganham `c1`, `c2`… sem repetir.
  - A ficha guarda `{ [id]: número | texto | { current, max } }`. O servidor confere contra os campos do sistema: descarta campos que ele não tem, limita os números (±9.999; recursos de 0 a 9.999, atual ≤ máximo) e recusa tipo errado com o nome do campo (400).
  - Na leitura, só saem os valores dos campos que o sistema tem hoje. Remover um campo esconde o valor, e voltar com o mesmo id o traz de volta.
  - Editar a ficha sem `systemSheet` mantém os valores (clientes antigos, importação).
  - Na mesa, `sheetField` rola o teste (ATRIBUTO/PERICIA) pela regra do sistema com o valor lido do banco; recursos mudam por `sheet-resource` (dono ou Mestre) e avisam `sheet:changed`.
  - Os campos **se somam** à ficha base do RPG Maker (classe, atributos, perícias, Vida…), que continua obrigatória para todos.
- **Por quê:** item "Ficha com campos próprios por sistema" da 6a, pedido pelo autor em "faça todos os pontos mencionados".
- **Impacto:**
  - migration aditiva;
  - novas rotas: `PUT /tables/:id/tokens/:tokenId/sheet-resource`; `POST /tables/:id/rolls` aceita `sheetField`;
  - `GET /characters/:id` devolve `system.sheetFields` e `systemSheet`;
  - o arquivo de exportar/importar continua sem o sistema e sem a ficha do sistema (é portátil entre contas).
  - **Próximo passo possível:** deixar o sistema esconder partes da ficha base (hoje ela aparece para todos).

### feat: cenas da mesa e névoa de guerra  (branch `feat/cenas-e-nevoa`)
- **Onde:**
  - **Banco:** modelo `TableScene` (nome, mapa de fundo, grade, `fogEnabled`, `fog` JSON); `GameTable.activeSceneId` (único, `SetNull`); `sceneId` obrigatório em `TableToken` e `TableDrawing` (cascata). Os campos `background*`/`showGrid` saíram de `GameTable`. Migration `20261216000000_cenas_e_nevoa` **escrita à mão**: cria uma "Cena 1" por mesa copiando o mapa, aponta as peças e os desenhos para ela e só então apaga as colunas antigas (a gerada pelo Prisma perderia os mapas).
  - **Backend:** `tables/domain/scene-rules.ts` (`SCENE_LIMITS`, `normalizeFogRect`, `pushFogRect`, `readFog`, `sceneDeleteError`, `nextSceneName`; + spec), `dto/scene-input.dto.ts`, `table-scenes.service.ts` + `table-scenes.controller.ts` (`/tables/:id/scenes`: listar, criar, `:sceneId/board`, renomear, apagar, `activate`, `fog`, `background`), `table-access.service.ts` (`activeSceneId` que se recupera sozinho, `sceneFor`, `audienceOf`), `tables.service.ts` (peças e desenhos por cena; ocupação por cena; `GET /tables/:id` devolve a cena ativa e, para o Mestre, `scenes`), `board.mapper.ts` (`toBoardScene`, `sceneId` em peças e desenhos), `realtime/table-events.ts` (`emitScoped`: avisos de cena em preparo só para o Mestre; novo `scene:activated { sceneId }`; `board:scene` e `drawing:cleared` levam `sceneId`), `storage.service.ts` (`uploadSceneBackground`: `tables/<id>/scenes/<sceneId>/background`); e2e `table-scenes` e em `tables.realtime`.
  - **Frontend:** `types/table.types.ts` (`BoardScene`, `SceneSummary`, `FogRect`), `api/tables.api.ts` (cenas, névoa; mapa por cena), `domain/fog.ts` (+ teste), `domain/board-map.ts` (`patchScene` genérico), `useTableRealtime` (`onSceneActivated`), `TableCanvas` (camada de névoa em canvas por cima das peças; ferramenta `fog`), `BoardToolbar` (ferramenta **Névoa**), `components/table/ScenesPanel.vue`, `TableView` (painel **Cenas** só do Mestre, faixa "Preparando…", filtro dos avisos por `sceneId`), `AppIcon` (`eye`, `cloud`, `map`), tutorial (tema `scenes` + animação).
- **O quê:**
  - A mesa tem uma cena **ativa** (a que todos veem) e o Mestre pode abrir outra para **preparar** (`?sceneId=`). O jogador recebe 403 numa cena que não é a ativa e 404 em peças dela. Os avisos de uma cena em preparo vão só para as conexões do Mestre (`socket.data.isMaster`).
  - **Ativar** (`POST …/activate`, opcional `bringCharacters`) troca a cena de todos numa transação; com `bringCharacters`, as peças de personagem vão para a nova cena (na casa livre mais perto). Colocar um personagem que já está em outra cena também o traz.
  - Não dá para apagar a cena ativa (409); apagar uma cena apaga as peças e os desenhos dela. Até 30 cenas por mesa.
  - **Névoa:** lista ordenada de retângulos `{ x, y, w, h, reveal }`; um retângulo novo descarta os anteriores que ele cobre; até 300. `reset` volta a cobrir tudo.
  - As rotas antigas `/tables/:id/background` continuam, agindo na cena ativa (ou em `?sceneId=`).
- **Por quê:** item "várias cenas por mesa e névoa de guerra" da 4g, pedido pelo autor em "faça todos os pontos mencionados".
- **Impacto:**
  - migration com cópia de dados (testada no banco de desenvolvimento: mapas e peças preservados);
  - `GET /tables/:id`: `board` ganha `sceneId`, `sceneName` e `fog`; `scenes` novo;
  - mapas novos são salvos na pasta da cena; os antigos continuam com a URL que já tinham;
  - **limitação conhecida:** a névoa é só visual. As peças escondidas por ela continuam chegando ao navegador do jogador (quem abrir as ferramentas de desenvolvedor vê). Para segredo de verdade, prepare a criatura em outra cena ou coloque-a só quando aparecer.

### feat: registro da aventura (aba Registro do painel Campanha)  (branch `feat/registro-da-aventura`)
- **Onde:**
  - **Banco:** modelo `TableJournalEntry` (título, texto Markdown, `authorId` opcional com `SetNull`, cascata com a mesa, índice `(tableId, id)`). Migration `20261215000000_registro_da_aventura` (aditiva).
  - **Backend:** `tables/domain/journal-rules.ts` (`JOURNAL_LIMITS`, `canEditJournalEntry`; + spec), `dto/journal-input.dto.ts`, `table-journal.service.ts` + `table-journal.controller.ts`, `realtime/table-events.ts` (`journal:saved { entry, byUserId }`, `journal:removed { id, byUserId }`), e2e `table-journal` e em `tables.realtime`.
  - **Frontend:** `types/campaign.types.ts` (`JournalEntry`), `domain/journal.ts` (+ teste), `tablePlayApi.journal/addJournalEntry/updateJournalEntry/removeJournalEntry`, `useTableRealtime`, `components/table/JournalTab.vue`, `CampaignPanel` (abas Conteúdos/Registro, `v-model:tab`; + testes), `TableView` (estado do registro, carregado ao abrir a aba), tutorial.
  - **CSS:** `.prose-rpg.prose-compact` (as regras compactas perdiam para `.prose-rpg ul/ol`, que vinham depois no arquivo) e os painéis da Campanha passam a usar `prose-rpg prose-compact`.
- **O quê:** todo membro lê e escreve; o autor ou o Mestre editam/apagam (403 para os outros). Lista do mais recente ao mais antigo, 20 por página (`?before=`). Como todos veem tudo, os avisos levam a entrada inteira. Conta excluída deixa a entrada sem autor ("ex-membro"); aí só o Mestre mexe.
- **Por quê:** item "Registro da aventura" da 4h, pedido pelo autor em "faça todos os pontos mencionados".
- **Impacto:** migration aditiva; novas rotas `/tables/:id/journal[/:entryId]`; até 1.000 entradas por mesa.

### feat: conteúdos da mesa (painel Campanha)  (branch `feat/conteudos`)
- **Onde:**
  - **Banco:** enum `ContentVisibility` (ESCONDIDO, TODOS, ESCOLHIDOS) e modelo `TableContent` (título, texto Markdown, imagem, `visibility`, `sharedWith Int[]`, `revealedAt`; cascata com a mesa). Migration `20261214000000_conteudos` (aditiva).
  - **Backend:** `tables/domain/content-rules.ts` (limites, `canSeeContent`, `normalizeSharedWith`, `nextRevealedAt`; + spec), `dto/content-input.dto.ts`, `table-contents.service.ts` + `table-contents.controller.ts` (CRUD + imagem), `storage.service.ts` (`uploadTableContentImage`), `realtime/table-events.ts` (`contents:changed`), e2e `table-contents` e em `tables.realtime`.
  - **Frontend:** `types/campaign.types.ts`, `domain/contents.ts` (+ teste), `api/tables.api.ts` (`tablePlayApi.*Content*`), `useTableRealtime` (`onContentsChanged`), `components/table/CampaignPanel.vue` (+ teste), `TableView` (painel **Campanha**, aviso e selo no botão), tutorial (tema `campaign` + animação).
- **O quê:** o Mestre cria conteúdos (sempre escondidos), põe imagem, revela a todos ou a jogadores escolhidos e esconde de novo. O jogador vê só o que pode, do mais recente revelado ao mais antigo; `visibility` e `sharedWith` não saem para ele. O aviso `contents:changed { tableId }` não leva o conteúdo: cada cliente busca a sua lista (o filtro é do servidor). `revealedAt` muda quando o conteúdo passa a ser visto por mais gente, para o aviso "O Mestre revelou".
- **Por quê:** item pendente da 4h ("faltam os conteúdos revelados"), pedido pelo autor em "faça todos os pontos mencionados".
- **Impacto:** migration aditiva; novas rotas `/tables/:id/contents[/:contentId][/image]`; imagens em `tables/<id>/contents/<contentId>` no storage. Até 200 conteúdos por mesa.

### feat: Brasa na mesa e habilidade aprimorada  (branch `feat/brasa-aprimoramento`)
- **Onde:**
  - **Banco:** `TableToken.embers` (Brasa atual na mesa, `null` = cheia). Migration `20261213000000_brasa_na_mesa` (aditiva).
  - **Backend:** `tables/board.mapper.ts` (`embers`/`maxEmbers` na peça; máximo = `status.embers` da ficha; criaturas `null`), `dto/table-input.dto.ts` + `tables.service.ts` (`PATCH` da peça aceita `embers`), `dto/play-input.dto.ts` (`upgrade`), `domain/skill-use.ts` (`skillUseError` com Brasa, `skillUseFormula`; + spec), `table-play.service.ts` (gasta Centelha + Brasa; `roll.skill.upgraded`/`emberCost`; texto "Usou X (aprimorada)"); e2e em `table-play`.
  - **Frontend:** `domain/skill-use.ts` (novo, espelho da regra; + teste), `ResourceBar` (`kind: 'embers'`), `SheetPanel`/`TokenCard` (barra de Brasa), `SkillsPanel` (botão **Aprimorar**), `TableView` (`useSkill(skill, upgrade)`), `RollResultView` ("Aprimorada · −X Brasa"; + teste), tipos, tutorial e livro oficial.
- **O quê:** a Brasa passa a ser gasta na mesa. "Aprimorar" exige texto de aprimoramento e Brasa suficiente, gasta `emberCost` junto com a Centelha (mesmo na falha) e rola o primeiro dado do aprimoramento (ou da descrição, se o aprimoramento não tiver dado).
- **Por quê:** pedido do autor: "adicione os gastos das brasas, que são upgrades das habilidades". Regra provisória, para ele testar com o irmão junto com as rolagens.
- **Impacto:** migration aditiva; `POST /tables/:id/rolls` aceita `upgrade`; peças ganham `embers`/`maxEmbers`.

### fix: e-mails em minúsculas, convite que sobrevive ao cadastro/Google e aviso ao excluir personagem  (branch `fix/ajustes-menores`)
- **Onde:**
  - **E-mails:** `common/transformers/email.ts` (novo: `normalizeEmail`, `@NormalizeEmail()`; + spec), `auth/dto/auth-input.dto.ts`, `users.service.ts` (`findByEmail`: exato e, se não achar, sem diferenciar maiúsculas; Google salva normalizado), `auth.service.ts` (cadastro confere antes), migration `20261212000000_emails_minusculos`, e2e em `auth`.
  - **Convite:** `frontend/src/domain/pending-redirect.ts` (novo; + teste), `router/index.ts`, tutorial.
  - **Excluir personagem:** `characters.service.ts` (`remove` avisa `token:removed` por mesa; `groupTokenIdsByTable` + spec), `characters.module.ts` (importa `TablesModule`), e2e em `tables.realtime`.
- **O quê / Por quê:** três dívidas conhecidas do CLAUDE.md, pedidas pelo autor ("faça todos os pontos mencionados"):
  1. `Ana@x.com` ≠ `ana@x.com` criava contas duplicadas e impedia o login com outra caixa;
  2. o convite se perdia no cadastro (o e-mail abre outra aba) e no Google (que volta para `/characters`); agora a página pedida fica guardada por 2h e o router leva até ela depois do login;
  3. a peça de um personagem excluído só sumia para os outros ao recarregar.
- **Impacto:**
  - a migration converte os e-mails existentes para minúsculas, menos os que conflitam (o mesmo e-mail em duas contas, em caixas diferentes); esses continuam entrando, pela conta mais antiga;
  - o redirect guardado só aceita caminhos internos (`/…`, nunca `//`).

### security: sessão de 12h, códigos de e-mail com hash, Vida secreta no servidor, limite de pedidos e helmet  (branch `fix/seguranca-sessao`)
- **Onde:**
  - **Sessão:** `common/auth/session.ts` (novo), `app.module.ts` (JWT), `auth-cookie.service.ts` (cookie).
  - **Códigos de e-mail:** `common/security/email-token.ts` (novo; + spec), `auth.service.ts`, `test/auth.e2e-spec.ts`.
  - **Vida secreta:** `tables/board.mapper.ts` (`hpVisibleTo`, `hpPublic`, `tokenForViewer`; + spec), `tables.service.ts` (`GET /tables/:id`), `realtime/table-events.ts` (aviso por conexão), `realtime/tables.gateway.ts` (`isMaster` na conexão); e2e em `tables` e `tables.realtime`.
  - **Limite de pedidos e helmet:** `common/security/rate-limit.ts` (novo), `app.module.ts` (`ThrottlerModule` + `HttpRateLimitGuard` global antes do login), `auth.controller.ts` e `users.controller.ts` (limites próprios), `app.setup.ts` (`helmet`, `trust proxy`), `app-config.service.ts` (`TRUST_PROXY`, `THROTTLE_IN_TESTS`), `test/rate-limit.e2e-spec.ts` (novo), `docker-compose.prod.yml` (`TRUST_PROXY: 1`).
  - **Site:** `frontend/nginx.conf` (nosniff, sem iframe, Referrer-Policy, Permissions-Policy).
- **O quê / Por quê:**
  - sessão de 1h → **12h**, pedido do autor para não cair no meio da sessão;
  - o banco guarda o SHA-256 dos códigos dos links (um backup vazado não permite confirmar contas nem trocar senhas); o reenvio da verificação gera um código novo;
  - a Vida de criaturas e NPCs era escondida só na tela; agora o servidor manda `0/0` para quem não é o Mestre nem controla a peça;
  - limite por IP: 600/min no geral, 10/min nas tentativas de senha, 5/min no que manda e-mail; resposta 429 em PT-BR;
  - `helmet` nos cabeçalhos da API.
- **Impacto:**
  - novas dependências: `@nestjs/throttler` e `helmet` (o container de desenvolvimento precisa de `docker compose up --build`);
  - os links de verificação já enviados deixam de valer (o usuário pede outro); trocas de senha pendentes também (valiam só 30 min);
  - variáveis `TRUST_PROXY` (produção: 1) e `THROTTLE_IN_TESTS` (só testes); sem migration.

### infra: produção no PC (Cloudflare Tunnel), pronta para ir para a nuvem  (branch `infra/hospedagem-pc`)
- **Onde:** `docker-compose.prod.yml` (entradas por perfil: `tunnel` = cloudflared, `caddy` = Caddy; `BACKUP_DIR` configurável), `.env.prod.example` (`COMPOSE_PROFILES`, `CLOUDFLARE_TUNNEL_TOKEN`, `BACKUP_DIR`), `deploy/lib.sh` (novo: funções comuns e conferência do `.env.prod`), `deploy/export.sh` e `deploy/restore.sh` (novos), `deploy/update.sh` (`BRANCH`, recusa pasta com alterações), `deploy/import-supabase.sh` (usa o `lib.sh`), `docs/dev/DEPLOY.md` (reescrito: PC, nuvem e mudança).
- **O quê:**
  - a produção roda no PC do autor (Docker Desktop) com **Cloudflare Tunnel**: nenhuma porta aberta, HTTPS pela Cloudflare;
  - a mesma configuração sobe numa nuvem com `tunnel` ou `caddy`;
  - o "pacote de mudança" (`export.sh`: dump + `uploads.tar.gz`) e o `restore.sh` (recusa banco com dados sem `FORCE=1`; também restaura um backup diário) levam tudo de uma máquina para outra, sem reescrever URLs (o domínio é o mesmo).
- **Por quê:** o autor perdeu o acesso à conta da Oracle e pediu "hospedagem no meu PC, mas preparada para migração futura em cloud".
- **Impacto:**
  - `ACME_EMAIL` deixou de ser obrigatório (só na entrada `caddy`); o `lib.sh` confere o que cada entrada exige;
  - testado localmente: perfis `tunnel`/`caddy` lidos do `.env.prod`, export → `down -v` → restore (0 erros, foto restaurada), proteção sem `FORCE`, restauração de backup diário com `FORCE=1` e `BACKUP_DIR` com caminho do Windows.

### infra: produção numa máquina só (Oracle Cloud) com Docker, Caddy e backup  (branch `infra/producao-oracle`)
- **Onde:** `docker-compose.prod.yml` (novo), `deploy/Caddyfile`, `deploy/setup-vm.sh`, `deploy/update.sh`, `deploy/import-supabase.sh` (novos), `.env.prod.example` (novo), `.gitattributes` (novo: `.sh`, Caddyfile e compose sempre com LF), `.gitignore` (`.env.prod`, `/data/`), `docs/dev/DEPLOY.md` (novo: passo a passo).
- **O quê:**
  - stack de produção para uma VM só: `db` (Postgres 16, sem porta exposta), `backend` (target `prod`), `frontend` (nginx) e `caddy` (HTTPS automático: `DOMAIN` → site, `www` → redireciona, `api.DOMAIN` → API e WebSocket);
  - `backup`: `pg_dump` diário em `data/backups`, guarda 14 dias;
  - fotos em disco (`UPLOAD_DIR`, volume `data/uploads`), sem Supabase;
  - `import-supabase.sh` copia o schema `public` do Supabase (pg_dump 17), recusa importar se o banco novo já tem dados (`FORCE=1` força), baixa as fotos e mapas e reescreve `photoUrl`/`imageUrl`/`backgroundUrl` para `https://api.DOMAIN/uploads/...` (só as que baixaram; `ONLY_PHOTOS=1` repete só essa parte).
- **Por quê:** o autor sentia demora nas sessões com o frontend na Vercel, a API em outro host e o banco no Supabase (cada requisição atravessava provedores). Pedido: "tudo em um lugar só", com Docker e de graça. A escolha foi Oracle Cloud Always Free (ARM, até 4 OCPU / 24 GB), com região no Brasil.
- **Impacto:**
  - nenhuma mudança de código do app: o backend já lia `UPLOAD_DIR`, `PUBLIC_API_URL`, `COOKIE_DOMAIN` e `FRONTEND_URL`;
  - o cookie continua `sameSite: lax` em `.DOMAIN` (site e `api.` são o mesmo site);
  - `JWT_SECRET` novo derruba as sessões abertas uma vez;
  - nada é publicado por este PR: o deploy segue `docs/dev/DEPLOY.md` quando o autor decidir;
  - validado localmente com um domínio falso e certificados locais do Caddy: login, ficha com foto, mesa "Ao vivo", redirect do `www`, backup, importação de um banco de teste (0 erros, 27/27 migrations) e migração de fotos.

### feat: filtro por tipo de criatura no painel Peças  (branch `feat/pecas-filtro-monstros`)
- **Onde:** `frontend/src/domain/bestiary.ts` (`CREATURE_KIND_FILTERS`, `filterByCreatureKind`, `countByCreatureKind`; + teste); `components/table/PiecesPanel.vue` (chips na seção "Do bestiário"); `views/bestiary/BestiaryView.vue` (passa a usar as mesmas funções em vez da lógica local); tutorial.
- **O quê:** o Mestre filtra o bestiário na mesa por Monstro, Mini-chefe ou Chefão. O filtro se combina com a busca e só aparece quando há mais de um tipo.
- **Por quê:** pedido do autor: "nas abas das peças do tabuleiro, também filtrar os tipos de monstros".
- **Impacto:** só frontend; sem mudança de API.

### feat: fichas separadas por sistema de RPG  (branch `feat/fichas-por-sistema`)
- **Onde:**
  - **Banco:** `Character.systemId` (FK `RpgSystem`, `onDelete: Restrict`) + índice `(userId, systemId)`. Migration `20261211000000_fichas_por_sistema` (preenche as fichas existentes com o oficial e depois põe `NOT NULL`). `seed-demo.js` usa o oficial.
  - **Backend:** `systems/system-access.ts` (novo: `usableSystemId`, antes privado em `tables.service.ts`, agora usado por mesas e fichas); `SystemPolicy.canUseForSheet` (+ spec); `characters`: DTO (`systemId`), query (`?systemId=`), service (cria no oficial por padrão; na edição, manter o mesmo sempre vale, trocar exige um usável), mapper (`system: { id, name, key }` no resumo e no detalhe); `tables.service.placeToken` (400 se a ficha é de outro sistema); `systems.service.remove` (409 se houver fichas). e2e em `characters`, `tables` e helper `officialSystemId`.
  - **Frontend:** `domain/systems.ts` (`charactersOfSystem`, `systemFilterOptions`; + testes); `domain/character-form.ts` (`systemId`); `useCharacterForm` (carrega os sistemas; `?systemId=` da lista ou da mesa; busca o sistema privado da mesa); `FormGeneral` (select "Sistema de RPG"); `BaseSelect` (prop `hint`); `CharacterListView` + store + API (filtro por sistema); `CharacterCard` (nome do sistema caseiro); `PiecesPanel` + `TableView` (só as fichas do sistema da mesa, com aviso); tutorial.
- **O quê:** toda ficha aponta para um sistema. Para fichas vale o oficial, um público, um seu **ou o de uma mesa onde você joga** (senão o jogador não faria ficha para a mesa com o sistema privado do Mestre). A mesa só aceita fichas do sistema dela. O layout da ficha continua o do RPG Maker para todos os sistemas.
- **Por quê:** pedido do autor: "as fichas, separe por sistema de RPG".
- **Impacto:** migration nova (com preenchimento). `POST /characters` sem `systemId` continua criando no oficial. Trocar o sistema de uma mesa não tira as peças que já estão nela. O arquivo de exportação não leva o sistema (a importação abre no oficial; dá para trocar antes de salvar).

### feat: NPCs (tipo Personagem/NPC e ficha de NPC)  (branch `feat/npcs`)
- **Onde:**
  - **Banco:** enum `CharacterKind` (PERSONAGEM, NPC); `Character.kind` (padrão PERSONAGEM) e `Character.npc` (JSONB, só em NPC). Migration `20261210000000_npcs` (aditiva).
  - **Backend:** `characters/domain/npc-sheet.ts` (+ spec: `normalizeNpc`, `npcOf`, limites); `dto/npc-input.dto.ts` (novo, DTOs aninhados); `dto/character-input.dto.ts` (`kind`, `npc`); `dto/list-characters.query.ts` (`?kind=`); `character.mapper.ts` (`toNpcData`; resumo com `kind` e `occupation`); `characters.service.ts` (filtro e `npc` normalizado no detalhe); `tables/board.mapper.ts` (`character.kind` na peça); `tables/table-play.service.ts` (`kind`/`npc` na ficha da mesa). e2e em `characters.e2e-spec.ts` e `table-play.e2e-spec.ts`.
  - **Frontend:** `domain/npc.ts` (rótulos, `emptyNpc`, `npcPayload`, `npcFromUnknown`, `filterByKind`, `countByKind`; + testes); `domain/character-form.ts` (`kind`/`npc` no formulário); `domain/character-transfer.ts` (formato **v3**; v1/v2 abrem como Personagem); `domain/board.ts` (`hpVisible`: a regra de quem vê a Vida, antes repetida em 3 lugares); `components/ui/{FilterChips,ChoiceCards}.vue` (novos, também usados no bestiário); `components/character/{NpcSheetView,form/FormNpc,form/RemoveButton}.vue` (novos); `FormGeneral`, `CharacterCard`, `CharacterEditView`, `CharacterDetailsView`, `CharacterListView`, store e API de personagens; `PiecesPanel`, `SheetPanel`, `TokenCard`, `TableCanvas`, `TableView`; ícones `eye-off` e `map-pin`; tutorial.
- **O quê:** NPC = personagem com `kind = NPC` + ficha de NPC das fichas do sistema (Secundário/Importante). O servidor normaliza (Secundário fica com 1 segredo e sem os campos do Importante; Personagem nunca guarda `npc`). `GET /characters?kind=NPC|PERSONAGEM` filtra. Na mesa, a peça leva só `kind`; a ficha de NPC (segredos, notas) só sai em `/sheet`, que já é restrita ao dono e ao Mestre. A Vida do NPC fica escondida de quem não controla a peça (só na interface, como a das criaturas).
- **Por quê:** pedido do autor: "os NPCs ficam na criação de personagem, com o campo Tipo; filtro na lista e na mesa".
- **Impacto:** migration nova (aditiva). Arquivo de exportação sobe para v3. Payload de `POST/PUT /characters` aceita `kind` e `npc` (opcionais).

### feat: fichas do bestiário (Monstro comum, Mini-chefe, Chefão)  (branch `feat/fichas-do-bestiario`)
- **Onde:**
  - **Banco:** enum `CreatureKind`; `Creature` ganha `kind`, `description`, `storyRole`, `defense`, `movement`, `pulses`, `emberPulses`, `spark`, `embers`, `attacks`/`abilities`/`effects` (JSON); `TableToken` ganha `pulsesUsed`/`emberPulsesUsed`. Migration `20261209000000_fichas_do_bestiario` (só colunas com padrão: criaturas antigas viram MONSTRO).
  - **Backend:** `creatures/domain/creature-sheet.ts` (+ spec: `KIND_RULES`, `normalizeSheet`, `clampUses`); `dto/creature-input.dto.ts` (DTOs aninhados com `ValidateNested`); `creature.mapper.ts` (`sheetOf`); `creatures.service.ts` (cria/edita normalizando pelo tipo); `tables/board.mapper.ts` (`pulses`/`emberPulses` na peça); `tables/dto/table-input.dto.ts` + `tables.service.ts` (`pulsesUsed`/`emberPulsesUsed` no PATCH da peça); e2e em `test/creatures.e2e-spec.ts`.
  - **Frontend:** `domain/bestiary.ts` (tipos, regras, `SPECIAL_EFFECTS`, `changeKind`, `formulaIn`; + testes); `components/bestiary/{AttackListEditor,AbilityListEditor,EffectPicker}.vue`; `views/bestiary/{CreatureEditView,BestiaryView}.vue`; `components/table/CreatureSheetView.vue` (novo), `TokenCard.vue`, `PiecesPanel.vue`; `views/tables/TableView.vue` (`creatureAttack`, `creatureAbility`); tipos; tutorial (texto e animação).
- **O quê:** a ficha segue os PDFs do autor (Monstros, Mini-Chefes, Chefões/Inteligentes). O servidor normaliza pelo tipo (Pulsos na faixa, só as habilidades do tipo, papel na história e energia só no Chefão; sem Pulso de Brasa, as habilidades de Pulso de Brasa saem). A peça recebe só `{ used, max }` dos Pulsos; a ficha continua só com o Mestre (vem do bestiário dele). Na mesa, ataque com dano em fórmula → `roll`; habilidade de Pulso → `PATCH pulsesUsed + 1` e rola o dado do efeito (se houver) ou avisa no chat.
- **Por quê:** pedido do autor: "faça as fichas de monstros no bestiário".
- **Impacto:** migration nova (aditiva). `notes` continua (agora "Notas do Mestre"). NPCs saem do bestiário e vão para os personagens (próximo PR).

### feat: usar habilidade rola o teste e o dano  (branch `feat/usar-habilidade-rola`)
- **Onde:**
  - backend: `tables/domain/skill-use.ts` (+ spec), `tables/table-play.service.ts` (`useSkill`), `tables/dto/play-input.dto.ts` (`skillId`, `skillOrigin`), `test/table-play.e2e-spec.ts` (3 testes);
  - frontend: `types/play.types.ts` (`RollResult.skill`/`damage`, `RollInput` de habilidade), `views/tables/TableView.vue` (`useSkill` → `roll`), `components/table/{SkillsPanel,RollResultView,DiceRollOverlay}.vue`, `components/system/OfficialRulebook.vue`, `domain/tutorial.ts`, `tests/components/roll-result.test.ts`.
- **O quê:** `POST /tables/:id/rolls` aceita `{ tokenId, skillId, skillOrigin: 'class' | 'character', mode? }`. O servidor confere a habilidade (da classe do personagem ou dele), recusa passivas e falta de Centelha (400), **gasta a Centelha da peça** (evento `token:updated`), rola o teste do atributo do arquétipo (`ARCHETYPE_PRIMARY_ATTRIBUTE`) pela `testRule` do sistema e, se o resultado não for Fracasso/Desastre, rola o primeiro dado escrito na descrição (`skillDamageFormula`). Publica uma mensagem só: `text = "Usou <nome>"`, `roll = { ...teste, test, skill: { name, sparkCost, damageFormula }, damage }`. Antes, o frontend gastava a Centelha por `PATCH` e mandava um texto no chat.
- **Por quê:** pedido do autor ("clicar em usar habilidade rola o dado; defina com o que se sabe do sistema"). Regra provisória, montada a partir do livro: Centelha gasta mesmo na falha; o atributo do arquétipo é o que forma a Centelha. O autor vai conferir.
- **Impacto:** sem migration. Mensagens antigas de habilidade continuam como texto. Aprimorar com Brasa ainda não rola (fica para quando a regra for confirmada).

### feat: bandeja de dados e animação das rolagens  (branch `feat/rolador-de-dados`)
- **Onde:**
  - novos: `frontend/src/domain/dice-tray.ts` (+ `tests/domain/dice-tray.test.ts`), `components/table/{DiceTray,DiceRollOverlay,DieFaceView}.vue`;
  - alterados: `components/table/BoardToolbar.vue` (botão **Dados** + `v-model:dice`, evento `roll-dice`), `views/tables/TableView.vue` (`rollTray`, `animateRoll`, `roll()` agora devolve `boolean`), `assets/main.css` (`animate-dice-roll` / `animate-dice-land` no `@theme`), `domain/tutorial.ts`.
- **O quê:**
  - Bandeja: quantidade (1–20, `clampDiceCount`) e lados (`ROLL_DICE`); manda `NdS` para a rota de rolagem que já existia. A escolha fica no `localStorage` (`dice-tray`).
  - Animação: toda mensagem nova com `roll` (minha ou de outro, via `addMessage`) mostra os dados no meio da mesa. Enquanto "rolam", os números trocam a cada 80 ms (`randomFace`, só enfeite); depois param nos valores do servidor (`rollFaces`). Na bandeja, os dados começam a rolar antes da resposta e rolam no mínimo `TUMBLE_MS`. O resultado fica `RESULT_MS` na tela. Com `prefers-reduced-motion`, sem chacoalhar (`motion-safe:`) e sem espera.
  - Formato do dado por lados (`dieShape`: triângulo no d4, quadrado no d6, losango no d8, pipa no d10, pentágono no d12, hexágono no d20, círculo no resto); 20/1 natural destacados (`faceTone`); dados descartados apagados.
- **Por quê:** pedido do autor: animação de dados rolando, clicando no dado e escolhendo quantidade e lados.
- **Impacto:** só frontend; o sorteio continua no servidor. Histórico carregado (`loadMessages`) não anima, só mensagens novas.

### style: chat no canto inferior esquerdo e cor própria nas barras da mesa  (branch `style/mesa-chat-e-abas`)
- **Onde:** `frontend/src/assets/main.css` (tokens `--c-hud`/`--c-hud-hover` → `bg-hud`/`bg-hud-hover` nos três temas); `components/table/FloatingPanel.vue` (prop `dock`, cabeçalho `bg-hud`); `ChatPanel.vue` (`dock="bottom-left"`); `BoardToolbar.vue`; `views/tables/TableView.vue`; `domain/tutorial.ts`.
- **O quê:**
  - `FloatingPanel` ganhou `dock: 'right' | 'bottom-left'` (padrão: direita, como antes). O chat usa `bottom-left` no computador; no celular continua a gaveta de baixo.
  - Com o chat aberto, a área de baixo (cartão da peça + ferramentas) ganha `sm:pl-[22.75rem]` e fica à direita dele. O antigo `shiftClass` (que empurrava os painéis da direita quando o chat ficava lá) saiu.
  - Cor `hud` (clara no tema claro, grafite mais claro no escuro, roxo mais claro no roxo) nas abas, no nome da mesa, na barra de ferramentas e no cabeçalho dos painéis, com borda `line-strong`. Contraste do texto secundário sobre o `hud`: ≈ 5,8:1 no escuro.
- **Por quê:** pedido do autor: o chat no canto inferior esquerdo e as abas com destaque (antes tinham a mesma cor do fundo do tabuleiro e se perdiam).
- **Impacto:** só visual; sem mudança de API. Tutorial do chat atualizado.

### feat: bestiário (fase 4h, parte 1)  (branch `feat/fase-4h-bestiario`)
- **Onde:**
  - **Banco:** `backend/prisma/schema.prisma` (model `Creature`; `TableToken.creatureId` com `onDelete: SetNull`) + migration `20261208000000_bestiario`.
  - **Backend, módulo novo `modules/creatures/`:**
    - controller, service, mapper e DTO;
    - `domain/creature-rules.ts` (+ spec): limites e `tokenFromCreature`.
  - **Backend, alterados:**
    - `tables/board.mapper.ts` (`creature` na peça);
    - `tables/tables.service.ts` e `dto/table-input.dto.ts` (`creatureId` ao colocar a peça);
    - `storage/storage.service.ts` (`uploadCreatureImage`);
    - `app.module.ts`.
  - **Backend, testes:** e2e novo `test/creatures.e2e-spec.ts`; `board.mapper.spec.ts` e `storage.service.spec.ts`.
  - **Frontend, novos:**
    - telas: `views/bestiary/{BestiaryView,CreatureEditView}.vue`, `components/bestiary/CreatureImage.vue`;
    - dados: `api/creatures.api.ts`, `types/creature.types.ts`, `domain/bestiary.ts` (+ teste).
  - **Frontend, alterados:**
    - mesa: `components/table/{PiecesPanel,TokenCard,TableCanvas}.vue`, `views/tables/TableView.vue`, `types/table.types.ts`;
    - app: `router`, `AppLayout` (menu "Bestiário");
    - `utils/image.ts` (`imageFileError` compartilhado com o mapa);
    - `assets/main.css` (`.prose-compact`);
    - tutorial (tema `bestiary` + cena).
- **O quê:**
  - **`Creature`:** `name` (50), `maxHp` (1–9999, padrão 10), `notes` (Markdown, 5.000), `imageUrl` e `ownerId` (cascata). Limite de 200 por pessoa.
  - **API, só o dono (os outros recebem 404):**
    - `GET/POST /creatures` e `GET/PATCH/DELETE /creatures/:id`;
    - `POST/DELETE /creatures/:id/image` (multipart `image`, mesmas regras da foto).
  - **Imagem e exclusão:** trocar a imagem ou excluir a criatura emite `table:changed` para as mesas com peças dela.
  - **Peças:**
    - `POST /tables/:id/tokens` aceita `creatureId`, só do próprio bestiário e só para o Mestre;
    - o nome e a Vida são **copiados**, e `name`/`maxHp` opcionais trocam os da criatura;
    - a peça leva `creature: { id, imageUrl }`, **sem as anotações** (o tabuleiro vai para todos);
    - excluir a criatura deixa a peça com `creature: null`.
  - **Mesa:**
    - o Mestre carrega o próprio bestiário;
    - o painel Peças ganhou "Do bestiário" (com busca a partir de 6 criaturas) e "Salvar no bestiário" na criatura avulsa;
    - a peça mostra a imagem;
    - o cartão da peça mostra as anotações (`<details>`) só para o Mestre;
    - "Duplicar" mantém a ligação com o bestiário.
- **Por quê:** item 4h do ROADMAP. Mestres repetem as mesmas criaturas entre sessões, e as anotações evitam consultar outro lugar no meio do combate.
  - Escolhi não ligar a criatura a um sistema por enquanto: as fichas ainda são todas do RPG Maker.
  - O sistema de morte (4f) ficou para depois porque a regra (quantas rodadas, se há teste) ainda não foi definida pelo autor.
- **Impacto:**
  - **1 migration**, só acréscimos.
  - **Contrato:** `BoardToken` ganhou `creature`; `PlaceTokenDto` ganhou `creatureId`.
  - **Testes:** backend 177 unitários e 129 e2e; frontend 217.

### style: tema roxo  (branch `style/tema-roxo`)
- **Onde:** `frontend/src/assets/main.css` (bloco `.dark.roxo`), `stores/theme.store.ts`, `components/ui/ThemeToggle.vue`, `layouts/AppLayout.vue`, `views/settings/AccountSettingsView.vue`, `domain/tutorial.ts` (texto de Conta) e `tests/stores/theme.store.test.ts`.
- **O quê:**
  - **Tema `roxo`:** noite arroxeada inspirada no Drácula. A página fica em `#211e2e`, o destaque em lilás `#a690d8` e a madeira do menu em purpleheart `#3d2838`.
    - O `<html>` recebe `.dark` **e** `.roxo`: todo `dark:` continua valendo, e o bloco `.dark.roxo` só troca as CSS vars.
    - Contraste igual ao do escuro: texto 10,5:1, `fg-muted` 7,2:1, `fg-faint` 5,1:1 e nada abaixo de 4,5:1.
  - **Store:**
    - `THEMES`, `isTheme`, `isDarkTheme` e `isDark`;
    - `toggle()` alterna entre o claro e o último escuro (`localStorage.theme-dark`);
    - um valor salvo inválido volta para `dark`;
    - cor da barra do celular por tema.
  - **Configurações:** 3 opções de tema, em 3 colunas a partir de `sm`.
- **Por quê:** pedido do autor ("um novo tema com fundo meio roxo, estilo Drácula, tipo Owlbear Rodeo").
- **Impacto:** só frontend, sem migration. Ao criar componentes, continue usando só os tokens: o roxo herda tudo do escuro. Testes: frontend 207.

### feat: imagem de fundo no tabuleiro (fase 4g)  (branch `feat/fase-4g-fundo-tabuleiro`)
- **Onde:**
  - **Banco:** `backend/prisma/schema.prisma` (`GameTable.backgroundUrl/backgroundX/backgroundY/backgroundWidth/showGrid`) + migration `20261207000000_fundo_do_tabuleiro`.
  - **Backend:**
    - regras: `tables/domain/background-rules.ts` (+ spec);
    - mesas: `tables.controller.ts`, `tables.service.ts`, `board.mapper.ts` (`toBoardScene`), `dto/table-input.dto.ts` (`UpdateBackgroundDto`), `realtime/table-events.ts` (`board:scene`), `tables.module.ts` (importa `StorageModule`);
    - arquivos: `storage/storage.service.ts` (`uploadTableBackground` + `upload` genérico); `characters/photo-upload.options.ts` virou `common/uploads/image-upload.options.ts` (`imageUploadOptions`, usado pela foto e pelo mapa).
  - **Backend, testes:** `background-rules.spec.ts`, `board.mapper.spec.ts`, `storage.service.spec.ts` e `test/tables.e2e-spec.ts` (bloco "mapa de fundo").
  - **Frontend:**
    - regras: `domain/board-map.ts` (+ teste) e `utils/image.ts` (proporção da imagem antes de enviar);
    - mesa: `components/table/{TableCanvas,BoardToolbar}.vue`, `views/tables/TableView.vue`, `composables/useTableRealtime.ts`, `api/tables.api.ts`, `types/table.types.ts`;
    - tutorial: `domain/tutorial.ts` (tema `map`) + cena em `TutorialAnimation.vue`; `AppIcon` ganhou `image`.
- **O quê:**
  - **API (só o Mestre):**
    - `POST /tables/:id/background`: multipart, campo `image`, JPG/PNG/WebP até 5MB. Salva em `tables/<id>/background.<ext>` (disco local ou Supabase). Trocar a imagem mantém a posição e o tamanho.
    - `PATCH /tables/:id/background`: `{ x?, y?, width?, showGrid? }`. Posição em casas (±10.000) e largura de 1 a 500 casas, arredondadas para centésimos.
    - `DELETE /tables/:id/background`: tira o mapa e volta a mostrar a grade.
    - As três devolvem `{ background, showGrid }` e avisam `board:scene { background, showGrid, byUserId }`. Jogador recebe 403; quem não é membro, 404.
  - **`GET /tables/:id`:** `board` ganhou `background` (`{ url, x, y, width }` ou `null`) e `showGrid`.
  - **Tabuleiro:**
    - o mapa é uma `<img>` num plano com o mesmo transform das peças, **por baixo** do canvas da grade (andar e dar zoom não redesenham a imagem);
    - a altura segue a proporção da imagem;
    - a grade só é pintada se `showGrid`.
  - **Ferramenta "Mapa" (só o Mestre):**
    - arrastar em qualquer lugar move o mapa; ao soltar, o canto encaixa numa casa inteira (`snapToCells`);
    - **−**/**+** e o campo "casas" mudam a largura mantendo o centro;
    - botões **Grade**, **Trocar** e **Tirar** (com confirmação);
    - os ajustes são otimistas, e o eco do próprio ajuste no tempo real é ignorado.
  - **Primeiro mapa da mesa:** o navegador lê a proporção da imagem e o coloca no meio da tela, ocupando 80% dela.
- **Por quê:** pedido do autor ("colocar imagem de fundo no tabuleiro"). Encaixar nas casas resolve o caso mais comum: o mapa com grade própria. Com a largura igual ao número de quadrados, as grades se alinham.
- **Impacto:**
  - **1 migration** (só colunas novas com padrão; nada é perdido).
  - **Contrato:** `board` tem 2 campos novos e há 1 evento novo (`board:scene`).
  - **Arquivos:** o limite é o mesmo da foto (5MB, porque a mensagem do filtro de 413 diz "máximo 5MB"). Trocar de PNG para JPG deixa o arquivo antigo no storage, porque o nome muda de extensão. O mesmo já acontecia com as fotos.
  - **Testes:** backend 172 unitários e 120 e2e; frontend 204.

### feat: Sistemas de RPG (fase 6a)  (branch `feat/fase-6a-sistemas`)
- **Onde:**
  - **Banco:** `backend/prisma/schema.prisma` (model `RpgSystem`; `GameTable.systemId` substitui `ruleset`) + migration `20261206000000_sistemas_rpg`.
  - **Backend, sistemas (módulo novo):** `modules/systems/` (controller, service, mapper, DTO), `systems/domain/test-rules.ts` (movido de `tables/domain`) e `systems/domain/system-policy.ts`, com specs.
  - **Backend, mesas:** `tables/tables.service.ts`, `table-play.service.ts`, `dto/table-input.dto.ts` e `tables.module.ts` (exporta `TableEvents`); `tables/domain/rulesets.ts` saiu.
  - **Backend, testes:** e2e novo `test/systems.e2e-spec.ts`; e2e de mesas e de rolagens atualizados.
  - **Frontend, telas novas:** `views/systems/{SystemList,SystemDetail,SystemEdit}View.vue`, `components/system/OfficialRulebook.vue`, `api/systems.api.ts`, `types/system.types.ts`, `domain/systems.ts` (+ teste).
  - **Frontend, alterados:**
    - regras e dados: `domain/test-rules.ts`, `domain/derived-stats.ts` (linhas das tabelas para o livro), `types/{table,play}.types.ts`;
    - mesa: `components/table/{TableFormModal,TableSettingsPanel,SheetPanel,RollResultView,ChatPanel}.vue`, `views/tables/{TableView,TableListView}.vue`;
    - app: `router`, `AppLayout` (menu "Sistemas"), `AppIcon` (`library`), `FormHistory` (prop `placeholder`);
    - tutorial: `domain/tutorial.ts` + cena "systems";
    - `domain/rulesets.ts` saiu.
- **O quê:**
  - **`RpgSystem`:** `key` (só o oficial: `RPGMAKER`), `name`, `description`, `rules` (Markdown), `testRule`, `quickRolls` (JSON `[{name, formula}]`), `isPublic` e `ownerId` (dono, apagado em cascata).
    - A migration cria o oficial e liga a ele todas as mesas existentes (que usavam `RPGMAKER`).
    - `GameTable.systemId` usa `onDelete: Restrict`.
  - **API:**
    - `GET /systems`: oficial, depois os seus, depois os públicos.
    - `GET /systems/:id`: 404 se não puder ver; quem joga numa mesa vê o sistema dela, mesmo privado.
    - `POST /systems`, `PATCH /systems/:id` e `DELETE /systems/:id`. Só o dono edita e exclui; o oficial devolve 403. Excluir um sistema em uso devolve 409.
    - `POST /systems/:id/copy` cria uma cópia privada.
    - Limites: 20 sistemas por pessoa e 12 rolagens rápidas (fórmulas validadas e normalizadas pelo motor de dados).
    - Editar um sistema emite `table:changed` para as mesas que o usam.
  - **Mesas:**
    - `POST/PATCH /tables` aceitam `systemId`. Sem ele, a mesa usa o oficial.
    - Só se escolhe um sistema oficial, público ou próprio. Manter o atual sempre é permitido, mesmo que tenha virado privado.
    - As respostas trazem `system` (`{id, key, name, testRule, quickRolls}` no detalhe; `{id, name}` na lista) em vez de `ruleset`.
  - **Testes por regra:**
    - `D20_TABELA` (a do RPG Maker, sem mudança);
    - `D20_MAIS_VALOR`: `1d20+v`; só o 20 e o 1 naturais decidem, senão `outcome: null`;
    - `D100_ABAIXO`: ≤ v / ≤ v÷2 / ≤ v÷5; 1 Crítico, 100 Desastre; a vantagem fica com o menor;
    - `DADOS_2D6`: `2d6+v`; 10+ `SUCESSO`, 7–9 `PARCIAL`, 6− `FRACASSO`; a vantagem é `3d6kh2`.
    - `roll.test` ganhou `rule`; `natural` passa a ser a soma dos dados que ficaram; `thresholds` pode ser `null`.
  - **Frontend:**
    - aba Sistemas (lista em grupos, página com o livro, formulário com prévia do Markdown);
    - escolha do sistema ao criar a mesa e no painel Mesa, com link "Ver as regras do sistema";
    - a ficha da mesa mostra o dado e os limites da regra do sistema;
    - o chat mostra as rolagens rápidas do sistema.
- **Por quê:** o autor pediu uma aba onde se cria um sistema ou se usa um existente, escolhido ao criar a mesa.
  - As fichas continuam sendo as do RPG Maker. Atributos, perícias e status por sistema ficam para o "criador de modelo de fichas" (ROADMAP).
  - Por isso, um sistema novo hoje define a regra de teste, as rolagens rápidas e o livro de regras.
- **Impacto:**
  - **1 migration:** cria `RpgSystem` com o oficial, troca `GameTable.ruleset` por `systemId` e liga as mesas existentes ao oficial.
  - **Contrato:** `ruleset` saiu de `/tables` (agora `systemId` / `system`). `roll.test.outcome` e `roll.test.thresholds` podem ser `null`.
  - **Testes:** backend 165 unitários e 114 e2e; frontend 191.

### style: paleta mais suave para sessões longas  (branch `style/paleta-suave`)
- **Onde:** `frontend/src/assets/main.css`, `domain/drawing.ts`, `components/ui/BaseButton.vue`, `views/tables/TableView.vue`, `views/settings/AccountSettingsView.vue`, `components/tutorial/TutorialAnimation.vue`, `docs/dev/FRONTEND.md`.
- **O quê:**
  - **Tokens dos dois temas refeitos com contraste moderado.** Não há mais branco nem preto puros: superfície `#f5f5f2` / `#26292d` e texto `#363b40` / `#d8dbde`. Destaques e estados ficaram mais dessaturados.
  - **Contrastes medidos** (texto/superfície):

    | Texto | Claro | Escuro | Antes |
    |---|---|---|---|
    | Principal | 10,4:1 | 10,5:1 | 16,6:1 (claro) e 13,8:1 (escuro) |
    | Secundário (`fg-muted`) | 6,9:1 | 7,5:1 | — |
    | `fg-faint` | 5,0:1 | 5,3:1 | — |
    | Cores de estado e recursos | 4,7–5,6:1 | 6,3–7,9:1 | — |

    Tudo fica ≥ 4,5:1 (WCAG AA).
  - A grade da Mesa ficou um pouco mais discreta.
  - **Token novo `on-danger`:** o botão de perigo e o selo de mensagens novas usavam `text-white`. No escuro, o selo era branco sobre rosa-claro (`bg-danger`), ilegível; agora usa `bg-danger-bg text-on-danger`. O selo de pessoas online virou `bg-success-soft text-success`.
  - `DRAW_COLORS` dessaturadas. O backend aceita qualquer hex; os desenhos existentes não mudam.
  - A prévia de tema em Configurações usava cores slate/amber antigas e agora usa as da paleta. A cena "Conta" do tutorial também.
- **Por quê:** o autor achou as cores com muito contraste e fortes demais, cansativas em sessões longas.
- **Impacto:** só visual. Sem migration nem mudança de contrato; testes do frontend inalterados (174).

### feat: regras do sistema RPG Maker (fase 4f)  (branch `feat/fase-4f-regras-sistema`)
- **Onde:**
  - **Banco:** `backend/prisma/schema.prisma` + migration `20261205000000_regras_sistema`.
  - **Backend, personagens:** `characters/domain/{attributes,derived-stats}.ts` (+ spec), `character.mapper.ts`, `dto/character-input.dto.ts`.
  - **Backend, mesa:** `tables/domain/test-rules.ts` (+ spec com a tabela inteira do PDF; substitui `roll-rules.ts`), `table-play.service.ts`, `dto/play-input.dto.ts`, `prisma/seed-demo.js`, e2e de personagens, mesa e rolagens.
  - **Frontend, regras:** `domain/{derived-stats,test-rules}.ts` (+ testes), `domain/labels.ts`, `domain/character-form.ts`, `domain/character-transfer.ts` (formato v2).
  - **Frontend, telas:** `components/character/form/{FormAttributes,CalculatedStat}.vue`, `tabs/TabAttributes.vue`, `components/table/{SheetPanel,RollResultView}.vue`, `views/tables/TableView.vue`, `domain/tutorial.ts` e a cena da Ficha.
- **O quê:**
  - **Atributo TAM:** coluna `size` com padrão 10. Dicas no formulário: altura e peso pela tabela do PDF e soma dos atributos comparada à distribuição sugerida (92).
  - **Status calculados no servidor:** Vida = ⌊(CON+TAM)/2⌋, Alma = POD×12, Movimento 7/8/9 e Centelha (como antes). Saíram do DTO (o `whitelist` descarta se vierem); só Brasa e Iniciativa continuam digitadas.
  - **Dano Extra e Corpo:** tabela de FOR+TAM, com +1d6/+1 a cada 16 pontos acima de 104. Não são salvos; aparecem em `GET /tables/:id/tokens/:tokenId/sheet` (`derived`) e na ficha.
  - **Testes:** `POST /tables/:id/rolls` aceita `proficiencyId` **ou** `attribute`, mais `mode` (`NORMAL`/`VANTAGEM`/`DESVANTAGEM`). O parâmetro `sides` foi removido.
    - O servidor rola `1d20`, `2d20kh1` ou `2d20kl1` e devolve `roll.test = { kind, name, value, mode, natural, outcome, thresholds }`.
    - Limiares: Normal = 21−v, Bom = 21−⌊v/2⌋, Extremo = 21−⌊v/5⌋, com o valor limitado a 0–20.
    - O 1 é sempre Desastre. O 20 é Crítico quando há sucesso possível (com valor 0 não há, porque a tabela diz que 1 ponto = 5%) **(a confirmar)**.
  - **Ficha da mesa:** os atributos também são botões de teste. O seletor de dado deu lugar a Normal/Vantagem/Desvantagem, que volta para Normal depois de rolar (o Mestre concede caso a caso).
  - **Chat:** mostra o nível de sucesso e "Normal 11+ · Bom 16+ · Extremo 19+".
  - **Migration:** adiciona `size`, muda os padrões (Vida 10, Alma 120, Movimento 8) e recalcula Vida/Alma/Movimento das fichas existentes com TAM 10.
- **Por quê:** o autor enviou os PDFs do sistema ("Atributos" e "Sistemas Importantes") e definiu Alma = POD × 12, fechando as decisões D3 e D4.
  - As regras ficam isoladas (`test-rules.ts`, `derived-stats.ts`) porque o próximo passo pedido é uma aba de **Sistemas de RPG** (criar o seu ou usar um existente).
- **Impacto:**
  - **1 migration que reescreve dados:** Vida, Alma e Movimento de todas as fichas. Os valores antigos eram digitados e deixaram de ser editáveis.
  - **Contrato:** `RollDto.sides` saiu (agora `mode`/`attribute`); `CharacterInputDto` não tem mais `vitality`/`soul`/`movement`.
  - Peças: a Vida máxima dos personagens muda; a Vida atual é limitada à nova máxima na leitura.
  - Testes: backend 143 unitários e 100 e2e; frontend 174.
  - **Causa da falha intermitente do vitest** ("reading 'config'"): com o terminal no drive `c:` em minúscula, o vitest carrega duas cópias de si mesmo. Rode a partir de `C:/...` (anotado no CLAUDE.md).

### feat: tutorial com animações (fase 4e)  (branch `feat/fase-4e-tutorial`)
- **Onde:**
  - `frontend/src/domain/tutorial.ts` (conteúdo e regras puras) + `tests/domain/tutorial.test.ts`
  - `components/tutorial/TutorialAnimation.vue` (12 cenas SVG/CSS) e `TutorialTopicView.vue` + `tests/components/tutorial.test.ts`
  - `views/TutorialView.vue` (rota `/tutorial?t=<tema>`), `router/index.ts`, `layouts/AppLayout.vue` (item **Tutorial** no menu)
  - `components/table/HelpPanel.vue` e `views/tables/TableView.vue` (painel **Ajuda**; botões em 2 colunas no celular)
  - `components/ui/AppIcon.vue` (ícones `play`, `pause`, `book`)
- **O quê:**
  - Um tema por menu do app (Personagens, Mesas, Conta) e por painel da Mesa (Tabuleiro, Peças, Desenhar, Ficha, Habilidades, Chat e dados, Inventário, Jogadores, Config. da mesa).
  - Cada tema tem resumo, passos numerados, dicas e o que "só o Mestre" faz. O texto usa `**negrito**` e `` `código` ``, renderizados por `emphasis()` **sem `v-html`**.
  - As animações foram feitas à mão em SVG + CSS `@keyframes`, com as cores do tema (claro/escuro) e um cursor/dedo que "mostra" o gesto.
    - O estado parado de cada elemento é o **fim** da cena. Com `prefers-reduced-motion`, a cena aparece pronta e sem cursores.
    - Um botão pausa a animação (WCAG 2.2.2).
  - Página `/tutorial`: lista agrupada ("No app" / "Na mesa") no computador e abas no celular. A aba fica na URL; há botões anterior/próximo.
  - Mesa: o botão **Ajuda** abre o tema do painel em uso (`topicForPanel`: painel → tema; sem painel, Desenhar ou Tabuleiro conforme a ferramenta), com abas para os outros temas e um link para o tutorial completo.
  - Mesa no celular: a barra de painéis virou grade de 2 colunas (antes, 8 botões numa coluna ficavam embaixo do painel aberto). O título e a dica de mesa vazia foram ajustados para não sobrepor.
- **Por quê:** pedido do autor: "uma aba de tutorial de cada menu, com explicações limpas e simples… imagens ou animações de exemplo".
- **Impacto:**
  - Sem backend e sem migration.
  - **Ao mudar um rótulo ou fluxo da interface, atualize o texto em `domain/tutorial.ts`** (os textos citam os nomes dos botões).
  - Testes do frontend: 158 (+23).

### feat: Mesas — fase 4d (chat, rolagens, ficha na mesa e inventário)  (branch `feat/fase-4d-chat-ficha`)
- **Onde:**
  - `backend/prisma/schema.prisma` + migration `20261204230000_chat_ficha`
  - `backend/src/modules/tables/`:
    - `domain/dice.ts` (leitor de fórmulas + rolagem com `crypto.randomInt`) e `domain/roll-rules.ts` (perícia = `1dX + valor`, modelo provisório da D3), com specs;
    - `table-access.service.ts` (checagens de membro/Mestre/peça, extraídas do `TablesService`);
    - `table-play.service.ts` + `table-play.controller.ts` (chat, rolagens, ficha, inventário, rolagens prontas), `chat.mapper.ts`, `dto/play-input.dto.ts`;
    - `realtime/table-events.ts` (`chat:message`, `sheet:changed`)
  - `backend/test/table-play.e2e-spec.ts` (novo) e `tables.realtime.e2e-spec.ts` (`chat:message`)
  - `frontend/src/`:
    - `components/table/`: `ChatPanel`, `RollResultView`, `SheetPanel`, `SkillsPanel`, `InventoryPanel`, `SheetPicker`; `FloatingPanel` (`bodyClass`);
    - `domain/dice.ts` (+ teste), `types/play.types.ts`, `api/tables.api.ts` (`tablePlayApi`), `composables/useTableRealtime.ts`;
    - `views/tables/TableView.vue` (painéis Ficha, Habilidades, Inventário e Chat; avisos de rolagem)
- **O quê:**
  - **Banco:** `TableMessage { text, roll (JSON), characterName, authorId }`, `CharacterMacro { name, formula }` e `Character.inventory` (texto).
  - **Dados:** fórmulas `NdX`, `dX`, `d%`, `+`/`-`, números e `kh`/`kl` (vantagem/desvantagem: `2d20kh1`). Limites: 10 partes, 50 dados por termo, 100 por rolagem, d2–d1000, números até 1000. Os erros vêm em PT-BR ("Faltou algo entre os sinais da rolagem"). O resultado guarda cada dado, os descartados e o total.
  - **API (`/tables/:id/...`):**
    - `GET messages?before=` (50 por página) e `POST messages` (texto; com `tokenId`, em nome da peça);
    - `POST rolls`: livre (`formula` + `label`, opcionalmente em nome de uma peça), perícia (`tokenId` + `proficiencyId` + `sides`; **o valor vem do banco**, o cliente não manda o bônus) ou rolagem pronta (`tokenId` + `macroId`);
    - `GET tokens/:tokenId/sheet` (dono ou Mestre; criatura → 404): atributos, status, perícias, habilidades da classe e do personagem, rolagens prontas e inventário;
    - `PUT tokens/:tokenId/inventory` (até 5.000 caracteres), `POST/DELETE tokens/:tokenId/macros` (a fórmula é validada e salva normalizada; até 30 por personagem).
  - **Frontend:**
    - Chat: lista com rolagem automática para o fim, "ver anteriores", dados rápidos (d4–d100), "rolar em nome de", `/r 2d6+3 Nome` ou só a fórmula para rolar, destaque de 20/1 natural num d20, contador de não lidas;
    - com o chat fechado, as rolagens aparecem num aviso no canto por 6 s;
    - em telas ≥1024px o chat fica aberto **ao lado** de outro painel; em telas menores, um painel por vez;
    - Ficha: Vida/Centelha editáveis, Brasa/Alma/Iniciativa/Movimento, atributos e perícias (toque = rolar, com a escolha do dado salva no aparelho; "mostrar todas");
    - Habilidades: descrição e aprimoramento; **Usar** gasta a Centelha na peça e avisa no chat em nome do personagem; rolagens prontas (criar, rolar, apagar);
    - Inventário: texto que salva sozinho (800 ms depois de parar de digitar, ao sair do campo e ao trocar de personagem);
    - no celular, os botões dos painéis ficam numa coluna à direita.
- **Por quê:** pedido do autor: rolagens automáticas e macros, ver as próprias habilidades e o status com a barra de Vida editável, inventário em texto salvo, e chat e painéis por cima do tabuleiro. A regra das perícias não estava definida: o modelo `1dX + valor` fica isolado em `roll-rules.ts` (backend) e `domain/dice.ts` (frontend, só para mostrar) para ajuste fácil.
- **Impacto:**
  - **1 migration** (só adições). `docker compose up -d --build -V backend frontend`.
  - Testes: backend 92 unitários e 99 e2e; frontend 135.
  - Observação: o vitest do frontend às vezes falha em todos os arquivos ("Cannot read properties of undefined (reading 'config')") logo depois do `npm run lint`; rodando de novo, passa. Não tem relação com o código.

### feat: Mesas — fase 4c (mesa em tela cheia: tabuleiro infinito, várias peças, criaturas, desenhos)  (branch `feat/fase-4c-mesa-imersiva`)
- **Onde:**
  - `backend/prisma/schema.prisma` + migration `20261204220000_mesa_imersiva`
  - `backend/src/modules/tables/`:
    - `domain/board-rules.ts` (grade infinita: `isValidCell`, `nearestFreeCell`, `clampResource`, `currentResource`), `domain/drawing-rules.ts`, `domain/rulesets.ts`, `domain/table-policy.ts` (`canControlToken`, `canAddCreature`, `canEraseDrawing`, `canClearDrawings`) — todos com spec;
    - `board.mapper.ts` (+ spec): peça e desenho no formato da API;
    - service, controller, DTOs (`PlaceTokenDto`, `UpdateTokenDto`, `CreateDrawingDto`), `realtime/table-events.ts`
  - `backend/test/tables.e2e-spec.ts` (tabuleiro e desenhos reescritos) e `tables.realtime.e2e-spec.ts` (`token:updated`)
  - `frontend/src/`:
    - `components/table/`: `TableCanvas.vue` (novo tabuleiro), `BoardToolbar.vue`, `TokenCard.vue`, `ResourceBar.vue`, `FloatingPanel.vue`, `PiecesPanel.vue`, `PlayersPanel.vue`, `TableSettingsPanel.vue`; `TableFormModal.vue` (só criar); `BattleGrid.vue` removido;
    - `domain/board.ts` (câmera, listas, Vida/Centelha, `nextCreatureName`), `domain/drawing.ts`, `domain/rulesets.ts` (+ testes);
    - `views/tables/TableView.vue` (reescrita), `TableListView.vue`; `layouts/AppLayout.vue` (`immersive`); `composables/useTableRealtime.ts`;
    - `api/tables.api.ts`, `types/table.types.ts`, `AppIcon` (ícones das ferramentas), `BaseSelect` (opção desabilitada), `main.css` (`--grid-line-strong`; sai `.battle-grid`)
- **O quê:**
  - **Banco:**
    - `GameTable`: saem `description`, `gridCols` e `gridRows`; entra `ruleset` (padrão `RPGMAKER`);
    - `TableMember.characterId` sai: o que cada um "leva" para a mesa agora são as peças;
    - `TableToken`: `ownerId` (preenchido pelo dono do personagem nas peças que já existiam), `characterId` opcional (sem personagem = criatura, com `name` e `maxHp`), `hp`/`spark` atuais (`null` = cheio) e `createdAt`;
    - nova tabela `TableDrawing { shape, color, width, points (JSON, em casas), authorId }`.
  - **API:**
    - `POST /tables/:id/tokens` coloca um personagem do próprio usuário (uma vez por mesa; 409 se repetido) ou, só o Mestre, uma criatura; a peça vai para a casa livre mais perto do ponto pedido (o meio da tela de quem colocou);
    - `PATCH /tables/:id/tokens/:tokenId` move (x e y juntos; coordenadas negativas valem; limite de ±10.000) e/ou muda `hp`/`spark` (limitados ao máximo; criatura não tem Centelha);
    - `DELETE /tables/:id/tokens/:tokenId` tira a peça (dono ou Mestre);
    - `POST/DELETE /tables/:id/drawings[/:drawingId]`: qualquer membro desenha; apaga o autor ou o Mestre; limpar tudo, só o Mestre. Até 1.000 desenhos por mesa e 2.000 pontos por traço; os pontos são arredondados para centésimos de casa;
    - `PUT /tables/:id/character` foi removido; sair ou ser removido tira as peças da pessoa (os desenhos ficam).
  - **Tempo real:** `token:added`/`token:updated` levam a peça inteira (`{ token, byUserId }`), `token:removed { ids }`, `drawing:added`, `drawing:removed`, `drawing:cleared`. Sai `token:moved`.
  - **Frontend:**
    - a Mesa ocupa a tela inteira (`AppLayout immersive`: o menu vira gaveta, aberta pelo botão no canto do nome da mesa);
    - `TableCanvas`: a grade e os desenhos ficam num `<canvas>` (só a parte visível, redesenhada com `requestAnimationFrame` quando algo muda; linha mais forte a cada 5 casas); as peças ficam num plano de DOM com **um único** `transform` (andar e dar zoom não re-renderizam as peças);
    - gestos: arrastar o fundo, segurar Espaço ou o botão do meio para andar; roda do mouse e pinça de dois dedos para o zoom (em torno do cursor); peça com arrastar, tocar-e-tocar e setas; ferramentas Desenhar (traço livre, linha, retângulo, círculo; 6 cores; 3 espessuras) e Borracha (toque/arraste; destaca o desenho sob o mouse);
    - painéis sobre o tabuleiro (Peças, Jogadores, Mesa), que no celular sobem de baixo; cartão da peça selecionada com barras de Vida/Centelha editáveis (−/+ ou digitando), Centralizar, Duplicar (criatura) e Tirar da mesa;
    - a barra de Vida das criaturas só aparece para o Mestre; criaturas repetidas ganham número ("Lobo 2");
    - câmera salva por mesa no `localStorage`; sem câmera salva, enquadra as peças;
    - atualizações otimistas com rollback; ecos das próprias mudanças ignorados enquanto há requisição pendente; desenho com id provisório até a resposta.
- **Por quê:** pedido do autor (2026-12-04): grade infinita, várias peças por pessoa, criaturas, desenhar, zoom, a tela inteira como mesa (arrastar com o mouse ou com Espaço), painéis sobrepostos, regra de RPG por mesa e sem descrição. **Decisão (pesquisa):** canvas para a grade e os desenhos, e peças no DOM com um único transform. É a abordagem dos VTTs (Foundry usa PixiJS/WebGL; o Konva tem exemplo de canvas infinito) e evita o problema conhecido de re-renderizar cada elemento no zoom. As peças continuam acessíveis (botões com foco e setas).
- **Impacto:**
  - **1 migration com perda de dados planejada:** a descrição das mesas e o tamanho da grade são apagados; as peças existentes viram do dono do personagem. Aplicar com `docker compose up -d --build -V backend frontend`.
  - **Quebra de contrato** (sem cliente publicado): `GET /tables` não traz mais `description`/`character`; `board` agora é `{ tokens, drawings }`; `PUT /tables/:id/character` e `token:moved` saíram.
  - Testes: backend 27 unitários da Mesa e 88 e2e; frontend 126 (câmera, desenhos, regras de RPG, nomes de criatura).
  - O bestiário (criaturas salvas) fica para depois: hoje a criatura nasce no painel Peças.

### feat: Mesas — fase 4b (tabuleiro em tempo real)  (branch `feat/fase-4b-tabuleiro`)
- **Onde:**
  - `backend/prisma/schema.prisma` + migrations `20261204184316_tabuleiro` e `20261204193000_pecas_existentes`
  - `backend/src/modules/tables/`:
    - `domain/board-rules.ts` (+ spec), `domain/table-policy.ts` (`canMoveToken`);
    - `realtime/{tables.gateway,table-events}.ts`;
    - service, controller, DTOs (`MoveTokenDto`, grade no `UpdateTableDto`), module
  - `backend/src/common/auth/cookies.ts` (+ spec), `common/realtime/socket-io.adapter.ts`, `app.setup.ts`
  - `backend/test/tables.e2e-spec.ts` (tabuleiro), `test/tables.realtime.e2e-spec.ts` (novo, Socket.IO de verdade)
  - Dependências: `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io` (backend); `socket.io-client` (frontend; backend só em dev, para os e2e)
  - `frontend/src/`:
    - `components/table/BattleGrid.vue`, `composables/useTableRealtime.ts`;
    - `domain/board.ts` (+ `tests/domain/board.test.ts`);
    - `views/tables/TableView.vue`, `components/table/TableFormModal.vue`;
    - `api/{tables.api,axios.instance}.ts` (`API_URL` exportado), `types/table.types.ts`, `AppIcon` (`minus`)
- **O quê:**
  - **Banco:**
    - `GameTable.gridCols/gridRows` (padrão 20×14);
    - `TableToken { x, y, tableId, characterId }`, com `@@unique([tableId, characterId])` e cascata ao apagar a mesa ou o personagem;
    - a segunda migration cria as peças dos personagens que já estavam em mesas (escolhidos na 4a), em casas seguidas.
  - **Regras (servidor):**
    - escolher personagem coloca a peça na primeira casa livre;
    - trocar de personagem troca a peça; sair ou ser removido tira a peça;
    - `PATCH /tables/:id/tokens/:tokenId`: o Mestre move qualquer peça e o jogador só a própria (403); fora da grade → 400; casa ocupada → 409; peça de outra mesa → 404;
    - diminuir a grade devolve para dentro as peças que ficaram de fora (`relocateOutside`).
  - **Tempo real:**
    - namespace `/tables`, autenticado pelo cookie `token` no handshake (`readCookie` + `JwtService`);
    - `table:watch` (ack `{ ok }`; só membros) põe a conexão na sala `table:<id>`;
    - o servidor emite `token:moved`, `table:changed` (o cliente recarrega a mesa), `table:closed` (mesa excluída / jogador removido; a conexão sai da sala) e `presence` (`userIds`);
    - o CORS do Socket.IO vem do `AppConfigService` via `CorsIoAdapter`.
  - **Frontend:**
    - `BattleGrid`: arrastar com pointer events (mouse e toque; `touch-none` só nas peças, o fundo continua rolando), tocar na peça e depois na casa, setas do teclado e Esc;
    - destaque da casa de destino (vermelho se ocupada);
    - movimento otimista com rollback e eco ignorado (`pendingMoves`);
    - zoom salvo no `localStorage`; indicador "Ao vivo" e bolinha de presença nos membros;
    - campos de colunas e linhas no "Editar mesa".
- **Por quê:** Fase 4b do ROADMAP. **Decisão:** os comandos continuam na API REST (mesmos DTOs, guards e testes); o WebSocket só **avisa**. Assim a autorização fica num lugar só, e um cliente que perde a conexão se recupera recarregando a mesa.
- **Impacto:**
  - **2 migrations** (colunas com padrão, tabela nova e uma inserção de dados). No Docker: `docker compose up -d --build -V backend frontend` (dependências novas).
  - **Produção:** o host do backend precisa aceitar WebSocket (o Socket.IO cai para *long-polling* se não aceitar). Entra na D2.
  - Testes:
    - backend: 67 unitários (+14) e 84 e2e (+15, 4 deles com Socket.IO real);
    - frontend: 105 (+9).
  - Conferido no navegador com duas contas ao mesmo tempo (1440px escuro + 390px claro): a jogadora arrasta e o Mestre vê; o Mestre move por toque e por seta e a jogadora vê; a jogadora não move a peça do Mestre.
  - Dois bugs achados nesse teste e corrigidos: a URL de mover a peça e o `padding` em porcentagem da peça (relativo à largura da grade).

### feat: Mesas — fase 4a (membros, convite e personagem)  (branch `feat/fase-4a-mesas`)
- **Onde:**
  - `backend/prisma/schema.prisma` + migration `20261204180239_mesas`
  - `backend/src/modules/tables/` (module, controller, service, `dto/`, `domain/invite-code.ts`, `domain/table-policy.ts` + specs); `app.module.ts`
  - `backend/test/tables.e2e-spec.ts`; `test/helpers.ts` (`clearDatabase` limpa as mesas)
  - `frontend/src/{api/tables.api.ts, types/table.types.ts, domain/table.ts}` + `tests/domain/table.test.ts`
  - `frontend/src/views/tables/{TableListView,TableView,TableJoinView}.vue`, `components/table/TableFormModal.vue`, `router/index.ts`, `layouts/AppLayout.vue`
  - Pequenos: `AppIcon` (copy, refresh, crown, log-in), `CharacterAvatar` (tamanho `sm`), `BaseTextarea` (prop `maxlength`), `main.css` (`.battle-grid`, `--grid-line`)
- **O quê:**
  - **Banco:** `enum TableRole { MESTRE JOGADOR }`; `GameTable` (nome ≤80, descrição ≤500, `inviteCode` único); `TableMember` (`@@unique([tableId, userId])`; cascata ao apagar mesa/usuário; `characterId` com `SetNull` ao apagar o personagem).
  - **API** (todas autenticadas):
    - `GET/POST /tables`, `POST /tables/join`, `GET/PATCH/DELETE /tables/:id`;
    - `PUT /tables/:id/character` (`{ characterId | null }`, só personagem próprio);
    - `POST /tables/:id/leave` (o Mestre recebe 400), `DELETE /tables/:id/members/:userId`, `POST /tables/:id/invite-code`.
  - **Regras:**
    - quem não é membro recebe **404** (não revela a mesa);
    - ações de gestão para jogador → **403** "Só o Mestre pode fazer isso";
    - `inviteCode` só vem no detalhe para o Mestre;
    - código de 8 caracteres de um alfabeto sem 0/O/1/I/L (`crypto.randomInt`), com nova tentativa em colisão (P2002).
    - `join` é idempotente e não rebaixa o Mestre.
  - **Frontend:**
    - lista de mesas (cards com papel, membros e personagem);
    - modais "Criar mesa" e "Entrar com código" (aceita o código ou o link inteiro, `parseInviteInput`);
    - tela da mesa: área do tabuleiro provisória com os personagens como medalhões, e painéis "Seu personagem" (select), "Convite" (código formatado `XXXX-XXXX`, copiar link com fallback `prompt`, novo código) e "Membros" (remover, só para o Mestre);
    - `/join/:code` entra e redireciona (sem login, o guard manda para `/login?redirect=`).
    - Menu "Mesas" deixa de ser "Em breve".
- **Por quê:** é a Fase 4 do ROADMAP. A base de membros e papéis precisa existir antes do tabuleiro em tempo real (4b), que vai autorizar pelo `TableMember`.
- **Impacto:**
  - **Migration nova** (só cria tabelas). No Docker: `docker compose up -d --build -V backend` (o Prisma Client é gerado no build).
  - Backend: 53 testes unitários e 69 e2e (+18 da Mesa).
  - Frontend: 96 testes (+11).
  - Limitação conhecida: o `?redirect=` se perde no cadastro e no login com Google.
  - Conferido no navegador: criar → copiar convite → outra conta entra pelo link (passando pelo login) → escolher personagem (remover jogador e sair: cobertos pelos e2e). Em 1440px, 1280px e 390px, nos dois temas.

### fix: cards da lista sem espaço vazio (recursos na listagem)  (branch `fix/cards-lista-espaco`)
- **Onde:**
  - `backend/src/modules/characters/{character.mapper,characters.service}.ts` (+ specs e e2e)
  - `frontend/src/types/character.types.ts`
  - `components/character/CharacterCard.vue`, `views/characters/CharacterListView.vue`
- **O quê:**
  - **API:** `GET /characters` passa a trazer `status` (vida, centelha, brasa, alma, iniciativa, movimento) em cada item, via `SUMMARY_INCLUDE`. É um campo **novo**: nada existente mudou.
  - **Card:**
    - selo de Grau à direita do cabeçalho;
    - faixa de recursos de largura total (Vida/Centelha/Brasa; Iniciativa e Movimento a partir de `sm`);
    - trecho da história com até 4 linhas, ocupando o espaço restante.
  - **Grade:** no `xl` ela estica até a altura da janela (`min-h` de 100dvh menos o padding, `flex-1` + `grid-rows-2` quando há mais de 3 cards). No celular, a altura continua natural.
- **Por quê:** o autor marcou o espaço vazio dentro dos cards e abaixo da grade.
- **Impacto:**
  - Backend: 48 testes unitários (+2) e 51 e2e.
  - Frontend: 85 testes.
  - Conferido em 1616px e 360px.

### feat: exportar/importar personagem (.json) + lista em tela cheia  (branch `feat/exportar-importar-personagem`)
- **Onde:**
  - `frontend/src/domain/character-transfer.ts` (novo), `composables/useCharacterImport.ts` (novo), `utils/download.ts` (novo)
  - `composables/useCharacterForm.ts`, `utils/markdown.ts` (`markdownExcerpt`)
  - `views/characters/{CharacterListView,CharacterDetailsView,CharacterEditView}.vue`
  - `components/character/{CharacterCard,CharacterAvatar}.vue`, `layouts/AppLayout.vue`
- **O quê:**
  - **Formato `rpgmaker.character` v1.**
    - É portátil: não leva ids nem foto.
    - A classe vai pelo arquétipo e pelo nome; as perícias com pontos, pelo nome; as habilidades do personagem completas.
    - A `spark` vai só como informação, porque o servidor recalcula.
  - **Exportar:** botão na ficha. O arquivo se chama `iris-vex.rpgmaker.json` (sem acentos).
  - **Importar:** botão na lista.
    - `readCharacterFile` limita o arquivo a 512 KB e chama `parseCharacterFile`, que valida e normaliza: campo inválido vira o padrão; formato errado, versão mais nova ou personagem sem nome são recusados.
    - O arquivo fica pendente em memória e a tela abre em `/characters/new`. O `useCharacterForm.load()` consome o pendente uma única vez e preenche o formulário via `fromCharacterFile`, que acha a classe e as perícias no catálogo local.
    - Nada é salvo sem o jogador clicar em Criar. A tela mostra o aviso "Importar personagem" e lista os itens não encontrados.
  - **Lista:**
    - `AppLayout wide` passa a usar toda a largura do tabuleiro;
    - grade de 1, 2 ou 3 colunas (xl);
    - cards maiores, com avatar `card`, badge do foco e trecho da história (`markdownExcerpt`, que tira títulos e marcação);
    - sidebar com `h-dvh`.
- **Por quê:** pedido do autor (backup e troca de personagens entre contas; lista ocupando a tela). A importação passa pelo formulário para reaproveitar a validação e não criar nada às cegas.
- **Impacto:**
  - Sem mudança de API (usa as rotas de criação existentes).
  - Testes: 85 no frontend (+18: `character-transfer`, importação no `useCharacterForm`, `markdownExcerpt`).
  - Fluxo real validado: exportar → importar → salvar, com as perícias e a Centelha corretas.

### feat: Fase 3d — layout de mesa de jogo (menu lateral, tabuleiro, contraste)  (branch `feat/fase-3d-layout-lateral`)
- **Onde:**
  - `frontend/src/layouts/AppLayout.vue` (reescrito), `layouts/AuthLayout.vue`
  - `frontend/src/assets/main.css`, `frontend/index.html`, `frontend/package.json`
  - `components/ui/{AppWordmark,AppIcon}.vue`, `components/character/ResourceStat.vue`
  - `views/characters/CharacterEditView.vue`, `stores/theme.store.ts`
  - `backend/src/modules/mail/mail-templates.ts` (+ spec)
- **O quê:**
  - **Menu lateral** (`aside`, w-64, sticky) com o conteúdo à direita.
    - Itens: Personagens, **Mesas (Em breve, sem link)**, Configurações; no rodapé, nome, tema e sair.
    - No celular (< md) vira uma gaveta: barra superior de madeira com ☰, fundo escurecido, e fecha com Esc, ao navegar ou no X.
    - A barra de salvar da edição ganhou `md:left-64`.
  - **Superfícies:**
    - `.wood`: veios gerados por `feTurbulence` em SVG inline, sem imagem para baixar; tokens `--wood-*` / `text-wood-fg`.
    - `.board`: grade de 32px no fundo do conteúdo e das telas de entrada.
    - `.frame`: virou um painel simples; a borda dupla saiu.
    - A textura de papel e a vinheta saíram.
  - **Paleta neutra:**
    - claro: cinza `#eceef0` / branco; escuro: grafite `#16181b` / `#202327`;
    - destaque em latão dessaturado (`#c9b48a` / `#c2ae86`);
    - recursos e arquétipos ainda mais suaves.
  - **Contraste:**
    - `fg-muted` e `fg-faint` agora passam de 6:1 nos dois temas (antes `faint` ficava perto de 4:1);
    - `ResourceStat` sem fundo translúcido.
  - **Fonte do texto:** Source Sans 3 no lugar da Alegreya (olho maior, melhor em tamanhos pequenos). Os tamanhos de texto voltaram ao padrão do Tailwind.
  - `theme-color` acompanha a madeira da barra superior.
  - **E-mails:** mesma paleta, com faixa de madeira no topo, cartão branco e fonte sem serifa de sistema.
- **Por quê:** o autor não gostou do marrom geral e achou o texto de baixa opacidade difícil de ler. Pediu menu lateral (a Mesa vai entrar nele) e um estilo de madeira e tabuleiro.
- **Impacto:**
  - Sem mudança de API.
  - Troca de dependência de fonte: no Docker, rode `up -d --build -V frontend`.
  - Testes: frontend 67 e backend 46 passando.
  - Conferido em 1280px e 360px, nos dois temas, mais o e-mail no Mailpit.

### feat(mail): e-mails na paleta medieval  (branch `feat/emails-paleta-medieval`)
- **Onde:** `backend/src/modules/mail/mail-templates.ts` (+ spec)
- **O quê:**
  - O layout dos e-mails trocou o slate escuro com âmbar pela paleta do app no tema claro: papel `#efe6d3`/`#fbf7ee`, tinta sépia e ouro envelhecido (`#b8924f` no botão, `#87621f` no texto).
  - Ganhou moldura dupla de manuscrito (tabela aninhada), ornamento ◆ sob o logo e títulos em caixa alta espaçada.
  - Serifas de sistema (Georgia/Palatino; Trajan nos títulos, quando existir). `color-scheme: light`.
  - A paleta agora é exportada (`EMAIL_COLORS`), com um teste que garante que o âmbar antigo não volta.
- **Por quê:**
  - Manter os e-mails com a mesma identidade do app depois da Fase 3c.
  - Sem fontes web de propósito: carregar Cinzel/Alegreya do Google avisaria o Google a cada e-mail aberto, e o Gmail as ignora.
- **Impacto:**
  - Só visual; assunto, textos e links continuam iguais.
  - 46 testes unitários no backend (+1).
  - Conferido no Mailpit em 700px e 360px.

### feat: Fase 3c — visual medieval suave, 6 por página e celular  (branch `feat/fase-3c-visual-medieval`)
- **Onde:**
  - `frontend/src/assets/main.css`, `frontend/index.html`, `frontend/package.json`
  - `components/ui/` (BaseButton, BaseCard, BaseModal, BaseTabs, SectionTitle, AppWordmark, AppToast, field-classes; novo `OrnamentDivider`)
  - `layouts/*`, `components/character/{CharacterCard,CharacterAvatar,ResourceStat}.vue`, `form/FormProficiencies.vue`
  - `views/characters/{CharacterListView,CharacterDetailsView,CharacterEditView}.vue`
  - `stores/theme.store.ts`, `api/characters.api.ts`
  - `.github/workflows/ci.yml`
- **O quê:**
  - **Paleta nova, dessaturada.**
    - Tema claro: pergaminho (`#f3ebdc` / tinta sépia).
    - Tema escuro: couro à luz de velas (`#16120e` / texto cor de pergaminho).
    - O destaque passou do âmbar saturado `#f59e0b` para um ouro envelhecido (`#b8924f`).
    - Recursos e arquétipos foram suavizados nos dois temas.
  - **Fontes:**
    - Alegreya no texto (`font-sans`), com os tamanhos `xs`/`sm`/`base` um pouco maiores porque ela tem olho pequeno;
    - Cinzel em títulos, botões e abas;
    - Cinzel Decorative no logotipo;
    - `lining-nums` para os números da ficha ficarem alinhados.
  - **Ornamentos:**
    - textura leve de papel com vinheta no fundo da página (SVG inline);
    - classe `.frame` (borda dupla de manuscrito) em cards, modais e toasts;
    - `SectionTitle` com losango e filete; `OrnamentDivider` na tela de entrada;
    - retrato em medalhão com o aro na cor do arquétipo;
    - capitular no primeiro parágrafo da história;
    - cantos `rounded-md`.
  - **Lista:** 6 personagens por página (antes 5), em grade de 1, 2 ou 3 colunas. O card "Criar novo" saiu da grade, porque o botão "Novo" do topo já cumpre esse papel. O layout aceita `wide` (max-w-5xl).
  - **Celular:**
    - campos com 17px no celular (abaixo de 16px o iOS dá zoom ao focar);
    - barra de salvar com rótulo curto ("Salvar"/"Criar") e `safe-area-inset-bottom`, com `viewport-fit=cover`;
    - as abas rolam até a aba ativa, inclusive ao abrir com `?tab=`;
    - os rótulos dos recursos cabem em 360px;
    - o modal usa `90dvh`;
    - `<meta name="theme-color">` acompanha o tema escolhido.
  - **CI:** passa a rodar também em push na `develop`.
- **Por quê:** o autor achou as cores fortes demais e pediu um estilo que lembre o medieval. Também pediu 6 personagens por página e atenção ao celular, porque há jogadores sem PC.
- **Impacto:**
  - Sem mudança de API.
  - Duas dependências novas de fonte, servidas localmente: no Docker, rode `up -d --build -V frontend`.
  - Testes: 67 (+3 da store de tema; a store de personagens foi ajustada para 6 por página).
  - Conferido em 360px e no desktop, nos dois temas.

### infra: branch `develop`
- **O quê:**
  - A `develop` foi recriada com o mesmo conteúdo da `main`. Foi um revert do commit `bab0fb1`, o início do protótipo da Mesa, que continua preservado em `feat/table-rpg-sessions`.
  - A cadeia de PRs (#7 em diante) agora aponta para a `develop`.
- **Por quê:** juntar as fases sem publicar, porque a Vercel publica a partir da `main`.

### refactor: Fase 3b — ficha do personagem (detalhes e edição)  (branch `refactor/fase-3b-ficha`)
- **Onde:**
  - `frontend/src/domain/character-form.ts` (novo), `composables/useCharacterForm.ts` (novo)
  - `components/character/form/*` (novos): FormGeneral, FormAttributes, FormProficiencies, FormSkills, FormHistory, PhotoPicker
  - `components/character/{SkillCard,CharacterAvatar,ResourceStat}.vue` (novos)
  - `components/character/tabs/*`, `SkillModal.vue`, `ClassDetailModal.vue`
  - `views/characters/CharacterDetailsView.vue`, `CharacterEditView.vue`
  - `assets/main.css`, `App.vue`, `AppToast.vue`
  - `docker-compose.override.yml`
- **O quê:**
  - **`CharacterEditView` caiu de ~600 para ~180 linhas.**
    - As regras (valores padrão, carregar de um personagem, validação com os mesmos limites do backend, payload, plano de habilidades) estão em `domain/character-form.ts`, como funções puras.
    - O estado e as chamadas à API estão em `useCharacterForm`.
    - Cada aba virou um componente com `defineModel`.
  - **Validação antes de enviar:** com nome, raça ou classe faltando, nada é enviado. Os campos ficam marcados, a aba "Dados gerais" ganha um marcador e a mensagem aparece na barra de ações. Antes, o formulário era enviado e o backend recusava.
  - **Edição:**
    - barra de ações fixa (salvar à mão em qualquer aba);
    - "Atributos" e "Status" numa aba só, com os atributos da Centelha destacados;
    - total de pontos de perícia e destaque acima do recomendado (18);
    - prévia do Markdown da história, com o mesmo renderizador sanitizado da ficha;
    - `?tab=skills` / `?tab=history` abre direto na aba, usado pelos atalhos da ficha.
  - **Detalhes:**
    - cabeçalho com foto ou inicial, a cor do arquétipo e o foco;
    - os 6 recursos com cor própria, e a Centelha mostrando a fórmula;
    - a aba de perícias mostra só as perícias com pontos;
    - atributos em barras (escala visual 20) com os da Centelha destacados.
  - `SkillCard` é usado na ficha, na edição e no modal da classe. Os modais passaram para o `BaseModal`.
  - **Removidos:** `NavTabs` (ref exposto, frágil; agora é `BaseTabs` com v-model), `NumberField`, as cópias de `categoryLabel` e `skillTypeLabel/Style`, e as vars CSS de compatibilidade (`--bg-surface`…). Não sobrou nenhuma classe `slate-*`/`amber-*` fixa no app.
  - **Correções:**
    - listas da história sem marcadores (o reset do Tailwind removia);
    - `RouterView` com `key` na rota: ir de "editar" para "novo" reaproveitava o estado do formulário;
    - toasts foram para o topo, porque cobriam o botão de salvar.
  - **Isolamento do ambiente de teste:** o override zera `RESEND_API_KEY` e `SUPABASE_*`. Com as chaves de produção no `.env`, o teste enviaria e-mails reais e gravaria fotos no bucket real; os caminhos `characters/<usuário>/<personagem>` do banco local colidem com os de produção.
- **Por quê:** a tela de edição concentrava tudo e não tinha testes. A ficha ainda usava as cores fixas que quebravam o tema claro.
- **Impacto:**
  - Sem mudança de API.
  - Testes: 64 no frontend (+24: `character-form`, `useCharacterForm`, `SkillModal`, `SkillCard`, `FormHistory`, `TabProficiencies`).
  - Fluxo completo validado no navegador contra o backend do ambiente de teste: criar com foto, habilidade e perícias, depois conferir a ficha.

### refactor: Fase 3a — design system, temas e telas de conta  (branch `refactor/fase-3a-design-system`)
- **Onde:**
  - `frontend/src/assets/main.css` (tokens)
  - `frontend/src/components/ui/*` (componentes base novos)
  - `frontend/src/domain/labels.ts`
  - `frontend/src/layouts/*`
  - `views/auth/*`, `views/settings/AccountSettingsView.vue`
  - `views/characters/CharacterListView.vue`, `components/character/CharacterCard.vue`
  - `stores/character.store.ts`
  - Guia novo: [FRONTEND.md](./FRONTEND.md)
- **O quê:**
  - **Design tokens** para os dois temas (CSS vars → `@theme inline` do Tailwind v4): `bg-surface`, `text-fg`, `border-line`, `text-accent`… mais cores para os recursos do jogo (Vida, Centelha, Brasa, Alma) e para cada arquétipo.
  - **Componentes base:** `BaseButton`, `BaseInput`, `BaseTextarea`, `BaseSelect`, `BaseModal` (Esc, clique fora, `aria-modal`, bottom sheet no celular), `BaseTabs` (v-model e setas do teclado), `BaseCard`, `BaseBadge`, `BaseAlert`, `StateMessage`, `AppIcon`, `ThemeToggle`, `AppWordmark`.
  - **`domain/labels.ts`:** categorias de perícia em ordem, `groupByCategory`, tipos de habilidade, arquétipos, atributos e `gradeLabel`. É a fonte única para os mapas que estavam repetidos em 3 arquivos (as telas da ficha migram na 3b).
  - **Layouts:** barra superior fixa com links, alternância de tema e sair; tela de login com marca em Cinzel (fonte servida localmente).
  - **Telas migradas:** login, cadastro, esqueci a senha, nova senha, confirmação de e-mail, configurações, lista de personagens e card (com foto ou inicial, cor do arquétipo, "Grau").
  - Exclusão agora usa `BaseModal`. Depois de excluir, a lista recarrega a página atual sem piscar, então o total e a grade ficam corretos.
  - Removido `api/axios.api.ts` (cópia morta). O tamanho de página 5 virou a constante `CHARACTERS_PER_PAGE` (5 + o card "criar" = grade par).
- **Por quê:**
  - O tema claro quebrava porque as telas misturavam classes fixas `bg-slate-*` com CSS vars. Com tokens semânticos, cada componente funciona nos dois temas por construção.
  - Os componentes base eliminam as mesmas 3–4 linhas de classes repetidas em cada input e botão.
- **Impacto:**
  - Sem mudança de API.
  - Nova dependência: `@fontsource/cinzel`. No Docker, rode `docker compose up -d --build -V frontend` para reinstalar as dependências.
  - As vars antigas (`--bg-surface`…) continuam como apelidos até a 3b migrar a ficha.
  - Testes: 40 no frontend (+18: componentes base, labels, store de personagens).

### infra: ambiente de teste local com Docker  (branch `infra/ambiente-dev`)
- **Onde:**
  - `docker-compose.override.yml`, `.env.example`
  - `backend/prisma/seed-demo.js` + `seed.js`
  - `backend/src/modules/mail/mail.service.ts`, `backend/src/modules/storage/storage.service.ts`
  - `backend/src/app.setup.ts`, `backend/src/config/app-config.service.ts`
  - `backend/test/helpers.ts`, `backend/test/characters.e2e-spec.ts`
- **O quê:**
  - `docker compose up` sobe um ambiente de teste completo sem configurar nada: o `.env.example` agora vem com valores locais.
  - **Mailpit** (http://localhost:8025): o `MailService` ganhou um canal SMTP (nodemailer), usado quando não há `RESEND_API_KEY` e `SMTP_HOST` está definido. A ordem de escolha é Resend → SMTP → log.
  - **Fotos em disco:** sem Supabase, o `StorageService` salva em `UPLOAD_DIR` (padrão `uploads`). A API serve essa pasta em `/uploads` com `X-Content-Type-Options: nosniff`. A URL é montada com `PUBLIC_API_URL`.
  - **Seed de demonstração** (`SEED_DEMO=true`, só no override): cria o usuário verificado `teste@rpgmaker.local` / `teste123` com 3 personagens (um por arquétipo). A Centelha segue a mesma regra do `SparkCalculator`. O seed é idempotente.
- **Por quê:** o autor precisa validar cada passo da refatoração localmente antes de publicar, com e-mails e fotos funcionando, sem depender do Resend e do Supabase de produção.
- **Impacto:**
  - Novas variáveis opcionais: `SMTP_HOST`, `SMTP_PORT`, `UPLOAD_DIR`, `PUBLIC_API_URL`, `SEED_DEMO`. Produção (com Resend e Supabase) não muda.
  - Nova dependência: `nodemailer`.
  - O e2e "503 sem storage" virou "salva em disco e serve em /uploads".
  - Testes: 45 unitários (+6: `mail.service.spec`, `storage.service.spec`) e 51 e2e.

### feat: novo visual dos e-mails  (branch `feat/emails-visual`)
- **Onde:** `backend/src/modules/mail/mail-templates.ts` e `mail-templates.spec.ts`.
- **O quê:**
  - Nova função `renderEmail(layout)`, um layout único para os três e-mails transacionais (confirmação, reenvio e redefinição de senha).
  - A identidade é a mesma da tela de login: marca "RPG MAKER" em amber com o lema "Forje sua lenda", fundo slate escuro, card com borda superior amber e botão amber.
  - Todo e-mail tem: texto de prévia da caixa de entrada (preheader), botão principal, link copiável de fallback e rodapé explicando por que a pessoa recebeu a mensagem.
  - Assuntos padronizados ("… - RPG Maker"). As versões em texto puro ficaram mais completas.
- **Por quê:** os e-mails eram HTML cru (um parágrafo com um link), sem identidade visual, e podiam parecer suspeitos. O layout é feito com tabelas e estilos inline porque é o que Gmail, Outlook e Apple Mail renderizam de forma consistente (e-mail não aceita CSS externo nem variáveis).
- **Impacto:**
  - Sem mudança de API, env ou banco.
  - Título, prévia, rótulo e URL do botão são escapados dentro de `renderEmail`. Os parágrafos já chegam escapados (o nome do usuário continua passando por `escapeHtml`).
  - Testes: de 3 para 7 casos em `mail-templates.spec.ts` (39 unitários no total).

### Fase 2 — backend reescrito em NestJS + TypeScript  (branch `refactor/fase-2-nestjs`)

#### refactor: Express (JS) → NestJS 11 (TS), mesmo contrato HTTP
- **Onde:** `backend/src/` inteiro (antigo `app.js`, `routes/`, `lib/`, `middlewares/`, `auth/`, `services/` removidos). Arquitetura descrita em [BACKEND.md](./BACKEND.md).
- **O quê:** módulos `auth`, `users`, `characters`, `classes`, `proficiencies`, `mail`, `storage`, cada um com controller → service (→ domain/mapper). Configuração tipada (`AppConfigService`) com validação das variáveis obrigatórias ao subir.
- **Por quê:** organização orientada a objetos com injeção de dependência, preparando a Mesa (Fase 4: guards de papel e gateways WebSocket).
- **Versões:** NestJS **11** (não o 12) porque o 12 é só ESM, e Jest + ESM + Prisma 6 (CJS) ainda é instável. TypeScript **5.9** (igual ao frontend; o `ts-jest` não suporta TS 7). Prisma continua **6.19**, então não há migration nova nem mudança no banco.
- **Impacto:** é preciso **compilar** (`npm run build`). `server.js` virou um atalho para `dist/main.js`. Veja "Deploy" abaixo.

#### feat: Centelha calculada no servidor
- **Onde:** `characters/domain/spark-calculator.ts`, `character.mapper.ts`; frontend `utils/spark.ts` e `CharacterEditView.vue`.
- **O quê:** `spark = floor((ATRIBUTO_DO_ARQUÉTIPO + POD) / 2)` em toda criação/edição. O valor enviado pelo cliente é ignorado (descartado pelo `whitelist`). Na tela de edição, o campo virou uma prévia somente leitura.
- **Impacto:** personagens existentes mantêm o valor antigo até serem salvos de novo (não há migration de dados).

#### security / fix: mudanças de comportamento intencionais
| Antes | Agora | Por quê |
|---|---|---|
| Login: "Usuário não encontrado" (401) vs "Senha inválida" (401); a verificação de e-mail era checada **antes** da senha | Sempre `401 "E-mail ou senha inválidos."`; o 403 `EMAIL_NOT_VERIFIED` só aparece com a senha correta | Impedia descobrir quais e-mails têm conta |
| Nome do usuário entrava cru no HTML do e-mail | Escapado (`escapeHtml`) | Injeção de HTML no e-mail |
| Cadastro e redefinição aceitavam qualquer senha | Mínimo de 6 caracteres (como já era na troca de senha) e máximo de 72 (limite do bcrypt) | Consistência / bcrypt ignora acima de 72 bytes |
| Create/update de personagem + perícias em operações separadas | Uma operação aninhada (create) / `$transaction` (update) | Ficha salva pela metade em caso de erro |
| Perícia ou classe inexistente → 500 | 400 "Perícia inválida" / "Classe inválida" | Erro do cliente, não do servidor |
| `GET /classes/:id` inexistente → 200 `null` | 404 "Classe não encontrada" | |
| `PUT` não conseguia **apagar** personalidade/ocupação | Texto omitido/vazio vira `null` | Bug: o campo voltava ao valor antigo |
| `PUT /skills/:id` zerava custos não enviados | Atualização parcial (só os campos enviados) | |
| `GET /characters?limit=` sem teto | Máximo 50 | Evita consultas gigantes |
| `verify-email` respondia texto puro | `{ message }` (JSON) | Padrão da API; o frontend só usa o status |
| Domínio do cookie fixo no código | `COOKIE_DOMAIN` (opcional; sem ela mantém `.rpgmaker.net.br` em produção) | Necessário para on-premise / outros domínios |
| Foto com mesma URL após troca (cache) | URL com `?v=<timestamp>` | O navegador mostrava a foto antiga |
| Falha do Google redirecionava para `/login` **do backend** | `${FRONTEND_URL}/login` | Rota inexistente no backend |
| Swagger vazio (sem anotações) | Gerado a partir dos controllers/DTOs (21 rotas) em `/docs` | |
| Listagem sem foto | Inclui `photoUrl` (campo novo, aditivo) | Permite mostrar a foto no card no redesign |

#### test
- **Unitários (35, sem banco):** `SparkCalculator`, `CharacterMapper`, `AuthService` (regras do login/cadastro com mocks), `HttpExceptionFilter`, pipe de validação (prioridade de mensagens, aninhados, whitelist), `ParseIdPipe`, templates de e-mail (escape).
- **Integração (51, Postgres real, app completo):** todos os testes antigos portados + classes, perícias, usuário (nome/senha), validações, IDOR, upload (sem arquivo, formato inválido, storage não configurado), Google não configurado.
- **Smoke test** do servidor compilado: cadastro → verificação (link do log) → login → classes → criar personagem (Centelha 14 com INT 17/POD 12) → listagem → 401 sem cookie.
- Frontend: +5 testes (`utils/spark.ts`), total 22.

#### infra
- `backend/Dockerfile`: multi-stage (`deps` → `dev` com hot reload / `build` → `prod` só com dependências de runtime). `docker-compose.yaml` usa `target: prod` e o override usa `target: dev` com volume.
- `backend/.dockerignore` reescrito (a linha antiga tinha comentário inline, que o Docker não suporta).
- **CI (GitHub Actions)** `.github/workflows/ci.yml`: backend (type-check, build, unitários, e2e com Postgres 16), frontend (type-check, testes, build) e build das imagens Docker, em todo PR.

#### Deploy ⚠️
O host de produção precisa **compilar** antes de iniciar:
- **Build:** `npm ci && npx prisma generate && npm run build`
- **Start:** `npm run start:prod` (migrations + seed + servidor) ou `npm start`

Se o host roda `node server.js`, ele continua funcionando **desde que** o build tenha sido executado.

### Fase 1 — correções de segurança e bugs  (branch `fix/fase-1-seguranca`)

#### security: IDOR nas habilidades do personagem
- **Onde:** `backend/src/routes/characters.routes.js`: nova função `findCharacterSkill()`, usada em `PUT` e `DELETE /characters/:characterId/skills/:skillId`.
- **O quê:** além de conferir que o personagem é do usuário, a rota agora confere que a skill **pertence àquele personagem** (`findFirst({ id: skillId, characterId })`). Responde 404 se não pertencer e 400 se o id for inválido. `verifyOwnership()` também passou a validar `NaN`.
- **Por quê:** antes bastava ser dono de *qualquer* personagem para editar/apagar skills de outros usuários trocando o `skillId` na URL.
- **Impacto:** nenhum para o frontend. Testes: 4 novos em `character.test.js`.

#### security: XSS na História do personagem
- **Onde:** novo `frontend/src/utils/markdown.ts` (`renderMarkdown()`); `TabHistory.vue` passa a usá-lo. Nova dependência: `dompurify`.
- **O quê:** o HTML gerado pelo `marked` é sanitizado com DOMPurify antes do `v-html`.
- **Por quê:** o `marked` mantém HTML cru. Um `<img onerror=…>` na história executava JavaScript para quem abrisse a ficha. Isso fica mais grave com a Mesa, onde o Mestre verá fichas de outros jogadores.
- **Impacto:** testes em `tests/utils/markdown.test.ts`. Eles rodam em **jsdom** (anotação `@vitest-environment jsdom`; `jsdom@^26` adicionado como devDependency; a v26 porque a v27+ exige Node 22 e o projeto ainda suporta Node 20) porque o happy-dom não é compatível com o DOMPurify e faz a sanitização falhar nos testes.

#### fix: `POST /auth/resend-verification` sem resposta
- **Onde:** `backend/src/routes/auth.routes.js`.
- **O quê:** o caminho de sucesso agora responde `200 { message }` com uma mensagem genérica.
- **Por quê:** a requisição ficava pendurada até dar timeout no navegador, e o botão "Reenviar confirmação" nunca dava retorno.

#### fix: validade do link de redefinição de senha
- **Onde:** `backend/src/routes/auth.routes.js`: constante `RESET_TOKEN_TTL_MINUTES = 30`, usada em `forgot-password` (geração + texto do email) e `reset-password`.
- **O quê:** o token vale 30 minutos (o que o email já dizia). A busca passou de `expires > agora + 1h` para `expires > agora`.
- **Por quê:** o token era gerado com 6h, a busca exigia uma folga de 1h (validade real de 5h) e o email dizia 30 min.

#### fix: foto enviada duas vezes ao salvar
- **Onde:** `frontend/src/views/characters/CharacterEditView.vue` (`handleSubmit`).
- **O quê:** removido o bloco duplicado de `photoUpload.upload()` na criação e na edição.

#### refactor: cliente Supabase sob demanda
- **Onde:** `backend/src/lib/supabase.js` agora exporta `getSupabase()`; a rota de foto chama a função dentro do `try`.
- **Por quê:** o cliente era criado ao carregar o módulo. Sem `SUPABASE_URL`, o servidor e os testes inteiros quebravam ao subir. Agora só a rota de foto falha (500 com log claro).

#### fix: pequenos bugs de UI
- `frontend/src/router/index.ts`: `'reset-password'` → `'/reset-password'` na lista de rotas liberadas para usuário logado (antes o usuário logado era redirecionado e não conseguia redefinir a senha).
- `CharacterListView.vue`: modal de exclusão sem fundo (classe inválida `-slate-800`); agora usa as CSS vars do tema.
- `CharacterEditView.vue`: o link "voltar" usava o texto `<<<<`, que quebrava o parser do ESLint (`vue/no-parsing-error`); trocado por `←` com `aria-label`.

#### test: suítes que já estavam quebradas
- `backend/src/tests/character.test.js`: `createTestClass()` não preenchia `archetype`/`sparkFormula` (obrigatórios desde os arquétipos v2), então **toda a suíte de personagens falhava**. Agora faz `upsert` pelo arquétipo `ASHEN`.
- `backend/src/tests/helpers/testUser.js`: `clearDatabase()` agora apaga `characterSkill` (evita erro de FK).
- `frontend/src/tests/components/CharacterCard.test.ts`: esperava o texto "Arquimago" (classe antiga); agora espera "Lumen".
- Novos testes de auth: reenvio de verificação, TTL de 30 min, token válido e token expirado.
- `backend/.gitignore`: `.env.test` passa a ser ignorado (já tinha sido commitado e removido antes).
- **Resultado:** backend 25/25 (antes: a suíte não rodava), frontend 17/17 (antes: 1 falha). Os testes novos foram rodados contra o código antigo e **falham lá** (3 em personagens, 3 em auth), o que confirma que cobrem os bugs.

### docs: documentação base e roadmap  (branch `docs/documentacao-e-roadmap`)
- **Onde:** `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `docs/dev/CHANGELOG.md`, `docs/dev/ROADMAP.md`
- **O quê:**
  - `CLAUDE.md`: contexto do domínio (glossário do sistema de jogo), arquitetura, convenções e levantamento de dívida técnica.
  - README: adicionadas as variáveis que faltavam (`DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), explicação do sistema de jogo, seção de fluxo de contribuição e links para a documentação.
  - Criados os changelogs (usuário e dev) e o roadmap da refatoração.
- **Por quê:** preparar a refatoração em fases com documentação e rastreabilidade desde o início.
- **Impacto:** nenhum no código.

### Decisões registradas
- **Fluxo de git:** branches por tarefa (`feat/`, `fix/`, `refactor/`, `docs/`, `infra/`) → PR para a `main`.
- **Centelha:** passará a ser calculada automaticamente por `floor((ATRIBUTO_DO_ARQUÉTIPO + POD) / 2)`. Os demais status continuam manuais.
- **Backend:** reescrita em **TypeScript + NestJS**, mantendo Prisma/PostgreSQL. Motivos: mesma linguagem do frontend (tipos compartilhados), reaproveita o schema e as migrations, permite migração incremental e já oferece guards (permissões) e gateways WebSocket (tempo real da Mesa).
- **Mesa = tabuleiro virtual** com tokens de personagens e monstros, chat e rolagens em tempo real.
- **Acesso dos jogadores só por link** (sem VPN no cliente). A hospedagem do banco e a mecânica de rolagem ainda serão definidas.

---

## Histórico anterior (reconstruído a partir dos commits de release)

| Versão | Data | Principais mudanças técnicas |
|---|---|---|
| 1.9.1 | 2026-08-28 | Upload de foto (multer + Supabase Storage, `photoUrl`); CRUD de `CharacterSkill`; ajustes de cookie `domain/secure` por ambiente; rewrite SPA na Vercel |
| 1.9.0 | 2026-07-16 | Ficha completa: arquétipos v2 (ASHEN/SHARD/LUMEN), proficiências, altura/peso, upgrade de skills com Brasa |
| 1.8.0 | 2026-05-03 | Documentação (README, Swagger) |
| 1.7.0 | 2026-04-27 | Docker/Compose, e-mail via Resend, Google OAuth |
| 1.6.0 | 2026-04-22 | Testes unitários (Jest + Supertest / Vitest) |
| 1.5.0 | 2026-04-19 | História em Markdown (`marked`) |
| 1.4.0 | 2026-04-19 | Modal de detalhes da classe |
| 1.3.0 | 2026-04-13 | Tema claro |
| 1.2.0 | 2026-04-12 | Tema escuro slate |
| 1.1.0 | 2026-04-11 | Melhorias de autenticação |
| 1.0.0 | 2026-04-04 | Primeira versão: auth + CRUD de personagens |
