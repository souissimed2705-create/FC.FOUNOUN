import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const candidateDir = path.join(root, "data/fiqh-library/candidates");
const coveragePath = path.join(root, "data/fiqh-library/domain-coverage.json");
const coverage = JSON.parse(fs.readFileSync(coveragePath, "utf8"));
const approvedWorks = new Set(["الشرح الصغير للدردير على أقرب المسالك", "منح الجليل شرح مختصر خليل"]);
const legacyExcludedWorks = new Set(["مختصر خليل"]);
const referencedFiles = new Set(
  Object.values(coverage.candidateCoverage ?? {}).flatMap((entry) => entry.candidateFiles ?? [])
);
const totals = new Map();
const allPassageIds = new Set();
const sourceCounts = new Map([...approvedWorks].map(work => [work, 0]));
const legacyExcludedCount = { value: 0 };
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
    if (!fs.existsSync(absolutePath)) {
      throw new Error("Missing source witness file: " + relativePath);
    }
    const raw = fs.readFileSync(absolutePath, "utf8");
    sourceCache.set(absolutePath, { raw, normalized: normalizeWitness(raw) });
  }
  return sourceCache.get(absolutePath);
}

for (const relativePath of referencedFiles) {
  const name = path.basename(relativePath);
  if (!relativePath.startsWith("data/fiqh-library/candidates/") || !name.endsWith(".json")) {
    throw new Error(`Invalid candidate file path: ${relativePath}`);
  }
  const data = JSON.parse(fs.readFileSync(path.join(candidateDir, name), "utf8"));
  if (!Array.isArray(data.passages)) throw new Error(`${relativePath}: passages must be an array`);
  const ids = new Set();
  const worksInFile = new Set();
  for (const passage of data.passages) {
    if (!passage.id || ids.has(passage.id)) throw new Error(`${relativePath}: missing or duplicate passage id`);
    ids.add(passage.id);
    if (allPassageIds.has(passage.id)) throw new Error(`Duplicate passage id across candidate files: ${passage.id}`);
    allPassageIds.add(passage.id);
    if (!passage.text || !passage.source || !approvedWorks.has(passage.source.work)) {
      throw new Error(`${relativePath}: passage lacks text/source or uses an unapproved work`);
    }
    worksInFile.add(passage.source.work);
    sourceCounts.set(passage.source.work, (sourceCounts.get(passage.source.work) ?? 0) + 1);
    if (!passage.source.author || !passage.source.edition || !passage.source.section || !passage.source.license || !passage.source.sourceFile || !passage.source.digitalLocator) {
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
  if (![...approvedWorks].every((work) => worksInFile.has(work))) {
    throw new Error(`${relativePath}: candidate file must contain passages from both approved works`);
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
  if (count !== entry.candidateCount) {
    throw new Error(`${domain}: candidateCount ${entry.candidateCount} does not match file total ${count}`);
  }
  if (entry.verifiedCount < 0 || entry.verifiedCount > count) {
    throw new Error(`${domain}: invalid verifiedCount`);
  }
}
const domainRows = [];
for (const [domain, entry] of Object.entries(coverage.candidateCoverage ?? {})) {
  const count = (entry.candidateFiles ?? []).reduce((sum, file) => sum + (totals.get(file) ?? 0), 0);
  domainRows.push(`${domain}: ${count} candidates / ${entry.verifiedCount} scholarly verified`);
}
console.log(`Validated ${referencedFiles.size} candidate files and ${allPassageIds.size} unique passages.`);
console.log(`Active source distribution: ${[...sourceCounts].map(([work, count]) => `${work}=${count}`).join("; ")}`);\nconsole.log(`Legacy Khalil candidates excluded from active search: ${legacyExcludedCount.value}`);
console.log(`Domain coverage (${domainRows.length} domains):\n${domainRows.join("\n")}`);
console.log("All excerpts match their cited digital witnesses; candidates remain pending; coverage counts match.");


const catalogPath = path.join(root, "data/fiqh-library/catalog.json");
const planPath = path.join(root, "data/fiqh-library/extraction-plan.json");
const corpusPath = path.join(root, "public/fiqh-library/verified-passages.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const corpus = JSON.parse(fs.readFileSync(corpusPath, "utf8"));
const requiredWorks = ["الشرح الصغير للدردير على أقرب المسالك", "منح الجليل شرح مختصر خليل"];

if (catalog.policy.primaryText !== requiredWorks[0] ||
    catalog.policy.primaryCommentary !== requiredWorks[1] ||
    catalog.policy.teachingReference !== null) {
  throw new Error("Catalog must define only Sharh al-Saghir by al-Dardir and Minah al-Jalil as answer sources.");
}
if (plan.approvedSources?.length !== 2 ||
    !requiredWorks.every(work => plan.approvedSources.some(source => source.title === work))) {
  throw new Error("Extraction plan must approve exactly Dardir and Minah as the two agreed answer sources.");
}
if (corpus.status !== "not-ready" ||
    !Array.isArray(corpus.passages) ||
    corpus.passages.some(passage => passage.reviewStatus !== "pending" || passage.scholarlyReviewStatus !== "pending")) {
  throw new Error("Operational corpus must stay not-ready while any passage lacks scholarly approval.");
}
console.log("Validated the Dardir/Minah-only source policy; Khalil is excluded; scholarly-review gate remains closed.");
