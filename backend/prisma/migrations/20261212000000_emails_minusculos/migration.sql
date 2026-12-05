-- E-mails em minúsculas e sem espaços: "Ana@X.com" e "ana@x.com" passam a ser a mesma conta.
-- Contas em conflito (o mesmo e-mail em caixas diferentes) ficam como estão; o login as
-- encontra sem diferenciar maiúsculas (UsersService.findByEmail), começando pela mais antiga.
UPDATE "User" u
SET "email" = lower(trim(u."email"))
WHERE u."email" <> lower(trim(u."email"))
  AND NOT EXISTS (
    SELECT 1 FROM "User" o
    WHERE o."id" <> u."id" AND lower(trim(o."email")) = lower(trim(u."email"))
  );
