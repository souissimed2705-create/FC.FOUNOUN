import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, Send, X, LoaderCircle, RefreshCw, Mic, MicOff } from 'lucide-react';

type SpeechAlternative = { transcript: string };
type SpeechResult = { isFinal: boolean; 0: SpeechAlternative };
type SpeechResultEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onresult: ((event: SpeechResultEvent) => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

type Source = {
  number?: number;
  title?: string;
  snippet?: string;
  work?: string;
  author?: string;
  volume?: string | number | null;
  printedPage?: string | number | null;
  digitalLocator?: string | null;
  section?: string | null;
  edition?: string | null;
  url?: string | null;
  kind?: string;
  score?: number;
};
function formatLearnerAnswer(value: string): string {
  return value.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
}

type AskResult = {
  status?: 'answered' | 'insufficient_sources' | 'out_of_scope' | 'search_unavailable' | 'answer_failed' | 'rate_limited' | 'unavailable' | 'retrieval_low_confidence' | 'technical_failure' | 'clarification_needed';
  counts?: { dardir: number; minah: number; total: number };
  answer?: string;
  clarificationQuestion?: string;
  sources?: Source[];
  error?: string;
  message?: string;
  note?: string;
  searchMode?: string;
};

export function AskInDin({ initialOpen = false, onClose }: { initialOpen?: boolean; onClose?: () => void }) {
  // Do not parse the full 10k-passage index during ordinary app startup.
  // Load it only when the learner submits the first question.
  const [available, setAvailable] = useState(true);
  const [availabilityChecked, setAvailabilityChecked] = useState(true);
  const [checking, setChecking] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [open, setOpen] = useState(initialOpen);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<AskResult | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState('');
  const [clarificationAnswers, setClarificationAnswers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechBaseTextRef = useRef('');
  const speechFinalTextRef = useRef('');
  const speechDraftTextRef = useRef('');
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const speechPulseTimeoutRef = useRef<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  const checkAvailability = useCallback(async () => {
    setChecking(true);
    setAvailabilityChecked(false);
    try {
      const response = await fetch('/api/library-search', { method: 'GET', cache: 'no-store' });
      const status = await response.json() as { searchAvailable?: boolean; searchMode?: string; answerEngineAvailable?: boolean; message?: string };
      if (!response.ok || status.searchAvailable !== true || status.searchMode !== 'internal-maliki-library' || status.answerEngineAvailable !== true) {
        throw new Error(status.message || 'الشرح الصغير للدردير ومنح الجليل');
      }
      setAvailabilityError('');
      setAvailable(true);
    } catch (error) {
      setAvailable(false);
      setAvailabilityError(error instanceof Error ? error.message : 'تعذر التحقق من مكتبة المراجع.');
    } finally {
      setAvailabilityChecked(true);
      setChecking(false);
    }
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (meterFrameRef.current !== null) {
      window.cancelAnimationFrame(meterFrameRef.current);
      meterFrameRef.current = null;
    }
    audioStreamRef.current?.getTracks().forEach(track => track.stop());
    audioStreamRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      audioStreamRef.current = stream;
      const AudioContextClass = window.AudioContext;
      if (!AudioContextClass) {
        stream.getTracks().forEach(track => track.stop());
        audioStreamRef.current = null;
        return false;
      }
      const context = new AudioContextClass();
      audioContextRef.current = context;
      if (context.state === 'suspended') await context.resume();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const measure = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i += 1) {
          const normalized = (samples[i] - 128) / 128;
          sum += normalized * normalized;
        }
        const rms = Math.sqrt(sum / samples.length);
        const level = Math.max(0, Math.min(1, (rms - 0.012) * 7.5));
        setAudioLevel(previous => previous * 0.35 + level * 0.65);
        meterFrameRef.current = window.requestAnimationFrame(measure);
      };
      measure();
      return true;
    } catch {
      stopAudioMeter();
      return false;
    }
  }, [stopAudioMeter]);

  useEffect(() => {
    if (open) void checkAvailability();
  }, [open, checkAvailability]);

  const closeDialog = useCallback(() => {
    setOpen(false);
    onClose?.();
  }, [onClose]);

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
      if (previousFocus && previousFocus !== document.body && previousFocus.isConnected) previousFocus.focus();
      else if (!initialOpen) triggerRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    stopAudioMeter();
    setListening(false);
  }, [open]);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    stopAudioMeter();
  }, [stopAudioMeter]);



  function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const speechWindow = window as SpeechWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('الإملاء الصوتي غير مدعوم في هذا المتصفح. يمكنك استعمال ميكروفون لوحة مفاتيح الهاتف.');
      return;
    }
    try {
      setVoiceError('');
      stopAudioMeter();
      const recognition = new SpeechRecognition();
      recognition.lang = 'ar';
      recognition.continuous = true;
      recognition.interimResults = true;
      speechBaseTextRef.current = question.trimEnd();
      speechFinalTextRef.current = '';
      speechDraftTextRef.current = '';
      recognition.onstart = () => {
        setListening(true);
        setVoiceError('');
        // Do not open a second microphone stream here: on Android WebView/Chrome
        // it can take audio focus away from SpeechRecognition and prevent transcripts.
        setAudioLevel(0);
      };
      recognition.onresult = event => {
        // Rebuild from the browser's complete current result list. Some Android
        // implementations revise interim results and shift resultIndex; relying
        // only on resultIndex can leave the text field empty or incomplete.
        const finalParts: string[] = [];
        const interimParts: string[] = [];
        for (let index = 0; index < event.results.length; index += 1) {
          const item = event.results[index];
          const transcript = item[0]?.transcript?.trim() || '';
          if (!transcript) continue;
          if (item.isFinal) finalParts.push(transcript);
          else interimParts.push(transcript);
        }
        const finalText = finalParts.join(' ').trim();
        const interimText = interimParts.join(' ').trim();
        speechFinalTextRef.current = finalText;
        const spoken = `${finalText} ${interimText}`.trim();
        speechDraftTextRef.current = spoken;
        // Pulse only when speech recognition receives speech; fade to idle during silence.
        if (speechPulseTimeoutRef.current !== null) window.clearTimeout(speechPulseTimeoutRef.current);
        if (spoken) {
          setAudioLevel(1);
          speechPulseTimeoutRef.current = window.setTimeout(() => {
            setAudioLevel(0);
            speechPulseTimeoutRef.current = null;
          }, 320);
        } else {
          setAudioLevel(0);
        }
        if (spoken) {
          const base = speechBaseTextRef.current;
          setQuestion(base ? `${base} ${spoken}` : spoken);
          setResult(null);
          setError('');
          setVoiceError('');
        }
      };
      recognition.onerror = event => {
        setListening(false);
        if (speechPulseTimeoutRef.current !== null) window.clearTimeout(speechPulseTimeoutRef.current);
        speechPulseTimeoutRef.current = null;
        stopAudioMeter();
        const messages: Record<string, string> = {
          'not-allowed': 'لم تسمح باستعمال الميكروفون. فعّل إذن الميكروفون للمتصفح ثم أعد المحاولة.',
          'service-not-allowed': 'خدمة التعرف على الكلام غير متاحة في هذا المتصفح.',
          'no-speech': 'لم نلتقط كلاماً. حاول الاقتراب من الميكروفون والتحدث بوضوح.',
          'network': 'خدمة تحويل الصوت إلى نص تحتاج إلى اتصال بالإنترنت حالياً.'
        };
        const code = event.error || 'unknown';
        setVoiceError(messages[code] || `تعذر تحويل الصوت إلى نص (رمز الخطأ: ${code}). يمكنك كتابة السؤال بدلاً من ذلك.`);
      };
      recognition.onend = () => {
        setListening(false);
        if (speechPulseTimeoutRef.current !== null) window.clearTimeout(speechPulseTimeoutRef.current);
        speechPulseTimeoutRef.current = null;
        stopAudioMeter();
        const spoken = (speechDraftTextRef.current || speechFinalTextRef.current).trim();
        const base = speechBaseTextRef.current;
        if (spoken) setQuestion(base ? `${base} ${spoken}` : spoken);
        else if (base) setQuestion(base);
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      stopAudioMeter();
      setListening(false);
      setVoiceError('تعذر تشغيل الإملاء الصوتي. تحقق من إذن الميكروفون ثم حاول مجدداً.');
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) closeDialog();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, closeDialog]);

  async function requestLibrary(questionText: string, answers: string[]) {
    if (!questionText.trim() || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch('/api/library-search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: questionText.trim(), clarifications: answers }),
        signal: controller.signal
      });
      const data = await response.json() as AskResult;
      if (!response.ok) throw new Error(data.message || 'تعذر إتمام الإجابة حالياً.');
      setResult(data);
      if (data.status !== 'clarification_needed') {
        setClarificationAnswers([]);
        setClarificationAnswer('');
      } else {
        setClarificationAnswer('');
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        setError('تجاوز البحث الوقت المحدد ولم يصل رد من الخدمة. انتهت المحاولة؛ أعد الإرسال بعد قليل.');
      } else {
        setError(e instanceof Error ? e.message : 'حدث خطأ غير متوقع. حاول لاحقاً.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = question.trim();
    if (!clean || loading) return;
    if (speechPulseTimeoutRef.current !== null) {
      window.clearTimeout(speechPulseTimeoutRef.current);
      speechPulseTimeoutRef.current = null;
    }
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    stopAudioMeter();
    setListening(false);
    setVoiceError('');
    setClarificationAnswers([]);
    setClarificationAnswer('');
    await requestLibrary(clean, []);
  }

  async function submitClarification() {
    const answer = clarificationAnswer.trim();
    if (!answer || !question.trim() || loading) return;
    const nextAnswers = [...clarificationAnswers, answer].slice(0, 2);
    setClarificationAnswers(nextAnswers);
    await requestLibrary(question.trim(), nextAnswers);
  }

  return (
    <>
      {!initialOpen && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="gold-3d-button flex w-full items-center justify-center gap-3 px-5 py-4 text-base font-black"
          aria-label="اسأل في الفقه المالكي"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="ask-in-din-dialog"
        >
          <MessageCircleQuestion className="h-4 w-4 shrink-0" />
          <span>اسأل في الفقه المالكي</span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[100] flex h-[100dvh] w-screen items-stretch justify-center overflow-hidden bg-white p-0"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !loading) closeDialog();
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
              </div>
              <button
                type="button"
                onClick={closeDialog}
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
                    ? 'جارٍ التحقق من مكتبة المراجع...'
                    : 'تعذر الاتصال بمكتبة المراجع'}
                </div>
                <p className="mt-1 text-xs leading-6">
                  {availabilityChecked
                    ? `${availabilityError || 'مكتبة المراجع غير متاحة حالياً.'} تأكد من اتصالك ثم أعد الفحص. لا تُعرض أي نتيجة على أنها فتوى معتمدة.`
                    : 'نتحقق من جاهزية الشرح الصغير للدردير ومنح الجليل.'}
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
                اكتب سؤالك أو تحدث عبر الميكروفون
              </label>
              <textarea
                id="ask-fiqh-question"
                value={question}
                onChange={event => {
                  setQuestion(event.target.value);
                  setResult(null);
                  setClarificationAnswers([]);
                  setClarificationAnswer('');
                  setError('');
                }}
                maxLength={1200}
                rows={4}
                placeholder="اكتب بالفصحى أو بالدارجة التونسية، ولا يشترط ضبط النحو أو الإملاء. اذكر تفاصيل المسألة..."
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 outline-none transition focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                required
                disabled={loading || result?.status === 'clarification_needed'}
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={loading}
                aria-pressed={listening}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${listening ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-white text-[#176747] hover:bg-emerald-50'}`}
              >
                {listening ? <><span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" /><span className="relative inline-flex h-3 w-3 rounded-full bg-rose-600" /></span><span className="flex h-6 items-center gap-0.5" aria-hidden="true">{[0,1,2,3,4,5,6].map((bar) => <span key={bar} className="w-1 rounded-full bg-rose-600 transition-[height] duration-75" style={{height: `${4 + audioLevel * (bar % 2 === 0 ? 22 : 15)}px`}} />)}</span><MicOff className="h-4 w-4" /> جارٍ الاستماع — اضغط للإيقاف</> : <><Mic className="h-4 w-4" /> تحدث لإملاء سؤالك</>}
              </button>
              <p className="text-xs leading-6 text-slate-500" aria-live="polite">
                {listening ? 'جارٍ تحويل كلامك إلى نص؛ ستظهر الكلمات في الخانة أثناء التعرف عليها. اضغط للإيقاف ثم راجع النص.' : 'يمكنك الكلام بالفصحى أو بالتونسية. قد يتطلب تحويل الصوت اتصالاً بالإنترنت، لا يحفظ التطبيق ملفاً صوتياً؛ وقد يعالج المتصفح الصوت عبر خدمته.'}
              </p>
              {voiceError && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">{voiceError}</p>}
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>لا تكتب معلومات شخصية لا تحتاجها المسألة.</span>
                <span>{question.length}/1200</span>
              </div>
              <button
                type="submit"
                disabled={loading || !question.trim() || result?.status === 'clarification_needed'}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#176747] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#10563a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? <><LoaderCircle className="h-4 w-4 animate-spin" /> جارٍ البحث في الشرح الصغير للدردير ومنح الجليل...</>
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
                    {result.status === 'answered' ? 'إجابة البحث في المكتبة' : result.status === 'clarification_needed' ? 'نحتاج إلى توضيح قبل الحكم' : result.status === 'retrieval_low_confidence' ? 'لم يصل البحث إلى الموضع المناسب بعد' : result.status === 'out_of_scope' ? 'السؤال خارج اختصاص هذه الأيقونة' : 'تعذر إكمال البحث'}
                  </div>
                  <p className="text-sm leading-8 text-slate-800">{result.answer ? formatLearnerAnswer(result.answer) : result.message}</p>
                  {result.status === 'clarification_needed' && (
                    <div className="mt-3 space-y-3 rounded-xl border border-emerald-200 bg-white p-3">
                      <p className="text-sm font-bold leading-7 text-[#176747]">{result.clarificationQuestion || 'أوضح لي من فضلك تفصيلاً يؤثر في الحكم.'}</p>
                      <textarea
                        value={clarificationAnswer}
                        onChange={event => setClarificationAnswer(event.target.value)}
                        rows={2}
                        maxLength={500}
                        disabled={loading}
                        placeholder="اكتب التوضيح هنا..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-7 outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => void submitClarification()}
                        disabled={loading || !clarificationAnswer.trim() || clarificationAnswers.length >= 2}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#176747] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
                      >
                        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        إرسال التوضيح ومتابعة البحث
                      </button>
                    </div>
                  )}
                </div>
                {result.note && <p className="text-xs leading-6 text-slate-500">{result.note}</p>}

                {result.sources && result.sources.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-6 text-slate-600">
                    <div className="mb-1 font-black text-slate-700">مواضع النصوص المستخرجة من المكتبة</div>
                    <ul className="space-y-2">
                      {result.sources.map((source, index) => (
                        <li key={source.url || source.title || index}>
                          {source.url ? (
                            <a href={source.url} target="_blank" rel="noreferrer" className="font-bold text-emerald-800 underline">
                              [{source.number || index + 1}] {source.title || source.url}
                            </a>
                          ) : (
                            <span className="font-bold">{source.work || source.title || 'مصدر'}</span>
                          )}
                          {source.author ? ` — ${source.author}` : ''}{source.volume ? `، الجزء ${source.volume}` : ''}{source.section ? `، ${source.section}` : ''}{source.digitalLocator ? `، الموضع ${source.digitalLocator}` : ''}{source.kind === 'matn' ? ' (المتن)' : source.kind === 'commentary' ? ' (الشرح)' : ''}
                          {source.snippet ? <p className="mt-1 text-slate-500">{source.snippet}</p> : ''}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[10px] text-slate-500">المقاطع مستخرجة آلياً؛ راجع النص والموضع في المرجع قبل اعتماد الاستدلال.</p>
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