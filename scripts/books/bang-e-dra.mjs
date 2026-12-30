// Bang-e-Dra: Academy locations, book sections and every known source irregularity.
// Keys below are the Academy order numbers (1-200), which follow the book's contents.

const part1 = "بانگِ درا · حصہ اول (۱۹۰۵ء تک)";
const part2 = "بانگِ درا · حصہ دوم (۱۹۰۵ء سے ۱۹۰۸ء تک)";
const part3 = "بانگِ درا · حصہ سوم (۱۹۰۸ء سے)";

export default {
  slug: "bang-e-dra",
  name: "Bang-e-Dra",
  expectedReadings: 200,
  contentsUrl: "https://www.allamaiqbal.com/poetry.php?bookbup=22&conType=ur&lang=4&lang_code=ur&orderno=1",
  pageUrl: order => `https://www.allamaiqbal.com/poetry.php?bookbup=22&conType=ur&lang=4&lang_code=ur&orderno=${order}`,
  legacyContentsUrl: "https://www.allamaiqbal.com/works/poetry/urdu/bang/text/contents.htm",

  sections: [
    { from: 1, to: 49, key: "part1", kind: "poem", collection: part1 },
    { from: 50, to: 62, key: "part1-ghazal", kind: "ghazal", collection: `${part1} · غزلیات` },
    { from: 63, to: 86, key: "part2", kind: "poem", collection: part2 },
    { from: 87, to: 93, key: "part2-ghazal", kind: "ghazal", collection: `${part2} · غزلیات` },
    { from: 94, to: 163, key: "part3", kind: "poem", collection: part3 },
    { from: 164, to: 171, key: "part3-ghazal", kind: "ghazal", collection: `${part3} · غزلیات` },
    { from: 172, to: 200, key: "part3-zarifana", kind: "zarifana", collection: `${part3} · ظریفانہ` }
  ],

  // Spacing and diacritic placement only; the importer rejects any change of letters.
  titleSpacing: {
    7: "ایک پہاڑ اور گلہری",
    12: "پرندے کی فریاد",
    23: "سیّد کی لوحِ تُربت",
    25: "اِنسان اور بزمِ قُدرت",
    35: "نالۂ فراق",
    65: "پیام",
    66: "سوامی رام تیرتھ",
    76: "کوششِ ناتمام",
    96: "دو ستارے",
    134: "مَیں اور تُو",
    136: "شبلیؔ و حالیؔ",
    145: "کُفر و اسلام",
    148: "پھُولوں کی شہزادی",
    151: "مذہب"
  },
  // The page shows a section heading where the poem title belongs.
  titleFromLegacy: { 94: "بلاد اسلامیہ" },

  // Subtitles come from the older edition; the current site omits them.
  olderSubtitles: { 93: "مارچ 1907ء", 145: "تضمین بر شعر میررضی دانش" },
  subtitleSpacing: {
    9: "ماخوذ · بچوں کے لیے",
    10: "ماخوذ از ولیم کوپر · بچوں کے لیے",
    11: "ماخوذ · بچوں کے لیے",
    12: "بچوں کے لیے",
    27: "ماخوذ از ٹینی سن",
    49: "بہ درگاہ حضرت محبوب الٰہی، دہلی",
    81: "دریائے نیکر 'ہائیڈل برگ' کے کنارے پر"
  },

  // Lines printed inside the text that are labels, not verse.
  speakers: { 108: ["رات", "شاعر"], 117: ["شاعر", "شمع"] },
  headings: {
    162: ["شاعر", "جوابِ خِضر", "صحرا نَوردی", "زندگی", "سلطنت", "سرمایہ و محنت", "دُنیائے اِسلام"]
  },
  attributions: { 150: "(سعدیؔ)" },

  // Stanza sizes where the page's own break splits a couplet.
  stanzaSizes: { 125: [8, 8] },
  // Verse grouping for stanzas that are not made of couplets.
  verseSizes: {
    42: [[5], [5], [5], [5]],
    69: [[7], [7], [7]],
    79: { 1: [1, 2, 2, 2] },
    142: { 1: [2, 2, 2, 2, 2, 2, 3] }
  },
  // A closing Persian quotation whose last line the page puts in its own cell.
  joinLastLine: [145, 147],

  // Refrains the poet repeats on purpose.
  refrains: {
    32: "رخصت اے بزم جہاں! سوئے وطن جاتا ہوں میں",
    42: "میرا وطن وہی ہے، میرا وطن وہی ہے"
  }
};
