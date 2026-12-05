-- Brasa atual de cada peça de personagem na mesa (null = cheia), gasta ao aprimorar habilidades.
ALTER TABLE "TableToken" ADD COLUMN "embers" INTEGER;
