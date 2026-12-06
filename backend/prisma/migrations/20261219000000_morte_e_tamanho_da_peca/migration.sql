-- Combate na mesa: peça morta (decisão do Mestre) e tamanho da peça em casas (aditiva)

-- AlterTable
ALTER TABLE "TableToken" ADD COLUMN     "dead" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "size" INTEGER NOT NULL DEFAULT 1;
