import { access, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const importName = readArg("--import");
const skipFirst = args.includes("--skip-first");
const excludedIds = new Set(readArgs("--exclude"));

if (!importName) {
  throw new Error("Pass --import with the promoted import file stem.");
}

const importPath = path.join(root, "content", "imports", `${importName}.json`);
const batch = JSON.parse(await readFile(importPath, "utf8"));
const selectedReadings = skipFirst ? batch.readings.slice(1) : batch.readings;
const readings = selectedReadings.filter(reading => !excludedIds.has(reading.id));

for (const reading of readings) {
  const draftPath = path.join(root, "content", "drafts", `${reading.id}.json`);
  if (await exists(draftPath)) {
    console.log(`Skipping existing draft: ${reading.id}`);
    continue;
  }

  console.log(`Generating draft: ${reading.id}`);
  const result = spawnSync("npm", ["run", "draft", "--", reading.id], {
    cwd: root,
    encoding: "utf8",
    stdio: "inherit"
  });

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

function readArg(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}

function readArgs(name) {
  return args.flatMap((arg, index) => arg === name && args[index + 1] ? [args[index + 1]] : []);
}

async function exists(filePath) {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
