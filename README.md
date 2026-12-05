# ⚔️ RPG Maker

Aplicação fullstack para criação e gerenciamento de **fichas de personagem de um sistema de RPG de mesa autoral**. Cada jogador cria sua conta e monta fichas completas com atributos, status, perícias, habilidades por classe, foto e história em Markdown.

> O nome "RPG Maker" se refere ao app de fichas, não a uma ferramenta de criação de jogos digitais.

## 🎲 Sobre o sistema

Ambientação sombria em um **mundo em queda**. Todo personagem pertence a um de três **arquétipos**:

| Arquétipo | Foco | Centelha |
|---|---|---|
| **Ashen** | Força | (FOR + POD) / 2 |
| **Shard** | Velocidade | (DES + POD) / 2 |
| **Lumen** | Magia | (INT + POD) / 2 |

- **Atributos:** Força, Destreza, Constituição, Inteligência, Educação, Presença e Poder.
- **Recursos:** **Centelha** é gasta para usar habilidades, **Brasa** para aprimorá-las, e há ainda Vida, Alma, Iniciativa e Movimento.
- **Progressão:** o **Grau** é o nível do personagem e começa em 0. A moeda do mundo é o **Luminar**.
- **Perícias:** 31, agrupadas em Combate, Sobrenatural, Investigação, Social, Prática e Especial.

## ✨ Funcionalidades

- Autenticação com email/senha e Google OAuth
- Verificação de email e recuperação de senha
- CRUD completo de personagens, com foto
- Ficha com dados gerais, atributos, status, perícias e história
- Habilidades fixas de cada classe + habilidades próprias do personagem
- História formatada em Markdown
- Modal de detalhes da classe com habilidades
- Tema dark/light persistido
- Interface mobile-first

---

## 🛠️ Stack

| Camada | Tecnologias |
|---|---|
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router, Tailwind CSS v4 |
| Backend | Node.js 22, NestJS 11, TypeScript, Prisma, PostgreSQL |
| Auth | JWT (cookie HttpOnly), Passport, Google OAuth |
| Email | Resend |
| Arquivos | Supabase Storage (fotos dos personagens) |
| Testes | Jest + Supertest (backend: unitários e integração), Vitest + Vue Test Utils (frontend) |
| Infra | Docker, Docker Compose, Nginx |

---

## 🚀 Rodando o projeto

### Pré-requisitos

- [Node.js 20+](https://nodejs.org)
- [Docker](https://docker.com) (para rodar com Docker)
- [PostgreSQL](https://postgresql.org) (para rodar localmente sem Docker)

---

### Opção 1 — Docker (recomendado)

A forma mais simples. Sobe backend, frontend e banco com um comando.

```bash
# Clone o repositório
git clone https://github.com/matheusn3silva/rpgmaker.git
cd rpgmaker

# Copie e configure as variáveis de ambiente (um único .env na raiz)
cp .env.example .env
# Edite .env com suas credenciais (veja a tabela abaixo)

# Suba os containers
docker compose up --build
```

Ao subir, o backend aplica as migrations e roda o seed automaticamente (arquétipos, habilidades de classe e perícias).

O `.env.example` já vem pronto para o **ambiente de teste local**: dá para subir sem editar nada. Nesse modo:
- Um usuário de demonstração já existe: **`teste@rpgmaker.local` / `teste123`**, com 3 personagens (um de cada arquétipo).
- Os e-mails (confirmação, redefinição de senha) não saem para a internet: eles aparecem no **Mailpit**.
- As fotos ficam salvas em `backend/uploads/` (sem precisar do Supabase).

Acesse:
- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- API Docs: http://localhost:3000/docs
- Mailpit (caixa de e-mail de teste): http://localhost:8025
- Adminer (visualizar o banco): http://localhost:8080

Para parar: `docker compose down`. Para apagar também o banco de teste: `docker compose down -v`.

---

### Opção 2 — Local (sem Docker)

**Backend:**

```bash
cd backend
cp ../.env.example .env
# Configure o .env com sua DATABASE_URL e demais variáveis

npm install
npx prisma migrate dev   # cria as tabelas
npx prisma db seed       # popula arquétipos, habilidades e perícias
npm run start:dev       # API com recarga automática (NestJS)
```

**Frontend:**

```bash
cd frontend
echo "VITE_API_URL=http://localhost:3000" > .env

npm install
npm run dev
```

---

## ⚙️ Variáveis de ambiente

No Docker, todas ficam no `.env` da raiz. Rodando localmente, as do backend ficam em `backend/.env`.

### Backend

| Variável | Descrição | Obrigatório |
|---|---|---|
| `DATABASE_URL` | URL de conexão PostgreSQL | ✅ |
| `DIRECT_URL` | URL direta do PostgreSQL usada pelas migrations (no Supabase é a conexão sem pooler; localmente pode ser igual à `DATABASE_URL`) | ✅ |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciais do container do banco (só Docker) | ✅ Docker |
| `JWT_SECRET` | Segredo para assinar os tokens JWT | ✅ |
| `FRONTEND_URL` | URL do frontend (para CORS e emails) | ✅ |
| `RESEND_API_KEY` | Chave da API do Resend para emails | ✅ produção |
| `EMAIL_FROM` | Endereço de origem dos emails | ✅ |
| `GOOGLE_CLIENT_ID` | Client ID do Google OAuth | ⚠️ opcional |
| `GOOGLE_CLIENT_SECRET` | Secret do Google OAuth | ⚠️ opcional |
| `GOOGLE_CALLBACK_URL` | URL de callback do Google OAuth | ⚠️ opcional |
| `SUPABASE_URL` | URL do projeto Supabase (upload de fotos). Sem ela, as fotos ficam em disco | ⚠️ opcional |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave service role do Supabase | ⚠️ opcional |
| `UPLOAD_DIR` / `PUBLIC_API_URL` | Pasta das fotos em disco (padrão `uploads`) e URL pública da API usada nos links delas | ❌ |
| `SMTP_HOST` / `SMTP_PORT` | Servidor SMTP usado quando não há `RESEND_API_KEY` (no ambiente de teste, o Mailpit) | ❌ |
| `SEED_DEMO` | `true` cria o usuário de demonstração (só no ambiente de teste) | ❌ |
| `NODE_ENV` | `production` ativa cookies seguros no domínio de produção | ❌ |
| `COOKIE_DOMAIN` | Domínio do cookie de sessão (ex.: `.meudominio.com`). Sem ela, usa `.rpgmaker.net.br` em produção | ❌ |
| `PORT` | Porta do servidor (padrão: 3000) | ❌ |

> Sem `RESEND_API_KEY` nem `SMTP_HOST`, os emails não são enviados: o conteúdo (incluindo os links de verificação) aparece no log do backend.

### Frontend (`frontend/.env`)

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da API (ex: http://localhost:3000) |

---

## 🗂️ Estrutura do projeto

```
rpgmaker/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Models do banco de dados
│   │   ├── migrations/        # Histórico de migrations
│   │   └── seed.js            # Dados fixos do sistema (arquétipos, habilidades, perícias)
│   ├── src/                   # NestJS (TypeScript) — ver docs/dev/BACKEND.md
│   │   ├── config/            # Variáveis de ambiente (tipadas e validadas)
│   │   ├── common/            # Autenticação global, erros e validação
│   │   └── modules/           # auth, users, characters, classes, proficiencies, mail, storage
│   └── test/                  # Testes de integração (API completa + banco)
│
├── frontend/
│   └── src/
│       ├── api/               # Instância Axios e serviços de API
│       ├── components/        # Componentes reutilizáveis
│       ├── composables/       # Lógica reutilizável (useToast, usePhotoUpload)
│       ├── layouts/           # AppLayout e AuthLayout
│       ├── router/            # Rotas e navigation guards
│       ├── stores/            # Estado global (Pinia)
│       ├── tests/             # Testes unitários (Vitest)
│       ├── types/             # Interfaces TypeScript
│       └── views/             # Páginas da aplicação
│
├── docs/dev/                  # Documentação técnica (roadmap, changelog dev)
├── CHANGELOG.md               # Novidades para os usuários
└── docker-compose.yaml        # Orquestração dos containers
```

---

## 🔌 API — Endpoints principais

### Autenticação
| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/auth/register` | Cadastro de usuário |
| `POST` | `/auth/login` | Login com email e senha |
| `POST` | `/auth/logout` | Logout |
| `GET` | `/auth/me` | Dados do usuário logado |
| `GET` | `/auth/google` | Inicia login com Google |
| `POST` | `/auth/forgot-password` | Solicita redefinição de senha |
| `POST` | `/auth/reset-password` | Redefine a senha |
| `GET` | `/auth/verify-email` | Verifica o email |
| `POST` | `/auth/resend-verification` | Reenvia o email de verificação |

### Personagens
| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/characters?page=&limit=` | Lista personagens do usuário (paginado) |
| `POST` | `/characters` | Cria um personagem (com atributos, status e perícias) |
| `GET` | `/characters/:id` | Busca a ficha completa |
| `PUT` | `/characters/:id` | Atualiza um personagem |
| `DELETE` | `/characters/:id` | Remove um personagem |
| `POST` | `/characters/:id/photo` | Envia a foto (multipart, campo `photo`, até 5MB) |
| `POST` | `/characters/:id/skills` | Cria uma habilidade própria |
| `PUT` / `DELETE` | `/characters/:id/skills/:skillId` | Edita ou remove uma habilidade própria |

### Classes, perícias e usuário
| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/classes` | Lista todas as classes |
| `GET` | `/classes/:id` | Busca classe com habilidades |
| `GET` | `/proficiencies` | Lista as perícias por categoria |
| `PUT` | `/user/name` | Altera o nome do usuário |
| `PUT` | `/user/password` | Altera a senha |

Todas as rotas, exceto as de `/auth`, exigem o cookie de sessão.

---

## 🧪 Testes

```bash
# Backend (Jest + Supertest)
cd backend
npm run test:unit         # testes unitários (não precisam de banco)
npm run test:e2e          # testes de integração (precisam do banco de teste)
npm test                  # os dois
npm run test:coverage     # com relatório de cobertura

# Frontend (Vitest)
cd frontend
npm run test:run          # roda todos os testes
npm run test:coverage     # com relatório de cobertura
```

Os testes de integração do backend usam um banco real: crie `backend/.env.test` com `DATABASE_URL`, `DIRECT_URL` e `JWT_SECRET` apontando para um banco **separado** para testes (ele é limpo a cada teste). Na primeira vez, rode `npx prisma generate`.

Com o Docker rodando, dá para usar o próprio container: `docker exec rpgmaker-db psql -U rpgmaker -c "CREATE DATABASE rpgmaker_test"` e, no `.env.test`, `postgresql://rpgmaker:rpgmaker@localhost:5432/rpgmaker_test`.

---

## 📚 Documentação

- [CHANGELOG.md](CHANGELOG.md): novidades de cada versão, para os usuários.
- [docs/dev/CHANGELOG.md](docs/dev/CHANGELOG.md): mudanças técnicas, com onde e por quê.
- [docs/dev/ROADMAP.md](docs/dev/ROADMAP.md): plano de refatoração e próximas funcionalidades.
- [docs/dev/BACKEND.md](docs/dev/BACKEND.md): arquitetura do backend (NestJS) e como criar módulos.
- [docs/dev/DEPLOY.md](docs/dev/DEPLOY.md): como pôr em produção numa máquina só (Docker + HTTPS + backup).

Todo Pull Request roda o CI (testes, type-check, build e imagens Docker) no GitHub Actions.

## 🤝 Contribuindo

1. Crie uma branch a partir da `main`: `feat/…`, `fix/…`, `refactor/…` ou `docs/…`.
2. Use commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
3. Atualize os changelogs e abra um Pull Request para a `main`.

---

## 📄 Licença

MIT