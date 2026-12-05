-- CreateEnum
CREATE TYPE "TableRole" AS ENUM ('MESTRE', 'JOGADOR');

-- CreateTable
CREATE TABLE "GameTable" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(500),
    "inviteCode" VARCHAR(16) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameTable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TableMember" (
    "id" SERIAL NOT NULL,
    "role" "TableRole" NOT NULL DEFAULT 'JOGADOR',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tableId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "characterId" INTEGER,

    CONSTRAINT "TableMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GameTable_inviteCode_key" ON "GameTable"("inviteCode");

-- CreateIndex
CREATE INDEX "TableMember_userId_idx" ON "TableMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TableMember_tableId_userId_key" ON "TableMember"("tableId", "userId");

-- AddForeignKey
ALTER TABLE "TableMember" ADD CONSTRAINT "TableMember_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "GameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableMember" ADD CONSTRAINT "TableMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableMember" ADD CONSTRAINT "TableMember_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE SET NULL ON UPDATE CASCADE;
