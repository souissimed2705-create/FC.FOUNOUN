import { FormEvent, useEffect, useState } from 'react';
import { MessageCircleQuestion, Send, X, BookOpen, LoaderCircle } from 'lucide-react';

type Source = {
  marker: string;
  work: string;
  author: string;
  volume?: string | number | null;
  printedPage?: string | number | null;
  section?: string | null;
  edition?: string | null;
  url?: string | null;
};
type AskResult = {
  status?: 'answered' | 'insufficient_sources';
  answer?: string;
  sources?: Source[];
  error?: string;
  message?: string;
};

export function AskInDin() {
  const [available, setAvailable] = useState(false);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<AskResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/ask', { method: 'GET', cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (active) setAvailable(data?.ready === true); })
      .catch(() => { if (active) setAvailable(false); });
    return () => { active = false; };
  }, []);

  if (!available) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = question.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: clean })
      });
      const data = await response.json() as AskResult;
      if (!response.ok) throw new Error(data.message || 'تعذر إرسال السؤال حالياً.');
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حدث خطأ غير متوقع. حاول لاحقاً.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-[#176747] transition hover:bg-emerald-100"
        aria-label="اسأل في دينك"
      >
        <MessageCircleQuestion className="h-4 w-4" />
        <span>اسأل في دينك</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="اسأل في دينك">
          <section className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7" dir="rtl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-black text-[#176747]">
                  <MessageCircleQuestion className="h-5 w-5" /> اسأل في دينك
                </div>
                <p className="mt-1 text-xs leading-6 text-slate-500">مجيب تعليمي في الفقه المالكي، يستند إلى مختصر خليل ومنح الجليل وأسهل المسالك، ويصرّح عند نقص الدليل.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full bg-slate-100 p-2 text-slate-600" aria-label="إغلاق"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="ask-fiqh-question" className="block text-sm font-bold text-slate-700">اكتب سؤالك الفقهي</label>
              <textarea
                id="ask-fiqh-question"
                value={question}
                onChange={e => setQuestion(e.target.value)}
                maxLength={1200}
                rows={4}
                placeholder="اكتب المسألة كما وقعت، واذكر التفاصيل التي قد تؤثر في الحكم..."
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 outline-none transition focus:border-emerald-500 focus:bg-white"
                required
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>لا تكتب معلومات شخصية لا تحتاجها المسألة.</span>
                <span>{question.length}/1200</span>
              </div>
              <button type="submit" disabled={loading || !question.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#176747] px-5 py-3.5 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50">
                {loading ? <><LoaderCircle className="h-4 w-4 animate-spin" /> جارٍ البحث في المراجع...</> : <><Send className="h-4 w-4" /> إرسال السؤال</>}
              </button>
            </form>
            {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{error}</p>}
            {result && (
              <div className="mt-5 space-y-4">
                <div className={result.status === 'insufficient_sources' ? 'rounded-2xl border border-amber-200 bg-amber-50 p-4' : 'rounded-2xl border border-emerald-100 bg-emerald-50 p-4'}>
                  <div className="mb-2 text-xs font-black text-slate-600">{result.status === 'insufficient_sources' ? 'لم تكفِ المراجع المتاحة' : 'الجواب'}</div>
                  <p className="whitespace-pre-wrap text-sm leading-8 text-slate-800">{result.answer}</p>
                </div>
                {!!result.sources?.length && (
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-700"><BookOpen className="h-4 w-4" /> المراجع التي استند إليها الجواب</div>
                    <ul className="space-y-3">
                      {result.sources.map(source => (
                        <li key={source.marker + source.work} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                          <div className="text-sm font-bold text-slate-800">{source.marker} {source.work}</div>
                          <div className="mt-1 text-xs leading-6 text-slate-500">{source.author}{source.volume ? '، الجزء ' + source.volume : ''}{source.printedPage ? '، الصفحة ' + source.printedPage : ''}{source.section ? '، ' + source.section : ''}</div>
                          {source.url && <a href={source.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-bold text-emerald-700 underline">فتح موضع المرجع</a>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <p className="mt-5 text-[11px] leading-6 text-slate-400">هذه خدمة تعليمية وليست بديلاً عن سؤال أهل الاختصاص في النوازل المعقدة أو الخصومات والحقوق.</p>
          </section>
        </div>
      )}
    </>
  );
}
