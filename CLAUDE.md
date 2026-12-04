# CLAUDE.md — RPG Maker

Guia de contexto para trabalhar neste repositório. Itens marcados **(a confirmar)** são interpretações ainda não validadas com o autor.

## 0. Regras de trabalho (definidas pelo autor)

- **Branches + PRs:** nunca commitar direto na `main`. Branch por tarefa (`feat/`, `fix/`, `refactor/`, `docs/`, `infra/`, `test/`) e PR para a `main`.
- **Em partes:** a refatoração segue as fases de [docs/dev/ROADMAP.md](docs/dev/ROADMAP.md). Cada PR deixa o app funcionando.
- **Só em desenvolvimento por enquanto:** nada é publicado (deploy) até o autor decidir que o app está numa fase boa. Ele valida cada passo no ambiente de teste local (Docker).
- **A cada ajuste, explicar ao autor onde foi alterado e por quê.**
- **Duas documentações, sempre atualizadas no mesmo PR:**
  - [CHANGELOG.md](CHANGELOG.md): para **usuários/jogadores**, linguagem simples, sem jargão técnico.
  - [docs/dev/CHANGELOG.md](docs/dev/CHANGELOG.md): **técnico**, no formato Onde / O quê / Por quê / Impacto.
- **Testes unitários** para toda regra de negócio criada ou movida.
- **README:** só melhorar o modelo atual, sem reestruturar e sem deixar gigante.

## 1. O que é o projeto

Aplicação web fullstack para **criar e gerenciar fichas de personagem** de um **sistema de RPG de mesa autoral (homebrew)**. Não é uma ferramenta para fazer jogos digitais (apesar do nome "RPG Maker"). Cada usuário tem sua conta e seus personagens. Não existe ainda conceito de mesa, campanha ou mestre.

**Direção (confirmada em 2026-12-04):** hoje o app atende **uma mesa específica**. Os próximos passos são:
- Criar a **Mesa**: um **tabuleiro virtual** com tokens de personagens e monstros, para sessões dinâmicas. Tem papéis (Mestre com permissão total; cada jogador com seu personagem) e chat.
- Ao clicar numa perícia, o jogador escolhe o dado e a rolagem cai automaticamente no chat. A mecânica da rolagem ainda será definida.
- Fazer um redesign com tema claro e escuro.
- Reescrever o backend em **TypeScript + NestJS** (decidido), mantendo o Prisma e migrando módulo a módulo.
- Hospedagem: os jogadores acessam **só por link**, sem VPN. Onde o banco fica ainda será decidido.
- No futuro: **fichas customizáveis pela tela** e **mundos separados**.

- Produção: domínio `rpgmaker.net.br` (cookie com `domain: .rpgmaker.net.br`). O frontend fica na Vercel (`frontend/vercel.json`). Banco e storage ficam no Supabase (Postgres com `directUrl` + bucket `rpg-assets`). O backend roda em produção, mas não em Docker, porque o autor não quer pagar VM. Há uma avaliação de on-premise com VPN (ver ROADMAP, decisão D2).
- Repositório: `github.com/matheusn3silva/rpgmaker`. Versão atual: v1.9.1.
- Idioma: **interface, mensagens de erro e commits em PT-BR**; identificadores de código em inglês (com alguns comentários em PT).

## 2. Tema e sistema de jogo (interpretação)

**Ambientação:** dark fantasy / horror sobrenatural num **"mundo em queda"**. As descrições das classes falam de "um mundo em queda e terror". Perícias como *Armas de Fogo*, *Dirigir*, *Atualidades* e *Usar Bibliotecas* indicam uma época **contemporânea/moderna**, não medieval **(a confirmar)**.

**Inspirações aparentes:** atributos e perícias lembram *Call of Cthulhu* / *Ordem Paranormal* (EDU, POD, PRE, Ocultismo, Psicologia, Usar Bibliotecas). A economia de ações (Ação / Bônus / Reação) e o dano em dados (1d8) lembram *D&D 5e*.

### Glossário do domínio (PT ⇄ código)

| Termo no jogo | Código | Notas |
|---|---|---|
| Arquétipo / Classe | `RPGClass`, enum `ArchetypeType` | São só 3, fixos no seed, com `archetype` único |
| **Ashen** | `ASHEN` | Força bruta. Centelha = (FOR + POD) / 2 |
| **Shard** | `SHARD` | Velocidade/agilidade, sombras. Centelha = (DES + POD) / 2 |
| **Lumen** | `LUMEN` | Magia/conhecimento sobrenatural, elementos. Centelha = (INT + POD) / 2 |
| Grau (de Força) | `Character.level` | Nível; começa em **0**. A UI mistura "Grau" e "Nível", o termo correto é **Grau** |
| Atributos | `CharacterAttributes` | FOR `strength`, DES `dexterity`, CON `constitution`, INT `intelligence`, EDU `education`, PRE `presence`, POD `power`. Padrão 10 |
| Pontos de Vida / Vitalidade | `status.vitality` | Padrão 20 |
| **Centelha** (PS) | `status.spark`, `sparkCost` | Recurso gasto para usar habilidades. Hoje é digitada manualmente; **deve passar a ser calculada** como `floor((ATRIBUTO_DO_ARQUÉTIPO + POD) / 2)`, arredondando para baixo (confirmado) |
| **Brasa** (PE) | `status.embers`, `emberCost` | Recurso gasto para **aprimorar** uma habilidade (`upgradeDescription`) |
| Alma | `status.soul` | Padrão 0. Significado mecânico **pendente**: o autor vai verificar. Manter manual até lá |
| Iniciativa, Movimento | `status.initiative`, `status.movement` | Valores manuais, sem fórmula (confirmado). O mesmo vale para Vida |
| Moedas **Luminar** | `Character.coins` | Moeda do mundo |
| Perícias / Proficiências | `Proficiency` + `CharacterProficiency.value` | 31 fixas no seed, em 6 categorias: COMBATE, SOBRENATURAL, INVESTIGACAO, SOCIAL, PRATICA, ESPECIAL. Máximo recomendado de 18 |
| Habilidades de classe | `Skill` (ligada a `RPGClass`) | Fixas no seed, 2 por arquétipo (1 PASSIVA + 1 ATIVA_REACAO) |
| Habilidades do personagem | `CharacterSkill` | Criadas pelo jogador; hoje sempre `ATIVA_ACAO` |
| Tipos de habilidade | enum `SkillType` | PASSIVA, ATIVA_ACAO (Ação), ATIVA_BONUS (Bônus), ATIVA_REACAO (Reação) |
| História | `Character.history` | Markdown, renderizado com `marked` |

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
│   │   └── modules/    auth, users, characters (domain/ = regras de jogo puras), classes, proficiencies, mail, storage
│   ├── test/           e2e (Jest + Supertest, app completo + Postgres real)
│   └── server.js       atalho de compatibilidade → dist/main.js (exige `npm run build`)
├── frontend/           Vue 3 + TS + Vite 7 + Pinia + Vue Router 5 + Tailwind v4 + axios + marked
│   └── src/
│       ├── api/        um objeto por recurso (authApi, charactersApi...) sobre axios.instance
│       ├── stores/     Pinia setup-stores: auth, character, theme
│       ├── views/      auth/*, characters/{List,Details,Edit}View, settings/
│       ├── components/ character/ (cards, modais, NavTabs, tabs/*), ui/ (Base* do design system, AppIcon, Toast)
│       ├── domain/     labels.ts (nomes de categorias, tipos de habilidade, arquétipos, atributos, "Grau")
│       ├── composables/ useToast (estado global em módulo), usePhotoUpload
│       ├── layouts/    AppLayout (navbar), AuthLayout
│       └── types/      auth.types, character.types
└── docker-compose.yaml db (postgres 16) + adminer + backend + frontend (o override usa Dockerfile.dev na 5173)
```

### Fluxos principais
- **Auth:** registro → e-mail de verificação (Resend) → login define um cookie HttpOnly `token` (JWT, 1h, sem refresh). O axios usa `withCredentials`. O guard do router chama `fetchMe()` se ainda não tem usuário.
- **Personagem:** `CharacterEditView` serve para criar e editar (`/characters/new` e `/characters/:id/edit`). O formulário é um objeto *flat* único. Ao salvar, a view faz `create`/`update`, depois `persistSkills` (uma chamada por skill: criar/editar/remover) e por fim o upload da foto.
- **Detalhes:** `CharacterDetailsView` usa as abas de `components/character/tabs/*`. A aba "Status" fica oculta na visualização porque o status aparece dentro de Atributos.
- **Ownership:** todas as rotas de personagem filtram por `userId` do JWT. Recursos aninhados também conferem o pai (skill ↔ personagem).
- **Centelha:** calculada no servidor em toda criação/edição (`SparkCalculator`). O payload não aceita `spark`. O frontend mostra uma prévia (`utils/spark.ts`), que precisa ficar igual à regra do backend.

### Endpoints
`/auth/*` (register, login, logout, me, google, google/callback, verify-email, resend-verification, forgot-password, reset-password) ·
`/characters` (CRUD paginado, `limit` padrão 6) · `/characters/:id/skills[/:skillId]` · `/characters/:id/photo` ·
`/classes`, `/classes/:id` (com skills) · `/proficiencies` · `/user/me`, `/user/name`, `/user/password`.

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

**Ambiente de teste (para o autor validar):** `docker compose up --build -d` na raiz, com o `.env` copiado do `.env.example`. O override liga o Mailpit (:8025), o seed demo (`teste@rpgmaker.local` / `teste123`) e as fotos em disco (`backend/uploads/`). O app fica em http://localhost:5173.

**Ambiente local deste PC (Windows):**
- O Docker Desktop está instalado. Se `docker` não estiver no PATH, use `export PATH="/c/Program Files/Docker/Docker/resources/bin:$PATH"`.
- Não há Node global. Existe um Node 22 portátil: use `export PATH="/c/Users/Manasi/AppData/Local/Programs/node-v22.23.5-win-x64:$PATH"`.
- Testes e2e: o `backend/.env.test` aponta para o banco `rpgmaker_test` do container `rpgmaker-db` (localhost:5432).
- Não chame `python`: o atalho da Microsoft Store trava o terminal.

## 5. Convenções observadas

- Commits no padrão Conventional Commits (`feat:`, `fix:`, `style:`, `refactor:`, `docs:`…). Daqui em diante, trabalho sempre via branch + PR (ver seção 0).
- Backend: controller → service → domain/mapper. Erros são exceções do Nest com mensagem em PT-BR; o filtro global garante `{ message, code? }`. Todo input passa por um DTO com `class-validator`. Toda rota é autenticada, exceto as marcadas com `@Public()`. Convenções completas em `docs/dev/BACKEND.md`.
- Frontend: `<script setup lang="ts">`, alias `@/`. O interceptor do axios converte erros em `Error(message)` (usa a mensagem do backend ou uma mensagem amigável por status). Feedback ao usuário via `useToast()`.
- Tema dark/light: classe `.dark` no `<html>` + CSS vars (`--bg-page`, `--bg-surface`, `--text-primary`…) em `assets/main.css`. Cor de destaque **amber** (`#f59e0b`). Mobile-first.

## 6. Dívida técnica e bugs conhecidos (levantado em 2026-12-04; os itens da Fase 1 já foram removidos)

**Backend** (a maior parte foi resolvida na Fase 2)
- Sem rate limiting nem helmet (fica para a Fase 5, quando o host/proxy for conhecido).
- `/auth/me` e `/user/me` são duplicados (mantidos por compatibilidade).
- E-mails não são normalizados (maiúsculas/minúsculas), por isso `Ana@x.com` ≠ `ana@x.com`. Normalizar exige migrar as contas existentes.
- A Mesa só existe no protótipo da branch `feat/table-rpg-sessions` (Express), que precisa ser reimplementada na Fase 4.

**Frontend**
- `CharacterEditView.vue` (~600 linhas) concentra todas as abas inline em vez de reaproveitar componentes.
- As telas da ficha (detalhes e edição, modais de classe e de habilidade) ainda usam classes fixas `bg-slate-*`, então o tema claro quebra nelas. Elas migram na Fase 3b para os tokens (ver docs/dev/FRONTEND.md).
- As telas da ficha ainda têm cópias de `categoryLabel` e `skillTypeLabel/Style`. A fonte única já existe em `domain/labels.ts`. O tipo `ClassDetailModal.Skill` duplica `ClassSkill`.
- `NavTabs` expõe `activeTab` via `defineExpose`/ref do template (frágil); `v-model` seria o caminho natural.
- Typos de classe Tailwind: `smgrid-cols-2`, `rouded-lg`, `-items-start`.
- `AttributeBar` escala por 100, mas o comentário diz que o máximo é 20. A lista pede 5 por página de propósito (`CHARACTERS_PER_PAGE`): somando o card "criar", a grade fica par.
- "Nível" ainda aparece na tela de detalhes (o termo certo é "Grau"; use `gradeLabel`).
- Testes do frontend: componentes base, labels, stores e utils. As telas da ficha ainda não têm testes. Testes que usam DOMPurify precisam de `// @vitest-environment jsdom`, porque o happy-dom não é compatível.
