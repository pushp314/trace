#!/usr/bin/env node
/**
 * Cloudflare R2 Public Game Asset Sync Script (TRACE-007)
 *
 * Safely uploads public game assets (`public/assets/**`) to Cloudflare R2 using
 * the S3-compatible SDK. Never uploads `.env`, saves, or private data, and
 * NEVER deletes remote objects automatically.
 *
 * Usage:
 *   node scripts/upload-r2.mjs --dry-run
 *   node scripts/upload-r2.mjs --execute
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
const MANIFEST_PATH = path.join(ASSETS_DIR, 'asset-manifest.json');

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

function parseArgs(argv) {
  const execute = argv.includes('--execute');
  const dryRun = argv.includes('--dry-run') || !execute;
  const maxRetries = 3;
  return { dryRun, execute, maxRetries };
}

async function collectFilesRecursive(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await collectFilesRecursive(fullPath)));
    } else if (entry.isFile() && !entry.name.startsWith('.')) {
      out.push(fullPath);
    }
  }
  return out.sort();
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

function computeSha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function withRetries(fn, maxRetries, label) {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      if (attempt >= maxRetries) {
        throw err;
      }
      const delayMs = attempt * 400;
      console.warn(`[retry ${attempt}/${maxRetries - 1}] ${label} (${err?.message ?? err})`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

async function verifyManifestAssetsExist(manifestRaw) {
  const manifest = JSON.parse(manifestRaw);
  const missing = [];
  const referenced = [];

  for (const group of [manifest.tilesets, manifest.sprites, manifest.ui, manifest.portraits, manifest.audio]) {
    if (!Array.isArray(group)) continue;
    for (const item of group) {
      if (item?.path) referenced.push(item.path);
      if (item?.licensePath) referenced.push(item.licensePath);
    }
  }

  for (const assetPath of referenced) {
    const rel = assetPath.replace(/^\/+/, '');
    const fullPath = path.join(PUBLIC_DIR, rel);
    try {
      await fs.access(fullPath);
    } catch {
      missing.push(assetPath);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Manifest references missing local assets:\n  - ${missing.join('\n  - ')}`);
  }

  return manifest;
}

async function main() {
  const { dryRun, maxRetries } = parseArgs(process.argv.slice(2));
  console.log(`TRACE Cloudflare R2 Asset Sync (${dryRun ? 'DRY RUN — no network writes' : 'EXECUTE'})`);

  const manifestRaw = await fs.readFile(MANIFEST_PATH, 'utf-8');
  const manifest = await verifyManifestAssetsExist(manifestRaw);
  const manifestVersion = manifest.version ?? 1;
  const files = await collectFilesRecursive(ASSETS_DIR);

  const plan = [];
  for (const absPath of files) {
    const relFromPublic = path.relative(PUBLIC_DIR, absPath).split(path.sep).join('/');
    const buf = await fs.readFile(absPath);
    const sha256 = computeSha256(buf);
    const shortHash = sha256.slice(0, 8);
    const ext = path.extname(relFromPublic);
    const baseNoExt = relFromPublic.slice(0, relFromPublic.length - ext.length);
    const versionedKey = `v${manifestVersion}/${baseNoExt}.${shortHash}${ext}`;
    const canonicalKey = relFromPublic;

    const isManifest = relFromPublic.endsWith('asset-manifest.json');
    plan.push({
      absPath,
      canonicalKey,
      versionedKey,
      sha256,
      sizeBytes: buf.byteLength,
      contentType: getContentType(absPath),
      canonicalCacheControl: isManifest
        ? 'public, max-age=300, must-revalidate'
        : 'public, max-age=86400',
      versionedCacheControl: 'public, max-age=31536000, immutable',
      buf,
    });
  }

  console.log(`Verified ${plan.length} public asset files from ${ASSETS_DIR}`);
  if (dryRun) {
    for (const item of plan) {
      console.log(
        `  [DRY-RUN] ${item.canonicalKey} (${item.sizeBytes}B, ${item.contentType}, sha256:${item.sha256.slice(0, 12)}) -> ${item.versionedKey}`,
      );
    }
    console.log('Dry-run completed cleanly. Pass --execute with R2_* env vars to upload.');
    return;
  }

  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      'Missing required R2 environment variables (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).',
    );
  }

  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  let uploaded = 0;
  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    const progress = `[${i + 1}/${plan.length}]`;

    // Skip immutable versioned object upload if identical hash already exists
    let versionExists = false;
    try {
      await client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: item.versionedKey,
        }),
      );
      versionExists = true;
    } catch {
      versionExists = false;
    }

    if (!versionExists) {
      await withRetries(
        () =>
          client.send(
            new PutObjectCommand({
              Bucket: bucket,
              Key: item.versionedKey,
              Body: item.buf,
              ContentType: item.contentType,
              CacheControl: item.versionedCacheControl,
              Metadata: { sha256: item.sha256 },
            }),
          ),
        maxRetries,
        `upload ${item.versionedKey}`,
      );
      uploaded += 1;
    }

    await withRetries(
      () =>
        client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: item.canonicalKey,
            Body: item.buf,
            ContentType: item.contentType,
            CacheControl: item.canonicalCacheControl,
            Metadata: { sha256: item.sha256, versionedKey: item.versionedKey },
          }),
        ),
      maxRetries,
      `upload ${item.canonicalKey}`,
    );
    uploaded += 1;
    console.log(`${progress} Synced ${item.canonicalKey} (sha256:${item.sha256.slice(0, 12)})`);
  }

  console.log(`R2 sync finished cleanly (${uploaded} PutObject calls completed; zero deletions).`);
}

main().catch((err) => {
  console.error('R2 sync failed:', err?.message ?? err);
  process.exit(1);
});
