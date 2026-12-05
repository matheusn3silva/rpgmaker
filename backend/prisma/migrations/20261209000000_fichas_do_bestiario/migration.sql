-- Fichas do bestiário (Monstro comum, Mini-chefe, Chefão) e usos de Pulso nas peças.
-- Criaturas antigas viram Monstro comum, com as anotações mantidas como Notas do Mestre.

-- CreateEnum
CREATE TYPE "CreatureKind" AS ENUM ('MONSTRO', 'MINI_CHEFE', 'CHEFE');

-- AlterTable
ALTER TABLE "Creature" ADD COLUMN     "abilities" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "attacks" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "defense" INTEGER,
ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "effects" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "emberPulses" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "embers" INTEGER,
ADD COLUMN     "kind" "CreatureKind" NOT NULL DEFAULT 'MONSTRO',
ADD COLUMN     "movement" INTEGER,
ADD COLUMN     "pulses" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "spark" INTEGER,
ADD COLUMN     "storyRole" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "TableToken" ADD COLUMN     "emberPulsesUsed" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pulsesUsed" INTEGER NOT NULL DEFAULT 0;

