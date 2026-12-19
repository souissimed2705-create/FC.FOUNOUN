import React, { useState } from 'react';
import { BookOpen, Droplets, HandHeart, Moon, Sparkles, Volume2, Heart, ChevronLeft, GraduationCap, ShieldCheck, WifiOff } from 'lucide-react';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { PWAInstallBadge } from './components/PWAInstallBadge';

const worshipLessons = [
  { id: 'ghusl', title: 'الغُسل', subtitle: 'تعلّم الطهارة خطوة بخطوة', icon: Droplets, color: 'from-cyan-500 to-teal-500', status: 'البداية' },
  { id: 'wudu', title: 'الوضوء', subtitle: 'فرائضه وسننه، والتيمم في درس مستقل', icon: Sparkles, color: 'from-emerald-500 to-green-600', status: 'متاح' },
  { id: 'prayer', title: 'الصلاة', subtitle: 'أصل الصلاة وأركانها في المذهب المالكي', icon: BookOpen, color: 'from-amber-400 to-orange-500', status: 'درس تمهيدي' },
  { id: 'fasting', title: 'الصيام', subtitle: 'أحكام الصيام في الحياة اليومية', icon: Moon, color: 'from-indigo-500 to-violet-600', status: 'لاحقاً' },
  { id: 'zakat', title: 'الزكاة', subtitle: 'من تجب عليه وكيف تؤدّى', icon: HandHeart, color: 'from-sky-500 to-blue-600', status: 'لاحقاً' },
  { id: 'hajj', title: 'الحج والعمرة', subtitle: 'المناسك خطوة بخطوة', icon: GraduationCap, color: 'from-teal-500 to-cyan-600', status: 'لاحقاً' },
];

const transactionLessons = [
  { id: 'sale', title: 'البيع والشراء', subtitle: 'البيع الصحيح والبيوع الممنوعة', icon: HandHeart, color: 'from-emerald-500 to-green-600', status: 'لاحقاً' },
  { id: 'debt', title: 'الديون والقروض', subtitle: 'الحقوق والوفاء وأحكام القرض', icon: BookOpen, color: 'from-sky-500 to-blue-600', status: 'لاحقاً' },
  { id: 'work', title: 'العمل والإجارة', subtitle: 'الأجير والأجر والعقود', icon: ShieldCheck, color: 'from-amber-400 to-orange-500', status: 'لاحقاً' },
  { id: 'partnership', title: 'الشراكة والتجارة', subtitle: 'أحكام التعامل بين الشركاء', icon: Sparkles, color: 'from-cyan-500 to-teal-500', status: 'لاحقاً' },
  { id: 'family', title: 'الزواج والأسرة', subtitle: 'الحقوق والواجبات الأسرية', icon: Heart, color: 'from-rose-400 to-pink-600', status: 'لاحقاً' },
  { id: 'inheritance', title: 'الميراث والوصايا', subtitle: 'أحكام الحقوق بعد الوفاة', icon: GraduationCap, color: 'from-indigo-500 to-violet-600', status: 'لاحقاً' },
];

const mannersLessons = [
  { id: 'manners', title: 'الأخلاق والآداب', subtitle: 'أخلاق المسلم في البيت والعمل', icon: Heart, color: 'from-rose-400 to-pink-600', status: 'لاحقاً' },
];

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
                      ['mistakes','تنبيهات وأخطاء شائعة','ما ينبغي الانتباه إليه'],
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
                    <h2 className="text-2xl font-black text-[#176747]">ما هو الغُسل؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الغسل هو تعميم البدن بالماء بنية رفع الحدث الأكبر. وهو عبادة شرعها الله تعالى للطهارة.</p>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><p className="font-bold leading-8 text-[#24563E]">﴿وَإِنْ كُنْتُمْ جُنُبًا فَاطَّهَّرُوا﴾ [المائدة: ٦].</p><p className="mt-2 text-xs leading-6 text-[#668073]">هذه الآية أصل وجوب الغسل من الجنابة.</p></div>
                    <h3 className="mt-4 font-extrabold text-[#20583F]">متى يجب الغسل؟</h3>
                    <ul className="mt-2 list-disc space-y-2 pr-5 text-sm leading-7 text-[#426B56]"><li>بالجماع، ولو لم يحصل إنزال.</li><li>بخروج المني بشروطه.</li><li>بانقطاع الحيض والنفاس.</li></ul>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'water' && <>
                    <h2 className="text-2xl font-black text-[#176747]">الماء الذي نتطهّر به</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">الأصل أن الغسل والوضوء يكونان بالماء الطهور: وهو الماء الذي بقي على اسم الماء ولم تسلبه النجاسة وصف الطهورية.</p>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-[#EAF5EE] p-4"><h3 className="font-extrabold text-[#20583F]">ماء المطر والبحر والنهر والبئر</h3><p className="mt-1 text-sm leading-7 text-[#426B56]">كلها أمثلة للماء الذي يصح التطهّر به ما دام باقياً على طهوريته.</p></div>
                      <div className="rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">ماء تغيّر بشيء طاهر</h3><p className="mt-1 text-sm leading-7 text-[#426B56]">إن كان التغيّر لا يخرجه عن اسم الماء، بقي حكمه بحسب ضوابط المذهب. أما ما صار شراباً آخر كالشاي أو العصير، فلا يكون ماء وضوء وغسل.</p></div>
                      <div className="rounded-2xl bg-[#FFF7EB] p-4"><h3 className="font-extrabold text-[#8B5D20]">ماء تغيّر بنجاسة</h3><p className="mt-1 text-sm leading-7 text-[#76562D]">إذا غيّرت النجاسة لونه أو طعمه أو ريحه، فلا يصح التطهّر به. وللماء القليل والكثير تفصيل معروف في المذهب.</p></div>
                    </div>
                    <p className="mt-3 text-xs leading-6 text-[#789084]">المرجع: مختصر خليل وشروحه، كتاب الطهارة، باب المياه. هذا تلخيص تعليمي، وتفاصيل أقسام المياه تُشرح في موضعها.</p>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'method' && <>
                    <h2 className="text-2xl font-black text-[#176747]">كيف يكون الغُسل؟</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">عن عائشة رضي الله عنها أنها وصفت غسل النبي ﷺ من الجنابة: كان يغسل يديه، ثم يتوضأ، ثم يخلّل أصول شعره، ثم يصب الماء على رأسه وسائر جسده. وهذا تلخيص للحديث.</p>
                    <p className="mt-2 text-xs font-semibold text-[#47745B]">حديث صحيح: البخاري (248)، ومسلم (316).</p>
                    <ol className="mt-4 space-y-3">{['انوِ الغسل في قلبك عند البدء.','اغسل يديك وموضع الأذى.','توضأ وضوء الصلاة.','خلّل أصول الشعر حتى يصل الماء إليها.','أفض الماء على الرأس ثم عمّم ظاهر البدن.','دلّك الجسد وتفقّد المواضع التي قد يخفى عنها الماء.'].map((x,i)=><li key={i} className="flex gap-3 text-sm leading-7 text-[#426B56]"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">{i+1}</span><span>{x}</span></li>)}</ol>
                    <div className="mt-4 rounded-2xl bg-[#F1F8F3] p-4"><h3 className="font-extrabold text-[#20583F]">الدليل العملي من السنة</h3><p className="mt-2 text-sm leading-7 text-[#426B56]">قالت عائشة رضي الله عنها في وصف غسل رسول الله ﷺ: «ثم يخلّل بيده شعره حتى إذا ظن أنه قد أروى بشرته أفاض عليه الماء ثلاث مرات» بمعناه ضمن حديث صفة الغسل.</p><p className="mt-2 text-xs text-[#789084]">صحيح البخاري (248)، وصحيح مسلم (316).</p></div>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'duties' && <>
                    <h2 className="text-2xl font-black text-[#176747]">فرائض الغسل عند المالكية</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">المشهور في المذهب أن فرائض الغسل خمسة: النية، وتعميم ظاهر الجسد بالماء، والدلك، وتخليل الشعر، والفور (الموالاة) مع تفصيل شروطه.</p>
                    <p className="mt-3 text-sm leading-7 text-[#426B56]">وهذا ليس مجرد ترتيب اختاره التطبيق؛ بل هو تقرير فقهي في كتب المذهب، ومنها مختصر خليل في كتاب الطهارة، باب الغسل، وشرحه أسهل المدارك. ويُراجع لفظ كل فرض وقيوده في المصدر عند إعداد النسخة العلمية النهائية.</p>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'sunnah' && <>
                    <h2 className="text-2xl font-black text-[#176747]">سنن الغسل وآدابه</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">نتعلم من صفة غسل النبي ﷺ البدء بغسل اليدين وموضع الأذى، والوضوء قبل إفاضة الماء، وتخليل الشعر، ثم تعميم الجسد. نفرّق بين أصل الفرض وبين تفاصيل الصفة الواردة في الحديث.</p>
                    <p className="mt-3 text-sm leading-7 text-[#426B56]">والاقتداء بالنبي ﷺ يكون باتباع ما ثبت عنه، مع فهم تصنيف الفعل في المذهب المالكي: فرضاً أو سنة أو فضيلة، لا بجعل كل خطوة فرضاً.</p>
                    <p className="mt-2 text-xs text-[#789084]">الدليل: حديث عائشة رضي الله عنها، البخاري (248) ومسلم (316).</p>
                  </>}
                  {current.id === 'ghusl' && lessonTopic === 'mistakes' && <>
                    <h2 className="text-2xl font-black text-[#176747]">تنبيهات وأخطاء شائعة</h2>
                    <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-8 text-[#426B56]"><li>ترك موضع من ظاهر البدن لم يصله الماء.</li><li>عدم إيصال الماء إلى أصول الشعر.</li><li>الخلط بين فرائض الغسل وسننه.</li><li>الإسراف في الماء، وقد قال تعالى: ﴿وَلَا تُسْرِفُوا﴾ [الأنعام: ١٤١].</li></ul>
                  </>}
                  {current.id !== 'ghusl' && <>
                    <h2 className="text-2xl font-black text-[#176747]">{lessonTopic === 'meaning' ? (current.id === 'wudu' ? 'ما هو الوضوء؟' : 'ما هي الصلاة؟') : lessonTopic === 'water' ? (current.id === 'wudu' ? 'الماء الذي نتوضأ به' : 'شروط الصلاة') : lessonTopic === 'method' ? 'الصفة العملية' : lessonTopic === 'duties' ? 'الفرائض' : lessonTopic === 'sunnah' ? 'السنن والآداب' : 'تنبيهات وأخطاء شائعة'}</h2>
                    <p className="mt-3 text-sm leading-8 text-[#426B56]">هذا الموضوع سيُفصّل في صفحة مستقلة، مع الدليل من القرآن والسنة، ثم نصّ من الموطأ أو حديث ثابت يوضح هدي النبي ﷺ، ثم الحكم المالكي من مختصر خليل وشروحه.</p>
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
