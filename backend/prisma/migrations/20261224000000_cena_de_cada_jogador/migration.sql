-- Cada jogador vê a sua cena (o Mestre escolhe); NULL = a cena principal da mesa.
-- AlterTable
ALTER TABLE "TableMember" ADD COLUMN "sceneId" INTEGER;

-- CreateIndex
CREATE INDEX "TableMember_sceneId_idx" ON "TableMember"("sceneId");

-- AddForeignKey
ALTER TABLE "TableMember" ADD CONSTRAINT "TableMember_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "TableScene"("id") ON DELETE SET NULL ON UPDATE CASCADE;
