ALTER TABLE "IdCard" ADD COLUMN "verificationRandomId" TEXT;
ALTER TABLE "IdCard" ADD COLUMN "verificationTokenHash" TEXT;
ALTER TABLE "IdCard" ADD COLUMN "verificationTokenIssuedAt" DATETIME;
ALTER TABLE "ScanLog" ADD COLUMN "ipAddressHash" TEXT;

CREATE UNIQUE INDEX "IdCard_verificationRandomId_key" ON "IdCard"("verificationRandomId");
CREATE UNIQUE INDEX "IdCard_verificationTokenHash_key" ON "IdCard"("verificationTokenHash");
