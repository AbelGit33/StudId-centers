ALTER TABLE "ReplacementRequest" ADD COLUMN "requestType" TEXT NOT NULL DEFAULT 'LOST';
ALTER TABLE "ReplacementRequest" ADD COLUMN "documentStorageKey" TEXT;
ALTER TABLE "ReplacementRequest" ADD COLUMN "reviewNote" TEXT;
