import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const candidateDir = path.join(root, "data/fiqh-library/candidates");
const coveragePath = path.join(root, "data/fiqh-library/domain-coverage.json");
const coverage = JSON.parse(fs.readFileSync(coveragePath, "utf8"));
const approvedWorks = new Set([
  "الشرح الصغير للدردير على أقرب المسالك",
  "منح الجليل شرح مختصر خليل",
]);
const legacyExcludedWorks = new Set(["مختصر خليل"]);
const referencedFiles = new Set(
  Object.values(coverage.candidateCoverage ?? {}).flatMap(entry => entry.candidateFiles ?? [])
);
const totals = new Map();
const allPassageIds = new Set();
const activeCounts = new Map([...approvedWorks].map(work => [work, 0]));
let legacyExcludedCount = 0;
const sourceCache = new Map();

function normalizeWitness(value) {
  return value.normalize("NFC")
    .replace(/PageV\d{2}P\d{3}/g, " ")
    .replace(/\bms\d+\b/g, " ")
    .replace(/^#+\s*/gm, " ")
    .replace(/~~/g, " ")
    .replace(/[،؛:,.!?؟()[\]{}«»“”"\-–—]/g, " ")
    .replace(/\s+/g, "")
    .trim();
}

function readWitness(relativePath) {
  const absolutePath = path.resolve(root, relativePath);
  if (!absolutePath.startsWith(root + path.sep)) {
    throw new Error("Source path escapes repository: " + relativePath);
  }
  if (!sourceCache.has(absolutePath)) {
    if (!fs.existsSync(absolutePath)) throw new Error("Missing source witness file: " + relativePath);
    const raw = fs.readFileSync(absolutePath, "utf8");
    sourceCache.set(absolutePath, { raw, normalized: normalizeWitness(raw) });
  }
  return sourceCache.get(absolutePath);
}

// Historical Khalil candidate excerpts are still checked for provenance so they
// are not mistaken for approved material; they are explicitly excluded from
// active search, retrieval, and answer generation.
for (const relativePath of referencedFiles) {
  const name = path.basename(relativePath);
  if (!relativePath.startsWith("data/fiqh-library/candidates/") || !name.endsWith(".json")) {
    throw new Error(`Invalid candidate file path: ${relativePath}`);
  }
  const data = JSON.parse(fs.readFileSync(path.join(candidateDir, name), "utf8"));
  if (!Array.isArray(data.passages)) throw new Error(`${relativePath}: passages must be an array`);
  const ids = new Set();
  for (const passage of data.passages) {
    if (!passage.id || ids.has(passage.id)) throw new Error(`${relativePath}: missing or duplicate passage id`);
    ids.add(passage.id);
    if (allPassageIds.has(passage.id)) throw new Error(`Duplicate passage id across candidate files: ${passage.id}`);
    allPassageIds.add(passage.id);
    const work = passage.source?.work;
    if (!passage.text || !passage.source || (!approvedWorks.has(work) && !legacyExcludedWorks.has(work))) {
      throw new Error(`${relativePath}: passage lacks text/source or uses an unknown work`);
    }
    if (approvedWorks.has(work)) activeCounts.set(work, (activeCounts.get(work) ?? 0) + 1);
    else legacyExcludedCount += 1;

    if (!passage.source.author || !passage.source.edition || !passage.source.section ||
        !passage.source.license || !passage.source.sourceFile || !passage.source.digitalLocator) {
      throw new Error(`${relativePath}: incomplete source attribution/locator for ${passage.id}`);
    }
    const witness = readWitness(passage.source.sourceFile);
    const normalizedExcerpt = normalizeWitness(passage.text);
    if (!normalizedExcerpt || !witness.normalized.includes(normalizedExcerpt)) {
      throw new Error(`${relativePath}: excerpt ${passage.id} does not match its cited digital witness`);
    }
    const locatorMarkers = passage.source.digitalLocator.match(/PageV\d{2}P\d{3}/g) ?? [];
    if (!locatorMarkers.length || !locatorMarkers.every(marker => witness.raw.includes(marker))) {
      throw new Error(`${relativePath}: digital locator for ${passage.id} is absent from its cited witness`);
    }
    if (passage.reviewStatus !== "pending" || passage.scholarlyReviewStatus !== "pending") {
      throw new Error(`${relativePath}: candidate ${passage.id} must remain pending until scholarly approval`);
    }
  }
  totals.set(relativePath, data.passages.length);
}

for (const [domain, entry] of Object.entries(coverage.candidateCoverage ?? {})) {
  const referenced = entry.candidateFiles ?? [];
  let count = 0;
  for (const file of referenced) {
    if (!totals.has(file)) throw new Error(`${domain}: missing candidate file ${file}`);
    count += totals.get(file);
  }
  if (count !== entry.candidateCount) throw new Error(`${domain}: candidateCount ${entry.candidateCount} does not match file total ${count}`);
  if (entry.verifiedCount < 0 || entry.verifiedCount > count) throw new Error(`${domain}: invalid verifiedCount`);
}

console.log(`Validated ${referencedFiles.size} legacy candidate files and ${allPassageIds.size} unique excerpts for provenance.`);
console.log(`Active approved-source candidates: ${[...activeCounts].map(([work, count]) => `${work}=${count}`).join("; ")}`);
console.log(`Legacy Khalil excerpts excluded from active search and answers: ${legacyExcludedCount}`);

const catalog = JSON.parse(fs.readFileSync(path.join(root, "data/fiqh-library/catalog.json"), "utf8"));
const plan = JSON.parse(fs.readFileSync(path.join(root, "data/fiqh-library/extraction-plan.json"), "utf8"));
const corpus = JSON.parse(fs.readFileSync(path.join(root, "public/fiqh-library/verified-passages.json"), "utf8"));
const requiredWorks = [
  "الشرح الصغير للدردير على أقرب المسالك",
  "منح الجليل شرح مختصر خليل",
];

if (catalog.policy.primaryText !== requiredWorks[0] ||
    catalog.policy.primaryCommentary !== requiredWorks[1] ||
    catalog.policy.teachingReference !== null) {
  throw new Error("Catalog must define only Sharh al-Saghir by al-Dardir and Minah al-Jalil as answer sources.");
}
if (plan.approvedSources?.length !== 2 ||
    !requiredWorks.every(work => plan.approvedSources.some(source => source.title === work))) {
  throw new Error("Extraction plan must approve exactly Dardir and Minah as the two answer sources.");
}
if (corpus.status !== "not-ready" ||
    !Array.isArray(corpus.passages) ||
    corpus.passages.some(passage => !requiredWorks.includes(passage.source?.work) ||
      passage.reviewStatus !== "pending" || passage.scholarlyReviewStatus !== "pending")) {
  throw new Error("Operational corpus must contain only pending Dardir/Minah excerpts and remain not-ready.");
}
console.log("Validated the Dardir/Minah-only answer policy. Khalil is excluded. Scholarly-review gate remains closed.");
