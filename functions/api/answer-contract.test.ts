import test from "node:test";
import assert from "node:assert/strict";
import { validateFiqhAnswer, type AnswerMatch } from "./answer-contract";

const khalil = {
  text: "وسننه غسل يديه أولا وصماخ أذنيه ومضمضة واستنشاق واستنثار.",
  source: {
    work: "مختصر خليل",
    author: "خليل بن إسحاق الجندي",
    volume: 1,
    printedPage: 23,
    digitalLocator: "PageV01P022",
    section: "فصل في أحكام الغسل"
  }
};
const matches: AnswerMatch[] = [{ passage: khalil }];
const reference = "مختصر خليل، خليل بن إسحاق الجندي، ج 1، ص 23، موضع الشاهد الرقمي PageV01P022، فصل في أحكام الغسل";

function answer(quote = khalil.text, citation = reference) {
  return "الجواب المبسّط\nهذه سنن ذكرها خليل في صفة الغسل.\n" +
    "النص من المرجع الفقهي\n" + quote + "\nالمرجع\n" + citation;
}

test("accepts the three agreed sections with a contiguous quotation and full locator", () => {
  assert.equal(validateFiqhAnswer(answer(), matches).valid, true);
});

test("accepts harmless whitespace differences in a verbatim quotation", () => {
  const quote = "وسننه غسل يديه أولا وصماخ أذنيه\nومضمضة واستنشاق واستنثار.";
  assert.equal(validateFiqhAnswer(answer(quote), matches).valid, true);
});

test("rejects a paraphrased or fabricated quotation", () => {
  assert.equal(
    validateFiqhAnswer(answer("يجب غسل اليدين ثم المضمضة والاستنشاق."), matches).valid,
    false
  );
});

test("rejects a reference that names the work but omits its author", () => {
  assert.equal(
    validateFiqhAnswer(answer(khalil.text, "مختصر خليل، ص 23، فصل في أحكام الغسل"), matches).valid,
    false
  );
});

test("rejects a reference with an invented page", () => {
  assert.equal(
    validateFiqhAnswer(answer(khalil.text, "مختصر خليل، خليل بن إسحاق الجندي، ج 1، ص 99، موضع الشاهد الرقمي PageV01P022، فصل في أحكام الغسل"), matches).valid,
    false
  );
});

test("rejects missing, duplicated, or misordered sections", () => {
  const missing = "الجواب المبسّط\nجواب.\nالمرجع\n" + reference;
  const duplicated = answer() + "\nالمرجع\n" + reference;
  const misordered = "النص من المرجع الفقهي\n" + khalil.text +
    "\nالجواب المبسّط\nجواب.\nالمرجع\n" + reference;
  assert.equal(validateFiqhAnswer(missing, matches).valid, false);
  assert.equal(validateFiqhAnswer(duplicated, matches).valid, false);
  assert.equal(validateFiqhAnswer(misordered, matches).valid, false);
});

test("rejects an empty simplified answer", () => {
  const empty = "الجواب المبسّط\n\nالنص من المرجع الفقهي\n" +
    khalil.text + "\nالمرجع\n" + reference;
  assert.equal(validateFiqhAnswer(empty, matches).valid, false);
});

test("accepts standalone section headings with a colon", () => {
  const punctuated = answer()
    .replace("الجواب المبسّط\n", "الجواب المبسّط:\n")
    .replace("النص من المرجع الفقهي\n", "النص من المرجع الفقهي:\n")
    .replace("\nالمرجع\n", "\nالمرجع:\n");
  assert.equal(validateFiqhAnswer(punctuated, matches).valid, true);
});

test("requires the digital witness locator when the passage provides one", () => {
  const incompleteReference = reference.replace("، موضع الشاهد الرقمي PageV01P022", "");
  assert.equal(validateFiqhAnswer(answer(khalil.text, incompleteReference), matches).valid, false);
});

test("rejects an invented printed page when only a digital locator is known", () => {
  const digitalOnlyMatches: AnswerMatch[] = [{
    passage: {
      text: khalil.text,
      source: {
        work: "مختصر خليل",
        author: "خليل بن إسحاق الجندي",
        digitalLocator: "PageV01P022",
        section: "فصل في أحكام الغسل"
      }
    }
  }];
  const fabricated = "الجواب المبسّط\nجواب موجز.\nالنص من المرجع الفقهي\n" +
    khalil.text + "\nالمرجع\nمختصر خليل، خليل بن إسحاق الجندي، ص 22، موضع الشاهد الرقمي PageV01P022، فصل في أحكام الغسل";
  assert.equal(validateFiqhAnswer(fabricated, digitalOnlyMatches).valid, false);
});

test("rejects an overlong simplified answer", () => {
  const long = "الجواب المبسّط\n" + "أ".repeat(501) +
    "\nالنص من المرجع الفقهي\n" + khalil.text +
    "\nالمرجع\n" + reference;
  assert.equal(validateFiqhAnswer(long, matches).valid, false);
});

test("requires a labeled volume instead of accepting digits inside a PageV locator", () => {
  const missingVolume = reference.replace("، ج 1", "");
  assert.equal(validateFiqhAnswer(answer(khalil.text, missingVolume), matches).valid, false);
});
