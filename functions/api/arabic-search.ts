export interface SearchablePassage {
  id: string;
  text: string;
  reviewStatus: "verified" | "pending";
  source: { work: string; author: string };
  topics?: string[];
  keywords?: string[];
}

export interface PassageMatch<T extends SearchablePassage = SearchablePassage> {
  passage: T;
  score: number;
  matchedTerms: string[];
}

const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g;
const MORPHOLOGY: Record<string, string> = {
  اغتسال: "غسل",
  اغتسل: "غسل",
  يغتسل: "غسل",
  اغتسلت: "غسل",
  يغتسلان: "غسل"
};

export function normalizeArabic(value: string): string {
  return value
    .toLocaleLowerCase("ar")
    .normalize("NFKC")
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenForms(token: string): string[] {
  const forms = [token];
  if (MORPHOLOGY[token]) forms.push(MORPHOLOGY[token]);

  let stem = token;
  if (stem.length > 4 && /^[وف]/.test(stem)) {
    stem = stem.slice(1);
    forms.push(stem);
    if (MORPHOLOGY[stem]) forms.push(MORPHOLOGY[stem]);
  }
  if (stem.length > 4 && /^ال/.test(stem)) {
    stem = stem.slice(2);
    forms.push(stem);
    if (MORPHOLOGY[stem]) forms.push(MORPHOLOGY[stem]);
  }
  if (token.length > 5 && /^[بكل]/.test(token)) {
    const withoutPrep = token.slice(1);
    forms.push(withoutPrep);
    if (withoutPrep.length > 4 && withoutPrep.startsWith("ال")) {
      const bare = withoutPrep.slice(2);
      forms.push(bare);
      if (MORPHOLOGY[bare]) forms.push(MORPHOLOGY[bare]);
    }
  }
  return [...new Set(forms.filter(x => x.length > 1))];
}

function tokenGroups(value: string): Array<{ original: string; forms: string[] }> {
  const tokens = normalizeArabic(value).split(" ").filter(x => x.length > 1);
  return [...new Set(tokens)].map(original => ({ original, forms: tokenForms(original) }));
}

export function arabicSearchTokens(value: string): string[] {
  return [...new Set(tokenGroups(value).flatMap(group => group.forms))];
}

export function retrieveArabicPassages<T extends SearchablePassage>(
  question: string,
  passages: T[],
  minimumScore = 2,
  limit = 5
): PassageMatch<T>[] {
  const questionGroups = tokenGroups(question);
  if (questionGroups.length === 0) return [];

  return passages
    .filter(p => p.reviewStatus === "verified" && p.text?.trim() && p.source?.work && p.source?.author)
    .map(p => {
      const haystack = new Set(arabicSearchTokens([
        p.text,
        ...(p.topics || []),
        ...(p.keywords || [])
      ].join(" ")));
      const matchedTerms = questionGroups
        .filter(group => group.forms.some(token => haystack.has(token)))
        .map(group => group.original);
      return { passage: p, score: matchedTerms.length, matchedTerms };
    })
    .filter(match => match.score >= minimumScore)
    .sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id))
    .slice(0, limit);
}
