-- Batalha de uma cena: fila de iniciativa, rodada e de quem é a vez.
CREATE TABLE "TableCombat" (
    "id" SERIAL NOT NULL,
    "sceneId" INTEGER NOT NULL,
    "round" INTEGER NOT NULL DEFAULT 1,
    "turn" INTEGER NOT NULL DEFAULT 0,
    "entries" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TableCombat_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TableCombat_sceneId_key" ON "TableCombat"("sceneId");

ALTER TABLE "TableCombat" ADD CONSTRAINT "TableCombat_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "TableScene"("id") ON DELETE CASCADE ON UPDATE CASCADE;
