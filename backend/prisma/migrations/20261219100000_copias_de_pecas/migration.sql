-- Cópias de peças: um personagem pode ter várias peças na mesa (clonagem).
-- O "de verdade" (clone = false) continua um por mesa, conferido no serviço.

-- DropIndex
DROP INDEX "TableToken_tableId_characterId_key";

-- AlterTable
ALTER TABLE "TableToken" ADD COLUMN     "clone" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "TableToken_tableId_characterId_idx" ON "TableToken"("tableId", "characterId");
