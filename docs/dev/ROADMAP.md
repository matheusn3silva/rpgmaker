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
| D1 | Linguagem do backend: Python ou TypeScript OO | **TypeScript + NestJS**, mantendo o Prisma | pendente |
| D2 | Hospedagem: nuvem ou on-premise com VPN | Docker Compose "self-hostable" + túnel (Tailscale/Cloudflare) | pendente |
| D3 | Mecânica de rolagem das perícias (somar bônus? rolar abaixo do valor?) | definir com o autor | pendente |
| D4 | Significado da **Alma** | definir com o autor | pendente |

## Fases

### Fase 0 — Fundação (esta branch)
- [x] CLAUDE.md com o contexto do projeto
- [x] README revisado, CHANGELOG de usuário, CHANGELOG dev e este roadmap
- [ ] CI no GitHub Actions: lint + type-check + testes em todo PR

### Fase 1 — Correções críticas no código atual
O app já está em uso, então os problemas de segurança não esperam a reescrita.
- IDOR em `PUT/DELETE /characters/:cid/skills/:sid`
- XSS em `TabHistory` (sanitizar o HTML gerado pelo `marked`)
- `resend-verification` sem resposta; prazo inconsistente do reset de senha
- Upload de foto duplicado na edição

### Fase 2 — Backend em TypeScript orientado a objeto
- Estrutura em módulos: `auth`, `users`, `characters`, `classes`, `proficiencies`, cada um com controller → service → repository (Prisma)
- Validação de entrada com DTOs; erros padronizados `{ message }`
- Regras de jogo como classes de domínio puras (ex.: `SparkCalculator`), cobertas por testes unitários
- **Centelha calculada automaticamente:** `(ATRIBUTO_DO_ARQUÉTIPO + POD) / 2` (ASHEN → FOR, SHARD → DES, LUMEN → INT). Arredondamento a definir
- Swagger gerado a partir dos decorators
- Migrar módulo a módulo, mantendo as mesmas rotas

### Fase 3 — Frontend refatorado + redesign
- Design tokens (CSS vars) para os dois temas, claro e escuro, mantendo a identidade slate + amber
- Biblioteca de componentes base (Button, Input, Modal, Tabs, Card…) para eliminar classes repetidas
- Quebrar `CharacterEditView` em componentes de aba; centralizar labels e helpers de domínio
- Testes unitários dos componentes e stores

### Fase 4 — Mesa (campanha)
- Entidades: `Table` (mesa), `TableMember` (papel `MESTRE` | `JOGADOR`), `Character` ligado à mesa, `ChatMessage`, `DiceRoll`
- Papéis: **Admin** (da instância), **Mestre** (tudo na sua mesa), **Jogador** (só o próprio personagem)
- Nova ficha da Mesa: ao clicar numa perícia, o jogador escolhe o dado e o resultado vai automaticamente para o chat
- Rolagem feita **no servidor** (evita trapaça) e transmitida em tempo real (WebSocket/Socket.IO)

### Fase 5 — Infra
- `docker compose` de produção (o backend sem nodemon; seed separado)
- Setup inicial: o primeiro acesso cria o Admin
- Acesso por VPN/túnel, backups do Postgres, storage local de imagens (substituindo o Supabase)

### Fase 6 — Futuro
- Fichas customizáveis pela tela (templates de ficha com campos definidos pelo usuário)
- Mundos separados (multi-tenant por mundo)
