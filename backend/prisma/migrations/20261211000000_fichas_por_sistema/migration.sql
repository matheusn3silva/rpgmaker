-- Fichas por sistema de RPG: cada personagem aponta para um sistema.
-- As fichas existentes passam a ser do sistema oficial (todas eram do RPG Maker).

-- AlterTable
ALTER TABLE "Character" ADD COLUMN "systemId" INTEGER;
UPDATE "Character" SET "systemId" = (SELECT "id" FROM "RpgSystem" WHERE "key" = 'RPGMAKER');
ALTER TABLE "Character" ALTER COLUMN "systemId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Character_userId_systemId_idx" ON "Character"("userId", "systemId");

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "RpgSystem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
