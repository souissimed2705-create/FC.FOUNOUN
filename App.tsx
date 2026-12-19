import React, { useState } from 'react';
import { BookOpen, Droplets, HandHeart, Moon, Sparkles, Volume2, Heart, ChevronLeft, GraduationCap, ShieldCheck, WifiOff } from 'lucide-react';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { PWAInstallBadge } from './components/PWAInstallBadge';

const worshipLessons = [
  { id: 'ghusl', title: 'الغُسل', subtitle: 'تعلّم الطهارة خطوة بخطوة', icon: Droplets, color: 'from-cyan-500 to-teal-500', status: 'البداية' },
  { id: 'wudu', title: 'الوضوء', subtitle: 'فرائضه وسننه، والتيمم في درس مستقل', icon: Sparkles, color: 'from-emerald-500 to-green-600', status: 'متاح' },
  { id: 'tayammum', title: 'التيمّم', subtitle: 'متى ننتقل إلى الطهارة بالصعيد؟', icon: Droplets, color: 'from-amber-400 to-yellow-600', status: 'متاح' },
  { id: 'prayer', title: 'الصلاة', subtitle: 'أصل الصلاة وأركانها في المذهب المالكي', icon: BookOpen, color: 'from-amber-400 to-orange-500', status: 'درس تمهيدي' },
  { id: 'fasting', title: 'الصيام', subtitle: 'أحكام الصيام في الحياة اليومية', icon: Moon, color: 'from-indigo-500 to-violet-600', status: 'متاح' },
  { id: 'zakat', title: 'الزكاة', subtitle: 'من تجب عليه وكيف تؤدّى', icon: HandHeart, color: 'from-sky-500 to-blue-600', status: 'متاح' },
  { id: 'hajj', title: 'الحج والعمرة', subtitle: 'المناسك خطوة بخطوة', icon: GraduationCap, color: 'from-teal-500 to-cyan-600', status: 'متاح' },
];

const transactionLessons = [
  { id: 'sale', title: 'البيع والشراء', subtitle: 'البيع الصحيح والبيوع الممنوعة', icon: HandHeart, color: 'from-emerald-500 to-green-600', status: 'متاح' },
  { id: 'debt', title: 'الديون والقروض', subtitle: 'الحقوق والوفاء وأحكام القرض', icon: BookOpen, color: 'from-sky-500 to-blue-600', status: 'متاح' },
  { id: 'work', title: 'العمل والإجارة', subtitle: 'الأجير والأجر والعقود', icon: ShieldCheck, color: 'from-amber-400 to-orange-500', status: 'متاح' },
  { id: 'partnership', title: 'الشراكة والتجارة', subtitle: 'أحكام التعامل بين الشركاء', icon: Sparkles, color: 'from-cyan-500 to-teal-500', status: 'متاح' },
  { id: 'family', title: 'الزواج والأسرة', subtitle: 'الحقوق والواجبات الأسرية', icon: Heart, color: 'from-rose-400 to-pink-600', status: 'لاحقاً' },
  { id: 'inheritance', title: 'الميراث والوصايا', subtitle: 'أحكام الحقوق بعد الوفاة', icon: GraduationCap, color: 'from-indigo-500 to-violet-600', status: 'لاحقاً' },
];

const mannersLessons = [
  { id: 'manners', title: 'الأخلاق والآداب', subtitle: 'أخلاق المسلم في البيت والعمل', icon: Heart, color: 'from-rose-400 to-pink-600', status: 'لاحقاً' },
];

const practicalTransactionTopics: Record<string, Record<string, { title: string; paragraphs: string[]; source: string }>> = {
  sale: {
    meaning: { title: 'ما البيع الصحيح؟', paragraphs: ['البيع مبادلة مال بمال على وجه التراضي. يبيع صاحب السلعة شيئاً يملكه أو يملك حق بيعه، ويأخذ ثمناً معلوماً. البيع مباح في أصله، لكنه لا يكون صحيحاً إلا إذا خلا من الربا والغش والجهالة المؤثرة والظلم.', 'مثال: تشتري حذاءً محدد النوع والمقاس بسعر معلوم، ويوافق البائع والمشتري على الثمن وطريقة الدفع. هذا أصل بيع واضح إذا توفرت بقية الشروط.', 'قال تعالى: ﴿وَأَحَلَّ اللَّهُ الْبَيْعَ وَحَرَّمَ الرِّبَا﴾ [البقرة: ٢٧٥]. وقال النبي ﷺ: «فإن صدقا وبيّنا بورك لهما في بيعهما، وإن كذبا وكتما محقت بركة بيعهما»؛ عن حكيم بن حزام، البخاري (2079) ومسلم (1532).'], source: 'مختصر خليل، باب البيع؛ الموطأ، كتاب البيوع؛ منح الجليل، أبواب البيع.' },
    water: { title: 'شروط البيع الصحيح', paragraphs: ['يشترط رضا الطرفين، وأن يكون كل منهما أهلاً للتصرف، وأن تكون السلعة مباحة معلومة ويمكن تسليمها، وأن يكون الثمن معلوماً. هذه الشروط تمنع النزاع والغش.', 'مثال: لا يصح أن تبيع جهازاً مجهول الحال ثم ترفض بيان هل هو جديد أم مستعمل، أو تخفي عطلاً مؤثراً. يجب وصف السلعة بما يرفع الجهالة.', 'في البيع بالتقسيط يجب أن يتفق الطرفان عند العقد على ثمن نهائي واحد وأجل معلوم. لا تترك العقد متردداً بين سعر نقدي وسعر مؤجل بعد إتمامه.'], source: 'مختصر خليل، باب البيع وشروط الصحة واللزوم؛ منح الجليل، شرح شروط العاقد والمبيع والثمن.' },
    method: { title: 'كيف تبيع وتشتري؟', paragraphs: ['أولاً: افحص السلعة أو اطلب وصفاً دقيقاً لنوعها ومقدارها ومقاسها وحالتها وعيوبها. ثانياً: اتفق على ثمن واحد وطريقة دفع واضحة، نقداً أو مؤجلاً أو أقساطاً.', 'ثالثاً: اذكر العيوب المؤثرة ولا تخدع المشتري. رابعاً: وثّق البيع المؤجل أو الكبير بكتابة السلعة والثمن والأجل والأقساط وشروط التسليم. خامساً: سلّم المبيع على الوصف المتفق وأدِّ الثمن في موعده.', 'مثال: عند بيع سيارة مستعملة، اذكر الحوادث والأعطال المعروفة، واكتب الثمن النهائي وتاريخ التسليم وطريقة الدفع.'], source: 'الموطأ، كتاب البيوع؛ مختصر خليل، باب البيع والعيوب والخيار.' },
    duties: { title: 'الربا والغرر والبيوع الممنوعة', paragraphs: ['الربا في أشهر صوره زيادة مشروطة على القرض مقابل الزمن. مثال: أقرضك 1000 دينار بشرط أن ترد 1100 بعد شهر؛ فالزيادة المشروطة ربا. أما بيع سلعة بثمن مؤجل معلوم من البداية فله حكم البيع وشروطه، ولا يصبح قرضاً لمجرد تأجيل الثمن.', 'الغرر هو الجهالة والخطر المؤثران في العقد. مثال: تبيع شيئاً لا تملكه ولا تقدر على تسليمه، أو تترك السلعة والثمن مجهولين بما يفتح باب النزاع.', 'للذهب والفضة والصرف وبعض المطعومات الربوية شروط خاصة في التقابض والتماثل عند اتحاد الجنس. فلا تطبق قاعدة البيع العامة على مبادلة الذهب أو العملات دون معرفة أحكام الصرف.'], source: 'البقرة (275-279)؛ مختصر خليل، أبواب البيع والصرف؛ الموطأ، كتاب البيوع، أبواب الربا والغرر.' },
    sunnah: { title: 'آداب التاجر والمشتري', paragraphs: ['الصدق في وصف السلعة، وبيان العيب، والوفاء بالاتفاق، والرفق في المساومة، وعدم استغلال حاجة الناس. السماحة لا تعني التنازل عن الحقوق، بل حسن المعاملة من غير ظلم.', 'قال رسول الله ﷺ: «رحم الله رجلاً سمحاً إذا باع، وإذا اشترى، وإذا اقتضى». عن جابر بن عبد الله رضي الله عنه، صحيح البخاري (2076).', 'مثال: إذا اكتشفت بعد الاتفاق عيباً مؤثراً لم يكن ظاهراً، فلا تخفِه، بل أخبر المشتري واتفقا على حل عادل.'], source: 'صحيح البخاري، كتاب البيوع؛ الموطأ، كتاب البيوع؛ مختصر خليل، باب البيع.' },
    mistakes: { title: 'أخطاء شائعة في البيع والشراء', paragraphs: ['إخفاء العيب غش، وقد يثبت للمشتري خيار العيب بحسب شروط المذهب. اذكر العيب قبل الاتفاق.', 'ترك الثمن أو الأجل معلقاً يسبب النزاع؛ اتفق على سعر نهائي واحد وموعد واضح قبل العقد.', 'لا تخلط بين ربح البيع وزيادة القرض: الزيادة المشروطة على القرض بسبب الأجل ربا، أما البيع المؤجل الصحيح فله شروطه.', 'لا تأخذ ثمن سلعة على أنها ملكك ثم تعجز عن تسليمها. العقود المستثناة مثل السلم لها شروط دقيقة ولا تصحح كل بيع مجهول.'], source: 'مختصر خليل، باب البيع والعيوب؛ الموطأ، كتاب البيوع؛ البخاري (2079) ومسلم (1532).' }
  },
  debt: {
    meaning: { title: 'ما القرض وما الدَّين؟', paragraphs: ['القرض أن تعطي شخصاً مالاً لينتفع به ثم يرد مثله من غير زيادة مشروطة. أما الدَّين فهو حق مالي ثابت في الذمة، وقد ينشأ من قرض أو بيع مؤجل أو أجرة لم تدفع.', 'مثال: إذا أعطاك صديقك 500 دينار لترد مثلها بعد شهر فهذا قرض ودين. وإذا اشتريت منه جهازاً بثمن مؤجل فهذا دين ناشئ عن بيع، وليس قرضاً نقدياً.', 'قال تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا تَدَايَنْتُمْ بِدَيْنٍ إِلَىٰ أَجَلٍ مُسَمًّى فَاكْتُبُوهُ﴾ [البقرة: ٢٨٢].'], source: 'مختصر خليل، أبواب القرض والسلف والبيع؛ الموطأ، كتاب البيوع.' },
    water: { title: 'أحكام الدَّين وحفظ الحقوق', paragraphs: ['حدد مقدار الدين وسببه وموعد الوفاء. الكتابة والإشهاد تحفظ حق الدائن والمدين وتمنع النزاع، خاصة إذا كان المبلغ كبيراً أو الأجل طويلاً.', 'قد يوثق الدين بكفيل أو رهن مشروع. الرهن هو جعل مال وثيقة بالدين، وله شروطه؛ ولا يجوز للمرتهن أن ينتفع بالرهن على وجه يجر منفعة محرمة بسبب القرض.', 'إذا ثبت إعسار المدين وعجزه، وجب إنظاره. أما القادر الذي يماطل في أداء حق الناس فحكمه مختلف.'], source: 'البقرة (280-283)؛ مختصر خليل، أبواب الديون والرهن والقرض؛ الموطأ، كتاب البيوع.' },
    method: { title: 'كيف تقترض وتوفي الدَّين؟', paragraphs: ['قبل الاقتراض قدّر حاجتك وقدرتك على السداد، ولا تدخل في دين لا تعرف كيف ستوفيه. إذا كان العقد قرضاً نقدياً، فلا تشترط زيادة بسبب الأجل.', 'اكتب المبلغ وتاريخ التسليم والأجل وطريقة الوفاء، واحتفظ بإثبات الدفع. عند حلول الأجل أدِّ الدين إذا كنت قادراً، وإذا طرأ عجز حقيقي فأخبر الدائن واطلب مهلة واضحة.', 'بعد السداد خذ مخالصة أو إيصالاً يثبت الوفاء. هذا يحفظ حق الطرفين ويمنع المطالبة بالدين مرة أخرى.'], source: 'البقرة (282)؛ مختصر خليل، أبواب القرض والدين؛ الموطأ، كتاب البيوع.' },
    duties: { title: 'الربا في القروض والديون', paragraphs: ['إذا أقرض شخص مالاً واشترط أن يرد المقترض أكثر منه بسبب الزمن، فالزيادة المشروطة ربا. مثال: قرض 1000 بشرط رد 1100 بعد شهر.', 'إذا حل أجل الدين ثم اشترط الدائن زيادة مقابل تمديد الأجل، فهذه زيادة ربوية. لا يجوز تحويل عجز المدين إلى مصدر ربح للدائن.', 'البيع المؤجل ليس هو القرض: إذا باع التاجر سلعة بثمن نهائي معلوم استقر عند العقد، فهذه معاملة بيع لها شروطها. أما العقد الذي حقيقته قرض بزيادة فلا يصير حلالاً بتغيير اسمه.', 'لا يكفي اسم «تمويل» أو «مرابحة» للحكم على عقد مصرفي؛ يجب فحص ملكية السلعة، والثمن، والرسوم، وغرامة التأخير، ومن يتحمل تبعة التلف.'], source: 'البقرة (275-279)؛ مختصر خليل، أبواب الربا والقرض والبيع؛ الموطأ، كتاب البيوع.' },
    sunnah: { title: 'أدب الدائن والمدين', paragraphs: ['القادر على السداد لا يجوز له تأخير حق الناس بلا عذر. قال النبي ﷺ: «مطل الغني ظلم». عن أبي هريرة رضي الله عنه، صحيح البخاري (2400) وصحيح مسلم (1564).', 'من ثبت عجزه عن السداد يُمهل ولا يزاد عليه الدين بسبب التأخير. قال تعالى: ﴿وَإِنْ كَانَ ذُو عُسْرَةٍ فَنَظِرَةٌ إِلَىٰ مَيْسَرَةٍ﴾ [البقرة: ٢٨٠].', 'يجوز للمدين بعد الوفاء أن يحسن القضاء من غير شرط سابق ولا عرف ملزم يجر نفعاً للدائن. لا تخلط بين هبة تطوعية بعد السداد وبين زيادة مشروطة في أصل القرض.'], source: 'البقرة (280)؛ البخاري (2400) ومسلم (1564)؛ مختصر خليل، باب القرض.' },
    mistakes: { title: 'أخطاء شائعة في الديون والقروض', paragraphs: ['الاتفاق الشفهي دون توثيق قد يسبب خلافاً في المبلغ أو الأجل؛ اكتب الدين واحتفظ بإثبات السداد.', 'اشتراط هدية أو منفعة للدائن بسبب القرض لا يصير مباحاً بمجرد تغيير الاسم إذا كانت شرطاً أو عرفاً ملزماً.', 'مماطلة القادر ظلم، أما المعسر حقيقة فيُنظر إلى ميسرته ولا تفرض عليه زيادة بسبب التأخير.', 'لا تحكم على عقد تمويل من اسمه؛ افحص حقيقته وشروطه كاملة، واعرض العقد على مختص مالكي قبل التوقيع.'], source: 'البقرة (280-282)؛ مختصر خليل، أبواب القرض والديون والربا؛ الموطأ، كتاب البيوع.' }
  }
};

const workPartnershipTopics: Record<string, Record<string, {title:string; paragraphs:string[]; source:string}>> = {
work:{
meaning:{title:'ما الإجارة والعمل؟',paragraphs:['الإجارة عقد على منفعة مباحة معلومة في مقابل عوض معلوم. ومن أمثلتها أن يعمل شخص مدة محددة مقابل أجر معلوم، أو يستأجر صاحب ورشة عاملاً لمهمة معروفة.','العامل يؤدي عملاً متفقاً عليه، وصاحب العمل يلتزم بالأجر. لا يجوز أن تبقى المهمة أو الأجرة مجهولة بما يسبب النزاع.','قال تعالى: ﴿يَا أَبَتِ اسْتَأْجِرْهُ إِنَّ خَيْرَ مَنِ اسْتَأْجَرْتَ الْقَوِيُّ الْأَمِينُ﴾ [القصص: ٢٦].'],source:'مختصر خليل، كتاب الإجارة؛ شروح خليل في باب الإجارة.'},
water:{title:'شروط عقد العمل',paragraphs:['حدد العمل المطلوب ومكانه ومدته أو مقدار الإنجاز، ويجب أن تكون المنفعة مباحة ومعلومة.','يجب أن تكون الأجرة معلومة، وأن يعرف الطرفان موعد الدفع وطريقته. مثال: أجر يومي معلوم وساعات عمل ومهمة واضحة.','لا تترك الأجر لعبارة مبهمة مثل: نعطيك ما نراه مناسباً بعد انتهاء العمل.'],source:'مختصر خليل، باب الإجارة؛ منح الجليل، شروط الإجارة والأجرة.'},
method:{title:'كيف تتعاقد وتعمل؟',paragraphs:['اكتب المهمة والمدة والأجر وموعد الدفع قبل البدء، واتفقا على الساعات الإضافية والإجازات إن وجدت.','يلتزم العامل بالعمل المتفق عليه ويحافظ على الأدوات، ويلتزم صاحب العمل بتوفير ما تعهد به وعدم تغيير الأجر من طرف واحد.','عند انتهاء العمل يراجع الطرفان ما أُنجز، ويؤدى الأجر في موعده، ويوثق أي تعديل باتفاق واضح.'],source:'مختصر خليل، كتاب الإجارة؛ المائدة (1) في الوفاء بالعقود.'},
duties:{title:'حقوق العامل وصاحب العمل',paragraphs:['من حق العامل معرفة أجره وقبضه في وقته، ومن حق صاحب العمل أن يؤدي العامل العمل المتفق عليه بأمانة.','لا يجوز للعامل إتلاف الأدوات أو إضاعة الوقت عمداً، ولا يجوز لصاحب العمل حبس الأجر بعد استحقاقه أو إنقاصه بلا حق.','إذا وقع نزاع تراجع شروط العقد والعرف والبينات، ولا يحكم لأحد بمجرد دعواه.'],source:'النساء (58)؛ المائدة (1)؛ مختصر خليل، كتاب الإجارة.'},
sunnah:{title:'أخلاق العمل',paragraphs:['الإتقان والأمانة والوفاء من أخلاق المسلم في عمله. لا يغش العامل في حضوره ولا يخدع صاحب العمل في وصف المهمة أو الأجر.','في الحديث القدسي ذكر النبي ﷺ أن الله خصم يوم القيامة لمن استأجر أجيراً فاستوفى منه ولم يعطه أجره؛ عن أبي هريرة رضي الله عنه، صحيح البخاري (2270).','مثال: إذا أنجز العامل عمله كما اتفق، فلا يؤخر صاحب العمل أجره بحجة انتظار زبون آخر.'],source:'صحيح البخاري (2270)، كتاب الإجارة؛ مختصر خليل، كتاب الإجارة.'},
mistakes:{title:'أخطاء شائعة في العمل',paragraphs:['بدء العمل دون تحديد الأجر أو المهمة يفتح باب الخصام؛ اتفقا على التفاصيل قبل البدء.','تأخير الأجر بعد استحقاقه ظلم، وادعاء العامل إنجاز عمل لم يؤده خيانة.','تحميل العامل ساعات إضافية دون اتفاق واضح قد يسبب نزاعاً؛ اتفقا على المقابل قبل التنفيذ.','استخدام أدوات صاحب العمل لأغراض شخصية دون إذن ليس من الأمانة.'],source:'البخاري (2270)؛ مختصر خليل، كتاب الإجارة.'}
},
partnership:{
meaning:{title:'ما الشركة والشراكة؟',paragraphs:['الشركة مشاركة بين اثنين أو أكثر في مال أو عمل أو استحقاق ربح وفق عقد معلوم. وقد يساهم أحدهما بالمال والآخر بالعمل في صورة يجيزها الفقه.','الشراكة عقد تترتب عليه حقوق في المال والإدارة والربح والخسارة؛ لذلك يجب أن يعرف كل شريك ما له وما عليه.','قال تعالى: ﴿وَإِنَّ كَثِيرًا مِنَ الْخُلَطَاءِ لَيَبْغِي بَعْضُهُمْ عَلَىٰ بَعْضٍ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ﴾ [ص: ٢٤].'],source:'مختصر خليل، كتاب الشركة؛ شروح خليل في الشركة والقراض.'},
water:{title:'شروط الشراكة',paragraphs:['حدد رأس مال كل شريك، وما يقدمه من عمل أو خبرة، ومن يتولى الإدارة وصلاحياته.','يجب أن تكون طريقة توزيع الربح معلومة، وأن تكون الخسارة على الوجه الذي يقرره نوع الشركة وأحكام المذهب.','لا يجوز أن يستعمل شريك مال الشركة لنفسه دون إذن أو يخفي الإيرادات والمصروفات عن شريكه.'],source:'مختصر خليل، كتاب الشركة؛ منح الجليل، مسائل الشركة والقراض.'},
method:{title:'كيف تنشئ شراكة واضحة؟',paragraphs:['اكتب أسماء الشركاء ونوع النشاط ومقدار رأس مال كل واحد، وهل المساهمة نقدية أم عينية أم عملاً.','اتفقوا على المدير وصلاحيات الشراء والبيع والتوقيع، وكيف تسجل الإيرادات والمصروفات ومتى توزع الأرباح.','حددوا طريقة إنهاء الشراكة أو خروج أحد الشركاء، وكيف تقوّم الموجودات وتسدد الالتزامات.'],source:'مختصر خليل، كتاب الشركة؛ شروح المذهب في الشركة والقراض.'},
duties:{title:'الأمانة والمحاسبة',paragraphs:['كل شريك أمين على المال المشترك في حدود ما أذن له به العقد. لا يخفي صفقة ولا يأخذ من الصندوق لنفسه دون إذن.','سجلوا المبيعات والمشتريات والديون والمخزون والمصاريف، وأطلعوا كل شريك على الحسابات المتفق عليها.','لا يضمن الشريك العامل رأس المال لمجرد خسارة التجارة، إلا إذا تعدى أو فرط أو خالف شروط الأمانة.'],source:'مختصر خليل، كتاب الشركة والقراض؛ شروح خليل في يد الأمين والتعدي.'},
sunnah:{title:'أخلاق الشريك',paragraphs:['الشراكة تحتاج إلى الصدق والنصيحة والوضوح؛ فلا يستغل أحد الشركاء ثقة الآخر أو يخفي عنه الأرباح والديون.','قال تعالى: ﴿إِنَّ اللَّهَ يَأْمُرُكُمْ أَنْ تُؤَدُّوا الْأَمَانَاتِ إِلَىٰ أَهْلِهَا﴾ [النساء: ٥٨]. والمال المشترك أمانة.','إذا اختلف الشركاء يرجعون إلى العقد والحسابات والصلح العادل، ولا يلجؤون إلى الكذب أو قطع الحقوق.'],source:'النساء (58)؛ ص (24)؛ مختصر خليل، كتاب الشركة.'},
mistakes:{title:'أخطاء شائعة في الشراكة',paragraphs:['الخلط بين المال الشخصي ومال الشركة دون تسجيل يضيع الحقوق؛ اجعلوا حسابات المشروع واضحة ومستقلة.','عدم كتابة نسبة الربح وطريقة توزيع الخسارة يسبب نزاعاً؛ اتفقوا عليها قبل بدء النشاط.','ضمان ربح ثابت لشريك مع عدم تحمله أي مخاطرة قد يغير حقيقة العقد؛ اعرضوا الشروط على فقيه مالكي قبل اعتمادها.','سحب مال الشركة دون علم الشركاء تعدٍّ على الأمانة.'],source:'مختصر خليل، كتاب الشركة والقراض؛ منح الجليل، أبواب الشركة.'}
}
};

export default function App() {
  const isOnline = useOnlineStatus();
  const [selected, setSelected] = useState<string | null>(null);
  const [ghuslAnswer, setGhuslAnswer] = useState<string | null>(null);
  const [ghuslChecked, setGhuslChecked] = useState(false);
  const [wuduAnswer, setWuduAnswer] = useState<string | null>(null);
  const [wuduChecked, setWuduChecked] = useState(false);
  const [lessonTopic, setLessonTopic] = useState<string | null>(null);
  const current = [...worshipLessons, ...transactionLessons, ...mannersLessons].find((lesson) => lesson.id === selected);

  return (
    <div className="min-h-screen bg-[#F5FAF7] text-[#18372D]" dir="rtl">
      {!isOnline && (
        <div className="bg-[#E4F3EC] px-4 py-2 text-center text-xs font-semibold text-[#246B4E] flex items-center justify-center gap-2">
          <WifiOff className="h-4 w-4" /> أنت الآن في وضع عدم الاتصال
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-emerald-900/5 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="شعار زاد" className="h-11 w-11 rounded-2xl shadow-sm" />
            <div>
              <div className="text-xl font-black tracking-tight text-[#176747]">زاد</div>
              <div className="text-[11px] font-semibold text-[#729084]">تعلّم دينك ببساطة</div>
            </div>
          </div>
          <PWAInstallBadge />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#126B4B] via-[#16845B] to-[#27A17A] px-5 py-7 text-white shadow-[0_18px_45px_-24px_rgba(18,107,75,.65)] sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full border-[28px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-[#B8E9D0]/10 blur-2xl" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-50">
              <GraduationCap className="h-4 w-4" /> تعلّم عملي على المذهب المالكي
            </span>
            <h1 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">تعلّم كيف تعمل…<br />خطوة بخطوة.</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-emerald-50/90 sm:text-base">
              دروس سهلة بالصوت والصورة، تقرّب إليك أحكام دينك وتساعدك على تطبيقها في حياتك اليومية.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={() => setSelected('ghusl')} className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#126B4B] shadow-lg transition hover:-translate-y-0.5">
                ابدأ التعلّم <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85"><Volume2 className="h-4 w-4" /> شرح صوتي ورسوم توضيحية</span>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-[#DCECE1] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#16845B]" />
            <h2 className="text-lg font-black text-[#20583F]">من أين نتعلّم ديننا؟</h2>
          </div>
          <p className="mt-2 text-sm leading-7 text-[#668073]">الأصل في كل درس أن نبدأ بالدليل من القرآن الكريم أو السنة النبوية، ثم نبيّن هدي رسول الله ﷺ في أفعاله وأخلاقه ومعاملاته، ونشرح الحكم على المذهب المالكي.</p>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#F1F8F3] p-3">
              <strong className="text-sm text-[#20583F]">١. القرآن الكريم</strong>
              <p className="mt-1 text-xs leading-6 text-[#668073]">الآيات ذات الصلة، مع ذكر السورة ورقم الآية وشرح معناها.</p>
            </div>
            <div className="rounded-2xl bg-[#F1F8F3] p-3">
              <strong className="text-sm text-[#20583F]">٢. السنة النبوية</strong>
              <p className="mt-1 text-xs leading-6 text-[#668073]">الأحاديث المقبولة مع التخريج وبيان درجتها، دون نسبة حديث غير ثابت إلى النبي ﷺ.</p>
            </div>
            <div className="rounded-2xl bg-[#F1F8F3] p-3">
              <strong className="text-sm text-[#20583F]">٣. هدي الرسول ﷺ</strong>
              <p className="mt-1 text-xs leading-6 text-[#668073]">مواقفه وأعماله وأخلاقه ومعاملاته الثابتة، لتكون قدوة عملية في الحياة.</p>
            </div>
            <div className="rounded-2xl bg-[#F1F8F3] p-3">
              <strong className="text-sm text-[#20583F]">٤. الفقه المالكي</strong>
              <p className="mt-1 text-xs leading-6 text-[#668073]">بيان الحكم المعتمد ومصدره، مع التفريق بين الفرض والسنة والمندوب والخلاف المعتبر.</p>
            </div>
          </div>
          <p className="mt-3 text-xs font-semibold leading-6 text-[#47745B]">الغاية: نفهم الدليل، ونتعلّم كيف طبّقه رسول الله ﷺ، ثم نعرف كيف نعمل به في واقعنا.</p>
        </section>

        <section className="mt-8 space-y-8">
          <div>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#2B9A70]">الجانب التعبّدي</p>
                <h2 className="mt-1 text-xl font-black text-[#18372D] sm:text-2xl">قسم العبادات</h2>
                <p className="mt-1 text-xs leading-6 text-[#789084]">تعلّم ما تصحّ به عبادتك، خطوة بخطوة.</p>
              </div>
              <span className="rounded-full bg-[#E5F3EB] px-3 py-1.5 text-[11px] font-bold text-[#287653]">فقه العبادات</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {worshipLessons.map((lesson) => {
                const Icon = lesson.icon;
                return (
                  <button key={lesson.id} onClick={() => setSelected(lesson.id)} className="group flex min-h-[116px] items-center gap-4 rounded-3xl border border-[#E4EEE7] bg-white p-4 text-right shadow-[0_5px_18px_-15px_rgba(20,70,48,.3)] transition duration-200 hover:-translate-y-1 hover:border-[#B8DDC7] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400">
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${lesson.color} text-white shadow-md`}><Icon className="h-7 w-7" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-base font-extrabold text-[#204536]">{lesson.title}</span>
                        <span className="rounded-full bg-[#F0F7F2] px-2 py-1 text-[10px] font-bold text-[#52836A]">{lesson.status}</span>
                      </span>
                      <span className="mt-1 block text-xs leading-6 text-[#789084]">{lesson.subtitle}</span>
                    </span>
                    <ChevronLeft className="h-4 w-4 shrink-0 text-[#A5BBAE] transition group-hover:-translate-x-1 group-hover:text-[#16845B]" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#2B9A70]">الجانب اليومي</p>
                <h2 className="mt-1 text-xl font-black text-[#18372D] sm:text-2xl">قسم المعاملات</h2>
                <p className="mt-1 text-xs leading-6 text-[#789084]">تعلّم أحكام البيع والعمل والحقوق والأسرة.</p>
              </div>
              <span className="rounded-full bg-[#E5F3EB] px-3 py-1.5 text-[11px] font-bold text-[#287653]">فقه المعاملات</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {transactionLessons.map((lesson) => {
                const Icon = lesson.icon;
                return (
                  <button key={lesson.id} onClick={() => setSelected(lesson.id)} className="group flex min-h-[116px] items-center gap-4 rounded-3xl border border-[#E4EEE7] bg-white p-4 text-right shadow-[0_5px_18px_-15px_rgba(20,70,48,.3)] transition duration-200 hover:-translate-y-1 hover:border-[#B8DDC7] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400">
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${lesson.color} text-white shadow-md`}><Icon className="h-7 w-7" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-base font-extrabold text-[#204536]">{lesson.title}</span>
                        <span className="rounded-full bg-[#F0F7F2] px-2 py-1 text-[10px] font-bold text-[#52836A]">{lesson.status}</span>
                      </span>
                      <span className="mt-1 block text-xs leading-6 text-[#789084]">{lesson.subtitle}</span>
                    </span>
                    <ChevronLeft className="h-4 w-4 shrink-0 text-[#A5BBAE] transition group-hover:-translate-x-1 group-hover:text-[#16845B]" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-4">
              <p className="text-xs font-bold tracking-wide text-[#2B9A70]">تزكية النفس</p>
              <h2 className="mt-1 text-xl font-black text-[#18372D] sm:text-2xl">قسم الأخلاق والآداب</h2>
              <p className="mt-1 text-xs leading-6 text-[#789084]">حسن الخلق والحقوق والآداب اليومية.</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mannersLessons.map((lesson) => {
                const Icon = lesson.icon;
                return (
                  <button key={lesson.id} onClick={() => setSelected(lesson.id)} className="group flex min-h-[116px] items-center gap-4 rounded-3xl border border-[#E4EEE7] bg-white p-4 text-right shadow-[0_5px_18px_-15px_rgba(20,70,48,.3)] transition duration-200 hover:-translate-y-1 hover:border-[#B8DDC7] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400">
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${lesson.color} text-white shadow-md`}><Icon className="h-7 w-7" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-base font-extrabold text-[#204536]">{lesson.title}</span>
                        <span className="rounded-full bg-[#F0F7F2] px-2 py-1 text-[10px] font-bold text-[#52836A]">{lesson.status}</span>
                      </span>
                      <span className="mt-1 block text-xs leading-6 text-[#789084]">{lesson.subtitle}</span>
                    </span>
                    <ChevronLeft className="h-4 w-4 shrink-0 text-[#A5BBAE] transition group-hover:-translate-x-1 group-hover:text-[#16845B]" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {current && (
          <section className="fixed inset-0 z-50 overflow-y-auto bg-[#F5FAF7]" dir="rtl">
            <header className="sticky top-0 z-10 border-b border-[#DCECE1] bg-white/95 px-4 py-3 backdrop-blur">
              <div className="mx-auto flex max-w-3xl items-center justify-between">
                <button onClick={() => { setSelected(null); setLessonTopic(null); }} className="rounded-xl bg-[#EAF5EE] px-3 py-2 text-sm font-bold text-[#176747]">رجوع إلى الصفحة الرئيسية</button>
                <span className="text-xs font-bold text-[#729084]">زاد · تعلّم خطوة بخطوة</span>
              </div>
            </header>
            <div className="mx-auto max-w-3xl px-4 pb-12 pt-6">
              <div className="rounded-[1.8rem] bg-gradient-to-br from-[#126B4B] to-[#27A17A] p-6 text-white shadow-lg">
                <p className="text-xs font-bold text-emerald-50/80">قسم العبادات</p>
                <h1 className="mt-2 text-3xl font-black">{current.title}</h1>
                <p className="mt-2 text-sm leading-7 text-emerald-50">{current.subtitle}</p>
              </div>
              {!lessonTopic ? (
                <div className="mt-5">
                  <h2 className="text-lg font-black text-[#20583F]">فهرس الدرس</h2>
                  <p className="mt-1 text-xs leading-6 text-[#789084]">اختر عنواناً ليفتح في صفحة شرح مستقلة، قصيرة وواضحة.</p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(current.id === 'ghusl' ? [
                      ['meaning','ما هو الغُسل؟','معناه ومتى يجب'],
                      ['water','الماء الذي نتطهّر به','ما يصح به الغسل'],
                      ['method','كيف يكون الغُسل؟','الصفة العملية خطوة بخطوة'],
                      ['duties','فرائض الغسل','ما لا يصح الغسل بدونه'],
                      ['sunnah','سنن الغسل وآدابه','من هدي النبي ﷺ'],
                      ['mistakes','تنبيهات وأخطاء شائعة','ما ينبغي الانتباه إليه'],
                    ] : current.id === 'wudu' ? [
                      ['meaning','ما هو الوضوء؟','معناه ومتى نحتاج إليه'],
                      ['water','الماء الذي نتوضأ به','الماء الطهور باختصار'],
                      ['method','كيف يكون الوضوء؟','الصفة العملية'],
                      ['duties','فرائض الوضوء','الفرائض السبعة'],
                      ['sunnah','سنن الوضوء وآدابه','من هدي النبي ﷺ'],
                      ['nullifiers','نواقض الوضوء','ما الذي يوجب إعادة الوضوء؟'],
                      ['mistakes','تنبيهات وأخطاء شائعة','ما ينبغي الانتباه إليه'],
                    ] : current.id === 'tayammum' ? [
                      ['meaning','ما هو التيمم؟','معناه ومتى يشرع'],
                      ['water','متى يجوز التيمم؟','فقد الماء أو العجز عن استعماله'],
                      ['method','كيف يكون التيمم؟','الصفة العملية'],
                      ['duties','فرائض التيمم','ما لا يصح بدونه'],
                      ['sunnah','سنن التيمم وآدابه','ما يندب فعله'],
                      ['mistakes','مبطلات وأخطاء شائعة','ما ينبغي الانتباه إليه'],
                    ] : current.id === 'fasting' ? [
                      ['meaning','ما هو الصيام؟','معناه وحكمه ومكانته'],
                      ['water','على من يجب الصيام؟','الشروط والأعذار والرخص'],
                      ['method','كيف تصوم؟','النية والسحور والإفطار'],
                      ['duties','ما الذي يفسد الصيام؟','المفطرات والقضاء والكفارة'],
                      ['sunnah','سنن الصيام وآدابه','هدي النبي ﷺ في رمضان'],
                      ['mistakes','أخطاء شائعة','مواقف يومية وتصحيحها'],
                    ] : current.id === 'zakat' ? [
                      ['meaning','ما هي الزكاة؟','معناها وحكمها ومقاصدها'],
                      ['water','متى تجب الزكاة؟','النصاب والحول وشروط الوجوب'],
                      ['method','كيف تحسب الزكاة؟','خطوات عملية وأمثلة'],
                      ['duties','الأموال التي تجب فيها','النقد والتجارة والزرع والأنعام'],
                      ['sunnah','مصارف الزكاة وآدابها','من يستحقها وكيف تؤدى'],
                      ['mistakes','أخطاء شائعة','الديون والذهب وتأخير الأداء'],
                    ] : current.id === 'hajj' ? [
                      ['meaning','ما الحج والعمرة؟','المعنى والحكم والفضل'],['water','من يجب عليه الحج؟','الاستطاعة وشروط الوجوب'],['method','كيف تؤدي المناسك؟','خطوات الحج والعمرة'],['duties','أركان الحج وواجباته','ما لا يتم النسك إلا به'],['sunnah','سنن الحج وآدابه','التلبية والذكر والرفق'],['mistakes','محظورات وأخطاء','ما ينبغي اجتنابه']
                    ] : current.id === 'sale' ? [
                      ['meaning','ما البيع الصحيح؟','المعنى والحكم'],['water','شروط البيع','السلعة والثمن والرضا'],['method','كيف تبيع وتشتري؟','خطوات عملية'],['duties','الربا والغرر','البيوع الممنوعة'],['sunnah','آداب التاجر','الصدق والبيان'],['mistakes','أخطاء شائعة','العيوب والتقسيط']
                    ] : current.id === 'debt' ? [
                      ['meaning','ما القرض والدين؟','الفرق بينهما'],['water','أحكام الدين','الكتابة والأجل'],['method','كيف تقترض وتوفي؟','حفظ الحقوق'],['duties','الربا في القروض','الزيادة والتأخير'],['sunnah','أدب الدائن والمدين','الوفاء والإنظار'],['mistakes','أخطاء شائعة','المماطلة والعقود']
                    ] : current.id === 'work' ? [
                      ['meaning','ما الإجارة والعمل؟','الأجير والأجر'],['water','شروط عقد العمل','المهمة والأجرة والمدة'],['method','كيف تتعاقد؟','خطوات تحفظ الحقوق'],['duties','حقوق العامل وصاحب العمل','الأمانة والوفاء'],['sunnah','أخلاق العمل','الإتقان والرفق'],['mistakes','أخطاء شائعة','تأخير الأجر والغش']
                    ] : current.id === 'partnership' ? [
                      ['meaning','ما الشركة؟','المشاركة في المال والعمل'],['water','شروط الشراكة','رأس المال والربح'],['method','كيف تنشئ شراكة؟','اتفاق واضح'],['duties','الأمانة والمحاسبة','حقوق الشريكين'],['sunnah','أخلاق الشريك','الصدق والنصيحة'],['mistakes','أخطاء شائعة','الخلط بين المالين']
                    ] : [
                      ['meaning','ما هي الصلاة؟','معناها ومكانتها'],
                      ['water','شروط الصلاة','ما يلزم قبل الدخول فيها'],
                      ['method','كيف نصلّي؟','الصفة العملية'],
                      ['duties','فرائض الصلاة','ما تصح به الصلاة'],
                      ['sunnah','سنن الصلاة وآدابها','من هدي النبي ﷺ'],
                      ['mistakes','تنبيهات وأخطاء شائعة','ما ينبغي الانتباه إليه'],
                    ]).map(([id,title,subtitle]) => (
                      <button key={id} onClick={() => setLessonTopic(id)} className="flex items-center gap-3 rounded-2xl border border-[#DCECE1] bg-white p-4 text-right shadow-sm hover:border-[#9BCFB0]">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#16845B]"><BookOpen className="h-5 w-5" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-[#20583F]">{title}</span><span className="mt-1 block text-xs text-[#789084]">{subtitle}</span></span>
                        <ChevronLeft className="h-4 w-4 text-[#8AA095]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <article className="mt-5 rounded-3xl border border-[#DCECE1] bg-white p-5 shadow-sm">
                  <button onClick={() => setLessonTopic(null)} className="mb-4 rounded-xl bg-[#EAF5EE] px-3 py-2 text-xs font-bold text-[#176747]">← العودة إلى فهرس الدرس</button>
                  {current.id === 'ghusl' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما هو الغُسل؟ ومتى نحتاج إليه؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الغُسل هو أن تعمّم جسمك كله بالماء بنية الطهارة من الحدث الأكبر. ومعنى «تعميم الجسم» أن يصل الماء إلى ظاهر البدن كله، لا أن تكتفي بغسل الرأس أو الاستحمام المعتاد. وقد يكون الإنسان نظيف الجسم، لكنه يحتاج إلى الغسل حتى تصحّ منه الصلاة إذا حصل سبب يوجب الغسل.</p>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><p className="font-bold leading-8 text-[#24563E]">قال الله تعالى: ﴿وَإِنْ كُنْتُمْ جُنُبًا فَاطَّهَّرُوا﴾ [المائدة: ٦].</p><p className="mt-2 text-sm leading-7 text-[#426B56]">أي إذا حصلت الجنابة، وجب على المسلم أن يتطهّر بالغسل قبل الصلاة وما تشترط له الطهارة.</p></div>
                    <h3 className="mt-4 font-extrabold text-[#20583F]">الأسباب التي توجب الغسل</h3>
                    <div className="mt-3 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h4 className="font-extrabold text-[#20583F]">١. الجماع</h4><p className="mt-1 text-sm leading-8 text-[#426B56]">إذا حصل إيلاج، أي دخول رأس الذكر في الفرج، وجب الغسل على الزوجين، ولو لم يحصل إنزال. لا يشترط أن يخرج المني حتى يجب الغسل في هذه الحالة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: حصل الجماع بين الزوجين ولم يحصل إنزال؛ يجب الغسل على كليهما.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h4 className="font-extrabold text-[#20583F]">٢. خروج المني</h4><p className="mt-1 text-sm leading-8 text-[#426B56]">إذا خرج المني، وهو السائل المعروف الذي يخرج عند ذروة الشهوة، وجب الغسل بشروطه. وقد يخرج في اليقظة أو أثناء النوم. أما مجرد المذي، وهو سائل رقيق يخرج عند الإثارة دون ذروة الشهوة، فلا يوجب الغسل؛ وإنما يُغسل موضعه ويُتوضأ منه.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: استيقظ شخص فوجد أثر المني، فيغتسل. أما إذا وجد بللاً لا يعرفه، فلا يحكم على نفسه بالجنابة بمجرد الشك.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h4 className="font-extrabold text-[#20583F]">٣. انتهاء الحيض</h4><p className="mt-1 text-sm leading-8 text-[#426B56]">إذا انتهى دم الحيض وتأكدت المرأة من الطهر، وجب عليها الغسل قبل الصلاة والصيام الذي يشترط له الطهر. لا تغتسل لمجرد خفّة الدم إذا لم يحصل الطهر.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: رأت المرأة علامة الطهر المعتادة عندها، فتغتسل ثم تعود إلى الصلاة.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h4 className="font-extrabold text-[#20583F]">٤. انتهاء النفاس</h4><p className="mt-1 text-sm leading-8 text-[#426B56]">إذا انقطع دم النفاس بعد الولادة وتحقّق الطهر، وجب الغسل. وإذا استمر الدم، فله أحكام ومدد وتفصيل في الفقه، فلا تُطبّق المرأة حكماً عاماً دون معرفة حالتها.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">أشياء لا توجب الغسل وحدها</h3><ul className="mt-2 list-disc space-y-2 pr-5 text-sm leading-8 text-[#76562D]"><li>خروج المذي وحده؛ يوجب غسل موضعه والوضوء، لا الغسل الكامل.</li><li>مجرد التفكير أو الإثارة من غير خروج مني ولا جماع.</li><li>رؤية حلم في النوم من غير العثور على أثر المني.</li><li>الشك وحده؛ فلا نُلزم الإنسان بالغسل بمجرد الوسوسة.</li></ul></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">أصل وجوب غسل الجنابة قوله تعالى: ﴿وَإِنْ كُنْتُمْ جُنُبًا فَاطَّهَّرُوا﴾ [المائدة: ٦]. وثبت في الصحيحين وجوب الغسل بالتقاء الختانين، كما ثبتت أحكام الغسل من الحيض في حديث فاطمة بنت أبي حبيش رضي الله عنها. والتفصيل الفقهي لأسباب الغسل يرجع إلى مختصر خليل وشروحه، كتاب الطهارة، باب الغسل.</p></div>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أقسام الماء: أيّ ماء يصلح للغسل والوضوء؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">قبل أن نبدأ الغسل، نحتاج إلى ماء يصحّ أن نتطهّر به. ليس كل سائل نراه ماءً يصلح للوضوء والغسل؛ فهناك ماء نتطهّر به، وماء نظيف نشربه أو نغسل به الأشياء لكنه لا يصلح للطهارة الشرعية، وماء لا يجوز استعماله لأنه تنجّس. وفي المذهب المالكي توجد تفاصيل سهلة إذا فهمنا الأمثلة الآتية.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4">
                      <h3 className="font-extrabold text-[#20583F]">أولاً: الماء الذي يصحّ به الغسل والوضوء</h3>
                      <p className="mt-2 text-sm leading-8 text-[#426B56]">هو الماء الذي ما زال الناس يسمّونه ماءً من غير أن يتحوّل إلى شراب آخر، ولم تغيّره نجاسة. مثل ماء الحنفية النظيف، وماء المطر، والبحر، والنهر، والبئر، والعيون. لا يضرّ أن يكون الماء بارداً أو ساخناً، ولا أن يكون مالحاً بطبيعته مثل ماء البحر؛ فهذه كلها مياه يصحّ التطهّر بها.</p>
                      <p className="mt-2 text-sm leading-7 text-[#426B56]"><span className="font-bold">مثال عملي:</span> فتحت الصنبور فخرج ماء نظيف، أو جمعت ماء المطر في إناء نظيف؛ يجوز أن تغتسل به من الجنابة وتتوضأ به للصلاة.</p>
                    </div>
                    <div className="mt-3 rounded-2xl bg-[#F1F8F3] p-4">
                      <h3 className="font-extrabold text-[#20583F]">ثانياً: ماء تغيّر بشيء طاهر، لكنه لم يعد ماءً يصلح للطهارة</h3>
                      <p className="mt-2 text-sm leading-8 text-[#426B56]">قد نضع في الماء شيئاً نظيفاً، مثل الحليب أو العصير أو الصابون أو العطر، فيتغيّر لون الماء أو طعمه أو رائحته بوضوح، حتى يصبح في نظر الناس ماءً مخلوطاً بذلك الشيء، لا ماءً عادياً. هذا السائل ليس نجساً؛ أي إنه ليس قذراً ولا يحرم استعماله في الأمور العادية، لكنه لا يصلح للوضوء ولا للغسل عند تحقق التغيّر المؤثر الذي ذكره فقهاء المالكية.</p>
                      <p className="mt-2 text-sm leading-7 text-[#426B56]"><span className="font-bold">أمثلة:</span> ماء خلطناه بالحليب حتى صار أبيض مثل الحليب المخفف، أو ماء صار صابوناً كثير الرغوة والرائحة، أو ماء ورد غلبت عليه رائحة الورد. يمكن استعماله في التنظيف أو غيره بحسب نوعه، لكن لا نعتمد عليه للغسل الشرعي.</p>
                      <p className="mt-2 text-sm leading-7 text-[#426B56]"><span className="font-bold">انتبه:</span> إذا سقطت نقطة صابون أو بقي أثر خفيف لا يغيّر الماء تغييراً واضحاً، فلا نحكم مباشرة بأنه خرج عن كونه ماءً. العبرة بالتغيّر الحقيقي، لا بمجرد وجود شيء طاهر فيه.</p>
                    </div>
                    <div className="mt-3 rounded-2xl bg-[#FFF7EB] p-4">
                      <h3 className="font-extrabold text-[#8B5D20]">ثالثاً: ماء وقعت فيه نجاسة وغيّرته</h3>
                      <p className="mt-2 text-sm leading-8 text-[#76562D]">النجاسة هي الأشياء التي أمر الشرع بالتنزّه عنها، مثل البول والغائط والدم المسفوح. إذا وقعت نجاسة في الماء وغيّرت لونه أو طعمه أو رائحته، صار الماء نجساً، فلا نغتسل به ولا نتوضأ به، ولا نستخدمه في تنظيف البدن والثياب من النجاسة.</p>
                      <p className="mt-2 text-sm leading-7 text-[#76562D]"><span className="font-bold">مثال:</span> سقط بول في إناء ماء، فتغيّرت رائحته أو لونه؛ هذا الماء لا يصلح للطهارة. وكذلك إذا تغيّر طعمه بسبب النجاسة، ولو لم يتغيّر لونه.</p>
                      <p className="mt-2 text-sm leading-7 text-[#76562D]">أما إذا وقعت نجاسة ولم يظهر أي تغيّر في الماء، فهنا لا نتسرّع في الحكم؛ فالمالكية يفرّقون بين الماء الكثير والماء القليل الراكد الموجود في إناء، وللقليل الذي لا يتغيّر تفصيل وكراهة عند وجود ماء آخر. ولا يجعل المذهب مقدار القلتين حدّاً ثابتاً كما في بعض المذاهب.</p>
                    </div>
                    <div className="mt-3 rounded-2xl bg-[#F1F8F3] p-4">
                      <h3 className="font-extrabold text-[#20583F]">رابعاً: الماء الذي استُعمل في وضوء أو غسل سابق</h3>
                      <p className="mt-2 text-sm leading-8 text-[#426B56]">إذا توضأ شخص أو اغتسل، ثم جُمِع الماء الذي سال من أعضائه في إناء، فهذا الماء ليس نجساً لمجرد أنه استُعمل؛ بل هو ماء طاهر. لكن مختصر خليل يذكر كراهة استعمال الماء المستعمل في رفع الحدث مرة أخرى إذا وجد الإنسان ماءً غير مستعمل. لذلك، إذا كان عندك ماء جديد، فاستعمله للوضوء والغسل، ولا تشغل نفسك بجمع الماء المستعمل.</p>
                      <p className="mt-2 text-sm leading-7 text-[#426B56]"><span className="font-bold">مثال:</span> الماء الذي ينزل من يديك ووجهك أثناء الوضوء إلى وعاء، لا نقول إنه بول أو نجاسة؛ لكن الأفضل في المذهب أن تتوضأ بماء جديد عند وجوده.</p>
                    </div>
                    <div className="mt-3 rounded-2xl bg-[#EAF5EE] p-4">
                      <h3 className="font-extrabold text-[#20583F]">خامساً: ماء تغيّر بسبب الأرض أو بسبب شيء يصعب تجنّبه</h3>
                      <p className="mt-2 text-sm leading-8 text-[#426B56]">ليس كل تغيّر في الماء يمنع الوضوء والغسل. فقد يتغيّر الماء بسبب الطين الذي يجري معه، أو بسبب أوراق الشجر التي تسقط في البئر، أو بسبب شيء ينبت في الماء مثل الطحلب. إذا كان التغيّر بسبب شيء يصعب عادةً منع اختلاطه بالماء، أو بسبب شيء من أصل مكان الماء، فالأصل أنه يبقى صالحاً للطهارة ما لم توجد نجاسة تغيّره.</p>
                      <p className="mt-2 text-sm leading-7 text-[#426B56]"><span className="font-bold">مثال:</span> ماء بئر تغيّر قليلاً بلون التراب الموجود في قاعه، أو ماء ساقية مرّ على أرض طينية؛ لا نحكم عليه بأنه غير صالح لمجرد تغيّر لونه بالطين.</p>
                    </div>
                    <div className="mt-4 rounded-2xl border border-[#DCECE1] bg-white p-4">
                      <h3 className="font-extrabold text-[#20583F]">كيف أتصرف في البيت؟</h3>
                      <ol className="mt-2 list-decimal space-y-2 pr-5 text-sm leading-8 text-[#426B56]"><li>ماء الصنبور النظيف: استعمله للغسل والوضوء.</li><li>ماء البحر أو المطر أو البئر النظيف: يصحّ التطهّر به.</li><li>ماء صار حليباً أو عصيراً أو صابوناً غالباً: لا تستعمله للغسل الشرعي.</li><li>ماء تغيّر بالبول أو الدم أو نجاسة أخرى: لا تستعمله للطهارة.</li><li>ماء استُعمل من قبل: هو طاهر، لكن اتركه واستعمل ماءً جديداً إذا توفر.</li><li>ماء تغيّر بطين أو طحلب أو شيء يصعب الاحتراز منه: لا تحكم عليه بالنجاسة لمجرد التغيّر.</li></ol>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4">
                      <h3 className="font-extrabold text-[#20583F]">الدليل والمرجع المالكي</h3>
                      <p className="mt-2 text-sm leading-8 text-[#426B56]">قال الله تعالى: ﴿وَأَنْزَلْنَا مِنَ السَّمَاءِ مَاءً طَهُورًا﴾ [الفرقان: ٤٨]. أي ماءً طاهراً في نفسه يُطهّر غيره. وفي حديث أبي سعيد الخدري رضي الله عنه أن النبي ﷺ قال في ماء البحر: «هو الطهور ماؤه، الحل ميتته»؛ رواه أبو داود (٨٣) والترمذي (٦٩) والنسائي (٥٩)، وصححه أهل العلم. وهذا يبيّن أن ملوحة ماء البحر لا تمنع الوضوء والغسل به.</p>
                      <p className="mt-2 text-sm leading-8 text-[#426B56]">أما التفصيل بين الماء الذي تغيّر بطاهر، والماء الذي تغيّر بنجاسة، والماء المستعمل، وما تغيّر بما يصعب الاحتراز منه، فمرجعه <span className="font-bold">مختصر خليل، باب المياه</span>، وشرحه <span className="font-bold">مواهب الجليل للحطاب</span>. وعبارة خليل في أصل الباب: «يرفع الحدث وحكم الخبث بالمطلق»؛ ومعناها ببساطة: الطهارة الشرعية تحتاج إلى ماء بقي ماءً مطلقاً، ولم يخرجه التغيّر المؤثر عن هذا الوصف.</p>
                    </div>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تغتسل من الجنابة خطوة خطوة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">هذه طريقة عملية تجمع بين ما لا بد منه لصحة الغسل وبين الصفة الكاملة التي نقلتها عائشة رضي الله عنها عن رسول الله ﷺ. لا تحتاج إلى تعقيد؛ المهم أن تنوي الطهارة، وأن يصل الماء إلى جميع ظاهر جسمك مع مراعاة فرائض الغسل.</p>
                    <ol className="mt-4 space-y-3">
                      {[
                        ['انوِ بقلبك','قبل أن تبدأ، اعزم في قلبك أنك تغتسل لرفع الجنابة أو للطهارة من الحيض أو النفاس. لا يلزم أن تقول النية بلسانك.'],
                        ['اغسل يديك وأزل الأذى','اغسل يديك، ثم نظّف موضع الأذى إن وُجد. هذه بداية عملية للنظافة، وليست بديلاً عن تعميم الجسم بالماء.'],
                        ['توضأ وضوء الصلاة','من الصفة الواردة أن تتوضأ وضوء الصلاة قبل إكمال الغسل. ويمكن تأخير غسل الرجلين إلى آخر الغسل إذا كان المكان تتجمع فيه المياه.'],
                        ['أوصل الماء إلى أصول الشعر','أدخل أصابعك بين الشعر حتى يصل الماء إلى فروة الرأس، ولا تكتفِ ببلّ ظاهر الشعر فقط.'],
                        ['اغسل الرأس','أفض الماء على رأسك، وتأكد من وصوله إلى جميع جهاته. ثبت في وصف غسل النبي ﷺ أنه كان يفيض الماء على رأسه ثلاث مرات.'],
                        ['عمّم سائر الجسم','اغسل بقية جسمك، وابدأ بالجهة اليمنى ثم اليسرى على الصفة المستحبة. لا تترك خلف الأذنين، وتحت الإبطين، والسرة، وبين الأصابع، وثنيات الجلد.'],
                        ['دلّك وتفقّد المواضع','مرّر يدك على جسمك مع الماء حتى تتأكد من وصوله. انتبه إلى المواضع التي قد ينساها الإنسان، مثل خلف الركبتين وثنيات البطن وما بين أصابع القدمين.']
                      ].map(([t,d],i)=><li key={t} className="rounded-2xl bg-[#F1F8F3] p-4"><div className="flex items-center gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">{i+1}</span><h3 className="font-extrabold text-[#20583F]">{t}</h3></div><p className="mt-2 text-sm leading-8 text-[#426B56]">{d}</p></li>)}
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">هل يجب أن أبدأ باليمين؟ وهل يجب أن أتوضأ أولاً؟</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">البدء باليمين والوضوء قبل الغسل من الصفة النبوية المستحبة، لكن لا تجعل ترك خطوة من هذه الخطوات سبباً للحكم ببطلان الغسل إذا تحققت فرائضه. الفرض شيء، وكمال الصفة والاقتداء في تفاصيلها شيء آخر.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل من حديث عائشة رضي الله عنها</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">وصفت عائشة رضي الله عنها غسل رسول الله ﷺ من الجنابة: أنه كان يبدأ بغسل يديه، ثم يتوضأ، ثم يخلّل شعره، ثم يفيض الماء على رأسه وسائر جسده. هذا تلخيص لمعنى الرواية، وليس اقتباساً حرفياً كاملاً.</p><p className="mt-2 text-xs font-semibold text-[#47745B]">صحيح البخاري (248)، وصحيح مسلم (316).</p></div>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">فرائض الغسل الخمسة عند المالكية</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الفرض هو الشيء الذي لا يصح الغسل بدونه. وفي المشهور من المذهب المالكي للغسل خمسة فرائض. افهم كل واحد منها بهذا المثال:</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. النية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">النية هي أن تعرف بقلبك لماذا تغتسل؛ كأن تنوي رفع الجنابة أو الطهارة من الحيض. لا يلزم أن تنطق بعبارة «نويت رفع الحدث»؛ محل النية القلب.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: دخلت الحمام وأنت جنب، وقصدت أن تغتسل حتى تصلي؛ هذه نية، ولو لم تتلفظ بها.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">٢. تعميم ظاهر البدن بالماء</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يجب أن يصل الماء إلى ظاهر الجسم كله، من الرأس إلى القدمين. لا يكفي أن تغسل جزءاً وتترك جزءاً جافاً. يدخل في ذلك ما يظهر من الجلد وثنيات الجسم، وما يجب إيصال الماء إليه من الشعر.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا بقيت بقعة جافة خلف الأذن أو في السرة أو بين أصابع القدم، فيجب إيصال الماء إليها.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">٣. الدَّلْك</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الدلك معناه أن تمرّر يدك على جسمك مع الماء، لا أن تقف تحت الدش وتكتفي بصب الماء من غير إمرار اليد مع القدرة. المقصود التأكد من وصول الماء إلى جميع المواضع.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: تمرّر يدك على ذراعك وظهرك وساقيك وبطنك أثناء الغسل. وإذا تعذّر عليك الدلك لمرض أو عجز فله حكمه، فلا تكلّف نفسك ما لا تستطيع.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">٤. تخليل الشعر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">معناه إدخال الأصابع بين الشعر حتى يصل الماء إلى أصوله وفروة الرأس، لا أن تبلّل الشعر من الخارج فقط. ويُراعى في الشعر الكثيف أن يصل الماء إلى ما يجب غسله منه.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا كان الشعر كثيفاً، فرّق الشعر بأصابعك وصب الماء حتى تتأكد من وصوله إلى الجذور.</p></div>
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">٥. الفور أو الموالاة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">معناه أن تتابع غسل الأعضاء وأنت قادر، فلا تغسل جزءاً ثم تنشغل زمناً طويلاً حتى يجف ما غسلته عادةً قبل إكمال الباقي. المقصود هو الاستمرار المعتاد، وليس الإسراع أو إيقاع المشقة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: تغسل رأسك ثم جسمك في نفس الاستحمام دون انقطاع طويل لا حاجة إليه.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ماذا لو نسيت فرضاً؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا تذكرت أن موضعاً لم يصله الماء أو أنك تركت فرضاً، فلا تتعامل مع الأمر بالوسوسة ولا تفترض أن كل غسل سابق باطل؛ فحكم التدارك والإعادة يتوقف على ما تُرك ومتى تذكّرته. اسأل عن الحالة المحددة، خاصة إذا طال الفصل أو صليت بعد الغسل.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">المرجع الفقهي</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">هذه الفرائض الخمسة هي المشهورة في كتب المذهب المالكي. يُراجع باب الغسل من مختصر خليل وشروحه، ومنها أسهل المدارك. والآية الجامعة لأصل الغسل قوله تعالى: ﴿وَإِنْ كُنْتُمْ جُنُبًا فَاطَّهَّرُوا﴾ [المائدة: ٦].</p></div>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن الغسل وآدابه: كيف تكمل غسلك؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">بعد أن تعرفت على الفرائض التي لا بد منها، تعلّم الصفة الأكمل التي وردت عن النبي ﷺ. بعض هذه الأفعال من سنن الغسل في كتب المالكية، وبعضها تفصيل عملي ورد في الحديث؛ لذلك لا نقول إن كل خطوة فرض.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">ابدأ بغسل اليدين</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">اغسل كفيك في بداية الغسل، حتى تكون يدك نظيفة قبل أن تستعملها في غسل بقية الجسم.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">اغسل موضع الأذى</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">إذا كان على البدن أذى أو نجاسة، فأزلها قبل إكمال الغسل، حتى لا تنقلها إلى بقية الجسم.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">توضأ قبل إفاضة الماء</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">من الصفة التي نقلتها عائشة رضي الله عنها أن النبي ﷺ كان يتوضأ وضوء الصلاة قبل أن يكمل غسله. وهذا من كمال الصفة، وليس معنى ذلك أن من ترك الوضوء قبل الغسل لم يصح غسله.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">ابدأ باليمين</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">من حسن الصفة أن تبدأ بالجهة اليمنى ثم اليسرى، وأن تعتني بوصول الماء إلى كل موضع.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">لا تُسرف في الماء</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">استعمل قدر الحاجة، ولا تترك الصنبور مفتوحاً بلا فائدة. النظافة لا تعني الإسراف، ويمكنك إتمام الغسل مع اقتصاد في الماء.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل من هدي النبي ﷺ</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">وصفت عائشة رضي الله عنها غسل رسول الله ﷺ من الجنابة، وذكرت غسله يديه ووضوءه وتخليله شعره وإفاضة الماء على رأسه وجسده. الحديث في صحيح البخاري (248) وصحيح مسلم (316). وما سبق شرح مبسّط للصفة، لا نقل حرفي للحديث.</p><p className="mt-2 text-xs text-[#789084]">والتمييز بين الفرض والسنة يرجع فيه إلى مختصر خليل وشروحه، لا إلى مجرد ورود الفعل في الرواية.</p></div>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أخطاء شائعة في الغسل وكيف تتجنبها</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ترك جزء من الجسم جافاً</h3><p className="mt-1 text-sm leading-8 text-[#76562D]">قد يغسل الإنسان رأسه ويديه وساقيه وينسى السرة أو خلف الأذن أو ما بين الأصابع. الحل: مرّر الماء على جسمك كله وتفقّد الثنيات والمواضع المخفية.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تبليل ظاهر الشعر فقط</h3><p className="mt-1 text-sm leading-8 text-[#76562D]">وصول الماء إلى سطح الشعر لا يكفي إذا بقيت أصول الشعر وفروة الرأس جافة. أدخل أصابعك بين الشعر حتى يصل الماء إلى جذوره.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الاعتقاد أن الصابون شرط للغسل</h3><p className="mt-1 text-sm leading-8 text-[#76562D]">الغسل الشرعي لا يحتاج إلى شامبو أو صابون؛ المطلوب ماء يصح التطهر به يصل إلى البدن مع تحقق الفرائض. الصابون للنظافة المعتادة وليس فرضاً من فرائض الغسل.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الخلط بين الفرض والسنة</h3><p className="mt-1 text-sm leading-8 text-[#76562D]">ترك الوضوء قبل الغسل أو عدم البدء باليمين لا يعني وحده بطلان الغسل؛ فهذه من صفة الكمال، أما الفرائض الخمسة فشيء آخر.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الإسراف أو تكرار الغسل بسبب الشك</h3><p className="mt-1 text-sm leading-8 text-[#76562D]">لا يلزم أن تعيد الغسل مرات كثيرة بسبب وسوسة لا دليل عليها. اغتسل مرة مع التأكد المعتاد من وصول الماء، ولا تجعل العبادة باباً للقلق والتكلف.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">تذكير بالدليل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال الله تعالى: ﴿وَلَا تُسْرِفُوا إِنَّهُ لَا يُحِبُّ الْمُسْرِفِينَ﴾ [الأنعام: ١٤١]. وفي الصحيحين وصف عائشة رضي الله عنها لغسل النبي ﷺ، وفيه تعليم عملي لكيفية إيصال الماء إلى الشعر والبدن: البخاري (248)، ومسلم (316).</p></div>
                  </>}
                  {current.id === 'wudu' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما هو الوضوء؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الوضوء طهارة مخصوصة بالماء، شرعها الله للصلاة وما تشترط له الطهارة. ومعنى الحدث الأصغر: حالة حكمية تحصل للإنسان بسبب أمور مثل خروج البول أو الغائط أو الريح، فيحتاج إلى الوضوء قبل الصلاة. وليس المقصود أن جسمه صار متسخاً؛ فقد يكون نظيفاً تماماً، لكنه يحتاج إلى الوضوء تعبّداً وامتثالاً لأمر الله.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">متى تحتاج إلى الوضوء؟</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">إذا أردت الصلاة وكنت قد أحدثت، وجب عليك الوضوء. ومن أمثلة الحدث الأصغر خروج البول أو الغائط أو الريح أو المذي. أما الجنابة والحيض والنفاس فلها غسل خاص، ولا يكفي الوضوء وحده لرفعها.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: من توضأ لصلاة الظهر ثم خرجت منه ريح، فعليه أن يتوضأ من جديد لصلاة العصر إذا أراد أداءها.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><p className="font-bold leading-8 text-[#24563E]">﴿يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ فَاغْسِلُوا وُجُوهَكُمْ وَأَيْدِيَكُمْ إِلَى الْمَرَافِقِ وَامْسَحُوا بِرُءُوسِكُمْ وَأَرْجُلَكُمْ إِلَى الْكَعْبَيْنِ﴾ [المائدة: ٦].</p><p className="mt-2 text-xs leading-6 text-[#668073]">هذه آية الوضوء، وفيها أصل الأعضاء التي أمر الله بتطهيرها.</p></div>
                    <h3 className="mt-4 font-extrabold text-[#20583F]">فضل الوضوء وهدي النبي ﷺ</h3>
                    <p className="mt-2 text-sm leading-8 text-[#426B56]">توضأ رسول الله ﷺ وعلّم أصحابه صفة الوضوء بالفعل. ووصف عثمان بن عفان رضي الله عنه وضوء النبي ﷺ، ثم ذكر أن النبي ﷺ أخبر بفضل الوضوء والصلاة لمن أحسن الطهارة.</p>
                    <p className="mt-2 text-xs font-semibold text-[#47745B]">التخريج: صحيح البخاري (159)، وصحيح مسلم (226)؛ والعبارة هنا تلخيص للمعنى وليست نقلاً حرفياً.</p>
                  </>}
                  {current.id === 'wudu' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">الماء الذي نتوضأ به</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الأصل أن الوضوء لا يكون إلا بماء يصح التطهر به شرعاً. ومن أمثلته ماء المطر والبحر والعيون والآبار والأنهار، إذا بقي على حكم الماء ولم تنجّسه نجاسة مؤثرة.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. الماء الذي يصح به الوضوء</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">هو الماء الذي بقي اسمه ماءً ولم يتغير تغيّراً يخرجه عن كونه ماءً مطلقاً. مثل ماء الصنبور النظيف، وماء المطر، والبحر، والنهر، والبئر. اختلاف المصدر لا يمنع الوضوء ما دام الماء على صفته المعتبرة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: يمكنك الوضوء بماء الصنبور أو ماء البحر، ولا يشترط أن يكون الماء بارداً أو حلواً.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. ماء خالطه شيء طاهر</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">الشيء الطاهر هو ما ليس نجساً، مثل الحليب أو العصير أو الصابون. إذا خالط الماءَ شيءٌ من هذا النوع حتى غيّر لونه أو طعمه أو رائحته تغييراً بيّناً وأصبح الناس لا يسمونه ماءً مطلقاً، فلا يكون هو الماء المعتاد الذي ترفع به الطهارة. أما أثر يسير لا يسلب الماء اسمه فله تفصيله.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: ماء صار حليباً مخففاً أو محلول صابون كثيفاً ليس كالماء الصافي للوضوء.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">٣. ماء وقعت فيه نجاسة</h3><p className="mt-1 text-sm leading-8 text-[#76562D]">النجاسة مثل البول أو الدم. إذا غيّرت النجاسة لون الماء أو طعمه أو رائحته، لم يجز استعماله في الطهارة. أما إذا وقعت نجاسة ولم تغيّر أوصاف الماء، فالمذهب المالكي له تفصيل معتبر بحسب قلة الماء وكثرته والظروف، فلا نحكم على كل صورة حكماً واحداً.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">مثال: إذا تغير ماء الإناء برائحة البول، فلا تتوضأ به.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. الماء الذي تغيّر بالتراب أو الطحلب</h3><p className="mt-1 text-sm leading-8 text-[#426B56]">قد يتغير الماء بسبب الطين أو التراب أو الطحلب الذي ينبت في مجراه، أو بسبب أمر يصعب الاحتراز منه. لا نحكم عليه مباشرة بأنه غير صالح؛ لأن التغير الذي يحصل من مقر الماء أو مما يشق التحرز منه له حكم يختلف عن خلط الماء عمداً بالحليب أو العصير.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: ماء بئر تعكّر قليلاً بالتراب ليس مثل إناء أضيف إليه عصير.</p></div>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المرجع الفقهي: مختصر خليل وشروحه، كتاب الطهارة، باب المياه. هذا مدخل مختصر، لا يغني عن تفصيل أحكام المياه وصورها.</p>
                  </>}

                  {current.id === 'wudu' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">فرائض الوضوء السبعة عند المالكية</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الفرض هو العمل الذي لا يصح الوضوء بدونه. فإذا ترك الإنسان فرضاً مع العلم والقدرة، لم يكتمل وضوؤه، وعليه تداركه على الوجه الذي يقرره الفقهاء. والمشهور عند المالكية أن فرائض الوضوء سبعة:</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. النية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">النية هي قصد القلب: لماذا أتوضأ؟ كأن تقصد رفع الحدث الأصغر، أي الحالة التي تمنعك من الصلاة ونحوها بسبب خروج بول أو ريح مثلاً. محلها عند الشروع في غسل الوجه، ولا يجب أن تنطق بها بلسانك.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: فتحت الصنبور وأنت تريد الوضوء للصلاة؛ استحضر هذا القصد عند غسل الوجه.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. غسل الوجه كله</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الوجه هو الجزء الذي يواجه به الإنسان الناس. حدّه طولاً من منابت شعر الرأس المعتادة إلى أسفل الذقن، وعرضاً من الأذن إلى الأذن. يجب أن يصل الماء إلى جميع البشرة الظاهرة في هذا الحد. واللحية الخفيفة التي تظهر البشرة من خلالها يجب غسل ما تحتها، أما الكثيفة فلها تفصيلها المعروف في المذهب.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تنسَ جانبي الأنف، وحافتي الوجه، وما تحت الشفة السفلى.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. غسل اليدين إلى المرفقين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">المرفق هو المفصل الذي يصل الذراع بالعضد. تغسل اليد من أطراف الأصابع إلى المرفق، ويجب إدخال المرفق نفسه في الغسل. وانزع ما يمنع وصول الماء، مثل خاتم ضيق أو مادة عازلة ثابتة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تقف بالماء عند الرسغ؛ بل اغسل الساعد كله حتى المرفق.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. مسح جميع الرأس</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">المسح غير الغسل: تبلّل يديك بالماء ثم تمرّرهما على الرأس. والفرض في المشهور المالكي مسح الرأس كله، من مقدّمه إلى مؤخره، لا الاكتفاء بمسح جزء صغير منه. ولا يلزم صب الماء على الشعر كما يُفعل عند غسل الوجه.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: مرّر يديك المبللتين على كامل الرأس حتى لا تترك ناحية منه بلا مسح.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. غسل الرجلين إلى الكعبين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الكعبان هما العظمتان البارزتان عند مفصل القدم. تغسل القدمين مع الكعبين، وتتأكد من وصول الماء إلى العقبين وما بين الأصابع. ويجب تخليل أصابع الرجلين في المذهب المالكي.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا التصق طين أو مادة تمنع الماء بين الأصابع، أزلها ثم أتم الغسل.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٦. الدلك</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الدلك هو إمرار اليد على العضو أثناء صب الماء أو بعده قبل جفافه، بحيث تتحقق مباشرة اليد للعضو مع الماء. فلا يكتفي القادر بمجرد صب الماء من بعيد دون إمرار اليد. وهذا من خصائص المذهب المالكي في فرائض الوضوء.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: وأنت تغسل ذراعك مرّر يدك عليه، ولا تكتفِ بترك الماء يجري وحده.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٧. الفور أو الموالاة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الموالاة معناها أن تتابع غسل الأعضاء، فلا تغسل وجهك ثم تنشغل مدة طويلة حتى يجف، ثم تعود إلى يديك من غير عذر. المقصود أن يكون الوضوء عملاً متتابعاً في العادة، مع مراعاة أحكام العذر والنسيان والقدرة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تبدأ الوضوء ثم تتركه طويلاً للرد على الهاتف ثم تعود لإكماله بعد جفاف الأعضاء.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ما الفرق بين الفرض والسنة؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الفرض جزء لازم لصحة الوضوء؛ أما السنة فهي فعل مأثور أو مطلوب تكميلاً للوضوء، وتركها لا يبطل الوضوء وحده. لذلك لا نحكم ببطلان وضوء من ترك المضمضة مثلاً لمجرد تركها، مع أنها من سنن الوضوء عند المالكية.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المرجع: مختصر خليل، كتاب الطهارة، باب الوضوء؛ وأسهل المدارك شرح إرشاد السالك، باب الوضوء. عرض تعليمي للمشهور، وتفاصيل الأعذار والحدود تُراجع في الشروح.</p>
                    <div className="mt-4 rounded-2xl border border-[#DCECE1] p-4"><h3 className="font-extrabold text-[#20583F]">اختبر فهمك</h3><p className="mt-2 text-sm leading-7 text-[#426B56]">ما حكم الترتيب بين أعضاء الوضوء في المشهور عند المالكية؟</p><div className="mt-3 grid grid-cols-1 gap-2">{[['فرض','فرض'],['سنة','سنة'],['مكروه','مكروه']].map(([v,l])=><button key={v} onClick={()=>{setWuduAnswer(v);setWuduChecked(false);}} className={`rounded-xl border px-3 py-2 text-sm font-bold text-right ${wuduAnswer===v?'border-[#16845B] bg-[#EAF5EE] text-[#176747]':'border-[#DCECE1] text-[#426B56]'}`}>{l}</button>)}</div><button onClick={()=>setWuduChecked(true)} disabled={!wuduAnswer} className="mt-3 rounded-xl bg-[#176747] px-4 py-2 text-sm font-bold text-white disabled:opacity-40">تحقّق من الإجابة</button>{wuduChecked && <p className="mt-3 text-sm font-bold text-[#176747]">{wuduAnswer==='سنة'?'أحسنت، الترتيب سنة في المشهور عند المالكية.':'ليست هذه الإجابة الصحيحة؛ الترتيب سنة في المشهور عند المالكية.'}</p>}</div>
                  </>}
                  {current.id === 'wudu' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تتوضأ خطوة خطوة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">هذه طريقة عملية مرتبة لتتوضأ بهدوء. تذكّر أن بعض الأفعال فرائض لا يصح الوضوء بدونها، وبعضها سنن تكمل الوضوء. لا يلزم أن تكرر العضو ثلاث مرات حتى يصح الوضوء؛ المهم أن يتحقق الغسل الواجب وأن يصل الماء إلى المواضع المطلوبة.</p>
                    <ol className="mt-4 space-y-3">
                      <li className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. استعدّ وانْوِ</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تأكد من وجود ماء يصح التطهر به، وأزل ما يمنع وصوله إلى البشرة مثل طلاء عازل أو عجين متصلب. انوِ بقلبك رفع الحدث الأصغر أو استباحة الصلاة، ومحل النية عند غسل الوجه. لا تحتاج إلى التلفظ بها.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا كنت تريد الصلاة، فاقصد بقلبك الوضوء لها عند بدء غسل وجهك.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. اغسل كفيك وتمضمض واستنشق</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">اغسل كفيك في بداية الوضوء، ثم أدخل ماءً في فمك وحرّكه وامجه؛ وهذا هو المضمضة. وبعدها اجذب قليلاً من الماء إلى الأنف ثم أخرجه؛ وهذا هو الاستنشاق والاستنثار. هذه من سنن الوضوء عند المالكية، فلا تخلط بينها وبين فرائضه.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تبتلع ماء المضمضة؛ حرّكه في فمك ثم أخرجه.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. اغسل وجهك مع النية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">اغسل الوجه كله: من منابت الشعر المعتادة إلى أسفل الذقن، ومن الأذن إلى الأذن. مرّر الماء على الجبهة والخدين والأنف والذقن، وانتبه إلى أطراف الوجه. هنا تكون النية عند الشروع في غسل الوجه.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا كان على الوجه كريم يشكل طبقة تمنع الماء، فأزله قبل الوضوء.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. اغسل اليد اليمنى ثم اليسرى إلى المرفقين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ابدأ باليمنى ثم اليسرى، واغسل من أطراف الأصابع إلى المرفقين مع إدخال المرفقين. مرّر يدك على الذراع أثناء جريان الماء، وخلّل أصابع اليدين حتى يصل الماء بينها.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: الساعة أو الخاتم الضيق قد يمنع وصول الماء؛ حرّكه أو انزعه إذا كان يحجب موضعاً واجب الغسل.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. امسح رأسك كله</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">بلّل يديك وامسح بهما جميع الرأس. المسح يكون بيد مبتلة تمرّ على الشعر والرأس، وليس بصب الماء كما تفعل عند غسل الوجه. لا تترك جزءاً من الرأس دون مسح.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٦. امسح أذنيك</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">امسح ظاهر الأذنين وباطنهما على الصفة المعروفة، وهذا من سنن الوضوء. لا تدخل إصبعك بقوة في قناة الأذن؛ المقصود مسح مواضع الأذن الظاهرة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٧. اغسل رجليك إلى الكعبين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">اغسل اليمنى ثم اليسرى مع الكعبين، ومرّر يدك على القدم، وخلّل أصابع الرجلين. انتبه إلى العقبين وأسفل القدم، فهذه مواضع قد يغفل عنها بعض الناس.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا كنت ترتدي جورباً، فانزعه عند الوضوء العادي ما لم تكن تتبع أحكام المسح على الخفين بشروطه.</p></li>
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">هل يجب غسل كل عضو ثلاث مرات؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">لا. الواجب هو غسل العضو مرة واحدة يعمّه فيها الماء مع تحقق الدلك وبقية الفرائض. والتثليث سنة في مواضع الغسل عند ورودها، وليس شرطاً لصحة الوضوء. كما أن الإسراف في الماء منهي عنه.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ فَاغْسِلُوا وُجُوهَكُمْ وَأَيْدِيَكُمْ إِلَى الْمَرَافِقِ وَامْسَحُوا بِرُءُوسِكُمْ وَأَرْجُلَكُمْ إِلَى الْكَعْبَيْنِ﴾ [المائدة: ٦]. ووصف عثمان رضي الله عنه وضوء النبي ﷺ، رواه البخاري (159) ومسلم (226).</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع الفقهية: مختصر خليل، كتاب الطهارة، باب الوضوء؛ وأسهل المدارك، باب الوضوء. ترتيب الخطوات هنا تعليمي لتسهيل التطبيق، أما ترتيب الفرائض فسنة في المشهور المالكي.</p>
                  </>}
                  {current.id === 'wudu' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن الوضوء وآدابه</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">السنة في الوضوء عملٌ يكمّل الطهارة ويُثاب المسلم على فعله، لكن تركه لا يبطل الوضوء وحده. ومن المهم أن نفرّق بين الحكم الفقهي وبين ما ورد في وصف وضوء النبي ﷺ؛ فالحديث يصف فعله، والفقهاء يبيّنون حكم كل فعل في المذهب.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">غسل الكفين في البداية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يغسل المتوضئ كفيه قبل الشروع في غسل الوجه، وهو من سنن الوضوء. ومعناه تنظيف اليدين وتهيئتهما للطهارة. وإذا كان مستيقظاً من نوم الليل فله حكم غسل اليدين قبل إدخالهما في الإناء وردت به السنة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: قبل أن تأخذ الماء للمضمضة، اغسل كفيك أولاً.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">المضمضة والاستنشاق</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">المضمضة تحريك الماء داخل الفم ثم إخراجه، والاستنشاق إدخال الماء إلى الأنف بلطف ثم إخراجه. هما سنتان في الوضوء عند المالكية، ويُراعى في الاستنشاق عدم المبالغة لمن كان صائماً أو يتضرر.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: من ترك المضمضة سهواً صح وضوؤه، لكنه فاته فعل السنة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">مسح الأذنين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يمسح ظاهر الأذنين وباطنهما، ويكون ذلك بعد مسح الرأس. وهو من سنن الوضوء، ولا ينبغي أن يخلط المتعلم بين مسح الأذنين ومسح الرأس الذي هو فرض.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الترتيب بين الأعضاء</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يبدأ بالوجه ثم اليدين ثم الرأس ثم الرجلين كما ورد ترتيب الأعضاء في الآية. الترتيب سنة في المشهور المالكي، وليس فرضاً؛ فتركه لا يبطل الوضوء وحده، وإن كان اتباع الترتيب هو الأفضل والأسهل للمتعلم.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: إذا غسل يديه قبل وجهه ثم أكمل بقية الوضوء، فلا نحكم ببطلانه لمجرد تقديم اليدين.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">البدء باليمين والتثليث</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يستحب البدء بالعضو الأيمن في اليدين والرجلين، ويشرع تثليث الغسل في الأعضاء المغسولة. لكن لا يكرر المسح على الرأس ثلاثاً على أنه لازم؛ ويجب الاقتصاد في الماء وعدم الإسراف.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ما الذي لا يبطل الوضوء إذا تُرك؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ترك غسل الكفين في البداية، أو المضمضة، أو الاستنشاق، أو مسح الأذنين، أو الترتيب، لا يبطل الوضوء وحده في المشهور المالكي. أما ترك غسل عضو مفروض أو مسح الرأس أو الدلك أو النية، فليس كترك السنة.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">حديث عثمان رضي الله عنه في صفة وضوء النبي ﷺ، رواه البخاري (159) ومسلم (226). وحديث «إذا توضأ أحدكم فليجعل في أنفه ماء ثم لينتثر» رواه البخاري ومسلم بألفاظ متقاربة. والتصنيف الفقهي يرجع إلى مختصر خليل وشروحه، لا إلى مجرد ترتيب الرواية.</p></div>
                  </>}
                  {current.id === 'wudu' && lessonTopic === 'nullifiers' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما الذي ينقض الوضوء في المذهب المالكي؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">ناقض الوضوء هو أمر إذا وقع بعد الوضوء أوجب على المسلم أن يتوضأ من جديد للصلاة. وقد قسم فقهاء المالكية النواقض إلى أحداث تخرج من البدن، وأسباب قد تؤدي إلى خروج الحدث. وهذه أشهر الصور التي يحتاجها المتعلم:</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. الخارج المعتاد من السبيلين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">مثل البول والغائط والريح والمذي والودي. إذا خرج واحد من هذه الأشياء من مخرجه المعتاد انتقض الوضوء. المذي سائل يخرج غالباً عند التفكير أو الإثارة، وليس هو المني؛ وخروجه يوجب غسل الذكر كله والوضوء، ولا يوجب الغسل الكامل لمجرد خروجه.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: من خرجت منه ريح بعد الوضوء يتوضأ للصلاة من جديد.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. النوم وزوال العقل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">النوم الثقيل الذي يذهب معه الإحساس بما حول الإنسان ينقض الوضوء، بخلاف النعاس الخفيف الذي يبقى معه يشعر بما حوله في الجملة. وكذلك الإغماء والسكر والجنون؛ لأنها تزيل الإدراك الذي يُستطاع معه حفظ الطهارة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: من نام نوماً عميقاً وهو جالس ثم استيقظ، يجدد وضوءه.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. لمس المرأة أو تقبيلها</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">في المشهور المالكي ينتقض الوضوء باللمس إذا قصد اللامس اللذة أو وجدها، مع مراعاة تفاصيل السن والقدرة والحائل والقرائن التي يذكرها الفقهاء. أما مجرد لمس عابر بلا قصد لذة ولا وجودها فلا يُحكم بنقض الوضوء لمجرد وقوعه. وهذه المسألة لا يصح اختصارها بعبارة أن كل لمس ينقض أو أن لا لمس ينقض مطلقاً.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: مصافحة عادية بلا قصد لذة ولا حصولها ليست كلمس مقصود به التلذذ.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. مسّ الذكر بباطن الكف أو الأصابع</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من نواقض الوضوء عند المالكية أن يمس الرجل ذكر نفسه مباشرة بباطن كفه أو باطن أصابعه، من غير حائل، مع تحقق الشروط التي يذكرها أهل المذهب. أما المس من فوق حائل فلا يأخذ الحكم نفسه في الأصل. ولمس الدبر أو الأنثيين ليس كمس الذكر في المعتمد المالكي.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: من مس ذكره مباشرة بباطن يده بعد الوضوء، يجدد وضوءه قبل الصلاة.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">أمور لا تنقض الوضوء بمجردها</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">منها مجرد التفكير أو النظر مع عدم خروج شيء، والنعاس الخفيف الذي لا يزيل الإحساس، ولمس الدبر أو الأنثيين، وخروج القيء في المعتمد الذي يذكره أسهل المدارك. ولا ينبغي نقل حكم مذهب آخر إلى المذهب المالكي من غير تنبيه.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">إذا شككت: هل انتقض وضوئي؟</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">لا تترك اليقين لمجرد الوهم. من تيقن أنه توضأ ثم طرأ عليه شك فقط هل خرج منه شيء، فلا يعيد الوضوء لمجرد الشك. أما من تيقن الحدث وشك هل توضأ بعده، فيرجع إلى ما تيقنه. والمبتلى بالوسوسة لا يفتح على نفسه باب إعادة الوضوء بلا نهاية.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، كتاب الطهارة، باب الوضوء؛ أسهل المدارك شرح إرشاد السالك، باب نواقض الوضوء، ج ١، ص ٩٤–٩٦ بحسب الطبعة. هذه قواعد عامة، وللسلس والمرض والشك المتكرر أحكام خاصة.</p>
                  </>}
                  {current.id === 'wudu' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أخطاء شائعة في الوضوء وكيف تصححها</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ترك موضع صغير جافاً</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">قد ينسى المتوضئ جزءاً من الوجه عند منابت الشعر، أو يترك المرفق أو العقب أو ما بين أصابع القدمين. الواجب أن يصل الماء إلى جميع حدود العضو المفروض. خذ وقتك المعتاد وتفقّد المواضع التي تختفي فيها المياه بسهولة.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">التصحيح: مرّر يدك على العضو وتأكد من وصول الماء، من غير تكرار قهري.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">صب الماء دون دلك</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الدلك فرض عند المالكية، ومعناه إمرار اليد على العضو مع الماء. لذلك لا يكتفي القادر بفتح الصنبور وترك الماء يجري على الذراع أو القدم دون إمرار اليد.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">التصحيح: افرك العضو بيدك برفق أثناء الغسل، ولا يلزم إيذاء الجلد.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">وجود طبقة تمنع الماء</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">مثل طلاء أو شمع أو عجين يابس يشكل جسماً عازلاً على البشرة. أما اللون وحده الذي لا يكوّن طبقة، فلا يمنع وصول الماء بالضرورة.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">التصحيح: أزل الطبقة العازلة قبل الوضوء، وتأكد من وصول الماء إلى الجلد.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">اعتقاد أن الترتيب فرض</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ترتيب الأعضاء سنة في المشهور المالكي وليس فرضاً. فمن قدم عضواً على آخر لا يبطل وضوؤه لمجرد ذلك، لكن الأفضل أن يتعلم الصفة المرتبة كما في الآية وحديث عثمان.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">المبالغة في التكرار والماء</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ليس مطلوباً أن تغسل كل عضو مرات كثيرة، ولا أن تفتح الصنبور بقوة. الغرض أن يصل الماء إلى الموضع المفروض مع الدلك، والسنة لا تبرر الإسراف.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">التصحيح: أغسل العضو مرة مستوعبة، وزد التكرار المشروع دون إسراف.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الوسوسة بعد الفراغ</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا انتهيت من وضوئك ثم جاءك شك مجرد: هل غسلت هذا الموضع؟ فلا تعد الوضوء لمجرد خاطر متكرر لا دليل عليه. أما إذا تيقنت يقيناً واضحاً أنك تركت فرضاً، فاسأل عن كيفية تداركه بحسب وقت تذكرك وحالك.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والتطبيق</h3><p className="font-bold leading-8 text-[#24563E]">قال الله تعالى: ﴿وَلَا تُسْرِفُوا إِنَّهُ لَا يُحِبُّ الْمُسْرِفِينَ﴾ [الأنعام: ١٤١].</p><p className="mt-2 text-sm leading-8 text-[#426B56]">وفي حديث عبد الله بن عمرو رضي الله عنهما أن النبي ﷺ مرّ بسعد وهو يتوضأ فقال له: «ما هذا السرف؟» رواه ابن ماجه (425)، وحسنه أهل العلم. والمقصود أن يتوضأ المسلم بإحكام من غير تبذير ولا وسوسة.</p><p className="mt-2 text-xs leading-6 text-[#668073]">المراجع: مختصر خليل، كتاب الطهارة، باب الوضوء؛ وأسهل المدارك، باب الوضوء. وتفاصيل الشك وتدارك الفرض لها صور متعددة.</p></div>
                  </>}
                  {current.id === 'tayammum' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما هو التيمم؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">التيمم طهارة شرعية تكون بالصعيد الطاهر، وتُشرع عند فقد الماء أو العجز عن استعماله لعذر معتبر. وهو رخصة من الله حتى لا تُترك الصلاة عند تعذر استعمال الماء.</p>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><p className="font-bold leading-8 text-[#24563E]">﴿فَلَمْ تَجِدُوا مَاءً فَتَيَمَّمُوا صَعِيدًا طَيِّبًا فَامْسَحُوا بِوُجُوهِكُمْ وَأَيْدِيكُمْ﴾ [المائدة: ٦].</p><p className="mt-2 text-xs leading-6 text-[#668073]">الآية أصل مشروعية التيمم عند عدم الماء.</p></div>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">التيمم لا يرفع الحدث رفعاً دائماً كالماء، بل هو رخصة تبيح للمسلم الصلاة عند وجود العذر، وفق شروط المذهب. فإذا زال العذر أو وجد الماء قبل الصلاة مع القدرة على استعماله، رجع إلى الطهارة بالماء. ولهذا لا بد من معرفة وقت التيمم وما يبطله.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">من هدي النبي ﷺ</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">علّم النبي ﷺ عمار بن ياسر رضي الله عنهما كيفية التيمم، وبيّن له أن يمسح وجهه وكفيه بالصعيد، ولم يأمره بالتكلف أو التمرغ في التراب.</p><p className="mt-2 text-xs leading-6 text-[#668073]">الراوي: عمار بن ياسر رضي الله عنه. صحيح البخاري (347)، وصحيح مسلم (368). والعبارة هنا تلخيص لمعنى الحديث.</p></div>
                  </>}
                  {current.id === 'tayammum' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">متى يجوز التيمم؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">التيمم رخصة، أي تسهيل شرعي عند وجود عذر، وليس بديلاً نختاره لمجرد الراحة. الأصل أن المسلم يستعمل الماء إذا وجده وقدر على استعماله بلا ضرر معتبر. فإذا فقد الماء أو عجز عن استعماله لعذر شرعي، انتقل إلى التيمم حتى لا يترك الصلاة.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. فقد الماء بعد طلبه</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">لا يكفي أن تنظر حولك في المكان القريب ثم تقول لا يوجد ماء إذا كان من المعتاد أن يوجد الماء على مسافة يسيرة. يطلبه المسلم في الموضع الذي يغلب على ظنه وجوده فيه، من غير مشقة شديدة أو تعريض نفسه للخطر. وفي المذهب تفصيل في مقدار الطلب بحسب المكان والرفقة والقدرة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: مسافر في مكان خالٍ، يبحث عن الماء في حدود ما يستطيع عادةً، فإن لم يجده بعد الطلب المعتبر تيمم.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. المرض أو الخوف من الضرر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">إذا كان استعمال الماء يسبب مرضاً، أو يزيد المرض، أو يؤخر الشفاء، جاز التيمم عند تحقق الخوف المعتبر. لا يكفي مجرد كراهية الماء البارد أو توهم الضرر من غير قرينة؛ بل يُرجع إلى تجربة ظاهرة أو نصيحة طبيب موثوق أو علامة معتبرة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: شخص لديه جرح يخشى أن يزيده الماء ضرراً، فيسأل عن كيفية غسل الصحيح والتيمم عن موضع الضرر بحسب حالته.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. العجز عن الوصول إلى الماء أو استعماله</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قد يكون الماء موجوداً لكنه بعيد أو لا يستطيع الشخص الوصول إليه بسبب خطر أو عجز أو مانع حقيقي. وجود الماء في مكان لا يقدر عليه الإنسان لا يعني أنه قادر على استعماله.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. الخوف على النفس أو العطش أو المال</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قد يحتاج الإنسان إلى الماء للشرب وحفظ نفسه أو من معه، أو يخشى ضرراً معتبراً في طلبه. يوازن الفقهاء بين استعمال الماء للطهارة وبين حفظ النفس والحاجة الضرورية، ولهذا لا يجوز أن يعرّض نفسه أو غيره للعطش الشديد من أجل الوضوء.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">متى يكون التيمم في المذهب المالكي؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">من خصائص التفصيل المالكي أن التيمم للفريضة مرتبط بدخول وقتها، ويطلب الماء لكل صلاة بحسب القدرة، ويشترط اتصال التيمم بالصلاة من غير فصل طويل. فلا تتيمم قبل دخول وقت الفريضة ثم تؤخر الصلاة زمناً طويلاً اعتماداً على ذلك التيمم.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿فَلَمْ تَجِدُوا مَاءً فَتَيَمَّمُوا صَعِيدًا طَيِّبًا﴾ [المائدة: ٦]. والمرجع المالكي: مختصر خليل، فصل التيمم؛ ومواهب الجليل للحطاب، شرح فصل التيمم، وفيه تفصيل طلب الماء ودخول الوقت واتصال التيمم بالصلاة.</p></div>
                  </>}
                  {current.id === 'tayammum' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تتيمم خطوة خطوة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">التيمم مسح مخصوص بالتراب أو ما يصح من جنس الصعيد الطاهر، ويكون عند وجود عذر معتبر. في المشهور المالكي تكون النية مع الضربة الأولى، ويمسح المتيمم وجهه وكفيه إلى الكوعين. وتأتي الضربة الثانية ومسح اليدين إلى المرفقين على جهة السنة، مع تفصيل المذهب.</p>
                    <ol className="mt-4 space-y-3">
                      <li className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. تحقق من العذر ودخول الوقت</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تأكد أنك فقدت الماء بعد طلبه أو تعذر عليك استعماله لضرر معتبر، وأن وقت الصلاة التي تتيمم لها قد دخل. لا تتيمم لمجرد الكسل أو قبل وقت الفريضة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. جهّز الصعيد الطاهر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الصعيد هو ما كان من وجه الأرض مما يصح التيمم به في المذهب، ويشترط أن يكون طاهراً. فلا تستعمل تراباً متنجساً، ولا مادة ليست من جنس الصعيد. إذا لم تكن متأكداً من نوع السطح، فارجع إلى التفصيل الفقهي ولا تفترض أن كل مسحوق يصلح.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: سطح ترابي نظيف يختلف عن مسحوق صناعي أو تراب أصابته نجاسة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. انوِ عند الضربة الأولى</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">اقصد بقلبك استباحة الصلاة، أي أن تتطهر بهذه الرخصة لتؤدي الصلاة. وإذا كنت جنباً، تستحضر نية الحدث الأكبر أيضاً. لا يلزم التلفظ بالنية.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. اضرب بيديك وامسح وجهك</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ضع كفيك على الصعيد الطاهر ضربة واحدة، ثم امسح وجهك كله. المقصود أن يصل المسح إلى جميع الوجه، مثلما تتأكد من وصول الماء إلى جميع الوجه في الوضوء.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. امسح الكفين إلى الكوعين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">امسح ظاهر الكفين وباطنهما إلى مفصل الرسغ، وهو الكوع في هذا الباب. انتبه إلى المواضع التي يغطيها الخاتم؛ حرّكه أو انزعه إذا منع وصول المسح إلى موضعه.</p></li>
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الضربة الثانية ومسح المرفقين</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">تُذكر في المذهب ضربة ثانية ومسح اليدين إلى المرفقين على جهة السنة، فلا يخلط المتعلم بين القدر الواجب في المشهور وبين الصفة الأكمل. المرفق هو المفصل الذي يصل الساعد بالعضد.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿فَلَمْ تَجِدُوا مَاءً فَتَيَمَّمُوا صَعِيدًا طَيِّبًا فَامْسَحُوا بِوُجُوهِكُمْ وَأَيْدِيكُمْ﴾ [المائدة: ٦]. وفي الصحيحين حديث عمار بن ياسر رضي الله عنه في تعليم النبي ﷺ صفة التيمم.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، فصل التيمم؛ ومواهب الجليل للحطاب، كتاب الطهارة، فصل التيمم. صفة التيمم وتفاصيل المسح تُراجع على المعتمد المالكي.</p>
                  </>}
                  {current.id === 'tayammum' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">فرائض التيمم عند المالكية</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الفرض هو ما لا يصح التيمم بدونه. وأصول التيمم في المذهب تتعلق بالصعيد والنية والضربة ومسح الوجه واليدين والموالاة. ونشرحها هنا دون إخفاء أن بعض كتب الفقه تختلف في طريقة جمع هذه الأصول وعدّها:</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. الصعيد الطاهر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الصعيد هو ما كان من وجه الأرض مما يصح التيمم به في المذهب، والطاهر هو الذي لم تصبه نجاسة. فلا يصح أن يتيمم الإنسان على سطح متنجس أو على مادة لا تدخل في الصعيد المعتبر.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. النية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يقصد بقلبه استباحة الصلاة، أي استعمال هذه الطهارة المؤقتة لأداء الصلاة. وإذا كان عليه حدث أكبر كالجنابة، ينوي الحدث الأكبر أيضاً. لا يحتاج إلى التلفظ بالنية.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. الضربة الأولى</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يضرب بيديه على الصعيد الطاهر ضربة التيمم الأولى، وتكون النية عندها. ثم ينتقل إلى مسح الوجه واليدين، ولا يكتفي بالنية دون استعمال الصعيد.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. مسح الوجه كله</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يمسح جميع الوجه، من منابت الشعر المعتادة إلى أسفل الذقن، ومن جانب إلى جانب. يجب ألا يترك ناحية ظاهرة دون مسح، كما لا يكتفي بمسح الجبهة وحدها.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. مسح الكفين إلى الكوعين و٦. الموالاة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يمسح اليدين إلى الكوعين، أي إلى مفصل الرسغ في هذا الاصطلاح، ثم يتابع أفعال التيمم دون فصل طويل. الموالاة معناها أن يأتي بالمسح متتابعاً، فلا يضرب على الصعيد ثم يترك وقتاً طويلاً قبل إتمامه بلا عذر.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ما الذي لا يعد فرضاً هنا؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الضربة الثانية ومسح اليدين إلى المرفقين من صفة الكمال والسنة في العرض المشهور، فلا نخلطهما بالقدر الواجب الذي يذكره فقهاء المالكية. ويجب الرجوع إلى الشروح عند اختلاف عبارات العدّ.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿فَتَيَمَّمُوا صَعِيدًا طَيِّبًا فَامْسَحُوا بِوُجُوهِكُمْ وَأَيْدِيكُمْ﴾ [المائدة: ٦]. المرجع: مختصر خليل، فصل التيمم؛ ومواهب الجليل للحطاب، كتاب الطهارة، فصل التيمم.</p></div>
                  </>}
                  {current.id === 'tayammum' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن التيمم وآدابه</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">بعد معرفة القدر الواجب من التيمم، نتعلم الصفة الأكمل التي ذكرها فقهاء المالكية. السنة هنا لا تعني أن تركها يبطل التيمم؛ بل هي أعمال تكمل الهيئة وتزيدها اتباعاً.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الضربة الثانية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تكون ضربة أخرى على الصعيد لمسح اليدين إلى المرفقين على الصفة الأكمل. لا تخلط بينها وبين الضربة الأولى التي تتعلق بها النية والقدر الواجب في العرض المشهور.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">مسح اليدين إلى المرفقين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">المرفق هو المفصل الذي يصل الساعد بالعضد. المسح إلى المرفقين زيادة في الصفة المسنونة عند المالكية، أما القدر الواجب في العرض المشهور فهو إلى الكوعين. لا تجعل الزيادة سنة فرضاً على الناس.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الترتيب والبدء باليمين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يراعي المتيمم ترتيب المسح، ويبدأ باليمين في اليدين في الصفة المستحبة، كما يحرص على تعميم مواضع المسح وعدم ترك ناحية من الوجه أو اليد.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">التسمية والاقتصاد</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يأتي بالتسمية على وجه الاستحباب حيث تذكرها كتب الفقه، ولا يتكلف تكرار الضربات أو نفض التراب بما يخرج عن الصفة المنقولة. المقصود مسح صحيح هادئ، لا إحداث غبار كثير.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تذكّر</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا تركت الضربة الثانية أو لم تمسح إلى المرفقين، فلا تحكم ببطلان تيممك لمجرد ترك السنة، ما دمت أتيت بالقدر الواجب واستوفيت شروطه. وإذا شككت في صحة حالة معينة، فارجع إلى التفصيل الفقهي.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المرجع: مختصر خليل، فصل التيمم؛ ومواهب الجليل للحطاب، شرح فصل التيمم.</p>
                  </>}
                  {current.id === 'tayammum' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">مبطلات التيمم وأخطاء شائعة</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">التيمم مع وجود الماء والقدرة على استعماله</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا كان الماء موجوداً ويمكن استعماله بلا ضرر معتبر، فلا ينتقل المسلم إلى التيمم لمجرد الاستعجال أو عدم الرغبة في الوضوء. الرخصة تكون عند فقد الماء أو وجود عذر شرعي.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">استعمال صعيد غير طاهر أو غير معتبر</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">لا يصح التيمم على سطح متنجس، ولا على مادة لا تدخل في الصعيد الذي يصح التيمم به في المذهب. لا يكفي أن يكون المسحوق جافاً أو ناعماً حتى نحكم بصلاحيته.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ترك النية أو المسح الواجب</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">لا بد من نية استباحة الصلاة، ومسح الوجه كله والكفين إلى الحد الواجب. من مسح جزءاً صغيراً من الوجه أو ترك جزءاً من الكفين لم يأت بالمسح المطلوب.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الفصل الطويل بين أفعال التيمم</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الموالاة مطلوبة؛ أي أن تتم المسح متتابعاً من غير توقف طويل بلا عذر. لا تضرب على الصعيد ثم تنشغل زمناً طويلاً قبل مسح الوجه واليدين.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">اعتقاد أن التيمم مثل الوضوء الدائم</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">التيمم رخصة مرتبطة بالعذر والصلاة التي تيمم لها، وليس رفعاً دائماً للحدث مثل الماء. ولهذا يشترط في المذهب دخول الوقت واتصال التيمم بالصلاة، ويطلب الماء لكل صلاة على التفصيل.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الاعتقاد أن ظهور الماء بعد الصلاة يبطلها دائماً</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا وجد الماء بعد الفراغ من الصلاة، فلا يحكم ببطلان الصلاة الماضية لمجرد ظهوره. أما إذا ظهر الماء أثناء الصلاة أو تذكره في حال معينة، فله تفصيل عند المالكية، مثل حال من نسي الماء في رحله. لذلك لا نختصر هذه المسائل في قاعدة واحدة.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿فَلَمْ تَجِدُوا مَاءً فَتَيَمَّمُوا صَعِيدًا طَيِّبًا﴾ [المائدة: ٦]. المرجع: مختصر خليل، فصل التيمم؛ ومواهب الجليل للحطاب، وفيه تفصيل ما إذا وجد الماء بعد الشروع في الصلاة أو بعد الفراغ منها.</p></div>
                  </>}
                  {current.id === 'prayer' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما هي الصلاة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الصلاة عبادة عظيمة ذات أقوال وأفعال مخصوصة، تبدأ بتكبيرة الإحرام، أي قول «الله أكبر» للدخول فيها، وتُختتم بالسلام. وهي صلة العبد بربه، وليست مجرد حركات بالجسم؛ بل فيها قراءة وذكر وركوع وسجود وخضوع لله تعالى.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">ما معنى أن الصلاة فريضة موقوتة؟</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">أي أن لكل صلاة وقتاً يبدأ وينتهي، فلا يصح أن يتعمد المسلم إخراج الفريضة عن وقتها بلا عذر. الصلوات الخمس هي الفجر والظهر والعصر والمغرب والعشاء، ولكل واحدة وقتها المعروف الذي يتعلمه المسلم من مواقيت الصلاة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تؤخر الظهر إلى ما بعد دخول وقت العصر متعمداً من غير عذر.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">ما الفرق بين الشرط والفرض؟</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الشرط أمر يلزم توفره قبل الصلاة أو معها، مثل دخول الوقت والطهارة واستقبال القبلة مع القدرة. أما فرض الصلاة فهو جزء من الصلاة نفسها، مثل تكبيرة الإحرام والركوع والسجود. إذا اختل شرط الصحة لم تصح الصلاة، وإذا تُرك فرض من أفعالها لم تصح على الوجه المطلوب، مع تفاصيل التدارك والسهو في المذهب.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><p className="font-bold leading-8 text-[#24563E]">﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا﴾ [النساء: ١٠٣].</p><p className="mt-2 text-xs leading-6 text-[#668073]">أي أن للصلاة أوقاتاً محددة يجب المحافظة عليها.</p></div>
                    <h3 className="mt-4 font-extrabold text-[#20583F]">الصلاة كما علّمنا رسول الله ﷺ</h3>
                    <p className="mt-2 text-sm leading-8 text-[#426B56]">عن مالك بن الحويرث رضي الله عنه أن النبي ﷺ قال: «صلوا كما رأيتموني أصلي». وفي الحديث أنه ﷺ أمرهم أن يرجعوا إلى أهلهم فيعلّموهم؛ فالصلاة عبادة نتعلم صفتها ونعلّمها لأهلنا.</p>
                    <p className="mt-2 text-xs font-semibold text-[#47745B]">صحيح البخاري (631)، وصحيح مسلم (674). الراوي: مالك بن الحويرث رضي الله عنه.</p>
                  </>}
                  {current.id === 'prayer' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">شروط الصلاة قبل البدء</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">قبل أن تكبّر للصلاة، تأكد من شروطها. والشرط هو أمر يلزم توفره لصحة الصلاة، لكنه ليس ركناً من الحركات التي تؤديها داخل الركعة. ومن أهم الشروط:</p>
                    <ol className="mt-3 space-y-3">{[['دخول الوقت','لكل صلاة وقت محدد، فلا تؤدى الفريضة قبل دخوله ولا يجوز تعمد إخراجها عنه بلا عذر. قال تعالى: ﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا﴾ [النساء: ١٠٣]. مثال: انتظر دخول وقت الظهر قبل أدائها.'],['الطهارة من الحدث','تكون على وضوء إذا حصل ناقض للوضوء، أو غسل إذا وجبت الجنابة أو انتهى الحيض والنفاس، أو تيمم إذا تحقق عذره. الحدث الأصغر مثل خروج الريح، والأكبر مثل الجنابة. مثال: من نام نوماً ناقضاً للوضوء يتوضأ قبل الصلاة.'],['طهارة البدن والثوب والمكان من النجاسة','يتجنب المصلي النجاسة غير المعفو عنها في جسمه وثوبه وموضع صلاته. النجاسة شيء حكم الشرع بنجاسته، مثل البول. مثال: إذا أصاب الثوب بول، يغسل الموضع قبل الصلاة. أما مجرد الشك فلا يجعل الثوب نجساً.'],['ستر العورة','يلبس المصلي ما يستر العورة التي يجب سترها في الصلاة. وللرجل والمرأة تفصيل في حد العورة وشروط الساتر عند المالكية، فلا يصح أن نعمم حكماً واحداً على الجميع. مثال: يختار المصلي لباساً ساتراً غير شفاف ولا يكشف ما يجب ستره عند الركوع والسجود.'],['استقبال القبلة','يتوجه إلى الكعبة مع القدرة، ومن عجز أو خاف أو كان في حال سفر له أحكام خاصة. مثال: من كان في بلد بعيد يستدل على جهة القبلة بما يتيسر له، ولا يشترط أن يرى الكعبة بعينه.'],['النية','يقصد بقلبه الصلاة المعينة التي يؤديها، مثل فرض العصر أو نافلته. لا يلزم التلفظ بالنية، ولا يكفي أن يقولها بلسانه دون قصد القلب.']].map(([t,d],i)=><li key={t} className="rounded-2xl bg-[#F1F8F3] p-3"><div className="font-extrabold text-[#20583F]">{i+1}. {t}</div><p className="mt-1 text-sm leading-7 text-[#426B56]">{d}</p></li>)}</ol>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تنبيه</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">توجد شروط وأحكام تفصيلية أخرى تتعلق بالقدرة والجهل والنسيان والنجاسة المعفو عنها. لذلك إذا وقعت حالة خاصة، لا تحكم على صلاتك بالبطلان من نفسك اعتماداً على مثال عام.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المرجع: مختصر خليل، فصول شروط صحة الصلاة، وستر العورة، واستقبال القبلة؛ وتفاصيل الأعذار والاستثناءات تُفرد في دروسها.</p>
                  </>}
                  {current.id === 'prayer' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تصلّي الصلاة خطوة خطوة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">هذه صفة تعليمية عامة للصلاة، على هدي النبي ﷺ، مع مراعاة أن بعض الهيئات تختلف تفاصيلها بين المذاهب. سنبيّن هنا أصل العمل، ثم نذكر التنبيه المالكي عند الحاجة. لا تستعجل؛ فالطمأنينة جزء أساسي من الصلاة.</p>
                    <ol className="mt-4 space-y-3">
                      <li className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. استعدّ للصلاة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تأكد من دخول وقت الصلاة، وأنك على طهارة، وأن بدنك وثوبك ومكان صلاتك خالية من النجاسة غير المعفو عنها، واستر العورة، واستقبل القبلة إذا كنت قادراً. هذه أمور تسبق الصلاة أو تصاحب الاستعداد لها، وليست حركات من داخل الركعات.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تبدأ صلاة الظهر قبل دخول وقتها، ولا تصلّ وأنت تعلم أنك أحدثت ولم تتطهر.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. انوِ وكبّر تكبيرة الإحرام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">انوِ بقلبك الصلاة التي تريد أداءها، ظهراً أو عصراً أو غيرهما، ثم قل وأنت تدخل الصلاة: «الله أكبر». تسمى تكبيرة الإحرام لأنها تنقلك إلى حالة الصلاة، فلا تبدأ القراءة أو الركوع قبلها. لا يلزم التلفظ بالنية.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: تقف لصلاة المغرب وتنويها بقلبك، ثم تكبّر قائلاً الله أكبر.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. اقرأ الفاتحة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">اقرأ سورة الفاتحة في موضعها من القيام. وهي أم القرآن، وتشتمل على الثناء على الله وطلب الهداية. تعلّم قراءتها على وجه صحيح قدر استطاعتك، ولا تسرع حتى تضيع الحروف والكلمات.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: اقرأ الآيات بوضوح، وتوقف عند رؤوس الآيات إن كان ذلك يعينك على القراءة الصحيحة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. اركع واطمئن</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">انحنِ للركوع حتى تستقر في هيئة الركوع، واجعل ظهرك منحنياً باعتدال بحسب استطاعتك، واذكر الله. الطمأنينة تعني أن تستقر في الركن لحظة، لا أن تمرّ عليه بسرعة كأنك تنقر الصلاة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: لا تهوِ إلى السجود فور وصول يديك إلى الركبتين؛ استقر في الركوع ثم ارفع.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. ارفع من الركوع واعتدل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ارفع رأسك وظهرك حتى تعود إلى القيام معتدلاً. لا تنتقل إلى السجود قبل أن تستقر قائماً. الاعتدال هو الرجوع إلى الهيئة المستقيمة بعد الركوع.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٦. اسجد ثم اجلس ثم اسجد ثانية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">انزل للسجود على الأعضاء التي ورد الأمر بالسجود عليها، واطمئن في سجودك، ثم ارفع واجلس بين السجدتين حتى تستقر، ثم اسجد السجدة الثانية. لا تختصر الجلوس بين السجدتين ولا تسرع في الانتقال.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: بعد السجدة الأولى ارفع واجلس جلسة مستقرة، ثم انتقل للسجدة الثانية.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٧. أتمّ الركعات والتشهد والسلام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قم للركعة التالية وأتمّ عدد الركعات المفروض في الصلاة. وفي آخر الصلاة اجلس للتشهد، ثم سلّم للخروج من الصلاة. وللصلاة الثلاثية والرباعية تفاصيل في الجلوس والتشهد والقيام للركعات التالية، ستُفرد بدرس مستقل حتى لا تختلط على المبتدئ.</p></li>
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تنبيه مالكي</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">لا تخلط بين الفرض والسنة والمندوب في الصلاة. فمثلاً تكبيرة الإحرام والركوع والسجود من فرائض الصلاة، بينما توجد تكبيرات انتقال وهيئات أخرى تصنف في المذهب ضمن السنن أو المندوبات. وسيأتي تفصيلها في صفحاتها، مع بيان أثر ترك كل منها.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال رسول الله ﷺ: «صلوا كما رأيتموني أصلي». الراوي مالك بن الحويرث رضي الله عنه، صحيح البخاري (631). وفي صحيح مسلم (674) أصل الحديث بمعناه. والآية الجامعة: ﴿وَأَقِيمُوا الصَّلَاةَ﴾ [البقرة: ٤٣].</p></div>
                  </>}
                  {current.id === 'prayer' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">فرائض الصلاة في المذهب المالكي</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الفرض هو الجزء الذي لا تصح الصلاة بدونه إذا تُرك عمداً أو لم يُتدارك على الوجه الشرعي. والمشهور في كتب المذهب عدّ فرائض الصلاة أربعة عشر، مع تفصيل في بعض العبارات وطريقة عدّ القيام والجلوس. وهذه معانيها بلغة سهلة:</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. النية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">أن يقصد بقلبه الصلاة المعينة التي يؤديها، كصلاة الظهر أو المغرب. لا يكفي أن يقف للصلاة من غير أن يميز في قلبه أي صلاة يريد أداءها، ولا يلزمه التلفظ بالنية.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. تكبيرة الإحرام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">أن يدخل في الصلاة بقول «الله أكبر» على الصفة المعتبرة. لا يبدأ الصلاة بالقراءة أو الركوع قبل تكبيرة الإحرام.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. القيام لتكبيرة الإحرام و٤. القيام للفاتحة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من كان قادراً على القيام في الفريضة وجب عليه أن يؤديها قائماً، ويكون القيام لتكبيرة الإحرام ولقراءة الفاتحة. أما العاجز فله أن يصلي على قدر استطاعته، ولا يكلف الله نفساً إلا وسعها.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: المريض الذي لا يستطيع الوقوف يصلي جالساً بحسب استطاعته، ولا يترك الصلاة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. قراءة الفاتحة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يقرأ المصلي سورة الفاتحة في موضعها، وهي أم القرآن. على المتعلم أن يجتهد في تعلمها وتصحيح ألفاظها، ومن عجز عن بعض ذلك فله أحكامه ولا يترك الصلاة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٦. الركوع و٧. الرفع منه</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الركوع هو الانحناء المعروف تعظيماً لله، ثم يرفع المصلي حتى يعود إلى القيام معتدلاً. لا يكتفي بانحناءة خاطفة، بل يطمئن في الركوع والرفع.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٨. السجود و٩. الرفع منه</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">السجود وضع الجبهة على موضع السجود مع بقية أعضاء السجود المأمور بها، ثم يرفع المصلي إلى الجلوس بين السجدتين. ولكل ركعة سجدتان، ولا بد من الطمأنينة فيهما.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">١٠. السلام و١١. الجلوس له</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يختم المصلي صلاته بالسلام، ويجلس للسلام في موضعه. فلا يخرج من الصلاة بمجرد إرادة الانتهاء دون أداء السلام المشروع.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">١٢. الطمأنينة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">معناها أن يستقر المصلي في كل ركن زمناً يتحقق فيه السكون الواجب، فلا يسرع في الركوع والسجود والرفع حتى لا تستقر أعضاؤه.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">١٣. الاعتدال و١٤. الترتيب</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الاعتدال أن يعود المصلي إلى الهيئة المستقيمة بعد الركوع، والترتيب أن يأتي بأفعال الصلاة في ترتيبها المعروف، فلا يقدم السجود على الركوع مثلاً.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ماذا لو عجز المصلي؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">القيام يسقط بالعجز، ويصلي المريض على الهيئة التي يستطيعها. أما من ترك فرضاً ناسياً أو سهواً فله أحكام تدارك وسجود سهو تختلف باختلاف الركن ووقت التذكر؛ فلا يصح أن نعطي قاعدة واحدة لكل الحالات.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿وَقُومُوا لِلَّهِ قَانِتِينَ﴾ [البقرة: ٢٣٨]، وقال ﷺ للمسيء صلاته: «ثم اركع حتى تطمئن راكعاً... ثم اسجد حتى تطمئن ساجداً» رواه البخاري (757) ومسلم (397). والتفصيل المالكي: مختصر خليل، فصل فرائض الصلاة وسننها ومندوباتها ومكروهاتها، وشروحه.</p></div>
                  </>}
                  {current.id === 'prayer' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن الصلاة وآدابها في المذهب المالكي</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">السنة في الصلاة عمل مطلوب يكمل الصلاة، وتركها لا يبطل الصلاة وحده، لكنه قد يوجب سجود السهو في بعض الصور إذا كانت من السنن المؤكدة التي لها حكمها. أما المندوب فهو ما يُطلب فعله دون أن يأخذ حكم الفرض أو السنة المؤكدة في اصطلاح الفقهاء. فلا بد من معرفة التصنيف المالكي لكل فعل.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">قراءة سورة بعد الفاتحة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يقرأ المصلي بعد الفاتحة شيئاً من القرآن في الركعتين الأوليين من الفريضة في الموضع الذي يشرع فيه ذلك. المقصود أن يضيف قراءة من القرآن، قصيرة كانت أو طويلة بحسب استطاعته. لا يظن أن ترك السورة يبطل الصلاة؛ فالفاتحة لها حكمها، والزيادة عليها لها حكم آخر في المذهب.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: بعد الفاتحة يقرأ سورة الإخلاص أو غيرها من قصار السور.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">تكبيرات الانتقال</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">هي قول «الله أكبر» عند الانتقال من القيام إلى الركوع، ومن السجود إلى الجلوس، ونحو ذلك، باستثناء تكبيرة الإحرام التي هي فرض. لا تخلط بين تكبيرة الدخول في الصلاة وبين تكبيرات الانتقال التي لها تصنيف آخر في المذهب.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">التشهد الأول والجلوس له</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">في الصلاة الثلاثية والرباعية يجلس المصلي بعد الركعتين للتشهد الأول، ثم يقوم لإتمام الصلاة. وهو من السنن التي يذكرها فقهاء المالكية، وله أحكام إذا تركه المصلي سهواً أو عمداً، فلا يُسوّى بينه وبين ترك فرض من فرائض الصلاة.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: في صلاة الظهر يجلس بعد الركعتين الأوليين للتشهد، ثم يقوم للثالثة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الجلوس والهيئات الواردة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">للصلاة هيئات في الجلوس واليدين والنظر، وردت بها السنة وبيّن الفقهاء ما يعد سنة أو مندوباً أو هيئة مستحبة. لا ينبغي للمبتدئ أن ينشغل بالخلافات الدقيقة قبل أن يتعلم الفرائض ويؤدي الصلاة بطمأنينة.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ما الفرق بين الفرض والسنة والمندوب؟</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الفرض لا تصح الصلاة بدونه إذا لم يُتدارك. والسنة في اصطلاح هذا الباب رتبتها أعلى من المندوب، وقد يترتب على ترك بعض السنن سهواً سجود السهو. والمندوب فعل مستحب لا تبطل الصلاة بتركه ولا يلزم منه سجود السهو لمجرد تركه. تفاصيل هذه الأحكام تؤخذ من ترتيب مختصر خليل وشروحه، لا من الاستعمال العام لكلمة «سنة» فقط.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والمصدر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال النبي ﷺ: «صلوا كما رأيتموني أصلي»، رواه البخاري (631) عن مالك بن الحويرث رضي الله عنه. وهذا أصل في تعلم صفة الصلاة، أما تصنيف كل هيئة إلى فرض أو سنة أو مندوب فمرجعه مختصر خليل، فصل فرائض الصلاة وسننها ومندوباتها ومكروهاتها، مع شروحه.</p></div>
                  </>}
                  {current.id === 'prayer' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أخطاء شائعة في الصلاة وكيف تتجنبها</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تأخير الصلاة حتى يخرج وقتها</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الصلاة فريضة مؤقتة، فلا يجوز للمسلم أن يتعمد إخراجها عن وقتها من غير عذر شرعي. قد ينشغل الإنسان بالعمل أو الهاتف، فيظن أن أمامه وقتاً واسعاً ثم يفاجأ بخروج الوقت.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">التصحيح: اجعل للصلاة تنبيهاً، وخطط عملك بحيث تؤديها في وقتها.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الصلاة بغير طهارة مع العلم بالحدث</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">من علم أنه أحدث، فلا يدخل الصلاة حتى يتوضأ أو يغتسل بحسب الحدث، أو يتيمم عند وجود عذر معتبر. لا يكفي غسل اليدين أو الوجه وحدهما إذا كان المطلوب وضوءاً كاملاً.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">النقر في الركوع والسجود</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الطمأنينة تعني أن تستقر في الركوع والسجود والرفع منهما، لا أن تمرّ بالحركة بسرعة شديدة. وقد علّم النبي ﷺ المسيء صلاته أن يطمئن في ركوعه وسجوده.</p><p className="mt-1 text-sm font-semibold text-[#8B5D20]">التصحيح: أعط كل ركن حقه من السكون، ولا تنتقل حتى تستقر.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ترك الفاتحة مع القدرة على قراءتها</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ينبغي للمسلم أن يتعلم الفاتحة ويصحح قراءته لها؛ فهي من فرائض الصلاة في المذهب المالكي. ومن كان عاجزاً عن بعض ألفاظها فله تفصيل في التعلم والاقتداء والبدل، فلا يترك الصلاة ولا يخترع حكماً لنفسه.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">كثرة الحركة والالتفات بلا حاجة</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الحركة اليسيرة لحاجة لا تساوي العبث الكثير المتتابع. حافظ على اتجاهك وخشوعك، ولا تعبث بالثوب أو الهاتف أو الأشياء حولك أثناء الصلاة.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الحكم ببطلان الصلاة عند ترك سنة</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ليس كل ما تركه المصلي يبطل صلاته. هناك فرائض، وسنن، ومندوبات، ومكروهات، ولكل واحد حكمه. وقد يشرع سجود السهو عند ترك بعض السنن سهواً، لكن ذلك لا يعني أن كل ترك يبطل الصلاة.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والتطبيق</h3><p className="font-bold leading-8 text-[#24563E]">قال الله تعالى: ﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَى﴾ [البقرة: ٢٣٨].</p><p className="mt-2 text-sm leading-8 text-[#426B56]">وفي حديث أبي هريرة رضي الله عنه أن النبي ﷺ علّم المسيء صلاته أن يركع حتى يطمئن راكعاً، ويرفع حتى يعتدل، ويسجد حتى يطمئن ساجداً؛ رواه البخاري (757) ومسلم (397).</p><p className="mt-2 text-xs leading-6 text-[#668073]">المراجع: مختصر خليل، فصل فرائض الصلاة وسننها ومندوباتها ومكروهاتها؛ وشروحه المعتمدة. مسائل السهو وتدارك الفرض تحتاج إلى تفصيل بحسب وقت التذكر.</p></div>
                  </>}
                  {current.id === 'fasting' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما هو الصيام؟ ولماذا فرضه الله؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الصيام عبادة معناها أن يمسك المسلم بنية العبادة عن المفطرات من طلوع الفجر الصادق إلى غروب الشمس. والمفطرات هي أشياء إذا فعلها الصائم على الوجه الذي اعتبره الشرع أفسدت صومه، مثل الأكل والشرب عمداً. ليس الصيام مجرد الجوع والعطش؛ بل هو عبادة يتعلم فيها المسلم مراقبة الله وضبط نفسه وحفظ لسانه.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل من القرآن</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال الله تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِنْ قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ﴾ [البقرة: ١٨٣]. ومعنى «كُتب» أي فُرض، وغاية الصيام أن نتعلم التقوى، أي مراقبة الله وترك ما لا يرضيه.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الصيام ليس ترك الطعام فقط</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ينبغي للصائم أن يحفظ لسانه عن الكذب والغيبة والسب، وأن يبتعد عن الظلم وأذية الناس. قد يكون الصوم صحيحاً من جهة الأحكام، لكن صاحبه يضيّع ثوابه بسوء أخلاقه. مثال: لا يصح أن يمتنع الإنسان عن الغداء ثم يسب زميله أو يغتابه بحجة أنه صائم.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">فضل الصيام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال رسول الله ﷺ: «من صام رمضان إيماناً واحتساباً غُفر له ما تقدم من ذنبه». الراوي أبو هريرة رضي الله عنه، صحيح البخاري (1901) وصحيح مسلم (760). ومعنى إيماناً واحتساباً: تصديقاً بوعد الله وطلباً لثوابه، لا عادةً أو رياءً.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المصدر الفقهي: مختصر خليل، باب أحكام الصيام؛ والتلقين للقاضي عبد الوهاب، كتاب الصيام. هذا مدخل تعليمي، وتفاصيل صحة الصوم ومفسداته في الصفحات التالية.</p>
                  </>}
                  {current.id === 'fasting' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">على من يجب الصيام؟ ومتى توجد رخصة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الأصل أن صيام رمضان واجب على المسلم القادر الذي توفرت فيه شروط التكليف. ومعنى القادر أنه يستطيع الصيام من غير ضرر معتبر. وهناك حالات رخّص الشرع فيها بالفطر، لأن الشريعة لا تقصد إهلاك الإنسان أو تحميله ما لا يطيق.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">البلوغ والعقل والإسلام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الصيام فريضة على المسلم المكلف؛ والمكلف هو البالغ العاقل. الطفل غير البالغ لا يجب عليه الصوم وجوب الفريضة، لكن يُعوَّد عليه برفق إذا أطاقه، من غير إضرار به.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">القدرة وانتفاء الضرر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">المريض الذي يخاف زيادة المرض أو تأخر الشفاء بسبب الصيام له رخصة الفطر، ويقضي الأيام بعد ذلك إذا كان يرجى شفاؤه. أما المرض المزمن الذي لا يرجى معه القدرة على القضاء، فله حكم الفدية عند تحقق شروطها. لا يقرر التطبيق أن مرضاً بعينه يبيح الفطر دون معرفة الحالة وتقدير الطبيب الموثوق.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: مريض أخبره طبيبه أن الصيام يضرّه ضرراً غالباً؛ يسأل عن حالته ويعمل بالرخصة الشرعية، ولا يعرّض نفسه للخطر.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">المسافر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">للمسافر سفراً تتحقق فيه شروط الرخصة أن يفطر ويقضي بعد رمضان. وقد يكون الصوم أيسر لبعض المسافرين، وقد يكون الفطر أرفق بآخرين؛ وتفاصيل الأفضلية مرتبطة بالمشقة وحال الشخص.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الحيض والنفاس</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">المرأة الحائض أو النفساء لا تصوم زمن الدم، ولا يصح منها صوم تلك الأيام، ثم تقضي أيام رمضان بعد الطهر. ولا تقضي الصلوات التي تركتها زمن الحيض، أما الصيام فتقضيه.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">العجز الدائم والشيخوخة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من عجز عجزاً مستمراً لا يرجى زواله عن الصيام، كالكبير الذي لا يطيقه، ينتقل إلى الفدية وفق شروط المذهب. أما من يرجى شفاؤه فلا يجعل الفدية بديلاً عن القضاء من تلقاء نفسه.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تنبيه مهم</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الرخصة ليست تحايلاً ولا تهاوناً؛ كما أن التشدد الذي يوقع الإنسان في ضرر ليس مطلوباً. الحكم في المرض والحمل والرضاعة والسفر قد يختلف بحسب الضرر والخوف والقدرة، ويحتاج إلى سؤال مفصل عند الحالة الخاصة.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">الدليل: البقرة (١٨٤-١٨٥). المرجع: مختصر خليل، باب أحكام الصيام؛ وشروح المذهب المالكي.</p>
                  </>}
                  {current.id === 'fasting' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تصوم يوماً صحيحاً؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الصوم يبدأ بالنية والإمساك عند الفجر، وينتهي بغروب الشمس. وهذه خطوات عملية تساعدك على تنظيم اليوم، مع التفريق بين ما هو شرط لصحة الصوم وما هو أدب مستحب.</p>
                    <ol className="mt-4 space-y-3">
                      <li className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. انوِ الصيام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">النية هي قصد القلب أنك تصوم رمضان طاعة لله. لا يلزم أن تنطق بعبارة مخصوصة. وفي صوم الفرض تُراعى أحكام تبييت النية وتجديدها عند المالكية؛ والأحوط للمبتدئ أن يعقد نية الصوم كل ليلة قبل الفجر، مع معرفة تفصيل المذهب في تتابع صوم رمضان وانقطاعه.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. تسحّر قبل الفجر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">السحور هو الطعام أو الشراب الذي يتناوله الصائم قبل الفجر ليستعين به على الصيام. لا يشترط أن تأكل كثيراً، ولا يجوز أن تستمر في الأكل بعد تحقق طلوع الفجر الصادق.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: تناول وجبة خفيفة واشرب الماء قبل الفجر، واضبط منبهاً للاستيقاظ.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. أمسك عن المفطرات</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من طلوع الفجر الصادق إلى غروب الشمس، اترك الطعام والشراب والجماع وسائر المفطرات التي يبينها الفقه. لا تعتمد على الساعة وحدها إذا كانت مواقيتها غير موثوقة؛ اتبع تقويماً معتمداً لبلدك.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. احفظ أخلاقك</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ابتعد عن الكذب والغيبة والخصام، وإذا استفزك أحد فذكّر نفسك أنك صائم. الصيام تدريب على ضبط اللسان والجوارح، وليس فقط المعدة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. أفطر عند تحقق الغروب</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">إذا غربت الشمس أفطر، ولا تؤخر الفطر تعبداً. ابدأ بما تيسر من تمر أو ماء، ثم صلّ المغرب وتناول طعامك باعتدال.</p></li>
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل النبوي</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال رسول الله ﷺ: «تسحروا فإن في السحور بركة»، متفق عليه من حديث أنس بن مالك رضي الله عنه. وقال ﷺ: «لا يزال الناس بخير ما عجلوا الفطر»، متفق عليه من حديث سهل بن سعد رضي الله عنه.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب أحكام الصيام؛ وصحيح البخاري وصحيح مسلم، كتاب الصوم.</p>
                  </>}
                  {current.id === 'fasting' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما الذي يفسد الصيام؟ وما الفرق بين القضاء والكفارة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">المفطر هو ما يقطع الصوم إذا وقع من الصائم عمداً أو على وجه يترتب عليه الفطر شرعاً. وليس كل ما يدخل الفم أو كل خطأ يقع من الصائم له الحكم نفسه؛ فهناك فرق بين العمد والنسيان والإكراه والجهل، وبين ما يوجب القضاء وما قد يوجب الكفارة.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الأكل والشرب عمداً</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من أكل أو شرب متعمداً في نهار رمضان من غير عذر، فقد أفسد صومه ولزمه القضاء، وقد تلزمه الكفارة في صور مخصوصة عند المالكية، وليست الكفارة حكماً آلياً لكل حالة. أما من أكل أو شرب ناسياً فله حكم آخر ثابت في السنة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الجماع في نهار رمضان</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الجماع المتعمد في نهار صوم رمضان من أعظم مفسدات الصوم، وتترتب عليه أحكام القضاء والكفارة بشروط وتفاصيل. لا يجوز اختصار الحكم في جملة عامة إذا كان هناك إكراه أو نسيان أو جهل أو عذر؛ بل تُعرض الواقعة على عالم مالكي مع تفاصيلها.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الحيض والنفاس</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">إذا نزل الحيض أو النفاس في أثناء النهار انقطع حكم الصوم، وتمسك المرأة عن الصوم ثم تقضي اليوم بعد رمضان. وإذا طهرت قبل الفجر ونوت الصيام صح صومها، ولو أخرت الغسل إلى ما بعد الفجر؛ فالغسل ليس شرطاً لصحة نية الصوم، لكنه واجب للصلاة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">القيء وما يصل إلى الجوف</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">في المذهب المالكي تفاصيل في القيء المتعمد وما يرجع منه إلى الجوف، وفي إدخال السوائل أو الأشياء من المنافذ. لذلك لا نحكم على كل قيء أو قطرة أو دواء بالحكم نفسه؛ يُنظر إلى القصد والطريق وما وصل فعلاً.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الأكل أو الشرب نسياناً</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من أكل أو شرب ناسياً وهو صائم، يتم صومه ولا يقطعه. قال النبي ﷺ: «إذا نسي فأكل وشرب فليتم صومه، فإنما أطعمه الله وسقاه». الراوي أبو هريرة رضي الله عنه، البخاري (1933) ومسلم (1155).</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">القضاء والكفارة والفدية ليست شيئاً واحداً</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">القضاء هو صيام يوم بدلاً عن يوم فات أو فسد. الكفارة عقوبة شرعية مغلظة في بعض صور انتهاك حرمة صوم رمضان، ولها شروط وأسباب مخصوصة. الفدية إطعام مسكين عن عجز دائم أو في حالات نص عليها الفقهاء. لا يجوز أن يستبدل المستخدم أحدها بالآخر دون معرفة سبب الفطر.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المصدر: مختصر خليل، باب أحكام الصيام؛ والتلقين، كتاب الصيام. الحديث الصحيح في نسيان الأكل والشرب: البخاري (1933)، مسلم (1155).</p>
                  </>}
                  {current.id === 'fasting' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن الصيام وآدابه من هدي النبي ﷺ</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">السحور</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">السحور طعام آخر الليل قبل الفجر، وفيه بركة تعين على الصيام. لا يلزم أن يكون وجبة كبيرة؛ القليل الذي يقويك يكفي.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">تعجيل الفطر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">إذا تحقق غروب الشمس، بادر إلى الإفطار ولا تتعمد تأخيره. المقصود اتباع السنة لا الأكل قبل الغروب أو الشك في دخول الوقت.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">حفظ اللسان والجوارح</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">لا تجعل الصيام سبباً للغضب أو إيذاء الناس. إذا وقع خصام، فاختر الرفق وابتعد عن السب والغيبة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">القرآن والصدقة والقيام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">اجعل لك ورداً من القرآن، وصدقة بحسب الاستطاعة، وقياماً من الليل. لا تُحمّل نفسك برنامجاً لا تطيقه ثم تتركه كله؛ القليل الدائم خير من الانقطاع.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">هدي النبي ﷺ</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">كان رسول الله ﷺ أجود الناس، وكان أجود ما يكون في رمضان حين يلقاه جبريل، فيدارسه القرآن؛ رواه البخاري (6) عن ابن عباس رضي الله عنهما. هذا وصف ثابت لهديه في رمضان، وليس مجرد نصيحة عامة.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب أحكام الصيام؛ وصحيح البخاري، كتاب الصوم وكتاب بدء الوحي.</p>
                  </>}
                  {current.id === 'fasting' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أخطاء شائعة في الصيام</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الأكل بعد الفجر بسبب عدم الانتباه</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">تأكد من وقت الفجر الصادق في تقويم موثوق، ولا تعتمد على تقدير غير دقيق. إذا وقع خطأ في التوقيت فله تفصيل فقهي بحسب العلم والقدرة والوقت.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ترك السحور ظناً أنه شرط</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">السحور سنة وبركة، وليس شرطاً لصحة الصوم. من نام ولم يتسحر وصام بنية صحيحة فصومه صحيح.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الفطر عند الأكل نسياناً</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا تذكرت أنك صائم وأنت تأكل أو تشرب، فتوقف فوراً وأتم صومك؛ فالنسيان لا يفسد الصوم بهذا الحديث الصحيح.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">اعتبار كل دواء أو قطرة مفطراً أو غير مفطر بلا تفصيل</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">أحكام الأدوية والحقن والقطرات والمسالك الطبية فيها تفصيل واختلاف بين الفقهاء، وبعضها يحتاج إلى معرفة طريق وصول الدواء وحاجة المريض. لا توقف علاجاً ضرورياً بسبب فتوى عامة في التطبيق.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الخلط بين القضاء والكفارة</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ليس كل يوم فات يلزمه كفارة؛ فقد يلزم القضاء فقط، أو الفدية، أو القضاء والكفارة معاً بحسب السبب. سجّل سبب الفطر واسأل عن الحالة قبل إخراج المال أو الصيام البديل.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الصيام مع سوء الخلق</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">لا تجعل الجوع عذراً للسب والخصام. الصيام مدرسة لتربية النفس وحسن التعامل.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل والتطبيق</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال النبي ﷺ: «إذا نسي فأكل وشرب فليتم صومه»، رواه البخاري (1933) ومسلم (1155) عن أبي هريرة رضي الله عنه. إذا واجهت مسألة طبية أو حالة فطر خاصة، لا تعتمد على تخمين أو إجابة عامة.</p></div>
                  </>}
                  {current.id === 'zakat' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما هي الزكاة؟ ولماذا فرضها الله؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الزكاة عبادة مالية واجبة، معناها إخراج مقدار محدد شرعاً من مال مخصوص إذا توفرت شروط الوجوب، وإعطاؤه لمن يستحقه. ليست ضريبة يضعها الناس، ولا صدقة تطوعية يخرجها الغني متى شاء؛ بل حق أوجبه الله في أموال مخصوصة.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل من القرآن</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال الله تعالى: ﴿خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِمْ بِهَا﴾ [التوبة: ١٠٣]. أي أن الزكاة سبب لتطهير النفس والمال، وتربية المسلم على البذل وعدم التعلق بالدنيا.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">ما الفرق بين الزكاة والصدقة؟</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الزكاة لها مقدار وشروط وأصناف مستحقين محددة، ولا تبرأ الذمة إلا بأدائها على وجهها. أما الصدقة التطوعية فيمكن أن تكون بأي مبلغ أو منفعة مباحة، وفي أي وقت، ولها أبواب أوسع. مثال: من وجبت عليه زكاة ماله لا يكفيه أن يشتري هدية لصديقه ويسميها زكاة.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">من هدي النبي ﷺ</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">كان رسول الله ﷺ يبعث السعاة لأخذ الصدقة، ويبين لهم أن تؤخذ من أموال الأغنياء وترد على فقرائهم. ومن أصول الباب حديث ابن عباس رضي الله عنهما في بعث معاذ إلى اليمن، وفيه بيان فرض الزكاة.</p><p className="mt-1 text-xs leading-6 text-[#668073]">صحيح البخاري (1395)، وصحيح مسلم (19)، والراوي عبد الله بن عباس رضي الله عنهما؛ واللفظ هنا تلخيص لمعنى الحديث.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الزكاة؛ منح الجليل لعليش، باب أحكام الزكاة؛ والموطأ، كتاب الزكاة. ومن أبواب الموطأ: نصاب الذهب والورق، وزكاة الحلي، وزكاة العروض والثمار.</p>
                  </>}
                  {current.id === 'zakat' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">متى تجب الزكاة؟ معنى النصاب والحول</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">لا تجب الزكاة في كل مال يمر بيد الإنسان. النصاب هو حد أدنى من المال إذا بلغه المال المعتبر بدأت أحكام الزكاة. والحول هو مرور سنة قمرية كاملة على ملك النصاب في الأموال التي يشترط فيها الحول، مثل النقد وعروض التجارة. أما الزروع والثمار والمعادن فلها أحكام ووقت وجوب مختلف.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الملك التام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">معناه أن يكون المال مملوكاً لك ملكاً حقيقياً مستقراً، لا مجرد مال أمانة عندك أو شيء تستعمله بإذن صاحبه. مثال: المال الذي أودعه صديقك عندك لا يصبح مالك لمجرد وجوده في خزانتك.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">بلوغ النصاب</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يختلف النصاب باختلاف نوع المال. ففي الذهب والفضة نصاب مقدر شرعاً، وتلحق بهما النقود المعاصرة في أحكام زكاة النقد. وفي الأنعام والزروع نصاب خاص بكل نوع. لا يجوز أن نستخدم نصاب الذهب لحساب زكاة الغنم أو المحصول الزراعي.</p><p className="mt-1 text-sm font-semibold text-[#47745B]">مثال: من يملك مبلغاً نقدياً قليلاً دون النصاب لا يخرج زكاة النقد لمجرد مرور سنة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">مرور الحول</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">في النقد وعروض التجارة يشترط مرور سنة قمرية على النصاب مع مراعاة تفاصيل المال المستفاد والديون عند المالكية. السنة القمرية أقصر من السنة الشمسية. أما الزروع والثمار فتجب زكاتها عند الحصاد، ولا تنتظر حولاً كاملاً.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">أنواع الأموال</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من أهم أبواب الزكاة: الذهب والفضة والنقود، وعروض التجارة، والإبل والبقر والغنم، والحبوب والثمار التي تجب فيها الزكاة. أما البيت الذي تسكنه، وأثاث الاستعمال، والسيارة الشخصية، فلا تجب الزكاة في عينها لمجرد امتلاكها، إلا إذا تحولت إلى مال تجارة أو دخلت في باب آخر.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تنبيه في الديون والمال المستفاد</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">المال الذي لك عند شخص آخر، والقرض الذي عليك، والميراث أو الهبة التي قبضتها، لها تفصيل خاص في المذهب المالكي. لا يصح أن نطرح كل دين من المال آلياً، ولا أن نضم كل مبلغ جديد إلى الحول نفسه بلا تفصيل.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الزكاة؛ منح الجليل شرح مختصر خليل، باب أحكام الزكاة؛ والموطأ، كتاب الزكاة، باب ما تجب فيه الزكاة ونصاب الذهب والورق.</p>
                  </>}
                  {current.id === 'zakat' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تحسب زكاة المال؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">هذه طريقة تعليمية أولية لحساب زكاة النقود والذهب والفضة وعروض التجارة، وليست طريقة واحدة لكل أنواع الأموال. لا تخلط بين زكاة النقد وزكاة الزروع أو الأنعام.</p>
                    <ol className="mt-4 space-y-3">
                      <li className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. حدّد نوع المال</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">هل هو نقود مدخرة، أم ذهب أو فضة، أم بضاعة معدة للبيع، أم محصول زراعي، أم أنعام؟ لكل نوع شروط ومقدار مختلف. لا تدخل البيت والسيارة الشخصية وأدوات العمل في قيمة عروض التجارة إذا كانت للاستعمال لا للبيع.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. تحقق من النصاب والحول</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">في النقد وما في حكمه، قارن المال بالنصاب الشرعي المعمول به، وتحقق من مرور الحول القمري مع مراعاة تفاصيل الملك والديون والمال المستفاد. استعن بجهة إفتاء موثوقة لتحديد قيمة النصاب المعاصرة، لأنها تتغير بتغير سعر الذهب أو الفضة والمعيار المعتمد.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. احسب المقدار الواجب في النقد</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">إذا تحققت شروط زكاة النقد، فالمقدار المعروف هو ربع العشر، أي ٢٫٥٪ من المال الزكوي. مثال حسابي فقط: إذا كان المال الذي وجبت فيه الزكاة ١٠٠٠٠ وحدة نقدية، فربع العشر منه ٢٥٠. المثال لا يعني أن كل من يملك هذا المبلغ تجب عليه الزكاة؛ لا بد أولاً من تحقق النصاب والحول وسائر الشروط.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. قيّم عروض التجارة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">البضاعة التي اشتريتها بقصد البيع تدخل في باب عروض التجارة، ولها تقويم عند الحول بحسب أحكام التاجر في المذهب. أما البضاعة المقتناة للاستعمال الشخصي فلا تصبح عروض تجارة لمجرد ارتفاع قيمتها.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. أخرج الزكاة بنية صحيحة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الزكاة عبادة، فتحتاج إلى نية عند الأداء أو عزل الواجب على تفصيل الفقهاء. أعطها لمستحقها، ولا تجعلها أجرة عامل أو هدية لشخص لا يستحقها شرعاً.</p></li>
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">مثال لا يغني عن الحساب الشخصي</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">تاجر لديه نقود وبضاعة للبيع وديون له وديون عليه. لا يكفي أن يضرب مجموع ما في الصندوق في ٢٫٥٪؛ بل يلزم تصنيف البضاعة والديون والمال المقبوض وغير المقبوض وفق تفصيل المذهب. لذلك ينبغي إعداد حاسبة منفصلة بعد ضبط قواعد كل حالة.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الزكاة؛ منح الجليل لعليش، شرح زكاة النقد والعروض؛ والموطأ، كتاب الزكاة. الحساب العددي هنا يشرح ربع العشر ولا يحسم وحده وجوب الزكاة.</p>
                  </>}
                  {current.id === 'zakat' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما الأموال التي تجب فيها الزكاة؟</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">النقد والذهب والفضة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تجب الزكاة في الذهب والفضة والنقود المعاصرة إذا بلغت النصاب وتوفرت الشروط. تشمل النقود ما يدخره الإنسان من عملة، مع مراعاة أحكام المال المستفاد والديون. أما الذهب الملبوس للزينة المباحة فله حكم خاص عند المالكية، فلا نساويه تلقائياً بالذهب المعد للادخار أو التجارة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">عروض التجارة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">هي السلع التي يملكها الشخص بقصد بيعها والربح منها، مثل البضاعة في متجر الملابس أو الأحذية. تُقوّم عند حلول زكاتها وفق أحكام التاجر، ولا تدخل فيها أدوات المحل وآلاته وسيارته التي يستعملها في العمل لمجرد أنها نافعة للنشاط.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الأنعام</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">للإبل والبقر والغنم أنصبة وشروط، منها العدد والحول والسوم في صورها المعروفة. والسوم معناه أن ترعى أكثر العام من غير أن تكون معلوفة غالباً. لا يصح حساب زكاة قطيع صغير أو حيوانات معدة للتجارة دون معرفة نوعها وعددها وطريقة تربيتها.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الزروع والثمار</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تجب الزكاة في أصناف من الحبوب والثمار التي بينها الفقهاء، وتجب عند الحصاد لا بعد حول كامل. ويختلف المقدار باختلاف طريقة السقي والمؤونة. قال تعالى: ﴿وَآتُوا حَقَّهُ يَوْمَ حَصَادِهِ﴾ [الأنعام: ١٤١].</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">أشياء لا تزكى لذاتها</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الدار التي تسكنها، والأثاث، والثياب، والسيارة التي تستعملها، وأدوات الحرفة لا زكاة في أعيانها لمجرد ملكها. لكن إذا اشتريت سيارة أو سلعة بقصد التجارة والبيع، انتقلت إلى حكم عروض التجارة بشروطه.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">شاهد من الموطأ</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">عقد الإمام مالك في الموطأ كتاب الزكاة أبواباً لنصاب الذهب والورق، وزكاة الحلي، وعروض التجارة، والثمار والحبوب والأنعام. ومن رواياته في حلي الاستعمال ما يدل على التفريق بين الحلي المباح المعد للبس وبين الذهب والفضة الممسوكين للادخار أو غير الاستعمال. لا نعمم حكم الحلي على كل صورة قبل معرفة الغرض والاستعمال.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الزكاة؛ منح الجليل شرح مختصر خليل؛ الموطأ، كتاب الزكاة، أبواب نصاب النقد والحلي والعروض والثمار والأنعام.</p>
                  </>}
                  {current.id === 'zakat' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">مصارف الزكاة وآداب أدائها</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">مصارف الزكاة هي الجهات التي يجوز أن تُصرف إليها، وقد حددها الله في القرآن، فلا تُعطى الزكاة لمجرد المحبة أو المجاملة إذا لم يكن الشخص من أهلها.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الأصناف الثمانية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال الله تعالى: ﴿إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ﴾ [التوبة: ٦٠]. هؤلاء هم الأصناف المذكورون في الآية، ولكل صنف تعريف وشروط في كتب الفقه.</p></div>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الفقير والمسكين</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">هما من لا يجدان ما يكفيهما على التفصيل المعروف عند الفقهاء. لا يُشترط أن يكون المحتاج متسولاً؛ فقد يكون متعففاً لا يسأل الناس.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الغارم وابن السبيل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الغارم هو من تحمل ديناً في وجه معتبر وعجز عن وفائه بشروطه. وابن السبيل هو المسافر الذي انقطعت به النفقة في سفره المباح، ولو كان غنياً في بلده، وفق التفصيل الفقهي.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">النية والتمليك</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ينوي المزكي الزكاة عند أدائها أو عزلها على الوجه المعتبر، ويعطيها لمستحقها بحيث تصل إليه ملكاً أو وفق الصورة التي يجيزها الفقه. لا يجعل الزكاة بدل راتب واجب أو أجرة عمل أو هدية لشخص لا يستحقها.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">أدب المزكي</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">يخرجها بطيب نفس، ولا يمنّ على الفقير ولا يؤذيه، ويتحرى المستحق قدر استطاعته، ولا يؤخرها بلا عذر بعد وجوبها.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">الدليل: التوبة (٦٠)، والمرجع المالكي: مختصر خليل وشروحه، باب الزكاة، والموطأ كتاب الزكاة، أبواب من يجوز له أخذ الصدقة.</p>
                  </>}
                  {current.id === 'zakat' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أخطاء شائعة في الزكاة</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">اعتبار كل ما يملكه الشخص مالاً زكوياً</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ليس كل ما تملكه تجب فيه الزكاة؛ فدار السكن والسيارة الشخصية وأثاث البيت وأدوات العمل لا تزكى لذاتها، ما لم تدخل في تجارة أو باب زكوي آخر.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">نسيان الحول القمري</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">زكاة النقد وعروض التجارة مرتبطة بحول قمري في أصلها. لا تعتمد على سنة شمسية كاملة من غير معرفة أثر ذلك في الحساب.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">حساب ٢٫٥٪ قبل التحقق من النصاب</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">النسبة وحدها لا تكفي؛ تحقق أولاً من النصاب ونوع المال والحول والملك والديون والمال المستفاد. وقد تختلف طريقة الحساب بين النقد والزرع والأنعام.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">اعتبار كل دين عليك مانعاً أو خصمه كله</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الديون لها تفصيل في المذهب بحسب نوعها وحالها والمال الذي تقابله. لا تخصم كل قسط مستقبلي آلياً من رصيدك، ولا تهمل الدين الحال الذي له أثر معتبر دون سؤال.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">دفع الزكاة لمن لا يستحقها</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">ليس كل قريب أو صديق مستحقاً للزكاة. تحقق من حاله ومن جواز دفعها إليه، ولا تجعلها هدية أو أجرة أو وفاء دين لك على وجه لا يصح.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">تأخير الزكاة بلا عذر</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">إذا وجبت الزكاة وتمكن صاحبها من أدائها، فلا يؤخرها بلا سبب معتبر. سجّل موعد حولك وتحقق من مقدار الواجب كل سنة.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">خطوة عملية</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">احتفظ بسجل يوضح تاريخ ملك النصاب، والنقد، والذهب، والبضاعة المعدة للبيع، والديون المقبوضة وغير المقبوضة. ثم اعرض المسائل الخاصة على مختص مالكي قبل إخراج الزكاة.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الزكاة؛ منح الجليل، باب أحكام الزكاة؛ الموطأ، كتاب الزكاة.</p>
                  </>}
                  {current.id === 'hajj' && lessonTopic === 'meaning' && <>
                    <h2 className="text-2xl font-black text-[#176747]">ما الحج والعمرة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الحج قصد بيت الله الحرام لأداء مناسك مخصوصة في زمن مخصوص، وهو فريضة على المسلم المستطيع مرة في العمر. والعمرة زيارة البيت الحرام بالإحرام والطواف والسعي والتحلل. والإحرام ليس مجرد لبس ثوبين؛ بل هو نية الدخول في النسك وما يترتب عليها من أحكام.</p>
                    <div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿وَلِلَّهِ عَلَى النَّاسِ حِجُّ الْبَيْتِ مَنِ اسْتَطَاعَ إِلَيْهِ سَبِيلًا﴾ [آل عمران: ٩٧]. أي أن الحج واجب على من تحققت له الاستطاعة الشرعية.</p></div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">فضل الحج المبرور</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال رسول الله ﷺ: «والحج المبرور ليس له جزاء إلا الجنة». الراوي أبو هريرة رضي الله عنه، صحيح البخاري (1773) ومسلم (1349). والحج المبرور هو الذي أُدي بإخلاص واتباع واجتناب للمعاصي والرفث والفسوق.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الحج والعمرة؛ مواهب الجليل للحطاب، باب الحج؛ والموطأ، كتاب الحج.</p>
                  </>}
                  {current.id === 'hajj' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">من يجب عليه الحج؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الاستطاعة هي القدرة على الوصول إلى مكة وأداء المناسك من غير ضرر غالب، مع توفر النفقة اللازمة للحاج ولمن تلزمه نفقتهم خلال غيابه، وأمن الطريق وإمكان السفر. ليست الاستطاعة مجرد امتلاك ثمن التذكرة.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">التكليف</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الحج فريضة على المسلم البالغ العاقل المستطيع. حج الصغير صحيح ويثاب عليه، لكنه لا يسقط عنه حجة الإسلام بعد بلوغه إذا استطاع.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">النفقة والحقوق</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تدخل في الاستطاعة نفقة السفر والرجوع وما تحتاج إليه الأسرة في غيابه. لا يترك الإنسان من يعولهم بلا نفقة، ولا يستدين ديناً يرهقه لمجرد أن يحج قبل تحقق استطاعته.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الصحة وأمن الطريق</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">ينظر إلى القدرة البدنية وأمن الطريق وإمكان الوصول. العجز الدائم له أحكام في النيابة والاستنابة تختلف عن المرض العارض الذي يرجى شفاؤه.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">أحكام سفر المرأة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">للمرأة في السفر للحج وأمن الطريق والرفقة أحكام فقهية مفصلة، وفي المذهب المالكي اعتبار الرفقة المأمونة في مواضعها. لا تختزل المسألة في جواب واحد لكل ظرف، وتراعى كذلك إجراءات السلامة والأنظمة المعمول بها.</p></div>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الحج والعمرة؛ منح الجليل ومواهب الجليل، شروط وجوب الحج والاستطاعة.</p>
                  </>}
                  {current.id === 'hajj' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف تؤدي مناسك الحج والعمرة؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">هذه خريطة عامة، وتختلف بعض الأعمال باختلاف نوع النسك: الإفراد أو القِران أو التمتع. يجب أن يعرف الحاج نوع نسكه وبرنامج حملته قبل تطبيق الخطوات.</p>
                    <ol className="mt-4 space-y-3">
                      <li className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">١. الإحرام من الميقات</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">الميقات حدّ مكاني حدده الشرع لمن أراد النسك. يتنظف ويلبس الرجل إزاراً ورداءً، وتلبس المرأة لباسها الساتر المعتاد، ثم ينوي الدخول في الحج أو العمرة ويلبي. النية هي التي تنشئ الإحرام، وليست الثياب وحدها.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٢. التلبية واجتناب المحظورات</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يلبي المحرم ويكثر من الذكر، ويجتنب محظورات الإحرام مثل إزالة الشعر والأظفار والتطيب بعد الإحرام والجماع والصيد، مع تفصيل في اللباس وما يترتب على المخالفة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٣. الطواف</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يطوف حول الكعبة سبعة أشواط، يبدأ من الحجر الأسود وينتهي إليه في كل شوط، ويجعل البيت عن يساره. لا يؤذي الناس بالمزاحمة، ولا يشترط لمس الحجر إذا تعذر ذلك.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٤. السعي</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يسعى سبعة أشواط بين الصفا والمروة، يبدأ بالصفا وينتهي بالمروة. الذهاب من الصفا إلى المروة شوط، والعودة شوط آخر.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٥. عرفة وبقية أعمال الحج</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">في الحج يقف الحاج بعرفة في زمن الوقوف الشرعي، ثم يؤدي أعمال مزدلفة ومنى والرمي والهدي والحلق أو التقصير وطواف الإفاضة وفق نوع نسكه وأحكام التقديم والتأخير. لهذه الأعمال مواقيت لا يصح اختصارها في جدول واحد لكل حالة.</p></li>
                      <li className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">٦. التحلل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">بعد أداء ما يترتب عليه التحلل، يتحلل الحاج على الصفة الشرعية ويكمل ما بقي عليه. وفي العمرة يكون التحلل بعد الإحرام والطواف والسعي بالحلق أو التقصير وفق أحكامه.</p></li>
                    </ol>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل النبوي</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال رسول الله ﷺ: «لتأخذوا مناسككم»، في حديث جابر الطويل في صفة حجة النبي ﷺ. رواه مسلم (1297) عن جابر بن عبد الله رضي الله عنه.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الحج والعمرة؛ مواهب الجليل، باب الحج؛ صحيح مسلم، كتاب الحج.</p>
                  </>}
                  {current.id === 'hajj' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">أركان الحج وواجباته عند المالكية</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الركن لا يتم الحج بدونه ولا يجبره دم، أما الواجب فترك بعضه يجبر بدم في صور مخصوصة، ولا يعني ذلك أن يتعمد الحاج تركه. وتختلف عبارات الفقهاء في عدّ بعض الأعمال، لذلك نذكر المشهور ونحيل إلى الشروح في التفصيل.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">أركان الحج</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">أركان الحج في المشهور: الإحرام، والوقوف بعرفة، وطواف الإفاضة، والسعي بين الصفا والمروة. الإحرام نية الدخول في النسك؛ والوقوف حضور بعرفة في وقته؛ وطواف الإفاضة طواف الحج؛ والسعي سبعة أشواط. ترك ركن لا يجبر بمجرد ذبح شاة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الواجبات</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">من واجبات الحج أعمال مثل المبيت بمزدلفة ومنى، ورمي الجمار، والحلق أو التقصير، وطواف القدوم في موضعه، بحسب نوع النسك وحال الحاج. وقد يجبر ترك الواجب بدم عند تحقق شروط ذلك، أما العذر والنسيان فلهما تفصيل.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">أركان العمرة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">تشترك العمرة مع الحج في الإحرام والطواف والسعي، وليس فيها وقوف بعرفة ولا مبيت مزدلفة ولا رمي الجمار. ثم يتحلل المعتمر بالحلق أو التقصير وفق أحكام المذهب.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">إذا فاتك ركن أو تركت واجباً</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">فوات الوقوف بعرفة يفوّت الحج، وترك طواف الإفاضة أو السعي له أحكام تتعلق ببقاء الإحرام حتى الإتيان به. أما ترك بعض الواجبات فقد يجبر بدم. اسأل مرشداً مالكياً فوراً واذكر نوع النسك وما وقع ومتى.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الحج؛ مواهب الجليل للحطاب، شرح الأركان والواجبات؛ منح الجليل، باب الحج والعمرة.</p>
                  </>}
                  {current.id === 'hajj' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن الحج وآدابه</h2>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">التلبية والذكر</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يكثر المحرم من التلبية والذكر والدعاء، ويستحضر أنه خرج يطلب رضا الله، لا المباهاة أو الشهرة.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الرفق بالحجاج</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">لا يؤذي الحاج غيره بالمزاحمة أو الدفع أو رفع الصوت. لا يشرع لمس الحجر الأسود إذا كان ذلك سيؤذي الناس؛ يشير إليه ويكمل طوافه.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">النفقة الطيبة والصحبة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يحرص على المال الحلال، والوفاء بالعهود، وحسن الصحبة ومساعدة الضعيف، ولا يخاصم رفقاءه أو يضيّع حقوق أهله.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">التوبة بعد الحج</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">يجعل الحج بداية للاستقامة بعد الرجوع، ومن علامات الانتفاع به أن يتحسن خلقه ويزداد حرصه على الفرائض وحقوق الناس.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F7FAF8] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">قال تعالى: ﴿فَلَا رَفَثَ وَلَا فُسُوقَ وَلَا جِدَالَ فِي الْحَجِّ﴾ [البقرة: ١٩٧]. وهي قاعدة جامعة في حفظ اللسان وترك المعصية والخصومة أثناء النسك.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الحج؛ مواهب الجليل، باب الحج؛ صحيح مسلم، حديث جابر في صفة الحج.</p>
                  </>}
                  {current.id === 'hajj' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">محظورات الإحرام وأخطاء شائعة</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">محظورات الإحرام أفعال يمنع منها من دخل في النسك، وتختلف أحكام المخالفة بحسب العمد والنسيان والجهل والضرورة ونوع الفعل.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">إزالة الشعر والأظفار</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">يمتنع المحرم من إزالة الشعر وتقليم الأظفار على التفصيل. إذا حصل ذلك سهواً أو لضرورة، فلا يفرض على نفسه فدية قبل معرفة السبب والعدد والحكم.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الطيب بعد الإحرام</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">يجتنب المحرم التطيب بعد الدخول في الإحرام. أما الطيب الذي استعمله قبل الإحرام فله تفصيل آخر، فلا تخلط بين الحالتين.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الجماع</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">الجماع من أخطر محظورات الإحرام، وقد يفسد الحج إذا وقع قبل التحلل الأول بشروطه، وتترتب عليه أحكام الإتمام والقضاء والهدي. يجب سؤال أهل العلم فور وقوعه.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">اللباس</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">للرجل أحكام في اللباس المفصل وغطاء الرأس، وللمرأة أحكام في النقاب والقفازين مع وجوب ستر بدنها بلباسها الساتر. لا يعني منع النقاب أن تكشف المرأة وجهها أمام الرجال الأجانب؛ بل تتبع التفصيل الفقهي في الستر.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">الصيد والخصام وإيذاء الناس</h3><p className="mt-2 text-sm leading-8 text-[#76562D]">يجتنب المحرم صيد البر والفسوق والجدال المؤدي للمعصية، ولا يجعل الزحام سبباً لسب الناس أو دفع الضعفاء.</p></div>
                    </div>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">إذا وقعت مخالفة</h3><p className="mt-2 text-sm leading-8 text-[#426B56]">توقف عن المخالفة وسجّل نوع الفعل وعدده ووقته وهل كان عمداً أو نسياناً أو اضطراراً، ثم اسأل مفتياً مالكياً. لا تفرض على نفسك فدية ولا تحكم بفساد النسك من التخمين.</p></div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المراجع: مختصر خليل، باب الحج؛ مواهب الجليل للحطاب، محظورات الإحرام.</p>
                  </>}
                  {(current.id === 'sale' || current.id === 'debt') && practicalTransactionTopics[current.id]?.[lessonTopic] && (() => { const topic = practicalTransactionTopics[current.id][lessonTopic]; return <><h2 className="text-2xl font-black text-[#176747]">{topic.title}</h2><div className="mt-4 space-y-3">{topic.paragraphs.map((paragraph, index) => <p key={index} className="rounded-2xl bg-[#F1F8F3] p-4 text-sm leading-8 text-[#426B56]">{paragraph}</p>)}</div><div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">المصدر والتوثيق</h3><p className="mt-2 text-xs leading-7 text-[#668073]">{topic.source}</p></div></>; })()}
                  {(current.id === 'work' || current.id === 'partnership') && workPartnershipTopics[current.id]?.[lessonTopic] && (() => { const topic = workPartnershipTopics[current.id][lessonTopic]; return <><h2 className="text-2xl font-black text-[#176747]">{topic.title}</h2><div className="mt-4 space-y-3">{topic.paragraphs.map((paragraph, index) => <p key={index} className="rounded-2xl bg-[#F1F8F3] p-4 text-sm leading-8 text-[#426B56]">{paragraph}</p>)}</div><div className="mt-4 rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">المصدر والتوثيق</h3><p className="mt-2 text-xs leading-7 text-[#668073]">{topic.source}</p></div></>; })()}
                  {current.id !== 'ghusl' && current.id !== 'wudu' && current.id !== 'tayammum' && current.id !== 'prayer' && current.id !== 'fasting' && current.id !== 'zakat' && current.id !== 'hajj' && current.id !== 'sale' && current.id !== 'debt' && current.id !== 'work' && current.id !== 'partnership' && <>
                    <h2 className="text-2xl font-black text-[#176747]">هذا الدرس قيد الإعداد</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">سيُبنى على الدليل من القرآن والسنة، ثم هدي النبي ﷺ، وما يتصل بالموضوع من روايات الموطأ، ثم الحكم المالكي من مختصر خليل وشروحه.</p>
                  </>}
                </article>
              )}
            </div>
          </section>
        )}
        <section className="mt-8 rounded-3xl border border-[#E0EEE5] bg-[#EAF5EE] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#23865E] shadow-sm"><Heart className="h-5 w-5" /></span>
            <div>
              <h3 className="font-extrabold text-[#24563E]">خطوة صغيرة كل يوم</h3>
              <p className="mt-1 text-xs leading-6 text-[#668875]">ليس المطلوب أن تقرأ كثيراً؛ المهم أن تفهم وتعمل بما تعلّمت.</p>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-[#E3EEE6] bg-white px-4 py-5 text-center text-[11px] font-medium text-[#8AA095]">
        زاد · التعليم الفقهي المبسّط · وفق المذهب المالكي
      </footer>
    </div>
  );
}
