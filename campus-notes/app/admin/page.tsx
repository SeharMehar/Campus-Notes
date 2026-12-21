'use client';

import { Suspense, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import AnalyticsPanel from '@/components/AnalyticsPanel';
import SiteFooter from '@/components/SiteFooter';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';
import { WelcomeBannerIllustration } from '@/components/Illustrations';
import { Donut } from '@/components/Charts';

interface Course {
  id: string;
  code: string;
  title: string;
  university?: string;
  category?: string;
  enrollment_type?: 'self' | 'assigned' | 'approval';
}

interface Module {
  id: string;
  course_id: string;
  title: string;
  content?: string;
  position?: number;
}

interface MCQ {
  id: string;
  quiz_id: string;
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STUDENT' | 'TEACHER' | 'CREATOR';
}

interface DepartmentItem {
  id: string;
  code: string;
  name: string;
  faculty: string;
}

const DEFAULT_DEPARTMENTS: DepartmentItem[] = [
  { id: 'dept-cs', code: 'CS', name: 'Department of Computer Science', faculty: 'Faculty of Computing & IT' },
  { id: 'dept-se', code: 'SE', name: 'Department of Software Engineering', faculty: 'Faculty of Computing & IT' },
  { id: 'dept-it', code: 'IT', name: 'Department of Information Technology', faculty: 'Faculty of Computing & IT' },
  { id: 'dept-ai', code: 'AI', name: 'Department of Artificial Intelligence', faculty: 'Faculty of Computing & AI' },
  { id: 'dept-cys', code: 'CYS', name: 'Department of Cyber Security', faculty: 'Faculty of Computing & AI' },
  { id: 'dept-ds', code: 'DS', name: 'Department of Data Science', faculty: 'Faculty of Computing & AI' },
  { id: 'dept-hr', code: 'HR', name: 'Department of Management Sciences', faculty: 'Faculty of Management Sciences' },
];

type EnrollmentType = 'self' | 'assigned' | 'approval';

function isEnrollmentType(value: string): value is EnrollmentType {
  return value === 'self' || value === 'assigned' || value === 'approval';
}

function getRequestErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const message = error.message.trim();
    if (/failed to fetch|network(?:error)?|load failed/i.test(message)) {
      return 'Could not reach the server. Check that the application is running and try again.';
    }
    if (message) return message;
  }
  return fallback;
}

const SIDEBAR_TAB_MAP: Record<string, string> = {
  Dashboard: 'Dashboard',
  'Manage Students': 'Manage Students',
  'Manage Teachers': 'Manage Teachers',
  'Manage Creators': 'Manage Creators',
  'Verify Accounts': 'Verify Accounts',
  'Manage Departments': 'Manage Departments',
  'Manage Subjects': 'Manage Subjects',
  'Manage Courses': 'Courses',
  'Manage Notes': 'Modules',
  'MCQ Banks': 'MCQ Banks',
  'Reports & Analytics': 'Analytics',
  Complaints: 'Complaints',
  Notifications: 'Notifications',
};

const TAB_SIDEBAR_MAP: Record<string, string> = {
  Dashboard: 'Dashboard',
  'Manage Students': 'Manage Students',
  'Manage Teachers': 'Manage Teachers',
  'Manage Creators': 'Manage Creators',
  'Verify Accounts': 'Verify Accounts',
  'Manage Departments': 'Manage Departments',
  'Manage Subjects': 'Manage Subjects',
  Courses: 'Manage Courses',
  Modules: 'Manage Notes',
  'MCQ Banks': 'MCQ Banks',
  Analytics: 'Reports & Analytics',
  Complaints: 'Complaints',
  Notifications: 'Notifications',
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="lavender-shell min-h-screen" />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = tabParam && TAB_SIDEBAR_MAP[tabParam] ? tabParam : 'Dashboard';

  const setActiveTab = (nextTab: string) => {
    router.replace(`/admin?tab=${encodeURIComponent(nextTab)}`, { scroll: false });
  };

  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState('admin@ptut');

  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [pendingNotesCount, setPendingNotesCount] = useState(0);

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedModuleId, setSelectedModuleId] = useState<string>('');
  const [quizId, setQuizId] = useState<string>('');

  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState('Computer Science');
  const [courseEnrollmentType, setCourseEnrollmentType] = useState<EnrollmentType>('self');

  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleContent, setModuleContent] = useState('');
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);

  const [showMcqForm, setShowMcqForm] = useState(false);
  const [editingMcqId, setEditingMcqId] = useState<string | null>(null);
  const [mcqQuestion, setMcqQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctOption, setCorrectOption] = useState<number>(0);
  const [explanation, setExplanation] = useState('');

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [departmentsList, setDepartmentsList] = useState<DepartmentItem[]>(DEFAULT_DEPARTMENTS);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptFaculty, setDeptFaculty] = useState('Faculty of Computing & IT');
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 3500);
  };

  async function fetchCourses() {
    const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    if (data && data.length > 0) {
      setCourses(data);
      if (!selectedCourseId) {
        setSelectedCourseId(data[0].id);
        fetchModules(data[0].id);
      }
    } else {
      setCourses([]);
    }
  }

  async function fetchModules(courseId: string) {
    setSelectedCourseId(courseId);
    try {
      const response = await fetch(`/api/admin/modules?courseId=${encodeURIComponent(courseId)}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to load modules.');
      const data = Array.isArray(result.modules) ? result.modules as Module[] : [];
      if (data.length > 0) {
        setModules(data);
        setSelectedModuleId(data[0].id);
        void fetchQuizAndMcqs(data[0].id);
      } else {
        setModules([]);
        setSelectedModuleId('');
        setMcqs([]);
      }
    } catch (error) {
      setModules([]);
      setSelectedModuleId('');
      setMcqs([]);
      showNotice(getRequestErrorMessage(error, 'Unable to load modules.'), 'error');
    }
  }

  async function fetchQuizAndMcqs(moduleId: string) {
    setSelectedModuleId(moduleId);
    try {
      const response = await fetch(`/api/admin/mcqs?moduleId=${encodeURIComponent(moduleId)}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load MCQs.');
      setQuizId(result.quizId || '');
      setMcqs(Array.isArray(result.mcqs) ? result.mcqs : []);
    } catch (error) {
      setQuizId('');
      setMcqs([]);
      showNotice(getRequestErrorMessage(error, 'Unable to load MCQs.'), 'error');
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users', { cache: 'no-store' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to load users.');
      setManagedUsers(result.users || []);
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Unable to load users.', 'error');
    }
  };

  const fetchPendingNotesCount = async () => {
    try {
      const response = await fetch('/api/notes', { cache: 'no-store' });
      const result = await response.json().catch(() => ({}));
      if (response.ok && Array.isArray(result.notes)) {
        setPendingNotesCount(result.notes.filter((n: { status?: string }) => n.status === 'pending').length);
      }
    } catch {}
  };

  const handleUserRoleChange = async (userId: string, role: 'STUDENT' | 'TEACHER' | 'CREATOR') => {
    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to update user role.');
      setManagedUsers((current) => current.map((user) => user.id === userId ? { ...user, role } : user));
      showNotice(`User role updated to ${role}.`);
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Unable to update user role.', 'error');
      await fetchUsers();
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.title = 'Admin Dashboard | CampusNotes';
      const savedUser = localStorage.getItem('user');
      if (!savedUser) {
        setIsAdmin(false);
        return;
      }

      try {
        const parsed = JSON.parse(savedUser);
        if (parsed.role !== 'ADMIN') {
          setIsAdmin(false);
          return;
        }
        setUserEmail(parsed.email || 'admin@ptut.com');
        setIsAdmin(true);
        try {
          const savedDepts = JSON.parse(localStorage.getItem('campusnotes_departments') || 'null');
          if (Array.isArray(savedDepts) && savedDepts.length > 0) setDepartmentsList(savedDepts);
        } catch {}
        void fetchCourses();
        void fetchUsers();
        void fetchPendingNotesCount();
      } catch {
        localStorage.removeItem('user');
        setIsAdmin(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseCode || !courseTitle) return;
    setLoading(true);

    try {
      const response = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          code: courseCode.trim(),
          title: courseTitle.trim(),
          category: courseCategory,
          enrollmentType: courseEnrollmentType,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Course could not be added. Please try again.');
      setCourseCode('');
      setCourseTitle('');
      await fetchCourses();
      showNotice('Course added successfully.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Course could not be added. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollmentTypeChange = async (courseId: string, enrollmentType: EnrollmentType) => {
    try {
      const response = await fetch('/api/admin/courses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId, enrollmentType }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to update enrollment mode.');
      setCourses((current) => current.map((course) => course.id === courseId ? { ...course, enrollment_type: enrollmentType } : course));
      showNotice('Course enrollment mode updated.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Unable to update enrollment mode.', 'error');
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (confirm('Are you sure you want to delete this course? All associated modules will be deleted.')) {
      try {
        const response = await fetch(`/api/admin/courses?id=${encodeURIComponent(courseId)}`, {
          method: 'DELETE',
          credentials: 'same-origin',
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Course could not be deleted.');
        if (selectedCourseId === courseId) clearModuleForm();
        await fetchCourses();
        showNotice('Course deleted successfully.');
      } catch (error) {
        showNotice(error instanceof Error ? error.message : 'Course could not be deleted.', 'error');
      }
    }
  };

  const clearModuleForm = () => {
    setEditingModuleId(null);
    setModuleTitle('');
    setModuleContent('');
  };

  const handleEditModule = (module: Module) => {
    setEditingModuleId(module.id);
    setModuleTitle(module.title);
    setModuleContent(module.content || '');
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !moduleTitle.trim() || !moduleContent.trim()) return;
    setLoading(true);

    try {
      const response = await fetch('/api/admin/modules', {
        method: editingModuleId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          courseId: selectedCourseId,
          moduleId: editingModuleId,
          title: moduleTitle.trim(),
          content: moduleContent.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Module could not be saved. Please try again.');
      const wasEditing = Boolean(editingModuleId);
      clearModuleForm();
      await fetchModules(selectedCourseId);
      showNotice(wasEditing ? 'Module updated successfully.' : 'Module added successfully.');
    } catch (error) {
      showNotice(getRequestErrorMessage(error, 'Module could not be saved. Please try again.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (confirm('Are you sure you want to delete this module?')) {
      try {
        const response = await fetch(`/api/admin/modules?id=${encodeURIComponent(moduleId)}`, {
          method: 'DELETE',
          credentials: 'same-origin',
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Module could not be deleted.');
        if (editingModuleId === moduleId) clearModuleForm();
        await fetchModules(selectedCourseId);
        showNotice('Module deleted successfully.');
      } catch (error) {
        showNotice(getRequestErrorMessage(error, 'Module could not be deleted.'), 'error');
      }
    }
  };

  const handleSaveMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModuleId || !mcqQuestion || !optionA || !optionB || !optionC || !optionD) return;

    setLoading(true);
    const response = await fetch('/api/admin/mcqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: selectedModuleId,
        quizId,
        mcqId: editingMcqId,
        question: mcqQuestion,
        options: [optionA, optionB, optionC, optionD],
        correctOption,
        explanation,
      }),
    });
    const result = await response.json();
    setLoading(false);
    if (!response.ok) {
      showNotice(result.error || 'MCQ could not be saved. Please try again.', 'error');
      return;
    }
    if (result.quizId) setQuizId(result.quizId);
    setShowMcqForm(false);
    showNotice(editingMcqId ? 'MCQ updated successfully.' : 'MCQ added successfully.');
    if (selectedModuleId) fetchQuizAndMcqs(selectedModuleId);
  };

  const handleDeleteMcq = async (mcqId: string) => {
    if (confirm('Delete this MCQ?')) {
      const response = await fetch(`/api/admin/mcqs?id=${encodeURIComponent(mcqId)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) {
        showNotice(result.error || 'MCQ could not be deleted.', 'error');
        return;
      }
      showNotice('MCQ deleted successfully.');
      if (selectedModuleId) fetchQuizAndMcqs(selectedModuleId);
    }
  };

  const studentCount = managedUsers.filter((u) => u.role === 'STUDENT').length;
  const teacherCount = managedUsers.filter((u) => u.role === 'TEACHER').length;
  const creatorCount = managedUsers.filter((u) => u.role === 'CREATOR').length;

  const saveDepartmentsList = (next: DepartmentItem[]) => {
    setDepartmentsList(next);
    try {
      localStorage.setItem('campusnotes_departments', JSON.stringify(next));
    } catch {}
  };

  const handleSaveDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptCode.trim() || !deptName.trim()) return;
    if (editingDeptId) {
      saveDepartmentsList(
        departmentsList.map((d) =>
          d.id === editingDeptId
            ? { ...d, code: deptCode.trim().toUpperCase(), name: deptName.trim(), faculty: deptFaculty.trim() }
            : d,
        ),
      );
      showNotice('Department updated successfully.');
    } else {
      saveDepartmentsList([
        ...departmentsList,
        {
          id: `dept-${Date.now()}`,
          code: deptCode.trim().toUpperCase(),
          name: deptName.trim(),
          faculty: deptFaculty.trim() || 'Faculty of Computing & IT',
        },
      ]);
      showNotice('Department added successfully.');
    }
    setEditingDeptId(null);
    setDeptCode('');
    setDeptName('');
    setDeptFaculty('Faculty of Computing & IT');
  };

  const handleDeleteDepartment = (id: string) => {
    saveDepartmentsList(departmentsList.filter((d) => d.id !== id));
    if (editingDeptId === id) {
      setEditingDeptId(null);
      setDeptCode('');
      setDeptName('');
    }
    showNotice('Department removed.');
  };

  const isUserTab = ['Manage Students', 'Manage Teachers', 'Manage Creators', 'Verify Accounts'].includes(activeTab);
  const roleFilter =
    activeTab === 'Manage Students'
      ? 'STUDENT'
      : activeTab === 'Manage Teachers'
        ? 'TEACHER'
        : activeTab === 'Manage Creators'
          ? 'CREATOR'
          : null;
  const filteredUsers = managedUsers.filter((u) => u.role !== 'ADMIN' && (!roleFilter || u.role === roleFilter));

  if (!isAdmin) {
    return (
      <div className="lavender-shell flex min-h-screen flex-col items-center justify-center p-4 text-[#28213b]">
        <div className="rounded-3xl border border-[#e5dbf8] bg-white p-8 text-center shadow-sm">
          <h1 className="mb-2 text-xl font-extrabold">Access Denied</h1>
          <p className="mb-5 text-xs text-[#79718d]">You need Admin privileges to view this page.</p>
          <Link href="/login" className="rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-5 py-2.5 text-xs font-bold text-white">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader showDashboardLink={false} />

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar
          role="admin"
          active={TAB_SIDEBAR_MAP[activeTab] || 'Dashboard'}
          userName={userEmail.split('@')[0] || 'Admin'}
          onSelectItem={(label) => {
            const next = SIDEBAR_TAB_MAP[label];
            if (next) {
              setActiveTab(next);
              if (['Manage Students', 'Manage Teachers', 'Manage Creators', 'Verify Accounts'].includes(next)) {
                void fetchUsers();
              }
            }
          }}
        />

        <div className="min-w-0 space-y-6">
          {/* Welcome Banner in original rich purple shade */}
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] p-6 text-white shadow-xl shadow-violet-950/10 sm:px-8 sm:py-8">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-200/20 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-violet-100">
                  <ShieldCheck className="h-4 w-4" /> System Overview &amp; Management
                </span>
                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Welcome, Admin!
                </h1>
                <p className="mt-2 max-w-lg text-sm leading-6 text-violet-50/90">
                  System Overview &amp; Management. Monitor students, teachers, creators, departments, courses, and approvals.
                </p>
              </div>
              <WelcomeBannerIllustration />
            </div>
          </section>

          {notice && (
            <div className={`rounded-2xl border px-4 py-3 text-sm font-bold ${notice.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`} role="status">
              {notice.text}
            </div>
          )}

          {activeTab === 'Dashboard' && (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Students', value: studentCount, icon: GraduationCap, tint: 'bg-[#e0f2fe] text-[#0284c7]' },
                  { label: 'Teachers', value: teacherCount, icon: Users, tint: 'bg-[#dcfce7] text-[#15803d]' },
                  { label: 'Creators', value: creatorCount, icon: FileText, tint: 'bg-[#fef3c7] text-[#d97706]' },
                  { label: 'Courses', value: courses.length, icon: Layers, tint: 'bg-[#ede9fe] text-[#7042b8]' },
                ].map(({ label, value, icon: Icon, tint }) => (
                  <article key={label} className="rounded-2xl border border-[#e5dbf8] bg-white/95 p-5 shadow-sm">
                    <div className="flex items-center gap-3.5">
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tint}`}>
                        <Icon className="h-6 w-6" />
                      </span>
                      <div>
                        <p className="text-2xl font-extrabold tracking-tight text-[#28213b]">{value}</p>
                        <p className="text-xs font-bold text-[#605873]">{label}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </section>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                  <h2 className="text-lg font-extrabold text-[#28213b]">Pending Approvals</h2>
                  <p className="mt-0.5 text-xs text-[#79718d]">Quick moderation and catalog review queues</p>
                  <div className="mt-4 space-y-3">
                    <button type="button" onClick={() => setActiveTab('Courses')} className="flex w-full items-center justify-between rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4 text-left transition hover:border-[#c3a9ff] hover:bg-[#f3eeff]">
                      <span className="flex items-center gap-3 text-sm font-bold text-[#28213b]">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0284c7]"><BookOpen className="h-4 w-4" /></span>
                        Course Approval &amp; Catalog
                      </span>
                      <span className="text-xs font-bold text-[#7042b8]">{courses.length} active →</span>
                    </button>

                    <Link href="/admin/notes" className="flex items-center justify-between rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4 transition hover:border-[#c3a9ff] hover:bg-[#f3eeff]">
                      <span className="flex items-center gap-3 text-sm font-bold text-[#28213b]">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ede9fe] text-[#7042b8]"><ShieldCheck className="h-4 w-4" /></span>
                        Notes Approval
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                        {pendingNotesCount} pending <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>

                    <button type="button" onClick={() => setActiveTab('MCQ Banks')} className="flex w-full items-center justify-between rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4 text-left transition hover:border-[#c3a9ff] hover:bg-[#f3eeff]">
                      <span className="flex items-center gap-3 text-sm font-bold text-[#28213b]">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fce7f3] text-[#db2777]"><HelpCircle className="h-4 w-4" /></span>
                        Quiz Approval &amp; MCQ Banks
                      </span>
                      <span className="text-xs font-bold text-[#7042b8]">{mcqs.length} MCQs →</span>
                    </button>
                  </div>
                </section>

                <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#28213b]">Platform Growth</h2>
                      <p className="mt-0.5 text-xs text-[#79718d]">Registered community distribution</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      <TrendingUp className="h-3.5 w-3.5" /> +12%
                    </span>
                  </div>
                  <Donut
                    centerLabel="total users"
                    centerValue={String(studentCount + teacherCount + creatorCount)}
                    slices={[
                      { label: 'Students', value: studentCount, color: '#7042b8' },
                      { label: 'Teachers', value: teacherCount, color: '#a17be9' },
                      { label: 'Creators', value: creatorCount, color: '#d9cbff' },
                    ]}
                  />
                </section>
              </div>
            </>
          )}

          {activeTab === 'Analytics' && <AnalyticsPanel />}

          {isUserTab && (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold text-[#28213b]">{activeTab}</h2>
                  <p className="text-xs text-[#79718d]">Verify accounts and manage roles across Students, Teachers, and Creators.</p>
                </div>
                <div className="flex gap-1.5">
                  {['Verify Accounts', 'Manage Students', 'Manage Teachers', 'Manage Creators'].map((t) => (
                    <button key={t} type="button" onClick={() => setActiveTab(t)} className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${activeTab === t ? 'bg-[#7042b8] text-white' : 'bg-[#f4f0ff] text-[#5e349e]'}`}>
                      {t.replace('Manage ', '')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-[#e8e0f7]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#7042b8] text-white">
                    <tr><th className="p-3.5">Name</th><th className="p-3.5">Email</th><th className="p-3.5">Role</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0ebfa]">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="even:bg-[#faf8ff]">
                        <td className="p-3.5 font-bold text-[#28213b]">{user.name}</td>
                        <td className="p-3.5 text-[#605873]">{user.email}</td>
                        <td className="p-3.5">
                          <select
                            aria-label={`Role for ${user.email}`}
                            value={user.role}
                            onChange={(event) => {
                              if (event.target.value === 'STUDENT' || event.target.value === 'TEACHER' || event.target.value === 'CREATOR') {
                                void handleUserRoleChange(user.id, event.target.value);
                              }
                            }}
                            className="rounded-xl border border-[#e2d8f8] bg-white px-3 py-1.5 text-xs font-bold text-[#4b287f] outline-none focus:border-[#7042b8]"
                          >
                            <option value="STUDENT">Student</option>
                            <option value="TEACHER">Teacher</option>
                            <option value="CREATOR">Creator</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr><td colSpan={3} className="p-6 text-center text-[#79718d]">No matching accounts found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'Manage Departments' && (
            <section className="flex flex-col gap-6 xl:flex-row">
              <div className="min-w-0 flex-1 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[#28213b]">
                  <Building2 className="h-5 w-5 text-[#7042b8]" /> Manage Departments
                </h2>
                <p className="mt-1 text-xs text-[#79718d]">PTUT academic departments and faculties</p>
                <div className="mt-5 overflow-x-auto rounded-2xl border border-[#e8e0f7]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#7042b8] font-bold text-white">
                        <th className="w-24 border-r border-white/20 p-3">Code</th>
                        <th className="border-r border-white/20 p-3">Department Name</th>
                        <th className="border-r border-white/20 p-3">Faculty</th>
                        <th className="w-24 p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ebfa]">
                      {departmentsList.length === 0 ? (
                        <tr><td colSpan={4} className="p-6 text-center font-medium text-[#a39ab8]">No departments added yet.</td></tr>
                      ) : (
                        departmentsList.map((dept) => (
                          <tr key={dept.id} className="text-[#28213b] even:bg-[#faf8ff] hover:bg-[#f3eeff]">
                            <td className="border-r border-[#f0ebfa] p-3 font-black text-[#7042b8]">{dept.code}</td>
                            <td className="border-r border-[#f0ebfa] p-3 font-bold">{dept.name}</td>
                            <td className="border-r border-[#f0ebfa] p-3 text-[#605873]">{dept.faculty}</td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${dept.name}`}
                                  onClick={() => {
                                    setEditingDeptId(dept.id);
                                    setDeptCode(dept.code);
                                    setDeptName(dept.name);
                                    setDeptFaculty(dept.faculty);
                                  }}
                                  className="rounded-lg border border-[#e2d8f8] p-1.5 text-[#5e349e] hover:bg-white"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${dept.name}`}
                                  onClick={() => handleDeleteDepartment(dept.id)}
                                  className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="w-full shrink-0 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm xl:w-80">
                <form onSubmit={handleSaveDepartment} className="space-y-4">
                  <h3 className="flex items-center gap-1.5 border-b border-[#f0ebfa] pb-3 text-lg font-extrabold text-[#28213b]">
                    {editingDeptId ? <Pencil className="h-4 w-4 text-[#7042b8]" /> : <Plus className="h-4 w-4 text-[#7042b8]" />}
                    {editingDeptId ? 'Edit Department' : 'Add Department'}
                  </h3>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Department Code</label>
                    <input type="text" placeholder="e.g. CS" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Department Name</label>
                    <input type="text" placeholder="e.g. Department of Computer Science" value={deptName} onChange={(e) => setDeptName(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Faculty</label>
                    <input type="text" placeholder="e.g. Faculty of Computing & IT" value={deptFaculty} onChange={(e) => setDeptFaculty(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-95">
                    {editingDeptId ? 'Save Department' : '+ Add Department'}
                  </button>
                  {editingDeptId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDeptId(null);
                        setDeptCode('');
                        setDeptName('');
                        setDeptFaculty('Faculty of Computing & IT');
                      }}
                      className="flex w-full items-center justify-center gap-1 rounded-xl border border-[#e2d8f8] py-2 text-xs font-bold text-[#5b5370] hover:bg-[#faf8ff]"
                    >
                      <X className="h-4 w-4" /> Cancel Edit
                    </button>
                  )}
                </form>
              </aside>
            </section>
          )}

          {activeTab === 'Manage Subjects' && (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[#28213b]">
                    <BookOpen className="h-5 w-5 text-[#7042b8]" /> Manage Subjects
                  </h2>
                  <p className="mt-1 text-xs text-[#79718d]">Academic subjects mapped to departments</p>
                </div>
                <button type="button" onClick={() => setActiveTab('Courses')} className="rounded-xl bg-[#f4f0ff] px-4 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#e7ddff]">
                  + Add / Manage Courses
                </button>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7042b8]">{c.code}</p>
                    <p className="mt-1 text-base font-extrabold text-[#28213b]">{c.title}</p>
                    <p className="mt-1 text-xs text-[#79718d]">{c.category}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'Complaints' || activeTab === 'Notifications') && (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-2xl font-extrabold text-[#28213b]">
                {activeTab === 'Complaints' ? <AlertCircle className="h-5 w-5 text-[#7042b8]" /> : <Bell className="h-5 w-5 text-[#7042b8]" />}
                {activeTab}
              </h2>
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4 text-sm text-[#48415c]">
                  <strong>Notes Moderation Queue:</strong> {pendingNotesCount} creator note submission(s) waiting for admin review.{' '}
                  <Link href="/admin/notes" className="font-bold text-[#7042b8] underline">Open Notes Approval →</Link>
                </div>
                <div className="rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4 text-sm text-[#48415c]">
                  <strong>System Status:</strong> All CampusNotes portals (Student, Teacher, Creator, Admin) are active.
                </div>
              </div>
            </section>
          )}

          {activeTab === 'Courses' && (
            <section className="flex flex-col gap-6 xl:flex-row">
              <div className="min-w-0 flex-1 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <h2 className="mb-4 text-2xl font-extrabold text-[#28213b]">Manage Courses</h2>
                <div className="overflow-x-auto rounded-2xl border border-[#e8e0f7]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#7042b8] font-bold text-white">
                        <th className="w-24 border-r border-white/20 p-3">Code</th>
                        <th className="border-r border-white/20 p-3">Course Title</th>
                        <th className="border-r border-white/20 p-3">Category</th>
                        <th className="border-r border-white/20 p-3">Enrollment</th>
                        <th className="w-20 p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ebfa]">
                      {courses.length === 0 ? (
                        <tr><td colSpan={5} className="p-6 text-center font-medium text-[#a39ab8]">No courses added yet.</td></tr>
                      ) : (
                        courses.map((c) => (
                          <tr key={c.id} className="text-[#28213b] even:bg-[#faf8ff] hover:bg-[#f3eeff]">
                            <td className="border-r border-[#f0ebfa] p-3 font-black text-[#7042b8]">{c.code}</td>
                            <td className="border-r border-[#f0ebfa] p-3 font-bold">{c.title}</td>
                            <td className="border-r border-[#f0ebfa] p-3 text-[#605873]">{c.category || 'CS'}</td>
                            <td className="border-r border-[#f0ebfa] p-3">
                              <select
                                aria-label={`Enrollment type for ${c.title}`}
                                value={c.enrollment_type || 'self'}
                                onChange={(event) => {
                                  if (isEnrollmentType(event.target.value)) void handleEnrollmentTypeChange(c.id, event.target.value);
                                }}
                                className="rounded-lg border border-[#e2d8f8] bg-white px-2 py-1 text-[11px] font-semibold"
                              >
                                <option value="self">Self enrollment</option>
                                <option value="assigned">Teacher assigned</option>
                                <option value="approval">Teacher approval</option>
                              </select>
                            </td>
                            <td className="p-3 text-center">
                              <button onClick={() => handleDeleteCourse(c.id)} className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="w-full shrink-0 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm xl:w-80">
                <form onSubmit={handleAddCourse} className="space-y-4">
                  <h3 className="flex items-center gap-1.5 border-b border-[#f0ebfa] pb-3 text-lg font-extrabold text-[#28213b]">
                    <Plus className="h-4 w-4 text-[#7042b8]" /> Add New Course
                  </h3>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Course Code</label>
                    <input type="text" placeholder="e.g. CS-301" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Course Title</label>
                    <input type="text" placeholder="e.g. Operating Systems" value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Category</label>
                    <select value={courseCategory} onChange={(e) => setCourseCategory(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8]">
                      <option value="Computer Science">Computer Science</option>
                      <option value="Software Engineering">Software Engineering</option>
                      <option value="Information Technology">Information Technology</option>
                      <option value="Artificial Intelligence">Artificial Intelligence</option>
                      <option value="Cyber Security">Cyber Security</option>
                      <option value="Data Science">Data Science</option>
                      <option value="Human Resources">Human Resources</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Enrollment Type</label>
                    <select value={courseEnrollmentType} onChange={(event) => { if (isEnrollmentType(event.target.value)) setCourseEnrollmentType(event.target.value); }} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8]">
                      <option value="self">Self enrollment</option>
                      <option value="assigned">Teacher assigned</option>
                      <option value="approval">Teacher approval</option>
                    </select>
                  </div>
                  <button type="submit" disabled={loading} className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-95">
                    {loading ? 'Creating...' : '+ Create Course'}
                  </button>
                </form>
              </aside>
            </section>
          )}

          {activeTab === 'Modules' && (
            <section className="flex flex-col items-start gap-5 xl:flex-row">
              <div className="min-w-0 flex-1 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <div className="mb-5">
                  <h2 className="text-2xl font-extrabold text-[#28213b]">Manage Modules &amp; Notes</h2>
                  <p className="mt-1 text-xs text-[#79718d]">Organize lesson content for each course.</p>
                </div>

                <div className="mb-4 rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-[#7042b8]">Select Course</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => {
                      clearModuleForm();
                      fetchModules(e.target.value);
                    }}
                    className="w-full rounded-xl border border-[#e2d8f8] bg-white p-2.5 text-sm font-semibold text-[#28213b] outline-none focus:border-[#7042b8]"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>Course: {c.code} {c.title}</option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#e8e0f7]">
                  <table className="w-full min-w-[36rem] border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#7042b8] font-bold text-white">
                        <th className="w-12 border-r border-white/20 px-3 py-3 text-center">#</th>
                        <th className="border-r border-white/20 px-4 py-3">Module Title</th>
                        <th className="w-24 whitespace-nowrap px-2 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ebfa]">
                      {modules.length === 0 ? (
                        <tr><td colSpan={3} className="p-8 text-center font-medium text-[#79718d]">No modules found for this course.</td></tr>
                      ) : (
                        modules.map((m, idx) => (
                          <tr key={m.id} className="text-[#28213b] even:bg-[#faf8ff] hover:bg-[#f3eeff]">
                            <td className="border-r border-[#f0ebfa] px-3 py-3 text-center font-semibold text-[#79718d]">{idx + 1}</td>
                            <td className="border-r border-[#f0ebfa] px-4 py-3.5 font-semibold">{m.title}</td>
                            <td className="px-2 py-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button type="button" onClick={() => handleEditModule(m)} aria-label={`Edit ${m.title}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2d8f8] text-[#5e349e] hover:bg-white"><Pencil className="h-4 w-4" /></button>
                                <button type="button" onClick={() => handleDeleteModule(m.id)} aria-label={`Delete ${m.title}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="w-full shrink-0 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm xl:w-80">
                <form onSubmit={handleSaveModule} className="space-y-4">
                  <h3 className="flex items-center gap-2 border-b border-[#f0ebfa] pb-3 text-lg font-extrabold text-[#28213b]">
                    {editingModuleId ? <Pencil className="h-4 w-4 text-[#7042b8]" /> : <Plus className="h-4 w-4 text-[#7042b8]" />}
                    {editingModuleId ? 'Edit Module' : 'Add Module to Course'}
                  </h3>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Module Title</label>
                    <input type="text" placeholder="e.g. Introduction & Basics" value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-sm font-medium text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#48415c]">Module Content</label>
                    <textarea rows={5} placeholder="Markdown supported..." value={moduleContent} onChange={(e) => setModuleContent(e.target.value)} required className="w-full resize-y rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-3 font-mono text-sm leading-6 text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white" />
                  </div>
                  <button type="submit" disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] py-3 text-xs font-bold text-white shadow-sm">
                    {loading ? 'Saving...' : editingModuleId ? 'Save Changes' : '+ Add Module'}
                  </button>
                  {editingModuleId && (
                    <button type="button" onClick={clearModuleForm} disabled={loading} className="flex w-full items-center justify-center gap-1 rounded-xl border border-[#e2d8f8] py-2 text-xs font-bold text-[#5b5370] hover:bg-[#faf8ff]">
                      <X className="h-4 w-4" /> Cancel Edit
                    </button>
                  )}
                </form>
              </aside>
            </section>
          )}

          {activeTab === 'MCQ Banks' && (
            <section className="flex flex-col gap-6 lg:flex-row">
              <div className="min-w-0 flex-1 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
                <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <h2 className="text-2xl font-extrabold text-[#28213b]">MCQ Bank Management</h2>
                  <button
                    onClick={() => {
                      setEditingMcqId(null);
                      setMcqQuestion('');
                      setOptionA('');
                      setOptionB('');
                      setOptionC('');
                      setOptionD('');
                      setShowMcqForm(true);
                    }}
                    className="shrink-0 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-5 py-2.5 text-xs font-bold text-white shadow-sm"
                  >
                    + Add MCQ
                  </button>
                </div>

                <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-[#7042b8]">Select Course</label>
                    <select value={selectedCourseId} onChange={(e) => fetchModules(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8]">
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>Course: {c.code} {c.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-[#7042b8]">Select Module</label>
                    <select value={selectedModuleId} onChange={(e) => fetchQuizAndMcqs(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8]">
                      {modules.map((m, idx) => (
                        <option key={m.id} value={m.id}>Module {idx + 1}: {m.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-[#e8e0f7]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#7042b8] font-bold text-white">
                        <th className="w-10 border-r border-white/20 p-3 text-center">#</th>
                        <th className="border-r border-white/20 p-3">Question</th>
                        <th className="w-16 border-r border-white/20 p-3 text-center">Correct</th>
                        <th className="w-28 p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0ebfa]">
                      {mcqs.length === 0 ? (
                        <tr><td colSpan={4} className="p-8 text-center font-medium text-[#a39ab8]">No MCQs found for this module. Click &quot;+ Add MCQ&quot; to create one.</td></tr>
                      ) : (
                        mcqs.map((mcq, idx) => (
                          <tr key={mcq.id} className="text-[#28213b] even:bg-[#faf8ff] hover:bg-[#f3eeff]">
                            <td className="border-r border-[#f0ebfa] p-3 text-center font-bold">{idx + 1}</td>
                            <td className="border-r border-[#f0ebfa] p-3 font-medium">{mcq.question}</td>
                            <td className="border-r border-[#f0ebfa] p-3 text-center font-black text-[#7042b8]">{String.fromCharCode(65 + mcq.correct_option)}</td>
                            <td className="p-3 text-center">
                              <button onClick={() => handleDeleteMcq(mcq.id)} className="rounded-lg p-1.5 font-bold text-rose-600 hover:bg-rose-50">Delete</button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {showMcqForm && (
                <aside className="w-full shrink-0 rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm lg:w-80">
                  <form onSubmit={handleSaveMcq} className="space-y-3">
                    <h3 className="border-b border-[#f0ebfa] pb-2 text-lg font-extrabold text-[#28213b]">Add MCQ</h3>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-[#605873]">Question</label>
                      <textarea rows={2} value={mcqQuestion} onChange={(e) => setMcqQuestion(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2 text-xs text-[#28213b]" />
                    </div>
                    {[['Option A', optionA, setOptionA], ['Option B', optionB, setOptionB], ['Option C', optionC, setOptionC], ['Option D', optionD, setOptionD]].map(([lbl, val, setter]) => (
                      <div key={String(lbl)}>
                        <label className="mb-0.5 block text-[10px] font-bold text-[#605873]">{String(lbl)}</label>
                        <input type="text" value={String(val)} onChange={(e) => (setter as (v: string) => void)(e.target.value)} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2 text-xs text-[#28213b]" />
                      </div>
                    ))}
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-[#605873]">Correct Option</label>
                      <div className="flex gap-3 text-xs font-bold text-[#28213b]">
                        {['A', 'B', 'C', 'D'].map((letter, idx) => (
                          <label key={letter} className="flex cursor-pointer items-center gap-1">
                            <input type="radio" name="correctOpt" checked={correctOption === idx} onChange={() => setCorrectOption(idx)} className="accent-[#7042b8]" />
                            <span>{letter}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-[#605873]">Explanation</label>
                      <textarea rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] p-2 text-xs text-[#28213b]" />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button type="submit" className="flex-1 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] py-2 text-xs font-bold text-white">Save</button>
                      <button type="button" onClick={() => setShowMcqForm(false)} className="flex-1 rounded-xl border border-[#e2d8f8] py-2 text-xs font-bold text-[#5e349e]">Cancel</button>
                    </div>
                  </form>
                </aside>
              )}
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
