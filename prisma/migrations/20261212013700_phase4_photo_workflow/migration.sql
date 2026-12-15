ALTER TABLE "Photo" ADD COLUMN "reviewedById" TEXT REFERENCES "User"("id") ON DELETE SET NULL;
ALTER TABLE "Photo" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Photo" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW';
ALTER TABLE "Photo" ADD COLUMN "reviewReason" TEXT;
ALTER TABLE "Photo" ADD COLUMN "reviewedAt" DATETIME;

CREATE INDEX "Photo_studentId_version_idx" ON "Photo"("studentId", "version");
CREATE INDEX "Photo_status_createdAt_idx" ON "Photo"("status", "createdAt");
CREATE INDEX "Photo_reviewedById_idx" ON "Photo"("reviewedById");
