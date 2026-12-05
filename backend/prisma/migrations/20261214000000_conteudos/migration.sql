-- CreateEnum
CREATE TYPE "ContentVisibility" AS ENUM ('ESCONDIDO', 'TODOS', 'ESCOLHIDOS');

-- CreateTable
CREATE TABLE "TableContent" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "visibility" "ContentVisibility" NOT NULL DEFAULT 'ESCONDIDO',
    "sharedWith" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "revealedAt" TIMESTAMP(3),
    "tableId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TableContent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TableContent_tableId_idx" ON "TableContent"("tableId");

-- AddForeignKey
ALTER TABLE "TableContent" ADD CONSTRAINT "TableContent_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "GameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

