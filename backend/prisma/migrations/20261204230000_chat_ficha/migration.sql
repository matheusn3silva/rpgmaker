-- Fase 4d: chat da mesa (mensagens e rolagens), macros de rolagem e inventário do personagem.

-- AlterTable
ALTER TABLE "Character" ADD COLUMN     "inventory" TEXT;

-- CreateTable
CREATE TABLE "CharacterMacro" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "formula" VARCHAR(100) NOT NULL,
    "characterId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CharacterMacro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TableMessage" (
    "id" SERIAL NOT NULL,
    "text" VARCHAR(500) NOT NULL,
    "roll" JSONB,
    "characterName" VARCHAR(50),
    "tableId" INTEGER NOT NULL,
    "authorId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TableMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CharacterMacro_characterId_idx" ON "CharacterMacro"("characterId");

-- CreateIndex
CREATE INDEX "TableMessage_tableId_id_idx" ON "TableMessage"("tableId", "id");

-- AddForeignKey
ALTER TABLE "CharacterMacro" ADD CONSTRAINT "CharacterMacro_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableMessage" ADD CONSTRAINT "TableMessage_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "GameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableMessage" ADD CONSTRAINT "TableMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

