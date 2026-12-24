# ⚔️ RPG Maker

Aplicação web fullstack para **jogar RPG de mesa online**, feita para um **sistema de RPG autoral**. Cada jogador cria sua conta e monta fichas completas (atributos, status, perícias, habilidades, foto e história). O Mestre abre uma **Mesa**: um tabuleiro virtual infinito, em tempo real, onde todos colocam suas peças, rolam testes, conversam no chat e acompanham o combate. Os jogadores entram só por um link de convite, do computador ou do celular.

> O nome "RPG Maker" se refere ao app de fichas e mesas, não a uma ferramenta de criação de jogos digitais.

## 🎲 Sobre o sistema

Ambientação sombria em um **mundo em queda**. As classes oficiais são três **arquétipos** (e cada um pode criar a sua, escolhendo o atributo da Centelha entre CON, DES e INT):

| Arquétipo | Foco | Centelha |
|---|---|---|
| **Ashen** | Resistência | (CON + POD) / 2 |
| **Shard** | Velocidade | (DES + POD) / 2 |
| **Lumen** | Magia | (INT + POD) / 2 |

- **Atributos:** Força, Destreza, Constituição, Inteligência, Educação, Presença, Tamanho e Poder.
- **Recursos:** **Centelha** é gasta para usar habilidades (que não falham), **Brasa** para aprimorá-las, e há ainda Vida, Alma e Movimento (Vida, Centelha, Brasa, Alma e Movimento são calculados pelos atributos na criação e depois mudam à mão, quando o personagem evolui). A iniciativa é um teste de DES feito na mesa.
- **Testes:** 1d20 contra a tabela do sistema (Normal, Bom e Extremo), com vantagem e desvantagem.
- **Progressão:** o **Grau** é o nível do personagem e começa em 0. A moeda do mundo é o **Luminar**.
- **Perícias:** 31, agrupadas em Combate, Sobrenatural, Investigação, Social, Prática e Especial.

## ✨ Funcionalidades

**Fichas**
- Personagens com foto, classe, atributos, status (calculados na criação e editáveis depois), perícias, habilidades da classe e próprias, inventário e história em Markdown
- Lista de personagens em cartões com o retrato grande, com busca pelo nome e filtros por sistema e mundo
- Exportar e importar personagens em arquivo

**Mesas (tabuleiro virtual em tempo real)**
- Convite por link; papéis de **Mestre** e jogador; chat (uma cor por jogador) e rolagens de dados calculadas no servidor (com vantagem `2d20kh1` e repetição `3#1d20+3`), com **dados 3D** girando no meio da mesa (d4 a d20; dá para desligar em Configurações) e cada dado desenhado com o seu formato no chat
- Tabuleiro infinito com **cenas** (cada uma com a sua configuração; o Mestre escolhe quais jogadores veem cada cena), mapa de fundo, grade opcional e **névoa de guerra** (retângulo ou pincel redondo, raio de **visão** de cada peça, **paredes** que bloqueiam a visão e **penumbra** do que já foi visto)
- Peças de personagens e criaturas: mover (uma ou **várias de uma vez**, como no Windows), **redimensionar** (1×1 a 5×5), **duplicar** (clonagem; também com **Ctrl+C** e **Ctrl+V**), Vida/Centelha/Brasa na peça; **dois toques** abrem a Ficha da peça, onde fica tudo dela
- **Combate:** a **Vida de todos** fica no canto do mapa (retratos com Vida e Centelha, como num jogo); qualquer jogador dá dano e cura em várias peças de uma vez (escolhidas no mapa ou nos retratos) e põe efeitos (ícones com duração, dano/cura por turno e "perde a vez") em qualquer peça; a **Defesa** física ou sobrenatural de criaturas e NPCs desconta o dano sozinha; escudo e morte decidida pelo Mestre; na batalha, os retratos seguem a ordem da fila, com a cor de cada jogador (criaturas em vermelho, NPCs em laranja), e o Mestre muda a ordem arrastando
- **Batalha:** **iniciativa** por teste (cada um rola a da sua peça e a ordem sai sozinha), rodadas que viram sozinhas, **Finalizar ação** (a espada na pedra) na sua vez e efeitos que agem a cada turno (sangramento, veneno, regeneração…)
- Testes ao tocar num atributo ou perícia, habilidades que gastam Centelha e Brasa (ou, nos outros sistemas, um Recurso da ficha, como Mana) e rolam o dano, habilidades com **alvos** (toque nas peças afetadas e o dano, a cura e o efeito vão para todas de uma vez; o uso aprimorado pode ter um efeito próprio), rolagens prontas
- **Desenhos** (com **Ctrl+Z**) e **régua** de distância que todos veem enquanto alguém mede
- Interface sob medida: **atalhos de teclado** para cada aba (configuráveis), Mesa com visual moderno em azul-marinho (claro ou escuro, acompanhando o tema): barra de cima só com ícones e dicas, painel à esquerda (a Ficha com as abas Atributos, Habilidades, Inventário e Combate; a Mesa com Jogadores e as configurações), chat e dados à direita e o mapa no meio, com a largura dos painéis ajustável e as explicações no **(i)** de cada painel; menus de cima que cada um fixa ou guarda em **Mais**, e **Ver como jogador** para o Mestre testar a névoa
- Painel **Campanha**: conteúdos revelados pelo Mestre e registro da aventura escrito por todos

**Mundos, sistemas, classes, NPCs, bestiário e conta**
- **Mundos:** o cenário das campanhas do Mestre, com o livro do mundo (lugares, povos, história). Mesas, fichas e criaturas podem ser de um mundo (a mesa de um mundo só aceita as fichas e criaturas dele), e quem joga numa mesa do mundo lê o livro
- **Sistemas de RPG:** o oficial, com livro de regras; prontos para usar (D&D 5ª edição SRD e Chamado de Cthulhu, que têm regras oficiais grátis); e os criados pelos usuários (com campos próprios na ficha, em seções, com fórmulas, rolagens e listas e com prévia ao vivo, e a escolha de quais partes da ficha do RPG Maker usar)
- **Classes:** as três oficiais do RPG Maker e as criadas pelos usuários (privadas ou públicas, com cópia), para o RPG Maker (com o atributo da Centelha) ou para qualquer sistema (nome, descrição e habilidades)
- **NPCs** do Mestre, com menu próprio, uma galeria de cartões na cor da categoria (Vilão, Aliado ou Neutro) e a ficha de NPC do sistema (no RPG Maker, Secundário ou Importante: segredos, relação, ganchos…; nos outros, os campos que o dono do sistema montou), colocados na mesa pela aba Peças
- **Bestiário** do Mestre: criaturas salvas numa galeria de cartões com imagem, colocadas na mesa com um toque. As fichas (Monstro comum, Mini-chefe e Chefão / Inteligente) e o combate dos NPCs seguem as do sistema: Defesa Física e Sobrenatural, Valor de Acerto, ataques e Habilidades de Pulso (com o aprimoramento de Pulso de Brasa), usadas na mesa com um toque
- Login com e-mail/senha ou Google, verificação de e-mail e recuperação de senha
- Temas claro e escuro (o visual moderno da Mesa, em azul-marinho, no app todo), roxo e madeira (clara e escura), com uma cor e um ícone para cada menu e um fundo animado com runas, dados e mapas aparecendo e sumindo (desligável); tutorial animado; feito primeiro para o celular

---

## 🛠️ Stack

| Camada | Tecnologias |
|---|---|
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router, Tailwind CSS v4, axios, marked + DOMPurify, three.js (dados 3D) |
| Backend | Node.js 22, NestJS 11, TypeScript, Prisma, PostgreSQL 16 |
| Tempo real | Socket.IO (avisos da mesa, a batalha e a régua) |
| Auth | JWT (cookie HttpOnly), Passport, Google OAuth |
| Email | Resend (produção), Mailpit (teste local) |
| Arquivos | Fotos e mapas em disco ou no Supabase Storage |
| Testes | Jest + Supertest (backend: unitários e integração), Vitest + Vue Test Utils (frontend) |
| Infra | Docker, Docker Compose, Nginx, Caddy ou Cloudflare Tunnel, GitHub Actions (CI) |

---

## 🚀 Rodando o projeto

### Pré-requisitos

- [Node.js 22+](https://nodejs.org)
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
│   │   └── modules/           # auth, users, characters, tables (mesas + tempo real), systems, worlds, classes, npcs, creatures, proficiencies, mail, storage
│   └── test/                  # Testes de integração (API completa + banco)
│
├── frontend/
│   └── src/
│       ├── api/               # Instância Axios e serviços de API
│       ├── components/        # Componentes (ficha, mesa/tabuleiro, sistemas, tutorial, ui)
│       ├── composables/       # Lógica reutilizável (useToast, useCharacterForm, useTableRealtime…)
│       ├── domain/            # Regras puras do app (testadas): tabuleiro, combate, régua, testes…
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
| `GET` / `POST` | `/classes` | Lista as classes que você pode usar (`?systemId=`) ou cria uma |
| `GET` / `PATCH` / `DELETE` | `/classes/:id` | Vê (com habilidades), edita ou exclui uma classe sua |
| `POST` | `/classes/:id/copy` | Faz uma cópia sua de uma classe |
| `GET` | `/proficiencies` | Lista as perícias por categoria |
| `PUT` | `/user/name` | Altera o nome do usuário |
| `PUT` | `/user/password` | Altera a senha |

### Mesas, sistemas, NPCs e bestiário (resumo)
| Rota | Para quê |
|---|---|
| `/tables`, `/tables/join`, `/tables/:id` | Criar, entrar por convite, ver e editar mesas |
| `/tables/:id/tokens[/:tokenId]` | Colocar, mover, redimensionar e tirar peças (`/move` move várias de uma vez; `/copy`, `/hit`, `/death`, `/effects` no combate) |
| `/tables/:id/combat` (`/initiative`, `/initiative/finish`, `/end-turn`, `/next-round`, `/entries`) | Batalha: rolar a iniciativa, começar e terminar, passar a vez e a rodada, organizar a fila |
| `/tables/:id/drawings`, `/scenes`, `/background` | Desenhos (com desfazer), cenas, névoa, paredes, penumbra e mapa de fundo |
| `/tables/:id/messages`, `/rolls` | Chat e rolagens |
| `/systems`, `/worlds`, `/npcs`, `/creatures` | Sistemas de RPG, mundos, NPCs e bestiário do usuário |
| WebSocket `/tables` | Avisos em tempo real da mesa aberta (Socket.IO) |

Todas as rotas, exceto as de `/auth`, exigem o cookie de sessão. A lista completa fica em http://localhost:3000/docs.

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
- [docs/dev/FRONTEND.md](docs/dev/FRONTEND.md): visual, temas e organização do frontend.
- [docs/dev/DEPLOY.md](docs/dev/DEPLOY.md): como pôr em produção numa máquina só (Docker + HTTPS + backup).

Todo Pull Request roda o CI (testes, type-check, build e imagens Docker) no GitHub Actions.

## 🤝 Contribuindo

1. Crie uma branch a partir da `develop`: `feat/…`, `fix/…`, `refactor/…` ou `docs/…`.
2. Use commits no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
3. Atualize os changelogs (e este README, se mudar uma funcionalidade ou tecnologia) e abra um Pull Request para a `develop`. A `main` recebe a `develop` quando sai uma versão.

---

## 📄 Licença

MIT