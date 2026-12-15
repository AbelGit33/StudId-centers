-- Add the catalogue duration for each academic program.
-- Existing programmes default to four years; longer programmes are set by the seed.
ALTER TABLE "Program" ADD COLUMN "durationYears" INTEGER NOT NULL DEFAULT 4;
