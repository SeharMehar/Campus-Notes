'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Copy, RefreshCw, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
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
    <Suspense fallback={<div className="min-h-screen bg-[#fbf8f3]" aria-label="Loading summary" />}>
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
          { cache: 'no-store', signal: controller.signal }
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
    <div className="flex min-h-screen flex-col bg-[#fbf8f3] font-sans text-slate-800">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Link href={backHref} className="mb-5 inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-white hover:text-[#88432c]">
          <ArrowLeft className="h-4 w-4" /> Back to module
        </Link>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-orange-900/10 bg-[#fcf1e8] px-5 py-6 sm:px-8 sm:py-8">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#a45232]">
              <Sparkles className="h-4 w-4" /> Fresh AI study summary
            </p>
            <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {module?.title.replace(/^Module\s+\d+:\s*/i, '') || 'Generating your summary'}
            </h1>
            {courseTitle && <p className="mt-2 text-sm font-medium text-slate-600">{courseTitle}</p>}
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Generated from this module’s notes now; a previously saved summary is not reused.
            </p>
          </header>

          <div className="p-5 sm:p-8">
            {loading && !summary && (
              <div role="status" aria-live="polite" className="space-y-4 py-2">
                <p className="text-sm font-semibold text-[#a45232]">Reading the lesson and building your summary…</p>
                <div className="h-3 animate-pulse rounded bg-orange-100" />
                <div className="h-3 w-11/12 animate-pulse rounded bg-orange-100" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-orange-100" />
              </div>
            )}

            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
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
              <div aria-live="polite" className={`prose-ai text-[15px] leading-7 text-slate-700 ${loading ? 'cursor-blink' : ''}`}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
              </div>
            )}

            {!loading && module && (
              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                {summary && (
                  <button onClick={() => void copySummary()} className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                    <Copy className="h-4 w-4" /> Copy summary
                  </button>
                )}
                <button onClick={() => setAttempt((value) => value + 1)} className="inline-flex items-center gap-2 rounded-full bg-[#b85c38] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#88432c]">
                  <RefreshCw className="h-4 w-4" /> {summary ? 'Generate a fresh version' : 'Try again'}
                </button>
                {copyMessage && <span role="status" className="text-xs font-semibold text-slate-500">{copyMessage}</span>}
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
