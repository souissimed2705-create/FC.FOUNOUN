export interface AnswerPassage { text: string; source: { work: string; author: string } }
export interface AnswerMatch { passage: AnswerPassage }
export interface AnswerValidation { valid: boolean }
const ALLOWED_WORKS = new Set(["الشرح الصغير للدردير على أقرب المسالك", "منح الجليل شرح مختصر خليل"]);
/** Accept a learner-facing paraphrase grounded in one or both approved books. */
export function validateFiqhAnswer(answer: string, matches: AnswerMatch[]): AnswerValidation {
  const clean = answer.replace(/\\s+/g, " ").trim();
  if (!clean || clean.length > 5000 || matches.length === 0) return { valid: false };
  if (matches.some(({ passage }) => !ALLOWED_WORKS.has(passage.source.work))) return { valid: false };
  for (const { passage } of matches) {
    const sourceText = passage.text.replace(/\\s+/g, " ").trim();
    if (sourceText.length >= 80 && clean.includes(sourceText)) return { valid: false };
  }
  return { valid: true };
}
