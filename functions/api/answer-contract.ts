export interface AnswerPassage {
  text: string;
  source: {
    work: string;
    author: string;
    volume?: string | number;
    printedPage?: string | number;
    section?: string;
  };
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
  return value.replace(/\\s+/g, " ").trim();
}

function countOccurrences(value: string, needle: string) {
  return value.split(needle).length - 1;
}

/**
 * Accept only the agreed three-section answer. The quotation must be one
 * contiguous verbatim span from a retrieved passage, and the final reference
 * must identify that exact passage's work, author and available locator data.
 */
export function validateFiqhAnswer(answer: string, matches: AnswerMatch[]): AnswerValidation {
  const positions = HEADINGS.map(heading => answer.indexOf(heading));
  const ordered = positions.every((position, index) =>
    position >= 0 && (index === 0 || position > positions[index - 1]) &&
    countOccurrences(answer, HEADINGS[index]) === 1
  );
  if (!ordered || answer.slice(0, positions[0]).trim()) return { valid: false };

  const simpleAnswer = answer.slice(
    positions[0] + HEADINGS[0].length,
    positions[1]
  ).replace(/^[:：\\s*]+|[:：\\s*]+$/g, "").trim();
  const quoteSection = answer.slice(
    positions[1] + HEADINGS[1].length,
    positions[2]
  ).replace(/^[:：\\s*"''«»]+|[:：\\s*"''«»]+$/g, "").trim();
  const referenceSection = answer.slice(positions[2] + HEADINGS[2].length).trim();

  if (!simpleAnswer || !referenceSection || quoteSection.length < 20) {
    return { valid: false };
  }

  const quoted = matches.find(({ passage }) =>
    passage.text?.trim() && compact(passage.text).includes(compact(quoteSection))
  );
  if (!quoted) return { valid: false };

  const source = quoted.passage.source;
  const requiredReferenceParts = [
    source.work,
    source.author,
    source.volume == null ? null : String(source.volume),
    source.printedPage == null ? null : String(source.printedPage),
    source.section || null
  ].filter((part): part is string => Boolean(part));

  if (!requiredReferenceParts.every(part => referenceSection.includes(part))) {
    return { valid: false };
  }

  return { valid: true, passage: quoted.passage };
}
