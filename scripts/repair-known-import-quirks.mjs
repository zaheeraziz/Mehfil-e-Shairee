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
  repairRemainingBookQuirks(reading);
}

function repairRemainingBookQuirks(reading) {
  reading.verses = reading.verses.flatMap(verse => verse.lines.length === 4
    ? [{ lines: verse.lines.slice(0, 2) }, { lines: verse.lines.slice(2, 4) }]
    : [verse]);

  const repairs = {
    "bal-e-jibril-part02-53-گرم-فغاں-ہے-جرس-اٹھ-کہ-گیا": reading => replaceSourceEncodingArtifact(reading, "راحuلہ", "راحلہ"),
    "bal-e-jibril-part02-55-ہر-اک-مقام-سے-آگے-گزر-گیا": reading => replaceSourceEncodingArtifact(reading, "ہuوا", "ہوا"),
    "bal-e-jibril-part06-01-دعا": repairDuaMetadata,
    "bal-e-jibril-part06-02-مسجد-قرطبہ-ہسپانیہ-کی-سرزمین-بالخصوص-قرطبہ": repairMasjidQurtaba,
    "bal-e-jibril-part06-10-پروانہ-اور-جگنو": reading => repairDialogue(reading, ["پروانہ", "جگنو"], 2),
    "bal-e-jibril-part06-18-لالہ-صحرا": repairLalaSahra,
    "bal-e-jibril-part06-20-زمانہ": repairZamana,
    "bal-e-jibril-part06-22-روح-ارضی-آدم-کا-استقبال-کرتی-ہے": repairRoohArzi,
    "bal-e-jibril-part06-23-پیرو-مرید": repairPirOMurid,
    "bal-e-jibril-part06-24-جبریل-وابلیس": reading => repairDialogue(reading, ["جبریل", "ابلیس"], 12),
    "bal-e-jibril-part06-28-جاوید-کے-نام": repairJavidKeNaam,
    "bal-e-jibril-part06-30-یورپ-سے-ایک-خط": repairEuropeLetter,
    "bal-e-jibril-part06-36-خوشحال-خاں-کی-وصیت": reading => removeTrailingVerses(reading, 1, "Removed separator and biographical footnote."),
    "bal-e-jibril-part06-37-تاتاری-کا-خواب": reading => removeTrailingVerses(reading, 1, "Removed separator and source footnote."),
    "bal-e-jibril-part06-39-ابوالعلامعری": reading => removeTrailingVerses(reading, 1, "Removed separator and lexical footnotes."),
    "bal-e-jibril-part06-47-ابلیس-کی-عرضداشت": repairIblisPetition,
    "bal-e-jibril-part06-58-شیر-اور-خچر": reading => repairDialogue(reading, ["شیر", "خچر"], 2),
    "bal-e-jibril-part06-59-چیونٹی-اورعقاب": reading => repairDialogue(reading, ["چیونٹی", "عقاب"], 2),
    // Typing slips in both Academy editions; spelling confirmed in other published texts of these poems.
    "bang-e-dra-part1-12": reading => repairOnce(reading, "قفسں", "قفس"),
    "bang-e-dra-part3-15": reading => repairOnce(reading, "گرادب", "گرداب"),
    "bang-e-dra-part1-36": reading => repairOnce(reading, "آفرنیش", "آفرینش"),
    "bang-e-dra-part1-41": reading => repairOnce(reading, "کس مظلوم", "کسی مظلوم"),
    "bang-e-dra-part3-47": reading => repairOnce(reading, "بادِ صج دم", "بادِ صبح دم"),
    "bang-e-dra-part3-54": reading => repairOnce(reading, "یک لحظ غافل", "یک لحظہ غافل"),
    "bang-e-dra-part3-01": repairBiladIslamiya,
    "bang-e-dra-part3-69": showHeadingsAsLabels
  };

  const repair = repairs[reading.id];
  if (repair) repair(reading);
}

function repairDialogue(reading, speakers, expectedVerses) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  const verses = [];
  let speaker = "";
  let block = [];
  const flush = () => {
    if (!speaker || !block.length) {
      throw new Error(`Unexpected ${reading.title} dialogue block for ${speaker || "missing speaker"}: ${block.length} lines`);
    }
    for (let index = 0; index < block.length; index += 2) {
      verses.push({ speaker, lines: block.slice(index, index + 2) });
    }
    block = [];
  };
  for (const line of lines) {
    if (speakers.includes(line)) {
      if (block.length) flush();
      speaker = line;
    } else {
      block.push(line);
    }
  }
  flush();
  if (verses.length !== expectedVerses) {
    throw new Error(`Expected ${expectedVerses} ${reading.title} dialogue couplets, received ${verses.length}`);
  }
  reading.verses = verses;
  addRepairNote(reading, `Separated ${speakers.join(" and ")} speaker labels from ${expectedVerses} complete dialogue couplets and retained each speaker as verse metadata.`);
}

function repairPirOMurid(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  const verses = [];
  let speaker = "";
  let block = [];
  const flush = () => {
    if (!speaker || block.length % 2) {
      throw new Error(`Unexpected پیر و مرید dialogue block for ${speaker || "missing speaker"}: ${block.length} lines`);
    }
    for (let index = 0; index < block.length; index += 2) {
      verses.push({ speaker, lines: block.slice(index, index + 2) });
    }
    block = [];
  };

  for (const line of lines) {
    const normalized = line.replace(/\s+/g, "");
    if (["مریدہندی", "پیررومی"].includes(normalized)) {
      if (block.length) flush();
      speaker = normalized === "مریدہندی" ? "مرید ہندی" : "پیر رومی";
    } else {
      block.push(line);
    }
  }
  flush();
  if (verses.length !== 58) throw new Error(`Expected 58 پیر و مرید couplets, received ${verses.length}`);
  reading.verses = verses;
  addRepairNote(reading, "Separated مرید ہندی and پیر رومی speaker labels from 58 complete dialogue couplets and retained each speaker as verse metadata.");
}

function repairDuaMetadata(reading) {
  const first = reading.verses[0]?.lines || [];
  if (first[0] !== "دعا" || !first[1]?.includes("مسجد قرطبہ")) {
    throw new Error("Unexpected دعا title/location metadata structure.");
  }
  reading.verses = reading.verses.slice(1);
  reading.verification = {
    ...(reading.verification || {}),
    poemSpecificPlace: "مسجد قرطبہ",
    poemSpecificPlaceEnglish: "Mosque of Cordoba"
  };
  addRepairNote(reading, "Moved the title and مسجد قرطبہ composition-place subtitle out of the poem lines and retained the place in verification metadata.");
}

function repairOnce(reading, artifact, replacement) {
  if (!reading.verses.some(verse => verse.lines.some(line => line.includes(artifact)))) return;
  replaceSourceEncodingArtifact(reading, artifact, replacement);
}

// The Academy's older edition of the same page reads ماوا (refuge), which also completes the rhyme.
function repairBiladIslamiya(reading) {
  if (reading.verses.some(verse => verse.lines.some(line => line.includes("ماوا ہے تُو")))) return;
  replaceSourceEncodingArtifact(reading, "املاء ہے تُو", "ماوا ہے تُو");
}

// Khizr-e-Rah has part headings. The reader and email already display the speaker label.
function showHeadingsAsLabels(reading) {
  reading.verses.forEach(verse => {
    if (verse.heading) verse.speaker = verse.heading;
  });
}

function replaceSourceEncodingArtifact(reading, artifact, replacement) {
  let replacements = 0;
  reading.verses.forEach(verse => {
    verse.lines = verse.lines.map(line => {
      if (!line.includes(artifact)) return line;
      replacements += 1;
      return line.replaceAll(artifact, replacement);
    });
  });
  if (replacements !== 1) {
    throw new Error(`Expected one ${artifact} encoding artifact in ${reading.id}, found ${replacements}`);
  }
  addRepairNote(reading, `Replaced the Academy HTML encoding artifact ${artifact} with ${replacement}.`);
}

function repairMasjidQurtaba(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines)
    .filter(line => !line.startsWith("وادا لکبیر، قرطبہ کا مشہور دریا"));
  if (lines.at(-1) !== "نغمہ ہے سودائے خام خون جگر کے بغیر") {
    lines.push("نغمہ ہے سودائے خام خون جگر کے بغیر");
  }
  setCouplets(reading, lines, 128, "Removed an inline river footnote and restored the official final line.");
}

function repairLalaSahra(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines).slice(0, 16);
  setCouplets(reading, lines, 16, "Removed a duplicated title and duplicated poem body from the Academy HTML.");
}

function repairZamana(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  const opening = lines.shift();
  const splitAt = opening.indexOf("قریب تر ہے نمود");
  if (splitAt < 1) throw new Error("Could not split the joined opening couplet in زمانہ.");
  lines.unshift(opening.slice(0, splitAt).trim(), opening.slice(splitAt).trim());
  lines.push("وہ مرد درویش جس کو حق نے دیے ہیں انداز خسروانہ");
  setCouplets(reading, lines, 20, "Split the joined opening couplet and restored the official final line.");
}

function repairRoohArzi(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  lines.push("ہے راکب تقدیر جہاں تیری رضا، دیکھ!");
  if (lines.length !== 25) throw new Error(`Expected 25 lines in روح ارضی, received ${lines.length}`);
  reading.verses = Array.from({ length: 5 }, (_, index) => ({ lines: lines.slice(index * 5, index * 5 + 5) }));
  addRepairNote(reading, "Restored the official final line and preserved the poem's five-line stanza structure.");
}

function repairJavidKeNaam(reading) {
  const lines = [
    "دیار عشق میں اپنا مقام پیدا کر",
    "نیا زمانہ، نئے صبح و شام پیدا کر",
    "خدا اگر دل فطرت شناس دے تجھ کو",
    "سکوت لالہ و گل سے کلام پیدا کر",
    "اٹھا نہ شیشہ گران فرنگ کے احساں",
    "سفال ہند سے مینا و جام پیدا کر",
    "میں شاخ تاک ہوں، میری غزل ہے میرا ثمر",
    "مرے ثمر سے مےء لالہ فام پیدا کر",
    "مرا طریق امیری نہیں، فقیری ہے",
    "خودی نہ بیچ، غریبی میں نام پیدا کر!"
  ];
  setCouplets(reading, lines, 10, "Recovered all lines from the malformed Academy HTML page that the paragraph parser could not read.");
}

function repairEuropeLetter(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines);
  lines.push("ہر کہ نور حق خورد قرآں شود");
  if (lines.length !== 11 || lines[6] !== "جواب") throw new Error("Unexpected یورپ سے ایک خط structure.");
  reading.verses = [
    ...Array.from({ length: 3 }, (_, index) => ({ lines: lines.slice(index * 2, index * 2 + 2) })),
    { lines: [lines[6]] },
    { lines: lines.slice(7, 9) },
    { lines: lines.slice(9, 11) }
  ];
  addRepairNote(reading, "Restored the final Persian line and preserved the جواب section heading separately.");
}

function repairIblisPetition(reading) {
  const lines = reading.verses.flatMap(verse => verse.lines).filter(line => line !== ".");
  lines.push("باقی نہیں اب میری ضرورت تہ افلاک!");
  setCouplets(reading, lines, 10, "Removed a stray punctuation artifact and restored the official final line.");
}

function removeTrailingVerses(reading, count, note) {
  reading.verses = reading.verses.slice(0, -count);
  addRepairNote(reading, note);
}

function setCouplets(reading, lines, expectedLines, note) {
  if (lines.length !== expectedLines || lines.length % 2) {
    throw new Error(`Expected ${expectedLines} repaired lines for ${reading.id}, received ${lines.length}`);
  }
  reading.verses = Array.from({ length: lines.length / 2 }, (_, index) => ({
    lines: lines.slice(index * 2, index * 2 + 2)
  }));
  addRepairNote(reading, note);
}

function addRepairNote(reading, note) {
  reading.reviewNotes = [...(reading.reviewNotes || []), `Importer repair: ${note}`];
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
