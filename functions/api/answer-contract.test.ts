import test from "node:test";
import assert from "node:assert/strict";
import { validateFiqhAnswer, type AnswerMatch } from "./answer-contract";

const dardir: AnswerMatch = { passage: { text: "نص من الشرح الصغير يبين أحكام النية والموالاة في الغسل مع شروطهما وتفصيلهما", source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "أحمد بن محمد الدردير" } } };
const minah: AnswerMatch = { passage: { text: "شرح واجبات الغسل وبيان أحكام النية والموالاة في تفصيلها", source: { work: "منح الجليل شرح مختصر خليل", author: "محمد عليش" } } };

test("accepts a clear paraphrased explanation grounded in both approved books", () => assert.equal(validateFiqhAnswer("تقصد الطهارة بقلبك عند بداية الغسل، وتتابع غسل أعضاء البدن دون فاصل طويل.", [dardir, minah]).valid, true));
test("accepts a relevant answer grounded in the primary book alone when it covers the issue", () => assert.equal(validateFiqhAnswer("يشرح المرجع هذه المسألة ضمن أحكامها الفقهية.", [dardir]).valid, true));
test("accepts Minah as the fallback source when the issue is not found in Dardir", () => assert.equal(validateFiqhAnswer("يشرح المرجع هذه المسألة ضمن أحكامها الفقهية.", [minah]).valid, true));
test("rejects an empty explanation", () => assert.equal(validateFiqhAnswer("   ", [dardir]).valid, false));
test("rejects an overlong explanation", () => assert.equal(validateFiqhAnswer("شرح ".repeat(1300), [dardir]).valid, false));
test("rejects an answer without source matches", () => assert.equal(validateFiqhAnswer("شرح واضح للمسألة.", []).valid, false));
test("rejects passages from books outside the approved library", () => assert.equal(validateFiqhAnswer("شرح واضح للمسألة.", [{ passage: { text: "نص", source: { work: "كتاب آخر", author: "مؤلف" } } }]).valid, false));
test("rejects Mukhtasar Khalil as an independent answer source", () => assert.equal(validateFiqhAnswer("شرح واضح للمسألة.", [{ passage: { text: "نص من مختصر خليل", source: { work: "مختصر خليل", author: "خليل" } } }]).valid, false));
test("rejects a full verbatim passage dump", () => { const longText = "هذه فقرة أصلية طويلة جداً من المرجع تشرح أحكام الغسل والنية والموالاة وتفاصيلها كما وردت حرفياً في المصدر دون أي إعادة صياغة أو تبسيط للقارئ."; const match: AnswerMatch = { passage: { text: longText, source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير" } } }; assert.equal(validateFiqhAnswer(longText, [match]).valid, false); });
