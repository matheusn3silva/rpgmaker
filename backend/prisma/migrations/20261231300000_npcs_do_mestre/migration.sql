-- NPCs do Mestre (decisão de 2026-12-12): o NPC deixa de ser uma ficha de personagem (kind = NPC)
-- e vira uma ficha própria, só com a ficha de NPC do RPG Maker. Os NPCs que já existem mudam
-- sozinhos: nome, foto, ocupação, personalidade, mundo, Vida, Movimento, DES e a ficha de NPC
-- (a história entra nas Notas do Mestre). As peças deles nas mesas viram peças de NPC.

-- CreateTable
CREATE TABLE "Npc" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "occupation" VARCHAR(100) NOT NULL DEFAULT '',
    "personality" VARCHAR(100) NOT NULL DEFAULT '',
    "imageUrl" VARCHAR(500),
    "maxHp" INTEGER NOT NULL DEFAULT 10,
    "movement" INTEGER,
    "dexterity" INTEGER NOT NULL DEFAULT 10,
    "sheet" JSONB NOT NULL DEFAULT '{}',
    "ownerId" INTEGER NOT NULL,
    "worldId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Npc_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Npc_ownerId_idx" ON "Npc"("ownerId");
CREATE INDEX "Npc_worldId_idx" ON "Npc"("worldId");

-- AddForeignKey
ALTER TABLE "Npc" ADD CONSTRAINT "Npc_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Npc" ADD CONSTRAINT "Npc_worldId_fkey" FOREIGN KEY ("worldId") REFERENCES "World"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "TableToken" ADD COLUMN "npcId" INTEGER;
CREATE INDEX "TableToken_npcId_idx" ON "TableToken"("npcId");
ALTER TABLE "TableToken" ADD CONSTRAINT "TableToken_npcId_fkey" FOREIGN KEY ("npcId") REFERENCES "Npc"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Os NPCs que já existem (coluna temporária liga o NPC novo à ficha antiga)
ALTER TABLE "Npc" ADD COLUMN "legacyCharacterId" INTEGER;

INSERT INTO "Npc" ("name", "occupation", "personality", "imageUrl", "maxHp", "movement", "dexterity", "sheet", "ownerId", "worldId", "createdAt", "updatedAt", "legacyCharacterId")
SELECT
    c."name",
    COALESCE(c."occupation", ''),
    COALESCE(c."personality", ''),
    c."photoUrl",
    LEAST(GREATEST(COALESCE(s."vitality", 10), 1), 9999),
    s."movement",
    LEAST(GREATEST(COALESCE(a."dexterity", 10), 0), 999),
    CASE
        WHEN NULLIF(BTRIM(COALESCE(c."history", '')), '') IS NULL THEN (CASE WHEN jsonb_typeof(c."npc") = 'object' THEN c."npc" ELSE '{}'::jsonb END)
        ELSE jsonb_set(
            (CASE WHEN jsonb_typeof(c."npc") = 'object' THEN c."npc" ELSE '{}'::jsonb END),
            '{notes}',
            to_jsonb(BTRIM(CONCAT_WS(E'\n\n', NULLIF(BTRIM(COALESCE(c."npc"->>'notes', '')), ''), 'História: ' || BTRIM(c."history"))))
        )
    END,
    c."userId",
    c."worldId",
    c."createdAt",
    CURRENT_TIMESTAMP,
    c."id"
FROM "Character" c
LEFT JOIN "CharacterStatus" s ON s."characterId" = c."id"
LEFT JOIN "CharacterAttributes" a ON a."characterId" = c."id"
WHERE c."kind" = 'NPC';

-- As peças deles viram peças de NPC (as cópias guardam o próprio nome, como "Guarda 2")
UPDATE "TableToken" t
SET "npcId" = n."id",
    "characterId" = NULL,
    "name" = CASE WHEN t."clone" AND t."name" IS NOT NULL THEN t."name" ELSE n."name" END,
    "maxHp" = n."maxHp",
    "dexterity" = n."dexterity",
    "clone" = false,
    "spark" = NULL,
    "embers" = NULL
FROM "Npc" n
WHERE t."characterId" = n."legacyCharacterId";

-- As fichas antigas saem (atributos, perícias, habilidades e macros vão junto, em cascata)
DELETE FROM "Character" WHERE "kind" = 'NPC';

ALTER TABLE "Npc" DROP COLUMN "legacyCharacterId";

-- AlterTable
ALTER TABLE "Character" DROP COLUMN "kind",
DROP COLUMN "npc";

-- DropEnum
DROP TYPE "CharacterKind";
