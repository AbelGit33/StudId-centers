import "server-only";

import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const MAX_SIGNED_URL_SECONDS = 5 * 60;
const MAX_SIGNATURE_FUTURE_SECONDS = MAX_SIGNED_URL_SECONDS;

function signingSecret() {
  const secret = process.env.PHOTO_SIGNING_SECRET || process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("PHOTO_SIGNING_SECRET or a 32-character AUTH_SECRET is required.");
  return secret;
}

function getS3() {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) throw new Error("S3_BUCKET must be set when PHOTO_STORAGE_DRIVER=s3.");
  return {
    bucket,
    client: new S3Client({
      region: process.env.AWS_REGION ?? "us-east-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    }),
  };
}

function localRoot() {
  return path.resolve(/* turbopackIgnore: true */ process.env.PHOTO_STORAGE_DIR ?? path.join(process.cwd(), "private-photos"));
}

function localPath(key: string) {
  const root = localRoot();
  const resolved = path.resolve(root, key);
  const relative = path.relative(root, resolved);
  if (!relative || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error("Invalid photo storage key.");
  }
  return resolved;
}

function isS3() {
  return process.env.PHOTO_STORAGE_DRIVER === "s3";
}

export function createPhotoStorageKey(studentId: string) {
  return `photos/${studentId}/${randomUUID()}.webp`;
}

export function assertPhotoSigningConfigured() {
  signingSecret();
}

export async function storePrivatePhoto(key: string, bytes: Buffer) {
  if (isS3()) {
    const { bucket, client } = getS3();
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: "image/webp",
      CacheControl: "private, no-store",
    }));
    return;
  }
  const destination = localPath(key);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, bytes, { flag: "wx" });
}

export async function readPrivatePhoto(key: string) {
  if (isS3()) {
    const { bucket, client } = getS3();
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!response.Body) throw new Error("Stored photo has no content.");
    return Buffer.from(await response.Body.transformToByteArray());
  }
  return readFile(/* turbopackIgnore: true */ localPath(key));
}

export async function deletePrivatePhoto(key: string) {
  if (isS3()) {
    const { bucket, client } = getS3();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return;
  }
  await unlink(localPath(key)).catch((error: unknown) => {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error;
  });
}

export function createSignedPhotoUrl(photoId: string) {
  const expires = Math.floor(Date.now() / 1000) + MAX_SIGNED_URL_SECONDS;
  const signature = createHmac("sha256", signingSecret()).update(`${photoId}:${expires}`).digest("hex");
  return `/api/photos/${encodeURIComponent(photoId)}?expires=${expires}&signature=${signature}`;
}

export function verifySignedPhotoUrl(photoId: string, expiresText: string | null, signature: string | null) {
  if (!expiresText || !signature || !/^\d{10}$/.test(expiresText) || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expires = Number(expiresText);
  const now = Math.floor(Date.now() / 1000);
  if (expires <= now || expires > now + MAX_SIGNATURE_FUTURE_SECONDS) return false;
  const expected = createHmac("sha256", signingSecret()).update(`${photoId}:${expires}`).digest();
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
