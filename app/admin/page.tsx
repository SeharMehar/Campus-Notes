
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Layers, FileText, HelpCircle, LayoutDashboard, Plus, Trash2, ChartColumn, Users, Pencil, X } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import AnalyticsPanel from '@/components/AnalyticsPanel';
import SiteFooter from '@/components/SiteFooter';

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
  role: 'ADMIN' | 'STUDENT' | 'TEACHER';
}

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

export default function AdminDashboardPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState('admin@ptut');

  
  const [activeTab, setActiveTab] = useState('Analytics');

  
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);

  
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

  const handleUserRoleChange = async (userId: string, role: 'STUDENT' | 'TEACHER') => {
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
        void fetchCourses();
      } catch {
        localStorage.removeItem('user');
        setIsAdmin(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // The local admin session is initialized once on mount; auth navigation reloads this page.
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

  const handleLogout = async () => {
    try {
      const { error: authError } = await supabase.auth.signOut();
      if (authError) throw authError;
      const response = await fetch('/api/auth/login', { method: 'DELETE' });
      if (!response.ok) throw new Error('Unable to end your CampusNotes session.');
      localStorage.removeItem('user');
      router.push('/login');
    } catch (error) {
      console.error('Admin logout failed:', error);
      showNotice(error instanceof Error ? error.message : 'Unable to log out. Please try again.', 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-center items-center p-4 text-slate-800">
        <h1 className="text-xl font-extrabold mb-2">Access Denied</h1>
        <p className="text-xs text-gray-600 mb-4">You need Admin privileges to view this page.</p>
        <Link href="/login" className="bg-orange-500 text-white px-4 py-2 rounded text-xs font-bold">
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans flex flex-col justify-between">
      <div>
        {}
        <SiteHeader showLogoutButton={false}>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-700">
            <span className="hidden font-bold text-white sm:inline">{userEmail}</span>
            <button onClick={() => router.back()} title="Go Back" className="rounded border border-slate-200 bg-white p-2 transition hover:bg-orange-50"><ArrowLeft className="h-4 w-4" /></button>
            <button onClick={handleLogout} className="rounded bg-[#b85c38] px-4 py-2 font-bold text-white transition hover:bg-[#a45232]">Logout</button>
          </div>
        </SiteHeader>

        {notice && (
          <div className={`mx-6 mt-4 rounded border px-4 py-3 text-sm font-bold ${notice.type === 'success' ? 'border-green-300 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-700'}`} role="status">
            {notice.text}
          </div>
        )}

        {}
        <div className="max-w-7xl w-full mx-auto px-6 py-6 flex flex-col lg:flex-row gap-6">
          {}
          <aside className="w-full lg:w-56 bg-[#f1ece5] p-2 shrink-0 self-start">
            <div className="space-y-2">
              {[
                { name: 'Dashboard', icon: LayoutDashboard },
                { name: 'Analytics', icon: ChartColumn },
                { name: 'Courses', icon: Layers },
                { name: 'Modules', icon: FileText },
                { name: 'MCQ Banks', icon: HelpCircle },
                { name: 'Users & Roles', icon: Users },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.name;
                return (
                  <button
                    key={tab.name}
                    onClick={() => {
                      setActiveTab(tab.name);
                      if (tab.name === 'Users & Roles') void fetchUsers();
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded text-xs font-bold transition flex items-center gap-2.5 ${
                      isActive
                        ? 'bg-[#b85c38] text-white'
                        : 'text-slate-800 hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-orange-600" />
                    {tab.name}
                  </button>
                );
              })}
            </div>
          </aside>

          {}
          {activeTab === 'Analytics' && <AnalyticsPanel />}

          {}
          {activeTab === 'Dashboard' && (
            <main className="flex-1">
              <h1 className="text-3xl font-bold text-slate-900 mb-4">Dashboard Overview</h1>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="border-b-4 border-[#b85c38] bg-[#f1ece5] p-5 text-center">
                  <span className="text-3xl font-black text-orange-800 block mb-1">{courses.length}</span>
                  <span className="text-xs font-bold text-gray-600">Total Courses</span>
                </div>
                <div className="border-b-4 border-[#b85c38] bg-[#f1ece5] p-5 text-center">
                  <span className="text-3xl font-black text-orange-800 block mb-1">{modules.length}</span>
                  <span className="text-xs font-bold text-gray-600">Modules (Selected Course)</span>
                </div>
                <div className="border-b-4 border-[#b85c38] bg-[#f1ece5] p-5 text-center">
                  <span className="text-3xl font-black text-orange-800 block mb-1">{mcqs.length}</span>
                  <span className="text-xs font-bold text-gray-600">MCQs (Selected Module)</span>
                </div>
              </div>
            </main>
          )}

          {activeTab === 'Users & Roles' && (
            <main className="flex-1">
              <h1 className="mb-2 text-3xl font-bold text-slate-900">Users &amp; Roles</h1>
              <p className="mb-5 text-sm text-slate-600">Promote approved accounts to teacher so they can assign courses and manage requests.</p>
              <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#b85c38] text-white">
                    <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {managedUsers.filter((user) => user.role !== 'ADMIN').map((user) => (
                      <tr key={user.id}>
                        <td className="p-3 font-semibold">{user.name}</td>
                        <td className="p-3">{user.email}</td>
                        <td className="p-3">
                          <select
                            aria-label={`Role for ${user.email}`}
                            value={user.role}
                            onChange={(event) => {
                              if (event.target.value === 'STUDENT' || event.target.value === 'TEACHER') {
                                void handleUserRoleChange(user.id, event.target.value);
                              }
                            }}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            <option value="STUDENT">Student</option>
                            <option value="TEACHER">Teacher</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                    {managedUsers.filter((user) => user.role !== 'ADMIN').length === 0 && (
                      <tr><td colSpan={3} className="p-6 text-center text-slate-500">No student or teacher accounts found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </main>
          )}

          {}
          {activeTab === 'Courses' && (
            <main className="flex-1 flex flex-col lg:flex-row gap-6">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-slate-900 mb-4">Manage Courses</h1>
                <div className="overflow-x-auto bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#b85c38] text-white font-bold">
                        <th className="p-3 border-r border-white/30 w-24">Code</th>
                        <th className="p-3 border-r border-white/30">Course Title</th>
                        <th className="p-3 border-r border-white/30">Category</th>
                        <th className="p-3 border-r border-white/30">Enrollment</th>
                        <th className="p-3 text-center w-20">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {courses.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-gray-400 font-medium">No courses added yet.</td>
                        </tr>
                      ) : (
                        courses.map((c) => (
                          <tr key={c.id} className="even:bg-[#f4efe8] hover:bg-orange-50 text-slate-800">
                            <td className="p-3 border-r border-slate-200 font-black text-orange-800">{c.code}</td>
                            <td className="p-3 border-r border-slate-200 font-bold">{c.title}</td>
                            <td className="p-3 border-r border-slate-200">{c.category || 'CS'}</td>
                            <td className="p-3 border-r border-slate-200">
                              <select
                                aria-label={`Enrollment type for ${c.title}`}
                                value={c.enrollment_type || 'self'}
                                onChange={(event) => {
                                  if (isEnrollmentType(event.target.value)) void handleEnrollmentTypeChange(c.id, event.target.value);
                                }}
                                className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold"
                              >
                                <option value="self">Self enrollment</option>
                                <option value="assigned">Teacher assigned</option>
                                <option value="approval">Teacher approval</option>
                              </select>
                            </td>
                            <td className="p-3 text-center">
                              <button onClick={() => handleDeleteCourse(c.id)} className="text-red-600 hover:bg-red-50 p-1.5 rounded border border-red-200">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {}
              <aside className="w-full lg:w-80 bg-[#f1ece5] p-5 shrink-0">
                <form onSubmit={handleAddCourse} className="space-y-4">
                  <h2 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-300 flex items-center gap-1">
                    <Plus className="w-4 h-4" /> Add New Course
                  </h2>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Course Code</label>
                    <input
                      type="text"
                      placeholder="e.g. CS-301"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      required
                      className="w-full border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-orange-500 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Course Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Operating Systems"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      required
                      className="w-full border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-orange-500 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Category</label>
                    <select
                      value={courseCategory}
                      onChange={(e) => setCourseCategory(e.target.value)}
                      className="w-full border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-orange-500 font-bold bg-white"
                    >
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
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Enrollment Type</label>
                    <select
                      value={courseEnrollmentType}
                      onChange={(event) => {
                        if (isEnrollmentType(event.target.value)) setCourseEnrollmentType(event.target.value);
                      }}
                      className="w-full border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-orange-500 font-bold bg-white"
                    >
                      <option value="self">Self enrollment</option>
                      <option value="assigned">Teacher assigned</option>
                      <option value="approval">Teacher approval</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-orange-500 text-white font-bold text-xs py-3 rounded hover:bg-orange-600 transition shadow-md mt-2"
                  >
                    {loading ? 'Creating...' : '+ Create Course'}
                  </button>
                </form>
              </aside>
            </main>
          )}

          {}
          {activeTab === 'Modules' && (
            <main className="flex-1 flex flex-col xl:flex-row items-start gap-5">
              <div className="min-w-0 flex-1">
                <div className="mb-5">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Modules</h1>
                  <p className="mt-1 text-sm text-slate-500">Organize lesson content for each course.</p>
                </div>

                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Select Course</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => {
                      clearModuleForm();
                      fetchModules(e.target.value);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#b85c38] focus:ring-2 focus:ring-[#b85c38]/15"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>Course: {c.code} {c.title}</option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  <table className="w-full min-w-[36rem] text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#b85c38] text-white font-bold">
                        <th className="w-12 border-r border-white/30 px-3 py-3 text-center">#</th>
                        <th className="border-r border-white/30 px-4 py-3">Module Title</th>
                        <th className="w-24 whitespace-nowrap px-2 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {modules.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="p-8 text-center font-medium text-slate-500">No modules found for this course.</td>
                        </tr>
                      ) : (
                        modules.map((m, idx) => (
                          <tr key={m.id} className="text-slate-800 transition-colors even:bg-[#faf7f2] hover:bg-orange-50">
                            <td className="border-r border-slate-200 px-3 py-3 text-center font-semibold text-slate-500">{idx + 1}</td>
                            <td className="border-r border-slate-200 px-4 py-3.5 font-semibold">{m.title}</td>
                            <td className="px-2 py-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditModule(m)}
                                aria-label={`Edit ${m.title}`}
                                title="Edit module"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition hover:border-slate-400 hover:bg-white"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteModule(m.id)}
                                aria-label={`Delete ${m.title}`}
                                title="Delete module"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-600 transition hover:border-red-300 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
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

              {}
              <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-[#f8f4ee] p-5 shadow-sm xl:w-80">
                <form onSubmit={handleSaveModule} className="space-y-4">
                  <h2 className="flex items-center gap-2 border-b border-slate-200 pb-3 text-lg font-bold text-slate-900">
                    {editingModuleId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {editingModuleId ? 'Edit Module' : 'Add Module to Course'}
                  </h2>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Module Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Introduction & Basics"
                      value={moduleTitle}
                      onChange={(e) => setModuleTitle(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#b85c38] focus:ring-2 focus:ring-[#b85c38]/15"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Module Content</label>
                    <textarea
                      rows={5}
                      placeholder="Write Markdown here: use tables, images, numbered steps, and code blocks..."
                      value={moduleContent}
                      onChange={(e) => setModuleContent(e.target.value)}
                      required
                      className="w-full resize-y rounded-lg border border-slate-300 bg-white p-3 font-mono text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#b85c38] focus:ring-2 focus:ring-[#b85c38]/15"
                    />
                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      Supported: Markdown tables, images, algorithms/code blocks, lists, and headings.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-orange-500 text-white font-bold text-xs py-3 rounded hover:bg-orange-600 transition shadow-md"
                  >
                    {loading ? 'Saving...' : editingModuleId ? 'Save Changes' : '+ Add Module'}
                  </button>
                  {editingModuleId && (
                    <button
                      type="button"
                      onClick={clearModuleForm}
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-1 rounded border border-slate-300 py-2 text-xs font-bold text-slate-700 hover:bg-white disabled:opacity-50"
                    >
                      <X className="h-4 w-4" /> Cancel Edit
                    </button>
                  )}
                </form>
              </aside>
            </main>
          )}

          {}
          {activeTab === 'MCQ Banks' && (
            <main className="flex-1 flex flex-col lg:flex-row gap-6">
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <h1 className="text-3xl font-bold text-slate-900">MCQ Bank Management</h1>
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
                    className="bg-orange-500 text-white px-5 py-2 rounded text-xs font-bold hover:bg-orange-600 transition shrink-0 shadow-sm"
                  >
                    + Add MCQ
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Select Course</label>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => fetchModules(e.target.value)}
                      className="w-full border border-slate-300 rounded p-2.5 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-orange-500"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>Course: {c.code} {c.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Select Module</label>
                    <select
                      value={selectedModuleId}
                      onChange={(e) => fetchQuizAndMcqs(e.target.value)}
                      className="w-full border border-slate-300 rounded p-2.5 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-orange-500"
                    >
                      {modules.map((m, idx) => (
                        <option key={m.id} value={m.id}>Module {idx + 1}: {m.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#b85c38] text-white font-bold">
                        <th className="p-3 border-r border-white/30 w-10 text-center">#</th>
                        <th className="p-3 border-r border-white/30">Question</th>
                        <th className="p-3 border-r border-white/30 w-16 text-center">Correct</th>
                        <th className="p-3 text-center w-32">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {mcqs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-gray-400 font-medium">
                            No MCQs found for this module. Click &quot;+ Add MCQ&quot; to create one.
                          </td>
                        </tr>
                      ) : (
                        mcqs.map((mcq, idx) => (
                          <tr key={mcq.id} className="even:bg-[#f4efe8] hover:bg-orange-50 text-slate-800">
                            <td className="p-3 border-r border-slate-200 text-center font-bold">{idx + 1}</td>
                            <td className="p-3 border-r border-slate-200 font-medium">{mcq.question}</td>
                            <td className="p-3 border-r border-slate-200 text-center font-black text-orange-800">
                              {String.fromCharCode(65 + mcq.correct_option)}
                            </td>
                            <td className="p-3 text-center">
                              <button onClick={() => handleDeleteMcq(mcq.id)} className="text-red-600 hover:bg-red-50 p-1 rounded">
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {}
              {showMcqForm && (
                <aside className="w-full lg:w-80 bg-[#f1ece5] p-5 shrink-0">
                  <form onSubmit={handleSaveMcq} className="space-y-3">
                    <h2 className="text-lg font-bold text-slate-900 pb-2 border-b border-slate-300">Add MCQ</h2>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Question</label>
                      <textarea
                        rows={2}
                        value={mcqQuestion}
                        onChange={(e) => setMcqQuestion(e.target.value)}
                        required
                        className="w-full border border-slate-300 rounded p-2 text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Option A</label>
                      <input type="text" value={optionA} onChange={(e) => setOptionA(e.target.value)} required className="w-full border border-slate-300 rounded p-1.5 text-xs text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Option B</label>
                      <input type="text" value={optionB} onChange={(e) => setOptionB(e.target.value)} required className="w-full border border-slate-300 rounded p-1.5 text-xs text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Option C</label>
                      <input type="text" value={optionC} onChange={(e) => setOptionC(e.target.value)} required className="w-full border border-slate-300 rounded p-1.5 text-xs text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-0.5">Option D</label>
                      <input type="text" value={optionD} onChange={(e) => setOptionD(e.target.value)} required className="w-full border border-slate-300 rounded p-1.5 text-xs text-slate-800" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Correct Option</label>
                      <div className="flex gap-3 text-xs font-bold text-slate-800">
                        {['A', 'B', 'C', 'D'].map((letter, idx) => (
                          <label key={letter} className="flex items-center gap-1 cursor-pointer">
                            <input type="radio" name="correctOpt" checked={correctOption === idx} onChange={() => setCorrectOption(idx)} />
                            <span>{letter}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-600 mb-1">Explanation</label>
                      <textarea rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-xs text-slate-800" />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button type="submit" className="flex-1 bg-orange-500 text-white py-2 rounded text-xs font-bold hover:bg-orange-600">Save</button>
                      <button type="button" onClick={() => setShowMcqForm(false)} className="flex-1 border border-orange-500 text-orange-800 py-2 rounded text-xs font-bold">Cancel</button>
                    </div>
                  </form>
                </aside>
              )}
            </main>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}