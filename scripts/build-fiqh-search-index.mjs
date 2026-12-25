import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, "public/fiqh-library/search-index.json");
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
    .replace(/[\\u064B-\\u065F\\u0670\\u06D6-\\u06EDـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\\p{L}\\p{N}\\s]/gu, " ")
    .replace(/\\s+/g, " ")
    .trim();
}

function makeChunks(source) {
  const raw = fs.readFileSync(source.file, "utf8").replace(/^#META#.*$/gm, "");
  const lines = raw.split(/\r?\n/);
  const chunks = [];
  let buffer = [];
  let locator = null;
  let volume = null;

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
          section: null,
        },
      });
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/^~~/, "").trim();
    if (!line) continue;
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
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(payload));
console.log(`Generated ${passages.length} search-only passages (${payload.counts.khalil} Khalil, ${payload.counts.minah} Minah).`);
