'use client';

import { useCallback, useEffect, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

interface Student { id: string; name: string; email: string }
interface Course { id: string; title: string; code?: string; enrollment_type?: string }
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

export default function TeacherDashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const response = await fetch('/api/enrollments/manage', { cache: 'no-store' });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      setStudents(data.students || []);
      setCourses(data.courses || []);
      setEnrollments(data.enrollments || []);
    } else {
      setMessage(data.error || 'Unable to load teacher dashboard.');
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const manage = async (action: 'approve' | 'reject', enrollmentId: string) => {
    const response = await fetch('/api/enrollments/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, enrollmentId }),
    });
    const data = await response.json().catch(() => ({}));
    setMessage(response.ok ? `Enrollment ${action === 'approve' ? 'approved' : 'rejected'}.` : data.error || 'Unable to update enrollment.');
    await load();
  };

  const assign = async () => {
    if (!studentId || !courseId) return;
    const response = await fetch('/api/enrollments/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'assign', studentId, courseId }),
    });
    const data = await response.json().catch(() => ({}));
    setMessage(response.ok ? 'Course assigned successfully.' : data.error || 'Unable to assign course.');
    await load();
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        <h1 className="text-3xl font-bold text-slate-900">Teacher Dashboard</h1>
        {message && <p className="mt-4 rounded-xl bg-white p-3 text-sm text-slate-700 ring-1 ring-slate-200" role="status">{message}</p>}
        <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="text-xl font-bold">Assign a course</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <select value={studentId} onChange={(event) => setStudentId(event.target.value)} className="rounded-lg border p-2">
              <option value="">Select student</option>
              {students.map((student) => <option key={student.id} value={student.id}>{student.name} ({student.email})</option>)}
            </select>
            <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="rounded-lg border p-2">
              <option value="">Select course</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
            <button type="button" onClick={assign} className="rounded-lg bg-[#88432c] px-4 py-2 text-sm font-bold text-white">Assign course</button>
          </div>
        </section>
        <section className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="text-xl font-bold">Enrollment requests and assignments</h2>
          <div className="mt-4 divide-y">
            {enrollments.map((enrollment) => (
              <div key={enrollment.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{enrollment.users?.name || enrollment.users?.email} — {enrollment.courses?.title}</p>
                  <p className="text-xs text-slate-500">{enrollment.type} · {enrollment.status}</p>
                  {enrollment.progress && (
                    <p className="mt-1 text-xs text-slate-600">
                      Modules: {enrollment.progress.completedModules}/{enrollment.progress.totalModules} ·
                      Quizzes: {enrollment.progress.quizAttempts} ·
                      Average: {enrollment.progress.averageQuizScore === null ? '—' : `${enrollment.progress.averageQuizScore}%`}
                    </p>
                  )}
                </div>
                {enrollment.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => manage('approve', enrollment.id)} className="rounded-lg bg-green-700 px-3 py-2 text-xs font-bold text-white">Approve</button>
                    <button onClick={() => manage('reject', enrollment.id)} className="rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white">Reject</button>
                  </div>
                )}
              </div>
            ))}
            {enrollments.length === 0 && <p className="py-6 text-sm text-slate-500">No enrollments found.</p>}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
