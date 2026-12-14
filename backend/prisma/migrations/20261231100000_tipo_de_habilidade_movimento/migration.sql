-- Tipo novo de habilidade: Ativa (movimento), pedido do autor em 2026-12-12.
-- As habilidades que já existem não mudam de tipo.
ALTER TYPE "SkillType" ADD VALUE IF NOT EXISTS 'ATIVA_MOVIMENTO' AFTER 'ATIVA_ACAO';
