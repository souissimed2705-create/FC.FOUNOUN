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
const minah = {
  text: "ولما فرغ من موجبات الغسل شرع في واجباته فقال وواجبه نية وموالاة.",
  source: {
    work: "منح الجليل شرح مختصر خليل",
    author: "محمد عليش",
    volume: 1,
    printedPage: 124,
    digitalLocator: "PageV01P124",
    section: "شرح واجبات الغسل"
  }
};
const matches: AnswerMatch[] = [{ passage: khalil }, { passage: minah }];
const reference = "مختصر خليل، خليل بن إسحاق الجندي، ج 1، ص 23، موضع الشاهد الرقمي PageV01P022، فصل في أحكام الغسل\n" +
  "منح الجليل شرح مختصر خليل، محمد عليش، ج 1، ص 124، موضع الشاهد الرقمي PageV01P124، شرح واجبات الغسل";
const quote = "مختصر خليل\n" + khalil.text + "\n\nمنح الجليل شرح مختصر خليل\n" + minah.text;

function answer(quoted = quote, citation = reference) {
  return "الجواب المبسّط\nهذه سنن ذكرها خليل في صفة الغسل.\n" +
    "النص من المرجع الفقهي\n" + quoted + "\nالمرجع\n" + citation;
}

test("accepts the three agreed sections with verbatim passages from both books", () => {
  assert.equal(validateFiqhAnswer(answer(), matches).valid, true);
});

test("accepts harmless whitespace differences in both verbatim quotations", () => {
  const quoted = quote.replace("شرع في واجباته فقال", "شرع في واجباته\nفقال");
  assert.equal(validateFiqhAnswer(answer(quoted), matches).valid, true);
});

test("rejects a paraphrased or fabricated quotation", () => {
  assert.equal(validateFiqhAnswer(answer("مختصر خليل\nيجب غسل اليدين ثم المضمضة والاستنشاق.\nمنح الجليل شرح مختصر خليل\n" + minah.text), matches).valid, false);
});

test("rejects a reference that omits an author", () => {
  assert.equal(validateFiqhAnswer(answer(quote, reference.replace("خليل بن إسحاق الجندي، ", "")), matches).valid, false);
});

test("rejects a reference with an invented page", () => {
  assert.equal(validateFiqhAnswer(answer(quote, reference.replace("ص 23", "ص 99")), matches).valid, false);
});

test("rejects missing, duplicated, or misordered sections", () => {
  const missing = "الجواب المبسّط\nجواب.\nالمرجع\n" + reference;
  const duplicated = answer() + "\nالمرجع\n" + reference;
  const misordered = "النص من المرجع الفقهي\n" + quote +
    "\nالجواب المبسّط\nجواب.\nالمرجع\n" + reference;
  assert.equal(validateFiqhAnswer(missing, matches).valid, false);
  assert.equal(validateFiqhAnswer(duplicated, matches).valid, false);
  assert.equal(validateFiqhAnswer(misordered, matches).valid, false);
});

test("rejects an empty simplified answer", () => {
  assert.equal(validateFiqhAnswer("الجواب المبسّط\n\nالنص من المرجع الفقهي\n" + quote + "\nالمرجع\n" + reference, matches).valid, false);
});

test("accepts standalone section headings with a colon", () => {
  const punctuated = answer().replace("الجواب المبسّط\n", "الجواب المبسّط:\n")
    .replace("النص من المرجع الفقهي\n", "النص من المرجع الفقهي:\n")
    .replace("\nالمرجع\n", "\nالمرجع:\n");
  assert.equal(validateFiqhAnswer(punctuated, matches).valid, true);
});

test("requires every digital witness locator", () => {
  const incomplete = reference.replace("، موضع الشاهد الرقمي PageV01P124", "");
  assert.equal(validateFiqhAnswer(answer(quote, incomplete), matches).valid, false);
});

test("rejects an invented printed page when only a digital locator is known", () => {
  const digitalOnly: AnswerMatch[] = [
    { passage: { text: khalil.text, source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي", digitalLocator: "PageV01P022", section: "فصل في أحكام الغسل" } } },
    { passage: { text: minah.text, source: { work: "منح الجليل شرح مختصر خليل", author: "محمد عليش", digitalLocator: "PageV01P124", section: "شرح واجبات الغسل" } } }
  ];
  const fabricated = "الجواب المبسّط\nجواب موجز.\nالنص من المرجع الفقهي\n" + quote +
    "\nالمرجع\nمختصر خليل، خليل بن إسحاق الجندي، ص 22، موضع الشاهد الرقمي PageV01P022، فصل في أحكام الغسل\n" +
    "منح الجليل شرح مختصر خليل، محمد عليش، ص 124، موضع الشاهد الرقمي PageV01P124، شرح واجبات الغسل";
  assert.equal(validateFiqhAnswer(fabricated, digitalOnly).valid, false);
});

test("rejects an overlong simplified answer", () => {
  const long = "الجواب المبسّط\n" + "أ".repeat(501) +
    "\nالنص من المرجع الفقهي\n" + quote + "\nالمرجع\n" + reference;
  assert.equal(validateFiqhAnswer(long, matches).valid, false);
});

test("requires both agreed books for every answer", () => {
  assert.equal(validateFiqhAnswer(answer(), [{ passage: khalil }]).valid, false);
});

test("allows verified printed pagination for one source when the other has only a digital locator", () => {
  const mixed: AnswerMatch[] = [
    { passage: khalil },
    { passage: {
      text: minah.text,
      source: {
        work: minah.source.work,
        author: minah.source.author,
        digitalLocator: minah.source.digitalLocator,
        section: minah.source.section
      }
    } }
  ];
  const mixedReference = "مختصر خليل، خليل بن إسحاق الجندي، ج 1، ص 23، موضع الشاهد الرقمي PageV01P022، فصل في أحكام الغسل\\n" +
    "منح الجليل شرح مختصر خليل، محمد عليش، موضع الشاهد الرقمي PageV01P124، شرح واجبات الغسل";
  assert.equal(validateFiqhAnswer(answer(quote, mixedReference), mixed).valid, true);
});
