# Roadmap técnico — Refatoração e Mesa

> Documento vivo. Cada fase vira uma ou mais branches/PRs. Ao concluir um item, registrar em [CHANGELOG.md](./CHANGELOG.md) (dev) e, se o usuário perceber diferença, no [CHANGELOG.md](../../CHANGELOG.md) da raiz.

## Princípios

1. **Em partes, sempre funcionando.** Cada PR deixa o app utilizável; nada de "big bang".
2. **Contrato de API estável durante a migração do backend.** O frontend atual continua funcionando enquanto o backend é reescrito.
3. **Teste junto com o código.** Toda regra de negócio nova ou movida ganha teste unitário.
4. **Documentar o porquê.** As decisões de arquitetura ficam registradas no CHANGELOG dev (seção "Decisões").

## Decisões em aberto

| # | Decisão | Recomendação | Status |
|---|---|---|---|
| D1 | Linguagem do backend | **TypeScript + NestJS**, mantendo o Prisma | ✅ decidido (2026-12-04) |
| D2 | Acesso dos jogadores | **Somente por link**, sem VPN para os jogadores (Cloudflare Tunnel ou equivalente) | ✅ decidido |
| D2b | Hospedagem | **Tudo numa máquina só** com `docker-compose.prod.yml` (frontend, API, Postgres, fotos em disco e backup diário). **Agora: o PC do autor com Cloudflare Tunnel**; depois, uma nuvem (mesma configuração; mudança com `export.sh`/`restore.sh`). Passo a passo em [DEPLOY.md](./DEPLOY.md) | ✅ decidido (2026-12-05) |
| D3 | Mecânica de rolagem das perícias | Teste = 1d20 contra a tabela do valor (Normal/Bom/Extremo; 20 Crítico, 1 Desastre), com vantagem/desvantagem. PDF "Sistemas Importantes" (`systems/domain/test-rules.ts`) | ✅ decidido (2026-12-04) |
| D4 | Significado da **Alma** | **Alma = POD × 12** | ✅ decidido (2026-12-04) |
| D5 | Arredondamento da Centelha | **para baixo** (`Math.floor`) | ✅ decidido |

## Fases

### Fase 0 — Fundação (esta branch)
- [x] CLAUDE.md com o contexto do projeto
- [x] README revisado, CHANGELOG de usuário, CHANGELOG dev e este roadmap
- [x] CI no GitHub Actions (feito na Fase 2)

### Fase 1 — Correções críticas no código atual
O app já está em uso, então os problemas de segurança não esperam a reescrita. Branch `fix/fase-1-seguranca`.
- [x] IDOR em `PUT/DELETE /characters/:cid/skills/:sid`
- [x] XSS em `TabHistory` (sanitizar o HTML gerado pelo `marked`)
- [x] `resend-verification` sem resposta; prazo inconsistente do reset de senha
- [x] Upload de foto duplicado na edição
- [x] Suítes de teste que estavam quebradas (backend e frontend)

### Fase 2 — Backend em TypeScript orientado a objeto
Branch `refactor/fase-2-nestjs`. Arquitetura em [BACKEND.md](./BACKEND.md).
- [x] NestJS 11 + TS 5.9: módulos `auth`, `users`, `characters`, `classes`, `proficiencies`, `mail`, `storage` (controller → service → domain/mapper)
- [x] Validação com DTOs e erros padronizados `{ message, code? }`
- [x] Regras de jogo puras (`SparkCalculator`) com testes unitários
- [x] **Centelha calculada automaticamente** no servidor (prévia ao vivo no frontend)
- [x] Swagger gerado a partir dos controllers/DTOs
- [x] Mesmas rotas e respostas (o frontend não precisou mudar)
- [x] CI no GitHub Actions (item da Fase 0)
- [x] Rate limiting nas rotas de auth (branch `fix/seguranca-sessao`)
- [ ] Migrar para NestJS 12 (só ESM) quando o ecossistema de testes estabilizar

### Fase 3 — Frontend refatorado + redesign
Guia: [FRONTEND.md](./FRONTEND.md). Validação no ambiente de teste local (Docker), nos dois temas.

**3a — design system** (branch `refactor/fase-3a-design-system`)
- [x] Design tokens (CSS vars) para os dois temas, claro e escuro, mantendo a identidade slate + amber
- [x] Biblioteca de componentes base (Button, Input, Modal, Tabs, Card…) para eliminar classes repetidas
- [x] Labels e helpers de domínio centralizados (`domain/labels.ts`)
- [x] Telas de conta, configurações e lista migradas; alternância de tema na barra
- [x] Testes unitários dos componentes base e da store de personagens

**3b — ficha do personagem** (branch `refactor/fase-3b-ficha`)
- [x] Tela de detalhes redesenhada (cabeçalho com foto, recursos, abas)
- [x] Quebrar `CharacterEditView` em componentes de aba + composable do formulário (com testes)
- [x] Modais de classe e de habilidade nos componentes base; remover as vars de compatibilidade

**3c — visual medieval e celular** (branch `feat/fase-3c-visual-medieval`)
- [x] Paleta suave (pergaminho / couro + ouro envelhecido) e fontes medievais (Alegreya + Cinzel)
- [x] Ornamentos: moldura dupla, títulos com losango, medalhão, capitular
- [x] 6 personagens por página
- [x] Revisão para celular (360px): zoom do iOS, barra de salvar, abas, recursos

**3d — layout de mesa de jogo** (branch `feat/fase-3d-layout-lateral`). O autor rejeitou o marrom geral da 3c e o texto de pouco contraste.
- [x] Menu lateral de madeira, com o conteúdo à direita; gaveta no celular; item "Mesas (em breve)"
- [x] Conteúdo sobre um tabuleiro com grade; paleta neutra e dessaturada; texto de alto contraste
- [x] Fonte de texto Source Sans 3 (legibilidade); e-mails na mesma paleta
- [x] Exportar/importar personagem em `.json` (branch `feat/exportar-importar-personagem`)

Fica para a Fase 4: a **ficha da Mesa** (clicar na perícia → escolher o dado → rolagem no chat) vai reaproveitar `SkillCard`, `ResourceStat`, `TabProficiencies` e os tokens daqui.

### Fase 4 — Mesa (tabuleiro virtual)
A **Mesa** é um **tabuleiro virtual** para sessões dinâmicas: o Mestre e os jogadores movem **tokens de personagens e monstros** em tempo real.

> **Protótipo existente:** a branch `feat/table-rpg-sessions` (set/2026, não mesclada) tem uma v1 da Mesa em Express + Socket.IO. Ela tem `Session` com código de convite, `SessionMember` (MESTRE/JOGADOR), `sessionCharacter` com posição x/y e visibilidade, fundo com posição e escala, canvas com grade, chat com presença e rolagens no formato `2d6+3` / `3#d20` (até 20 dados, d2–d100). Também tem a ficha visível para o dono ou o Mestre. O histórico do chat fica só em memória e não existem monstros. Ela serve como **especificação de referência**; a Fase 4 reimplementa sobre o backend NestJS (gateway WebSocket + guards de papel).
- Entidades: `Table` (mesa/campanha), `TableMember` (papel `MESTRE` | `JOGADOR`), `Character` ligado à mesa, `Monster` (criado pelo Mestre), `Board`/`Scene` (mapa de fundo + grade), `Token` (posição x/y, ligado a um personagem ou monstro, visibilidade), `ChatMessage`, `DiceRoll`
- Papéis: **Admin** (da instância), **Mestre** (tudo na mesa: cenas, monstros, todos os tokens), **Jogador** (só o próprio personagem e o próprio token)
- Rolagens e movimentos validados **no servidor** (evita trapaça) e transmitidos em tempo real (WebSocket/Socket.IO via gateway do NestJS)

**Funcionalidades pedidas pelo autor (2026-12-04):**
- **Rolagens automáticas e macros:** o jogador define uma vez a conta de uma habilidade ou perícia (macro). Na mesa, ele clica nela, escolhe a quantidade de lados do dado e o resultado já calculado vai para o chat. (Fecha parte da D3; falta a fórmula de cada perícia.)
- **Grid de combate:** tokens num grid fácil de usar, para posição e tática.
- **Desenhos no grid:** o Mestre desenha efeitos e objetos no terreno, e todos veem.
- **Controle de tokens:** gerenciar fichas de vários personagens ao mesmo tempo (jogadores e NPCs), controlar Vida e Centelha, adicionar habilidades personalizadas e anotações.
- **Conteúdos de jogo:** compartilhar textos e imagens com os jogadores, escolhendo quando e para quem revelar, com o registro da aventura organizado.
- A Mesa abre na área de conteúdo, à direita do menu (item **Mesas** do menu lateral).

**Etapas** (um PR cada, sempre deixando o app funcionando):

**4a — base da Mesa** (branch `feat/fase-4a-mesas`)
- [x] `GameTable` + `TableMember` (papel `MESTRE` | `JOGADOR`, personagem escolhido, opcional) com migration
- [x] Criar, editar e excluir mesa (o criador é o Mestre); listar as mesas do usuário
- [x] Convite por código/link (`/join/:code`, passa pelo login); o Mestre troca o código e remove jogadores; o jogador sai
- [x] Cada membro escolhe um dos seus personagens para a mesa
- [x] Tela da mesa com área do tabuleiro (provisória), painel de membros e convite; funciona no celular

**4b — tabuleiro em tempo real** (branch `feat/fase-4b-tabuleiro`)
- [x] Gateway Socket.IO do NestJS (namespace `/tables`), autenticado pelo cookie do login; só membros entram na sala da mesa
- [x] Grade de combate (tamanho ajustável pelo Mestre, 5–60 casas) com peças dos personagens e posição salva
- [x] O Mestre move todas as peças; o jogador, só a própria; casa ocupada e fora da grade são recusadas no servidor
- [x] Arrastar, tocar-e-tocar (celular) e setas do teclado; zoom; presença (quem está com a mesa aberta)
- Decisão: comandos pela API REST (validação e testes de sempre); o WebSocket só **avisa** as mudanças. Em produção, o host do backend precisa aceitar WebSocket (entra na D2).

**4c — mesa em tela cheia** (branch `feat/fase-4c-mesa-imersiva`; pedido do autor em 2026-12-04)
- [x] Tabuleiro **infinito** em canvas (grade + desenhos), peças no DOM com um único transform; andar arrastando o fundo, com Espaço ou com o botão do meio; zoom pela roda, pela pinça e por botões
- [x] A tela inteira é a mesa: nome no canto superior esquerdo, menu do app retrátil, painéis sobre o tabuleiro (Peças, Jogadores, Mesa)
- [x] Várias peças por pessoa; **criaturas/NPCs** do Mestre (nome + Vida), duplicar e numerar
- [x] Vida/Centelha atuais por peça, editáveis (dono ou Mestre); a Vida das criaturas só aparece para o Mestre
- [x] Desenhos: traço livre, linha, retângulo e círculo; borracha; o Mestre limpa tudo
- [x] **Regra de RPG** por mesa; a descrição da mesa saiu (a regra virou o **Sistema de RPG** na 6a)

**4d — chat, rolagens e ficha na mesa** (branch `feat/fase-4d-chat-ficha`)
- [x] Chat com histórico salvo (paginado); mensagens em nome de um personagem
- [x] Rolagens calculadas no servidor (`2d6+3`, `d%`, `2d20kh1`), com dados rápidos e `/r`
- [x] Perícias que rolam o dado (o modelo provisório `1dX + valor` foi trocado pela regra do sistema na 4f)
- [x] Rolagens prontas (macros) por personagem
- [x] Painéis Ficha (Vida/Centelha editáveis, status, atributos, perícias), Habilidades (Usar gasta Centelha) e Inventário (texto, salva sozinho)

**4e — tutorial** (branch `feat/fase-4e-tutorial`)
- [x] Página `/tutorial` com um tema por menu do app e por painel da Mesa
- [x] Animações próprias em SVG/CSS (respeitam "reduzir movimento"; podem ser pausadas)
- [x] Botão **Ajuda** na Mesa, que abre no tema do painel em uso

**4f — regras do sistema RPG Maker** (branch `feat/fase-4f-regras-sistema`; PDFs "Atributos" e "Sistemas Importantes")
- [x] Atributo **Tamanho (TAM)**, com a dica de altura e peso e a distribuição sugerida (8, 10, 10, 10, 12, 12, 14, 16 = 92)
- [x] Calculados pelo servidor: Vida = ⌊(CON + TAM)/2⌋, Alma = POD × 12, Movimento (7/8/9), Centelha; Dano Extra pela tabela de FOR + TAM (o Corpo saiu em 2026-12-10: nenhuma regra o usa)
- [x] Testes na mesa: atributo ou perícia → 1d20 contra a tabela (Normal/Bom/Extremo, Crítico, Desastre), com vantagem/desvantagem; o resultado aparece no chat
- [x] Sistema de morte: o Mestre decide quando a Vida chega a 0 (regra do autor, 2026-12-05; feito na 4i)

**4j — PDFs de regras de 2026-12-10** (Ashen, Shard, Lumen, Perícias, Feridas, Cenas e Ação, Dever do Mestre; um PR por item)
- [x] Regras oficiais (branch `feat/regras-oficiais`): Ashen usa CON na Centelha; Brasa = ⌊POD/2⌋, calculada; habilidades sem teste (não falham); reações custam 2 Centelhas + 2 Brasas; Chama Interior +3; textos novos das classes; textos do POD e dos gastos de Centelha no livro; o Corpo saiu
- [x] Tipos de habilidade (branch `feat/tipos-de-habilidade`): Ativa (ação, movimento, reação, ação bônus) e Passiva
- [x] Status calculados só na criação (branch `feat/status-editaveis`): depois, o jogador edita à mão e o dono ou o Mestre mudam pela mesa (**Editar máximos**)
- [x] Iniciativa por teste (branch `feat/iniciativa-por-teste`): teste de DES (o sistema escolhe o atributo); o Mestre pede, cada um rola, a ordem sai sozinha; criaturas com DES; o campo Iniciativa saiu da ficha
- [x] NPCs com menu próprio e a ficha do PDF (branch `feat/npcs-do-mestre`): só do Mestre, colocados pela aba Peças; saíram das fichas de personagem (os antigos viraram NPCs do novo menu)
- [x] Classes criadas pelos usuários (branch `feat/classes`): menu **Classes**, privadas ou públicas, com cópia; no RPG Maker escolhem o atributo da Centelha (CON, DES ou INT); nos outros sistemas, nome, descrição e habilidades (sem Centelha nem Brasa); o Arquétipo ficou só no RPG Maker
- [x] Distâncias das habilidades em casas (branch `fix/distancias-em-casas`): 1 casa = 1,5 m; Passo Ágil e Reflexo das Sombras reescritos (2 m → 1 casa, 3 m → 2 casas)
- [x] Habilidades com Recurso (branch `feat/habilidades-com-recurso`): fora do RPG Maker, cada habilidade escolhe o Recurso da ficha do sistema que gasta (Mana, Energia…) e quanto
- [x] Ficha de NPC por sistema (branch `feat/ficha-de-npc-por-sistema`): cada NPC é de um sistema; o RPG Maker mantém a ficha do PDF e os outros usam a ficha de NPC que o dono do sistema monta (Atributos e Perícias rolam o teste na mesa)

**4g — imagem de fundo no tabuleiro** (pedido do autor em 2026-12-04; branch `feat/fase-4g-fundo-tabuleiro`)
- [x] O Mestre envia um mapa (JPG/PNG/WebP, até 5MB) que fica por baixo da grade, para todos, em tempo real
- [x] Ferramenta "Mapa": arrastar move o mapa (encaixa nas casas), −/+ ou número de casas muda o tamanho, trocar mantém o ajuste, tirar com confirmação
- [x] Grade opcional (o mapa pode ter a sua)
- [x] Várias cenas por mesa (trocar de mapa sem perder o anterior) e névoa de guerra (branch `feat/cenas-e-nevoa`): painel **Cenas** do Mestre (preparar escondido, mostrar a todos, levar as peças) e ferramenta **Névoa** (revelar/cobrir; só visual)

**4h — conteúdos de jogo e bestiário**
- [x] Bestiário (branch `feat/fase-4h-bestiario`): criaturas salvas do Mestre (nome, Vida, imagem, anotações), colocadas pela aba Peças; anotações só para o Mestre
- [x] NPCs (branch `feat/npcs`; substituído pelo menu próprio da 4j): Tipo Personagem/NPC na ficha, ficha de NPC (Secundário e Importante), filtro na lista e em Peças, Vida escondida dos jogadores
- [x] Fichas do bestiário (branch `feat/fichas-do-bestiario`): Monstro comum, Mini-chefe e Chefão (fichas do sistema), ataques que rolam o dano, habilidades de Pulso com usos marcados na peça, efeitos especiais da referência
- [x] Brasa na mesa (branch `feat/brasa-aprimoramento`): barra de Brasa na peça e na ficha, **Aprimorar** gasta Centelha + Brasa e rola o dano do aprimoramento (regra provisória)
- [x] Conteúdos (branch `feat/conteudos`): painel **Campanha** com textos e imagens que o Mestre revela para todos ou para jogadores escolhidos
- [x] Registro da aventura (branch `feat/registro-da-aventura`): aba **Registro** no painel Campanha, escrito por todos; autor ou Mestre editam

**4i — combate no tabuleiro** (pedido do autor em 2026-12-05; um PR por item, nesta ordem)

Decisões do autor: a regra de usar habilidade fica como está (confirmada); a morte vale **só para a peça na mesa**; a ordem da batalha vem da **Iniciativa da ficha** (empate: maior DES; o Mestre digita a das criaturas e pode reordenar; mudou em 2026-12-12: a iniciativa é um teste de DES, ver 4j); efeitos por rodada agem no **início do turno do alvo**; com obstáculos, o que o jogador já viu fica em **penumbra**.
- [x] Escudo, dano/cura e efeitos (buffs/debuffs) com Vida/Centelha máx. ± e vantagem/desvantagem nos testes (branch `feat/mesa-efeitos`)
- [x] Morte (Vida 0 → o Mestre decide; caveira na peça, nome riscado em Peças) e tamanho das peças de 1×1 a 5×5, também pela alça do canto, e cópias de qualquer peça (clonagem) (branch `feat/mesa-morte-e-tamanho`)
- [x] Régua de distância estilo Owlbear, vista por todos em tempo real, e **Ctrl+Z** nos desenhos (branch `feat/mesa-regua`)
- [x] Fila de iniciativa e rodadas (finalizar ação, passar rodada, automática quando todos agiram, finalizar batalha) + duração e dano/cura por turno dos efeitos (branch `feat/mesa-combate`)
- [x] Névoa: pincel circular do Mestre e raio de visão por peça (branch `feat/nevoa-pincel-e-visao`)
- [x] Névoa: obstáculos com linha de visão e penumbra do que já foi visto (branch `feat/nevoa-obstaculos`)

### Fase 5 — Infra
- [x] `docker compose` de produção numa VM só, com HTTPS (Caddy), backups diários do Postgres, fotos em disco (sem Supabase) e importação dos dados do Supabase (branch `infra/producao-oracle`; [DEPLOY.md](./DEPLOY.md))
- ~~Setup inicial: o primeiro acesso cria o Admin~~ — **não precisa** (decidido pelo autor em 2026-12-06): cada usuário cuida das suas fichas, mesas e sistemas; não há área de administração
- [x] Acesso dos jogadores **só por link** (D2): Cloudflare Tunnel no PC (sem portas abertas) ou Caddy numa nuvem (branch `infra/hospedagem-pc`)
- [x] Rate limiting e helmet (branch `fix/seguranca-sessao`)

### Fase 6 — Sistemas de RPG e futuro

**6a — aba Sistemas de RPG** (branch `feat/fase-6a-sistemas`; pedido do autor em 2026-12-04)
- [x] Aba **Sistemas**: o oficial (RPG Maker, com o livro de regras montado do código), os seus e os da comunidade (públicos)
- [x] Criar, editar, excluir (se nenhuma mesa usar) e **fazer uma cópia** de qualquer sistema visível
- [x] Cada sistema tem descrição, **livro de regras** (Markdown), **regra de teste** (tabela d20, d20 + valor, d100 abaixo do valor, 2d6 por faixas) e **rolagens rápidas** (botões no chat da mesa)
- [x] O sistema é escolhido ao **criar a mesa** e pode ser trocado pelo Mestre; os testes da mesa seguem a regra do sistema
- [x] Fichas separadas por sistema (branch `feat/fichas-por-sistema`): cada ficha é de um sistema, filtro na lista, a mesa só aceita fichas do sistema dela
- [x] Ficha com campos próprios por sistema (branch `feat/ficha-por-sistema`): o sistema define campos (Atributo, Perícia, Recurso, Número, Texto) que se somam à ficha base; aba **Ficha do sistema** na ficha e seção no painel Ficha da mesa (testes e recursos)
- [x] O sistema escolhe quais partes da ficha base do RPG Maker aparecem (branch `feat/sistemas-partes-da-ficha`): Arquétipo, Atributos, Perícias e Habilidades; sem os Atributos, um Recurso do sistema vira a Vida da peça na mesa
- [x] Sistemas prontos (branch `feat/sistemas-prontos`): D&D 5ª edição (SRD 5.1) e Chamado de Cthulhu (7ª edição), só leitura e copiáveis; regras de teste `D20_MODIFICADOR` e `D20_DADOS_ATRIBUTO`; perícia ligada a um atributo. Ordem Paranormal entrou e saiu (branch `feat/sistemas-so-gratis`): ficam só os de regras oficiais grátis

**6b — Fichas montadas pela tela** (definido em 2026-12-06; o autor pediu que eu definisse o que os usuários fariam; feito em 2026-12-13, 4 PRs)

Os campos próprios dos sistemas (6a) já deixam criar Atributo, Perícia, Recurso, Número e Texto, e os sistemas públicos e as cópias já servem de modelo para outros jogadores. O que falta para montar uma ficha de verdade pela tela:
- [x] **Tipos de campo novos, simples** (branch `feat/campos-marcador-escolha-marcas`): **Marcador** (sim/não: Inspiração, condições), **Escolha** (lista de opções: classe, raça, alinhamento) e **Marcas** (N bolinhas: testes contra a morte, níveis de exaustão)
- [x] **Seções e prévia** (branch `feat/secoes-e-previa`): o dono cria seções com nome (Combate, Magias, Equipamento) e põe os campos nelas, na ordem que quiser (hoje a ficha agrupa por tipo); ordenar arrastando; **prévia ao vivo** da ficha ao lado do editor (no celular, uma aba "Prévia")
- [x] **Campos com fórmula** (branch `feat/campos-com-formula`): **Calculado** (só leitura, a partir de outros campos: modificador = (FOR − 10) / 2, Defesa = 10 + AGI) e **Rolagem** (dados que usam campos, ex.: Ataque = 1d20 + FOR; na mesa, tocar rola no chat). A fórmula é conferida no servidor, como as rolagens de hoje
- [x] **Listas** (branch `feat/listas-na-ficha`): linhas repetidas com colunas (Armas: nome, dano, alcance; Magias: nome, custo, efeito); cada linha pode ter a sua rolagem

**6c — Mundos** (pedido do autor em 2026-12-06: "Mundos separados (faça)")

Um **Mundo** é o cenário de uma ou mais campanhas, criado pelo Mestre: nome, descrição e o **livro do mundo** (Markdown: lugares, povos, história). As mesas, as fichas e as criaturas podem pertencer a um mundo, para campanhas diferentes não se misturarem.
- [x] Mundos (branch `feat/mundos`): aba **Mundos** (criar, editar, excluir), livro do mundo; a mesa escolhe o mundo (ao criar e nas configurações); os jogadores das mesas de um mundo leem o livro dele; a página do mundo mostra as mesas
- [x] Fichas e criaturas por mundo (branch `feat/mundos-fichas`): a ficha e a criatura do bestiário podem ser de um mundo; filtro por mundo nas listas; a mesa de um mundo só aceita fichas desse mundo (ou sem mundo) e o painel Peças mostra as criaturas dele
