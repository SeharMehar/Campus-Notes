'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ListChecks,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { AiChipIllustration } from '@/components/Illustrations';
import { bump, markStudyDay } from '@/lib/progress';
import { track } from '@/lib/track';

interface CourseModule {
  id: string;
  title: string;
  position: number;
  unlocked: boolean;
}

export default function ModuleSummaryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f4ff]" aria-label="Loading summary" />}>
      <ModuleSummaryContent />
    </Suspense>
  );
}

function ModuleSummaryContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const moduleId = String(id);
  const courseId = searchParams.get('courseId') || '';
  const requestKey = searchParams.get('request') || '';

  const [module, setModule] = useState<CourseModule | null>(null);
  const [courseTitle, setCourseTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [source, setSource] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function generateSummary() {
      setLoading(true);
      setError('');
      setSummary('');
      setSource('');
      setNotice('');
      setCopyMessage('');

      try {
        if (!courseId) throw new Error('The course information is missing. Return to the course and open the summary again.');

        const courseResponse = await fetch(
          `/api/course-modules?courseId=${encodeURIComponent(courseId)}`,
          { cache: 'no-store', signal: controller.signal },
        );
        const courseData = await courseResponse.json().catch(() => ({}));
        if (!courseResponse.ok) throw new Error(courseData.error || 'Unable to load this module.');

        const selectedModule = (courseData.modules as CourseModule[] | undefined)
          ?.find((item) => String(item.id) === moduleId);
        if (!selectedModule) throw new Error('This module could not be found in the selected course.');
        if (!selectedModule.unlocked) throw new Error('Complete the course access requirements before generating this summary.');
        if (cancelled) return;

        setModule(selectedModule);
        setCourseTitle(typeof courseData.course?.title === 'string' ? courseData.course.title : '');
        document.title = `Summary: ${selectedModule.title} | CampusNotes`;
        markStudyDay();

        const response = await fetch('/api/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId }),
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || 'Summary unavailable. Please try again.');
        }

        const summarySource = response.headers.get('X-Summary-Source') || 'ai';
        setSource(summarySource);
        setNotice(response.headers.get('X-Summary-Notice') || '');
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let text = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          text += decoder.decode(value, { stream: true });
          if (!cancelled) setSummary(text);
        }
        text += decoder.decode();
        if (!cancelled) setSummary(text);
        if (!text.trim()) throw new Error('The summary service returned no content. Please try again.');
        if (!cancelled && summarySource !== 'fallback') {
          track('summary_generated', { courseId, moduleId, meta: { source: summarySource } });
          bump('summaries');
        }
      } catch (generationError) {
        if (!cancelled && !controller.signal.aborted) {
          setSummary('');
          setError(generationError instanceof Error ? generationError.message : 'Summary unavailable. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const startTimer = window.setTimeout(() => {
      void generateSummary();
    }, 0);
    return () => {
      window.clearTimeout(startTimer);
      cancelled = true;
      controller.abort();
    };
  }, [attempt, courseId, moduleId, requestKey]);

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyMessage('Summary copied.');
    } catch {
      setCopyMessage('Unable to copy the summary from this browser.');
    }
  };

  const backHref = courseId
    ? `/course/${encodeURIComponent(courseId)}?module=${encodeURIComponent(moduleId)}`
    : '/student';

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-9">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="inline-flex items-center gap-2 rounded-full border border-[#e2d8f8] bg-white px-4 py-2 text-xs font-bold text-[#5e349e] shadow-sm transition hover:bg-[#f4f0ff]">
            <ArrowLeft className="h-4 w-4" /> Back to lesson
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e3d7fb] bg-[#f3eeff] px-3.5 py-1.5 text-xs font-bold text-[#7042b8]">
            <Sparkles className="h-3.5 w-3.5" /> AI Summary Generator
          </span>
        </div>

        <section className="overflow-hidden rounded-[2rem] border border-[#e8e0f7] bg-white shadow-[0_18px_48px_-24px_rgba(112,66,184,0.2)]">
          <header className="border-b border-[#efe8fb] bg-gradient-to-r from-[#ede5ff] via-[#f5efff] to-[#eaf1ff] px-5 py-7 sm:px-9 sm:py-9">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#7042b8]">
              <Sparkles className="h-4 w-4" /> Generate Summary with AI
            </p>
            <h1 className="mt-2 max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-[#28213b] sm:text-4xl">
              {module?.title.replace(/^Module\s+\d+:\s*/i, '') || 'Generating your summary'}
            </h1>
            {courseTitle && (
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#5b5370]">
                <BookOpen className="h-4 w-4 text-[#7042b8]" /> {courseTitle}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-[#5e349e]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Lesson-based summary</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5"><ListChecks className="h-3.5 w-3.5 text-[#7042b8]" /> Key ideas organized</span>
            </div>
          </header>

          <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8">
            <aside className="space-y-4">
              <div className="rounded-3xl border border-dashed border-[#c3a9ff] bg-[#faf8ff] p-5 text-center">
                <AiChipIllustration />
                <p className="mt-3 text-xs font-extrabold text-[#28213b]">Study Material Ready</p>
                <p className="mt-1 text-[11px] text-[#79718d]">Powered by CampusNotes AI</p>
                <button
                  onClick={() => setAttempt((value) => value + 1)}
                  disabled={loading}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  {summary ? 'Regenerate Summary' : 'Generate Summary'}
                </button>
              </div>

              <div className="rounded-2xl border border-[#e8e0f7] bg-white p-5">
                <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#7042b8]">
                  <ListChecks className="h-4 w-4" /> Quick Study Loop
                </p>
                <ol className="mt-3 space-y-2.5">
                  {['Scan the headings', 'Review key points', 'Take the module quiz'].map((step, index) => (
                    <li key={step} className="flex items-start gap-2.5 text-xs leading-5 text-[#5b5370]">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f3eeff] text-[10px] font-black text-[#7042b8]">{index + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </aside>

            <div className="min-w-0">
              {loading && !summary && (
                <div role="status" aria-live="polite" className="space-y-4 rounded-3xl border border-[#e8e0f7] bg-[#faf8ff] p-6 sm:p-8">
                  <p className="flex items-center gap-2 text-sm font-bold text-[#7042b8]"><Sparkles className="h-4 w-4 animate-pulse" /> Reading the lesson and building your summary…</p>
                  <div className="h-3 animate-pulse rounded bg-[#e8e0f7]" />
                  <div className="h-3 w-11/12 animate-pulse rounded bg-[#e8e0f7]" />
                  <div className="h-3 w-4/5 animate-pulse rounded bg-[#e8e0f7]" />
                  <div className="h-3 w-3/5 animate-pulse rounded bg-[#e8e0f7]" />
                </div>
              )}

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                </div>
              )}

              {source === 'fallback' && summary && (
                <div className="mb-5 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  {notice || 'The AI service is unavailable, so this is an automatic summary based on the lesson notes.'}
                </div>
              )}

              {summary && (
                <div className="rounded-3xl border border-[#e8e0f7] bg-[#faf8ff] p-5 sm:p-7">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8e0f7] pb-3">
                    <h2 className="text-base font-extrabold text-[#28213b]">Summary Result</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => void copySummary()} className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2d8f8] bg-white px-3.5 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#f3eeff]">
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                      <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2d8f8] bg-white px-3.5 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#f3eeff]">
                        <Download className="h-3.5 w-3.5" /> Print / Save PDF
                      </button>
                    </div>
                  </div>
                  <div aria-live="polite" className={`prose-ai text-[15px] leading-7 text-[#332d45] ${loading ? 'cursor-blink' : ''}`}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
                  </div>
                  {copyMessage && <p role="status" className="mt-3 text-xs font-bold text-[#7042b8]">{copyMessage}</p>}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
