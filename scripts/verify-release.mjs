import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestArg = process.argv[2];

if (!manifestArg) {
  throw new Error("Pass a release manifest, for example: npm run verify:release -- releases/v1.0.0.json");
}

const manifestPath = path.resolve(root, manifestArg);
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const failures = [];

for (const [relativePath, expected] of Object.entries(manifest.sha256 || {})) {
  const contents = await readFile(path.join(root, relativePath));
  const actual = createHash("sha256").update(contents).digest("hex");
  const status = actual === expected ? "OK" : "MISMATCH";
  console.log(`${status} ${relativePath}`);
  if (actual !== expected) failures.push({ relativePath, expected, actual });
}

if (failures.length) {
  console.error(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
} else {
  console.log(`Verified release payload: ${manifest.release}`);
}
