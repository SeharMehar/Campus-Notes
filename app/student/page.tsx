'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, GraduationCap, RefreshCw } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { supabase } from '@/lib/supabase';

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
}

interface CourseModule {
  id: string;
  course_id: string;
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
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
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
      if (currentStudent.role !== 'STUDENT') {
        throw new Error('This dashboard is available to student accounts.');
      }

      const [courseResult, moduleResult, enrollmentResponse, progressResponse] = await Promise.all([
        supabase.from('courses').select('id,title,code,enrollment_type').order('title'),
        supabase.from('modules').select('id,course_id,position'),
        fetch('/api/enrollments', { cache: 'no-store' }),
        fetch('/api/progress', { cache: 'no-store' }),
      ]);
      if (courseResult.error) throw courseResult.error;
      if (moduleResult.error) throw moduleResult.error;

      const enrollmentData = await enrollmentResponse.json().catch(() => ({}));
      if (!enrollmentResponse.ok) throw new Error(enrollmentData.error || 'Unable to load your courses.');
      const progressData = await progressResponse.json().catch(() => ({}));
      if (!progressResponse.ok) throw new Error(progressData.error || 'Unable to load your learning progress.');

      setStudent(currentStudent);
      setCourses((courseResult.data || []).map((course: Course) => ({ ...course, id: String(course.id) })));
      setCourseModules((moduleResult.data || []).map((courseModule: CourseModule) => ({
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
        enrolled &&         modules.slice(0, index).every((courseModule) => passedIds.has(courseModule.id))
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
    .filter((course) => course.enrolled), [attempts, courses, courseModules, enrollmentByCourse, progress]);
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
  const quizAverage = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + Number(attempt.score), 0) / attempts.length)
    : null;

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
      setNotice(result.status === 'pending'
        ? `Your request for ${course.title} was sent to the teacher.`
        : `You are enrolled in ${course.title}.`);
      await loadDashboard(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to request course access.');
    } finally {
      setBusyCourseId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#faf8f5] font-sans text-slate-800">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-6 lg:py-10">
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#4a271f] via-[#75402f] to-[#a45a3d] p-6 text-white shadow-xl shadow-orange-950/10 sm:p-9">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-100">Student dashboard</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Welcome back{student?.name ? `, ${student.name.split(' ')[0]}` : ''}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-orange-50/90">
                Pick up a course, check your progress, or find your next subject to study.
              </p>
            </div>
            <Link href="/progress" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#713b2c] transition hover:bg-orange-50">
              Full learning progress <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {notice && <p role="status" className="mt-5 rounded-xl border border-[#e8d5c9] bg-white px-4 py-3 text-sm text-[#713b2c]">{notice}</p>}

        {loadError && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <span>{loadError}</span>
            <button type="button" onClick={() => void loadDashboard()} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 font-semibold ring-1 ring-red-200">
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        )}

        <section aria-label="Learning summary" className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#eee5dd] bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><BookOpen className="h-4 w-4 text-[#a45a3d]" /> My courses</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '–' : courseCards.length}</p>
            <p className="mt-1 text-xs text-slate-500">Available in your learning list</p>
          </div>
          <div className="rounded-2xl border border-[#eee5dd] bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><CheckCircle2 className="h-4 w-4 text-[#a45a3d]" /> Modules completed</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '–' : completedModules}</p>
            <p className="mt-1 text-xs text-slate-500">Across your accessible courses</p>
          </div>
          <div className="rounded-2xl border border-[#eee5dd] bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><GraduationCap className="h-4 w-4 text-[#a45a3d]" /> Quiz average</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '–' : quizAverage === null ? '—' : `${quizAverage}%`}</p>
            <p className="mt-1 text-xs text-slate-500">{attempts.length} quizzes completed</p>
          </div>
        </section>

        <section className="mt-9">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Continue learning</h2>
              <p className="mt-1 text-sm text-slate-500">Your enrolled and self-access courses.</p>
            </div>
            <Link href="/" className="text-sm font-bold text-[#88432c] hover:underline">Browse all courses</Link>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((item) => <div key={item} className="h-40 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />)}</div>
          ) : courseCards.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {courseCards.map((course) => (
                <article key={course.id} className="rounded-2xl border border-[#eee5dd] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {course.code && <p className="text-[11px] font-bold uppercase tracking-wider text-[#a45a3d]">{course.code}</p>}
                      <h3 className="mt-1 text-lg font-bold text-slate-900">{course.title}</h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f7eee8] px-3 py-1 text-xs font-bold text-[#88432c]">{course.percentage}%</span>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#b85c38] transition-all" style={{ width: `${course.percentage}%` }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span>{course.completed} of {course.total} modules complete</span>
                    {course.status === 'active' || course.status === 'approved'
                      ? <span className="text-emerald-700">Enrolled</span>
                      : <span>Open access</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{course.pending} pending · {course.locked} locked until previous quiz passes</p>
                  <Link href={`/course/${course.id}`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#88432c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#6f3024]">
                    {course.completed ? 'Continue course' : 'Start course'} <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              ))}
            </div>
          ) : !loadError ? (
            <div className="rounded-2xl border border-dashed border-[#d7c6ba] bg-white p-8 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-[#a45a3d]" />
              <h3 className="mt-3 font-bold text-slate-900">Your courses will appear here</h3>
              <p className="mt-1 text-sm text-slate-500">Browse the catalogue or ask your teacher to assign a course.</p>
              <Link href="/" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#88432c] px-4 py-2.5 text-sm font-bold text-white">Explore courses <ArrowRight className="h-4 w-4" /></Link>
            </div>
          ) : null}
        </section>

        {pendingEnrollments.length > 0 && (
          <section className="mt-9">
            <h2 className="text-xl font-bold text-slate-900">Enrollment requests</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {pendingEnrollments.map((enrollment) => (
                <div key={enrollment.id} className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <Clock3 className="h-5 w-5 shrink-0 text-amber-700" />
                  <div><p className="font-semibold text-slate-900">{enrollment.course?.title}</p><p className="text-xs text-amber-800">Waiting for teacher approval</p></div>
                </div>
              ))}
            </div>
          </section>
        )}

        {availableCourses.length > 0 && (
          <section className="mt-9">
            <h2 className="text-xl font-bold text-slate-900">Request another course</h2>
            <p className="mt-1 text-sm text-slate-500">These courses need teacher approval before you can open the lessons.</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {availableCourses.map((course) => (
                <article key={course.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eee5dd] bg-white p-5 shadow-sm">
                  <div>
                    {course.code && <p className="text-[11px] font-bold uppercase tracking-wider text-[#a45a3d]">{course.code}</p>}
                    <h3 className="mt-1 font-bold text-slate-900">{course.title}</h3>
                  </div>
                  <button type="button" onClick={() => void requestEnrollment(course)} disabled={busyCourseId === course.id} className="rounded-xl bg-[#88432c] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#6f3024] disabled:opacity-60">
                    {busyCourseId === course.id ? 'Sending...' : 'Request enrollment'}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
