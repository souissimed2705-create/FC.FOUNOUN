export interface AnswerPassage {
  text: string;
  source: { work: string };
}
export interface AnswerMatch {
  passage: AnswerPassage;
}
export interface AnswerValidation {
  valid: boolean;
  passage?: AnswerPassage;
}

const HEADINGS = ["الجواب المبسّط", "النص من المرجع الفقهي", "المرجع"];

function compact(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * A generated answer is accepted only when it uses the three agreed sections,
 * quotes a contiguous verbatim excerpt from a retrieved passage, and names
 * that same passage's source in the final reference section.
 */
export function validateFiqhAnswer(answer: string, matches: AnswerMatch[]): AnswerValidation {
  const positions = HEADINGS.map(heading => answer.indexOf(heading));
  const ordered = positions.every((position, index) =>
    position >= 0 && (index === 0 || position > positions[index - 1])
  );
  if (!ordered) return { valid: false };

  const quoteSection = answer.slice(
    positions[1] + HEADINGS[1].length,
    positions[2]
  ).replace(/^[:：\s*"'«»]+|[:：\s*"'«»]+$/g, "").trim();
  const referenceSection = answer.slice(positions[2] + HEADINGS[2].length).trim();
  const quoted = matches.find(({ passage }) =>
    quoteSection.length >= 20 && compact(passage.text).includes(compact(quoteSection))
  );
  if (!quoted || !referenceSection.includes(quoted.passage.source.work)) {
    return { valid: false };
  }
  return { valid: true, passage: quoted.passage };
}
