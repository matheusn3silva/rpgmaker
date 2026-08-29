-- CreateTable
CREATE TABLE "sessionCharacter" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "characterId" INTEGER NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessionCharacter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sessionCharacter_sessionId_characterId_key" ON "sessionCharacter"("sessionId", "characterId");

-- AddForeignKey
ALTER TABLE "sessionCharacter" ADD CONSTRAINT "sessionCharacter_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessionCharacter" ADD CONSTRAINT "sessionCharacter_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
