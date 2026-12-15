#!/usr/bin/env node
/**
 * Production start command for the Render Node runtime.
 *
 * A persistent disk is not mounted during Render's build or pre-deploy phases,
 * so migrations and seeding must run here, after the disk is attached and
 * before Next.js starts accepting traffic.
 */
import { mkdirSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();

function ensureDirectory(directory) {
  if (!directory) return;
  mkdirSync(path.resolve(root, directory), { recursive: true });
}

const databaseUrl = process.env.DATABASE_URL ?? "";
if (databaseUrl.startsWith("file:")) {
  const databasePath = databaseUrl.slice("file:".length);
  if (path.isAbsolute(databasePath)) ensureDirectory(path.dirname(databasePath));
}

ensureDirectory(process.env.PHOTO_STORAGE_DIR);
ensureDirectory(process.env.PRIVATE_DOCUMENTS_DIR);

function run(label, entrypoint, args) {
  console.log(`[start] ${label}`);
  const result = spawnSync(process.execPath, [path.join(root, entrypoint), ...args], {
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) {
    console.error(`[start] ${label} failed with exit code ${result.status ?? "unknown"}.`);
    process.exit(result.status ?? 1);
  }
}

run("Applying database migrations", "node_modules/prisma/build/index.js", [
  "migrate",
  "deploy",
  "--schema",
  "prisma/schema.prisma",
]);

run("Seeding roles, academic catalogue, and configuration", "node_modules/tsx/dist/cli.mjs", [
  "prisma/seed.ts",
]);

const port = process.env.PORT || "3000";
console.log(`[start] Starting Next.js on 0.0.0.0:${port}`);
const server = spawn(
  process.execPath,
  [
    path.join(root, "node_modules/next/dist/bin/next"),
    "start",
    "--hostname",
    "0.0.0.0",
    "--port",
    port,
  ],
  { stdio: "inherit", env: process.env },
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}

server.on("exit", (code) => {
  process.exit(code ?? 0);
});
