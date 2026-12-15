ALTER TABLE "IdCard" ADD COLUMN "printBatchId" TEXT;
ALTER TABLE "IdCard" ADD COLUMN "printedAt" DATETIME;
ALTER TABLE "IdCard" ADD COLUMN "collectedAt" DATETIME;

CREATE INDEX "IdCard_printBatchId_idx" ON "IdCard"("printBatchId");
