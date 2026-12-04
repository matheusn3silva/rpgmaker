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
| D2b | Hospedagem do banco | Docker Compose "self-hostable" | pendente |
| D3 | Mecânica de rolagem das perícias | definir com o autor | pendente |
| D4 | Significado da **Alma** | definir com o autor | pendente |
| D5 | Arredondamento da Centelha | **para baixo** (`Math.floor`) | ✅ decidido |

## Fases

### Fase 0 — Fundação (esta branch)
- [x] CLAUDE.md com o contexto do projeto
- [x] README revisado, CHANGELOG de usuário, CHANGELOG dev e este roadmap
- [ ] CI no GitHub Actions: lint + type-check + testes em todo PR

### Fase 1 — Correções críticas no código atual
O app já está em uso, então os problemas de segurança não esperam a reescrita. Branch `fix/fase-1-seguranca`.
- [x] IDOR em `PUT/DELETE /characters/:cid/skills/:sid`
- [x] XSS em `TabHistory` (sanitizar o HTML gerado pelo `marked`)
- [x] `resend-verification` sem resposta; prazo inconsistente do reset de senha
- [x] Upload de foto duplicado na edição
- [x] Suítes de teste que estavam quebradas (backend e frontend)

### Fase 2 — Backend em TypeScript orientado a objeto
- Estrutura em módulos: `auth`, `users`, `characters`, `classes`, `proficiencies`, cada um com controller → service → repository (Prisma)
- Validação de entrada com DTOs; erros padronizados `{ message }`
- Regras de jogo como classes de domínio puras (ex.: `SparkCalculator`), cobertas por testes unitários
- **Centelha calculada automaticamente:** `floor((ATRIBUTO_DO_ARQUÉTIPO + POD) / 2)` (ASHEN → FOR, SHARD → DES, LUMEN → INT)
- Swagger gerado a partir dos decorators
- Migrar módulo a módulo, mantendo as mesmas rotas

### Fase 3 — Frontend refatorado + redesign
- Design tokens (CSS vars) para os dois temas, claro e escuro, mantendo a identidade slate + amber
- Biblioteca de componentes base (Button, Input, Modal, Tabs, Card…) para eliminar classes repetidas
- Quebrar `CharacterEditView` em componentes de aba; centralizar labels e helpers de domínio
- Testes unitários dos componentes e stores

### Fase 4 — Mesa (tabuleiro virtual)
A **Mesa** é um **tabuleiro virtual** para sessões dinâmicas: o Mestre e os jogadores movem **tokens de personagens e monstros** em tempo real.
- Entidades: `Table` (mesa/campanha), `TableMember` (papel `MESTRE` | `JOGADOR`), `Character` ligado à mesa, `Monster` (criado pelo Mestre), `Board`/`Scene` (mapa de fundo + grade), `Token` (posição x/y, ligado a um personagem ou monstro, visibilidade), `ChatMessage`, `DiceRoll`
- Papéis: **Admin** (da instância), **Mestre** (tudo na mesa: cenas, monstros, todos os tokens), **Jogador** (só o próprio personagem e o próprio token)
- Ficha nova acessível dentro da Mesa: ao clicar numa perícia, o jogador escolhe o dado e o resultado vai automaticamente para o chat (mecânica: D3)
- Rolagens e movimentos validados **no servidor** (evita trapaça) e transmitidos em tempo real (WebSocket/Socket.IO via gateway do NestJS)

### Fase 5 — Infra
- `docker compose` de produção (o backend sem nodemon; seed separado)
- Setup inicial: o primeiro acesso cria o Admin
- Acesso dos jogadores **só por link** (túnel, ex.: Cloudflare Tunnel; D2), backups do Postgres, storage local de imagens (substituindo o Supabase). Hospedagem do banco: D2b

### Fase 6 — Futuro
- Fichas customizáveis pela tela (templates de ficha com campos definidos pelo usuário)
- Mundos separados (multi-tenant por mundo)
