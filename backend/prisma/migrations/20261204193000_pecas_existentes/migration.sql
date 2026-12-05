-- Peças para os personagens que já estavam numa mesa antes de o tabuleiro existir
-- (escolhidos na Fase 4a). Cada mesa recebe as peças em casas seguidas, linha por
-- linha, na ordem de entrada dos membros. Quem já tem peça não é afetado.
INSERT INTO "TableToken" ("tableId", "characterId", "x", "y", "updatedAt")
SELECT
  pending."tableId",
  pending."characterId",
  (pending.n % pending."gridCols")::int,
  LEAST(pending.n / pending."gridCols", pending."gridRows" - 1)::int,
  CURRENT_TIMESTAMP
FROM (
  SELECT
    m."tableId",
    m."characterId",
    t."gridCols",
    t."gridRows",
    (ROW_NUMBER() OVER (PARTITION BY m."tableId" ORDER BY m."joinedAt", m."id") - 1)
      + (SELECT COUNT(*) FROM "TableToken" k WHERE k."tableId" = m."tableId") AS n
  FROM "TableMember" m
  JOIN "GameTable" t ON t."id" = m."tableId"
  WHERE m."characterId" IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM "TableToken" k WHERE k."tableId" = m."tableId" AND k."characterId" = m."characterId"
    )
) AS pending;
