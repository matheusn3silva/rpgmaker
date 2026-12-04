# Changelog técnico (DEV)

Registro **técnico** das mudanças: o que mudou, onde e por quê. A versão para jogadores está em [/CHANGELOG.md](../../CHANGELOG.md).

Formato de cada entrada:

```
### <tipo>: <resumo>  (PR #, branch)
- Onde: arquivos/módulos afetados
- O quê: mudança feita
- Por quê: motivação / problema resolvido
- Impacto: migrations, variáveis de ambiente, quebra de contrato, testes
```

Tipos: `feat`, `fix`, `refactor`, `security`, `docs`, `test`, `infra`, `breaking`.

---

## [Não lançado]

### Fase 1 — correções de segurança e bugs  (branch `fix/fase-1-seguranca`)

#### security: IDOR nas habilidades do personagem
- **Onde:** `backend/src/routes/characters.routes.js`: nova função `findCharacterSkill()`, usada em `PUT` e `DELETE /characters/:characterId/skills/:skillId`.
- **O quê:** além de conferir que o personagem é do usuário, a rota agora confere que a skill **pertence àquele personagem** (`findFirst({ id: skillId, characterId })`). Responde 404 se não pertencer e 400 se o id for inválido. `verifyOwnership()` também passou a validar `NaN`.
- **Por quê:** antes bastava ser dono de *qualquer* personagem para editar/apagar skills de outros usuários trocando o `skillId` na URL.
- **Impacto:** nenhum para o frontend. Testes: 4 novos em `character.test.js`.

#### security: XSS na História do personagem
- **Onde:** novo `frontend/src/utils/markdown.ts` (`renderMarkdown()`); `TabHistory.vue` passa a usá-lo. Nova dependência: `dompurify`.
- **O quê:** o HTML gerado pelo `marked` é sanitizado com DOMPurify antes do `v-html`.
- **Por quê:** o `marked` mantém HTML cru. Um `<img onerror=…>` na história executava JavaScript para quem abrisse a ficha. Isso fica mais grave com a Mesa, onde o Mestre verá fichas de outros jogadores.
- **Impacto:** testes em `tests/utils/markdown.test.ts`. Eles rodam em **jsdom** (anotação `@vitest-environment jsdom`; `jsdom@^26` adicionado como devDependency; a v26 porque a v27+ exige Node 22 e o projeto ainda suporta Node 20) porque o happy-dom não é compatível com o DOMPurify e faz a sanitização falhar nos testes.

#### fix: `POST /auth/resend-verification` sem resposta
- **Onde:** `backend/src/routes/auth.routes.js`.
- **O quê:** o caminho de sucesso agora responde `200 { message }` com uma mensagem genérica.
- **Por quê:** a requisição ficava pendurada até dar timeout no navegador, e o botão "Reenviar confirmação" nunca dava retorno.

#### fix: validade do link de redefinição de senha
- **Onde:** `backend/src/routes/auth.routes.js`: constante `RESET_TOKEN_TTL_MINUTES = 30`, usada em `forgot-password` (geração + texto do email) e `reset-password`.
- **O quê:** o token vale 30 minutos (o que o email já dizia). A busca passou de `expires > agora + 1h` para `expires > agora`.
- **Por quê:** o token era gerado com 6h, a busca exigia uma folga de 1h (validade real de 5h) e o email dizia 30 min.

#### fix: foto enviada duas vezes ao salvar
- **Onde:** `frontend/src/views/characters/CharacterEditView.vue` (`handleSubmit`).
- **O quê:** removido o bloco duplicado de `photoUpload.upload()` na criação e na edição.

#### refactor: cliente Supabase sob demanda
- **Onde:** `backend/src/lib/supabase.js` agora exporta `getSupabase()`; a rota de foto chama a função dentro do `try`.
- **Por quê:** o cliente era criado ao carregar o módulo. Sem `SUPABASE_URL`, o servidor e os testes inteiros quebravam ao subir. Agora só a rota de foto falha (500 com log claro).

#### fix: pequenos bugs de UI
- `frontend/src/router/index.ts`: `'reset-password'` → `'/reset-password'` na lista de rotas liberadas para usuário logado (antes o usuário logado era redirecionado e não conseguia redefinir a senha).
- `CharacterListView.vue`: modal de exclusão sem fundo (classe inválida `-slate-800`); agora usa as CSS vars do tema.
- `CharacterEditView.vue`: o link "voltar" usava o texto `<<<<`, que quebrava o parser do ESLint (`vue/no-parsing-error`); trocado por `←` com `aria-label`.

#### test: suítes que já estavam quebradas
- `backend/src/tests/character.test.js`: `createTestClass()` não preenchia `archetype`/`sparkFormula` (obrigatórios desde os arquétipos v2), então **toda a suíte de personagens falhava**. Agora faz `upsert` pelo arquétipo `ASHEN`.
- `backend/src/tests/helpers/testUser.js`: `clearDatabase()` agora apaga `characterSkill` (evita erro de FK).
- `frontend/src/tests/components/CharacterCard.test.ts`: esperava o texto "Arquimago" (classe antiga); agora espera "Lumen".
- Novos testes de auth: reenvio de verificação, TTL de 30 min, token válido e token expirado.
- `backend/.gitignore`: `.env.test` passa a ser ignorado (já tinha sido commitado e removido antes).
- **Resultado:** backend 25/25 (antes: a suíte não rodava), frontend 17/17 (antes: 1 falha). Os testes novos foram rodados contra o código antigo e **falham lá** (3 em personagens, 3 em auth), o que confirma que cobrem os bugs.

### docs: documentação base e roadmap  (branch `docs/documentacao-e-roadmap`)
- **Onde:** `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `docs/dev/CHANGELOG.md`, `docs/dev/ROADMAP.md`
- **O quê:**
  - `CLAUDE.md`: contexto do domínio (glossário do sistema de jogo), arquitetura, convenções e levantamento de dívida técnica.
  - README: adicionadas as variáveis que faltavam (`DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`), explicação do sistema de jogo, seção de fluxo de contribuição e links para a documentação.
  - Criados os changelogs (usuário e dev) e o roadmap da refatoração.
- **Por quê:** preparar a refatoração em fases com documentação e rastreabilidade desde o início.
- **Impacto:** nenhum no código.

### Decisões registradas
- **Fluxo de git:** branches por tarefa (`feat/`, `fix/`, `refactor/`, `docs/`, `infra/`) → PR para a `main`.
- **Centelha:** passará a ser calculada automaticamente por `floor((ATRIBUTO_DO_ARQUÉTIPO + POD) / 2)`. Os demais status continuam manuais.
- **Backend:** reescrita em **TypeScript + NestJS**, mantendo Prisma/PostgreSQL. Motivos: mesma linguagem do frontend (tipos compartilhados), reaproveita o schema e as migrations, permite migração incremental e já oferece guards (permissões) e gateways WebSocket (tempo real da Mesa).
- **Mesa = tabuleiro virtual** com tokens de personagens e monstros, chat e rolagens em tempo real.
- **Acesso dos jogadores só por link** (sem VPN no cliente). A hospedagem do banco e a mecânica de rolagem ainda serão definidas.

---

## Histórico anterior (reconstruído a partir dos commits de release)

| Versão | Data | Principais mudanças técnicas |
|---|---|---|
| 1.9.1 | 2026-08-28 | Upload de foto (multer + Supabase Storage, `photoUrl`); CRUD de `CharacterSkill`; ajustes de cookie `domain/secure` por ambiente; rewrite SPA na Vercel |
| 1.9.0 | 2026-07-16 | Ficha completa: arquétipos v2 (ASHEN/SHARD/LUMEN), proficiências, altura/peso, upgrade de skills com Brasa |
| 1.8.0 | 2026-05-03 | Documentação (README, Swagger) |
| 1.7.0 | 2026-04-27 | Docker/Compose, e-mail via Resend, Google OAuth |
| 1.6.0 | 2026-04-22 | Testes unitários (Jest + Supertest / Vitest) |
| 1.5.0 | 2026-04-19 | História em Markdown (`marked`) |
| 1.4.0 | 2026-04-19 | Modal de detalhes da classe |
| 1.3.0 | 2026-04-13 | Tema claro |
| 1.2.0 | 2026-04-12 | Tema escuro slate |
| 1.1.0 | 2026-04-11 | Melhorias de autenticação |
| 1.0.0 | 2026-04-04 | Primeira versão: auth + CRUD de personagens |
