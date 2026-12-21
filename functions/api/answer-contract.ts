export interface AnswerPassage {
  text: string;
  source: {
    work: string;
    author: string;
    volume?: string | number;
    printedPage?: string | number;
    digitalLocator?: string;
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
  return value.replace(/\s+/g, " ").trim();
}

function hasLabeledValue(reference: string, labels: string[], value: string | number): boolean {
  const expected = String(value).replace(/[٠-٩]/g, digit =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
  );
  return reference.split(/[،,؛\n]/).some(part => {
    const trimmed = part.trim();
    const label = labels.find(candidate => trimmed.startsWith(candidate));
    if (!label) return false;
    const actual = trimmed.slice(label.length).trim().replace(/[٠-٩]/g, digit =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );
    return actual === expected;
  });
}

function locateHeadings(answer: string): number[] {
  const positions = HEADINGS.map(() => -1);
  const counts = HEADINGS.map(() => 0);
  const newlineWidth = answer.includes("\r\n") ? 2 : 1;
  let offset = 0;

  for (const line of answer.split(/\r?\n/)) {
    const trimmed = line.trim();
    const heading = trimmed.replace(/[:：]$/, "").trim();
    const index = HEADINGS.indexOf(heading);
    if (index >= 0) {
      counts[index] += 1;
      if (positions[index] < 0) positions[index] = offset + line.indexOf(trimmed);
    }
    offset += line.length + newlineWidth;
  }

  return positions.map((position, index) => counts[index] === 1 ? position : -1);
}

/**
 * Accept only the agreed three-section answer. The quotation must be one
 * contiguous verbatim span from a retrieved passage, and the final reference
 * must identify that exact passage's work, author and available locator data.
 */
export function validateFiqhAnswer(answer: string, matches: AnswerMatch[]): AnswerValidation {
  const positions = locateHeadings(answer);
  const ordered = positions.every((position, index) =>
    position >= 0 && (index === 0 || position > positions[index - 1])
  );
  if (!ordered || answer.slice(0, positions[0]).trim()) return { valid: false };

  const simpleAnswer = answer.slice(
    positions[0] + HEADINGS[0].length,
    positions[1]
  ).replace(/^[:：\s*]+|[:：\s*]+$/g, "").trim();
  const quoteSection = answer.slice(
    positions[1] + HEADINGS[1].length,
    positions[2]
  ).replace(/^[:：\s*"''«»]+|[:：\s*"''«»]+$/g, "").trim();
  const referenceSection = answer.slice(positions[2] + HEADINGS[2].length).trim();

  if (!simpleAnswer || simpleAnswer.length > 500 || !referenceSection ||
      referenceSection.length > 600 || quoteSection.length < 20) {
    return { valid: false };
  }

  const quoted = matches.find(({ passage }) => {
    if (!passage.text?.trim() || !compact(passage.text).includes(compact(quoteSection))) {
      return false;
    }
    const source = passage.source;
    const requiredTextParts = [
      source.work,
      source.author,
      source.digitalLocator || null,
      source.section || null
    ].filter((part): part is string => Boolean(part));
    if (!requiredTextParts.every(part => referenceSection.includes(part))) return false;
    if (source.printedPage != null &&
        !hasLabeledValue(referenceSection, ["ص", "صفحة", "الصفحة"], source.printedPage)) return false;
    if (source.volume != null &&
        !hasLabeledValue(referenceSection, ["جـ", "ج", "الجزء", "المجلد"], source.volume)) return false;
    if (source.printedPage == null && /(?:ص|صفحة|الصفحة)\s*[\d٠-٩]/u.test(referenceSection)) return false;
    if (source.volume == null && /(?:جـ?|الجزء|المجلد)\s*[\d٠-٩]/u.test(referenceSection)) return false;
    return true;
  });
  if (!quoted) return { valid: false };

  return { valid: true, passage: quoted.passage };
}
