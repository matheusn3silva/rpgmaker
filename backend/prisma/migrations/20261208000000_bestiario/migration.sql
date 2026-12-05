-- Fase 4h: bestiário (criaturas salvas do Mestre) e ligação da peça com a criatura
-- AlterTable
ALTER TABLE "TableToken" ADD COLUMN     "creatureId" INTEGER;

-- CreateTable
CREATE TABLE "Creature" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "maxHp" INTEGER NOT NULL DEFAULT 10,
    "notes" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "ownerId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Creature_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Creature_ownerId_idx" ON "Creature"("ownerId");

-- CreateIndex
CREATE INDEX "TableToken_creatureId_idx" ON "TableToken"("creatureId");

-- AddForeignKey
ALTER TABLE "TableToken" ADD CONSTRAINT "TableToken_creatureId_fkey" FOREIGN KEY ("creatureId") REFERENCES "Creature"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Creature" ADD CONSTRAINT "Creature_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

