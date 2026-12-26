import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outputDir = path.join(root, "public/fiqh-library");
const sources = [
  {
    work: "مختصر خليل",
    author: "خليل بن إسحاق الجندي",
    file: path.join(root, "data/fiqh-library/sources/mukhtasar-khalil-openiti.txt"),
    key: "khalil",
    kind: "matn",
    edition: "تحقيق أحمد جاد، دار الحديث، القاهرة، 1426هـ/2005م",
  },
  ...Array.from({ length: 19 }, (_, i) => ({
    work: "منح الجليل شرح مختصر خليل",
    author: "محمد بن أحمد عليش",
    file: path.join(root, "public/fiqh-library/minah-al-jalil", `part-${String(i + 1).padStart(2, "0")}.txt`),
    key: `minah-part-${String(i + 1).padStart(2, "0")}`,
    kind: "commentary",
    edition: "دار الفكر، بيروت، 1409هـ/1989م؛ الشاهد الرقمي OpenITI",
  })),
];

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

function makeChunks(source) {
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
      chunks.push({
        id: `${source.key}-${chunks.length + 1}`,
        text,
        searchTokens: [...new Set(normalizeArabic(text).split(" ").filter(token => token.length > 1))],
        kind: source.kind,
        reviewStatus: "pending",
        scholarlyReviewStatus: "pending",
        source: {
          work: source.work,
          author: source.author,
          volume,
          digitalLocator: locator,
          edition: source.edition,
          section,
        },
      });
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

const passages = sources.flatMap(makeChunks);
if (!passages.some(p => p.source.work === "مختصر خليل") ||
    !passages.some(p => p.source.work === "منح الجليل شرح مختصر خليل")) {
  throw new Error("Both approved source texts must contribute searchable passages.");
}
const payload = {
  schemaVersion: 1,
  status: "search-only",
  reviewStatus: "pending",
  scholarlyReviewStatus: "pending",
  notice: "فهرس بحث نصي شامل للاستكشاف فقط؛ جميع المقاطع غير معتمدة للإفتاء حتى المراجعة العلمية المستقلة.",
  sourceWorks: ["مختصر خليل", "منح الجليل شرح مختصر خليل"],
  generatedAt: new Date().toISOString(),
  counts: {
    khalil: passages.filter(p => p.source.work === "مختصر خليل").length,
    minah: passages.filter(p => p.source.work === "منح الجليل شرح مختصر خليل").length,
    total: passages.length,
  },
  passages,
};
fs.mkdirSync(outputDir, { recursive: true });
// Keep every static asset below Cloudflare Pages' 25 MiB per-file limit.
// Two balanced chunks preserve the full searchable corpus without truncation.
const midpoint = Math.ceil(passages.length / 2);
const chunks = [passages.slice(0, midpoint), passages.slice(midpoint)];
const chunkFiles = chunks.map((items, index) => {
  const filename = `search-index-${String(index + 1).padStart(2, "0")}.json`;
  fs.writeFileSync(path.join(outputDir, filename), JSON.stringify({ passages: items }));
  return filename;
});
fs.writeFileSync(path.join(outputDir, "search-index.json"), JSON.stringify({
  schemaVersion: payload.schemaVersion,
  status: payload.status,
  reviewStatus: payload.reviewStatus,
  scholarlyReviewStatus: payload.scholarlyReviewStatus,
  notice: payload.notice,
  sourceWorks: payload.sourceWorks,
  generatedAt: payload.generatedAt,
  counts: payload.counts,
  chunks: chunkFiles,
}));
console.log(`Generated ${passages.length} search-only passages in ${chunkFiles.length} assets (${payload.counts.khalil} Khalil, ${payload.counts.minah} Minah).`);
