-- Fase 4g: imagem de fundo (mapa) no tabuleiro e grade opcional
ALTER TABLE "GameTable" ADD COLUMN "backgroundUrl" TEXT,
ADD COLUMN "backgroundX" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "backgroundY" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "backgroundWidth" DOUBLE PRECISION NOT NULL DEFAULT 20,
ADD COLUMN "showGrid" BOOLEAN NOT NULL DEFAULT true;
