-- Categoria do NPC (papel na história): Vilão, Aliado ou Neutro. Os que já existem ficam Neutro.
-- CreateEnum
CREATE TYPE "NpcCategory" AS ENUM ('VILAO', 'ALIADO', 'NEUTRO');

-- AlterTable
ALTER TABLE "Npc" ADD COLUMN "category" "NpcCategory" NOT NULL DEFAULT 'NEUTRO';
