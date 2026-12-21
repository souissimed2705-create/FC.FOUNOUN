export interface SearchablePassage {
  id: string;
  text: string;
  reviewStatus: "verified" | "pending";
  source: { work: string; author: string };
  topics?: string[];
  keywords?: string[];
}

export interface PassageMatch {
  passage: SearchablePassage;
  score: number;
  matchedTerms: string[];
}

const DIACRITICS = /[\\u064B-\\u065F\\u0670\\u06D6-\\u06EDـ]/g;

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
    .replace(/[^\\p{L}\\p{N}\\s]/gu, " ")
    .replace(/\\s+/g, " ")
    .trim();
}

const MORPHOLOGY: Record<string, string> = {\n  اغتسال: "غسل",\n  اغتسل: "غسل",\n  يغتسل: "غسل",\n  اغتسلت: "غسل",\n  يغتسلان: "غسل"\n};\n\nfunction tokenForms(token: string): string[] {
  const forms = [token];\n  if (MORPHOLOGY[token]) forms.push(MORPHOLOGY[token]);
  let stem = token;
  // Remove one attached conjunction, then the definite article.
  if (stem.length > 4 && /^[وف]/.test(stem)) {
    stem = stem.slice(1);
    forms.push(stem);
  }
  if (stem.length > 4 && /^ال/.test(stem)) {
    stem = stem.slice(2);
    forms.push(stem);
  }
  // Common attached prepositions are handled conservatively.
  if (token.length > 5 && /^[بكل]/.test(token)) {
    const withoutPrep = token.slice(1);
    forms.push(withoutPrep);
    if (withoutPrep.length > 4 && withoutPrep.startsWith("ال")) {
      forms.push(withoutPrep.slice(2));
    }
  }
  return [...new Set(forms.filter(x => x.length > 1))];
}

export function arabicSearchTokens(value: string): string[] {
  const tokens = normalizeArabic(value).split(" ").filter(x => x.length > 1);
  return [...new Set(tokens.flatMap(tokenForms))];
}

export function retrieveArabicPassages(
  question: string,
  passages: SearchablePassage[],
  minimumScore = 2,
  limit = 5
): PassageMatch[] {
  const questionTokens = new Set(arabicSearchTokens(question));
  if (questionTokens.size === 0) return [];

  return passages
    .filter(p => p.reviewStatus === "verified" && p.text?.trim() && p.source?.work && p.source?.author)
    .map(p => {
      const haystack = new Set(arabicSearchTokens([
        p.text,
        ...(p.topics || []),
        ...(p.keywords || [])
      ].join(" ")));
      const matchedTerms = [...questionTokens].filter(token => haystack.has(token));
      return { passage: p, score: matchedTerms.length, matchedTerms };
    })
    .filter(match => match.score >= minimumScore)
    .sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id))
    .slice(0, limit);
}
