import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, Send, X, LoaderCircle, RefreshCw } from 'lucide-react';
import { retrieveArabicPassages } from '../functions/api/arabic-search';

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
type SearchPassage = {
  id: string;
  text: string;
  kind: 'matn' | 'commentary';
  reviewStatus: 'pending';
  scholarlyReviewStatus: 'pending';
  source: {
    work: string;
    author: string;
    volume?: number | null;
    digitalLocator?: string | null;
    edition?: string | null;
    section?: string | null;
  };
};
type SearchIndex = {
  status: 'search-only';
  counts: { khalil: number; minah: number; total: number };
  passages: SearchPassage[];
};
function validateSearchIndex(value: unknown): SearchIndex {
  if (!value || typeof value !== 'object') {
    throw new Error('بيانات فهرس البحث غير صالحة.');
  }
  const index = value as Partial<SearchIndex>;
  if (
    index.status !== 'search-only' ||
    !Array.isArray(index.passages) ||
    !index.counts ||
    !Number.isInteger(index.counts.khalil) ||
    !Number.isInteger(index.counts.minah) ||
    !Number.isInteger(index.counts.total)
  ) {
    throw new Error('فهرس البحث غير مكتمل أو تالف.');
  }

  let khalil = 0;
  let minah = 0;
  for (const passage of index.passages) {
    if (
      !passage ||
      typeof passage.id !== 'string' ||
      !passage.id ||
      typeof passage.text !== 'string' ||
      passage.text.trim().length < 1 ||
      passage.reviewStatus !== 'pending' ||
      passage.scholarlyReviewStatus !== 'pending' ||
      !passage.source ||
      typeof passage.source.author !== 'string' ||
      typeof passage.source.digitalLocator !== 'string'
    ) {
      throw new Error('يحتوي فهرس البحث على مقطع ناقص أو غير موسوم للمراجعة.');
    }
    if (passage.source.work === 'مختصر خليل') khalil += 1;
    else if (passage.source.work === 'منح الجليل شرح مختصر خليل') minah += 1;
    else throw new Error('يحتوي فهرس البحث على مصدر غير معتمد.');
  }

  if (
    khalil === 0 ||
    minah === 0 ||
    index.counts.khalil !== khalil ||
    index.counts.minah !== minah ||
    index.counts.total !== index.passages.length ||
    index.counts.total !== khalil + minah
  ) {
    throw new Error('أعداد المقاطع لا تطابق محتوى المرجعين في الفهرس.');
  }
  return index as SearchIndex;
}

let searchIndexPromise: Promise<SearchIndex> | null = null;
function loadSearchIndex(): Promise<SearchIndex> {
  if (!searchIndexPromise) {
    searchIndexPromise = fetch('/fiqh-library/search-index.json')
      .then(response => {
        if (!response.ok) throw new Error('تعذر تحميل فهرس المرجعين.');
        return response.json() as Promise<SearchIndex>;
      })
      .then(validateSearchIndex)
      .catch(error => {
        searchIndexPromise = null;
        throw error;
      });
  }
  return searchIndexPromise;
}

type AskResult = {
  status?: 'answered' | 'insufficient_sources' | 'search_only' | 'out_of_scope';
  counts?: { khalil: number; minah: number; total: number };
  matches?: Array<{ id: string; work: string; author: string; volume?: number | null; digitalLocator?: string | null; edition?: string | null; kind: 'matn' | 'commentary'; excerpt: string; score: number; matchedTerms: string[]; reviewStatus: 'pending'; scholarlyReviewStatus: 'pending' }>;
  answer?: string;
  sources?: Source[];
  error?: string;
  message?: string;
};

export function AskInDin() {
  // Do not parse the full 10k-passage index during ordinary app startup.
  // Load it only when the learner submits the first question.
  const [available, setAvailable] = useState(true);
  const [availabilityChecked, setAvailabilityChecked] = useState(true);
  const [checking, setChecking] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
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
      const index = await loadSearchIndex();
      if (index.status !== 'search-only' || index.passages.length === 0) {
        throw new Error('فهرس البحث لا يحتوي على مقاطع قابلة للبحث.');
      }
      setAvailabilityError('');
      setAvailable(true);
    } catch (error) {
      setAvailable(false);
      setAvailabilityError(error instanceof Error ? error.message : 'تعذر التحقق من فهرس البحث.');
    } finally {
      setAvailabilityChecked(true);
      setChecking(false);
    }
  }, []);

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
      if (!response.ok) throw new Error(data.message || 'تعذر إتمام الإجابة حالياً.');
      if (data.status === 'insufficient_sources') {
        const searchResponse = await fetch('/api/library-search', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ question: clean })
        });
        if (searchResponse.ok) {
          const searchData = await searchResponse.json() as AskResult;
          setResult(searchData.status === 'search_only' || searchData.status === 'out_of_scope' ? searchData : data);
        } else {
          setResult(data);
        }
      } else {
        setResult(data);
      }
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
        className="flex w-full items-center justify-center gap-3 rounded-2xl border border-emerald-200 bg-white px-5 py-4 text-base font-black text-[#176747] shadow-sm transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        aria-label="اسأل في الفقه المالكي"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="ask-in-din-dialog"
      >
        <MessageCircleQuestion className="h-4 w-4 shrink-0" />
        <span>اسأل في الفقه المالكي</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex h-[100dvh] w-screen items-stretch justify-center overflow-hidden bg-white p-0"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !loading) setOpen(false);
          }}
        >
          <section
            ref={dialogRef}
            id="ask-in-din-dialog"
            className="h-[100dvh] min-h-0 w-full max-w-none overflow-y-auto rounded-none bg-white px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))] shadow-none sm:px-8 sm:pt-8"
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
                  <MessageCircleQuestion className="h-5 w-5" /> اسأل في الفقه المالكي
                </div>
                <p id="ask-in-din-description" className="mt-1 text-xs leading-6 text-slate-500">
                  فقه العبادات والمعاملات على المذهب المالكي. بالرجوع إلى مختصر خليل ومنح الجليل، ولا تُعرض النتائج الأولية على أنها فتاوى معتمدة قبل المراجعة العلمية.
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
                    ? 'جارٍ التحقق من فهرس البحث...'
                    : 'تعذر تحميل فهرس البحث'}
                </div>
                <p className="mt-1 text-xs leading-6">
                  {availabilityChecked
                    ? `${availabilityError || 'فهرس البحث غير متاح حالياً.'} تأكد من اتصالك ثم أعد الفحص. لا تُعرض أي نتيجة على أنها فتوى معتمدة.`
                    : 'نتحقق من تحميل فهرس مختصر خليل ومنح الجليل.'}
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
                اكتب سؤالك كما تتكلم عادةً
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
                placeholder="اكتب بالفصحى أو بالدارجة التونسية، ولا يشترط ضبط النحو أو الإملاء. اذكر تفاصيل المسألة..."
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 outline-none transition focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                required
                disabled={loading}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>لا تكتب معلومات شخصية لا تحتاجها المسألة.</span>
                <span>{question.length}/1200</span>
              </div>
              <button
                type="submit"
                disabled={loading || !question.trim()}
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
              <div className="mt-5 space-y-3" aria-live="polite">
                <div className={result.status === 'answered'
                  ? 'rounded-2xl border border-emerald-100 bg-emerald-50 p-4'
                  : 'rounded-2xl border border-amber-200 bg-amber-50 p-4'}>
                  <div className="mb-2 text-xs font-black text-slate-700">
                    {result.status === 'answered' ? 'الشرح الفقهي' : result.status === 'search_only' ? 'نتائج بحث أولي غير معتمدة' : result.status === 'out_of_scope' ? 'السؤال خارج اختصاص هذه الأيقونة' : 'لم أعثر على شواهد معتمدة كافية لهذا السؤال'}
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-8 text-slate-800">{result.answer || result.message}</p>
                </div>

                {result.status === 'search_only' && (
                  <p className="text-[11px] leading-6 text-amber-800">
                    هذه مقتطفات للبحث والمراجعة فقط، وليست أقوالاً معتمدة ولا يجوز بناء حكم فقهي عليها قبل مراجعتها في سياق المرجع.
                  </p>
                )}
                {result.status !== 'answered' && result.status !== 'out_of_scope' && result.status !== 'search_only' && (
                  <p className="text-[11px] leading-6 text-slate-500">
                    نبحث في مختصر خليل ومنح الجليل شرح مختصر خليل. قد تكون الشواهد المتعلقة بهذا السؤال غير متاحة أو ما زالت قيد المراجعة العلمية؛ لذلك لا نخمن حكماً.
                  </p>
                )}
                {result.status === 'answered' && (
                  <p className="text-[11px] leading-6 text-slate-500">
                    هذا شرح تعليمي فقهي، وليس فتوى شخصية في واقعة خاصة.
                  </p>
                )}
                {result.sources && result.sources.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-2 text-xs font-black text-slate-700">المراجع المعتمدة في هذا الشرح</div>
                    <ul className="space-y-1 text-xs leading-6 text-slate-600">
                      {result.sources.map((source, index) => (
                        <li key={source.work + index}>{source.work}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {result.status === 'search_only' && result.matches && result.matches.length > 0 && (
                  <div className="space-y-3">
                    {result.matches.map((match, index) => (
                      <article key={match.id} className="rounded-2xl border border-amber-200 bg-white p-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-800">{match.work}</span>
                          <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-900">قيد المراجعة</span>
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-8 text-slate-700">{match.excerpt}</p>
                        <div className="mt-2 text-[10px] leading-5 text-slate-500">
                          {match.digitalLocator ? `الموضع الرقمي: ${match.digitalLocator}` : 'موضع النص غير محدد'}
                          {' · '}{match.kind === 'matn' ? 'متن مختصر خليل' : 'شرح منح الجليل'}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

          </section>
        </div>
      )}
    </>
  );
}
