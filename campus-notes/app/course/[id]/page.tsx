
'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ChevronRight,
  CheckCircle,
  LockKeyhole,
  Bookmark,
  Download,
  Clock,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Toast, { type ToastMessage } from '@/components/Toast';
import TutorChat from '@/components/TutorChat';
import ModuleIllustration from '@/components/ModuleIllustration';
import { track } from '@/lib/track';
import { getLastVisit, isBookmarked, markStudyDay, setLastVisit, toggleBookmark } from '@/lib/progress';
import Link from 'next/link';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';

function markdownUrlTransform(url: string) {
  if (/^data:image\/(?:jpeg|png|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(url)) return url;

  const mermaidUrl = url.match(/^(https?:\/\/mermaid\.ink\/img\/)([A-Za-z0-9_-]+={0,2})(.*)$/i);
  if (!mermaidUrl || mermaidUrl[2].length % 4 === 1) return defaultUrlTransform(url);

  const base64 = mermaidUrl[2].replace(/-/g, '+').replace(/_/g, '/');
  const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(paddedBase64), (character) => character.charCodeAt(0));
  const source = new TextDecoder().decode(bytes);
  const horizontalSource = source.replace(/^(\s*(?:flowchart|graph)\s+)(?:TD|TB)\b/im, '$1LR');

  if (horizontalSource === source) return defaultUrlTransform(url);

  const encoded = Array.from(new TextEncoder().encode(horizontalSource), (byte) => String.fromCharCode(byte)).join('');
  const horizontalBase64 = btoa(encoded).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  return defaultUrlTransform(`${mermaidUrl[1]}${horizontalBase64}${mermaidUrl[3]}`);
}

interface Module {
  id: string;
  title: string;
  content: string | null;
  position: number;
  unlocked: boolean;
  lockReason: 'login' | 'enrollment' | 'quiz' | null;
}

interface Course {
  id: string;
  course_code?: string;
  code?: string;
  title: string;
  category?: string;
}

export default function CourseModulesPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.id as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [activeModule, setActiveModule] = useState<Module | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [accessAllowed, setAccessAllowed] = useState(true);
  const [enrollmentStatus, setEnrollmentStatus] = useState('none');
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [canSkipQuizGates, setCanSkipQuizGates] = useState(false);

  const [completedModules, setCompletedModules] = useState<string[]>([]);

  const [bookmarkState, setBookmarkState] = useState<{ moduleId: string; value: boolean } | null>(null);

  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  
  useEffect(() => {
    document.title = 'CampusNotes';
    let cancelled = false;

    async function fetchData() {
      if (!courseId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setFetchError('');

      try {
        const response = await fetch(`/api/course-modules?courseId=${encodeURIComponent(courseId)}`, { cache: 'no-store' });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Unable to load course modules.');
        const courseData = result.course as Course;
        const modulesData = (result.modules || []) as Module[];
        const authenticated = result.authenticated === true;
        const hasCourseAccess = result.hasCourseAccess === true;
        const skipQuizGates = result.canSkipQuizGates === true;
        const nextEnrollmentStatus = typeof result.enrollmentStatus === 'string' ? result.enrollmentStatus : 'none';

        if (!cancelled) {
          setCourse(courseData);
          setModules(modulesData);
          setAccessAllowed(hasCourseAccess);
          setEnrollmentStatus(nextEnrollmentStatus);
          setRequiresLogin(!authenticated);
          setCanSkipQuizGates(skipQuizGates);
          
          const wanted = new URLSearchParams(window.location.search).get('module');
          const last = getLastVisit();
          const resumeId = wanted || (last && String(last.courseId) === String(courseId) ? String(last.moduleId) : null);
          const target = modulesData.find((module) => String(module.id) === resumeId);
          const firstUnlocked = modulesData.find((module) => module.unlocked) || null;
          setActiveModule(target?.unlocked ? target : firstUnlocked);
          if (target && !target.unlocked) {
            setFetchError(target.lockReason === 'login'
              ? 'Sign in to continue to the next module.'
              : target.lockReason === 'enrollment'
                ? 'Request or receive enrollment before opening this module.'
                : 'This module is currently locked.');
          } else if (!hasCourseAccess) {
            setFetchError(!authenticated
              ? 'You can preview the first module. Sign in to continue learning.'
              : nextEnrollmentStatus === 'pending'
                ? 'Your enrollment request is waiting for teacher approval.'
                : 'You can preview the first module. Enroll or request access to continue.');
          }

          if (!courseData) {
            console.warn('Course not found for ID:', courseId);
          }

          if (modulesData.length === 0) {
            setFetchError(
              'No modules found for this course. Please check the course ID and database.'
            );
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);

        if (!cancelled) {
          setFetchError(
            error instanceof Error
              ? error.message
              : 'Unable to load course modules.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const cleanTitle = (rawTitle: string) => {
    if (!rawTitle) return '';
    return rawTitle.replace(/^Module\s+\d+:\s*/i, '');
  };

  useEffect(() => {
    if (!courseId) return;
    fetch(`/api/progress?courseId=${encodeURIComponent(courseId)}`, { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!data) return;
        const completedIds = (data.progress || [])
          .filter((row: { completed: boolean }) => row.completed)
          .map((row: { module_id: string }) => row.module_id);
        setCompletedModules(completedIds);
        try { localStorage.setItem(`progress_${courseId}`, JSON.stringify(completedIds)); } catch {}
      })
      .catch(() => setCompletedModules([]));
  }, [courseId]);

  
  useEffect(() => {
    if (!activeModule) return;
    track('module_view', { courseId, moduleId: activeModule.id });
    markStudyDay();
    setLastVisit({ courseId, moduleId: String(activeModule.id), title: activeModule.title, courseTitle: course?.title });
  }, [activeModule, course?.title, courseId]);

  const bookmarked = activeModule
    ? bookmarkState?.moduleId === String(activeModule.id)
      ? bookmarkState.value
      : isBookmarked(String(activeModule.id))
    : false;

  const handleToggleBookmark = () => {
    if (!activeModule) return;
    const moduleId = String(activeModule.id);
    const value = toggleBookmark({ moduleId, courseId, title: activeModule.title, courseTitle: course?.title });
    setBookmarkState({ moduleId, value });
    setToast({
      id: Date.now(),
      text: value ? 'Module saved to your bookmarks.' : 'Module removed from bookmarks.',
      variant: value ? 'success' : 'info',
    });
  };

  const handleTakeQuiz = () => {
    if (!activeModule) return;
    if (requiresLogin) {
      router.push('/login');
      return;
    }
    router.push(`/quiz/${activeModule.id}`);
  };

  const handleOpenSummary = () => {
    if (!activeModule) return;
    const requestKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const query = new URLSearchParams({ courseId, request: requestKey });
    router.push(`/summary/${encodeURIComponent(activeModule.id)}?${query.toString()}`);
  };

  const handleEnrollmentRequest = async () => {
    const response = await fetch('/api/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      setEnrollmentStatus(data.status);
      setFetchError(data.status === 'pending'
        ? 'Enrollment request submitted. Waiting for teacher approval.'
        : 'Enrollment active. Reloading course access.');
      if (data.status === 'active') window.location.reload();
    } else {
      setFetchError(data.error || 'Unable to request enrollment.');
    }
  };

  if (loading) {
    return (
      <div className="lavender-shell min-h-screen flex flex-col items-center justify-center gap-4">
        {}
        <img src="/logos/campusnotes-mark.svg" alt="" className="h-14 w-14 animate-pulse" />
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#7042b8] border-t-transparent"></div>
      </div>
    );
  }

  const isCurrentModuleCompleted = activeModule
    ? completedModules.includes(activeModule.id)
    : false;

  const progressPercentage =
    modules.length > 0
      ? (completedModules.length / modules.length) * 100
      : 0;

  const idx = activeModule ? modules.findIndex((m) => m.id === activeModule.id) : -1;
  const prevMod = idx > 0 ? modules[idx - 1] : null;
  const nextMod = idx >= 0 && idx < modules.length - 1 ? modules[idx + 1] : null;
  const nextLocked = !!nextMod && (
    !nextMod.unlocked ||
    (!canSkipQuizGates && (!activeModule || !completedModules.includes(activeModule.id)))
  );
  const moduleContent = activeModule?.content?.replace(/<!--[\s\S]*?-->/g, '') || '';
  const wordCount = moduleContent.trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 200));
  const goTo = (m: Module) => {
    if (!m.unlocked) {
      setFetchError(m.lockReason === 'login'
        ? 'Sign in to continue to the next module.'
        : m.lockReason === 'enrollment'
          ? 'Enrollment is required before accessing this module.'
          : 'This module is currently locked.');
      return;
    }
    const moduleIndex = modules.findIndex((item) => item.id === m.id);
    const previousModule = moduleIndex > 0 ? modules[moduleIndex - 1] : null;
    if (!canSkipQuizGates && previousModule && !completedModules.includes(previousModule.id)) {
      setFetchError('This module is currently locked.');
      return;
    }
    setFetchError('');
    setActiveModule(m);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleSaveAsPdf = async () => {
    if (!activeModule || pdfLoading) return;
    if (requiresLogin) {
      setPdfError('Sign in to download these module notes as a PDF.');
      return;
    }

    const source = document.querySelector<HTMLElement>('.course-content');
    if (!source || !source.textContent?.trim()) {
      setPdfError('The module content could not be found. Please reload and try again.');
      return;
    }

    setPdfLoading(true);
    setPdfError('');
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 17;
      const contentWidth = pageWidth - margin * 2;
      let cursorY = 22;

      const cleanPdfText = (text: string) => text
        .replace(/\u00a0/g, ' ')
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/[—–]/g, '-')
        .replace(/[^\x20-\xFF]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const addTextBlock = (
        rawText: string,
        { size = 10, bold = false, indent = 0, after = 3 }: { size?: number; bold?: boolean; indent?: number; after?: number } = {},
      ) => {
        const text = cleanPdfText(rawText);
        if (!text) return;
        pdf.setFont('helvetica', bold ? 'bold' : 'normal');
        pdf.setFontSize(size);
        pdf.setTextColor(43, 37, 33);
        const lines = pdf.splitTextToSize(text, contentWidth - indent);
        const lineHeight = size * 0.48;
        let lineIndex = 0;
        while (lineIndex < lines.length) {
          const availableLines = Math.floor((pageHeight - 18 - cursorY) / lineHeight);
          if (availableLines <= 0) {
            pdf.addPage();
            cursorY = 20;
            continue;
          }
          const pageLines = lines.slice(lineIndex, lineIndex + availableLines);
          pdf.text(pageLines, margin + indent, cursorY, { lineHeightFactor: 1.35 });
          cursorY += pageLines.length * lineHeight;
          lineIndex += pageLines.length;
          if (lineIndex < lines.length) {
            pdf.addPage();
            cursorY = 20;
          }
        }
        cursorY += after;
      };

      pdf.setProperties({ title: activeModule.title, subject: course?.title, author: 'CampusNotes' });
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.setTextColor(75, 40, 127);
      const titleLines = pdf.splitTextToSize(cleanPdfText(activeModule.title), contentWidth);
      pdf.text(titleLines, margin, cursorY);
      cursorY += titleLines.length * 9 + 2;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(96, 88, 115);
      pdf.text(cleanPdfText(`CampusNotes  ·  ${course?.title || 'University course'}`), margin, cursorY);
      cursorY += 6;
      pdf.setDrawColor(112, 66, 184);
      pdf.setLineWidth(0.7);
      pdf.line(margin, cursorY, pageWidth - margin, cursorY);
      cursorY += 8;

      const illustrationTitle = source.querySelector('figure figcaption p')?.textContent;
      if (illustrationTitle) {
        addTextBlock(`Visual guide: ${illustrationTitle}`, { size: 9, bold: true, after: 7 });
      }

      Array.from(source.children).forEach((element) => {
        const tag = element.tagName.toLowerCase();
        const text = element instanceof HTMLElement ? element.innerText : element.textContent || '';
        if (tag === 'figure') return;
        if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
          addTextBlock(text, { size: tag === 'h1' ? 16 : tag === 'h2' ? 13 : 11, bold: true, after: 4 });
        } else if (tag === 'ul' || tag === 'ol') {
          Array.from(element.children).forEach((item, index) => {
            addTextBlock(`${tag === 'ol' ? `${index + 1}.` : '-'} ${item.textContent || ''}`, { indent: 4, after: 2 });
          });
          cursorY += 2;
        } else if (tag === 'table') {
          Array.from((element as HTMLTableElement).rows).forEach((row) => {
            const cells = Array.from(row.cells).map((cell) => cell.innerText);
            addTextBlock(cells.join('  |  '), { size: 9, bold: row.querySelector('th') !== null, after: 2 });
          });
          cursorY += 3;
        } else if (tag === 'pre') {
          addTextBlock(text, { size: 9, indent: 3, after: 5 });
        } else if (tag === 'blockquote') {
          addTextBlock(text, { size: 10, indent: 5, after: 5 });
        } else if (tag === 'p') {
          addTextBlock(text, { after: 4 });
        }
      });

      const pageCount = pdf.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        pdf.setPage(page);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(120, 110, 102);
        pdf.text('CampusNotes  ·  Learn. Practise. Progress.', margin, pageHeight - 9);
        pdf.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 9, { align: 'right' });
      }

      const filename = `${cleanTitle(activeModule.title)}.pdf`.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-');
      const pdfBlob = pdf.output('blob');
      if (pdfBlob.size < 1000) throw new Error('Generated PDF is unexpectedly empty.');
      const downloadUrl = URL.createObjectURL(pdfBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      setToast({ id: Date.now(), text: `Downloaded ${filename}`, variant: 'success' });
    } catch (error) {
      console.error('PDF generation failed:', error);
      setPdfError('Could not generate the PDF. Please reload this module and try again.');
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="course-reader lavender-shell relative flex min-h-screen flex-col font-sans">
      <SiteHeader>
        <div className="hidden items-center gap-3 sm:flex">
          <span className="text-xs font-semibold text-[#605873]">{completedModules.length}/{modules.length} done</span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#e8e0f7]"><div className="h-full rounded-full bg-[#7042b8] transition-all duration-500" style={{ width: `${progressPercentage}%` }} /></div>
        </div>
        <Link href="/" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-[#5b5370] transition hover:bg-[#f4f0ff] hover:text-[#7042b8]">
          <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">All courses</span>
        </Link>
      </SiteHeader>

      <div className="flex w-full flex-1 flex-col md:flex-row">
        <aside className="course-sidebar w-full shrink-0 border-b border-[#e8e0f7] bg-white/85 backdrop-blur md:sticky md:top-[68px] md:h-[calc(100vh-68px)] md:w-[310px] md:overflow-y-auto md:border-b-0 md:border-r">
          <div className="px-5 pb-4 pt-6 sm:px-6">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#7042b8]">Course guide</p>
            <h2 className="mt-2 text-lg font-extrabold leading-6 tracking-[-0.02em] text-[#28213b]">{course?.title || 'Course'}</h2>
            <p className="mt-1.5 text-xs font-medium text-[#79718d]">{course?.course_code || course?.code || ''} <span className="px-1 text-[#d4cde4]">·</span> {modules.length} modules</p>
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-[10px] font-semibold text-[#79718d]">
                <span>Your progress</span><span>{Math.round(progressPercentage)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#efe8ff]">
                <div className="h-full rounded-full bg-[#7042b8] transition-all duration-500" style={{ width: `${progressPercentage}%` }} />
              </div>
            </div>
          </div>
          <div className="max-h-64 space-y-1 overflow-y-auto px-3 pb-4 md:max-h-none md:px-3">
            {modules.map((mod) => {
              const isActive = activeModule?.id === mod.id;
              const isCompleted = completedModules.includes(mod.id);
              const isLocked = !mod.unlocked;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => goTo(mod)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`flex w-full items-start justify-between gap-2 rounded-xl px-3.5 py-3 text-left text-[13px] leading-5 transition ${
                    isActive
                      ? 'bg-gradient-to-r from-[#7c4dff] to-[#6838b8] font-semibold text-white shadow-sm shadow-violet-200'
                      : isLocked ? 'text-[#a39ab8] hover:bg-[#faf8ff]' : 'text-[#5b5370] hover:bg-[#f4f0ff] hover:text-[#28213b]'
                  }`}
                >
                  <span className="flex min-w-0 gap-2.5">
                    <span className={`shrink-0 font-mono text-[10px] ${isActive ? 'text-violet-100' : 'text-[#8a7da8]'}`}>{String(mod.position).padStart(2, '0')}</span>
                    <span className="line-clamp-2">{cleanTitle(mod.title)}</span>
                  </span>
                  {isCompleted
                    ? <CheckCircle className={`mt-0.5 h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-[#7042b8]'}`} />
                    : isLocked
                      ? <span
                          className="mt-0.5 shrink-0 text-[#a39ab8]"
                          title={mod.lockReason === 'login' ? 'Sign in required' : mod.lockReason === 'enrollment' ? 'Enrollment required' : 'Locked'}
                        >
                          <LockKeyhole className="h-3.5 w-3.5" />
                          <span className="sr-only">
                            {mod.lockReason === 'login' ? 'Sign in required' : mod.lockReason === 'enrollment' ? 'Enrollment required' : 'Locked'}
                          </span>
                        </span>
                      : null}
                </button>
              );
            })}
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:py-8 lg:px-10">
          <div className="mx-auto max-w-[920px]">
          {fetchError && (
            <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <span>{fetchError}</span>
              {requiresLogin && !accessAllowed && (
                <Link href="/login" className="rounded-full bg-[#7042b8] px-4 py-2 text-xs font-bold text-white">
                  Sign in to continue
                </Link>
              )}
              {!requiresLogin && !accessAllowed && enrollmentStatus !== 'pending' && (
                <button type="button" onClick={handleEnrollmentRequest} className="rounded-full bg-[#7042b8] px-4 py-2 text-xs font-bold text-white">
                  Request / enroll
                </button>
              )}
            </div>
          )}

          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#79718d]">
            <Link href="/" className="transition hover:text-[#7042b8]">Home</Link>
            <ChevronRight className="h-3 w-3 text-[#d4cde4]" />
            <span className="max-w-[200px] truncate">{course?.title || 'Course'}</span>
            <ChevronRight className="h-3 w-3 text-[#d4cde4]" />
            <span className="text-[#7042b8]">Module {activeModule?.position}</span>
          </nav>

          <div className="rounded-3xl border border-[#e8e0f7] bg-white px-5 py-5 shadow-sm sm:px-7 sm:py-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7042b8]">
                  Module {String(activeModule?.position || 1).padStart(2, '0')}
                </p>
                <h1 className="mt-2 text-[1.7rem] font-extrabold leading-tight tracking-[-0.03em] text-[#28213b] sm:text-3xl">
                  {activeModule ? cleanTitle(activeModule.title) : 'Choose a module'}
                </h1>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => prevMod && goTo(prevMod)}
                  disabled={!prevMod}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e2d8f8] text-[#5b5370] transition hover:border-[#7042b8] hover:text-[#7042b8] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous module"
                  title="Previous module"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => nextMod && goTo(nextMod)}
                  disabled={!nextMod || nextLocked}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e2d8f8] text-[#5b5370] transition hover:border-[#7042b8] hover:text-[#7042b8] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next module"
                  title="Next module"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs font-medium text-[#79718d]">
              <Clock className="h-3.5 w-3.5" />
              {readingMinutes} min read <span className="text-[#d4cde4]">·</span> {wordCount} words
              {isCurrentModuleCompleted && <span className="ml-1 inline-flex items-center gap-1 font-semibold text-[#7042b8]"><CheckCircle className="h-3.5 w-3.5" /> Completed</span>}
            </p>
            <div className="no-print mt-5 flex flex-wrap gap-2 border-t border-[#f0ebfa] pt-4">
              <button
                type="button"
                onClick={handleOpenSummary}
                disabled={!activeModule}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-95 disabled:pointer-events-none disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" /> AI summary
              </button>
              <button onClick={handleToggleBookmark} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition ${bookmarked ? 'border-[#c3a9ff] bg-[#f3eeff] text-[#5e349e]' : 'border-[#e2d8f8] bg-white text-[#5b5370] hover:bg-[#faf8ff]'}`} aria-pressed={bookmarked}>
                <Bookmark className="h-3.5 w-3.5" fill={bookmarked ? 'currentColor' : 'none'} /> {bookmarked ? 'Saved' : 'Save module'}
              </button>
              <button onClick={() => void handleSaveAsPdf()} disabled={pdfLoading} className="inline-flex items-center gap-2 rounded-full border border-[#e2d8f8] bg-white px-4 py-2.5 text-xs font-bold text-[#5b5370] transition hover:bg-[#faf8ff] disabled:opacity-50">
                <Download className="h-3.5 w-3.5" /> {pdfLoading ? 'Preparing PDF…' : 'Download PDF'}
              </button>
            </div>
            {pdfError && (
              <p className="no-print mt-2 text-xs font-semibold text-rose-700" role="alert">
                {pdfError} {requiresLogin && <Link href="/login" className="underline">Sign in</Link>}
              </p>
            )}
          </div>

            <article className="course-content mt-5 min-h-[360px] rounded-3xl border border-[#e8e0f7] bg-white px-5 py-6 text-[15px] leading-7 text-[#28213b] shadow-sm sm:px-9 sm:py-8">
              {moduleContent.trim() ? (
                <>
                <ModuleIllustration title={cleanTitle(activeModule?.title || '')} courseTitle={course?.title} />
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  urlTransform={markdownUrlTransform}
                  components={{
                    h1: ({ ...props }) => (
                      <h1
                        className="mt-8 mb-4 border-b-2 border-[#7042b8] pb-3 text-[24px] font-black text-[#28213b]"
                        {...props}
                      />
                    ),
                    h2: ({ ...props }) => (
                      <h2
                        className="mt-7 mb-3 text-[20px] font-extrabold text-[#28213b]"
                        {...props}
                      />
                    ),
                    h3: ({ ...props }) => (
                      <h3
                        className="mt-5 mb-2 text-[17px] font-bold text-[#5e349e]"
                        {...props}
                      />
                    ),
                    p: ({ ...props }) => (
                      <p
                        className="mb-4 text-[15px] leading-7 text-[#48415c]"
                        {...props}
                      />
                    ),
                    ul: ({ ...props }) => (
                      <ul
                        className="my-4 ml-5 list-disc space-y-2 text-[15px] leading-7 text-[#48415c] marker:text-[#7042b8]"
                        {...props}
                      />
                    ),
                    ol: ({ ...props }) => (
                      <ol
                        className="my-4 ml-5 list-decimal space-y-2 text-[15px] leading-7 text-[#48415c] marker:font-black marker:text-[#7042b8]"
                        {...props}
                      />
                    ),
                    li: ({ ...props }) => (
                      <li className="pl-1 text-[#48415c]" {...props} />
                    ),
                    blockquote: ({ ...props }) => (
                      <blockquote
                        className="my-5 rounded-r-xl border-l-4 border-[#7042b8] bg-[#f6f2ff] px-5 py-4 text-[#48415c]"
                        {...props}
                      />
                    ),
                    hr: ({ ...props }) => (
                      <hr className="my-7 h-px border-0 bg-gradient-to-r from-transparent via-[#c3a9ff] to-transparent" {...props} />
                    ),
                    table: ({ ...props }) => (
                      <div className="my-6 overflow-x-auto rounded-xl border-2 border-[#e3d7fb] shadow-sm">
                        <table
                          className="min-w-full border-collapse text-sm"
                          {...props}
                        />
                      </div>
                    ),
                    thead: ({ ...props }) => (
                      <thead className="bg-[#7042b8] text-white" {...props} />
                    ),
                    tbody: ({ ...props }) => (
                      <tbody className="divide-y divide-[#f0ebfa] bg-white" {...props} />
                    ),
                    tr: ({ ...props }) => (
                      <tr className="transition-colors even:bg-[#faf8ff] hover:bg-[#f3eeff]" {...props} />
                    ),
                    th: ({ ...props }) => (
                      <th
                        className="border-r border-white/25 px-4 py-3 text-left text-xs font-black uppercase tracking-wider last:border-r-0"
                        {...props}
                      />
                    ),
                    td: ({ ...props }) => (
                      <td
                        className="border-r border-[#f0ebfa] px-4 py-3 align-top text-[14px] text-[#48415c] last:border-r-0"
                        {...props}
                      />
                    ),
                    a: ({ ...props }) => (
                      <a
                        className="font-bold text-[#7042b8] underline decoration-[#c3a9ff] underline-offset-4 hover:text-[#5e349e]"
                        target="_blank"
                        rel="noreferrer"
                        {...props}
                      />
                    ),
                    img: ({ ...props }) => (
                      <span className="my-7 block overflow-hidden rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-2 shadow-sm">
                        <img
                          className="mx-auto max-h-[560px] w-full rounded-xl object-contain"
                          loading="lazy"
                          {...props}
                          alt={props.alt || ''}
                        />
                      </span>
                    ),
                    pre: ({ ...props }) => (
                      <pre
                        className="my-5 overflow-x-auto rounded-2xl border-2 border-[#e3d7fb] bg-[#f7f4ff] p-4 text-xs text-[#332d45] shadow-sm"
                        {...props}
                      />
                    ),
                    code: ({ className, children, ...props }) => (
                      <code
                        className={`${className || ''} ${className ? 'font-mono' : 'rounded bg-[#f2eff8] px-1.5 py-0.5 font-mono text-xs text-[#4b287f]'}`}
                        {...props}
                      >
                        {children}
                      </code>
                    ),
                  }}
                >
                  {moduleContent}
                </ReactMarkdown>
                </>
              ) : (
                <p className="text-[#a39ab8]">
                  {activeModule
                    ? 'No content uploaded for this module yet.'
                    : 'Select a module to view its content.'}
                </p>
              )}
            </article>

          <div className="no-print mt-5 flex flex-col gap-3 rounded-3xl border border-[#e8e0f7] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <button onClick={() => prevMod && goTo(prevMod)} disabled={!prevMod} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e2d8f8] px-4 py-2.5 text-xs font-bold text-[#5b5370] transition hover:bg-[#faf8ff] disabled:cursor-not-allowed disabled:opacity-40">
              <ArrowLeft className="h-4 w-4" /> Previous module
            </button>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={handleTakeQuiz} disabled={!activeModule} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50">
                {canSkipQuizGates ? 'Practice quiz' : requiresLogin ? 'Sign in for quiz' : isCurrentModuleCompleted ? 'Retake quiz' : 'Take required quiz'}
              </button>
              <button onClick={() => router.push(`/flashcards/${activeModule?.id ?? courseId}`)} disabled={!activeModule} className="inline-flex items-center gap-2 rounded-full border border-[#e2d8f8] px-4 py-2.5 text-xs font-bold text-[#5b5370] transition hover:border-[#7042b8] hover:text-[#7042b8] disabled:opacity-50">
                <Sparkles className="h-4 w-4" /> Flashcards
              </button>
            </div>
            <button onClick={() => nextMod && goTo(nextMod)} disabled={!nextMod || nextLocked} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e2d8f8] px-4 py-2.5 text-xs font-bold text-[#5b5370] transition hover:bg-[#faf8ff] disabled:cursor-not-allowed disabled:opacity-40">
              Next module <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          </div>
        </main>
      </div>

      {activeModule && <TutorChat key={String(activeModule.id)} moduleId={String(activeModule.id)} courseId={courseId} moduleTitle={cleanTitle(activeModule.title)} />}
      <Toast toast={toast} onClose={() => setToast(null)} />
      <SiteFooter />
    </div>
  );
}
