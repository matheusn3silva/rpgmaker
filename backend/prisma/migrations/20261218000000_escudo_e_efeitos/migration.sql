-- Combate na mesa: escudo e efeitos (buffs/debuffs) por peça (aditiva)

-- AlterTable
ALTER TABLE "TableToken" ADD COLUMN     "shield" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "effects" JSONB NOT NULL DEFAULT '[]';
