// Parsers for the two Iqbal Academy Pakistan editions of the Urdu text.
// Neither parser rewrites a verse: they only decode markup and equivalent letters.

export function normalizeUrdu(text) {
  return String(text || "")
    .normalize("NFC")
    .replaceAll("ي", "ی")
    .replaceAll("ى", "ی")
    .replaceAll("ك", "ک")
    .replace(/\s+([،؛؟!])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Letters only, for comparing editions that differ in diacritics, spacing and punctuation. */
export function comparisonKey(text) {
  return String(text || "")
    // The older edition types ؤ, ۂ and ئے as separate letters (سنائوں, دیدئہ, مئے).
    .normalize("NFC")
    .replace(/ئ(?=[وؤہۂے])/g, "")
    .normalize("NFD")
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, "")
    .replace(/[يىیےئۓ]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ہةۃهھۂۀ]/g, "ہ")
    .replace(/ں/g, "ن")
    .replace(/[أإٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ء/g, "")
    .replace(/[^\p{L}]/gu, "");
}

export function decodeEntities(text) {
  return String(text || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, "\"")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/gi, "&");
}

/** poetry.php pages: one table cell per stanza, one <br> per line. */
export function parseCurrentPage(html) {
  const start = html.indexOf("<!-- CENTER CONTENT -->");
  const end = html.indexOf("<!-- RIGHT SIDEBAR -->", start);
  if (start < 0 || end < 0) throw new Error("Academy page layout changed: poem area not found.");
  const poem = html.slice(start, end);
  const title = poem.match(/<h2>([\s\S]*?)<\/h2>/i)?.[1] || "";
  const stanzas = [...poem.matchAll(/<td[^>]*dir='rtl'[^>]*>([\s\S]*?)<\/td>/gi)]
    .map(match => match[1].split(/<br\s*\/?>/i).map(plainText).filter(Boolean));
  return { title: plainText(title), stanzas };
}

/**
 * works/.../text/partNN pages: FrontPage HTML whose paragraphs are often broken.
 * Every line is read in document order by its colour, so a line that falls
 * outside the first poem paragraph is not lost.
 */
export function parseLegacyPage(html) {
  const body = html
    .replace(/<head[\s\S]*?<\/head>/i, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[[^>]*>/g, "")
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "");
  const blocks = new Set(["p", "div", "td", "tr", "table", "center", "h1", "h2", "h3"]);
  const open = [];
  const lines = [];
  let runs = [];

  const flush = () => {
    const text = normalizeUrdu(runs.map(run => run.text).join(""));
    if (text) {
      const weight = {};
      for (const run of runs) weight[run.color] = (weight[run.color] || 0) + run.text.replace(/\s/g, "").length;
      const color = Object.entries(weight).sort((a, b) => b[1] - a[1])[0][0];
      lines.push({ text, role: color === "#AC0000" ? "heading" : color === "#006600" ? "verse" : "other" });
    }
    runs = [];
  };

  for (const token of body.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi)) {
    if (token[4] !== undefined) {
      runs.push({ text: decodeEntities(token[4]), color: open.findLast(tag => tag.color)?.color || "" });
      continue;
    }
    const name = token[2].toLowerCase();
    if (name === "br" || name === "hr" || blocks.has(name)) flush();
    if (name === "br" || name === "hr") continue;
    if (token[1]) {
      const index = open.findLastIndex(tag => tag.name === name);
      if (index >= 0) open.length = index;
    } else {
      const color = token[3].match(/color\s*[:=]\s*["']?\s*(#?\w+)/i)?.[1]?.toUpperCase();
      open.push({ name, color });
    }
  }
  flush();
  return lines;
}

/** Distinct poem links of a legacy contents page, in book order, whatever subfolder they use. */
export function parseLegacyContents(html) {
  const hrefs = [...html.matchAll(/<a\s[^>]*href\s*=\s*["']?([^"' >]+)/gi)].map(match => match[1]);
  return [...new Set(hrefs)].filter(href => /^part\d+\//i.test(href));
}

function plainText(html) {
  return normalizeUrdu(decodeEntities(html.replace(/<[^>]+>/g, "")));
}
