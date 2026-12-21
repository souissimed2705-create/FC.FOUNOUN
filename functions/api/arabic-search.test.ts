import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeArabic,
  arabicSearchTokens,
  retrieveArabicPassages,
  type SearchablePassage
} from "./arabic-search";

const verified: SearchablePassage = {
  id: "ghusl-verified",
  text: "ومن فرائض الغسل النية وتعميم الجسد بالماء والدلك",
  reviewStatus: "verified",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق" },
  topics: ["الطهارة", "الغسل"],
  keywords: ["النية", "الدلك"]
};

const pending: SearchablePassage = {
  ...verified,
  id: "ghusl-pending",
  reviewStatus: "pending"
};

test("normalizes Arabic hamza forms, diacritics and alif maqsura", () => {
  assert.equal(normalizeArabic("إِنَّىٰ أُؤَدِّي"), "اني اودي");
});

test("matches attached conjunctions and definite articles conservatively", () => {
  const queryTokens = arabicSearchTokens("وبالغُسْلِ");
  assert.ok(queryTokens.includes("غسل"));
  assert.ok(queryTokens.includes("الغسل"));
});

test("retrieves a relevant verified passage despite Arabic spelling variants", () => {
  const result = retrieveArabicPassages("ما فرائض الإغتسال والنية؟", [verified]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "ghusl-verified");
});

test("never retrieves pending passages", () => {
  assert.deepEqual(retrieveArabicPassages("فرائض الغسل والنية", [pending]), []);
});

test("does not return a passage below the minimum relevance threshold", () => {
  assert.deepEqual(retrieveArabicPassages("حكم البيع", [verified]), []);
});

test("reports matched terms and respects result limit", () => {
  const second = { ...verified, id: "ghusl-verified-2" };
  const result = retrieveArabicPassages("فرائض الغسل والنية", [verified, second], 2, 1);
  assert.equal(result.length, 1);
  assert.ok(result[0].matchedTerms.length >= 2);
});
