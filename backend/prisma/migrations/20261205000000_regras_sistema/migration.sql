-- Fase 4f: regras do sistema RPG Maker (PDFs "Atributos" e "Sistemas Importantes").
-- Novo atributo Tamanho (TAM). Vida, Centelha, Alma e Movimento passam a ser calculados
-- pelo servidor a partir dos atributos (characters/domain/derived-stats.ts).
--
-- As fichas existentes são recalculadas aqui, com TAM 10 (o "humano médio" do PDF):
-- os valores antigos de Vida, Alma e Movimento eram digitados e não são mais editáveis.
-- Quando o jogador ajustar o TAM e salvar, Vida e Movimento são recalculados de novo.

-- AlterTable
ALTER TABLE "CharacterAttributes" ADD COLUMN     "size" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "CharacterStatus" ALTER COLUMN "movement" SET DEFAULT 8,
ALTER COLUMN "soul" SET DEFAULT 120,
ALTER COLUMN "vitality" SET DEFAULT 10;

-- Vida = ⌊(CON + TAM) / 2⌋ · Alma = POD × 12 · Movimento: FOR e DES > TAM → 9; FOR e DES < TAM → 7; senão 8
UPDATE "CharacterStatus" s
SET "vitality" = (a."constitution" + a."size") / 2,
    "soul" = a."power" * 12,
    "movement" = CASE
      WHEN a."strength" > a."size" AND a."dexterity" > a."size" THEN 9
      WHEN a."strength" < a."size" AND a."dexterity" < a."size" THEN 7
      ELSE 8
    END
FROM "CharacterAttributes" a
WHERE a."characterId" = s."characterId";
