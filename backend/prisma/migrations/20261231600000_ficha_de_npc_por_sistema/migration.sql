-- Ficha de NPC por sistema (decisão do autor em 2026-12-12): cada NPC é de um sistema.
-- O RPG Maker continua com a ficha de NPC do PDF (coluna "sheet"); nos outros sistemas,
-- o dono monta a ficha de NPC na tela do sistema ("npcFields", como a "sheetFields") e os
-- valores ficam em "Npc"."systemSheet".

ALTER TABLE "RpgSystem" ADD COLUMN "npcFields" JSONB NOT NULL DEFAULT '[]';

-- Os sistemas prontos ganham a ficha de NPC igual à de personagem, sem o recurso de Vida
-- (a Vida do NPC é digitada na ficha dele).
UPDATE "RpgSystem" s
SET "npcFields" = COALESCE(
    (SELECT jsonb_agg(f ORDER BY n)
     FROM jsonb_array_elements(s."sheetFields") WITH ORDINALITY AS t(f, n)
     WHERE (f->>'id') IS DISTINCT FROM s."lifeField"),
    '[]'::jsonb)
WHERE s."key" IN ('DND5E', 'CTHULHU7');

-- Os NPCs que já existem são do RPG Maker.
ALTER TABLE "Npc" ADD COLUMN "systemId" INTEGER,
ADD COLUMN "systemSheet" JSONB NOT NULL DEFAULT '{}';

UPDATE "Npc" SET "systemId" = (SELECT "id" FROM "RpgSystem" WHERE "key" = 'RPGMAKER');

ALTER TABLE "Npc" ALTER COLUMN "systemId" SET NOT NULL;

CREATE INDEX "Npc_systemId_idx" ON "Npc"("systemId");

ALTER TABLE "Npc" ADD CONSTRAINT "Npc_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "RpgSystem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
