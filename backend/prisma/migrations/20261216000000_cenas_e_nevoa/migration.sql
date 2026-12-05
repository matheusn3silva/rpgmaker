-- Cenas da mesa + névoa de guerra.
-- Cada mesa existente ganha a "Cena 1" com o mapa/grade que ela já tinha;
-- as peças e os desenhos passam para essa cena, que vira a ativa.

-- 1. Cenas
CREATE TABLE "TableScene" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "backgroundUrl" TEXT,
    "backgroundX" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "backgroundY" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "backgroundWidth" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "showGrid" BOOLEAN NOT NULL DEFAULT true,
    "fogEnabled" BOOLEAN NOT NULL DEFAULT false,
    "fog" JSONB NOT NULL DEFAULT '[]',
    "tableId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TableScene_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TableScene_tableId_idx" ON "TableScene"("tableId");
ALTER TABLE "TableScene" ADD CONSTRAINT "TableScene_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "GameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 2. "Cena 1" de cada mesa, com o mapa atual
INSERT INTO "TableScene" ("name", "backgroundUrl", "backgroundX", "backgroundY", "backgroundWidth", "showGrid", "tableId", "createdAt")
SELECT 'Cena 1', "backgroundUrl", "backgroundX", "backgroundY", "backgroundWidth", "showGrid", "id", "createdAt"
FROM "GameTable";

-- 3. Cena ativa
ALTER TABLE "GameTable" ADD COLUMN "activeSceneId" INTEGER;
UPDATE "GameTable" g SET "activeSceneId" = s."id" FROM "TableScene" s WHERE s."tableId" = g."id";
CREATE UNIQUE INDEX "GameTable_activeSceneId_key" ON "GameTable"("activeSceneId");
ALTER TABLE "GameTable" ADD CONSTRAINT "GameTable_activeSceneId_fkey" FOREIGN KEY ("activeSceneId") REFERENCES "TableScene"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 4. Peças e desenhos vão para a cena da mesa
ALTER TABLE "TableToken" ADD COLUMN "sceneId" INTEGER;
UPDATE "TableToken" t SET "sceneId" = g."activeSceneId" FROM "GameTable" g WHERE g."id" = t."tableId";
ALTER TABLE "TableToken" ALTER COLUMN "sceneId" SET NOT NULL;
CREATE INDEX "TableToken_sceneId_idx" ON "TableToken"("sceneId");
ALTER TABLE "TableToken" ADD CONSTRAINT "TableToken_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "TableScene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TableDrawing" ADD COLUMN "sceneId" INTEGER;
UPDATE "TableDrawing" d SET "sceneId" = g."activeSceneId" FROM "GameTable" g WHERE g."id" = d."tableId";
ALTER TABLE "TableDrawing" ALTER COLUMN "sceneId" SET NOT NULL;
CREATE INDEX "TableDrawing_sceneId_idx" ON "TableDrawing"("sceneId");
ALTER TABLE "TableDrawing" ADD CONSTRAINT "TableDrawing_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "TableScene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. O mapa agora mora na cena
ALTER TABLE "GameTable" DROP COLUMN "backgroundUrl",
DROP COLUMN "backgroundWidth",
DROP COLUMN "backgroundX",
DROP COLUMN "backgroundY",
DROP COLUMN "showGrid";
