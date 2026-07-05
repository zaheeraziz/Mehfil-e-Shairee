import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2];

if (!target) {
  throw new Error("Pass the import JSON path to repair.");
}

const filePath = path.resolve(root, target);
const payload = JSON.parse(await readFile(filePath, "utf8"));

for (const reading of payload.readings || []) {
  if (reading.id === "bal-e-jibril-part02-01-ا-علےحضرت-شہید-امیرالمومنین-نادر-شاہ-غازی") {
    repairNadirShahGhazniReading(reading);
  }
  if (reading.id === "bal-e-jibril-part02-13-قرطبہ-میں-لکھے-گئے") {
    repairCordobaReading(reading);
  }
}

await writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
console.log(`Repaired known import quirks in ${path.relative(root, filePath)}`);

function repairNadirShahGhazniReading(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  const epigraph = lines[0];
  const poemLines = lines
    .slice(1)
    .filter(line => !/^1\s*یہ مصرع/.test(line))
    .filter(line => !/^-{3,}$/.test(line))
    .concat(["ابھی اس بحر میں باقی ہیں لاکھوں لولوئے لالا"]);

  if (poemLines.length !== 50) {
    throw new Error(`Expected 50 poem lines after repair, received ${poemLines.length}`);
  }

  reading.epigraph = epigraph;
  reading.verses = Array.from({ length: poemLines.length / 2 }, (_, index) => ({
    lines: poemLines.slice(index * 2, index * 2 + 2)
  }));
  reading.reviewNotes = [
    "Promoted from full-book Academy import for batch generation.",
    "Generated explanation, translation, context, and word meanings still require editorial review before public use.",
    "Importer repair: kept the opening Persian epigraph separately, removed footnote/separator lines, and restored the final line from the official Iqbal Academy page."
  ];
}

function repairCordobaReading(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  const withoutDuplicatedTitle = lines[0] === lines[1] ? lines.slice(1) : lines;
  const poemLines = withoutDuplicatedTitle.concat(["مری نوا میں ہے سوز و سرور عہد شباب"]);

  if (poemLines.length !== 14) {
    throw new Error(`Expected 14 Cordoba poem lines after repair, received ${poemLines.length}`);
  }

  reading.verses = Array.from({ length: poemLines.length / 2 }, (_, index) => ({
    lines: poemLines.slice(index * 2, index * 2 + 2)
  }));
  reading.reviewNotes = [
    "Promoted from full-book Academy import for batch generation.",
    "Generated explanation, translation, context, and word meanings still require editorial review before public use.",
    "Importer repair: removed the duplicated title line and restored the final line from the official Iqbal Academy page."
  ];
}
