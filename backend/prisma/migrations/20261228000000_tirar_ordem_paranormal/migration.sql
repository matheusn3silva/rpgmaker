-- Os sistemas prontos ficam só com os que têm regras oficiais grátis (D&D 5e SRD e
-- Chamado de Cthulhu). O de Ordem Paranormal sai, a não ser que alguma mesa ou ficha já
-- o use (a ligação é RESTRICT): nesse caso ele continua, para não quebrar o que existe.
-- As cópias feitas pelos usuários são deles e não mudam.
DELETE FROM "RpgSystem" s
WHERE s."key" = 'ORDEM_PARANORMAL'
  AND NOT EXISTS (SELECT 1 FROM "GameTable" t WHERE t."systemId" = s."id")
  AND NOT EXISTS (SELECT 1 FROM "Character" c WHERE c."systemId" = s."id");
