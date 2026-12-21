import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const candidateDir = path.join(root, "data/fiqh-library/candidates");
const coveragePath = path.join(root, "data/fiqh-library/domain-coverage.json");
const coverage = JSON.parse(fs.readFileSync(coveragePath, "utf8"));
const approvedWorks = new Set(["مختصر خليل", "منح الجليل شرح مختصر خليل"]);
const referencedFiles = new Set(
  Object.values(coverage.candidateCoverage ?? {}).flatMap((entry) => entry.candidateFiles ?? [])
);
const totals = new Map();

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
    if (!passage.text || !passage.source || !approvedWorks.has(passage.source.work)) {
      throw new Error(`${relativePath}: passage lacks text/source or uses an unapproved work`);
    }
    if (!passage.source.author || !passage.source.sourceFile || !passage.source.digitalLocator) {
      throw new Error(`${relativePath}: incomplete source attribution/locator for ${passage.id}`);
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
  if (count !== entry.candidateCount) {
    throw new Error(`${domain}: candidateCount ${entry.candidateCount} does not match file total ${count}`);
  }
  if (entry.verifiedCount < 0 || entry.verifiedCount > count) {
    throw new Error(`${domain}: invalid verifiedCount`);
  }
}
console.log(`Validated ${referencedFiles.size} candidate files; all passages remain pending and coverage counts match.`);
