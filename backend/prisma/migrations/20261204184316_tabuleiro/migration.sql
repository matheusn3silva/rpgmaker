-- AlterTable
ALTER TABLE "GameTable" ADD COLUMN     "gridCols" INTEGER NOT NULL DEFAULT 20,
ADD COLUMN     "gridRows" INTEGER NOT NULL DEFAULT 14;

-- CreateTable
CREATE TABLE "TableToken" (
    "id" SERIAL NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "tableId" INTEGER NOT NULL,
    "characterId" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TableToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TableToken_tableId_characterId_key" ON "TableToken"("tableId", "characterId");

-- AddForeignKey
ALTER TABLE "TableToken" ADD CONSTRAINT "TableToken_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "GameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableToken" ADD CONSTRAINT "TableToken_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
