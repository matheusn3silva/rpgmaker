-- Habilidades fora do RPG Maker (decisão do autor em 2026-12-12): em vez de Centelha e Brasa,
-- cada habilidade escolhe o Recurso da ficha do sistema que gasta (Mana, Energia…) e quanto.
ALTER TABLE "Skill" ADD COLUMN "resourceField" VARCHAR(40),
ADD COLUMN "resourceCost" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "CharacterSkill" ADD COLUMN "resourceField" VARCHAR(40),
ADD COLUMN "resourceCost" INTEGER NOT NULL DEFAULT 0;
