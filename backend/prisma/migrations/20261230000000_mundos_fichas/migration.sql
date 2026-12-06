-- Fichas e criaturas de um mundo (opcional). Excluir o mundo deixa as duas sem mundo.

-- AlterTable
ALTER TABLE "Character" ADD COLUMN "worldId" INTEGER;

-- AlterTable
ALTER TABLE "Creature" ADD COLUMN "worldId" INTEGER;

-- CreateIndex
CREATE INDEX "Character_worldId_idx" ON "Character"("worldId");

-- CreateIndex
CREATE INDEX "Creature_worldId_idx" ON "Creature"("worldId");

-- AddForeignKey
ALTER TABLE "Character" ADD CONSTRAINT "Character_worldId_fkey" FOREIGN KEY ("worldId") REFERENCES "World"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Creature" ADD CONSTRAINT "Creature_worldId_fkey" FOREIGN KEY ("worldId") REFERENCES "World"("id") ON DELETE SET NULL ON UPDATE CASCADE;
