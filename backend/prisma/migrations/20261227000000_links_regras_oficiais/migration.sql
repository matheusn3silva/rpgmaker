-- Links das regras oficiais nos livros dos sistemas prontos (pedido do autor em 2026-12-06).
-- A seção entra antes dos créditos. Links conferidos em 2026-12-06 (a página do SRD da
-- Wizards hoje leva ao D&D Beyond).

UPDATE "RpgSystem"
SET "rules" = replace("rules", '## Créditos', '## Regras oficiais

- [System Reference Document (SRD 5.1 e 5.2.1), grátis, no D&D Beyond](https://www.dndbeyond.com/srd)
- [Regras básicas gratuitas de D&D, no D&D Beyond](https://www.dndbeyond.com/sources/dnd/free-rules)

## Créditos'), "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'DND5E' AND "rules" NOT LIKE '%## Regras oficiais%';

UPDATE "RpgSystem"
SET "rules" = replace("rules", '## Créditos', '## Regras oficiais

- [Ordem Paranormal RPG, o livro de regras, na Jambô Editora](https://jamboeditora.com.br/produto/ordem-paranormal-rpg/)

## Créditos'), "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'ORDEM_PARANORMAL' AND "rules" NOT LIKE '%## Regras oficiais%';

UPDATE "RpgSystem"
SET "rules" = replace("rules", '## Créditos', '## Regras oficiais

- [Regras de início rápido (Quick-Start), grátis, na Chaosium](https://www.chaosium.com/cthulhu-quickstart/)
- [Call of Cthulhu, página oficial do jogo na Chaosium](https://www.chaosium.com/call-of-cthulhu-rpg/)

## Créditos'), "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'CTHULHU7' AND "rules" NOT LIKE '%## Regras oficiais%';
