-- Obstáculos que bloqueiam a visão e versão da névoa ("Cobrir tudo" esquece o que foi visto)
ALTER TABLE "TableScene" ADD COLUMN "fogVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "TableScene" ADD COLUMN "walls" JSONB NOT NULL DEFAULT '[]';

-- O que cada jogador já viu numa cena (penumbra)
CREATE TABLE "TableSceneMemory" (
    "id" SERIAL NOT NULL,
    "sceneId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "spans" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TableSceneMemory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TableSceneMemory_sceneId_userId_key" ON "TableSceneMemory"("sceneId", "userId");

ALTER TABLE "TableSceneMemory" ADD CONSTRAINT "TableSceneMemory_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "TableScene"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TableSceneMemory" ADD CONSTRAINT "TableSceneMemory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
