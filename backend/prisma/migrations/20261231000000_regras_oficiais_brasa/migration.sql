-- Regras oficiais de 2026-12-10 (PDFs Ashen/Shard/Lumen e lista "coisas a melhorar 2.0").
-- Só recalcula o que depende de cada ficha; os textos e custos das classes vêm do seed.
-- Os valores atuais das peças na mesa não mudam: a leitura já os limita ao novo máximo.

-- Brasa passa a ser calculada: POD / 2, para baixo. Ficha sem Arquétipo não tem Brasa.
UPDATE "CharacterStatus" s
SET "embers" = CASE
    WHEN c."classId" IS NULL THEN 0
    ELSE COALESCE(a."power", 0) / 2
  END
FROM "Character" c
LEFT JOIN "CharacterAttributes" a ON a."characterId" = c."id"
WHERE s."characterId" = c."id";

-- Centelha do Ashen: (CON + POD) / 2 (antes era FOR).
UPDATE "CharacterStatus" s
SET "spark" = (a."constitution" + a."power") / 2
FROM "Character" c
JOIN "RPGClass" r ON r."id" = c."classId" AND r."archetype" = 'ASHEN'
JOIN "CharacterAttributes" a ON a."characterId" = c."id"
WHERE s."characterId" = c."id";
