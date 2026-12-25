import test from "node:test";
import assert from "node:assert/strict";
import { validateFiqhAnswer, type AnswerMatch } from "./answer-contract";
const khalil: AnswerMatch = { passage: { text: "وواجبه نية وموالاة كالوضوء", source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" } } };
const minah: AnswerMatch = { passage: { text: "شرح واجبات الغسل وبيان أحكام النية والموالاة في تفصيلها", source: { work: "منح الجليل شرح مختصر خليل", author: "محمد عليش" } } };
const both = [khalil, minah];
test("accepts a clear paraphrased explanation based on both books", () => assert.equal(validateFiqhAnswer("تقصد الطهارة بقلبك عند بداية الغسل، وتتابع غسل أعضاء البدن دون فاصل طويل.", both).valid, true));
test("rejects an empty explanation", () => assert.equal(validateFiqhAnswer("   ", both).valid, false));
test("rejects an overlong explanation", () => assert.equal(validateFiqhAnswer("شرح ".repeat(1300), both).valid, false));
test("requires both agreed books", () => assert.equal(validateFiqhAnswer("شرح واضح للمسألة.", [khalil]).valid, false));
test("rejects a full verbatim passage dump", () => {
 const longText = "هذه فقرة أصلية طويلة جداً من المرجع تشرح أحكام الغسل والنية والموالاة وتفاصيلها كما وردت حرفياً في المصدر دون أي إعادة صياغة أو تبسيط للقارئ.";
 const match: AnswerMatch = { passage: { text: longText, source: { work: "مختصر خليل", author: "خليل" } } };
 assert.equal(validateFiqhAnswer(longText, [match, minah]).valid, false);
});
