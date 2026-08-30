-- AlterTable
ALTER TABLE "sessionCharacter" ADD COLUMN     "positionX" INTEGER,
ADD COLUMN     "positionY" INTEGER,
ADD COLUMN     "visible" BOOLEAN NOT NULL DEFAULT true;
