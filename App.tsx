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
          <section className="mt-5 rounded-3xl border border-[#CFE8D8] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#29956D]">اختيارك للتعلّم</p>
                <h3 className="mt-1 text-xl font-black">{current.title}</h3>
                <p className="mt-2 text-sm leading-7 text-[#668073]">{current.id === 'ghusl' ? 'سيكون هذا أول درس تطبيقي: نشرح الغسل على المذهب المالكي بلغة سهلة، مع بيان الفرائض والسنن والأخطاء الشائعة.' : 'هذا الباب ضمن خطة الدروس التعليمية، وسيُبنى بالطريقة نفسها: خطوات مصوّرة، شرح صوتي مبسّط، ومراجعة قصيرة.'}</p>
              </div>
              <button aria-label="إغلاق" onClick={() => setSelected(null)} className="rounded-xl bg-[#F0F7F2] px-3 py-2 text-sm font-bold text-[#39785A]">إغلاق</button>
            </div>
            {current.id === 'wudu' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-[#DCECE1] bg-[#F1F8F3] p-4">
                  <h4 className="font-extrabold text-[#20583F]">أولاً: الدليل من القرآن الكريم</h4>
                  <p className="mt-2 text-sm font-bold leading-8 text-[#24563E]">﴿يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ فَاغْسِلُوا وُجُوهَكُمْ وَأَيْدِيَكُمْ إِلَى الْمَرَافِقِ وَامْسَحُوا بِرُءُوسِكُمْ وَأَرْجُلَكُمْ إِلَى الْكَعْبَيْنِ﴾ [المائدة: ٦].</p>
                  <p className="mt-1 text-xs leading-7 text-[#668073]">هذه الآية أصلٌ في بيان أعضاء الوضوء، ومنها نبدأ في فهم فرائضه.</p>
                </div>
                <div className="rounded-2xl border border-[#DCECE1] bg-white p-4">
                  <h4 className="font-extrabold text-[#20583F]">ثانياً: صفة وضوء رسول الله ﷺ</h4>
                  <p className="mt-2 text-sm leading-7 text-[#426B56]">روى حُمران مولى عثمان أنه رأى عثمان بن عفان رضي الله عنه يتوضأ، ثم قال عثمان إنه رأى رسول الله ﷺ يتوضأ نحو وضوئه: فغسل كفيه، وتمضمض واستنشق، وغسل وجهه ويديه إلى المرفقين، ومسح رأسه، وغسل رجليه إلى الكعبين.</p>
                  <p className="mt-2 text-[11px] font-semibold leading-6 text-[#47745B]">حديث صحيح: صحيح البخاري (159)، وصحيح مسلم (226). هذا تلخيص للحديث، لا نقل حرفي.</p>
                  <p className="mt-2 text-xs leading-7 text-[#668073]">هذا وصف نبوي عملي، ونستفيد منه صفة الوضوء، مع الرجوع إلى تفصيل الفروض والسنن في المذهب المالكي.</p>
                </div>
                <div className="rounded-2xl bg-[#F7FBF8] p-4">
                  <h4 className="font-extrabold text-[#20583F]">فرائض الوضوء السبعة عند المالكية</h4>
                  <p className="mt-1 text-xs leading-6 text-[#668073]">لا يصح الوضوء مع ترك فرض منها، ويجب استيعاب العضو الواجب غسله أو مسحه.</p>
                  <ol className="mt-3 space-y-3">
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">١</span><span className="text-sm leading-7"><strong>النية:</strong> قصد الوضوء تعبّداً، ومحلها القلب عند الشروع في غسل الوجه.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٢</span><span className="text-sm leading-7"><strong>غسل الوجه:</strong> من منابت شعر الرأس المعتاد إلى أسفل الذقن، وعرضاً من الأذن إلى الأذن، مع مراعاة تخليل اللحية الخفيفة.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٣</span><span className="text-sm leading-7"><strong>غسل اليدين إلى المرفقين:</strong> مع إدخال المرفقين في الغسل وتخليل أصابع اليدين.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٤</span><span className="text-sm leading-7"><strong>مسح جميع الرأس:</strong> مسح الرأس كله، لا الاكتفاء بمقدمة الرأس.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٥</span><span className="text-sm leading-7"><strong>غسل الرجلين إلى الكعبين:</strong> مع تعميم القدمين بالغسل.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٦</span><span className="text-sm leading-7"><strong>الدلك:</strong> إمرار اليد على العضو مع الماء أو عقبه.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٧</span><span className="text-sm leading-7"><strong>الفور (الموالاة):</strong> متابعة غسل الأعضاء مع الذكر والقدرة، من غير فصل طويل.</span></li>
                  </ol>
                </div>
                <div className="rounded-2xl border border-[#DCECE1] p-4">
                  <h4 className="font-extrabold text-[#20583F]">ومن سنن الوضوء</h4>
                  <p className="mt-2 text-xs leading-7 text-[#668073]">غسل اليدين إلى الكوعين في البداية، والمضمضة، والاستنشاق، وردّ مسح الرأس، ومسح الأذنين، وترتيب الفرائض. والترتيب بين الفرائض سنة في المشهور عند المالكية، وليس فرضاً.</p>
                  <p className="mt-2 text-[11px] leading-6 text-[#789084]">لا يعني كون هذه الأعمال سنناً تركها عمداً؛ بل نتعلم صفة الوضوء النبوي ونحرص على إتمامها.</p>
                </div>
                <div className="rounded-2xl border border-[#CFE8D8] bg-white p-4">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-[#23865E]" />
                    <h4 className="font-extrabold text-[#20583F]">اختبر فهمك</h4>
                  </div>
                  <p className="mt-2 text-sm font-bold leading-7 text-[#426B56]">ما حكم ترتيب أعضاء الوضوء الأربعة في المشهور عند المالكية؟</p>
                  <div className="mt-3 grid gap-2">
                    {[
                      { value: 'fard', label: 'فرض من فرائض الوضوء' },
                      { value: 'sunnah', label: 'سنة من سنن الوضوء' },
                      { value: 'invalid', label: 'لا أصل له في صفة الوضوء' },
                    ].map((option) => (
                      <button key={option.value} type="button" onClick={() => { setWuduAnswer(option.value); setWuduChecked(false); }} className={`rounded-xl border px-3 py-3 text-right text-sm font-semibold transition ${wuduAnswer === option.value ? 'border-[#23865E] bg-[#EAF5EE] text-[#176747]' : 'border-[#E4EEE7] bg-[#FAFCFA] text-[#426B56]'}`}>
                        <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">{wuduAnswer === option.value ? '✓' : ''}</span>
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <button type="button" disabled={!wuduAnswer} onClick={() => setWuduChecked(true)} className="mt-3 rounded-xl bg-[#176747] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">تحقّق من الإجابة</button>
                  {wuduChecked && (
                    <p className={`mt-3 rounded-xl p-3 text-sm font-semibold leading-7 ${wuduAnswer === 'sunnah' ? 'bg-[#EAF5EE] text-[#176747]' : 'bg-[#FFF5E8] text-[#94601C]'}`}>
                      {wuduAnswer === 'sunnah' ? 'إجابة صحيحة. الترتيب سنة في المشهور عند المالكية، أما الفرائض السبعة فهي النية وغسل الأعضاء ومسح الرأس والدلك والفور.' : 'ليست هذه الإجابة. الترتيب بين الفرائض سنة في المشهور عند المالكية، وليس فرضاً. راجع القائمة ثم أعد المحاولة.'}
                    </p>
                  )}
                </div>
                <p className="text-[11px] leading-6 text-[#789084]">مراجع أولية: مختصر خليل، كتاب الطهارة، باب الوضوء؛ وأسهل المدارك شرح إرشاد السالك، فصل فرائض الوضوء وسننه. الصياغة التعليمية مختصرة، وتحتاج مراجعة علمية تفصيلية قبل اعتمادها نهائياً.</p>
              </div>
            )}
            {current.id === 'prayer' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-[#DCECE1] bg-[#F1F8F3] p-4">
                  <h4 className="font-extrabold text-[#20583F]">أولاً: الصلاة فريضة في وقت معلوم</h4>
                  <p className="mt-2 text-sm font-bold leading-8 text-[#24563E]">﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا﴾ [النساء: ١٠٣].</p>
                  <p className="mt-1 text-xs leading-7 text-[#668073]">أي إن الصلاة فريضة مؤقتة بأوقات محددة، فلا نؤخرها عن وقتها من غير عذر شرعي.</p>
                </div>
                <div className="rounded-2xl border border-[#DCECE1] bg-white p-4">
                  <h4 className="font-extrabold text-[#20583F]">ثانياً: نتعلّم الصلاة من هدي النبي ﷺ</h4>
                  <p className="mt-2 text-sm leading-7 text-[#426B56]">قال رسول الله ﷺ: «صَلُّوا كما رأيتموني أُصلّي». قال ذلك لمالك بن الحويرث رضي الله عنه ومن معه، بعدما علّمهم الصلاة وأمرهم أن يعلّموا أهلهم.</p>
                  <p className="mt-2 text-[11px] font-semibold leading-6 text-[#47745B]">حديث صحيح: أخرجه البخاري (631)، وله طرق وألفاظ في الصحيحين.</p>
                  <p className="mt-2 text-xs leading-7 text-[#668073]">ومن هديه ﷺ الرفق في التعليم؛ فقد راعى شوق هؤلاء الشباب إلى أهلهم، وأوصاهم أن يرجعوا فيعلّموا أهلهم. فنتعلّم الصلاة برفق وتدرّج، ونعلّم أبناءنا من غير تعنيف.</p>
                </div>
                <div className="rounded-2xl bg-[#F7FBF8] p-4">
                  <h4 className="font-extrabold text-[#20583F]">أركان الصلاة وفرائضها في المذهب المالكي</h4>
                  <p className="mt-1 text-xs leading-6 text-[#668073]">يذكر مختصر خليل فرائض الصلاة، ومن أشهر ما يحتاج المصلي إلى معرفته منها:</p>
                  <ol className="mt-3 space-y-2.5">
                    {[
                      'النية للصلاة المعينة.',
                      'تكبيرة الإحرام، والقيام لها في صلاة الفرض للقادر.',
                      'قراءة الفاتحة للإمام والمنفرد، والقيام لها في الفرض.',
                      'الركوع والرفع منه.',
                      'السجود والرفع منه، والجلوس بين السجدتين.',
                      'الطمأنينة والاعتدال.',
                      'الجلوس للسلام، والسلام.',
                      'ترتيب أداء الفرائض على الوجه المشروع.',
                    ].map((item, index) => (
                      <li key={index} className="flex gap-3 text-sm leading-7 text-[#426B56]">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#DDF2E5] text-[11px] font-black text-[#176747]">{index + 1}</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-3 text-[11px] leading-6 text-[#789084]">هذه قائمة تعليمية مجمّعة وليست حصرًا تفصيليًا لكل فريضة أو شروط الصلاة؛ وسيأتي درس مستقل يشرح الشروط والفرائض والسنن والسجود للسهو، مع بيان التفصيل والاستثناءات من مختصر خليل وشروحه.</p>
                </div>
                <div className="rounded-2xl border border-[#CFE8D8] bg-white p-4">
                  <h4 className="font-extrabold text-[#20583F]">تذكّر قبل أن تبدأ</h4>
                  <p className="mt-2 text-sm leading-7 text-[#426B56]">تأكّد من دخول الوقت، والطهارة من الحدث والنجاسة، وستر العورة، واستقبال القبلة، ثم انوِ الصلاة المعينة وابدأ بتكبيرة الإحرام.</p>
                  <p className="mt-2 text-[11px] leading-6 text-[#789084]">هذا تذكير مختصر، وتفاصيل شروط الصلاة وأعذار العاجز والمريض لها أحكامها الخاصة.</p>
                </div>
                <p className="text-[11px] leading-6 text-[#789084]">المراجع: مختصر خليل، فصل فرائض الصلاة وسننها ومندوباتها؛ منح الجليل شرح مختصر خليل، الموضع نفسه؛ وحديث صلوا كما رأيتموني أصلي من صحيح البخاري (631).</p>
              </div>
            )}
            {current.id === 'ghusl' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-[#DCECE1] bg-[#F1F8F3] p-4">
                  <h4 className="font-extrabold text-[#20583F]">أولاً: الدليل من القرآن الكريم</h4>
                  <p className="mt-2 text-sm font-bold leading-8 text-[#24563E]">﴿وَإِنْ كُنْتُمْ جُنُبًا فَاطَّهَّرُوا﴾ [المائدة: ٦].</p>
                  <p className="mt-1 text-xs leading-7 text-[#668073]">أمر الله تعالى الجُنُبَ بالتطهّر، ومن هنا نتعلّم أصل وجوب الغسل من الجنابة.</p>
                </div>
                <div className="rounded-2xl border border-[#DCECE1] bg-white p-4">
                  <h4 className="font-extrabold text-[#20583F]">ثانياً: كيف كان رسول الله ﷺ يغتسل؟</h4>
                  <p className="mt-2 text-sm leading-7 text-[#426B56]">عن عائشة رضي الله عنها أنها وصفت غسل رسول الله ﷺ من الجنابة: كان يبدأ بغسل يديه، ثم يغسل فرجه، ويتوضأ، ثم يخلّل أصول شعره، ويصبّ الماء على رأسه، ثم يعمّم جسده بالماء.</p>
                  <p className="mt-2 text-[11px] font-semibold leading-6 text-[#47745B]">حديث صحيح: صحيح البخاري (248)، وصحيح مسلم (316). والنص هنا تلخيص لمعنى الروايتين وليس نقلاً حرفياً، وفي رواية مسلم ذكر غسل الرجلين في آخر الغسل.</p>
                  <p className="mt-2 text-xs leading-7 text-[#668073]">نتعلّم من هديه ﷺ صفة الغسل العملية، ونميّز بين ما هو فرض في المذهب المالكي وما ورد في صفة الغسل من سنن وآداب.</p>
                </div>
                <div className="rounded-2xl bg-[#F7FBF8] p-4">
                  <h4 className="font-extrabold text-[#20583F]">فرائض الغسل الخمسة في المشهور عند المالكية</h4>
                  <p className="mt-1 text-xs leading-6 text-[#668073]">هذه أركان صحة الغسل، وسنشرح كل واحد منها برسوم للأدوات والخطوات دون تصوير ذوات الأرواح.</p>
                  <ol className="mt-3 space-y-3">
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">١</span><span className="text-sm leading-7"><strong>النية:</strong> أن ينوي رفع الحدث الأكبر أو أداء فرض الغسل، وتكون عند بداية الغسل.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٢</span><span className="text-sm leading-7"><strong>تعميم ظاهر الجسد بالماء:</strong> التأكد من وصول الماء إلى جميع ظاهر البدن.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٣</span><span className="text-sm leading-7"><strong>الدلك:</strong> إمرار اليد أو ما يقوم مقامها على الجسد مع الغسل.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٤</span><span className="text-sm leading-7"><strong>تخليل الشعر:</strong> إيصال الماء إلى أصول الشعر والبشرة تحته.</span></li>
                    <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#DDF2E5] text-xs font-black text-[#176747]">٥</span><span className="text-sm leading-7"><strong>الموالاة:</strong> متابعة غسل الأعضاء دون فصل طويل، وتفصيلها مرتبط بالذكر والقدرة.</span></li>
                  </ol>
                </div>
                <div className="rounded-2xl border border-[#DCECE1] p-4">
                  <h4 className="font-extrabold text-[#20583F]">تنبيه: السنن والفضائل ليست فرائض</h4>
                  <p className="mt-2 text-xs leading-7 text-[#668073]">غسل اليدين أولاً، والمضمضة والاستنشاق، ومسح صماخ الأذنين، والبدء بالوضوء قبل إفاضة الماء: تُعرض في الدرس ضمن السنن والصفة المستحبة، ولا نخلطها بالفرائض.</p>
                </div>
                <div className="rounded-2xl border border-[#CFE8D8] bg-white p-4">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-[#23865E]" />
                    <h4 className="font-extrabold text-[#20583F]">اختبر فهمك</h4>
                  </div>
                  <p className="mt-2 text-sm font-bold leading-7 text-[#426B56]">أيّ مما يلي ليس فرضاً من فرائض الغسل الخمسة عند المالكية؟</p>
                  <div className="mt-3 grid gap-2">
                    {[
                      { value: 'intention', label: 'النية' },
                      { value: 'dalak', label: 'الدلك' },
                      { value: 'hands', label: 'غسل اليدين في بداية الغسل' },
                    ].map((option) => (
                      <button key={option.value} type="button" onClick={() => { setGhuslAnswer(option.value); setGhuslChecked(false); }} className={`rounded-xl border px-3 py-3 text-right text-sm font-semibold transition ${ghuslAnswer === option.value ? 'border-[#23865E] bg-[#EAF5EE] text-[#176747]' : 'border-[#E4EEE7] bg-[#FAFCFA] text-[#426B56]'}`}>
                        <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">{ghuslAnswer === option.value ? '✓' : ''}</span>
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <button type="button" disabled={!ghuslAnswer} onClick={() => setGhuslChecked(true)} className="mt-3 rounded-xl bg-[#176747] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">تحقّق من الإجابة</button>
                  {ghuslChecked && (
                    <p className={`mt-3 rounded-xl p-3 text-sm font-semibold leading-7 ${ghuslAnswer === 'hands' ? 'bg-[#EAF5EE] text-[#176747]' : 'bg-[#FFF5E8] text-[#94601C]'}`}>
                      {ghuslAnswer === 'hands' ? 'إجابة صحيحة. غسل اليدين أولاً من صفة الغسل وسننه، وليس واحداً من الفرائض الخمسة.' : 'ليست هذه الإجابة. النية والدلك من فرائض الغسل في المشهور عند المالكية. جرّب مرة أخرى.'}
                    </p>
                  )}
                </div>
                <p className="text-[11px] leading-6 text-[#789084]">مرجع أولي للمراجعة: أسهل المدارك شرح إرشاد السالك، كتاب الطهارة، فصل الغسل. وتُراجع الصياغة النهائية على نصوص المذهب قبل اعتماد الدرس.</p>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#F1F8F3] p-3 text-xs font-semibold leading-6 text-[#47745B]">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#269365]" />
              تُراجع الأحكام والمراجع قبل نشر الدرس، ولا يصدر التطبيق أحكاماً من دون مصدر.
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
