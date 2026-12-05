-- Fase 4c: Mesa em tela cheia (tabuleiro infinito, várias peças por pessoa,
-- criaturas do Mestre, Vida/Centelha na mesa, desenhos e regra de RPG).

-- Mesa: sai a descrição e o tamanho da grade (agora infinita); entra a regra de RPG
ALTER TABLE "GameTable" DROP COLUMN "description",
DROP COLUMN "gridCols",
DROP COLUMN "gridRows",
ADD COLUMN     "ruleset" VARCHAR(30) NOT NULL DEFAULT 'RPGMAKER';

-- Peças: dono, Vida/Centelha atuais e dados de criatura
ALTER TABLE "TableToken" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "hp" INTEGER,
ADD COLUMN     "maxHp" INTEGER,
ADD COLUMN     "name" VARCHAR(50),
ADD COLUMN     "ownerId" INTEGER,
ADD COLUMN     "spark" INTEGER,
ALTER COLUMN "characterId" DROP NOT NULL;

-- As peças que já existem pertencem ao dono do personagem
UPDATE "TableToken" t SET "ownerId" = c."userId" FROM "Character" c WHERE c."id" = t."characterId";
ALTER TABLE "TableToken" ALTER COLUMN "ownerId" SET NOT NULL;

-- O "personagem escolhido" do membro vira só as peças no tabuleiro (que já existem)
ALTER TABLE "TableMember" DROP CONSTRAINT "TableMember_characterId_fkey";
ALTER TABLE "TableMember" DROP COLUMN "characterId";

-- Desenhos
CREATE TABLE "TableDrawing" (
    "id" SERIAL NOT NULL,
    "shape" VARCHAR(10) NOT NULL,
    "color" VARCHAR(7) NOT NULL,
    "width" DOUBLE PRECISION NOT NULL,
    "points" JSONB NOT NULL,
    "tableId" INTEGER NOT NULL,
    "authorId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TableDrawing_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TableDrawing_tableId_idx" ON "TableDrawing"("tableId");
CREATE INDEX "TableToken_tableId_idx" ON "TableToken"("tableId");

ALTER TABLE "TableToken" ADD CONSTRAINT "TableToken_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TableDrawing" ADD CONSTRAINT "TableDrawing_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "GameTable"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TableDrawing" ADD CONSTRAINT "TableDrawing_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
