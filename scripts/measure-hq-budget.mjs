import { gzipSync } from "node:zlib";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Gzip size of the client chunks the hangout loads that the rest of the site
 * does not. The shared Next.js runtime is the existing shell and is excluded.
 * Streamed music is not in the build.
 *
 * Hard cap is 18 MB. The target is 12 MB.
 */

const TARGET = 12 * 1024 * 1024;
const HARD_CAP = 18 * 1024 * 1024;
const root = join(import.meta.dirname, "..");
const nextDir = join(root, ".next");

const hqManifest = readManifest("server/app/hq/page/react-loadable-manifest.json");
const shellManifests = [
  "server/app/page/react-loadable-manifest.json",
  "server/app/(app)/builder/page/react-loadable-manifest.json",
];

const shellFiles = new Set(shellManifests.flatMap((path) => filesOf(readManifest(path))));
const hqFiles = filesOf(hqManifest).filter((file) => !shellFiles.has(file));

if (hqFiles.length === 0) {
  console.error("No hangout client chunks were found. Did `pnpm build` run?");
  process.exit(1);
}

let bytes = 0;
const counted = [];
for (const file of hqFiles) {
  const path = join(nextDir, file);
  if (!existsSync(path)) {
    console.error(`Missing chunk ${file}`);
    process.exit(1);
  }
  const gzip = gzipSync(readFileSync(path)).length;
  bytes += gzip;
  counted.push({ file, gzip });
}

counted.sort((a, b) => b.gzip - a.gzip);
const result = {
  bytes,
  megabytes: Number((bytes / 1024 / 1024).toFixed(3)),
  targetBytes: TARGET,
  hardCapBytes: HARD_CAP,
  withinTarget: bytes <= TARGET,
  withinHardCap: bytes <= HARD_CAP,
  files: counted,
};
console.log(JSON.stringify(result, null, 2));

if (bytes > HARD_CAP) {
  console.error(`HQ first load ${bytes} bytes exceeds the ${HARD_CAP} byte hard cap.`);
  process.exit(1);
}

function readManifest(relative) {
  const path = join(nextDir, relative);
  if (!existsSync(path)) return {};
  return JSON.parse(readFileSync(path, "utf8"));
}

function filesOf(manifest) {
  const files = [];
  for (const entry of Object.values(manifest)) {
    if (entry && Array.isArray(entry.files)) files.push(...entry.files);
  }
  return files;
}
