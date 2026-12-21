import test from "node:test";
import assert from "node:assert/strict";
import { validateFiqhAnswer, type AnswerMatch } from "./answer-contract";

const khalil = {
  text: "وسننه غسل يديه أولا وصماخ أذنيه ومضمضة واستنشاق واستنثار.",
  source: { work: "مختصر خليل" }
};
const matches: AnswerMatch[] = [{ passage: khalil }];

test("accepts the agreed three sections with a verbatim quote and matching source", () => {
  const answer = "الجواب المبسّط\nيذكر الحكم ببساطة.\nالنص من المرجع الفقهي\nوسننه غسل يديه أولا وصماخ أذنيه ومضمضة واستنشاق واستنثار.\nالمرجع\nمختصر خليل";
  assert.equal(validateFiqhAnswer(answer, matches).valid, true);
});

test("accepts harmless whitespace differences in a verbatim quote", () => {
  const answer = "الجواب المبسّط\nجواب سهل.\nالنص من المرجع الفقهي\nوسننه غسل يديه أولا وصماخ أذنيه\nومضمضة واستنشاق واستنثار.\nالمرجع\nمختصر خليل";
  assert.equal(validateFiqhAnswer(answer, matches).valid, true);
});

test("rejects a paraphrased or fabricated quotation", () => {
  const answer = "الجواب المبسّط\nجواب سهل.\nالنص من المرجع الفقهي\nيجب غسل اليدين ثم المضمضة والاستنشاق.\nالمرجع\nمختصر خليل";
  assert.equal(validateFiqhAnswer(answer, matches).valid, false);
});

test("rejects a fabricated reference", () => {
  const answer = "الجواب المبسّط\nجواب سهل.\nالنص من المرجع الفقهي\nوسننه غسل يديه أولا وصماخ أذنيه ومضمضة واستنشاق واستنثار.\nالمرجع\nكتاب آخر";
  assert.equal(validateFiqhAnswer(answer, matches).valid, false);
});

test("rejects missing or misordered sections", () => {
  const answer = "النص من المرجع الفقهي\nوسننه غسل يديه أولا وصماخ أذنيه ومضمضة واستنشاق واستنثار.\nالجواب المبسّط\nجواب.\nالمرجع\nمختصر خليل";
  assert.equal(validateFiqhAnswer(answer, matches).valid, false);
});
