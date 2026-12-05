-- Fase 6a: Sistemas de RPG. Cada mesa passa a apontar para um sistema
-- (o oficial "RPG Maker" ou um criado por um usuário) em vez do texto "ruleset".

-- CreateTable
CREATE TABLE "RpgSystem" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(30),
    "name" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "rules" TEXT NOT NULL DEFAULT '',
    "testRule" VARCHAR(30) NOT NULL DEFAULT 'D20_TABELA',
    "quickRolls" JSONB NOT NULL DEFAULT '[]',
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "ownerId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RpgSystem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RpgSystem_key_key" ON "RpgSystem"("key");
CREATE INDEX "RpgSystem_ownerId_idx" ON "RpgSystem"("ownerId");
CREATE INDEX "RpgSystem_isPublic_idx" ON "RpgSystem"("isPublic");

ALTER TABLE "RpgSystem" ADD CONSTRAINT "RpgSystem_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Sistema oficial (sem dono; as regras dele são mostradas a partir do código)
INSERT INTO "RpgSystem" ("key", "name", "description", "testRule", "isPublic", "updatedAt")
VALUES (
    'RPGMAKER',
    'RPG Maker',
    'O sistema autoral do app: horror sobrenatural num mundo em queda, com os arquétipos Ashen, Shard e Lumen e testes de d20 contra a tabela.',
    'D20_TABELA',
    true,
    CURRENT_TIMESTAMP
);

-- Mesas existentes passam a usar o sistema oficial (todas usavam "RPGMAKER")
ALTER TABLE "GameTable" ADD COLUMN "systemId" INTEGER;
UPDATE "GameTable" SET "systemId" = (SELECT "id" FROM "RpgSystem" WHERE "key" = 'RPGMAKER');
ALTER TABLE "GameTable" ALTER COLUMN "systemId" SET NOT NULL;
ALTER TABLE "GameTable" DROP COLUMN "ruleset";

CREATE INDEX "GameTable_systemId_idx" ON "GameTable"("systemId");
ALTER TABLE "GameTable" ADD CONSTRAINT "GameTable_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "RpgSystem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
