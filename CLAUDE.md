# CLAUDE.md — RPG Maker

Guia de contexto para trabalhar neste repositório. Itens marcados **(a confirmar)** são interpretações ainda não validadas com o autor.

## 0. Regras de trabalho (definidas pelo autor)

- **Branches + PRs:** nunca commitar direto na `main` nem na `develop`. Branch por tarefa (`feat/`, `fix/`, `refactor/`, `docs/`, `infra/`, `test/`) e PR para a **`develop`**. A `main` é o que está publicado: ela só recebe a `develop` quando o autor decidir lançar (a Vercel publica a partir da `main`).
- **Em partes:** a refatoração segue as fases de [docs/dev/ROADMAP.md](docs/dev/ROADMAP.md). Cada PR deixa o app funcionando.
- **Produção no ar desde 2026-12-06** (o autor pediu para subir): ele continua validando cada passo no ambiente de teste local (Docker). Só atualize a produção quando ele pedir: na pasta `C:UsersManasipgmaker-prod`, `bash deploy/export.sh` (cópia de segurança) e depois `bash deploy/update.sh` (ou `BRANCH=… bash deploy/update.sh` enquanto os PRs não chegam à `main`).
- **Sempre falar com o autor em português (PT-BR):** respostas, explicações, perguntas e relatórios finais, sem exceção (o código continua com identificadores em inglês).
- **A cada ajuste, explicar ao autor onde foi alterado e por quê.**
- **Duas documentações, sempre atualizadas no mesmo PR:**
  - [CHANGELOG.md](CHANGELOG.md): para **usuários/jogadores**, linguagem simples, sem jargão técnico.
  - [docs/dev/CHANGELOG.md](docs/dev/CHANGELOG.md): **técnico**, no formato Onde / O quê / Por quê / Impacto.
- **Testes unitários** para toda regra de negócio criada ou movida.
- **README sempre atualizado (pedido do autor em 2026-12-05):** ele explica o que é o app, as funcionalidades e as tecnologias usadas. No mesmo PR, atualize o README sempre que mudar uma funcionalidade visível, uma tecnologia, um comando ou um grupo de rotas. Mantenha o modelo atual (seções e tom) e o tamanho enxuto: os detalhes técnicos ficam em `docs/dev/`.

## 1. O que é o projeto

Aplicação web fullstack para **criar e gerenciar fichas de personagem** de um **sistema de RPG de mesa autoral (homebrew)**. Não é uma ferramenta para fazer jogos digitais (apesar do nome "RPG Maker"). Cada usuário tem sua conta e seus personagens. Desde a Fase 4a existem **Mesas**: o criador é o Mestre e os jogadores entram por link de convite. A Mesa (Fase 4c) ocupa a tela inteira: um tabuleiro infinito onde cada um coloca quantos personagens quiser, o Mestre coloca criaturas, todos desenham, e tudo aparece para todos em tempo real.

**Direção (confirmada em 2026-12-04):** hoje o app atende **uma mesa específica**. Os próximos passos são:
- Criar a **Mesa**: um **tabuleiro virtual** com tokens de personagens e monstros, para sessões dinâmicas. Tem papéis (Mestre com permissão total; cada jogador com seu personagem) e chat.
- Ao tocar num atributo ou perícia, o app faz um **teste** (1d20 contra a tabela do sistema) e o resultado cai no chat (4d + 4f, `systems/domain/test-rules.ts`).
- Aba de **Sistemas de RPG** (Fase 6a, feita): o oficial RPG Maker + os criados pelos usuários (privados ou públicos), escolhido ao criar a mesa. Cada sistema tem livro de regras, regra de teste e rolagens rápidas. Cada ficha é de um sistema e a mesa só aceita as do sistema dela. O sistema pode ter **campos próprios** na ficha (Atributo, Perícia, Recurso, Número, Texto), que se somam à ficha base do RPG Maker.
- **Bestiário** (Fase 4h, feito): criaturas salvas do Mestre, colocadas pela aba Peças. Os **NPCs** têm menu próprio (decisão de 2026-12-12): só do Mestre, com a ficha de NPC do PDF, colocados também pela aba Peças. Os **conteúdos** e o **registro da aventura** (painel Campanha) também estão feitos: o Mestre revela textos e imagens para todos ou para jogadores escolhidos, e todos escrevem o diário da mesa.
- **Combate no tabuleiro** (Fase 4i, pedido em 2026-12-05, 6 PRs; ver ROADMAP): escudo, dano/cura e efeitos, morte (o Mestre decide; vale só para a peça; `TableToken.dead`) tamanho das peças (`TableToken.size`, 1 a 5 casas, também pela alça do canto) e cópias de qualquer peça (`TableToken.clone` = cópia de personagem) feitos; a régua e o Ctrl+Z dos desenhos também; a fila de iniciativa e as rodadas também (`TableCombat`, uma batalha por cena; iniciativa por teste de DES, a ordem sai sozinha quando todos com a mesa aberta rolarem (decisão de 2026-12-12; `tables/domain/initiative-roll.ts`); efeitos com `perTurn`/`turns` agem no início do turno do alvo; `tables/domain/initiative.ts`); o pincel redondo da névoa (`FogBrush`) e o raio de visão das peças (`TableToken.vision`, só o Mestre define) também; as paredes com linha de visão e a penumbra também (`TableScene.walls`, `TableSceneMemory`; `tables/domain/walls.ts`, `explored.ts`, `frontend/src/domain/vision.ts`, `composables/useFogVision.ts`). O pacote 4i está completo.
- **Imagem de fundo no tabuleiro** (Fase 4g, feita): o Mestre põe um mapa por baixo da grade e o ajusta com a ferramenta "Mapa"; a grade pode ser escondida.
- Fazer um redesign com tema claro e escuro (feito; há também o tema **roxo**, estilo Drácula, e os temas **madeira** e **madeira-clara**, com o app todo em madeira, mantidos pelo autor em 2026-12-06).
- Reescrever o backend em **TypeScript + NestJS** (decidido), mantendo o Prisma e migrando módulo a módulo.
- Hospedagem: os jogadores acessam **só por link**, sem VPN. Decidido (2026-12-05): **tudo numa máquina só**: primeiro o PC do autor (Cloudflare Tunnel), depois uma nuvem (ver Produção).
- **Mundos** (Fase 6c, pedido em 2026-12-06): o cenário de uma ou mais campanhas, com livro do mundo; mesas, fichas e criaturas podem ser de um mundo. Depois, **fichas montadas pela tela** (Fase 6b: tipos de campo novos, seções e prévia, fórmulas, listas; ver ROADMAP).
- **Sem usuário Admin** (decidido em 2026-12-06): cada um cuida do que é seu.

- Produção: domínio `rpgmaker.net.br` (cookie com `domain: .rpgmaker.net.br`). **Hoje** (no ar desde 2026-12-06): `docker-compose.prod.yml` numa máquina só, o PC do autor (Docker Desktop, pasta `C:UsersManasipgmaker-prod`, separada da de desenvolvimento), com o Cloudflare Tunnel; depois, uma nuvem. A Vercel e o Supabase antigos não atendem mais o domínio. Entrada por `COMPOSE_PROFILES`: `tunnel` (Cloudflare Tunnel, sem portas) ou `caddy` (HTTPS na 80/443). Site em `DOMAIN`, API/WebSocket em `api.DOMAIN`; Postgres sem porta exposta; fotos em `data/uploads`; backup diário em `BACKUP_DIR`. Segredos em `.env.prod`, só na máquina. Mudança de máquina: `deploy/export.sh` → `deploy/restore.sh`. Tudo em [docs/dev/DEPLOY.md](docs/dev/DEPLOY.md).
- Repositório: `github.com/matheusn3silva/rpgmaker`. Versão atual: v2.0.0 (lançada em 2026-12-06).
- Idioma: **interface, mensagens de erro e commits em PT-BR**; identificadores de código em inglês (com alguns comentários em PT).

## 2. Tema e sistema de jogo (interpretação)

**Ambientação:** dark fantasy / horror sobrenatural num **"mundo em queda"**. As descrições das classes falam de "um mundo em queda e terror". Perícias como *Armas de Fogo*, *Dirigir*, *Atualidades* e *Usar Bibliotecas* indicam uma época **contemporânea/moderna**, não medieval **(a confirmar)**.

**Inspirações aparentes:** atributos e perícias lembram *Call of Cthulhu* / *Ordem Paranormal* (EDU, POD, PRE, Ocultismo, Psicologia, Usar Bibliotecas). A economia de ações (Ação / Bônus / Reação) e o dano em dados (1d8) lembram *D&D 5e*.

### Glossário do domínio (PT ⇄ código)

| Termo no jogo | Código | Notas |
|---|---|---|
| Arquétipo / Classe | `RPGClass`, enum `ArchetypeType` | São só 3, fixos no seed, com `archetype` único. `Character.classId` é nulo em fichas de sistemas sem Arquétipo |
| **Ashen** | `ASHEN` | Força bruta e resistência. Centelha = (CON + POD) / 2 (PDF de 2026-12-10) |
| **Shard** | `SHARD` | Velocidade/agilidade, sombras. Centelha = (DES + POD) / 2 |
| **Lumen** | `LUMEN` | Magia/conhecimento sobrenatural, elementos. Centelha = (INT + POD) / 2 |
| Grau (de Força) | `Character.level` | Nível; começa em **0**. A UI mistura "Grau" e "Nível", o termo correto é **Grau** |
| Atributos | `CharacterAttributes` | FOR `strength`, DES `dexterity`, CON `constitution`, INT `intelligence`, EDU `education`, PRE `presence`, **TAM `size`** (altura e peso), POD `power`. Padrão 10. Distribuição sugerida: 8, 10, 10, 10, 12, 12, 14, 16 (= 92) |
| Pontos de Vida / Vitalidade | `status.vitality` | **Calculada na criação**: ⌊(CON + TAM) / 2⌋; depois, editada à mão (como Centelha, Brasa, Alma e Movimento) |
| **Centelha** (PS) | `status.spark`, `sparkCost` | Recurso gasto para usar habilidades. Habilidades **não falham** (sem teste; anular fica com o Mestre). **Calculada**: ⌊(ATRIBUTO_DO_ARQUÉTIPO + POD) / 2⌋. Gasto mínimo de 1 por uso: só texto no livro |
| **Brasa** (PE) | `status.embers` (máximo), `TableToken.embers` (atual na mesa), `emberCost` | Recurso gasto para **aprimorar** uma habilidade (`upgradeDescription`). **Calculada**: ⌊POD / 2⌋ (0 sem arquétipo). Na mesa, "Aprimorar" gasta Centelha + Brasa e rola o dano do aprimoramento (`tables/domain/skill-use.ts`) |
| Escudo / Efeitos | `TableToken.shield`, `TableToken.effects` (JSON) | Só na mesa. Escudo absorve o dano antes da Vida. Efeito = buff/debuff com Vida/Centelha máx. ± e vantagem/desvantagem nos testes (`tables/domain/token-effects.ts`) |
| Alma | `status.soul` | **Calculada**: POD × 12 (definido pelo autor) |
| Movimento | `status.movement` | **Calculado**: FOR e DES < TAM → 7; FOR e DES > TAM → 9; senão 8 |
| Iniciativa | (não fica na ficha) | **Teste de DES** na batalha (decisão de 2026-12-12): Crítico > Extremo > Bom > Normal > Fracasso > Desastre; empate, o maior dado. Criaturas têm DES própria (`Creature.dexterity`, copiada para `TableToken.dexterity`, padrão 10). Cada sistema escolhe o atributo (`RpgSystem.initiativeField`; padrão a DES; sem Atributos, 1d20) |
| Dano Extra | (não salvo; `derived-stats.ts`) | Tabela de FOR + TAM: 17–24 = nenhum; 25–32 = +1d4… +1d6 a cada 16 acima de 104. O "Corpo" saiu em 2026-12-10 |
| Teste | `systems/domain/test-rules.ts` (`D20_TABELA`) | 1d20 contra o valor: Normal = 21−v, Bom = 21−⌊v/2⌋, Extremo = 21−⌊v/5⌋; 20 = Sucesso Crítico, 1 = Desastre. Vantagem/Desvantagem = 2d20, fica o maior/menor |
| Moedas **Luminar** | `Character.coins` | Moeda do mundo |
| Perícias / Proficiências | `Proficiency` + `CharacterProficiency.value` | 31 fixas no seed, em 6 categorias: COMBATE, SOBRENATURAL, INVESTIGACAO, SOCIAL, PRATICA, ESPECIAL. Máximo recomendado de 18 |
| Habilidades de classe | `Skill` (ligada a `RPGClass`) | Fixas no seed (que atualiza textos e custos a cada deploy), 2 por arquétipo (1 PASSIVA + 1 ATIVA_REACAO, que custa 2 Centelhas + 2 Brasas) |
| Habilidades do personagem | `CharacterSkill` | Criadas pelo jogador, que escolhe o tipo (padrão `ATIVA_ACAO`; `characters/domain/skill-types.ts`). A passiva não tem custo nem é usada na mesa |
| Tipos de habilidade | enum `SkillType` | Na tela: Ativa (ação) `ATIVA_ACAO`, Ativa (movimento) `ATIVA_MOVIMENTO`, Ativa (reação) `ATIVA_REACAO`, Ativa (ação bônus) `ATIVA_BONUS` e Passiva `PASSIVA` (pedido do autor em 2026-12-12) |
| História | `Character.history` | Markdown, renderizado com `marked` |
| **NPC** | `Npc` (módulo `npcs`), `TableToken.npcId` | Menu próprio, só do Mestre (decisão de 2026-12-12): ficha de NPC do PDF (Secundário ou Importante: segredos, relação, conexões, ganchos…; Vida, Movimento e DES digitados; Defesa e Ataques opcionais), sem atributos de jogador. Colocado pela aba Peças, como as criaturas. Não vira personagem nem o contrário. Regras em `npcs/domain/npc-sheet.ts`, `npc-rules.ts` e `frontend/src/domain/npc.ts` |

Outros campos do personagem: nome, idade, raça (texto livre), personalidade, ocupação, altura (m), peso (kg) e foto (`photoUrl`, guardada no Supabase Storage).

## 3. Stack e estrutura

```
rpgmaker/
├── backend/            NestJS 11 + TypeScript 5.9 + Prisma 6 + PostgreSQL (detalhes: docs/dev/BACKEND.md)
│   ├── prisma/         schema.prisma, migrations/, seed.js (arquétipos, skills, perícias)
│   ├── src/
│   │   ├── main.ts / app.module.ts / app.setup.ts (setup compartilhado com os testes e2e)
│   │   ├── config/     AppConfigService (env tipado; use-o em vez de process.env)
│   │   ├── common/     JwtAuthGuard GLOBAL + @Public() + @CurrentUser(), HttpExceptionFilter, ValidationPipe, ParseIdPipe
│   │   └── modules/    auth, users, characters (domain/ = regras de jogo puras), tables (Mesas: membros, convite, papéis, peças, criaturas, desenhos; realtime/ = gateway Socket.IO), systems (Sistemas de RPG: oficial + dos usuários; domain/ = regras de teste e política), worlds (Mundos do Mestre: livro do mundo; a mesa pode ser de um mundo), npcs (NPCs do Mestre: ficha de NPC), creatures (bestiário do Mestre), classes, proficiencies, mail, storage
│   ├── test/           e2e (Jest + Supertest, app completo + Postgres real)
│   └── server.js       atalho de compatibilidade → dist/main.js (exige `npm run build`)
├── frontend/           Vue 3 + TS + Vite 7 + Pinia + Vue Router 5 + Tailwind v4 + axios + marked
│   └── src/
│       ├── api/        um objeto por recurso (authApi, charactersApi...) sobre axios.instance
│       ├── stores/     Pinia setup-stores: auth, character, theme, shortcuts
│       ├── views/      auth/*, characters/{List,Details,Edit}View, tables/{List,Join}View + TableView, systems/{List,Detail,Edit}View, worlds/{List,Detail,Edit}View, npcs/{NpcList,NpcEdit}View, bestiary/{Bestiary,CreatureEdit}View, settings/, TutorialView
│       ├── components/ character/ (cards, modais, SkillCard, form/* da edição, tabs/* da ficha), table/ (tabuleiro e painéis da Mesa), npc/ (ficha de NPC: formulário, leitura, imagem), system/ (livro do RPG Maker), tutorial/ (cenas animadas), ui/ (Base* do design system, AppIcon, Toast)
│       ├── domain/     scenes.ts (quem está em cada cena, painel Cenas), labels.ts (nomes de categorias, tipos de habilidade, arquétipos, atributos, "Grau"), character-form.ts (regras puras do formulário), table.ts (papéis e convite da Mesa), board.ts (câmera do tabuleiro infinito, peças, Vida/Centelha), board-map.ts (mapa de fundo), fog.ts (névoa de guerra), drawing.ts (desenhos), drawing-history.ts (Ctrl+Z dos desenhos), ruler.ts (régua), battle.ts (fila da batalha e rolagem da iniciativa), selection.ts (várias peças de uma vez: Ctrl/Shift, retângulo, grupo), chat-colors.ts (cor de cada pessoa no chat), vision.ts (paredes, linha de visão e penumbra), table-panels.ts (menus de cima fixados × "Mais"; nomes das abas), shortcuts.ts (atalhos de teclado das abas; Configurações → Atalhos), panel-layout.ts (lugar e altura das janelas da mesa), systems.ts (Sistemas de RPG: grupos, escolha na mesa, formulário), worlds.ts (Mundos: formulário, grupos, mundo da mesa, filtro das mesas), system-sheet.ts (campos próprios da ficha do sistema), npc.ts (NPCs: formulário, filtro e busca), bestiary.ts (bestiário: formulário e busca), contents.ts (conteúdos da mesa), journal.ts (registro da aventura), dice.ts (chat e rolagens), test-rules.ts (regras de teste dos sistemas), derived-stats.ts (Vida, Alma, Movimento, Dano Extra), tutorial.ts (textos do tutorial)
│       ├── composables/ useToast (estado global em módulo), usePhotoUpload, useCharacterForm, useTableRealtime (Socket.IO da mesa), useFogVision (visão e penumbra do jogador; "Ver como jogador" do Mestre), useMovablePanel (janelas da mesa móveis, altura ajustável, largura fixa)
│       ├── layouts/    AppLayout (navbar), AuthLayout
│       └── types/      auth.types, character.types
└── docker-compose.yaml db (postgres 16) + adminer + backend + frontend (o override usa Dockerfile.dev na 5173)
```

### Fluxos principais
- **Auth:** registro → e-mail de verificação (Resend) → login define um cookie HttpOnly `token` (JWT, **12h**, sem refresh; `common/auth/session.ts`). Os códigos dos links de e-mail ficam só como hash no banco. O axios usa `withCredentials`. O guard do router chama `fetchMe()` se ainda não tem usuário.
- **Personagem:** `CharacterEditView` serve para criar e editar (`/characters/new` e `/characters/:id/edit`). As regras (validação, payload, plano de habilidades) ficam em `domain/character-form.ts`; o estado e as chamadas, em `useCharacterForm`. Ao salvar: validação local → `create`/`update` → habilidades (uma chamada por skill: criar/editar/remover) → upload da foto. `?tab=` abre uma aba específica.
- **Exportar/importar:** formato `rpgmaker.character` v6 (v2 = TAM, v3 = tipo e ficha de NPC, v4 = tipo das habilidades, v5 = status importados como estão, v6 = sem tipo nem ficha de NPC; lê v1 a v5, ignorando o NPC) em `domain/character-transfer.ts` (portátil: classe e perícias por nome, sem ids nem foto). A importação **não salva sozinha**: a lista lê o arquivo (`useCharacterImport`), guarda em memória e abre `/characters/new` preenchido para o jogador conferir. Ao mudar o formato, suba a versão e mantenha a leitura das anteriores.
- **Detalhes:** `CharacterDetailsView` tem cabeçalho com foto e recursos e usa as abas de `components/character/tabs/*` (atributos e status ficam juntos).
- **Ownership:** todas as rotas de personagem filtram por `userId` do JWT. Recursos aninhados também conferem o pai (skill ↔ personagem).
- **Mesa:** quem não é membro recebe 404 (não revela que a mesa existe). Só o Mestre vê o código, edita, exclui, troca o convite e remove jogadores (`tables/domain/table-policy.ts`). O código tem 8 caracteres sem 0/O/1/I/L e é aceito com hífen ou em minúsculas. Excluir um personagem deixa o membro sem personagem (`SetNull`). **Tabuleiro:** infinito (casas podem ser negativas), dividido em **cenas** (`TableScene`: mapa, grade e névoa de cada uma; peças e desenhos têm `sceneId`). Cada cena tem a sua configuração (as peças não mudam de cena sozinhas). Cada jogador vê **uma** cena: `TableMember.sceneId` (`null` = a principal, `GameTable.activeSceneId`). O Mestre vê todas (`?sceneId=`), leva alguns jogadores com `POST …/scenes/:sceneId/players` e todos com `activate` ("Mostrar a todos", que torna a cena a principal). Os avisos de uma cena vão só ao Mestre e a quem está nela (`SceneAudience`, `tables/domain/scene-rules.ts`); o chat é um só. A névoa (retângulos e pinceladas que revelam/cobrem; o jogador vê também o raio de visão das suas peças, cortado pelas paredes do Mestre, e o que já viu fica em penumbra; peças fora da vista não são desenhadas) é só visual. Desenhos apagados ficam 1h na lixeira (`TableDrawing.removedAt`/`cleared`) para o **Ctrl+Z** (`domain/drawing-history.ts`). A **régua** não é salva: vai pelo WebSocket (`ruler:move` → `ruler`, `tables/domain/ruler.ts`; 1 casa = 1,5 m, confirmado pelo autor). Mapa de fundo numa `<img>` por baixo; grade (opcional) e desenhos num `<canvas>`; peças em DOM com um único `transform` (`TableCanvas.vue`). Peça = personagem (do dono; o original é um por mesa, as cópias com `clone` não contam; ocupa `size`×`size` casas) ou criatura do Mestre (`characterId` nulo; avulsa ou do bestiário, `creatureId`, com nome e Vida copiados e sem as anotações) ou NPC do Mestre (`npcId`, com nome, Vida e DES copiados; a ficha de NPC não vai ao tabuleiro). Vida/Centelha atuais ficam na peça (`null` = cheia). Os comandos vão pela API REST, que valida e salva; o WebSocket (namespace `/tables`, autenticado pelo cookie) só avisa (`token:added|updated|removed`, `drawing:*`, `board:scene`, `scene:activated` (`{ sceneId, userIds }`), `chat:message`, `sheet:changed`, `contents:changed`, `journal:saved|removed`, `table:changed`, `table:closed`, `presence`, `drawing:restored`, `ruler`, `combat:changed`; `board:scene` leva também `walls` e `fog.version`). **Batalha:** uma por cena (`TableCombat`: rodada, vez e fila em JSON). O Mestre escolhe as peças e ela nasce na **rodada 0** (rolando a iniciativa): cada um rola a da sua peça (`POST …/combat/initiative`; o Mestre, a das criaturas) e, quando ninguém com a mesa aberta e vendo a cena falta rolar, o servidor rola pelo resto e a ordem sai (`settle`; `…/initiative/finish` não espera mais ninguém). O Mestre organiza/passa a rodada/termina, quem controla a peça da vez finaliza a ação; a rodada vira sozinha depois do último; peças mortas são puladas (`table-battle.service.ts`). Ver `docs/dev/BACKEND.md`.
- **Mundos:** `World` (dono, nome, descrição, `lore` em Markdown). A mesa e a criatura podem ter `worldId` (só um mundo do dono); a ficha também (um mundo seu ou o de uma mesa onde joga). `null` tira; excluir o mundo deixa tudo sem mundo (`SetNull`). A mesa de um mundo só aceita fichas e criaturas desse mundo ou sem mundo (`WorldPolicy.fitsTable`, 400). Vê o mundo: o dono e quem joga numa mesa dele (os outros recebem 404); só o dono edita. As listas de Mesas, Personagens (`?worldId=`, `0` = sem mundo) e Bestiário filtram por mundo; o painel Peças mostra só o que cabe na mesa (`domain/worlds.ts`). Regras em `worlds/domain/world-policy.ts` e `worlds/world-access.ts`.
- **Sistemas de RPG:** toda mesa aponta para um `RpgSystem` (`systemId`). O oficial tem `key = RPGMAKER`, não tem dono, ninguém edita e o livro dele é montado do código (`OfficialRulebook.vue`). Os **prontos** (`DND5E` e `CTHULHU7`, só os de regras oficiais grátis; migration `20261226000000_sistemas_prontos`, o `ORDEM_PARANORMAL` sai em `20261228000000_tirar_ordem_paranormal`) também têm `key` e não têm dono: `official` = só o RPG Maker, `builtIn` = qualquer `key` (ninguém edita, todos usam e copiam). Os outros são dos usuários: privados ou públicos, com cópia. A regra de teste da mesa vem do sistema (`systems/domain/test-rules.ts`, espelhada em `frontend/src/domain/test-rules.ts`). Toda ficha tem `systemId` (padrão: o oficial); para fichas vale também o sistema de uma mesa onde o usuário joga (`systems/system-access.ts`). A mesa só aceita fichas do sistema dela. O sistema escolhe quais partes da ficha base do RPG Maker usa (`RpgSystem.baseParts`: ARQUETIPO, ATRIBUTOS, PERICIAS, HABILIDADES; Arquétipo precisa de Atributos, Habilidades precisam do Arquétipo; regras em `systems/domain/base-parts.ts`). Sem ARQUETIPO a ficha não tem classe (`Character.classId` nulo) nem Centelha/Brasa; sem ATRIBUTOS, a Vida da peça vem do Recurso `RpgSystem.lifeField` (0 = sem Vida). O sistema pode somar campos próprios (`RpgSystem.sheetFields`, valores em `Character.systemSheet`; regras em `systems/domain/sheet-template.ts`, espelhadas em `frontend/src/domain/system-sheet.ts`). Na mesa, atributos e perícias do sistema rolam o teste (`sheetField`) e recursos têm − e +. A perícia pode apontar para um atributo (`SheetField.attribute`): as regras `D20_MODIFICADOR` (D&D: 1d20 + modificador; perícia = valor + modificador do atributo) e `D20_DADOS_ATRIBUTO` (estilo Ordem Paranormal, só para sistemas dos usuários: um d20 por ponto do atributo, fica o maior; perícia soma o valor) usam o valor dele. O teste de iniciativa da mesa usa a DES ou o Atributo escolhido em `RpgSystem.initiativeField` (sem nenhum, 1d20).
- **Status (decisão de 2026-12-12):** Vida, Centelha, Brasa, Alma e Movimento são calculados no servidor **só na criação** (`calculatedStatus`); depois o jogador edita à mão (o payload aceita os 5 campos; o que não vier continua; mudar atributos não recalcula; `resolveStatus` em `characters/domain/derived-stats.ts`) e o dono ou o Mestre mudam pela mesa (`PUT …/tokens/:tokenId/sheet-status`, `tables/domain/sheet-status.ts`). Sem arquétipo, Centelha e Brasa ficam 0. O frontend espelha em `domain/editable-status.ts` (formulário: `form.status`, `null` = ficha nova) e mostra o cálculo como sugestão ("Usar o cálculo dos atributos"). A exportação v5 leva os status.

### Endpoints
`/auth/*` (register, login, logout, me, google, google/callback, verify-email, resend-verification, forgot-password, reset-password) ·
`/characters` (CRUD paginado, `limit` padrão 6) · `/characters/:id/skills[/:skillId]` · `/characters/:id/photo` ·
`/classes`, `/classes/:id` (com skills) · `/proficiencies` · `/user/me`, `/user/name`, `/user/password` ·
`/tables` (listar/criar) · `/tables/join` · `/tables/:id` (ver/editar/excluir) · `/tables/:id/{leave,invite-code}` · `/tables/:id/members/:userId` · `/tables/:id/tokens[/:tokenId]` (colocar, mover/Vida, tirar) · `/tables/:id/tokens/move` (várias peças de uma vez: todas ou nenhuma) · `/tables/:id/drawings[/:drawingId][/restore]` · `/tables/:id/scenes[/:sceneId]` (Mestre: cenas) · `/tables/:id/scenes/:sceneId/{board,activate,players,fog,background,explored}` · `/tables/:id/scenes/:sceneId/walls[/:wallId]` (Mestre: paredes) · `/tables/:id/background` (mapa da cena ativa ou de `?sceneId=`) · `/tables/:id/{messages,rolls}` · `/tables/:id/tokens/:tokenId/{sheet,inventory,sheet-resource,sheet-status,macros[/:macroId]}` · `/tables/:id/tokens/:tokenId/{hit,death,copy,effects[/:effectId]}` (combate: dano/cura, morte, cópia e efeitos) · `/tables/:id/combat[/initiative[/finish]|end-turn|next-round|entries[/:tokenId]]` (batalha: rolagem da iniciativa, fila e rodadas) · `/tables/:id/contents[/:contentId][/image]` (conteúdos; o jogador recebe só o que foi revelado para ele) · `/tables/:id/journal[/:entryId]` (registro da aventura) · `/worlds` (listar/criar) · `/worlds/:id` (ver/editar/excluir) · `/systems` (listar/criar) · `/systems/:id` (ver/editar/excluir) · `/systems/:id/copy` · `/npcs[/:id]`, `/npcs/:id/image` (NPCs do Mestre) · `/creatures[/:id]`, `/creatures/:id/image` (bestiário do usuário) · WebSocket `/tables` (Socket.IO).

## 4. Comandos

```bash
# Tudo via Docker (raiz). Usa .env da raiz; o override sobe o frontend em modo dev na :5173
docker compose up --build            # backend :3000, docs :3000/docs, adminer :8080

# Backend
cd backend && npx prisma migrate dev && npx prisma db seed && npm run start:dev
npm run typecheck | npm run build | npm run test:unit      # unitários não precisam de banco
npm run test:e2e                     # precisa de backend/.env.test (gitignored): DATABASE_URL, DIRECT_URL e JWT_SECRET
                                     # de um banco SÓ de teste. Na 1ª vez: npx prisma generate (o setup aplica as migrations)

# CI: .github/workflows/ci.yml roda tudo isso (com Postgres 16) + build das imagens Docker em todo PR

# Frontend
cd frontend && npm run dev
npm run test:run | npm run type-check | npm run lint | npm run build
```

**Ambiente de teste (para o autor validar):** `docker compose up --build -d` na raiz, com o `.env` copiado do `.env.example`. O override liga o Mailpit (:8025), o seed demo (`teste@rpgmaker.local` / `teste123`) e as fotos em disco (`backend/uploads/`). O app fica em http://localhost:5173. Os containers de teste **não** sobem sozinhos com o Docker (sem `restart`, para poupar memória): `docker compose up -d` para testar, `docker compose stop` ao terminar. A produção deste PC fica em `C:\Users\Manasi\rpgmaker-prod` (pasta separada, `.env.prod` só lá).

**Ambiente local deste PC (Windows):**
- O Docker Desktop (4.101, reinstalado em 2026-12-05) fica em `C:\Users\Manasi\AppData\Local\Programs\DockerDesktop`. Se `docker` não estiver no PATH, use `export PATH="/c/Users/Manasi/AppData/Local/Programs/DockerDesktop/resources/bin:$PATH"`. Ele usa o motor **WSL2** (o Docker VMM travava nas pastas montadas), com os dados em `D:\DockerData\DockerDesktopWSL`. A memória é limitada pelo `C:\Users\Manasi\.wslconfig` (6 GB + 4 GB de swap, devolve a memória livre ao Windows).
- Não há Node global. Existe um Node 22 portátil: use `export PATH="/c/Users/Manasi/AppData/Local/Programs/node-v22.23.5-win-x64:$PATH"`.
- Testes e2e: o `backend/.env.test` aponta para o banco `rpgmaker_test` do container `rpgmaker-db` (localhost:5432).
- Não chame `python`: o atalho da Microsoft Store trava o terminal.
- **Vitest:** rode a partir de `C:/...` (drive em maiúscula: `cd "C:/Users/Manasi/Documents/Projetos/rpgmaker/frontend"`). Com o terminal em `c:\` (minúscula), o vitest carrega a si mesmo duas vezes e todos os arquivos falham com "Cannot read properties of undefined (reading 'config')".

## 5. Convenções observadas

- Commits no padrão Conventional Commits (`feat:`, `fix:`, `style:`, `refactor:`, `docs:`…). Daqui em diante, trabalho sempre via branch + PR (ver seção 0).
- Backend: controller → service → domain/mapper. Erros são exceções do Nest com mensagem em PT-BR; o filtro global garante `{ message, code? }`. Todo input passa por um DTO com `class-validator`. Toda rota é autenticada, exceto as marcadas com `@Public()`. Convenções completas em `docs/dev/BACKEND.md`.
- Frontend: `<script setup lang="ts">`, alias `@/`. O interceptor do axios converte erros em `Error(message)` (usa a mensagem do backend ou uma mensagem amigável por status). Feedback ao usuário via `useToast()`. **Tutorial:** os textos de `domain/tutorial.ts` citam os nomes dos botões; ao mudar um rótulo ou fluxo da interface, atualize o tutorial no mesmo PR.
- Temas `dark` / `light` / `roxo` / `madeira` / `madeira-clara`: classe `.dark` no `<html>` (o roxo usa `.dark.roxo` e a madeira escura `.dark.madeira`, só trocam as vars; a clara é `.madeira-clara`; `stores/theme.store.ts`; o ☀/☾ troca madeira ↔ madeira-clara e claro ↔ último entre escuro/roxo) + CSS vars (`--c-page`, `--c-surface`, `--c-fg`…) em `assets/main.css`. Visual de **mesa de jogo**: menu lateral de madeira (`AppLayout`), conteúdo sobre um tabuleiro com grade, cores neutras e suaves, destaque em latão suave, fontes Source Sans 3 (texto) e Cinzel (títulos); ver docs/dev/FRONTEND.md. O autor **rejeitou** o tom marrom geral, textos com pouca opacidade e contraste forte demais (cansa em sessões longas): contraste moderado (texto ≈ 10:1, nunca < 4,5:1), sem branco/preto puros, texto sólido e madeira só no menu e no que flutua sobre o tabuleiro da Mesa: barras (`.hud`) e janelas (`.wood-panel` + `.panel-sheet`), em madeira que acompanha o tema (padrão: clara nos temas claros, escura nos escuros), escura, clara (`.wood-light`) ou Clássico (`.hud-classic`), à escolha em Configurações (variáveis `--tbl-*`). O miolo das janelas (`.panel-sheet`) também é madeira, com as cores da paleta de madeira (pedido do autor em 2026-12-06). Os temas de madeira (mantidos pelo autor) pintam o app todo, com cartões, modais e janelas da mesa **ao contrário do fundo** (madeira escura → cartões claros; madeira clara → cartões escuros; `.frame` em `main.css` e `isLightWood`). **Mobile-first**: muitos jogadores só usam celular.

## 6. Dívida técnica e bugs conhecidos (levantado em 2026-12-04; os itens da Fase 1 já foram removidos)

**Backend** (a maior parte foi resolvida na Fase 2)
- `/auth/me` e `/user/me` são duplicados (mantidos por compatibilidade).
- E-mails são salvos em minúsculas (`common/transformers/email.ts`, `@NormalizeEmail()` nos DTOs). Contas antigas em conflito (o mesmo e-mail em caixas diferentes) ficaram como estavam; `UsersService.findByEmail` as encontra sem diferenciar maiúsculas.
- A Mesa tem membros, convite, tabuleiro infinito, criaturas e desenhos (Fases 4a–4c). Chat, rolagens (sempre calculadas no servidor, `tables/domain/dice.ts`), ficha, rolagens prontas e inventário na mesa chegaram na 4d; o bestiário, os conteúdos e o registro da aventura (painel Campanha) chegaram na 4h. Excluir um personagem apaga as peças dele e avisa as mesas abertas (`token:removed`). Duas pessoas soltando peças na mesma casa no mesmo instante podem passar pela checagem (não há índice único por casa); é raro e se resolve movendo a peça. Em produção, o host do backend precisa aceitar WebSocket. O convite por link sobrevive ao login, ao cadastro e ao login com Google: a página pedida fica no `localStorage` por 2h (`domain/pending-redirect.ts`, usado no guard do router).

**Frontend**
- Use só os tokens de tema (`bg-surface`, `text-fg`…; ver docs/dev/FRONTEND.md). Não há mais classes fixas `slate-*`/`amber-*` no app.
- A lista mostra 6 por página (`CHARACTERS_PER_PAGE`, igual ao padrão do backend): a grade fica completa com 2 ou 3 colunas.
- Testes do frontend: componentes base, labels, stores, utils, formulário da ficha (`character-form`, `useCharacterForm`) e componentes da ficha. As views em si não têm testes de montagem. Testes que usam DOMPurify precisam de `// @vitest-environment jsdom`, porque o happy-dom não é compatível.
