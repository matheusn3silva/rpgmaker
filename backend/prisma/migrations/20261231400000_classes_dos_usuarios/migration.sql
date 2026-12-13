-- Classes criadas pelos usuários (decisão do autor em 2026-12-12).
-- As 3 oficiais (Ashen, Shard e Lumen) passam a ser do sistema RPG Maker, sem dono; cada usuário
-- cria as suas, para o RPG Maker (com o atributo da Centelha: CON, DES ou INT) ou para outro sistema.

ALTER TABLE "RPGClass" ALTER COLUMN "archetype" DROP NOT NULL;
ALTER TABLE "RPGClass" ALTER COLUMN "description" SET DEFAULT '';
ALTER TABLE "RPGClass"
  ADD COLUMN "sparkAttribute" VARCHAR(20),
  ADD COLUMN "isPublic" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "systemId" INTEGER,
  ADD COLUMN "ownerId" INTEGER,
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- As oficiais: do RPG Maker; o atributo da Centelha sai da fórmula de cada arquétipo
UPDATE "RPGClass" SET
  "systemId" = (SELECT "id" FROM "RpgSystem" WHERE "key" = 'RPGMAKER'),
  "sparkAttribute" = CASE "archetype"
    WHEN 'ASHEN' THEN 'constitution'
    WHEN 'SHARD' THEN 'dexterity'
    WHEN 'LUMEN' THEN 'intelligence'
  END;

ALTER TABLE "RPGClass" ALTER COLUMN "systemId" SET NOT NULL;
ALTER TABLE "RPGClass" ALTER COLUMN "updatedAt" DROP DEFAULT;
-- O texto da fórmula agora sai do atributo da Centelha
ALTER TABLE "RPGClass" DROP COLUMN "sparkFormula";

CREATE INDEX "RPGClass_ownerId_idx" ON "RPGClass"("ownerId");
CREATE INDEX "RPGClass_systemId_idx" ON "RPGClass"("systemId");
ALTER TABLE "RPGClass" ADD CONSTRAINT "RPGClass_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "RpgSystem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RPGClass" ADD CONSTRAINT "RPGClass_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- As habilidades saem junto com a classe
ALTER TABLE "Skill" DROP CONSTRAINT "Skill_classId_fkey";
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_classId_fkey" FOREIGN KEY ("classId") REFERENCES "RPGClass"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- O Arquétipo (Ashen/Shard/Lumen, Centelha e Brasa) fica só no RPG Maker. As fichas dos outros
-- sistemas que o usavam ficam sem classe, sem Centelha e sem Brasa (podem escolher uma classe do
-- sistema delas depois); as peças dessas fichas deixam de guardar Centelha e Brasa.
UPDATE "Character" AS c SET "classId" = NULL
  FROM "RpgSystem" AS s
  WHERE c."systemId" = s."id" AND s."key" IS DISTINCT FROM 'RPGMAKER' AND c."classId" IS NOT NULL;

UPDATE "CharacterStatus" AS cs SET "spark" = 0, "embers" = 0
  FROM "Character" AS c JOIN "RpgSystem" AS s ON s."id" = c."systemId"
  WHERE cs."characterId" = c."id" AND s."key" IS DISTINCT FROM 'RPGMAKER';

UPDATE "TableToken" AS t SET "spark" = NULL, "embers" = NULL
  FROM "Character" AS c JOIN "RpgSystem" AS s ON s."id" = c."systemId"
  WHERE t."characterId" = c."id" AND s."key" IS DISTINCT FROM 'RPGMAKER';

UPDATE "RpgSystem" SET "baseParts" = array_remove("baseParts", 'ARQUETIPO')
  WHERE "key" IS DISTINCT FROM 'RPGMAKER';

ALTER TABLE "RpgSystem" ALTER COLUMN "baseParts" SET DEFAULT ARRAY['ATRIBUTOS', 'PERICIAS', 'HABILIDADES']::TEXT[];
