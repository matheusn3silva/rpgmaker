-- Ficha própria por sistema: o sistema define os campos e cada ficha guarda os valores (aditiva)

-- AlterTable
ALTER TABLE "Character" ADD COLUMN     "systemSheet" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "RpgSystem" ADD COLUMN     "sheetFields" JSONB NOT NULL DEFAULT '[]';
