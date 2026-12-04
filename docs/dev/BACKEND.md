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
    ├── classes/            # arquétipos + habilidades de classe (só leitura)
    ├── tables/             # Mesas: membros (MESTRE/JOGADOR), convite, personagem escolhido
    │   └── domain/         # invite-code (gera/normaliza), table-policy (o que cada papel pode)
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

## Regras de jogo implementadas

| Regra | Onde | Teste |
|---|---|---|
| Centelha = `floor((ATRIBUTO_DO_ARQUÉTIPO + POD) / 2)` (ASHEN→FOR, SHARD→DES, LUMEN→INT) | `characters/domain/spark-calculator.ts` | `spark-calculator.spec.ts` |
| Defaults: atributos 10; Vida 20, Brasa 1, Alma 0, Iniciativa 0, Movimento 1 | `characters/domain/attributes.ts` | `character.mapper.spec.ts` |
| Convite da Mesa: 8 caracteres sem 0/O/1/I/L; aceita minúsculas, hífen e espaços | `tables/domain/invite-code.ts` | `invite-code.spec.ts` |
| Papéis da Mesa: só o Mestre gerencia (editar, excluir, convite, remover); o Mestre não pode sair | `tables/domain/table-policy.ts` | `table-policy.spec.ts` + `test/tables.e2e-spec.ts` |

A Centelha **não é aceita no payload**: é recalculada em toda criação/edição. O frontend mostra uma prévia com a mesma fórmula (`frontend/src/utils/spark.ts`).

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
