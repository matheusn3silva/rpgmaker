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
