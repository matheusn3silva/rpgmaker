-- Lixeira dos desenhos: apagar (ou limpar) guarda o desenho por um tempo, para o Ctrl+Z devolver.
ALTER TABLE "TableDrawing" ADD COLUMN "removedAt" TIMESTAMP(3);
ALTER TABLE "TableDrawing" ADD COLUMN "cleared" BOOLEAN NOT NULL DEFAULT false;
