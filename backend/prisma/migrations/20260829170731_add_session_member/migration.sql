/*
  Warnings:

  - You are about to drop the column `masterId` on the `Session` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "SessionRole" AS ENUM ('MESTRE', 'JOGADOR');

-- DropForeignKey
ALTER TABLE "Session" DROP CONSTRAINT "Session_masterId_fkey";

-- AlterTable
ALTER TABLE "Session" DROP COLUMN "masterId";

-- CreateTable
CREATE TABLE "SessionMember" (
    "id" SERIAL NOT NULL,
    "sessionId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "role" "SessionRole" NOT NULL DEFAULT 'JOGADOR',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SessionMember_sessionId_userId_key" ON "SessionMember"("sessionId", "userId");

-- AddForeignKey
ALTER TABLE "SessionMember" ADD CONSTRAINT "SessionMember_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionMember" ADD CONSTRAINT "SessionMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
