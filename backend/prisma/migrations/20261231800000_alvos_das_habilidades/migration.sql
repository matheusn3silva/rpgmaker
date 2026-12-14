-- Alvos e efeito das habilidades (pedido do autor em 2026-12-14): ao usar na Mesa, a habilidade
-- pede as peças afetadas e aplica nelas o dano ou a cura rolados e um efeito pronto.
-- NULL = sem alvos (como antes).
ALTER TABLE "Skill" ADD COLUMN "targeting" JSONB;

ALTER TABLE "CharacterSkill" ADD COLUMN "targeting" JSONB;
