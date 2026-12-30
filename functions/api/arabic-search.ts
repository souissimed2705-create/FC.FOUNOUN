export interface SearchablePassage {
  id: string;
  text: string;
  searchTokens?: string[];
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
  proximity?: number;
}

const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g;
const STOP_WORDS = new Set([
  "ما", "ماذا", "ماهو", "ماهي", "هل", "كيف", "كيفاش", "متى", "اين", "لماذا", "شنوة", "شنيا", "شنو", "وقتاش", "علاش", "قداش", "قداه", "وين", "شكون",
  "من", "عن", "في", "على", "الي", "الى", "به", "بها", "هو", "هي", "هذا", "هذه", "للي", "انا", "وانا", "بعد", "نعمل",
  "نحب", "نحبش", "نحبوا", "نحبّ", "نعرف", "تعرف", "تعرفش", "عندي", "عندك", "عندو", "عندها", "صار", "صارت", "صارلي", "شنوة", "كيفاش",
  "الذي", "التي", "ان", "انما", "ثم", "شنو", "شنوه", "شنيا", "اش", "حكم",
  // Conjunction-attached question fillers should not become retrieval evidence.
  "وما", "فما", "فماذا", "وهل", "فهل", "وقد", "فقد", "قلت", "كان", "اذا", "إن", "فإن", "فاذا", "ماذا"
]);
const MORPHOLOGY: Record<string, string> = {
  // Common Tunisian spoken forms mapped to the corresponding searchable fiqh terms.
  نتوضى: "وضوء",
  نتوضي: "وضوء",
  نتوضا: "وضوء",
  نتوضىء: "وضوء",
  وضو: "وضوء",
  الوضو: "وضوء",
  توضى: "وضوء",
  توضو: "وضوء",
  توضىء: "وضوء",
  توضيت: "وضوء",
  توضيتش: "وضوء",
  نوضى: "وضوء",
  // Tunisian everyday words for water, including the colloquial form "الما".
  الما: "ماء",
  ماي: "ماء",
  مياه: "ماء",
  نغتسل: "غسل",
  جنابه: "مني",
  التيمم: "تيمم",
  نتيمم: "تيمم",
  نتيممت: "تيمم",
  تيممت: "تيمم",
  نتغسل: "غسل",
  نغسل: "غسل",
  يغسل: "غسل",
  تغسل: "غسل",
  غسلت: "غسل",
  غسلتش: "غسل",
  نغسلش: "غسل",
  نغتسلش: "غسل",
  نجم: "يجوز",
  تنجم: "يجوز",
  ينجم: "يجوز",
  نقدر: "يجوز",
  نعمل: "فعل",
  نصلي: "صلاة",
  نصليش: "صلاة",
  نصليوش: "صلاة",
  صليتش: "صلاة",
  صليتوش: "صلاة",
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
  // Singular/plural spelling variants for the same fiqh term.
  سنن: "سنة",
  سنة: "سنن",
  // Common equivalent chapter wording for fasting nullifiers.
  مفسدات: "مفطرات",
  مفطرات: "مفسدات",
  // Classical sources may use "الصيام" where the learner asks about "الصوم".
  صوم: "صيام",
  صيام: "صوم",
  // Common spelling and attached-pronoun forms used in chapter headings.
  وجبات: "واجبات",
  واجباته: "واجبات",
  واجباتها: "واجبات",
  واجبه: "واجبات",
  موجباته: "موجبات",
  موجباتها: "موجبات",
  // Tunisian phrasing for making up a missed prayer.
  نقضي: "قضاء",
  نقضيش: "قضاء",
  نقضيو: "قضاء",
  فاتتني: "فائتة",
  فاتني: "فائتة",
  فاتت: "فائتة",
  يلزمني: "وجوب",
  لازم: "وجوب",
  يلزم: "وجوب",
  يولي: "واجب",
  تولي: "واجب",
  نولي: "واجب",
  // Tunisian phrasing for loans and gifts connected with a debt.
  سلفني: "قرض",
  نسلف: "قرض",
  سلفت: "قرض",
  تسلف: "قرض",
  نهدي: "هدية",
  نهديلو: "هدية",
  هديت: "هدية",
  يهدي: "هدية",
  // Everyday Tunisian wording for agricultural produce and its zakat.
  الغله: "حرث",
  غله: "حرث",
  الغلال: "حرث",
  زرع: "حرث",
  الزرع: "حرث",
  // Tunisian wording for marriage and family-law questions.
  نعرس: "نكاح",
  عرست: "نكاح",
  نتزوج: "نكاح",
  تزوجت: "نكاح",
  مرتي: "زوج",
  راجلي: "زوج",
  // Common Tunisian forms for divorce and separation.
  طلقني: "طلاق",
  طلقتني: "طلاق",
  نطلق: "طلاق",
  طلقت: "طلاق",
  // Everyday inheritance and estate wording.
  نرث: "ميراث",
  ورثت: "ميراث",
  نصيبي: "ميراث",
  التركة: "تركة",
  التركه: "تركة",
  // Common purchase and sale verbs.
  نشري: "بيع",
  شريت: "بيع",
  نبيع: "بيع",
  بعت: "بيع",
  // Tunisian fasting expressions, including the learner phrase "what breaks the fast".
  نصوم: "صوم",
  ساصوم: "صوم",
  فساصوم: "صوم",
  صمت: "صوم",
  الصايم: "صوم",
  صايم: "صوم",
  تفطر: "فطر",
  يفطر: "فطر",
  تفطرش: "فطر",
  نفطر: "فطر",
  فطرت: "فطر",
  // Hajj and umrah expressions.
  نحج: "حج",
  حجيت: "حج",
  نعتمر: "عمرة",
  // Tunisian wording for hunting and compensation during ihram.
  قتلت: "قتل",
  نقتل: "قتل",
  تقتل: "قتل",
  صيدت: "صيد",
  اصطدت: "صيد",
  نصطاد: "صيد",
  نصيد: "صيد",
  محرم: "احرام",
  محرمة: "احرام",
  احرامي: "احرام",
  // Tunisian wording for the hady, fidya and tamattu questions.
  نتمتع: "تمتع",
  تمتعت: "تمتع",
  نقرن: "قران",
  قرنت: "قران",
  نذبح: "هدي",
  نفدي: "فدية",
  فديت: "فدية",
  // Additional Tunisian family-law wording.
  نصرف: "نفقة",
  نصرفش: "نفقة",
  يصرف: "نفقة",
  تصرف: "نفقة",
  يصرفلي: "نفقة",
  يصرفليش: "نفقة",
  مايصرفليش: "نفقة",
  يخلصلي: "نفقة",
  خلصليش: "نفقة",
  نخلص: "اداء",
  خلصت: "اداء",
  مهر: "صداق",
  مهري: "صداق",
  صداقي: "صداق",
  نرضع: "رضاع",
  رضعت: "رضاع",
  يرضع: "رضاع",
  // Common question vocabulary and inflected terms found in learner phrasing.
  شروطه: "شروط",
  شرطه: "شروط",
  يشرع: "يجوز",
  سجدة: "سجود",
  سجده: "سجود",
  سجد: "سجود",
  سهوا: "سهو",
  اكلت: "اكل",
  كليت: "اكل",
  ناسيا: "نسي",
  ازكيه: "زكاة",
  نزكي: "زكاة",
  نزكيهم: "زكاة",
  // Common oath and vow wording.
  حلفت: "يمين",
  وفيتش: "حنث",
  وفيت: "وفاء",
  ماوفيتش: "حنث",
  نحلف: "يمين",
  حلف: "يمين",
  نذرت: "نذر",
  ننذر: "نذر",
  // Common rental and security-deposit wording.
  نكري: "كراء",
  كريت: "كراء",
  يكري: "كراء",
  كراء: "اجارة",
  نرهن: "رهن",
  رهنت: "رهن",
  // Everyday wording around food slaughter.
  ذبحت: "ذبح"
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
    if (MORPHOLOGY[value]) {
      // Query aliases must be compared in the same normalized form as corpus tokens.
      // Keep the readable alias too for callers that inspect arabicSearchTokens().
      forms.push(MORPHOLOGY[value], normalizeArabic(MORPHOLOGY[value]));
    }
  };
  addMorphology(stem);

  if (stem.length > 4 && /^[وف]/.test(stem)) {
    stem = stem.slice(1);
    forms.push(stem);
    addMorphology(stem);
  }
  if (stem.length > 4 && /^لل/.test(stem)) {
    // The Arabic contraction "للـ" in phrases such as "للصوم" means
    // "لـ + الـ"; remove both prefix letters to recover the indexed noun.
    stem = stem.slice(2);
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
  // OCR occasionally appends a standalone hamza to the end of a word
  // (for example "للصومء"). Recover the underlying indexed form without
  // changing the original source text or weakening unrelated query terms.
  if (stem.length > 3 && /ء$/.test(stem)) {
    stem = stem.slice(0, -1);
    forms.push(stem);
    addMorphology(stem);
  }
  return [...new Set(forms.filter(x => x.length > 1))];
}

function tokenGroups(value: string): Array<{ original: string; forms: string[] }> {
  const normalized = normalizeArabic(value);
  const rawTokens = normalized.split(" ");
  // In Tunisian, "وقتاش يولي الغسل واجب؟" asks for the causes/occasions
  // that make ghusl obligatory. Normalize this phrase contextually so the
  // query can match the heading "موجبات الغسل" without widening all searches.
  const hasGhusl = rawTokens.some(token => token === "غسل" || token === "الغسل");
  const asksWhenGhuslBecomesObligatory = hasGhusl && rawTokens.some(token => ["يولي", "تولي", "نولي"].includes(token));
  const contextualTokens = asksWhenGhuslBecomesObligatory
    ? rawTokens.filter(token => token !== "واجب").map(token => ["يولي", "تولي", "نولي"].includes(token) ? "موجبات" : token)
    : rawTokens;
  // Conditional future fasting language can point to a vow topic, but is only
  // a retrieval hint: the answer flow must still clarify whether a binding vow
  // was actually pronounced before giving a ruling.
  const conditionalFastTokens = contextualTokens.map(token =>
    /^[وف]/.test(token) ? token.slice(1) : token
  );
  const hasConditionalFast =
    conditionalFastTokens.some(token => ["ساصوم", "نصوم", "اصوم"].includes(token)) &&
    rawTokens.some(token => ["ان", "اذا", "كان", "لو"].includes(token));
  const enrichedTokens = hasConditionalFast ? [...contextualTokens, "نذر"] : contextualTokens;
  const tokens = enrichedTokens.filter(x => x.length > 1 && !STOP_WORDS.has(x));
  const groups = [...new Set(tokens)].map(original => {
    const aliases: Record<string, string[]> = {
      سنن: ["سنه", "مندوب", "مندوبات", "مستحب", "مستحبات"],
      سنه: ["سنن", "مندوب", "مندوبات", "مستحب", "مستحبات"],
      مندوبات: ["مندوب", "سنن", "سنه", "مستحب", "مستحبات"],
      مستحبات: ["مستحب", "سنن", "سنه", "مندوب", "مندوبات"],
      فرائض: ["فرض", "واجبات", "واجب"],
      واجبات: ["واجب", "فرائض", "فرض"],
      الصداق: ["مهر"],
      مهر: ["الصداق"],
      الكراء: ["اجاره", "الاجاره"],
      اجاره: ["كراء", "الكراء"],
      التشهد: ["تشهد"],
      الفوائت: ["فائته", "قضاء", "الفائته"]
    };
    return { original, forms: [...new Set([...tokenForms(original), ...(aliases[original] || [])])] };
  });
  // In a fasting context, learners' "مفسدات الصوم" maps to the actual
  // chapter vocabulary: eating, drinking, intercourse, and things reaching
  // the throat/stomach. Keep these aliases inside the same query group and
  // retain the nearby "صوم/صيام" requirement to avoid broad unrelated hits.
  const asksAboutFastingNullifiers =
    rawTokens.some(token => ["مفسدات", "مفطرات", "مبطلات"].includes(token)) &&
    rawTokens.some(token => ["صوم", "الصوم", "صيام", "الصيام"].includes(token));
  const asksWhatBreaksTheFast =
    rawTokens.some(token => ["فطر", "تفطر", "يفطر", "افطار"].includes(token)) &&
    rawTokens.some(token => ["صوم", "الصوم", "صيام", "الصيام", "الصايم", "صايم"].includes(token));
  if (asksAboutFastingNullifiers || asksWhatBreaksTheFast) {
    const nullifierGroup = groups.find(group =>
      ["مفسدات", "مفطرات", "مبطلات", "فطر", "تفطر", "يفطر", "افطار"].includes(group.original)
    );
    if (nullifierGroup) {
      nullifierGroup.forms = [...new Set([
        ...nullifierGroup.forms,
        "افطار", "اكل", "شرب", "جماع", "مفطر", "مفسد", "مفسدات", "مبطلات", "معدة", "بخور"
      ])];
    }
  }
  return groups;
}

export function arabicSearchTokens(value: string): string[] {
  return [...new Set(tokenGroups(value).flatMap(group => group.forms))];
}

function isOneArabicEditAway(left: string, right: string): boolean {
  if (left === right) return true;
  if (Math.abs(left.length - right.length) > 1 || Math.min(left.length, right.length) < 4) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (left.length > right.length) i += 1;
    else if (right.length > left.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  if (i < left.length || j < right.length) edits += 1;
  return edits <= 1;
}

const passageTokenCache = new WeakMap<SearchablePassage, Map<string, number[]>>();
type CorpusTokenIndex = {
  byToken: Map<string, Set<number>>;
  tokensByLength: Map<number, string[]>;
  documentFrequency: Map<string, number>;
};
const corpusTokenIndexes = new WeakMap<SearchablePassage[], Map<boolean, CorpusTokenIndex>>();

function getCorpusTokenIndex(
  sourcePassages: SearchablePassage[],
  eligiblePassages: SearchablePassage[],
  includePending: boolean
): CorpusTokenIndex {
  let modes = corpusTokenIndexes.get(sourcePassages);
  if (!modes) {
    modes = new Map<boolean, CorpusTokenIndex>();
    corpusTokenIndexes.set(sourcePassages, modes);
  }
  const cached = modes.get(includePending);
  if (cached) return cached;
  const byToken = new Map<string, Set<number>>();
  eligiblePassages.forEach((passage, index) => {
    for (const token of searchableTokenPositionsForPassage(passage).keys()) {
      let documents = byToken.get(token);
      if (!documents) {
        documents = new Set<number>();
        byToken.set(token, documents);
      }
      documents.add(index);
    }
  });
  const documentFrequency = new Map<string, number>();
  const tokensByLength = new Map<number, string[]>();
  for (const [token, documents] of byToken) {
    documentFrequency.set(token, documents.size);
    const lengthBucket = tokensByLength.get(token.length) || [];
    lengthBucket.push(token);
    tokensByLength.set(token.length, lengthBucket);
  }
  const result = { byToken, tokensByLength, documentFrequency };
  modes.set(includePending, result);
  return result;
}

function searchableTokenPositionsForPassage(passage: SearchablePassage): Map<string, number[]> {
  const cached = passageTokenCache.get(passage);
  if (cached) return cached;
  const positions = new Map<string, number[]>();
  const tokens = normalizeArabic([
    passage.text,
    ...(passage.topics || []),
    ...(passage.keywords || [])
  ].join(" ")).split(" ");
  tokens.forEach((token, position) => {
    for (const form of tokenForms(token)) {
      const entries = positions.get(form) || [];
      entries.push(position);
      positions.set(form, entries);
    }
  });
  passageTokenCache.set(passage, positions);
  return positions;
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

  const asksAboutFastingNullifiers =
    questionGroups.some(group => ["مفسدات", "مفطرات", "مبطلات", "فطر", "تفطر", "يفطر", "افطار"].includes(group.original)) &&
    questionGroups.some(group => ["صوم", "الصوم", "صيام", "الصيام", "الصايم", "صايم"].includes(group.original));

  const eligibleCorpus = passages.filter(p =>
    (includePending || (p.reviewStatus === "verified" && p.scholarlyReviewStatus === "approved")) &&
    !!p.text?.trim() && !!p.source?.work && !!p.source?.author
  );
  const corpusIndex = getCorpusTokenIndex(passages, eligibleCorpus, includePending);
  // Resolve fuzzy spellings once per query, rather than comparing every query
  // term with every token in every candidate passage.
  const fuzzyFormsByGroup = questionGroups.map(group => {
    const fuzzyForms = new Set<string>();
    if (group.original.length >= 5) {
      for (const form of group.forms) {
        for (let length = Math.max(4, form.length - 1); length <= form.length + 1; length += 1) {
          for (const candidate of corpusIndex.tokensByLength.get(length) || []) {
            if (isOneArabicEditAway(form, candidate)) fuzzyForms.add(candidate);
          }
        }
      }
    }
    return fuzzyForms;
  });
  const candidates = passages.filter(p => {
    if (!(includePending || (p.reviewStatus === "verified" && p.scholarlyReviewStatus === "approved")) ||
        !p.text?.trim() || !p.source?.work || !p.source?.author) return false;
    if (asksAboutFastingNullifiers) {
      // Do not let generic words such as "eating" or "breaking" pull in
      // unrelated passages. Require both a fasting reference and a
      // specifically relevant nullifier concept in the same source passage.
      const contextTokens = new Set(normalizeArabic([
        p.text, ...(p.topics || []), ...(p.keywords || [])
      ].join(" ")).split(" "));
      const hasFastingContext = ["صوم", "الصوم", "صيام", "الصيام"].some(term => contextTokens.has(term));
      const hasNullifierContext = [
        "مفسد", "مفسدات", "مفطر", "مفطرات", "مبطل", "مبطلات", "جماع", "مذي", "مني",
        "معدة", "مائع", "حلق", "قيء", "استقاء"
      ].some(term => contextTokens.has(term));
      if (!hasFastingContext || !hasNullifierContext) return false;
    }
    if (!Array.isArray(p.searchTokens)) return true;
    const indexedTokens = new Set(p.searchTokens.flatMap(token => tokenForms(token)));
    const matchedGroups = questionGroups.filter((group, groupIndex) =>
      group.forms.some(form => indexedTokens.has(form)) ||
      [...fuzzyFormsByGroup[groupIndex]].some(candidate => indexedTokens.has(candidate))
    ).length;
    return matchedGroups >= threshold;
  });

  // Rank passages by how much of the question's distinctive vocabulary they
  // cover, not only by raw token count. Common words such as "صلاة" or
  // "شروط" occur throughout the books; rarer subject terms should carry more
  // weight. This is a retrieval ranking signal, never a scholarly approval.
  const groupDocumentFrequency = questionGroups.map((group, groupIndex) => {
    const matchingDocuments = new Set<number>();
    const matchingForms = new Set<string>();
    for (const form of group.forms) {
      if (corpusIndex.byToken.has(form)) matchingForms.add(form);
    }
    if (matchingForms.size === 0) {
      for (const candidate of fuzzyFormsByGroup[groupIndex]) matchingForms.add(candidate);
    }
    for (const form of matchingForms) {
      for (const documentIndex of corpusIndex.byToken.get(form) || []) matchingDocuments.add(documentIndex);
    }
    return matchingDocuments.size;
  });
  // Use a positive BM25-style inverse document frequency over the full
  // eligible corpus. The candidate set is only a filtered subset, so using
  // candidates.length here can make common-term weights negative and invert
  // the ranking.
  const groupWeights = groupDocumentFrequency.map(df =>
    1 + Math.log(1 + (eligibleCorpus.length - df + 0.5) / (df + 0.5))
  );
  const totalQueryWeight = groupWeights.reduce((sum, weight) => sum + weight, 0);

  return candidates
    .map(p => {
      const positions = searchableTokenPositionsForPassage(p);
      const occurrences: Array<{ position: number; groupIndex: number }> = [];
      questionGroups.forEach((group, groupIndex) => {
        const found = new Set<number>();
        for (const form of group.forms) {
          for (const position of positions.get(form) || []) found.add(position);
        }
        // If the exact and dialect-normalized forms fail, allow one small
        // Arabic spelling slip for longer words. The query still needs at
        // least two distinct nearby terms, limiting accidental broad matches.
        if (found.size === 0 && group.original.length >= 5) {
          for (const candidate of fuzzyFormsByGroup[groupIndex]) {
            for (const position of positions.get(candidate) || []) found.add(position);
          }
        }
        for (const position of found) occurrences.push({ position, groupIndex });
      });
      occurrences.sort((a, b) => a.position - b.position);

      // Require the matching query terms to occur near one another, not merely
      // somewhere in the same long passage.
      const counts = new Map<number, number>();
      let left = 0;
      let bestSpan = Number.POSITIVE_INFINITY;
      let bestGroups = new Set<number>();
      for (let right = 0; right < occurrences.length; right += 1) {
        const groupIndex = occurrences[right].groupIndex;
        counts.set(groupIndex, (counts.get(groupIndex) || 0) + 1);

        // Keep a bounded positional window and maximize the number of
        // distinct query terms it contains. Shrinking as soon as the minimum
        // threshold is reached would discard earlier terms before later ones
        // can join the same window, artificially capping the score.
        while (
          left <= right &&
          occurrences[right].position - occurrences[left].position > 36
        ) {
          const leftGroup = occurrences[left].groupIndex;
          const leftCount = counts.get(leftGroup) || 0;
          if (leftCount <= 1) counts.delete(leftGroup);
          else counts.set(leftGroup, leftCount - 1);
          left += 1;
        }

        const span = occurrences[right].position - occurrences[left].position;
        if (
          counts.size > bestGroups.size ||
          (counts.size === bestGroups.size && span < bestSpan)
        ) {
          bestSpan = span;
          bestGroups = new Set(counts.keys());
        }
      }

      const matchedTerms = questionGroups
        .filter((_, index) => bestGroups.has(index))
        .map(group => group.original);
      const matchedWeight = [...bestGroups].reduce((sum, index) => sum + groupWeights[index], 0);
      return {
        passage: p,
        score: matchedTerms.length,
        matchedTerms,
        proximity: Number.isFinite(bestSpan) ? bestSpan : undefined,
        retrievalWeight: totalQueryWeight ? matchedWeight / totalQueryWeight : 0
      };
    })
    .filter(match => {
      // Two-word headings are especially prone to accidental matches in OCR:
      // require a tighter phrase window; longer questions get a proportionally
      // wider window while still preventing matches scattered across a passage.
      const maxProximity = questionGroups.length === 2 ? 8 : questionGroups.length === 3 ? 18 : 28;
      return match.score >= threshold && (match.proximity ?? Number.POSITIVE_INFINITY) <= maxProximity;
    })
    .sort((a, b) => b.retrievalWeight - a.retrievalWeight || b.score - a.score || (a.proximity ?? 0) - (b.proximity ?? 0) || a.passage.id.localeCompare(b.passage.id))
    .slice(0, limit);
}
