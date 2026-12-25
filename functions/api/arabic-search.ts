export interface SearchablePassage {
  id: string;
  text: string;
  reviewStatus: "verified" | "pending";
  scholarlyReviewStatus: "approved" | "pending";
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
const STOP_WORDS = new Set([
  "ما", "ماذا", "ماهو", "ماهي", "هل", "كيف", "كيفاش", "متى", "اين", "لماذا", "شنوة", "شنيا", "شنو", "وقتاش", "علاش", "قداش", "قداه", "وين", "شكون",
  "من", "عن", "في", "على", "الي", "الى", "به", "بها", "هو", "هي", "هذا", "هذه",
  "الذي", "التي", "ان", "انما", "ثم", "شنو", "شنوه", "شنيا", "اش", "حكم"
]);
const MORPHOLOGY: Record<string, string> = {
  // Common Tunisian spoken forms mapped to the corresponding searchable fiqh terms.
  نتوضى: "وضوء",
  نتوضي: "وضوء",
  نتوضا: "وضوء",
  نتوضىء: "وضوء",
  توضيت: "وضوء",
  توضيتش: "وضوء",
  نوضى: "وضوء",
  نغتسل: "غسل",
  نتغسل: "غسل",
  نغسل: "غسل",
  نجم: "يجوز",
  تنجم: "يجوز",
  ينجم: "يجوز",
  نقدر: "يجوز",
  نعمل: "فعل",
  نصلي: "صلاة",
  تصلي: "صلاة",
  يصلي: "صلاة",
  صليت: "صلاة",
  صلاتي: "صلاة",
  صلاتك: "صلاة",
  نمسح: "مسح",
  تمسح: "مسح",
  يمسح: "مسح",
  نحي: "ازالة",
  نحيت: "ازالة",
  قداه: "قدر",
  قداش: "قدر",
  شكون: "من",
  وين: "اين",
  علاش: "لماذا",
  وقتاش: "متى",
  اغتسال: "غسل",
  اغتسل: "غسل",
  يغتسل: "غسل",
  اغتسلت: "غسل",
  يغتسلان: "غسل",
  ينقض: "نقض",
  تنقض: "نقض",
  ينقضه: "نقض",
  نواقض: "نقض",
  // Common Arabic spelling slip: "وجبات الغسل" for "واجبات الغسل".
  وجبات: "واجبات",
  // Tunisian phrasing for making up a missed prayer.
  نقضي: "قضاء",
  فاتتني: "فائتة",
  فاتني: "فائتة",
  فاتت: "فائتة"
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
  let stem = token;

  const addMorphology = (value: string) => {
    if (MORPHOLOGY[value]) forms.push(MORPHOLOGY[value]);
  };
  addMorphology(stem);

  if (stem.length > 4 && /^[وف]/.test(stem)) {
    stem = stem.slice(1);
    forms.push(stem);
    addMorphology(stem);
  }
  if (stem.length > 4 && /^[بكل]/.test(stem)) {
    stem = stem.slice(1);
    forms.push(stem);
    addMorphology(stem);
  }
  if (stem.length > 4 && /^ال/.test(stem)) {
    stem = stem.slice(2);
    forms.push(stem);
    addMorphology(stem);
  }
  return [...new Set(forms.filter(x => x.length > 1))];
}

function tokenGroups(value: string): Array<{ original: string; forms: string[] }> {
  const tokens = normalizeArabic(value).split(" ").filter(x => x.length > 1 && !STOP_WORDS.has(x));
  return [...new Set(tokens)].map(original => ({ original, forms: tokenForms(original) }));
}

export function arabicSearchTokens(value: string): string[] {
  return [...new Set(tokenGroups(value).flatMap(group => group.forms))];
}

const passageTokenCache = new WeakMap<SearchablePassage, Set<string>>();

function searchableTokensForPassage(passage: SearchablePassage): Set<string> {
  const cached = passageTokenCache.get(passage);
  if (cached) return cached;
  const tokens = new Set(arabicSearchTokens([
    passage.text,
    ...(passage.topics || []),
    ...(passage.keywords || [])
  ].join(" ")));
  passageTokenCache.set(passage, tokens);
  return tokens;
}

export function retrieveArabicPassages<T extends SearchablePassage>(
  question: string,
  passages: T[],
  minimumScore = 2,
  limit = 5,
  includePending = false
): PassageMatch<T>[] {
  const questionGroups = tokenGroups(question);
  if (questionGroups.length === 0) return [];
  // Enforce the requested minimum; a one-term query must not silently
  // lower the threshold and return broad, weakly related passages.
  if (questionGroups.length < minimumScore) return [];
  const threshold = minimumScore;

  return passages
    .filter(p => (includePending || (p.reviewStatus === "verified" && p.scholarlyReviewStatus === "approved")) && p.text?.trim() && p.source?.work && p.source?.author)
    .map(p => {
      const haystack = searchableTokensForPassage(p);
      const matchedTerms = questionGroups
        .filter(group => group.forms.some(token => haystack.has(token)))
        .map(group => group.original);
      return { passage: p, score: matchedTerms.length, matchedTerms };
    })
    .filter(match => match.score >= threshold)
    .sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id))
    .slice(0, limit);
}
