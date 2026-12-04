# CLAUDE.md — RPG Maker

Guia de contexto para trabalhar neste repositório. Itens marcados **(a confirmar)** são interpretações ainda não validadas com o autor.

## 0. Regras de trabalho (definidas pelo autor)

- **Branches + PRs:** nunca commitar direto na `main`. Branch por tarefa (`feat/`, `fix/`, `refactor/`, `docs/`, `infra/`, `test/`) e PR para a `main`.
- **Em partes:** a refatoração segue as fases de [docs/dev/ROADMAP.md](docs/dev/ROADMAP.md). Cada PR deixa o app funcionando.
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
├── backend/            Node 22 + Express 5 + Prisma 6 + PostgreSQL — JavaScript CommonJS (sem TS)
│   ├── server.js       entrypoint (app.listen)
│   ├── prisma/         schema.prisma, migrations/, seed.js (arquétipos, skills, perícias)
│   └── src/
│       ├── app.js      monta middlewares, /docs (Swagger) e rotas
│       ├── routes/     **toda a lógica fica aqui** (rota → Prisma direto, sem controllers/services)
│       ├── middlewares/ auth (JWT em cookie `token`), upload (multer, memória, 5MB, jpg/png/webp)
│       ├── auth/       Google OAuth (passport)
│       ├── lib/        singletons prisma e supabase
│       ├── services/   mail.js (Resend; sem chave, só faz log no console)
│       └── tests/      Jest + Supertest (integração com banco real, .env.test)
├── frontend/           Vue 3 + TS + Vite 7 + Pinia + Vue Router 5 + Tailwind v4 + axios + marked
│   └── src/
│       ├── api/        um objeto por recurso (authApi, charactersApi...) sobre axios.instance
│       ├── stores/     Pinia setup-stores: auth, character, theme
│       ├── views/      auth/*, characters/{List,Details,Edit}View, settings/
│       ├── components/ character/ (cards, modais, NavTabs, tabs/*), ui/ (Toast, NumberField)
│       ├── composables/ useToast (estado global em módulo), usePhotoUpload
│       ├── layouts/    AppLayout (navbar), AuthLayout
│       └── types/      auth.types, character.types
└── docker-compose.yaml db (postgres 16) + adminer + backend + frontend (o override usa Dockerfile.dev na 5173)
```

### Fluxos principais
- **Auth:** registro → e-mail de verificação (Resend) → login define um cookie HttpOnly `token` (JWT, 1h, sem refresh). O axios usa `withCredentials`. O guard do router chama `fetchMe()` se ainda não tem usuário.
- **Personagem:** `CharacterEditView` serve para criar e editar (`/characters/new` e `/characters/:id/edit`). O formulário é um objeto *flat* único. Ao salvar, a view faz `create`/`update`, depois `persistSkills` (uma chamada por skill: criar/editar/remover) e por fim o upload da foto.
- **Detalhes:** `CharacterDetailsView` usa as abas de `components/character/tabs/*`. A aba "Status" fica oculta na visualização porque o status aparece dentro de Atributos.
- **Ownership:** todas as rotas de personagem filtram por `userId` do JWT.

### Endpoints
`/auth/*` (register, login, logout, me, google, google/callback, verify-email, resend-verification, forgot-password, reset-password) ·
`/characters` (CRUD paginado, `limit` padrão 6) · `/characters/:id/skills[/:skillId]` · `/characters/:id/photo` ·
`/classes`, `/classes/:id` (com skills) · `/proficiencies` · `/user/me`, `/user/name`, `/user/password`.

## 4. Comandos

```bash
# Tudo via Docker (raiz). Usa .env da raiz; o override sobe o frontend em modo dev na :5173
docker compose up --build            # backend :3000, docs :3000/docs, adminer :8080

# Backend (não há script start/dev no package.json)
cd backend && npx prisma migrate dev && npx prisma db seed && node server.js
npm test                             # precisa de backend/.env.test (gitignored) com banco de teste

# Frontend
cd frontend && npm run dev
npm run test:run | npm run type-check | npm run lint | npm run build
```

Variáveis usadas no código mas **ausentes** do `.env.example`/README: `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

## 5. Convenções observadas

- Commits no padrão Conventional Commits (`feat:`, `fix:`, `style:`, `refactor:`, `docs:`…). Daqui em diante, trabalho sempre via branch + PR (ver seção 0).
- Rotas do backend: blocos separados por `/* ===== NOME ===== */`, respostas de erro sempre `{ message: string }` em PT-BR, `try/catch` por rota com `console.error`.
- Frontend: `<script setup lang="ts">`, alias `@/`. O interceptor do axios converte erros em `Error(message)` (usa a mensagem do backend ou uma mensagem amigável por status). Feedback ao usuário via `useToast()`.
- Tema dark/light: classe `.dark` no `<html>` + CSS vars (`--bg-page`, `--bg-surface`, `--text-primary`…) em `assets/main.css`. Cor de destaque **amber** (`#f59e0b`). Mobile-first.

## 6. Dívida técnica e bugs conhecidos (levantamento inicial, 2026-12-04)

**Backend**
- Sem camadas: rotas acessam o Prisma diretamente, não há validação de entrada (nenhum zod/joi) e os helpers `build*Data` repassam campos sem tipar (`name.trim()` quebra se o valor não for string).
- **IDOR em skills:** `PUT/DELETE /characters/:cid/skills/:sid` verificam o dono do personagem, mas não se a skill pertence a esse personagem.
- `POST /auth/resend-verification` nunca responde no caminho de sucesso, então a requisição fica pendurada.
- `reset-password`: o token é gerado com validade de 6h, a busca exige `expires > agora + 1h` e o e-mail diz "30 minutos". As três coisas são inconsistentes.
- `characters.routes.js` tem um `GET /` duplicado (o de proficiências, código morto). `/auth/me` e `/user/me` são duplicados.
- Create/update de personagem + proficiências sem `$transaction`. O `PUT` engole o erro sem log.
- `GET /classes/:id` responde 200 com `null` quando não encontra e 500 quando o id é inválido.
- O login revela se o e-mail existe. Não há rate limiting nem helmet. O domínio do cookie é hardcoded. O `failureRedirect` do Google é relativo ao backend.
- `dotenv` só é carregado dentro de `services/mail.js`, que é requerido *depois* de `google.strategy.js`. Rodando local sem Docker, o Google OAuth fica desabilitado.
- O Swagger não tem nenhuma anotação `@swagger`, então a doc fica vazia; os schemas estão desatualizados (`experience`, `size`) e a versão também (1.7.0).
- Dockerfile: `npm ci --only=production` + `npx nodemon` (que é devDependency) e roda o seed a cada start.
- O helper de teste `clearDatabase` não apaga `characterSkill`.

**Frontend**
- `CharacterEditView.vue` (~600 linhas) concentra todas as abas inline em vez de reaproveitar componentes, e **faz o upload da foto duas vezes** (blocos duplicados).
- **XSS:** `TabHistory` usa `v-html` com `marked` sem sanitização.
- O tema claro quebra em várias telas: os estilos misturam classes fixas `bg-slate-*`/`text-slate-*` (só dark) com as CSS vars.
- Helpers duplicados: `categoryLabel`, `skillTypeLabel/Style` e o rótulo da fórmula de Centelha aparecem em 3+ arquivos. O tipo `ClassDetailModal.Skill` duplica `ClassSkill`.
- `api/axios.api.ts` é uma cópia morta de `auth.api.ts`.
- `NavTabs` expõe `activeTab` via `defineExpose`/ref do template (frágil); `v-model` seria o caminho natural.
- Typos de classe Tailwind: `smgrid-cols-2`, `-slate-800` (o modal de exclusão fica sem fundo), `rouded-lg`, `-items-start`.
- No guard do router, `'reset-password'` está sem `/` na lista de rotas liberadas para usuário logado.
- O store pede `limit=5` e o backend tem padrão 6. `AttributeBar` escala por 100, mas o comentário diz que o máximo é 20.
- "Nível" vs "Grau" inconsistentes na UI.
- Poucos testes (3 no frontend, 2 suítes no backend).
