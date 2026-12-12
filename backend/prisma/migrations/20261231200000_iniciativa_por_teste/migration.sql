-- Iniciativa por teste (decisão do autor em 2026-12-12): a iniciativa é um teste de DES na
-- mesa, então o campo digitado sai da ficha. Criaturas ganham DES (padrão 10) e cada sistema
-- pode escolher outro atributo para o teste.
ALTER TABLE "CharacterStatus" DROP COLUMN "initiative";

ALTER TABLE "Creature" ADD COLUMN "dexterity" INTEGER NOT NULL DEFAULT 10;
ALTER TABLE "TableToken" ADD COLUMN "dexterity" INTEGER NOT NULL DEFAULT 10;

-- Peças que vieram do bestiário (hoje todas com o padrão; fica explícito para o futuro)
UPDATE "TableToken" t SET "dexterity" = c."dexterity" FROM "Creature" c WHERE t."creatureId" = c."id";

ALTER TABLE "RpgSystem" ADD COLUMN "initiativeField" VARCHAR(20);

-- Sistemas prontos: o teste de iniciativa usa a Destreza deles
UPDATE "RpgSystem" SET "initiativeField" = 'des' WHERE "key" IN ('DND5E', 'CTHULHU7');
