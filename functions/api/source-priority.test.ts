import test from "node:test";
import assert from "node:assert/strict";
import { selectTieredMatches, DARDIR_WORK, MINAH_WORK } from "./source-priority";

function match(work: string, reviewStatus = "verified", scholarlyReviewStatus = "verified") {
  return {
    passage: {
      source: { work },
      reviewStatus,
      scholarlyReviewStatus,
    },
  };
}

test("uses Dardir first and does not add Minah when no supplement is needed", () => {
  const dardir = match(DARDIR_WORK);
  const minah = match(MINAH_WORK);
  assert.deepEqual(selectTieredMatches([dardir], [minah]), [dardir]);
});

test("falls back to Minah only when no approved Dardir match exists", () => {
  const minah = match(MINAH_WORK);
  assert.deepEqual(selectTieredMatches([], [minah]), [minah]);
});

test("adds Minah after Dardir only when supplementary detail is requested", () => {
  const dardir = match(DARDIR_WORK);
  const minah = match(MINAH_WORK);
  assert.deepEqual(selectTieredMatches([dardir], [minah], true), [dardir, minah]);
});

test("does not use pending passages even when they match an approved source", () => {
  const pendingDardir = match(DARDIR_WORK, "pending", "pending");
  const pendingMinah = match(MINAH_WORK, "pending", "pending");
  assert.deepEqual(selectTieredMatches([pendingDardir], [pendingMinah], true), []);
});

test("does not use passages lacking scholarly approval", () => {
  const textVerifiedOnly = match(DARDIR_WORK, "verified", "pending");
  assert.deepEqual(selectTieredMatches([textVerifiedOnly], []), []);
});

test("rejects Mukhtasar Khalil and all other unapproved works", () => {
  const khalil = match("مختصر خليل");
  const other = match("كتاب آخر");
  assert.deepEqual(selectTieredMatches([khalil, other], []), []);
});
