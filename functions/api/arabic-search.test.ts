import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeArabic,
  arabicSearchTokens,
  retrieveArabicPassages,
  type SearchablePassage
} from "./arabic-search";

const verified: SearchablePassage = {
  id: "ghusl-verified",
  text: "ومن فرائض الغسل النية وتعميم الجسد بالماء والدلك",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق" },
  topics: ["الطهارة", "الغسل"],
  keywords: ["النية", "الدلك"]
};

const pending: SearchablePassage = {
  ...verified,
  id: "ghusl-pending",
  reviewStatus: "pending",
  scholarlyReviewStatus: "approved"
};

test("normalizes Arabic hamza forms, diacritics and alif maqsura", () => {
  assert.equal(normalizeArabic("إِنَّىٰ أُؤَدِّي"), "اني اودي");
});

test("matches stacked conjunction, preposition and definite article", () => {
  const queryTokens = arabicSearchTokens("وبالغُسْلِ");
  assert.ok(queryTokens.includes("غسل"));
  assert.ok(queryTokens.includes("الغسل"));
});

test("maps common inflections of ghusl to the same retrieval term", () => {
  const queryTokens = arabicSearchTokens("الاغتسال");
  assert.ok(queryTokens.includes("غسل"));
});

test("retrieves a relevant verified passage despite Arabic spelling variants", () => {
  const result = retrieveArabicPassages("ما فرائض الاغتسال والنية؟", [verified]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "ghusl-verified");
  assert.equal(result[0].score, 3);
});

test("never retrieves pending passages", () => {
  assert.deepEqual(retrieveArabicPassages("فرائض الغسل والنية", [pending]), []);
});

test("search-only mode can find scholarly-pending passages without changing their status", () => {
  const scholarlyPending: SearchablePassage = {
    ...verified,
    id: "ghusl-scholarly-pending",
    reviewStatus: "pending",
    scholarlyReviewStatus: "pending"
  };
  const result = retrieveArabicPassages("فرائض الغسل والنية", [scholarlyPending], 1, 5, true);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.reviewStatus, "pending");
  assert.equal(result[0].passage.scholarlyReviewStatus, "pending");
});


test("never retrieves a passage awaiting scholarly approval", () => {
  const unapproved: SearchablePassage = {
    ...verified,
    id: "ghusl-unapproved",
    scholarlyReviewStatus: "pending"
  };
  assert.deepEqual(retrieveArabicPassages("فرائض الغسل والنية", [unapproved]), []);
});

test("does not return a passage below the minimum relevance threshold", () => {
  assert.deepEqual(retrieveArabicPassages("حكم البيع", [verified]), []);
});

test("a one-word query cannot bypass the configured two-term threshold", () => {
  assert.deepEqual(retrieveArabicPassages("الاغتسال", [verified], 2), []);
});

test("does not match query terms scattered far apart in a long passage", () => {
  const distant: SearchablePassage = {
    ...verified,
    id: "ghusl-distant-terms",
    text: `الغسل ${Array.from({ length: 80 }, () => "تفصيل").join(" ")} والنية`,
    topics: [],
    keywords: []
  };
  assert.deepEqual(retrieveArabicPassages("الغسل والنية", [distant], 2), []);
});

test("rejects short two-term matches that are merely nearby but not phrase-relevant", () => {
  const weak: SearchablePassage = {
    ...verified,
    id: "weak-two-term-match",
    text: "سنن الصلاة تفصيل تفصيل تفصيل تفصيل تفصيل تفصيل تفصيل تفصيل تفصيل تفصيل الوضوء",
    topics: [],
    keywords: []
  };
  assert.deepEqual(retrieveArabicPassages("سنن الوضوء", [weak], 2), []);
});

test("prefers query terms that occur close together in a passage", () => {
  const result = retrieveArabicPassages("فرائض الغسل والنية", [verified], 2);
  assert.equal(result.length, 1);
  assert.ok((result[0].proximity ?? Infinity) <= 36);
});

test("one inflected query word contributes at most one relevance point", () => {
  const result = retrieveArabicPassages("الاغتسال", [verified], 1);
  assert.equal(result.length, 1);
  assert.equal(result[0].score, 1);
});

test("supports common Tunisian question fillers without scoring them", () => {
  const result = retrieveArabicPassages("شنوة حكم الغسل؟", [verified], 1);
  assert.equal(result.length, 1);
  assert.equal(result[0].score, 1);
});

test("reports matched terms and respects result limit", () => {
  const second = { ...verified, id: "ghusl-verified-2" };
  const result = retrieveArabicPassages("فرائض الغسل والنية", [verified, second], 2, 1);
  assert.equal(result.length, 1);
  assert.ok(result[0].matchedTerms.length >= 2);
});

const waterDefinition: SearchablePassage = {
  id: "water-definition-verified",
  text: "وهو ما صدق عليه اسم ماء بلا قيد",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "المياه", "الماء المطلق", "تعريف الماء المطلق"],
  keywords: ["ماء", "مطلق", "بلا قيد"]
};

test("retrieves the verified definition of unrestricted water", () => {
  const result = retrieveArabicPassages("ما هو الماء المطلق؟", [waterDefinition]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "water-definition-verified");
});

test("retrieves the verified water definition from a simple Tunisian phrasing", () => {
  const result = retrieveArabicPassages("شنوة المقصود بالماء المطلق", [waterDefinition]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "water-definition-verified");
});

const waterSources: SearchablePassage = {
  id: "water-sources-verified",
  text: "وهو ما صدق عليه اسم ماء بلا قيد وإن جمع من ندى",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "المياه", "الماء المطلق", "أنواع الماء"],
  keywords: ["ماء البحر", "ماء المطر", "ماء العين", "ماء الغدير", "الندى"]
};

test("retrieves examples of unrestricted water from a clear Arabic question", () => {
  const result = retrieveArabicPassages("هل ماء البحر وماء المطر من الماء المطلق؟", [waterSources]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "water-sources-verified");
});

test("retrieves examples of unrestricted water from Tunisian phrasing", () => {
  const result = retrieveArabicPassages("ماء البحر والمطر يدخلوا في الماء المطلق؟", [waterSources]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "water-sources-verified");
});

const wuduSunnahs: SearchablePassage = {
  id: "wudu-sunnahs-verified",
  text: "سنن الوضوء غسل اليدين أولا والمضمضة والاستنشاق والاستنثار ومسح وجهي الأذنين وتجديد مائهما ورد مسح الرأس وترتيب السنن",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الوضوء", "سنن الوضوء"],
  keywords: ["مضمضة", "استنشاق", "استنثار", "مسح الأذنين", "رد مسح الرأس"]
};

test("retrieves verified wudu sunnahs from a clear Arabic question", () => {
  const result = retrieveArabicPassages("ما سنن الوضوء مثل المضمضة والاستنشاق؟", [wuduSunnahs]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "wudu-sunnahs-verified");
});

test("retrieves verified wudu sunnahs from Tunisian phrasing", () => {
  const result = retrieveArabicPassages("شنوة سنن الوضوء والمضمضة والاستنشاق؟", [wuduSunnahs]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "wudu-sunnahs-verified");
});

const istinjaAdab: SearchablePassage = {
  id: "istinja-adab-verified",
  text: "آداب قضاء الحاجة والاستنجاء والاستبراء والاستجمار",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "آداب قضاء الحاجة", "الاستنجاء"],
  keywords: ["قضاء الحاجة", "استنجاء", "استبراء", "الاستجمار"]
};

test("retrieves verified toilet etiquette from Arabic and Tunisian queries", () => {
  const arabic = retrieveArabicPassages("ما آداب قضاء الحاجة والاستنجاء؟", [istinjaAdab]);
  const tunisian = retrieveArabicPassages("شنوة آداب دخول بيت الراحة والاستنجاء؟", [istinjaAdab]);
  assert.equal(arabic[0]?.passage.id, "istinja-adab-verified");
  assert.equal(tunisian[0]?.passage.id, "istinja-adab-verified");
});

const wuduNullifiers: SearchablePassage = {
  id: "wudu-nullifiers-verified",
  text: "نواقض الوضوء الحدث والخارج المعتاد والسلس وزوال العقل والنوم الثقيل واللمس والقبلة ومس الذكر والردة والشك",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الوضوء", "نواقض الوضوء"],
  keywords: ["حدث", "سلس", "نوم", "لمس", "قبلة", "مس الذكر", "ردة", "شك"]
};

test("retrieves verified nullifiers of ablution from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما نواقض الوضوء؟", [wuduNullifiers]);
  const tunisian = retrieveArabicPassages("شنوة ينقض الوضوء؟", [wuduNullifiers]);
  assert.equal(arabic[0]?.passage.id, "wudu-nullifiers-verified");
  assert.equal(tunisian[0]?.passage.id, "wudu-nullifiers-verified");
});

const ghuslCauses: SearchablePassage = {
  id: "ghusl-causes-verified",
  text: "موجبات الغسل خروج المني بلذة معتادة ومغيب الحشفة والحيض والنفاس",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير" },
  topics: ["الطهارة", "الغسل", "موجبات الغسل"],
  keywords: ["مني", "جنابة", "جماع", "حيض", "نفاس", "غسل", "واجب", "يجب", "يلزم"]
};

test("retrieves verified causes of ghusl from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما موجبات الغسل؟", [ghuslCauses]);
  const tunisian = retrieveArabicPassages("وقتاش يولي الغسل واجب؟", [ghuslCauses]);
  assert.equal(arabic[0]?.passage.id, "ghusl-causes-verified");
  assert.equal(tunisian[0]?.passage.id, "ghusl-causes-verified");
});

const footwearWiping: SearchablePassage = {
  id: "footwear-wiping-verified",
  text: "رخص المسح على الخف والجورب بشروط الطهارة والستر وإمكان المشي",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "المسح على الخفين", "المسح على الجورب"],
  keywords: ["مسح", "خف", "جورب", "سفر", "حضر"]
};

test("retrieves verified wiping-over-footwear rules from Arabic and Tunisian queries", () => {
  const arabic = retrieveArabicPassages("ما حكم المسح على الخفين؟", [footwearWiping]);
  const tunisian = retrieveArabicPassages("نجم نعمل مسح على الخفين؟", [footwearWiping]);
  assert.equal(arabic[0]?.passage.id, "footwear-wiping-verified");
  assert.equal(tunisian[0]?.passage.id, "footwear-wiping-verified");
});

const tayammumRules: SearchablePassage = {
  id: "tayammum-verified",
  text: "التيمم طهارة صعيدية بالمسح على الوجه واليدين بنية عند فقد الماء أو العجز عن استعماله",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "التيمم"],
  keywords: ["شروط", "فقد الماء", "العجز عن استعمال الماء", "يجوز"]
};

test("retrieves verified tayammum rules from Arabic and Tunisian queries", () => {
  const arabic = retrieveArabicPassages("متى يجوز التيمم عند فقد الماء؟", [tayammumRules]);
  const tunisian = retrieveArabicPassages("شنوة شروط التيمم ووقتاش يجوز؟", [tayammumRules]);
  assert.equal(arabic[0]?.passage.id, "tayammum-verified");
  assert.equal(tunisian[0]?.passage.id, "tayammum-verified");
});

const woundDressing: SearchablePassage = {
  id: "wound-dressing-verified",
  text: "المسح على الجرح والجبيرة والعصابة عند خوف الضرر من الغسل",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الجرح", "الجبيرة", "العصابة"],
  keywords: ["المسح", "الضماد", "الضرر", "التيمم"]
};

test("retrieves verified wound-dressing rules from Arabic and Tunisian queries", () => {
  const arabic = retrieveArabicPassages("متى نمسح على الجبيرة؟", [woundDressing]);
  const tunisian = retrieveArabicPassages("شنوة حكم المسح على الجبيرة والجرح؟", [woundDressing]);
  assert.equal(arabic[0]?.passage.id, "wound-dressing-verified");
  assert.equal(tunisian[0]?.passage.id, "wound-dressing-verified");
});

const menstruationRules: SearchablePassage = {
  id: "menstruation-rules-verified",
  text: "أحكام الحيض والنفاس والاستحاضة والصفرة والكدرة والجفوف والقصة البيضاء",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الحيض", "النفاس", "الاستحاضة"],
  keywords: ["حيض", "نفاس", "استحاضة", "صفرة", "كدرة", "جفوف", "قصة"]
};

test("retrieves verified menstruation and nifas rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما الفرق بين الحيض والاستحاضة والنفاس؟", [menstruationRules]);
  const tunisian = retrieveArabicPassages("شنوة الفرق بين الحيض والاستحاضة والنفاس؟", [menstruationRules]);
  assert.equal(arabic[0]?.passage.id, "menstruation-rules-verified");
  assert.equal(tunisian[0]?.passage.id, "menstruation-rules-verified");
});

const prayerTimes: SearchablePassage = {
  id: "prayer-times-verified",
  text: "أوقات الصلوات الخمس وقت الظهر بالزوال والعصر للقامة والمغرب لغروب الشمس والعشاء لغروب حمرة الشفق والصبح للفجر الصادق والوقت المختار والضروري",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "أوقات الصلاة", "الوقت المختار", "الوقت الضروري"],
  keywords: ["ظهر", "عصر", "مغرب", "عشاء", "صبح", "زوال", "فجر", "وقت"]
};

test("retrieves verified prayer times from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("متى يبدأ وقت الظهر والعصر؟", [prayerTimes]);
  const tunisian = retrieveArabicPassages("وقتاش يدخل وقت المغرب والعشاء؟", [prayerTimes]);
  assert.equal(arabic[0]?.passage.id, "prayer-times-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-times-verified");
});

const adhanIqama: SearchablePassage = {
  id: "adhan-iqama-verified",
  text: "الأذان والإقامة إعلام بدخول وقت الصلاة وألفاظ الأذان وحكاية السامع وإقامة الجماعة",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "الأذان", "الإقامة"],
  keywords: ["مؤذن", "الصلاة خير من النوم", "الشهادتين", "المسافر"]
};

test("retrieves verified adhan and iqama rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما حكم الأذان والإقامة؟", [adhanIqama]);
  const tunisian = retrieveArabicPassages("شنوة شروط المؤذن وكيفاش الإقامة؟", [adhanIqama]);
  assert.equal(arabic[0]?.passage.id, "adhan-iqama-verified");
  assert.equal(tunisian[0]?.passage.id, "adhan-iqama-verified");
});

const prayerPurityBleeding: SearchablePassage = {
  id: "prayer-purity-bleeding-verified",
  text: "شروط صحة الصلاة طهارة الحدث والخبث وأحكام الرعاف والدم أثناء الصلاة وقطع الصلاة والبناء",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "شروط الصلاة", "طهارة الحدث", "طهارة الخبث", "الرعاف"],
  keywords: ["دم", "نزيف", "أنف", "طهارة", "مسجد", "قطع", "بناء"]
};

test("retrieves verified prayer purity and bleeding rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما حكم الرعاف أثناء الصلاة؟", [prayerPurityBleeding]);
  const tunisian = retrieveArabicPassages("شنوة حكم الدم في الصلاة؟", [prayerPurityBleeding]);
  assert.equal(arabic[0]?.passage.id, "prayer-purity-bleeding-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-purity-bleeding-verified");
});

const prayerAwrah: SearchablePassage = {
  id: "prayer-awrah-verified",
  text: "ستر العورة شرط لصحة الصلاة ويختلف حكم عورة الرجل والمرأة والحرة والأمة بحسب المصلي والناظر",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "ستر العورة", "عورة الرجل", "عورة المرأة"],
  keywords: ["ساتر", "كشف", "رأس", "حرير", "ذهب", "محرم", "أجنبي"]
};

test("retrieves verified prayer awrah rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما حدود العورة الواجب سترها في الصلاة؟", [prayerAwrah]);
  const tunisian = retrieveArabicPassages("شنوة حكم العورة في الصلاة؟", [prayerAwrah]);
  assert.equal(arabic[0]?.passage.id, "prayer-awrah-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-awrah-verified");
});

const qiblaDirection: SearchablePassage = {
  id: "qibla-direction-verified",
  text: "استقبال عين الكعبة لمن بمكة وجهتها بالاجتهاد لمن بعد عنها وحكم المحراب والتقليد والدابة والسفينة",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "استقبال القبلة", "الاجتهاد في القبلة"],
  keywords: ["الكعبة", "مكة", "جهة", "اجتهاد", "محراب", "تقليد", "مسافر"]
};

test("retrieves verified qibla rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما حكم استقبال القبلة في الصلاة؟", [qiblaDirection]);
  const tunisian = retrieveArabicPassages("كيفاش نحدد جهة القبلة للصلاة؟", [qiblaDirection]);
  assert.equal(arabic[0]?.passage.id, "qibla-direction-verified");
  assert.equal(tunisian[0]?.passage.id, "qibla-direction-verified");
});

const prayerPillars: SearchablePassage = {
  id: "prayer-pillars-verified",
  text: "فرائض الصلاة تكبيرة الإحرام والنية والفاتحة والقيام والركوع والسجود والطمأنينة وترتيب الأداء والسلام",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "فرائض الصلاة", "أركان الصلاة"],
  keywords: ["تكبير", "نية", "فاتحة", "ركوع", "سجود", "سلام"]
};

test("retrieves verified prayer pillars from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما فرائض الصلاة وأركانها؟", [prayerPillars]);
  const tunisian = retrieveArabicPassages("شنوة فرائض الصلاة؟", [prayerPillars]);
  assert.equal(arabic[0]?.passage.id, "prayer-pillars-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-pillars-verified");
});

const prayerSunnahs: SearchablePassage = {
  id: "prayer-sunnahs-verified",
  text: "سنن الصلاة السورة بعد الفاتحة والجهر والإسرار والتكبير والتشهد والجلوس الأول والطمأنينة ورد السلام والسترة والإنصات",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "سنن الصلاة"],
  keywords: ["الفاتحة", "إمام", "مأموم", "سترة", "تكبير", "تشهد"]
};

test("retrieves verified prayer sunnahs from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما سنن الصلاة؟", [prayerSunnahs]);
  const tunisian = retrieveArabicPassages("شنوة السنن في الصلاة؟", [prayerSunnahs]);
  assert.equal(arabic[0]?.passage.id, "prayer-sunnahs-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-sunnahs-verified");
});

const prayerMandubats: SearchablePassage = {
  id: "prayer-mandubats-verified",
  text: "مندوبات الصلاة رفع اليدين وتطويل القراءة والتسبيح والتأمين والقنوت والتكبير وهيئات الجلوس والدعاء في التشهد",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "مندوبات الصلاة"],
  keywords: ["رفع اليدين", "قراءة", "قنوت", "تسبيح", "تشهد", "دعاء"]
};

test("retrieves verified prayer mandubats from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما مندوبات الصلاة؟", [prayerMandubats]);
  const tunisian = retrieveArabicPassages("شنوة المندوبات في الصلاة؟", [prayerMandubats]);
  assert.equal(arabic[0]?.passage.id, "prayer-mandubats-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-mandubats-verified");
});

const prayerDisliked: SearchablePassage = {
  id: "prayer-disliked-verified",
  text: "مكروهات الصلاة الدعاء في مواضع معينة والالتفات وتشبيك الأصابع وفرقعتها والإقعاء وقراءة القرآن في الركوع والسجود",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "مكروهات الصلاة"],
  keywords: ["دعاء", "التفات", "تشبيك", "إقعاء", "ركوع", "سجود"]
};

test("retrieves verified disliked prayer acts from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما مكروهات الصلاة؟", [prayerDisliked]);
  const tunisian = retrieveArabicPassages("شنوة مكروهات الصلاة؟", [prayerDisliked]);
  assert.equal(arabic[0]?.passage.id, "prayer-disliked-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-disliked-verified");
});

const prayerStandingIllness: SearchablePassage = {
  id: "prayer-standing-illness-verified",
  text: "القيام في الفرض واجب للقادر ثم الاستناد والجلوس والاضطجاع والإيماء عند العجز أو الضرر",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "القيام", "صلاة المريض", "الإيماء"],
  keywords: ["عجز", "مرض", "مشقّة", "ركوع", "سجود"]
};

test("retrieves verified standing and illness prayer rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("كيف يصلي المريض إذا عجز عن القيام؟", [prayerStandingIllness]);
  const tunisian = retrieveArabicPassages("كيفاش صلاة المريض وقت العجز عن القيام؟", [prayerStandingIllness]);
  assert.equal(arabic[0]?.passage.id, "prayer-standing-illness-verified");
  assert.equal(tunisian[0]?.passage.id, "prayer-standing-illness-verified");
});

const missedPrayerOrder: SearchablePassage = {
  id: "missed-prayer-order-verified",
  text: "قضاء الصلاة الفائتة وترتيب الحاضرتين والفوائت واليسير منها مع الحاضرة وحكم النسيان والشك",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "قضاء الصلاة", "ترتيب الفوائت"],
  keywords: ["فائتة", "نسيان", "شك", "حاضرة", "قضاء"]
};

test("retrieves verified missed prayer ordering rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("كيف أقضي الصلاة الفائتة وما ترتيبها؟", [missedPrayerOrder]);
  const tunisian = retrieveArabicPassages("كيفاش نقضي صلاة فاتتني؟", [missedPrayerOrder]);
  assert.equal(arabic[0]?.passage.id, "missed-prayer-order-verified");
  assert.equal(tunisian[0]?.passage.id, "missed-prayer-order-verified");
});

const prostrationRecitation: SearchablePassage = {
  id: "prostration-recitation-verified",
  text: "سجدة التلاوة للقارئ والمستمع القاصد للتعلم وشروطها ومواضعها وحكم قراءتها في الفرض والنفل",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "سجدة التلاوة"],
  keywords: ["آية السجدة", "قارئ", "مستمع", "تعلم", "المسجد"]
};

test("retrieves verified prostration of recitation rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما حكم سجدة التلاوة للقارئ والمستمع؟", [prostrationRecitation]);
  const tunisian = retrieveArabicPassages("شنوة حكم سجدة التلاوة؟", [prostrationRecitation]);
  assert.equal(arabic[0]?.passage.id, "prostration-recitation-verified");
  assert.equal(tunisian[0]?.passage.id, "prostration-recitation-verified");
});

const voluntaryPrayerRules: SearchablePassage = {
  id: "voluntary-prayer-verified",
  text: "النفل والرواتب والضحى وتحية المسجد والتراويح والوتر والشفع وقيام الليل",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "النفل", "الرواتب", "الوتر", "التراويح"],
  keywords: ["رغيبة", "ضحى", "مسجد", "قيام", "شفع"]
};

test("retrieves verified voluntary prayer rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما أحكام النفل والرواتب والوتر؟", [voluntaryPrayerRules]);
  const tunisian = retrieveArabicPassages("شنوة حكم صلاة النفل والوتر؟", [voluntaryPrayerRules]);
  assert.equal(arabic[0]?.passage.id, "voluntary-prayer-verified");
  assert.equal(tunisian[0]?.passage.id, "voluntary-prayer-verified");
});

const imamSubstitution: SearchablePassage = {
  id: "imam-substitution-verified",
  text: "استخلاف الإمام عند العجز والرعاف وسبق الحدث وخوف تلف المال أو النفس واستخلاف الأقرب",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "الجماعة", "استخلاف الإمام"],
  keywords: ["مأموم", "خليفة", "رعاف", "حدث", "عجز"]
};

test("retrieves verified imam substitution rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("متى يستخلف الإمام إذا عجز أثناء الصلاة؟", [imamSubstitution]);
  const tunisian = retrieveArabicPassages("شنوة حكم استخلاف الإمام وقت العجز؟", [imamSubstitution]);
  assert.equal(arabic[0]?.passage.id, "imam-substitution-verified");
  assert.equal(tunisian[0]?.passage.id, "imam-substitution-verified");
});

const travelPrayerRules: SearchablePassage = {
  id: "travel-prayer-verified",
  text: "أحكام صلاة السفر وقصر الصلاة أربعة برد ونية الإقامة وجمع الظهرين والمغرب والعشاء للمسافر",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "صلاة السفر", "قصر الصلاة", "جمع الصلوات"],
  keywords: ["مسافر", "مقيم", "أربعة برد", "السفر", "مطر", "جمع"]
};

test("retrieves verified travel prayer rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("متى يقصر المسافر الصلاة ومتى يجمع؟", [travelPrayerRules]);
  const tunisian = retrieveArabicPassages("شنوة شروط قصر الصلاة في السفر؟", [travelPrayerRules]);
  assert.equal(arabic[0]?.passage.id, "travel-prayer-verified");
  assert.equal(tunisian[0]?.passage.id, "travel-prayer-verified");
});

const fridayValidity: SearchablePassage = {
  id: "friday-validity-verified",
  text: "شروط صحة الجمعة وقتها والخطبتان والجامع واستيطان البلد والجماعة والإمام الخطيب",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "الجمعة", "شروط صحة الجمعة"],
  keywords: ["اثنا عشر", "الرحبة", "الطرق", "الخطبة", "المقيم"]
};

test("retrieves verified Friday prayer validity conditions from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما شروط صحة صلاة الجمعة؟", [fridayValidity]);
  const tunisian = retrieveArabicPassages("شنوة شروط صحة الجمعة؟", [fridayValidity]);
  assert.equal(arabic[0]?.passage.id, "friday-validity-verified");
  assert.equal(tunisian[0]?.passage.id, "friday-validity-verified");
});

const fridayObligation: SearchablePassage = {
  id: "friday-obligation-verified",
  text: "تجب الجمعة على المكلف الحر الذكر بلا عذر المتوطن في بلد الجمعة وما يلحق به",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "الجمعة", "شروط وجوب الجمعة"],
  keywords: ["مسافر", "إقامة", "النداء", "الزوال", "البلوغ"]
};

test("retrieves verified Friday prayer obligation conditions from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("على من تجب صلاة الجمعة؟", [fridayObligation]);
  const tunisian = retrieveArabicPassages("شكون تجب عليه الجمعة؟", [fridayObligation]);
  assert.equal(arabic[0]?.passage.id, "friday-obligation-verified");
  assert.equal(tunisian[0]?.passage.id, "friday-obligation-verified");
});

const congregationRules: SearchablePassage = {
  id: "congregation-rules-verified",
  text: "حكم صلاة الجماعة وفضلها وشروط الإمام والمأموم وموضع الصفوف ونية الاقتداء ومتابعة الإمام والمسبوق",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصلاة", "الجماعة", "الإمامة", "الاقتداء"],
  keywords: ["الإمام الراتب", "النافلة", "المسبوق", "الصف", "الركوع", "السجود"]
};

test("retrieves verified congregation prayer rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما حكم صلاة الجماعة وفضلها؟", [congregationRules]);
  const tunisian = retrieveArabicPassages("شنوة حكم الجماعة والصلاة مع الإمام؟", [congregationRules]);
  assert.equal(arabic[0]?.passage.id, "congregation-rules-verified");
  assert.equal(tunisian[0]?.passage.id, "congregation-rules-verified");
});


test("understands common Tunisian dialect forms for ablution and prayer", () => {
  const ablution = arabicSearchTokens("نتوضى قبل الصلاة");
  assert.ok(ablution.includes("وضوء"));
  const prayer = arabicSearchTokens("نصلي");
  assert.ok(prayer.includes("صلاة"));
});

test("understands Tunisian ability phrasing as a permissibility query", () => {
  const tokens = arabicSearchTokens("نجم نمسح على الجورب؟");
  assert.ok(tokens.includes("يجوز"));
  assert.ok(tokens.includes("مسح"));
});

test("keeps the search tolerant of unvocalized and lightly misspelled Arabic", () => {
  assert.equal(normalizeArabic("الصَّلَاة"), normalizeArabic("الصلاه"));
});

test("tolerates a common spelling slip for واجبات الغسل", () => {
  const tokens = arabicSearchTokens("وجبات الغسل");
  assert.ok(tokens.includes("واجبات"));
  assert.ok(tokens.includes("غسل"));
});

test("normalizes alternate Tunisian spelling of نتوضى", () => {
  for (const phrasing of ["نتوضى", "نتوضي", "نتوضا"]) {
    assert.ok(arabicSearchTokens(phrasing).includes("وضوء"), phrasing);
  }
});

test("maps Tunisian make-up phrasing to missed-prayer search terms", () => {
  const tokens = arabicSearchTokens("كيفاش نقضي صلاة فاتتني");
  assert.ok(tokens.includes("قضاء"));
  assert.ok(tokens.includes("فائتة"));
  assert.ok(tokens.includes("صلاه"));
});


test("ignores common Tunisian conversational fillers around the actual fiqh question", () => {
  const plain = arabicSearchTokens("حكم الغسل والنية");
  const conversational = arabicSearchTokens("نحب نعرف شنوة حكم الغسل والنية عندي سؤال");
  assert.ok(conversational.includes("غسل"));
  assert.ok(conversational.includes("نيه"));
  assert.ok(!conversational.includes("نحب"));
  assert.ok(!conversational.includes("نعرف"));
  assert.deepEqual(conversational.filter(token => token === "غسل" || token === "نيه"), plain.filter(token => token === "غسل" || token === "نيه"));
});

test("recognizes additional Tunisian spoken and misspelled forms without requiring formal grammar", () => {
  for (const phrasing of ["وضو", "الوضو", "نتوضي", "توضيت"]) {
    assert.ok(arabicSearchTokens(phrasing).includes("وضوء"), phrasing);
  }
  for (const phrasing of ["نغسلش", "غسلتش", "يغسل", "تغسل"]) {
    assert.ok(arabicSearchTokens(phrasing).includes("غسل"), phrasing);
  }
  for (const phrasing of ["نصليش", "صليتش"]) {
    assert.ok(arabicSearchTokens(phrasing).includes("صلاة"), phrasing);
  }
  assert.ok(arabicSearchTokens("يلزمني الغسل").includes("وجوب"));
});


test("recovers a one-letter Arabic spelling mistake in longer query words", () => {
  const result = retrieveArabicPassages("فرائض الغسلو والنييه", [verified], 2);
  assert.equal(result[0]?.passage.id, "ghusl-verified");
  assert.equal(result[0]?.score, 3);
});

test("does not use fuzzy matching to turn a one-word question into a result", () => {
  assert.deepEqual(retrieveArabicPassages("النييه", [verified], 2), []);
});


// Test-only fixtures mirror extracted candidate excerpts; they do not approve the real library passages.
const fastingRamadan: SearchablePassage = {
  id: "test-fasting-ramadan",
  text: "يثبت رمضان بكمال شعبان أو برؤية عدلين",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصيام", "ثبوت رمضان", "رؤية الهلال", "كمال شعبان"],
  keywords: ["رمضان", "هلال", "شعبان", "رؤية"]
};

test("retrieves Ramadan establishment rules from formal Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("كيف يثبت دخول رمضان برؤية الهلال أو كمال شعبان؟", [fastingRamadan]);
  const tunisian = retrieveArabicPassages("وقتاش يثبت رمضان برؤية الهلال ولا كمال شعبان؟", [fastingRamadan]);
  assert.equal(arabic[0]?.passage.id, "test-fasting-ramadan");
  assert.equal(tunisian[0]?.passage.id, "test-fasting-ramadan");
});

const saleConsent: SearchablePassage = {
  id: "test-sale-consent",
  text: "ينعقد البيع بما يدل على الرضا وإن بمعاطاة",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["البيع", "انعقاد البيع", "المعاطاة", "الرضا"],
  keywords: ["بيع", "رضا", "معاطاة", "إيجاب", "قبول"]
};

test("retrieves sale contract formation from formal Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("كيف ينعقد البيع بالرضا والمعاطاة؟", [saleConsent]);
  const tunisian = retrieveArabicPassages("كيفاش ينعقد البيع بالرضا والمعاطاة؟", [saleConsent]);
  assert.equal(arabic[0]?.passage.id, "test-sale-consent");
  assert.equal(tunisian[0]?.passage.id, "test-sale-consent");
});

const inheritanceEstate: SearchablePassage = {
  id: "test-inheritance-estate",
  text: "يخرج من تركة الميت حق تعلق بعين ثم مؤن تجهيزه ثم تقضى ديونه ثم وصاياه من ثلث الباقي",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الميراث", "التركة", "الديون", "الوصية", "تجهيز الميت"],
  keywords: ["تركة", "ميراث", "دين", "وصية", "تجهيز"]
};

test("retrieves inheritance estate-priority rules from formal Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما ترتيب الحقوق في تركة الميت والديون والوصايا؟", [inheritanceEstate]);
  const tunisian = retrieveArabicPassages("كيفاش تتقسم تركة الميت بعد الديون والوصية؟", [inheritanceEstate]);
  assert.equal(arabic[0]?.passage.id, "test-inheritance-estate");
  assert.equal(tunisian[0]?.passage.id, "test-inheritance-estate");
});

test("normalizes common Tunisian words for water", () => {
  const tokens = arabicSearchTokens("الما وماي والمياه");
  assert.ok(tokens.includes("ماء"));
});

test("retrieves unrestricted-water passages from Tunisian colloquial spelling", () => {
  const result = retrieveArabicPassages("شنوة حكم الما المطلق؟", [waterDefinition]);
  assert.equal(result.length, 1);
  assert.equal(result[0].passage.id, "water-definition-verified");
});

// These fixtures exercise Tunisian wording only; they do not approve source passages.
const loanGiftDialect: SearchablePassage = {
  id: "test-loan-gift-dialect",
  text: "تحريم هدية المقترض للمقرض بسبب القرض وجر المنفعة",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["القرض", "هدية المقترض", "جر المنفعة"],
  keywords: ["قرض", "هدية", "مقرض", "مقترض", "منفعة"]
};

test("retrieves loan-gift passages from colloquial Tunisian wording", () => {
  const tokens = arabicSearchTokens("هل نجم نهدي للي سلفني؟");
  assert.ok(tokens.includes("يجوز"));
  assert.ok(tokens.includes("هدية"));
  assert.ok(tokens.includes("قرض"));
  const result = retrieveArabicPassages("هل نجم نهدي للي سلفني؟", [loanGiftDialect]);
  assert.equal(result[0]?.passage.id, "test-loan-gift-dialect");
});

const harvestZakatDialect: SearchablePassage = {
  id: "test-harvest-zakat-dialect",
  text: "نصاب زكاة الحرث خمسة أوسق من الحبوب والثمار",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الزكاة", "زكاة الحرث", "نصاب الزروع والثمار"],
  keywords: ["نصاب", "خمسة أوسق", "حب", "ثمر", "حرث"]
};

test("retrieves harvest-zakat passages from colloquial Tunisian wording", () => {
  const tokens = arabicSearchTokens("شنوة نصاب زكاة الغلة؟");
  assert.ok(tokens.includes("حرث"));
  const result = retrieveArabicPassages("شنوة نصاب زكاة الغلة؟", [harvestZakatDialect]);
  assert.equal(result[0]?.passage.id, "test-harvest-zakat-dialect");
});



const fastingNullifiers: SearchablePassage = {
  id: "fasting-nullifiers-verified",
  text: "في باب الصوم، فإن وصول المائع للمعدة مفسد للصوم",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير" },
  topics: ["العبادات"],
  keywords: ["أحكام الصيام"]
};

test("retrieves fasting nullifiers when the learner asks about mufsidat", () => {
  const result = retrieveArabicPassages("ما مفسدات الصوم؟", [fastingNullifiers]);
  assert.equal(result[0]?.passage.id, "fasting-nullifiers-verified");
});

test("recovers fasting passages when OCR appends a hamza to al-sawm", () => {
  const ocrPassage: SearchablePassage = {
    ...fastingNullifiers,
    id: "fasting-nullifiers-ocr-hamza",
    text: "لم يصل للمعدة ولو وصل سهوا فإنه مفسد للصومء",
  };
  const tokens = arabicSearchTokens("ما مفسدات الصوم؟");
  assert.ok(tokens.includes("صوم"));
  const result = retrieveArabicPassages("ما مفسدات الصوم؟", [ocrPassage]);
  assert.equal(result[0]?.passage.id, "fasting-nullifiers-ocr-hamza");
});

test("retrieves fasting nullifiers from natural Tunisian wording", () => {
  const tokens = arabicSearchTokens("شنوة الحاجات اللي تفطّر الصايم؟");
  assert.ok(tokens.includes("فطر"));
  assert.ok(tokens.includes("صوم"));
  const result = retrieveArabicPassages("شنوة الحاجات اللي تفطّر الصايم؟", [fastingNullifiers]);
  assert.equal(result[0]?.passage.id, "fasting-nullifiers-verified");
});

test("does not return generic fasting passages for a nullifiers question", () => {
  const genericFastingPassage: SearchablePassage = {
    ...fastingNullifiers,
    id: "generic-fasting-no-nullifier-context",
    text: "في باب الصوم وذكر اختلاف الأيام ومقادير الصوم وأوقاته",
  };
  const result = retrieveArabicPassages("ما مفسدات الصوم؟", [genericFastingPassage]);
  assert.equal(result.length, 0);
});

const wuduSunnahPlural: SearchablePassage = {
  id: "wudu-sunnah-plural-verified",
  text: "ومن سنة الوضوء المضمضة والاستنشاق ومسح الأذنين",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير" },
  topics: ["الطهارة", "الوضوء"],
  keywords: ["سنة", "مضمضة", "استنشاق"]
};

test("matches plural sunnah wording with a singular source form", () => {
  const result = retrieveArabicPassages("ما سنن الوضوء؟", [wuduSunnahPlural]);
  assert.equal(result[0]?.passage.id, "wudu-sunnah-plural-verified");
});

test("maps Tunisian marriage and divorce wording to fiqh search terms", () => {
  const tokens = arabicSearchTokens("نعرس وطلقتني");
  assert.ok(tokens.includes("نكاح"));
  assert.ok(tokens.includes("طلاق"));
});

test("maps Tunisian inheritance, sale and fasting wording to fiqh search terms", () => {
  const tokens = arabicSearchTokens("نصيبي في التركة وشريت ونصوم");
  assert.ok(tokens.includes("ميراث"));
  assert.ok(tokens.includes("تركة"));
  assert.ok(tokens.includes("بيع"));
  assert.ok(tokens.includes("صوم"));
});

test("maps Tunisian hajj and umrah wording to fiqh search terms", () => {
  const tokens = arabicSearchTokens("نحج ونعتمر");
  assert.ok(tokens.includes("حج"));
  assert.ok(tokens.includes("عمرة"));
});


const hajjGamePenalty: SearchablePassage = {
  id: "hajj-game-penalty-verified",
  text: "جزاء الصيد إذا قتل المحرم صيدا في الإحرام يخرج المثل من النعم أو الإطعام أو الصيام",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الحج", "صيد البر", "جزاء الصيد", "الإحرام"],
  keywords: ["قتل", "صيد", "جزاء", "محرم", "إطعام", "صيام"]
};

test("retrieves hunting compensation from Tunisian wording with inflected verbs", () => {
  const result = retrieveArabicPassages("شنوة جزاء قتلت صيد وانا محرم؟", [hajjGamePenalty]);
  assert.equal(result[0]?.passage.id, "hajj-game-penalty-verified");
});

const hajjHady: SearchablePassage = {
  id: "hajj-hady-verified",
  text: "هدي التمتع والقران وترك واجب الحج والعمرة ويكون الدم ثم الصيام عند العجز",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "منح الجليل شرح مختصر خليل", author: "محمد بن أحمد عليش" },
  topics: ["الحج", "الهدي", "التمتع", "القران", "العمرة"],
  keywords: ["هدي", "دم", "صيام", "عجز"]
};

test("retrieves hady rules from Tunisian wording about tamattu", () => {
  const result = retrieveArabicPassages("شنوة يلزمني هدي كان نتمتع بالحج؟", [hajjHady]);
  assert.equal(result[0]?.passage.id, "hajj-hady-verified");
});


test("maps Tunisian maintenance, dowry and breastfeeding questions to family-law terms", () => {
  const tokens = arabicSearchTokens("هو ما يصرفليش ونرضع صغيري وما خلصليش مهري");
  assert.ok(tokens.includes("نفقة"));
  assert.ok(tokens.includes("رضاع"));
  assert.ok(tokens.includes("صداق"));
});

test("maps Tunisian oath, vow and rental wording to fiqh terms", () => {
  const tokens = arabicSearchTokens("حلفت ونذرت وكريت الدار");
  assert.ok(tokens.includes("يمين"));
  assert.ok(tokens.includes("نذر"));
  assert.ok(tokens.includes("كراء") || tokens.includes("اجاره"));
});


const fastingDaytimeEstablishment: SearchablePassage = {
  id: "test-fasting-daytime-establishment",
  text: "إذا ثبت رمضان نهارا وجب الإمساك عن المفطرات بقية اليوم والقضاء",
  reviewStatus: "verified",
  scholarlyReviewStatus: "approved",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الصيام", "ثبوت رمضان نهارا", "الإمساك بقية اليوم", "القضاء"],
  keywords: ["رمضان", "إمساك", "صوم", "قضاء", "وجوب"]
};

test("retrieves daytime Ramadan establishment from Tunisian wording", () => {
  const result = retrieveArabicPassages("ثبت رمضان نهارا يلزمني نصوم؟", [fastingDaytimeEstablishment]);
  assert.equal(result[0]?.passage.id, "test-fasting-daytime-establishment");
});

test("uses precomputed normalized corpus tokens without losing Arabic definite-article matches", () => {
  const indexed: SearchablePassage = {
    id: "preindexed-wudu",
    text: "ومن شروط الوضوء النية وغسل الوجه واليدين",
    searchTokens: ["ومن", "شروط", "الوضوء", "النية", "وغسل", "الوجه", "واليدين"],
    reviewStatus: "pending",
    scholarlyReviewStatus: "pending",
    source: { work: "الشرح الصغير للدردير على أقرب المسالك", author: "الدردير" }
  };
  const unrelated: SearchablePassage = {
    ...indexed,
    id: "preindexed-sale",
    text: "أحكام البيع والشراء وشروط العقد",
    searchTokens: ["أحكام", "البيع", "والشراء", "شروط", "العقد"]
  };
  const results = retrieveArabicPassages("ما شروط الوضوء والنية؟", [indexed, unrelated], 2, 5, true);
  assert.deepEqual(results.map(result => result.passage.id), ["preindexed-wudu"]);
});


test("normalizes natural questions about tayammum conditions", () => {
  const tokens = arabicSearchTokens("متى يشرع التيمم وما شروطه؟");
  assert.ok(tokens.includes("التيمم"));
  assert.ok(tokens.includes("شروط"));
  assert.ok(tokens.includes("يجوز"));
  const passage: SearchablePassage = {
    ...verified,
    id: "tayammum-conditions-natural",
    text: "التيمم شروطه ومتى يجوز عند فقد الماء أو العجز عن استعماله",
    topics: ["التيمم"],
    keywords: ["شروط"]
  };
  assert.equal(retrieveArabicPassages("متى يشرع التيمم وما شروطه؟", [passage])[0]?.passage.id, passage.id);
});

test("maps a forgotten prayer prostration to the relevant fiqh vocabulary", () => {
  const tokens = arabicSearchTokens("ما حكم من ترك سجدة من الصلاة سهوا؟");
  assert.ok(tokens.includes("سجود"));
  assert.ok(tokens.includes("سهو"));
  const passage: SearchablePassage = {
    ...verified,
    id: "missed-prostration-natural",
    text: "من ترك سجدة في الصلاة سهوا فعليه تداركها على حكمها",
    topics: ["الصلاة", "سجود السهو"],
    keywords: ["سجدة", "السهو"]
  };
  assert.equal(retrieveArabicPassages("ما حكم من ترك سجدة من الصلاة سهوا؟", [passage])[0]?.passage.id, passage.id);
});

test("recognizes zakat wording in a question about money owed by another person", () => {
  const tokens = arabicSearchTokens("عندي مال بلغ النصاب وهو دين أطالب به فكيف أزكيه؟");
  assert.ok(tokens.includes("زكاة"));
  const passage: SearchablePassage = {
    ...verified,
    id: "zakat-debt-natural",
    text: "زكاة الدين الذي على المدين وحكم المال الذي يطلبه صاحبه",
    topics: ["الزكاة", "زكاة الدين"],
    keywords: ["الدين", "النصاب"]
  };
  assert.equal(retrieveArabicPassages("عندي مال بلغ النصاب وهو دين أطالب به فكيف أزكيه؟", [passage])[0]?.passage.id, passage.id);
});

test("conditional future fasting phrasing adds vow retrieval context without asserting a ruling", () => {
  const tokens = arabicSearchTokens("قلت إن شفي مريضي فسأصوم ثلاثة أيام وقد شفي، فماذا يلزمني؟");
  assert.ok(tokens.includes("نذر"));
  assert.ok(tokens.includes("صوم"));
});


test("retrieves broken-oath rules from natural Tunisian wording", () => {
  const tokens = arabicSearchTokens("كان حلفت وما وفيتش، شنوة نعمل؟");
  assert.ok(tokens.includes("يمين"));
  assert.ok(tokens.includes("حنث"));
  const passage: SearchablePassage = {
    ...verified,
    id: "broken-oath-tunisian",
    text: "في الحنث في اليمين وما يلزم فيه من الكفارة",
    topics: ["الأيمان", "الحنث", "كفارة اليمين"],
    keywords: ["يمين", "حنث", "كفارة"]
  };
  assert.equal(retrieveArabicPassages("كان حلفت وما وفيتش، شنوة نعمل؟", [passage])[0]?.passage.id, passage.id);
});
