-- NPCs: personagem ganha o tipo (Personagem ou NPC) e a ficha de NPC (JSON).
-- Personagens existentes continuam como PERSONAGEM, sem ficha de NPC.

-- CreateEnum
CREATE TYPE "CharacterKind" AS ENUM ('PERSONAGEM', 'NPC');

-- AlterTable
ALTER TABLE "Character" ADD COLUMN     "kind" "CharacterKind" NOT NULL DEFAULT 'PERSONAGEM',
ADD COLUMN     "npc" JSONB;
