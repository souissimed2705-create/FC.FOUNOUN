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
  source: { work: "مختصر خليل", author: "خليل بن إسحاق" },
  topics: ["الطهارة", "الغسل"],
  keywords: ["النية", "الدلك"]
};

const pending: SearchablePassage = {
  ...verified,
  id: "ghusl-pending",
  reviewStatus: "pending"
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

test("does not return a passage below the minimum relevance threshold", () => {
  assert.deepEqual(retrieveArabicPassages("حكم البيع", [verified]), []);
});

test("one inflected query word contributes at most one relevance point", () => {
  const result = retrieveArabicPassages("الاغتسال", [verified], 2);
  assert.equal(result.length, 1);
  assert.equal(result[0].score, 1);
});

test("supports common Tunisian question fillers without scoring them", () => {
  const result = retrieveArabicPassages("شنوة حكم الغسل؟", [verified]);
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
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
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
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الجرح", "الجبيرة", "العصابة"],
  keywords: ["المسح", "الضماد", "الضرر", "التيمم"]
};

test("retrieves verified wound-dressing rules from Arabic and Tunisian queries", () => {
  const arabic = retrieveArabicPassages("متى نمسح على الجبيرة؟", [woundDressing]);
  const tunisian = retrieveArabicPassages("كيفاش نعمل كان عندي جرح وما نجمش نغسلو؟", [woundDressing]);
  assert.equal(arabic[0]?.passage.id, "wound-dressing-verified");
  assert.equal(tunisian[0]?.passage.id, "wound-dressing-verified");
});

const tayammumRules: SearchablePassage = {
  id: "tayammum-rules-verified",
  text: "أحكام التيمم فقد الماء والمرض والخوف ووقت الصلاة ونية استباحة الصلاة ومسح الوجه والكفين ومبطلات التيمم",
  reviewStatus: "verified",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "التيمم"],
  keywords: ["تيمم", "صعيد", "تراب", "فقد الماء", "مرض", "نية", "مسح", "وجود الماء"]
};

test("retrieves verified tayammum rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("متى يجوز التيمم وما شروطه؟", [tayammumRules]);
  const tunisian = retrieveArabicPassages("وقتاش نجم نتيمم وكيفاش؟", [tayammumRules]);
  assert.equal(arabic[0]?.passage.id, "tayammum-rules-verified");
  assert.equal(tunisian[0]?.passage.id, "tayammum-rules-verified");
});

const woundDressing: SearchablePassage = {
  id: "wound-dressing-verified",
  text: "المسح على الجرح والجبيرة والعصابة عند الخوف من الضرر وغسل الصحيح أو التيمم",
  reviewStatus: "verified",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "المسح على الجرح", "الجبيرة", "العصابة"],
  keywords: ["جرح", "جبيرة", "عصابة", "ضماد", "مرض", "ضرر", "تيمم"]
};

test("retrieves verified wound-dressing rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("كيف يمسح على الجبيرة والجرح؟", [woundDressing]);
  const tunisian = retrieveArabicPassages("كان عندي جرح ومربوط، نغسلو والا نمسح عليه؟", [woundDressing]);
  assert.equal(arabic[0]?.passage.id, "wound-dressing-verified");
  assert.equal(tunisian[0]?.passage.id, "wound-dressing-verified");
});

const menstruationRules: SearchablePassage = {
  id: "menstruation-rules-verified",
  text: "أحكام الحيض والنفاس والاستحاضة والصفرة والكدرة والجفوف والقصة البيضاء",
  reviewStatus: "verified",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الحيض", "النفاس", "الاستحاضة"],
  keywords: ["حيض", "نفاس", "استحاضة", "صفرة", "كدرة", "جفوف", "قصة"]
};

test("retrieves verified menstruation and nifas rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما الفرق بين الحيض والاستحاضة والنفاس؟", [menstruationRules]);
  const tunisian = retrieveArabicPassages("كيفاش نعرف اللي الطهر صار من الحيض؟", [menstruationRules]);
  assert.equal(arabic[0]?.passage.id, "menstruation-rules-verified");
  assert.equal(tunisian[0]?.passage.id, "menstruation-rules-verified");
});

const menstruationRules: SearchablePassage = {
  id: "menstruation-rules-verified",
  text: "الحيض والنفاس والاستحاضة وعلامة الطهر والجفوف والقصة البيضاء وأحكام الدم المتقطع",
  reviewStatus: "verified",
  source: { work: "مختصر خليل", author: "خليل بن إسحاق الجندي" },
  topics: ["الطهارة", "الحيض", "النفاس", "الاستحاضة"],
  keywords: ["حيض", "نفاس", "استحاضة", "طهر", "جفوف", "قصة", "دم", "عادة"]
};

test("retrieves verified menstruation and postpartum rules from Arabic and Tunisian questions", () => {
  const arabic = retrieveArabicPassages("ما علامة الطهر من الحيض وما أحكام النفاس؟", [menstruationRules]);
  const tunisian = retrieveArabicPassages("كيفاش نعرف اللي طهرت من الحيض وشنوة حكم النفاس؟", [menstruationRules]);
  assert.equal(arabic[0]?.passage.id, "menstruation-rules-verified");
  assert.equal(tunisian[0]?.passage.id, "menstruation-rules-verified");
});
