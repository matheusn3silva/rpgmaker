# Backend — Arquitetura (NestJS)

API em **NestJS 11 + TypeScript 5.9 + Prisma 6 (PostgreSQL)**. O contrato HTTP é o mesmo da versão Express (mesmas rotas, formatos de resposta e mensagens), então o frontend não precisou mudar.

## Estrutura

```
backend/src/
├── main.ts                 # sobe o servidor
├── app.module.ts           # junta os módulos; registra o guard de auth e o filtro de erros GLOBAIS
├── app.setup.ts            # cookie-parser, CORS, validação e Swagger (compartilhado com os testes e2e)
├── config/                 # AppConfigService: acesso tipado ao .env + validação na inicialização
├── prisma/                 # PrismaService (cliente único)
├── common/
│   ├── auth/               # JwtAuthGuard, @Public(), @CurrentUser()
│   ├── filters/            # HttpExceptionFilter → todo erro vira { message, code? }
│   ├── pipes/              # ValidationPipe (mensagens PT-BR), ParseIdPipe
│   ├── security/           # PasswordHasher (bcrypt)
│   └── transformers/       # @Trim()
└── modules/
    ├── auth/               # login, cadastro, verificação, senha, Google OAuth, cookie
    ├── users/              # /user/me, nome, senha
    ├── characters/         # ficha, habilidades próprias, foto
    │   ├── domain/         # REGRAS DE JOGO puras (ex.: SparkCalculator) — sem banco, 100% testáveis
    │   ├── dto/            # entrada validada
    │   └── character.mapper.ts  # DTO → dados do banco (puro)
    ├── classes/            # classes: as 3 oficiais (arquétipos) + as dos usuários (privadas/públicas, cópia); domain/class-rules.ts
    ├── tables/             # Mesas: membros (MESTRE/JOGADOR), convite, sistema de RPG, peças, criaturas, desenhos
    │   ├── domain/         # invite-code, table-policy (o que cada papel pode), board-rules (grade infinita, Vida), drawing-rules (+ lixeira), dice, skill-use (usar habilidade), token-effects (escudo, dano/cura, efeitos), token-death, token-copy, ruler (régua), initiative (fila da batalha), walls (paredes da névoa), explored (penumbra)
    │   ├── table-combat.*  # combate: dano/cura e efeitos das peças (controller + service)
    │   ├── table-access.service.ts # membro / Mestre / peça controlável (usado pelos dois services)
    │   ├── table-play.*    # chat, rolagens, ficha, inventário e rolagens prontas (controller + service)
    │   ├── board.mapper.ts # peça/desenho no formato da API (máximos de Vida/Centelha resolvidos)
    │   └── realtime/       # TablesGateway (Socket.IO /tables) + TableEvents (avisos do service)
    ├── systems/            # Sistemas de RPG: o oficial (RPGMAKER) + os dos usuários (privados/públicos), cópia
    │   └── domain/         # test-rules (regras de teste), system-policy (quem vê/edita/usa, rolagens rápidas)
    ├── worlds/             # Mundos: o cenário das campanhas do Mestre (livro do mundo); world-access = mundo da mesa
    │   └── domain/         # world-policy (quem vê/edita, mundo que a mesa pode receber, ordem da lista)
    ├── proficiencies/      # perícias (só leitura)
    ├── mail/               # MailService (Resend) + MailTemplates
    └── storage/            # StorageService (Supabase hoje; local na Fase 5)
```

## Camadas

| Camada | Responsabilidade | Não deve |
|---|---|---|
| **Controller** | Rota HTTP, DTO de entrada, montar a resposta (`{ message }`) | Ter regra de negócio ou acessar o Prisma |
| **Service** | Regra de negócio, autorização (dono do recurso), transações | Conhecer `req`/`res` (exceto cookie no AuthController) |
| **Domain** (`domain/`) | Regras de jogo puras | Importar Prisma ou Nest |
| **Mapper** | Traduzir DTO ↔ banco | Fazer I/O |

## Convenções

- **Autenticação é o padrão.** O `JwtAuthGuard` é global: toda rota exige o cookie `token`. Rotas abertas usam `@Public()`.
- **Usuário logado:** `@CurrentUser() user: AuthenticatedUser` (`{ id, email }`).
- **Erros:** lance exceções do Nest com mensagem em PT-BR (`throw new NotFoundException('Personagem não encontrado')`). O filtro global garante o formato `{ message, code? }`. Erros inesperados viram `500 { message: 'Erro interno do servidor' }` e são logados, sem vazar detalhes.
- **Validação:** todo body/query tem um DTO com `class-validator`. O pipe global faz `whitelist` (campos desconhecidos são descartados), `transform` e devolve a mensagem mais relevante (campo ausente tem prioridade).
- **IDs de rota:** use `ParseIdPipe` (400 "ID inválido").
- **Ownership:** recursos do usuário são sempre buscados com `where: { id, userId }`. Recursos aninhados também conferem o pai (ex.: skill precisa ser do personagem da URL — proteção contra IDOR).
- **Configuração:** nunca use `process.env` direto no código; adicione um getter em `AppConfigService`.
- **Sessão:** JWT + cookie duram 12h (`common/auth/session.ts`).
- **E-mails:** sempre em minúsculas (`@NormalizeEmail()` nos DTOs; busque com `UsersService.findByEmail`, que também acha contas antigas com maiúsculas).
- **Códigos de e-mail** (verificação, troca de senha): o link leva o código, o banco guarda só o SHA-256 dele (`common/security/email-token.ts`).
- **Limite de pedidos por IP** (`common/security/rate-limit.ts`, `@nestjs/throttler`): 600/min no geral; `@LoginRateLimit()` (10/min) em login, verificação, troca de senha; `@EmailRateLimit()` (5/min) em cadastro e pedidos que mandam e-mail. Desligado nos testes (`THROTTLE_IN_TESTS=1` liga). Atrás de proxy, `TRUST_PROXY=1` (o compose de produção já define).
- **Cabeçalhos:** `helmet` em `app.setup.ts` (sem CSP, por causa do Swagger; CORP `same-site` para o site usar as fotos de `api.DOMAIN`).

## Regras de jogo implementadas

| Regra | Onde | Teste |
|---|---|---|
| Centelha = `floor((ATRIBUTO_DA_CLASSE + POD) / 2)`; `RPGClass.sparkAttribute` ∈ CON, DES, INT (ASHEN→CON, SHARD→DES, LUMEN→INT; as classes dos usuários no RPG Maker escolhem) | `characters/domain/spark-calculator.ts` | `spark-calculator.spec.ts` |
| Classes (`RPGClass`, rotas `/classes[/:id][/copy]`): as 3 oficiais (sem dono, `archetype`, ninguém edita: 403) e as dos usuários (até 50 por pessoa; nome ≤ 50, descrição ≤ 2.000, até 20 habilidades sem nomes repetidos, custos 0–99). Cada classe é de um sistema (não muda). Usa: a oficial, uma pública, uma sua ou a de um Mestre de uma mesa onde joga; ver também quem a tem numa ficha (senão 404). Só o dono edita/exclui (403); em uso numa ficha não exclui (409). No RPG Maker (`ARQUETIPO`) `sparkAttribute` é obrigatório e as habilidades têm Centelha/Brasa/aprimoramento; nos outros sistemas, não (custos zerados, passiva sem custo). A ficha do RPG Maker exige uma classe do sistema e usável (400); nos outros, a classe é opcional e uma de outro sistema vira `null`; manter a atual sempre vale. Editar troca as habilidades numa transação e avisa as mesas (`sheet:changed`) | `classes/domain/class-rules.ts`, `classes/class-access.ts`, `classes.service.ts`, `characters.service.ts` | `class-rules.spec.ts` + `test/classes.e2e-spec.ts`, `test/characters.e2e-spec.ts` |
| 8 atributos (com TAM), padrão 10. A iniciativa não fica na ficha: é um teste na mesa | `characters/domain/attributes.ts` | `character.mapper.spec.ts` |
| Calculados **na criação** (depois, editados à mão: o que vier no PUT vence, o resto continua; `resolveStatus`; dono e Mestre também pela mesa, `PUT …/sheet-status`): Vida = ⌊(CON + TAM)/2⌋; Brasa = ⌊POD/2⌋ (0 sem arquétipo); Alma = POD × 12; Movimento 7/8/9 (FOR e DES comparados ao TAM); Dano Extra pela tabela de FOR + TAM | `characters/domain/derived-stats.ts` | `derived-stats.spec.ts` + `test/characters.e2e-spec.ts` |
| Convite da Mesa: 8 caracteres sem 0/O/1/I/L; aceita minúsculas, hífen e espaços | `tables/domain/invite-code.ts` | `invite-code.spec.ts` |
| Papéis da Mesa: só o Mestre gerencia (editar, excluir, convite, remover); o Mestre não pode sair | `tables/domain/table-policy.ts` | `table-policy.spec.ts` + `test/tables.e2e-spec.ts` |
| Tabuleiro infinito (±10.000 casas), uma peça por casa (peça grande: N×N casas); peça nova na casa livre mais perto; o Mestre controla todas e o Jogador só as suas; criaturas só do Mestre; Vida/Centelha entre 0 e o máximo (`null` = cheia) | `tables/domain/board-rules.ts`, `table-policy.ts`, `board.mapper.ts` | `board-rules.spec.ts`, `board.mapper.spec.ts` + `test/tables.e2e-spec.ts` |
| Desenhos: 4 formas, cor `#rrggbb`, até 2.000 pontos e 1.000 por mesa; apaga o autor ou o Mestre | `tables/domain/drawing-rules.ts` | `drawing-rules.spec.ts` + e2e |
| Desfazer (Ctrl+Z): apagar ou limpar manda os desenhos para a **lixeira** (`removedAt`; `cleared` na limpeza) por 1h (`DRAWING_TRASH_MS`). `POST …/drawings/:drawingId/restore` devolve um (autor ou Mestre); `POST …/drawings/restore` devolve a **última** limpeza da cena (Mestre; a anterior sai de vez ao limpar de novo). A lixeira velha é esvaziada a cada apagar/limpar | `drawing-rules.ts` (`trashCutoff`), `tables.service.ts` | `drawing-rules.spec.ts` + `test/tables.e2e-spec.ts` |
| Iniciativa por teste: o Mestre escolhe as peças e a batalha nasce na **rodada 0** (rolando). Cada um rola a da sua peça (`POST …/combat/initiative`; o Mestre rola qualquer uma); quando ninguém **com a mesa aberta e vendo a cena** (`TableEvents.onlineUserIds` + `SceneAudience`) falta rolar, o servidor rola pelos outros (e pelas peças mortas) e começa a rodada 1 (`settle`). `…/initiative/finish` (Mestre) não espera mais ninguém. O teste usa o atributo do sistema (`initiativeSource`: Atributo escolhido em `RpgSystem.initiativeField`, senão a DES da ficha base, senão 1d20; criaturas usam a DES delas, `TableToken.dexterity`). Ordem: nível do teste (Crítico > Extremo > Bom > Normal > Fracasso > Desastre) e o maior dado; no d100, o menor dado; regras sem níveis, o total; empate final pelo valor do atributo. Peça que entra no meio espera no fim, sem vez, até rolar | `tables/domain/initiative-roll.ts`, `initiative.ts`, `systems/domain/base-parts.ts`, `table-battle.service.ts` | `initiative-roll.spec.ts`, `initiative.spec.ts`, `base-parts.spec.ts` + `test/table-battle.e2e-spec.ts`, `test/tables.realtime.e2e-spec.ts` |
| Batalha (fila de iniciativa): uma por cena (`TableCombat`). Ordem pelo teste de iniciativa (acima); o Mestre reordena à mão depois da rolagem; 1 rodada = todos agiram (vira sozinha depois do último); peça morta fica na fila e a vez pula por ela; peça fora da cena sai da fila. O Mestre começa/organiza/passa a rodada/termina; quem controla a peça da vez (ou o Mestre) finaliza a ação (`tokenId` da vez e `round` evitam pular com dois cliques: 409). Concorrência otimista pelo `updatedAt` | `tables/domain/initiative.ts`, `combat.mapper.ts`, `table-battle.service.ts` | `initiative.spec.ts` + `test/table-battle.e2e-spec.ts` |
| Efeitos por turno: `perTurn` (− dano, passa pelo escudo; + cura até o máximo) no **início** do turno do alvo; `turns` cai no **fim** do turno do alvo e o efeito acaba no 0 (`null` = até tirar). Peça morta não sofre nada. Chat: começo, rodadas, o que os efeitos fizeram (sem números na Vida secreta) e o fim; cena sem jogadores não escreve no chat (o chat é um só: batalhas de qualquer cena com jogadores aparecem) | `token-effects.ts` (`startOfTurn`, `endOfTurn`, `tickMessage`), `table-combat.service.ts` (`turnStart`, `turnEnd`) | `token-effects.spec.ts` + `test/table-battle.e2e-spec.ts` |
| Paredes e penumbra: paredes `{ id, x1, y1, x2, y2 }` por cena (pontas de meia em meia casa, até 200 casas, 1.000 por cena; só o Mestre, com a cena travada por `FOR UPDATE`). A linha de visão é calculada no navegador. Penumbra: `TableSceneMemory` por jogador e cena, faixas `[y, x0, x1, …]` juntadas (até 10.000; 3.000 por envio), só na cena em que o jogador está e na `fogVersion` atual; "Cobrir tudo" apaga as memórias e sobe a versão. Só visual | `tables/domain/walls.ts`, `domain/explored.ts`, `table-scenes.service.ts` (espelho em `frontend/src/domain/vision.ts`) | `walls.spec.ts`, `explored.spec.ts`, `vision.test.ts`, `useFogVision.test.ts` + `test/table-scenes.e2e-spec.ts` |
| Régua: não é salva. O cliente emite `ruler:move { ruler: { sceneId, from, to } | null }`; o gateway valida (`parseRuler`) e repassa `ruler { id, userId, ruler }` aos outros (só para quem está na mesma cena; o Mestre vê todas). Ao soltar, sair ou cair, vai `ruler: null` | `tables/domain/ruler.ts`, `realtime/tables.gateway.ts` | `ruler.spec.ts` + `test/tables.realtime.e2e-spec.ts` |
| Sistema de RPG: o oficial (sem dono, ninguém edita) e os dos usuários. Privado só para o dono; público para todos; quem joga numa mesa vê o sistema dela. Na mesa, só o oficial, um público ou um seu (manter o atual sempre pode). Não exclui em uso (409). Até 20 por pessoa e 12 rolagens rápidas | `systems/domain/system-policy.ts`, `systems.service.ts`, `tables.service.ts` | `system-policy.spec.ts` + `test/systems.e2e-spec.ts`, `test/tables.e2e-spec.ts` |
| Bestiário: só o dono vê/edita (404 para os outros); até 200 por pessoa; nome ≤ 50, Vida 1–9999, anotações ≤ 5.000. Na mesa, só o Mestre coloca, só do próprio bestiário; nome e Vida são copiados para a peça, que recebe só `{ id, imageUrl }` (anotações nunca vão para o tabuleiro) | `creatures/domain/creature-rules.ts`, `creatures.service.ts`, `tables.service.ts` | `creature-rules.spec.ts` + `test/creatures.e2e-spec.ts` |
| Mundos: só o dono edita/exclui (403 para quem joga numa mesa do mundo; 404 para os outros, que nem sabem que ele existe). Ver: o dono e quem joga numa mesa do mundo. Até 50 por pessoa; nome ≤ 60, descrição ≤ 300, livro ≤ 20.000. A mesa (`GameTable.worldId`, opcional) só recebe um mundo do Mestre (400 "Escolha um mundo seu"); manter o atual sempre pode; `null` tira. Excluir o mundo deixa as mesas sem mundo (`SetNull`) e avisa as mesas (`table:changed`). Ficha (`Character.worldId`): um mundo seu ou o de uma mesa onde joga (400 "Escolha um mundo seu ou de uma mesa onde você joga"); criatura (`Creature.worldId`): só um mundo do dono; em ambas, sem `worldId` na edição mantém e `null` tira. A mesa de um mundo só aceita peças de fichas e criaturas desse mundo ou sem mundo (`fitsTable`, 400). `GET /characters?worldId=` filtra (`0` = sem mundo) | `worlds/domain/world-policy.ts`, `worlds/world-access.ts`, `worlds.service.ts`, `tables.service.ts`, `characters.service.ts`, `creatures.service.ts` | `world-policy.spec.ts` + `test/worlds.e2e-spec.ts`, `test/world-sheets.e2e-spec.ts` |
| Fichas por sistema: toda ficha tem `systemId` (padrão: o oficial). Para fichas vale o oficial, um público, um seu ou o de uma mesa onde joga; manter o mesmo na edição sempre vale. A mesa só aceita fichas do sistema dela (400). Sistema com fichas não é excluído (409) | `systems/system-access.ts`, `SystemPolicy.canUseForSheet` | `system-policy.spec.ts` + `characters.e2e-spec.ts` + `tables.e2e-spec.ts` |
| Sistemas prontos: `DND5E` e `CTHULHU7` (migration `20261226000000_sistemas_prontos`; o `ORDEM_PARANORMAL` sai em `20261228000000_tirar_ordem_paranormal` se nenhuma mesa ou ficha o usar), sem dono e com `key`: `builtIn`, ninguém edita/exclui (403), todos usam e copiam; `official` é só o `RPGMAKER`. Perícia da ficha do sistema pode ter `attribute` (id de um ATRIBUTO da lista; inválido = some) | `systems/domain/system-policy.ts`, `sheet-template.ts`, `systems.service.ts` | `system-policy.spec.ts`, `sheet-template.spec.ts` + `test/ready-systems.e2e-spec.ts` |
| Partes da ficha base por sistema: `baseParts` ⊆ ARQUETIPO, ATRIBUTOS, PERICIAS, HABILIDADES. O ARQUETIPO (Centelha e Brasa) é só do oficial: os sistemas dos usuários usam ⊆ ATRIBUTOS, PERICIAS, HABILIDADES (padrão: as três; `ARQUETIPO` = 400; a cópia do oficial o perde) e o Arquétipo precisa dos Atributos. Sem ARQUETIPO a ficha não tem Centelha/Brasa e a classe é opcional (uma do sistema; as habilidades dela não custam nada); com ele, `classId` é obrigatório. Sem ATRIBUTOS, `lifeField` (id de um RECURSO) é a Vida máxima da peça; sem ele, Vida 0. Na mesa, testes e habilidades de partes desligadas = 400 e `/sheet` só traz as partes usadas | `systems/domain/base-parts.ts`, `characters.service.ts`, `board.mapper.ts`, `table-play.service.ts` | `base-parts.spec.ts` + `test/system-base-parts.e2e-spec.ts` |
| Ficha do sistema: até 60 campos `{ id, label, type }` (ATRIBUTO, PERICIA, RECURSO, NUMERO, TEXTO; nome ≤ 40); ids estáveis, novos = `c1`, `c2`…. Valores conferidos contra os campos: desconhecidos descartados, números ±9.999, recurso `{ current ≤ max }`, texto ≤ 500, tipo errado = 400. Editar sem `systemSheet` mantém os valores. Na mesa, ATRIBUTO/PERICIA rolam (`sheetField`) e RECURSO muda por `sheet-resource` (dono ou Mestre) | `systems/domain/sheet-template.ts`, `system-access.ts`, `table-play.service.ts` | `sheet-template.spec.ts` + `test/system-sheets.e2e-spec.ts` |
| NPCs (`Npc`, módulo `npcs`, rotas `/npcs[/:id][/image]`): só o dono vê/edita (404 para os outros); até 300 por pessoa; nome ≤ 50, ocupação e personalidade ≤ 100, Vida 1–9999 (padrão 10), Movimento 0–999 ou `null`, DES 0–999 (padrão 10). Ficha de NPC em `sheet` (JSON): Secundário = 1 segredo; Importante = até 5 segredos + papel, histórico, conexões, ganchos e arco (trocar para Secundário descarta o resto); Defesa e Ataques opcionais; notas ≤ 5.000. Mundo: só um do dono. Na mesa, só o Mestre coloca (403), só NPC próprio (404) e do mundo da mesa (400); a peça (`TableToken.npcId`, `SetNull`) recebe nome, Vida e DES copiados e só `npc: { id, imageUrl }`: a ficha não vai ao tabuleiro e a Vida fica escondida dos jogadores. Personagens não têm mais `kind`/`npc` (a migration `20261231300000_npcs_do_mestre` levou os antigos NPCs para `Npc`, com a história nas notas; `?kind=` é ignorado) | `npcs/domain/npc-sheet.ts`, `npc-rules.ts`, `npcs.service.ts`, `tables.service.ts`, `board.mapper.ts` | `npc-sheet.spec.ts`, `npc-rules.spec.ts`, `board.mapper.spec.ts` + `test/npcs.e2e-spec.ts` |
| Fichas do bestiário: Monstro comum (sem Pulso nem habilidades), Mini-chefe (1 Pulso, 1 habilidade de Pulso), Chefão (2–3 Pulsos, até 3 habilidades de Pulso; opcionais: 0–2 Pulsos de Brasa, Centelha/Brasa, habilidades com Centelha). Trocar o tipo descarta o que ele não tem. Usos de Pulso na peça ficam entre 0 e o máximo da criatura | `creatures/domain/creature-sheet.ts` | `creature-sheet.spec.ts` + `test/creatures.e2e-spec.ts` |
| Mapa de fundo (um por cena): só o Mestre envia/ajusta/tira; JPG/PNG/WebP até 5MB; posição ±10.000 casas e largura de 1 a 500 casas, arredondadas para centésimos; trocar a imagem mantém o ajuste; tirar volta a mostrar a grade | `tables/domain/background-rules.ts`, `tables.service.ts`, `common/uploads/image-upload.options.ts` | `background-rules.spec.ts` + `test/tables.e2e-spec.ts` |
| Cenas: cada uma com a sua configuração (as peças não mudam de cena sozinhas). A mesa tem uma cena **principal** (`activeSceneId`; se faltar, cria "Cena 1"); cada jogador vê **uma** cena: `TableMember.sceneId` (`null` = a principal). O Mestre vê e mexe em qualquer cena (`?sceneId=`); o jogador só na dele (403; peça de outra cena = 404). `activate` ("Mostrar a todos") faz a cena virar a principal e leva todos; `POST …/players { userIds }` leva só alguns (400 se não for jogador da mesa). Apagar uma cena devolve quem estava nela à principal. Até 30 por mesa, nome ≤ 50; a principal não é apagada (409). Avisos vão só para o Mestre e quem está na cena | `tables/domain/scene-rules.ts`, `table-access.service.ts`, `table-scenes.service.ts` | `scene-rules.spec.ts` + `test/table-scenes.e2e-spec.ts` + `tables.realtime` |
| Névoa de guerra: retângulos `{ x, y, w, h, reveal }` e pinceladas `{ shape: 'brush', points, r, reveal }` (traço de pontas redondas; raio de 0,5 a 10 casas, até 400 pontos por pincelada e 20.000 na cena) aplicados em ordem; lado de 1 a 1.000 casas; um retângulo novo descarta as formas que ele cobre; até 300 formas; `reset` cobre tudo. Visão da peça (`TableToken.vision`, 1 a 60 casas a partir da borda, `null` = só a peça; só o Mestre muda): o jogador vê esse círculo em volta das suas peças. Só visual (as peças continuam chegando) | `tables/domain/scene-rules.ts`, `board-rules.ts` (`clampVision`) (espelho em `frontend/src/domain/fog.ts`) | `scene-rules.spec.ts`, `fog.test.ts` + `test/table-scenes.e2e-spec.ts` |
| Conteúdos da mesa: só o Mestre cria/edita/apaga/põe imagem; nascem ESCONDIDO; TODOS = todos os membros; ESCOLHIDOS = só jogadores da mesa (ids de fora são descartados; precisa de pelo menos um). `revealedAt` muda quando mais gente passa a ver. Título ≤ 80, texto ≤ 10.000, até 200 por mesa. O jogador não recebe `visibility` nem `sharedWith` | `tables/domain/content-rules.ts`, `table-contents.service.ts` | `content-rules.spec.ts` + `test/table-contents.e2e-spec.ts` |
| Registro da aventura: todo membro lê e escreve; autor ou Mestre editam/apagam (403); título ≤ 80, texto 1–10.000, até 1.000 por mesa; 20 por página, mais recente primeiro (`?before=`); conta excluída → `authorId` nulo, só o Mestre mexe | `tables/domain/journal-rules.ts`, `table-journal.service.ts` | `journal-rules.spec.ts` + `test/table-journal.e2e-spec.ts` |
| Dados: fórmulas `NdX`, `d%`, `kh`/`kl`, `+`/`-`; repetição `N#fórmula` (`3#1d20+3`: 1 a 20 vezes, numa mensagem só; `roll.repeat` traz cada resultado e o primeiro fica em cima; o limite de 100 dados soma as repetições; vale no chat e nas rolagens prontas, nunca nos testes); limites (100 dados, d2–d1000); sorteio com `crypto.randomInt` | `tables/domain/dice.ts` | `dice.spec.ts` + `test/table-play.e2e-spec.ts` |
| Morte e tamanho: com a Vida em 0, **só o Mestre** marca a peça como morta (400 com Vida; vale só nesta mesa; pode reviver; aviso no chat só quando muda). Peça morta não muda recursos nem rola testes/habilidades (400), mas move e recebe efeitos. Tamanho = lado de 1 a 5 casas a partir de (x, y); peças não se sobrepõem (mover, crescer, colocar e trocar de cena checam a área inteira) | `tables/domain/token-death.ts`, `board-rules.ts`, `table-combat.service.ts`, `tables.service.ts` | `token-death.spec.ts`, `board-rules.spec.ts` + `test/table-combat.e2e-spec.ts` |
| Cópias: quem controla a peça a copia (`POST …/tokens/:tokenId/copy`); nasce ao lado com tamanho, Vida, Centelha, Brasa, escudo, efeitos e Pulsos, viva, com o mesmo dono e o nome numerado ("Lobo 2"). Cópia de personagem = `clone: true` (mesma ficha, Vida própria). O personagem **original** continua um por mesa (checado no código, sem índice único) | `tables/domain/token-copy.ts`, `tables.service.ts` (`copyToken`) | `token-copy.spec.ts` + `test/table-combat.e2e-spec.ts` |
| Mover várias peças (seleção múltipla): `POST …/tokens/move` com 1 a 50 `{ id, x, y }`; todas da mesma cena (400), controladas por você (403; o Mestre controla todas), sem ids repetidos (400). A colisão é conferida contra as **posições finais** (uma fila pode andar junta) e grava numa transação: todas ou nenhuma (409). Avisa `token:updated` por peça | `tables/domain/group-move.ts`, `table-access.service.ts` (`controllableTokens`), `tables.service.ts` (`moveTokens`) | `group-move.spec.ts` + `test/tables.e2e-spec.ts` |
| Combate na peça: **escudo** absorve o dano antes da Vida (não volta com a cura); **dano/cura** no servidor, com gravação otimista por `updatedAt` (danos simultâneos não se perdem). **Efeitos** `{ id, name, kind, maxHp, maxSpark, test }` (até 12, ±999): os máximos somam os modificadores (nunca < 0), máximo que sobe leva o atual junto, `null` continua cheio; criaturas sem Centelha. Testes: vantagem e desvantagem (escolhida + efeitos) se anulam. Dono ou Mestre; escudo e números dos efeitos seguem a Vida secreta | `tables/domain/token-effects.ts`, `table-combat.service.ts`, `board.mapper.ts` | `token-effects.spec.ts`, `board.mapper.spec.ts` + `test/table-combat.e2e-spec.ts` |
| Usar habilidade (PDFs de 2026-12-10): passiva não usa; Centelha suficiente; **sem teste** (habilidades não falham; anular fica com o Mestre); a rolagem da mensagem é o dano = 1º dado da descrição (sem dado: rolagem vazia, `terms: []`). Mensagens antigas ainda trazem `roll.test` e `roll.damage`. **Aprimorada** (`upgrade: true`): exige aprimoramento e Brasa suficiente, gasta `emberCost` da Brasa da peça e o dano vem do aprimoramento (se tiver dado) | `tables/domain/skill-use.ts` | `skill-use.spec.ts` + `test/table-play.e2e-spec.ts` |
| Teste de perícia/atributo pela regra do sistema da mesa (o valor é lido do banco). `D20_TABELA` (RPG Maker): 1d20 contra a tabela, Normal = 21−v, Bom = 21−⌊v/2⌋, Extremo = 21−⌊v/5⌋; 20 = Crítico, 1 = Desastre. `D20_MAIS_VALOR`: 1d20+v, só 20/1 decidem. `D100_ABAIXO`: ≤ v, ≤ v/2, ≤ v/5; 1 Crítico, 100 Desastre. `DADOS_2D6`: 2d6+v, 10+ / 7–9 / 6−. `D20_MODIFICADOR`: 1d20 + ⌊(v−10)/2⌋; perícia = 1d20 + v + modificador do atributo dela; só 20/1 decidem. `D20_DADOS_ATRIBUTO`: v d20 fica o maior (0 → 2d20 fica o menor, até 20 dados); perícia = dados do atributo dela + v; vantagem/desvantagem = ±1 dado; o Mestre decide. Nas outras, vantagem/desvantagem = um dado a mais, fica o melhor/pior | `systems/domain/test-rules.ts` | `test-rules.spec.ts` (tabela inteira do PDF) + `test/table-play.e2e-spec.ts` |

Vida, Centelha, Alma e Movimento **não são aceitos no payload**: são recalculados em toda criação/edição. O frontend mostra uma prévia com as mesmas fórmulas (`frontend/src/utils/spark.ts` e `frontend/src/domain/derived-stats.ts`), que precisam ficar iguais às do backend.

## Tempo real (Mesa)

- **Comandos pela API REST, avisos pelo WebSocket.** Mover peça, escolher personagem etc. são rotas REST normais (DTO, guard, testes). Depois de salvar, o service chama o `TableEvents`, que emite para a sala da mesa. O gateway não tem regra de negócio.
- **Conexão:** Socket.IO no namespace `/tables`. O handshake lê o cookie `token` (`common/auth/cookies.ts`) e valida o JWT; sem login, a conexão é encerrada. O CORS vem do `AppConfigService` (`CorsIoAdapter` em `app.setup.ts`).
- **Salas:** o cliente emite `table:watch { tableId }` (ack `{ ok }`); só membros entram na sala `table:<id>`. Uma mesa por conexão.
- **Eventos do servidor:** `token:added` / `token:updated { token, byUserId }` (peça inteira), `token:removed { ids, byUserId }`, `drawing:added { drawing }`, `drawing:removed { id }`, `drawing:cleared { sceneId, byUserId }`, `combat:changed { sceneId, combat | null, byUserId }` (batalha da cena: começou, mudou ou terminou), `drawing:restored { sceneId, drawings, byUserId }` (o Mestre desfez a limpeza: a lista inteira), `ruler { id, userId, ruler }` (régua de outra conexão; `null` = parou), `board:scene { sceneId, sceneName, background, showGrid, fog, walls, byUserId }` (mapa, grade, névoa e paredes de uma cena; `fog.version` diferente = esquecer a penumbra), `scene:activated { sceneId, userIds }` (o Mestre levou esses jogadores para a cena; eles recarregam a mesa, o Mestre só atualiza a lista), `chat:message { message }`, `sheet:changed { characterId, byUserId }` (inventário/rolagens prontas), `contents:changed { tableId }` (conteúdos; sem dados: cada um busca `GET /tables/:id/contents`, que filtra o que pode ver), `journal:saved { entry, byUserId }` / `journal:removed { id, byUserId }` (registro da aventura), `table:changed` (o cliente recarrega `GET /tables/:id`), `table:closed { reason: deleted | removed }` e `presence { userIds }`.
- **Vida secreta:** a Vida de criaturas e NPCs só vai para o Mestre e para quem controla a peça (`tokenForViewer` em `board.mapper.ts`). No `GET /tables/:id` e nos avisos de peça com Vida secreta, cada conexão recebe a sua versão (o gateway guarda `isMaster` no `table:watch`); os outros recebem `hp = maxHp = 0`.
- **Cenas:** peças, desenhos e `board:scene` levam `sceneId`; o cliente ignora avisos de outra cena. Os avisos de uma cena vão para o Mestre e para os jogadores que estão nela (`SceneAudience`: `'all'` ou `{ players }`, de `scene-rules.ts`); use `access.audienceOf(tableId, sceneId)` e `emitScoped`.
- **Novo aviso:** adicione um método em `TableEvents` e chame-o no service **depois** da escrita no banco. Teste com `test/tables.realtime.e2e-spec.ts` (usa `socket.io-client` com o cookie do login).

## Como criar um módulo novo

1. `src/modules/<nome>/` com `<nome>.module.ts`, `<nome>.controller.ts`, `<nome>.service.ts` e `dto/`.
2. Registre o módulo em `app.module.ts`.
3. Regras puras em `domain/` com testes `*.spec.ts` ao lado.
4. Teste e2e em `backend/test/<nome>.e2e-spec.ts` usando `createTestApp()` de `test/helpers.ts`.
5. Atualize os changelogs (usuário e dev).

## Testes

| Tipo | Onde | Comando | Precisa de banco? |
|---|---|---|---|
| Unitário | `src/**/*.spec.ts` | `npm run test:unit` | Não |
| Integração (e2e) | `test/*.e2e-spec.ts` | `npm run test:e2e` | Sim (`backend/.env.test`) |

Os testes e2e sobem o **app completo** (`AppModule` + `setupApp`), aplicam as migrations uma vez (`test/global-setup.ts`) e limpam usuários/personagens antes de cada teste.

## Execução

```bash
npm run start:dev   # desenvolvimento (watch)
npm run build       # compila para dist/
npm start           # node dist/main.js
npm run start:prod  # migrations + seed + servidor (usado no Docker)
```

`server.js` continua existindo só por compatibilidade: ele carrega `dist/main.js`. **É obrigatório rodar `npm run build` antes.**
