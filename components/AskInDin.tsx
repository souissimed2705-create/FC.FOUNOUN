import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, Send, X, LoaderCircle, RefreshCw } from 'lucide-react';

type Source = {
  work: string;
  author: string;
  volume?: string | number | null;
  printedPage?: string | number | null;
  digitalLocator?: string | null;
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
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<AskResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  const checkAvailability = useCallback(async () => {
    setChecking(true);
    setAvailabilityChecked(false);
    try {
      const response = await fetch('/api/ask', { method: 'GET', cache: 'no-store' });
      const data = response.ok ? await response.json() as { ready?: boolean } : null;
      setAvailable(data?.ready === true);
    } catch {
      setAvailable(false);
    } finally {
      setAvailabilityChecked(true);
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkAvailability();
  }, [checkAvailability]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const firstField = dialogRef.current?.querySelector<HTMLElement>(
      'textarea:not([disabled]), button:not([disabled]), input:not([disabled])'
    );
    firstField?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
      else triggerRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = question.trim();
    if (!clean || loading || !available) return;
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
      if (data.status !== 'answered' && data.status !== 'insufficient_sources') {
        throw new Error(data.message || 'وصل رد غير مكتمل من خدمة الأسئلة.');
      }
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
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-[#176747] transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        aria-label="اسأل في دينك"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="ask-in-din-dialog"
      >
        <MessageCircleQuestion className="h-4 w-4 shrink-0" />
        <span className="sm:hidden">اسأل</span>
        <span className="hidden sm:inline">اسأل في دينك</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !loading) setOpen(false);
          }}
        >
          <section
            ref={dialogRef}
            id="ask-in-din-dialog"
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7"
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ask-in-din-title"
            aria-describedby="ask-in-din-description"
            onKeyDown={event => {
              if (event.key !== 'Tab') return;
              const focusable = Array.from(
                event.currentTarget.querySelectorAll<HTMLElement>(
                  'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
              );
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (!event.currentTarget.contains(document.activeElement)) {
                event.preventDefault();
                first.focus();
              } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div id="ask-in-din-title" className="flex items-center gap-2 text-lg font-black text-[#176747]">
                  <MessageCircleQuestion className="h-5 w-5" /> اسأل في دينك
                </div>
                <p id="ask-in-din-description" className="mt-1 text-xs leading-6 text-slate-500">
                  مجيب تعليمي في الفقه المالكي، يستند إلى مختصر خليل ومنح الجليل، ويصرّح عند نقص الدليل.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={loading}
                className="rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!available && (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900" role="status" aria-live="polite">
                <div className="font-extrabold">
                  {checking || !availabilityChecked
                    ? 'جارٍ التحقق من جاهزية المراجع...'
                    : 'الأيقونة جاهزة، والمجيب العلمي قيد الاستكمال'}
                </div>
                <p className="mt-1 text-xs leading-6">
                  {availabilityChecked
                    ? 'لن نقبل الأسئلة أو نولّد أجوبة قبل اعتماد النصوص الفقهية والتحقق من مواضعها في مختصر خليل ومنح الجليل؛ حتى لا يظهر جواب غير موثّق.'
                    : 'نتحقق من اتصال خدمة المراجع قبل إتاحة إرسال السؤال.'}
                </p>
                {availabilityChecked && (
                  <button
                    type="button"
                    onClick={() => void checkAvailability()}
                    disabled={checking}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    {checking ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    إعادة فحص الجاهزية
                  </button>
                )}
              </div>
            )}

            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="ask-fiqh-question" className="block text-sm font-bold text-slate-700">
                اكتب سؤالك الفقهي
              </label>
              <textarea
                id="ask-fiqh-question"
                value={question}
                onChange={event => {
                  setQuestion(event.target.value);
                  setResult(null);
                  setError('');
                }}
                maxLength={1200}
                rows={4}
                placeholder="اكتب المسألة كما وقعت، واذكر التفاصيل التي قد تؤثر في الحكم..."
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 outline-none transition focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                required
                disabled={!available || loading}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>لا تكتب معلومات شخصية لا تحتاجها المسألة.</span>
                <span>{question.length}/1200</span>
              </div>
              <button
                type="submit"
                disabled={!available || loading || !question.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#176747] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#10563a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? <><LoaderCircle className="h-4 w-4 animate-spin" /> جارٍ البحث في المراجع...</>
                  : <><Send className="h-4 w-4" /> إرسال السؤال</>}
              </button>
            </form>

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">
                {error}
              </p>
            )}

            {result && (
              <div className="mt-5 space-y-4" aria-live="polite">
                <div className={result.status === 'insufficient_sources'
                  ? 'rounded-2xl border border-amber-200 bg-amber-50 p-4'
                  : 'rounded-2xl border border-emerald-100 bg-emerald-50 p-4'}>
                  {result.status === 'insufficient_sources' && (
                    <div className="mb-2 text-xs font-black text-slate-600">لم تكفِ المراجع المتاحة</div>
                  )}
                  <p className="whitespace-pre-wrap text-sm leading-8 text-slate-800">{result.answer}</p>
                </div>
              </div>
            )}

            <p className="mt-5 text-[11px] leading-6 text-slate-400">
              هذه خدمة تعليمية وليست بديلاً عن سؤال أهل الاختصاص في النوازل المعقدة أو الخصومات والحقوق.
            </p>
          </section>
        </div>
      )}
    </>
  );
}
