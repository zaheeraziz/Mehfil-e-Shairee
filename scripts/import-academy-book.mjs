// Imports a whole book from Iqbal Academy Pakistan for REVIEW ONLY.
// Text comes from the Academy's current site and every line is compared with
// its older Unicode HTML edition. Differences are recorded, never resolved here.
//
//   npm run import:book -- bang-e-dra [--cache <folder>]

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  comparisonKey, normalizeUrdu, parseCurrentPage, parseLegacyContents, parseLegacyPage
} from "./lib/academy-pages.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const cacheIndex = args.indexOf("--cache");
const cacheDir = cacheIndex >= 0 ? args[cacheIndex + 1] : null;
const slug = args.find((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--cache");
if (!slug || !/^[a-z-]+$/.test(slug)) throw new Error("Pass a book, for example: npm run import:book -- bang-e-dra");

const { default: book } = await import(`./books/${slug}.mjs`);
if (cacheDir) await mkdir(cacheDir, { recursive: true });

const legacyLinks = parseLegacyContents(await getPage(book.legacyContentsUrl, "legacy-contents"));
if (legacyLinks.length !== book.expectedReadings) {
  throw new Error(`Expected ${book.expectedReadings} contents entries, found ${legacyLinks.length}.`);
}

const orders = legacyLinks.map((_, index) => index + 1);
const readings = await mapWithLimit(orders, 6, importReading);

const payload = {
  schemaVersion: 1,
  source: {
    publisher: "Iqbal Academy Pakistan",
    contentsUrl: book.contentsUrl,
    comparedWithUrl: book.legacyContentsUrl,
    collection: book.name
  },
  reviewRequired: true,
  importedAt: new Date().toISOString(),
  readings
};
const outputPath = path.join(root, "content", "imports", `${book.slug}-academy-full.json`);
await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
const differing = readings.filter(reading => reading.sourceDifferences.length);
console.log(`Imported ${readings.length} ${book.name} entries to ${path.relative(root, outputPath)}`);
console.log(`${differing.length} entries have wording differences between the two Academy editions.`);
console.log("Status: review required. Nothing was approved, annotated or queued.");

async function importReading(order) {
  const legacyUrl = new URL(legacyLinks[order - 1], book.legacyContentsUrl).href;
  const [currentHtml, legacyHtml] = await Promise.all([
    getPage(book.pageUrl(order), `current-${order}`),
    getPage(legacyUrl, `legacy-${order}`)
  ]);
  try {
    return buildReading(order, parseCurrentPage(currentHtml), parseLegacyPage(legacyHtml), legacyUrl);
  } catch (error) {
    throw new Error(`${book.slug} ${order}: ${error.message}`);
  }
}

function buildReading(order, page, legacyLines, legacyUrl) {
  const section = book.sections.find(item => order >= item.from && order <= item.to);
  const notes = [
    "Imported automatically from Iqbal Academy Pakistan.",
    "Original Urdu text and poem boundaries require human review before approval."
  ];
  let stanzas = page.stanzas.filter(stanza => stanza.length);
  if (!stanzas.length) throw new Error("no poem lines found");

  const attribution = book.attributions?.[order];
  if (attribution) {
    if (stanzas.at(-1).at(-1) !== attribution) throw new Error("expected attribution line not found");
    stanzas = stanzas.map((stanza, index) => index === stanzas.length - 1 ? stanza.slice(0, -1) : stanza).filter(stanza => stanza.length);
  }
  if (book.stanzaSizes?.[order]) {
    stanzas = splitBySizes(stanzas.flat(), book.stanzaSizes[order]);
    notes.push("Moved a stanza break that split a couplet on the Academy page.");
  }
  if (book.joinLastLine?.includes(order)) {
    if (stanzas.at(-1).length !== 1) throw new Error("expected a separate last line");
    stanzas = [...stanzas.slice(0, -2), [...stanzas.at(-2), ...stanzas.at(-1)]];
  }

  const verses = [];
  let speaker = "";
  let footnoteMarks = 0;
  stanzas.forEach((stanza, stanzaIndex) => {
    // Labels are lifted out of the verse but kept as metadata on the verse they introduce.
    const lines = [];
    const labels = new Map();
    for (const raw of stanza) {
      if (raw === "ق") labels.set(lines.length, { ...labels.get(lines.length), marker: raw });
      else if (book.speakers?.[order]?.includes(raw)) labels.set(lines.length, { ...labels.get(lines.length), speaker: raw });
      else if (book.headings?.[order]?.includes(raw)) {
        const previous = labels.get(lines.length)?.heading;
        labels.set(lines.length, { ...labels.get(lines.length), heading: previous ? `${previous} · ${raw}` : raw });
      } else {
        if (raw.includes("*")) footnoteMarks += 1;
        lines.push(normalizeUrdu(raw.replaceAll("*", "")));
      }
    }

    const sizes = versePlan(order, stanzaIndex + 1, lines.length);
    let position = 0;
    for (const size of sizes) {
      const label = labels.get(position) || {};
      labels.delete(position);
      if (label.speaker) speaker = label.speaker;
      verses.push({
        lines: lines.slice(position, position + size),
        ...(lines.length > size ? { stanza: stanzaIndex + 1 } : {}),
        ...(speaker ? { speaker } : {}),
        ...(label.heading ? { heading: label.heading } : {}),
        ...(label.marker ? { marker: label.marker } : {})
      });
      position += size;
    }
    if (labels.size) throw new Error(`a label falls inside a verse in stanza ${stanzaIndex + 1}`);
  });
  if (footnoteMarks) notes.push("Removed a footnote asterisk; the Academy page does not include the footnote.");

  const firstLine = verses[0].lines[0];
  const title = resolveTitle(order, section, page.title, firstLine, legacyLines);
  const comparison = compareEditions(order, verses, legacyLines, title);

  return {
    id: `${book.slug}-${section.key}-${String(order - section.from + 1).padStart(2, "0")}`,
    title,
    ...(comparison.subtitle ? { subtitle: comparison.subtitle } : {}),
    ...(attribution ? { attribution } : {}),
    sourceUrl: book.pageUrl(order),
    legacySourceUrl: legacyUrl,
    sequence: order,
    section: { key: section.key, kind: section.kind, collection: section.collection },
    collection: section.collection,
    sourceChecked: false,
    importStatus: "academy_text_imported_review_required",
    reviewNotes: notes,
    ...(book.refrains?.[order] ? { refrain: book.refrains[order] } : {}),
    lineCount: verses.reduce((sum, verse) => sum + verse.lines.length, 0),
    comparedLineCount: comparison.lineCount,
    sourceDifferences: comparison.differences,
    verses
  };
}

function versePlan(order, stanzaNumber, length) {
  const plan = book.verseSizes?.[order];
  const custom = Array.isArray(plan) ? plan[stanzaNumber - 1] : plan?.[stanzaNumber];
  if (custom) {
    if (custom.reduce((sum, size) => sum + size, 0) !== length) throw new Error(`stanza ${stanzaNumber} no longer has the expected ${length} lines`);
    return custom;
  }
  if (length === 3 && book.joinLastLine?.includes(order)) return [3];
  if (length % 2) throw new Error(`stanza ${stanzaNumber} has an unexplained odd line count (${length})`);
  return Array(length / 2).fill(2);
}

function resolveTitle(order, section, pageTitle, firstLine, legacyLines) {
  if (section.kind === "ghazal" || section.kind === "zarifana") {
    // "٭" and "غزلیات"/"ظریفانہ" are separators; an untitled poem is known by its first line.
    if (!["٭", "غزلیات", "ظریفانہ"].includes(pageTitle)) throw new Error(`unexpected title ${pageTitle}`);
    return firstLine;
  }
  const fromLegacy = book.titleFromLegacy?.[order];
  if (fromLegacy) {
    if (comparisonKey(legacyLines[0].text) !== comparisonKey(fromLegacy)) throw new Error("title does not match the older edition");
    return fromLegacy;
  }
  const spaced = book.titleSpacing?.[order];
  if (spaced && comparisonKey(spaced) !== comparisonKey(pageTitle)) throw new Error("a title spacing fix may not change letters");
  return spaced || pageTitle;
}

/** Aligns both editions line by line and reports wording differences for a human to settle. */
function compareEditions(order, verses, legacyLines, title) {
  const current = verses.flatMap(verse => verse.lines);
  const currentKeys = current.map(comparisonKey);
  const known = new Set(currentKeys);
  const titleKey = comparisonKey(title);
  const labelKeys = new Set(["ق", "سعدی", ...verses.flatMap(verse => [verse.speaker, ...(verse.heading || "").split(" · ")]).filter(Boolean)].map(comparisonKey));

  const older = [];
  const subtitles = [];
  legacyLines.forEach((line, index) => {
    const key = comparisonKey(line.text);
    if (index === 0 && line.role === "heading") return; // the page's own title
    if (book.olderSubtitles?.[order] === line.text) subtitles.push(line.text);
    else if (known.has(key)) older.push(line.text);
    else if (labelKeys.has(key) || key === titleKey) return;
    else if (line.role === "heading") {
      if (key && !titleKey.includes(key)) subtitles.push(line.text.replace(/[()]/g, "").trim());
    } else older.push(line.text);
  });
  const olderKeys = older.map(comparisonKey);
  let joinedLines = 0;
  const differences = align(currentKeys, olderKeys).filter(([left, right]) => {
    // The same words with a missing line break are not a wording difference.
    const sameWords = left.map(index => currentKeys[index]).join("") === right.map(index => olderKeys[index]).join("");
    if (sameWords) joinedLines += left.length - right.length;
    return !sameWords;
  });

  const subtitle = subtitles.join(" · ");
  const spaced = book.subtitleSpacing?.[order];
  if (spaced && comparisonKey(spaced) !== comparisonKey(subtitle)) throw new Error("a subtitle spacing fix may not change letters");
  return {
    lineCount: older.length + joinedLines,
    subtitle: spaced || subtitle,
    differences: differences.map(([left, right]) => ({
      current: left.map(index => current[index]).join(" / "),
      older: right.map(index => older[index]).join(" / ")
    }))
  };
}

function align(left, right) {
  const table = Array.from({ length: left.length + 1 }, () => new Uint16Array(right.length + 1));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      table[i][j] = left[i] === right[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const gaps = [];
  let gap = [[], []];
  let i = 0;
  let j = 0;
  const close = () => {
    if (gap[0].length || gap[1].length) gaps.push(gap);
    gap = [[], []];
  };
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) { close(); i += 1; j += 1; }
    else if (j >= right.length || (i < left.length && table[i + 1][j] >= table[i][j + 1])) gap[0].push(i++);
    else gap[1].push(j++);
  }
  close();
  return gaps;
}

function splitBySizes(lines, sizes) {
  if (sizes.reduce((sum, size) => sum + size, 0) !== lines.length) throw new Error("configured stanza sizes no longer fit");
  let start = 0;
  return sizes.map(size => lines.slice(start, start += size));
}

async function getPage(url, name) {
  const cached = cacheDir && path.join(cacheDir, `${name}.html`);
  if (cached) {
    try { return await readFile(cached, "utf8"); } catch { /* not cached yet */ }
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  const html = await response.text();
  if (cached) await writeFile(cached, html, "utf8");
  return html;
}

async function mapWithLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index]);
    }
  }));
  return results;
}
