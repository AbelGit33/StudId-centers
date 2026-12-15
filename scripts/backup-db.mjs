#!/usr/bin/env node
/**
 * Creates a consistent SQLite backup while the app is running.
 *
 *   npm run db:backup
 *   npm run db:backup -- /var/data/backups/inu-id-2026-12-15.db
 *
 * `VACUUM INTO` produces a single-file snapshot that includes committed
 * write-ahead-log data, so it is safer than copying a live .db file.
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.resolve(
  process.argv[2] ?? path.join("backups", `inu-id-${timestamp}.db`),
);

mkdirSync(path.dirname(target), { recursive: true });
if (existsSync(target)) {
  console.error(`Refusing to overwrite existing backup: ${target}`);
  process.exit(1);
}

const prisma = new PrismaClient();

try {
  await prisma.$executeRawUnsafe(`VACUUM INTO '${target.replaceAll("'", "''")}'`);
  console.log(`SQLite backup written to ${target}`);
} finally {
  await prisma.$disconnect();
}
