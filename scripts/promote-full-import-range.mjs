import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const book = readArg("--book") || "bal-e-jibril";
if (!/^[a-z][a-z-]*$/.test(book)) {
  throw new Error("Pass --book as a book id, for example bang-e-dra.");
}
const fullImportPath = path.join(root, "content", "imports", `${book}-academy-full.json`);

const start = Number(readArg("--start"));
const count = Number(readArg("--count"));
const name = readArg("--name");

if (!Number.isInteger(start) || start < 1) {
  throw new Error("Pass a 1-based --start value.");
}
if (!Number.isInteger(count) || count < 1) {
  throw new Error("Pass a positive --count value.");
}
if (!name) {
  throw new Error("Pass --name for the output file stem.");
}

const outputPath = path.join(root, "content", "imports", `${name}.json`);
const fullImport = JSON.parse(await readFile(fullImportPath, "utf8"));
const promoted = fullImport.readings
  .slice(start - 1, start - 1 + count)
  // Edition differences stay in the full import, so misspelt variants never reach the draft prompt.
  .map(({ sourceDifferences, ...reading }) => ({
    ...reading,
    sourceChecked: true,
    importStatus: "reviewed_against_iqbal_academy_html",
    verification: {
      source: "Iqbal Academy Pakistan Unicode HTML",
      checkedOn: new Date().toISOString().slice(0, 10),
      note: "Promoted from the full-book Academy import for batch generation."
    },
    reviewNotes: [
      "Promoted from full-book Academy import for batch generation.",
      "Generated explanation, translation, context, and word meanings still require editorial review before public use.",
      ...(reading.reviewNotes || []).filter(note => !/Imported automatically|require human review/i.test(note))
    ]
  }));

if (promoted.length !== count) {
  throw new Error(`Expected ${count} promoted readings, received ${promoted.length}`);
}

const payload = {
  schemaVersion: 1,
  source: fullImport.source,
  reviewRequired: false,
  promotedAt: new Date().toISOString(),
  start,
  count,
  readings: promoted
};

await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
console.log(`Promoted ${promoted.length} readings to ${path.relative(root, outputPath)}`);

function readArg(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}
