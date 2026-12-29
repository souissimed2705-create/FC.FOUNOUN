import fs from "node:fs";
import path from "node:path";

// Rebuild and publish the experimental index from the complete available text corpus; CI validates API types and tests after each code change, syntax repair, and duplicate-alias correction and current Workers AI model and parameter type update.
const root = process.cwd();
const outputDir = path.join(root, "public/fiqh-library");
const DARDIR = "الشرح الصغير للدردير على أقرب المسالك";
const MINAH = "منح الجليل شرح مختصر خليل";

const minahSources = Array.from({ length: 19 }, (_, i) => ({
  work: MINAH,
  author: "محمد بن أحمد عليش المالكي",
  file: path.join(root, "public/fiqh-library/minah-al-jalil", `part-${String(i + 1).padStart(2, "0")}.txt`),
  key: `minah-part-${String(i + 1).padStart(2, "0")}`,
  kind: "commentary",
  edition: "دار الفكر، بيروت، 1409هـ/1989م؛ الشاهد الرقمي OpenITI",
}));

const dardirJsonl = path.join(root, "data/fiqh-library/sources/dardir-main-text.jsonl");
const dardirEdition = "نسخة مصورة من دار المعارف؛ بيانات الطبعة وحقوق إعادة الاستخدام قيد التحقق";

function normalizeArabic(value) {
  return value
    .toLocaleLowerCase("ar")
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function passage(source, text, id, locator, section = null) {
  return {
    id,
    text,
    searchTokens: [...new Set(normalizeArabic(text).split(" ").filter(token => token.length > 1))],
    kind: source.kind,
    reviewStatus: "pending",
    scholarlyReviewStatus: "pending",
    source: {
      work: source.work,
      author: source.author,
      digitalLocator: locator,
      edition: source.edition,
      section,
    },
  };
}

function makeMinahChunks(source) {
  const raw = fs.readFileSync(source.file, "utf8").replace(/^#META#.*$/gm, "");
  const lines = raw.split(/\r?\n/);
  const chunks = [];
  let buffer = [];
  let locator = null;
  let volume = null;
  let section = null;

  const flush = () => {
    const text = buffer.join(" ").replace(/\s+/g, " ").trim();
    if (text.length >= 80 && locator) {
      const item = passage(source, text, `${source.key}-${chunks.length + 1}`, locator, section);
      item.source.volume = volume;
      chunks.push(item);
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/^~~/, "").trim();
    if (!line) continue;
    const heading = line.match(/^#{1,6}\s*\|\s*(.+)$/);
    if (heading) {
      if (buffer.length) flush();
      section = heading[1].trim();
    }
    const marker = line.match(/PageV(\d{2})P(\d{3})/);
    if (marker) {
      if (buffer.length) flush();
      volume = Number(marker[1]);
      locator = `PageV${marker[1]}P${marker[2]}`;
    }
    const clean = line.replace(/PageV\d{2}P\d{3}/g, "").trim();
    if (!clean) continue;
    if (buffer.join(" ").length + clean.length > 1050) flush();
    buffer.push(clean);
  }
  flush();
  return chunks;
}

function makeDardirChunks() {
  if (!fs.existsSync(dardirJsonl)) return [];
  const rows = fs.readFileSync(dardirJsonl, "utf8").split(/\r?\n/).filter(Boolean);
  const source = {
    work: DARDIR,
    author: "أحمد بن محمد الدردير",
    kind: "primary-text",
    edition: dardirEdition,
  };
  const chunks = [];
  for (const row of rows) {
    const page = JSON.parse(row);
    // Only pages with an audited upper/lower split may enter the Dardir corpus.
    // Unclassified pages, blank pages, and Sawi commentary are never searchable as Dardir.
    if (page.classification !== "dardir-separated" ||
        !Number.isInteger(page.pdfPage) ||
        typeof page.text !== "string" ||
        page.text.trim().length < 40) continue;

    const text = page.text.replace(/\r/g, "").split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
    let buffer = "";
    const flush = () => {
      const value = buffer.replace(/\s+/g, " ").trim();
      if (value.length >= 40) {
        const locator = `PDF page ${page.pdfPage}`;
        chunks.push(passage(source, value, `dardir-pdf-${page.pdfPage}-${chunks.length + 1}`, locator, page.section || null));
      }
      buffer = "";
    };
    for (const paragraph of text) {
      if (buffer.length && buffer.length + paragraph.length > 950) flush();
      buffer += (buffer ? " " : "") + paragraph;
    }
    flush();
  }
  return chunks;
}

const dardirPassages = makeDardirChunks();
const minahPassagesByPart = minahSources.map(makeMinahChunks);
const minahPassages = minahPassagesByPart.flat();
const passages = [...dardirPassages, ...minahPassages];

if (passages.some(p => p.source.work === "مختصر خليل")) {
  throw new Error("Mukhtasar Khalil must never enter the active search index.");
}
if (!passages.some(p => p.source.work === MINAH)) {
  throw new Error("The Minah al-Jalil source text must contribute searchable passages.");
}

const readyForSearchIndex = dardirPassages.length > 0;
const payload = {
  schemaVersion: 2,
  status: readyForSearchIndex ? "search-only-experimental" : "incomplete-minah-only",
  reviewStatus: "pending",
  scholarlyReviewStatus: "pending",
  notice: "فهرس بحث تجريبي من نصوص رقمية؛ مقاطع الدردير مستخرجة آلياً ولم تُقابل جميعها بصرياً على الأصل، ومقاطع منح الجليل لم تعتمد علمياً مقطعاً مقطعاً. يلزم إظهار مواضع الشواهد والتنبيه إلى احتمال أخطاء الاستخراج.",
  sourceWorks: [DARDIR, MINAH],
  excludedWorks: ["مختصر خليل"],
  counts: {
    dardir: dardirPassages.length,
    minah: minahPassages.length,
    total: passages.length,
  },
  passages,
};

fs.mkdirSync(outputDir, { recursive: true });
const dardirFile = "search-index-dardir.json";
fs.writeFileSync(path.join(outputDir, dardirFile), JSON.stringify({ passages: dardirPassages }));
const minahFiles = minahPassagesByPart.map((items, index) => {
  const filename = `search-index-minah-${String(index + 1).padStart(2, "0")}.json`;
  fs.writeFileSync(path.join(outputDir, filename), JSON.stringify({ passages: items }));
  return filename;
});
// Remove obsolete mixed-source and unsharded files so deployments do not ship duplicate indexes.
for (const obsolete of ["search-index-01.json", "search-index-02.json", "search-index-minah.json"]) {
  fs.rmSync(path.join(outputDir, obsolete), { force: true });
}
fs.writeFileSync(path.join(outputDir, "search-index.json"), JSON.stringify({
  schemaVersion: payload.schemaVersion,
  status: payload.status,
  reviewStatus: payload.reviewStatus,
  scholarlyReviewStatus: payload.scholarlyReviewStatus,
  notice: payload.notice,
  sourceWorks: payload.sourceWorks,
  excludedWorks: payload.excludedWorks,
  counts: payload.counts,
  chunksBySource: {
    [DARDIR]: [dardirFile],
    [MINAH]: minahFiles,
  },
}));
console.log(`Generated ${passages.length} pending search passages (${payload.counts.dardir} Dardir, ${payload.counts.minah} Minah); Khalil excluded. Sources are stored in separate lazy-loaded files.`);
