-- Fichas do bestiário e dos NPCs iguais aos PDFs do sistema (2026-12-24):
-- Defesa Física e Defesa Sobrenatural no lugar da Defesa única (o valor antigo vai para as duas,
-- decisão do autor), Valor de Acerto, e o Chefão sem Centelha e sem Brasa.

-- Criaturas
ALTER TABLE "Creature" ADD COLUMN "physicalDefense" INTEGER;
ALTER TABLE "Creature" ADD COLUMN "supernaturalDefense" INTEGER;
ALTER TABLE "Creature" ADD COLUMN "hitValue" INTEGER;
UPDATE "Creature" SET "physicalDefense" = "defense", "supernaturalDefense" = "defense" WHERE "defense" IS NOT NULL;
ALTER TABLE "Creature" DROP COLUMN "defense";
ALTER TABLE "Creature" DROP COLUMN "spark";
ALTER TABLE "Creature" DROP COLUMN "embers";
-- Notas do Mestre: só o Chefão tem
UPDATE "Creature" SET "notes" = '' WHERE "kind" <> 'CHEFE';

-- NPCs (a ficha de NPC fica no JSON "sheet")
UPDATE "Npc"
SET "sheet" = ("sheet" - 'defense') || jsonb_build_object('physicalDefense', "sheet" -> 'defense', 'supernaturalDefense', "sheet" -> 'defense')
WHERE jsonb_typeof("sheet") = 'object' AND "sheet" ? 'defense';
