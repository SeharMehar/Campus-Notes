'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  GraduationCap,
  RefreshCw,
  Search,
} from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import Toast, { type ToastMessage } from '@/components/Toast';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';
import { NotePreviewThumb, WelcomeBannerIllustration } from '@/components/Illustrations';

interface Student {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface Course {
  id: string;
  title: string;
  code?: string;
  category?: string;
  enrollment_type?: string;
}

interface Enrollment {
  id: string;
  course_id: string;
  status: string;
  type: string;
}

interface ProgressRecord {
  course_id: string;
  module_id: string;
  completed: boolean;
}

interface QuizAttempt {
  course_id: string;
  module_id: string;
  score: number;
  passed: boolean;
  attempted_at: string;
}

interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  position: number;
}

export default function StudentDashboard() {
  const router = useRouter();
  const [student, setStudent] = useState<Student | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseModules, setCourseModules] = useState<CourseModule[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastSeqRef = useRef(0);
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);

  const loadDashboard = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setLoadError('');

    try {
      const sessionResponse = await fetch('/api/auth/session', { cache: 'no-store' });
      const sessionData = await sessionResponse.json().catch(() => ({}));
      if (sessionResponse.status === 401) {
        router.replace('/login');
        return;
      }
      if (!sessionResponse.ok) throw new Error(sessionData.error || 'Unable to verify your account.');

      const currentStudent = sessionData.user as Student;
      if (currentStudent.role === 'ADMIN') {
        router.replace('/admin');
        return;
      }
      if (currentStudent.role === 'TEACHER') {
        router.replace('/teacher');
        return;
      }
      if (currentStudent.role === 'CREATOR') {
        router.replace('/creator');
        return;
      }
      if (currentStudent.role !== 'STUDENT') {
        throw new Error('This dashboard is available to student accounts.');
      }

      const [catalogResponse, enrollmentResponse, progressResponse] = await Promise.all([
        fetch('/api/course-catalog', { cache: 'no-store' }),
        fetch('/api/enrollments', { cache: 'no-store' }),
        fetch('/api/progress', { cache: 'no-store' }),
      ]);
      const catalogData = await catalogResponse.json().catch(() => ({}));
      if (!catalogResponse.ok) throw new Error(catalogData.error || 'Unable to load the course catalog.');

      const enrollmentData = await enrollmentResponse.json().catch(() => ({}));
      if (!enrollmentResponse.ok) throw new Error(enrollmentData.error || 'Unable to load your courses.');
      const progressData = await progressResponse.json().catch(() => ({}));
      if (!progressResponse.ok) throw new Error(progressData.error || 'Unable to load your learning progress.');

      setStudent(currentStudent);
      setCourses((catalogData.courses || []).map((course: Course) => ({ ...course, id: String(course.id) })));
      setCourseModules((catalogData.modules || []).map((courseModule: CourseModule) => ({
        ...courseModule,
        id: String(courseModule.id),
        course_id: String(courseModule.course_id),
      })));
      setEnrollments(enrollmentData.enrollments || []);
      setProgress(progressData.progress || []);
      setAttempts(progressData.attempts || []);
    } catch (error) {
      console.error('Unable to load the student dashboard:', error);
      setLoadError(error instanceof Error ? error.message : 'Unable to load your dashboard.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    document.title = 'Student Dashboard | CampusNotes';
    const timer = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const enrollmentByCourse = useMemo(
    () => new Map(enrollments.map((enrollment) => [String(enrollment.course_id), enrollment])),
    [enrollments],
  );
  const courseCards = useMemo(() => courses
    .map((course) => {
      const enrollment = enrollmentByCourse.get(course.id);
      const status = enrollment?.status || (course.enrollment_type === 'self' ? 'self' : 'none');
      const enrolled = status === 'active' || status === 'approved' || course.enrollment_type === 'self';
      const modules = courseModules
        .filter((courseModule) => courseModule.course_id === course.id)
        .sort((left, right) => left.position - right.position);
      const completedIds = new Set(
        progress
          .filter((record) => String(record.course_id) === course.id && record.completed)
          .map((record) => String(record.module_id)),
      );
      const passedIds = new Set(
        attempts
          .filter((attempt) => String(attempt.course_id) === course.id && attempt.passed)
          .map((attempt) => String(attempt.module_id)),
      );
      const total = modules.length;
      const completed = completedIds.size;
      const unlocked = modules.filter((_, index) =>
        enrolled && modules.slice(0, index).every((courseModule) => passedIds.has(courseModule.id)),
      ).length;
      return {
        ...course,
        status,
        enrolled,
        completed,
        total,
        pending: Math.max(0, unlocked - completed),
        locked: Math.max(0, total - unlocked),
        percentage: total ? Math.round((completed / total) * 100) : 0,
      };
    })
    .filter((course) => course.enrolled)
    .filter((course) => !searchQuery.trim() || `${course.title} ${course.code || ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())),
  [attempts, courses, courseModules, enrollmentByCourse, progress, searchQuery]);

  const pendingEnrollments = useMemo(
    () => enrollments.filter((enrollment) => enrollment.status === 'pending')
      .map((enrollment) => ({
        ...enrollment,
        course: courses.find((course) => course.id === String(enrollment.course_id)),
      }))
      .filter((enrollment) => enrollment.course),
    [courses, enrollments],
  );

  const availableCourses = useMemo(() => courses.filter((course) => {
    const enrolled = enrollmentByCourse.get(course.id);
    return !enrolled && course.enrollment_type === 'approval';
  }), [courses, enrollmentByCourse]);

  const completedModules = courseCards.reduce((sum, course) => sum + course.completed, 0);
  const totalEnrolledModules = courseCards.reduce((sum, course) => sum + course.total, 0);
  const overallProgress = totalEnrolledModules
    ? Math.round((completedModules / totalEnrolledModules) * 100)
    : 0;
  const quizAverage = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + Number(attempt.score), 0) / attempts.length)
    : null;
  const recentAttempts = useMemo(() => [...attempts]
    .sort((left, right) => Date.parse(right.attempted_at) - Date.parse(left.attempted_at))
    .slice(0, 4), [attempts]);
  const firstName = student?.name.trim().split(/\s+/)[0];

  const requestEnrollment = async (course: Course) => {
    setBusyCourseId(course.id);
    setNotice('');
    try {
      const response = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: course.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to request course access.');
      const msg = result.status === 'pending'
        ? `Your request for ${course.title} was sent to the teacher.`
        : `You are enrolled in ${course.title}.`;
      setNotice(msg);
      toastSeqRef.current += 1;
      setToast({ id: toastSeqRef.current, text: msg, variant: 'success' });
      await loadDashboard(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to request course access.';
      setNotice(msg);
      toastSeqRef.current += 1;
      setToast({ id: toastSeqRef.current, text: msg, variant: 'error' });
    } finally {
      setBusyCourseId(null);
    }
  };

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader
        center={
          <label className="flex w-full max-w-[360px] items-center gap-2 rounded-full border border-[#e3d7fb] bg-[#faf8ff] px-4 py-2 focus-within:border-[#7042b8] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#8356cf]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your courses..."
              className="w-full bg-transparent text-xs font-medium text-[#28213b] outline-none placeholder:text-[#a39ab8]"
            />
          </label>
        }
      />

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar role="student" active="Dashboard" userName={student?.name} />

        <div className="min-w-0 space-y-6">
          {/* Welcome Banner in original rich purple shade */}
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] p-6 text-white shadow-xl shadow-violet-950/10 sm:px-8 sm:py-8">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-violet-100">
                  <GraduationCap className="h-4 w-4" /> Student Dashboard
                </span>
                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {firstName ? `Good Morning, ${firstName}!` : 'Good Morning!'}
                </h1>
                <p className="mt-2 max-w-lg text-sm leading-6 text-violet-50/90">
                  Keep learning, keep growing! Your courses, notes, quizzes, and AI study tools in one place.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link href="/notes" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#4b287f] transition hover:bg-violet-50">
                    Explore Notes <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link href="/summary" className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20">
                    AI Summary
                  </Link>
                  <Link href="/quiz" className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20">
                    AI Quiz
                  </Link>
                </div>
              </div>
              <WelcomeBannerIllustration />
            </div>
          </section>

          {notice && (
            <p role="status" className="rounded-2xl border border-[#dcd0fa] bg-white px-4 py-3 text-sm font-semibold text-[#4b287f]">
              {notice}
            </p>
          )}

          {loadError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <span>{loadError}</span>
              <button type="button" onClick={() => void loadDashboard()} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 font-semibold ring-1 ring-rose-200">
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            </div>
          )}

          {/* 4 Pastel KPI Cards matching Panel 5 */}
          <section aria-label="Learning summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Courses', value: courseCards.length, note: 'Enrolled courses', icon: BookOpen, tint: 'bg-[#e0f2fe] text-[#0284c7]' },
              { label: 'Notes', value: totalEnrolledModules, note: `${completedModules} completed`, icon: FileText, tint: 'bg-[#fce7f3] text-[#db2777]' },
              { label: 'Quizzes', value: attempts.length, note: quizAverage === null ? 'No attempts yet' : `${quizAverage}% avg score`, icon: GraduationCap, tint: 'bg-[#fef3c7] text-[#d97706]' },
              { label: 'Downloads', value: `${overallProgress}%`, note: 'Progress & PDFs', icon: Download, tint: 'bg-[#ede9fe] text-[#7042b8]' },
            ].map(({ label, value, note, icon: Icon, tint }) => (
              <article key={label} className="rounded-2xl border border-[#e8e0f7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3.5">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tint}`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-[#28213b]">{loading ? '–' : value}</p>
                    <p className="text-xs font-bold text-[#605873]">{label}</p>
                    <p className="text-[11px] text-[#8a7da8]">{note}</p>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {/* Progress Bar + Next Step */}
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
            <article className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7042b8]">
                    <BarChart3 className="h-4 w-4" /> Semester overview
                  </p>
                  <h2 className="mt-1.5 text-xl font-extrabold text-[#28213b]">Your learning progress</h2>
                </div>
                <span className="rounded-full bg-[#f3eeff] px-3.5 py-1.5 text-xs font-extrabold text-[#5e349e]">
                  {loading ? '–' : `${overallProgress}% complete`}
                </span>
              </div>
              <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#f1ebff]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7c4dff] to-[#a17be9] transition-all duration-700"
                  style={{ width: `${loading ? 0 : overallProgress}%` }}
                />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-[#605873]">
                <span>{loading ? 'Loading your course progress…' : `${completedModules} of ${totalEnrolledModules} modules completed`}</span>
                <Link href="/progress" className="inline-flex items-center gap-1 font-bold text-[#7042b8] hover:underline">
                  Detailed report <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>

            <article className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#4b287f] to-[#7042b8] p-5 text-white shadow-sm sm:p-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ddd0ff]">Your next step</p>
                <h2 className="mt-2 text-xl font-extrabold">Build a steady study rhythm</h2>
                <p className="mt-1.5 text-xs leading-5 text-violet-100/85">
                  Continue a lesson, review your quiz scores, or chat with the AI Assistant.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href={courseCards[0] ? `/course/${courseCards[0].id}` : '/'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-[#4b287f] transition hover:bg-[#f3eeff]"
                >
                  {courseCards[0] ? 'Continue learning' : 'Explore courses'} <ArrowRight className="h-4 w-4" />
                </Link>
                {pendingEnrollments.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-violet-100">
                    <Clock3 className="h-3.5 w-3.5" /> {pendingEnrollments.length} pending
                  </span>
                )}
              </div>
            </article>
          </section>

          {/* Recommended / My Courses matching Panel 5 */}
          <section id="courses" className="scroll-mt-24 rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#28213b]">Recommended for You &amp; My Courses</h2>
                <p className="mt-0.5 text-xs text-[#79718d]">Pick up right where you left off.</p>
              </div>
              <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-[#7042b8] hover:underline">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-56 animate-pulse rounded-2xl bg-[#f5f0ff]" />
                ))}
              </div>
            ) : courseCards.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {courseCards.map((course) => (
                  <article key={course.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#e8e0f7] bg-[#fcfbff] p-4 transition hover:-translate-y-0.5 hover:border-[#cdbdf6] hover:shadow-md">
                    <NotePreviewThumb subject={course.code || 'Course'} />
                    <div className="mt-3.5 flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-sm font-extrabold text-[#28213b]">{course.title}</h3>
                      <span className="shrink-0 rounded-full bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-bold text-[#7042b8]">
                        {course.percentage}%
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#ede7fb]">
                      <div className="h-full rounded-full bg-[#7042b8] transition-all" style={{ width: `${course.percentage}%` }} />
                    </div>
                    <p className="mt-2 text-[11px] font-medium text-[#79718d]">
                      {course.completed} of {course.total} modules complete · {course.locked} locked
                    </p>
                    <Link
                      href={`/course/${course.id}`}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-95"
                    >
                      {course.completed ? 'Continue Course' : 'Start Course'} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </article>
                ))}
              </div>
            ) : !loadError ? (
              <div className="rounded-2xl border border-dashed border-[#d9cbff] bg-[#faf8ff] p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[#7042b8]" />
                <h3 className="mt-3 font-bold text-[#28213b]">Your courses will appear here</h3>
                <p className="mt-1 text-xs text-[#605873]">Browse the catalogue or ask your teacher to assign a course.</p>
                <Link href="/" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#7042b8] px-4 py-2.5 text-xs font-bold text-white">
                  Explore courses <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : null}
          </section>

          {/* Recent Quiz Results */}
          <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#28213b]">Recent Quiz Results</h2>
                <p className="mt-0.5 text-xs text-[#79718d]">Your latest module quiz scores.</p>
              </div>
              <Link href="/progress" className="inline-flex items-center gap-1 text-xs font-bold text-[#7042b8] hover:underline">
                Full report <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {loading ? (
              <div className="grid gap-3 md:grid-cols-2">
                {[0, 1].map((item) => <div key={item} className="h-20 animate-pulse rounded-2xl bg-[#f5f0ff]" />)}
              </div>
            ) : recentAttempts.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {recentAttempts.map((attempt, index) => {
                  const course = courses.find((item) => item.id === String(attempt.course_id));
                  const courseModule = courseModules.find((item) => item.id === String(attempt.module_id));
                  const attemptedOn = Date.parse(attempt.attempted_at);
                  return (
                    <article key={`${attempt.module_id}-${attempt.attempted_at}-${index}`} className="flex items-center justify-between gap-4 rounded-2xl border border-[#e8e0f7] bg-[#fcfbff] p-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#28213b]">{courseModule?.title || 'Module quiz'}</p>
                        <p className="mt-0.5 truncate text-xs text-[#79718d]">
                          {course?.title || 'Course'} · {Number.isFinite(attemptedOn) ? new Date(attemptedOn).toLocaleDateString() : 'Recently'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${attempt.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                          {attempt.passed ? 'Passed' : 'Practise'}
                        </span>
                        <span className="text-base font-extrabold text-[#7042b8]">{Number(attempt.score)}%</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#d9cbff] bg-[#faf8ff] p-6 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-[#7042b8]" />
                <p className="mt-2 text-sm font-bold text-[#28213b]">Your quiz results will appear here</p>
                <p className="mt-1 text-xs text-[#605873]">Complete a course quiz to start tracking your scores.</p>
              </div>
            )}
          </section>

          {pendingEnrollments.length > 0 && (
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-extrabold text-[#28213b]">Enrollment Requests</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {pendingEnrollments.map((enrollment) => (
                  <div key={enrollment.id} className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <Clock3 className="h-5 w-5 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-bold text-[#28213b]">{enrollment.course?.title}</p>
                      <p className="text-xs text-amber-800">Waiting for teacher approval</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {availableCourses.length > 0 && (
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-extrabold text-[#28213b]">Request Another Course</h2>
              <p className="mt-1 text-xs text-[#605873]">These courses require teacher approval before you can open lessons.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {availableCourses.map((course) => (
                  <article key={course.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                    <div>
                      {course.code && <p className="text-[11px] font-bold uppercase tracking-wider text-[#7042b8]">{course.code}</p>}
                      <h3 className="mt-0.5 text-sm font-bold text-[#28213b]">{course.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => void requestEnrollment(course)}
                      disabled={busyCourseId === course.id}
                      className="rounded-xl bg-[#7042b8] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5e349e] disabled:opacity-60"
                    >
                      {busyCourseId === course.id ? 'Sending...' : 'Request enrollment'}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <SiteFooter />
    </div>
  );
}
