import { access, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const importName = readArg("--import");
const skipFirst = args.includes("--skip-first");

if (!importName) {
  throw new Error("Pass --import with the promoted import file stem.");
}

const importPath = path.join(root, "content", "imports", `${importName}.json`);
const batch = JSON.parse(await readFile(importPath, "utf8"));
const readings = skipFirst ? batch.readings.slice(1) : batch.readings;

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

async function exists(filePath) {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
