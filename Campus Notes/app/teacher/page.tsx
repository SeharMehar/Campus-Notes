'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BookOpen,
  Check,
  ClipboardList,
  Download,
  FileText,
  GraduationCap,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
  Upload,
  UsersRound,
  X,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';
import { WelcomeBannerIllustration } from '@/components/Illustrations';

interface Teacher { name: string; email: string; role: string }
interface Student { id: string; name: string; email: string }
interface Course { id: string; title: string; code?: string; category?: string; enrollment_type?: string }
interface Enrollment {
  id: string;
  status: string;
  type: string;
  users?: Student;
  courses?: Course;
  progress?: {
    completedModules: number;
    totalModules: number;
    quizAttempts: number;
    averageQuizScore: number | null;
  };
}

const VALID_TABS = new Set(['Dashboard', 'Add Course', 'Manage Courses', 'Add Notes', 'My Students', 'Feedback']);

export default function TeacherDashboard() {
  return (
    <Suspense fallback={<div className="lavender-shell min-h-screen" />}>
      <TeacherDashboardContent />
    </Suspense>
  );
}

function TeacherDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = tabParam && VALID_TABS.has(tabParam) ? tabParam : 'Dashboard';

  const setActiveTab = (nextTab: string) => {
    router.replace(`/teacher?tab=${encodeURIComponent(nextTab)}`, { scroll: false });
  };

  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [moduleCount, setModuleCount] = useState(0);

  // Assign student state
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [query, setQuery] = useState('');

  // Add course state
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Computer Science');
  const [newEnrollmentType, setNewEnrollmentType] = useState<'self' | 'assigned' | 'approval'>('self');

  // Upload PDF notes state
  const [selectedPdfName, setSelectedPdfName] = useState('');
  const [uploadingNote, setUploadingNote] = useState(false);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyEnrollmentId, setBusyEnrollmentId] = useState<string | null>(null);

  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    if (showLoading) setMessage('');
    try {
      const sessionResponse = await fetch('/api/auth/session', { cache: 'no-store' });
      const sessionData = await sessionResponse.json().catch(() => ({}));
      if (sessionResponse.status === 401) {
        router.replace('/login');
        return;
      }
      if (!sessionResponse.ok) throw new Error(sessionData.error || 'Unable to verify your account.');
      const currentUser = sessionData.user as Teacher;
      if (currentUser.role === 'STUDENT') {
        router.replace('/student');
        return;
      }
      if (currentUser.role === 'CREATOR') {
        router.replace('/creator');
        return;
      }
      if (!['TEACHER', 'ADMIN'].includes(currentUser.role)) {
        throw new Error('This dashboard is available to teacher accounts.');
      }

      const [manageResponse, catalogResponse] = await Promise.all([
        fetch('/api/enrollments/manage', { cache: 'no-store' }),
        fetch('/api/course-catalog', { cache: 'no-store' }),
      ]);
      const data = await manageResponse.json().catch(() => ({}));
      if (!manageResponse.ok) throw new Error(data.error || 'Unable to load teacher dashboard.');
      const catalogData = await catalogResponse.json().catch(() => ({}));

      setTeacher(currentUser);
      setStudents(data.students || []);
      setCourses(data.courses || []);
      setEnrollments(data.enrollments || []);
      setModuleCount(Array.isArray(catalogData.modules) ? catalogData.modules.length : 0);
    } catch (error) {
      console.error('Unable to load the teacher dashboard:', error);
      setMessageType('error');
      setMessage(error instanceof Error ? error.message : 'Unable to load teacher dashboard.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.title = 'Teacher Dashboard | CampusNotes';
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const pendingCount = enrollments.filter((enrollment) => enrollment.status === 'pending').length;
  const activeCount = enrollments.filter((enrollment) => ['active', 'approved'].includes(enrollment.status)).length;
  const averageScore = useMemo(() => {
    const scores = enrollments
      .map((enrollment) => enrollment.progress?.averageQuizScore)
      .filter((score): score is number => typeof score === 'number');
    return scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
  }, [enrollments]);

  const filteredEnrollments = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return enrollments;
    return enrollments.filter((enrollment) =>
      `${enrollment.users?.name || ''} ${enrollment.users?.email || ''} ${enrollment.courses?.title || ''} ${enrollment.status}`
        .toLowerCase().includes(search),
    );
  }, [enrollments, query]);

  const chartBars = useMemo(() => {
    const counts = new Map<string, number>();
    enrollments.forEach((e) => {
      const label = e.courses?.code || e.courses?.title?.slice(0, 8) || 'Course';
      counts.set(label, (counts.get(label) || 0) + 1);
    });
    const list = Array.from(counts.entries()).slice(0, 6);
    if (list.length > 0) return list.map(([label, value]) => ({ label, value }));
    return courses.slice(0, 6).map((c, idx) => ({ label: c.code || `C${idx + 1}`, value: Math.max(1, 6 - idx) }));
  }, [courses, enrollments]);

  const maxBar = Math.max(1, ...chartBars.map((b) => b.value));

  const manage = async (action: 'approve' | 'reject', enrollmentId: string) => {
    setBusyEnrollmentId(enrollmentId);
    setMessage('');
    try {
      const response = await fetch('/api/enrollments/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, enrollmentId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to update enrollment.');
      setMessageType('success');
      setMessage(`Enrollment ${action === 'approve' ? 'approved' : 'declined'} successfully.`);
      await load(false);
    } catch (error) {
      setMessageType('error');
      setMessage(error instanceof Error ? error.message : 'Unable to update enrollment.');
    } finally {
      setBusyEnrollmentId(null);
    }
  };

  const assign = async () => {
    if (!studentId || !courseId) {
      setMessageType('error');
      setMessage('Choose both a student and a course before assigning.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/enrollments/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'assign', studentId, courseId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to assign course.');
      setMessageType('success');
      setMessage('Course assigned successfully.');
      setStudentId('');
      setCourseId('');
      await load(false);
    } catch (error) {
      setMessageType('error');
      setMessage(error instanceof Error ? error.message : 'Unable to assign course.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newTitle.trim()) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCode.trim(),
          title: newTitle.trim(),
          category: newCategory,
          enrollmentType: newEnrollmentType,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to create course.');
      setNewCode('');
      setNewTitle('');
      setMessageType('success');
      setMessage('Course created successfully!');
      await load(false);
    } catch (error) {
      setMessageType('error');
      setMessage(error instanceof Error ? error.message : 'Unable to create course.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnrollmentModeChange = async (targetCourseId: string, mode: 'self' | 'assigned' | 'approval') => {
    try {
      const response = await fetch('/api/admin/courses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: targetCourseId, enrollmentType: mode }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to update course.');
      setMessageType('success');
      setMessage('Course enrollment mode updated.');
      await load(false);
    } catch (error) {
      setMessageType('error');
      setMessage(error instanceof Error ? error.message : 'Unable to update course.');
    }
  };

  const handleUploadNotesPdf = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploadingNote(true);
    setMessage('');
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      const res = await fetch('/api/notes', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to upload notes PDF.');
      form.reset();
      setSelectedPdfName('');
      setMessageType('success');
      setMessage(data.message || 'Study notes published to Explore Notes!');
    } catch (err) {
      setMessageType('error');
      setMessage(err instanceof Error ? err.message : 'Unable to upload notes PDF.');
    } finally {
      setUploadingNote(false);
    }
  };

  const stats = [
    { label: 'Courses', value: courses.length, note: 'Active courses', icon: BookOpen, tint: 'bg-[#e0f2fe] text-[#0284c7]' },
    { label: 'Notes & Modules', value: moduleCount, note: 'Published modules', icon: FileText, tint: 'bg-[#dcfce7] text-[#15803d]' },
    { label: 'Students', value: students.length, note: `${pendingCount} pending requests`, icon: UsersRound, tint: 'bg-[#fef3c7] text-[#d97706]' },
    { label: 'Avg Score', value: averageScore === null ? '—' : `${averageScore}%`, note: `${activeCount} enrollments`, icon: Download, tint: 'bg-[#ede9fe] text-[#7042b8]' },
  ];

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar
          role="teacher"
          active={activeTab}
          userName={teacher?.name}
          onSelectItem={(label) => {
            if (VALID_TABS.has(label)) setActiveTab(label);
          }}
        />

        <div className="min-w-0 space-y-6">
          {/* Welcome Banner in original rich purple shade */}
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] p-6 text-white shadow-xl shadow-violet-950/10 sm:px-8 sm:py-8">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-violet-100">
                  <GraduationCap className="h-4 w-4" /> Teacher Dashboard
                </span>
                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {teacher?.name ? `Welcome, ${teacher.name}!` : 'Welcome, Teacher!'}
                </h1>
                <p className="mt-2 max-w-lg text-sm leading-6 text-violet-50/90">
                  Manage your courses and notes efficiently.
                </p>
              </div>
              <WelcomeBannerIllustration />
            </div>
          </section>

          {message && (
            <div role={messageType === 'error' ? 'alert' : 'status'} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${messageType === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
              <span>{message}</span>
              {messageType === 'error' && (
                <button type="button" onClick={() => void load()} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-rose-200">
                  <RefreshCw className="h-4 w-4" /> Retry
                </button>
              )}
            </div>
          )}

          {/* 4 KPI Cards matching Panel 6 */}
          <section aria-label="Teaching overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, note, icon: Icon, tint }) => (
              <article key={label} className="rounded-2xl border border-[#e5dbf8] bg-white/95 p-5 shadow-sm">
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

          {activeTab === 'Dashboard' && (
            <>
              {/* Quick Actions + Course Statistics matching Panel 6 */}
              <section className="grid gap-6 lg:grid-cols-2">
                <article className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                  <h2 className="text-lg font-extrabold text-[#28213b]">Quick Actions</h2>
                  <p className="mt-0.5 text-xs text-[#79718d]">One-click teacher workflows</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <button type="button" onClick={() => setActiveTab('Add Course')} className="flex items-center gap-3 rounded-2xl border border-[#e6dff5] bg-[#f7f4ff] p-4 text-left text-sm font-bold text-[#4b287f] transition hover:border-[#c3a9ff] hover:bg-[#efe8ff]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7042b8] shadow-sm"><Plus className="h-5 w-5" /></span>
                      Add New Course
                    </button>
                    <button type="button" onClick={() => setActiveTab('Add Notes')} className="flex items-center gap-3 rounded-2xl border border-[#e6dff5] bg-[#f7f4ff] p-4 text-left text-sm font-bold text-[#4b287f] transition hover:border-[#c3a9ff] hover:bg-[#efe8ff]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7042b8] shadow-sm"><FileText className="h-5 w-5" /></span>
                      Add Notes
                    </button>
                    <Link href="/teacher/content" className="flex items-center gap-3 rounded-2xl border border-[#e6dff5] bg-[#f7f4ff] p-4 text-sm font-bold text-[#4b287f] transition hover:border-[#c3a9ff] hover:bg-[#efe8ff]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7042b8] shadow-sm"><ClipboardList className="h-5 w-5" /></span>
                      Create Quiz
                    </Link>
                    <button type="button" onClick={() => setActiveTab('My Students')} className="flex items-center gap-3 rounded-2xl border border-[#e6dff5] bg-[#f7f4ff] p-4 text-left text-sm font-bold text-[#4b287f] transition hover:border-[#c3a9ff] hover:bg-[#efe8ff]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#7042b8] shadow-sm"><UsersRound className="h-5 w-5" /></span>
                      View Students
                    </button>
                  </div>
                </article>

                <article className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#28213b]">Course Statistics</h2>
                      <p className="mt-0.5 text-xs text-[#79718d]">Student engagement per course</p>
                    </div>
                    <span className="rounded-full bg-[#f3eeff] px-3 py-1 text-[11px] font-bold text-[#7042b8]">This Month</span>
                  </div>
                  <div className="flex h-44 items-end justify-around gap-3 rounded-2xl bg-[#faf8ff] px-4 pb-4 pt-6">
                    {chartBars.map((bar) => (
                      <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                        <div className="flex h-28 w-full max-w-[36px] items-end rounded-t-xl bg-[#ede6ff]">
                          <div
                            className="w-full rounded-t-xl bg-gradient-to-t from-[#7042b8] to-[#a17be9] transition-all duration-500"
                            style={{ height: `${Math.max(18, Math.round((bar.value / maxBar) * 100))}%` }}
                          />
                        </div>
                        <span className="max-w-[54px] truncate text-[10px] font-bold text-[#605873]">{bar.label}</span>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            </>
          )}

          {(activeTab === 'Add Course' || activeTab === 'Manage Courses') && (
            <section className="grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
              <article className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#28213b]">
                  <Plus className="h-4 w-4 text-[#7042b8]" /> Add New Course
                </h2>
                <form onSubmit={handleAddCourse} className="mt-4 space-y-3.5">
                  <input value={newCode} onChange={(e) => setNewCode(e.target.value)} required placeholder="Course Code (e.g. CS-301)" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8] focus:bg-white" />
                  <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required placeholder="Course Title (e.g. Database Systems)" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8] focus:bg-white" />
                  <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]">
                    <option value="Computer Science">Computer Science</option>
                    <option value="Software Engineering">Software Engineering</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Artificial Intelligence">Artificial Intelligence</option>
                    <option value="Cyber Security">Cyber Security</option>
                    <option value="Data Science">Data Science</option>
                  </select>
                  <select value={newEnrollmentType} onChange={(e) => setNewEnrollmentType(e.target.value as 'self' | 'assigned' | 'approval')} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]">
                    <option value="self">Self enrollment</option>
                    <option value="assigned">Teacher assigned</option>
                    <option value="approval">Teacher approval</option>
                  </select>
                  <button type="submit" disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] py-3 text-xs font-bold text-white shadow-sm">
                    {busy ? 'Creating...' : '+ Create Course'}
                  </button>
                </form>
              </article>

              <article className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#28213b]">Manage Courses ({courses.length})</h2>
                  <Link href="/teacher/content" className="text-xs font-bold text-[#7042b8] hover:underline">Manage Lessons &amp; Quizzes →</Link>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-[#e8e0f7]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#7042b8] text-white">
                      <tr><th className="p-3">Code</th><th className="p-3">Title</th><th className="p-3">Enrollment</th><th className="p-3">Lessons</th></tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ebfa]">
                      {courses.map((c) => (
                        <tr key={c.id} className="even:bg-[#faf8ff]">
                          <td className="p-3 font-extrabold text-[#7042b8]">{c.code}</td>
                          <td className="p-3 font-bold text-[#28213b]">{c.title}</td>
                          <td className="p-3">
                            <select
                              value={c.enrollment_type || 'self'}
                              onChange={(e) => void handleEnrollmentModeChange(c.id, e.target.value as 'self' | 'assigned' | 'approval')}
                              className="rounded-lg border border-[#e2d8f8] bg-white px-2 py-1 text-[11px] font-semibold"
                            >
                              <option value="self">Self enrollment</option>
                              <option value="assigned">Teacher assigned</option>
                              <option value="approval">Teacher approval</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <Link href={`/course/${c.id}`} className="font-bold text-[#7042b8] hover:underline">Open</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            </section>
          )}

          {activeTab === 'Add Notes' && (
            <section className="grid gap-6 lg:grid-cols-2">
              <article className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#28213b]">
                  <Upload className="h-5 w-5 text-[#7042b8]" /> Publish Study Notes (PDF)
                </h2>
                <p className="mt-1 text-xs text-[#79718d]">Teacher-uploaded PDFs publish directly to Explore Study Notes.</p>
                <form onSubmit={(e) => void handleUploadNotesPdf(e)} className="mt-4 space-y-3.5">
                  <input name="title" required placeholder="Note title (e.g. DBMS Normalization Notes)" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8] focus:bg-white" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input name="subject" required placeholder="Department / Subject" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                    <input name="category" required placeholder="Semester (e.g. Semester 4)" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                  </div>
                  <textarea name="description" rows={3} placeholder="Short summary of these notes..." className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-[#c3a9ff] bg-[#faf8ff] p-4">
                    <FileText className="h-5 w-5 text-[#7042b8]" />
                    <span className="flex-1 truncate text-xs font-bold text-[#28213b]">{selectedPdfName || 'Choose PDF file (max 10 MB)'}</span>
                    <input name="file" type="file" accept="application/pdf,.pdf" required className="sr-only" onChange={(e) => setSelectedPdfName(e.target.files?.[0]?.name || '')} />
                    <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#7042b8] ring-1 ring-[#e2d8f8]">Browse</span>
                  </label>
                  <button type="submit" disabled={uploadingNote} className="w-full rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] py-3 text-xs font-bold text-white">
                    {uploadingNote ? 'Publishing...' : 'Publish Study Notes'}
                  </button>
                </form>
              </article>

              <article className="flex flex-col justify-between rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <div>
                  <h2 className="text-lg font-extrabold text-[#28213b]">Course Lesson Modules &amp; Quizzes</h2>
                  <p className="mt-2 text-sm leading-6 text-[#5b5370]">
                    Want to write interactive Markdown lessons, diagrams, and MCQ banks inside a course? Open the Course Content Studio.
                  </p>
                </div>
                <Link href="/teacher/content" className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-[#f3eeff] px-5 py-3 text-xs font-bold text-[#5e349e] hover:bg-[#e7ddff]">
                  Open Lessons &amp; Quizzes Editor →
                </Link>
              </article>
            </section>
          )}

          {(activeTab === 'Dashboard' || activeTab === 'My Students') && (
            <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.5fr)]">
              <article id="assign-course" className="scroll-mt-24 overflow-hidden rounded-3xl border border-[#e5dbf8] bg-white/95 shadow-sm">
                <div className="border-b border-[#f0ebfa] px-5 py-5 sm:px-6">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7042b8]">
                    <Plus className="h-4 w-4" /> Course assignment
                  </p>
                  <h2 className="mt-1.5 text-xl font-extrabold text-[#28213b]">Assign a course</h2>
                </div>
                <div className="space-y-4 p-5 sm:p-6">
                  <select aria-label="Select student" value={studentId} onChange={(event) => setStudentId(event.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none focus:border-[#7042b8]">
                    <option value="">Select a student</option>
                    {students.map((student) => <option key={student.id} value={student.id}>{student.name} ({student.email})</option>)}
                  </select>
                  <select aria-label="Select course" value={courseId} onChange={(event) => setCourseId(event.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none focus:border-[#7042b8]">
                    <option value="">Select a course</option>
                    {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
                  </select>
                  <button type="button" onClick={() => void assign()} disabled={busy || loading || students.length === 0 || courses.length === 0} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-3 text-sm font-bold text-white shadow-sm disabled:opacity-50">
                    {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {busy ? 'Assigning course…' : 'Assign course'}
                  </button>
                </div>
              </article>

              <section id="student-activity" className="scroll-mt-24 overflow-hidden rounded-3xl border border-[#e5dbf8] bg-white/95 shadow-sm">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#f0ebfa] px-5 py-5 sm:px-6">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7042b8]"><UsersRound className="h-4 w-4" /> My Students</p>
                    <h2 className="mt-1.5 text-xl font-extrabold text-[#28213b]">Enrollments &amp; progress</h2>
                  </div>
                  <label className="relative block w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8356cf]" />
                    <input aria-label="Search enrollments" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students or courses" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#7042b8]" />
                  </label>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[660px] text-left">
                    <thead className="bg-[#f6f2ff] text-[11px] uppercase tracking-wider text-[#5e349e]">
                      <tr><th className="px-5 py-3 font-bold">Student / course</th><th className="px-4 py-3 font-bold">Progress</th><th className="px-4 py-3 font-bold">Quiz avg.</th><th className="px-4 py-3 font-bold">Status</th><th className="px-5 py-3 text-right font-bold">Action</th></tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ebfa]">
                      {loading ? (
                        <tr><td colSpan={5} className="px-5 py-12 text-center text-sm text-[#79718d]">Loading student activity…</td></tr>
                      ) : filteredEnrollments.length ? filteredEnrollments.map((enrollment) => {
                        const progressPercent = enrollment.progress?.totalModules
                          ? Math.min(100, Math.round((enrollment.progress.completedModules / enrollment.progress.totalModules) * 100))
                          : 0;
                        return (
                          <tr key={enrollment.id} className="transition hover:bg-[#faf8ff]">
                            <td className="px-5 py-4">
                              <p className="font-bold text-[#28213b]">{enrollment.users?.name || enrollment.users?.email || 'Student'}</p>
                              <p className="mt-0.5 text-xs text-[#79718d]">{enrollment.courses?.title || 'Course unavailable'}</p>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-[#efe8ff]"><div className="h-full rounded-full bg-[#7042b8]" style={{ width: `${progressPercent}%` }} /></div>
                                <span className="text-xs font-semibold text-[#5b5370]">{enrollment.progress?.completedModules || 0}/{enrollment.progress?.totalModules || 0}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-sm font-bold text-[#4b287f]">{enrollment.progress?.averageQuizScore === null || enrollment.progress?.averageQuizScore === undefined ? '—' : `${enrollment.progress.averageQuizScore}%`}</td>
                            <td className="px-4 py-4">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${enrollment.status === 'pending' ? 'bg-amber-50 text-amber-800' : enrollment.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{enrollment.status}</span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              {enrollment.status === 'pending' ? (
                                <div className="inline-flex items-center gap-2">
                                  <button type="button" onClick={() => void manage('approve', enrollment.id)} disabled={busyEnrollmentId === enrollment.id} aria-label="Approve enrollment" className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"><Check className="h-4 w-4" /></button>
                                  <button type="button" onClick={() => void manage('reject', enrollment.id)} disabled={busyEnrollmentId === enrollment.id} aria-label="Decline enrollment" className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"><X className="h-4 w-4" /></button>
                                </div>
                              ) : <span className="text-xs font-medium text-[#8a7da8]">{enrollment.type}</span>}
                            </td>
                          </tr>
                        );
                      }) : (
                        <tr><td colSpan={5} className="px-5 py-12 text-center text-xs text-[#79718d]">No enrollments yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>
          )}

          {activeTab === 'Feedback' && (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#28213b]">
                <MessageSquare className="h-5 w-5 text-[#7042b8]" /> Student Quiz &amp; Progress Feedback
              </h2>
              <p className="mt-1 text-xs text-[#79718d]">Students needing extra guidance based on quiz scores</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {enrollments.filter((e) => (e.progress?.quizAttempts || 0) > 0).length ? (
                  enrollments
                    .filter((e) => (e.progress?.quizAttempts || 0) > 0)
                    .map((e) => (
                      <article key={e.id} className="flex items-center justify-between rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                        <div>
                          <p className="font-bold text-[#28213b]">{e.users?.name || 'Student'}</p>
                          <p className="text-xs text-[#79718d]">{e.courses?.title} · {e.progress?.quizAttempts} quiz attempts</p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f3eeff] px-3 py-1 text-xs font-extrabold text-[#7042b8]">
                          <TrendingUp className="h-3.5 w-3.5" /> {e.progress?.averageQuizScore ?? '—'}%
                        </span>
                      </article>
                    ))
                ) : (
                  <p className="col-span-2 rounded-2xl bg-[#faf8ff] p-6 text-center text-sm text-[#79718d]">No quiz feedback data available yet.</p>
                )}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
