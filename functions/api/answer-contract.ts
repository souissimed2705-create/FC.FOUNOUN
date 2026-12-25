export interface AnswerPassage { text: string; source: { work: string; author: string } }
export interface AnswerMatch { passage: AnswerPassage }
export interface AnswerValidation { valid: boolean }
/** Accept a learner-facing paraphrase, never a verbatim dump of source passages. */
export function validateFiqhAnswer(answer: string, matches: AnswerMatch[]): AnswerValidation {
  const clean = answer.replace(/\s+/g, " ").trim();
  if (!clean || clean.length > 5000 || matches.length !== 2) return { valid: false };
  const works = new Set(matches.map(({ passage }) => passage.source.work));
  if (!works.has("مختصر خليل") || !works.has("منح الجليل شرح مختصر خليل") || works.size !== 2) return { valid: false };
  for (const { passage } of matches) {
    const sourceText = passage.text.replace(/\s+/g, " ").trim();
    if (sourceText.length >= 80 && clean.includes(sourceText)) return { valid: false };
  }
  return { valid: true };
}
