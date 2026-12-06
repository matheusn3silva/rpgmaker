-- Partes da ficha base por sistema (Fase 6b): o sistema escolhe Arquétipo, Atributos,
-- Perícias e Habilidades; sem Atributos, um Recurso pode virar a Vida da peça na mesa.
-- Sistemas que já existiam ficam com a ficha completa (o padrão).

-- Ficha sem Arquétipo: a classe passa a ser opcional
ALTER TABLE "Character" DROP CONSTRAINT "Character_classId_fkey";
ALTER TABLE "Character" ALTER COLUMN "classId" DROP NOT NULL;
ALTER TABLE "Character" ADD CONSTRAINT "Character_classId_fkey" FOREIGN KEY ("classId") REFERENCES "RPGClass"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "RpgSystem" ADD COLUMN "baseParts" TEXT[] DEFAULT ARRAY['ARQUETIPO', 'ATRIBUTOS', 'PERICIAS', 'HABILIDADES']::TEXT[],
ADD COLUMN "lifeField" VARCHAR(20);
