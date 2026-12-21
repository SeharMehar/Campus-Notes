'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, BookOpen, CircleHelp, FileText, Pencil, Plus, RefreshCw, Save, Trash2, X,
} from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';

interface Course {
  id: string;
  title: string;
  code?: string;
}

interface Module {
  id: string;
  course_id: string;
  title: string;
  content: string;
  position: number;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

export default function TeacherContentPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [modules, setModules] = useState<Module[]>([]);
  const [moduleId, setModuleId] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quizId, setQuizId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [editingModuleId, setEditingModuleId] = useState('');
  const [questionId, setQuestionId] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctOption, setCorrectOption] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingLesson, setSavingLesson] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadModules = useCallback(async (selectedCourseId: string) => {
    const response = await fetch(`/api/admin/modules?courseId=${encodeURIComponent(selectedCourseId)}`, { cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Unable to load lessons.');
    const nextModules = Array.isArray(result.modules) ? result.modules as Module[] : [];
    setModules(nextModules);
    setModuleId((current) => nextModules.some((module) => module.id === current) ? current : nextModules[0]?.id || '');
    return nextModules;
  }, []);

  const loadQuestions = useCallback(async (selectedModuleId: string) => {
    const response = await fetch(`/api/admin/mcqs?moduleId=${encodeURIComponent(selectedModuleId)}`, { cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Unable to load quiz questions.');
    setQuizId(typeof result.quizId === 'string' ? result.quizId : '');
    setQuestions(Array.isArray(result.mcqs) ? result.mcqs as Question[] : []);
  }, []);

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      try {
        const sessionResponse = await fetch('/api/auth/session', { cache: 'no-store' });
        const sessionData = await sessionResponse.json().catch(() => ({}));
        if (sessionResponse.status === 401) {
          router.replace('/login');
          return;
        }
        if (!sessionResponse.ok) throw new Error(sessionData.error || 'Unable to verify your account.');
        if (sessionData.user?.role === 'STUDENT') {
          router.replace('/student');
          return;
        }
        if (!['TEACHER', 'ADMIN'].includes(sessionData.user?.role)) {
          throw new Error('This workspace is available to teacher accounts.');
        }
        const catalogResponse = await fetch('/api/course-catalog', { cache: 'no-store' });
        const catalogData = await catalogResponse.json().catch(() => ({}));
        if (!catalogResponse.ok) throw new Error(catalogData.error || 'Unable to load courses.');
        if (!active) return;
        const courseList = Array.isArray(catalogData.courses) ? catalogData.courses as Course[] : [];
        setCourses(courseList);
        const firstCourse = courseList[0];
        setCourseId(firstCourse?.id || '');
        if (firstCourse) {
          const firstCourseModules = await loadModules(firstCourse.id);
          if (firstCourseModules[0]) {
            setModuleId(firstCourseModules[0].id);
            await loadQuestions(firstCourseModules[0].id);
          }
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load course content.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void initialize();
    return () => { active = false; };
  }, [loadModules, loadQuestions, router]);

  const clearLessonForm = () => {
    setEditingModuleId('');
    setLessonTitle('');
    setLessonContent('');
  };

  const clearQuestionForm = () => {
    setQuestionId('');
    setQuestionText('');
    setOptions(['', '', '', '']);
    setCorrectOption(0);
    setExplanation('');
  };

  const saveLesson = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!courseId) return;
    setSavingLesson(true);
    setError('');
    setNotice('');
    try {
      const wasEditing = Boolean(editingModuleId);
      const response = await fetch('/api/admin/modules', {
        method: editingModuleId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          moduleId: editingModuleId,
          title: lessonTitle.trim(),
          content: lessonContent.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to save lesson.');
      const savedModule = result.module as Module | undefined;
      clearLessonForm();
      await loadModules(courseId);
      if (savedModule?.id) {
        setModuleId(savedModule.id);
        await loadQuestions(savedModule.id);
      }
      setNotice(wasEditing ? 'Lesson updated.' : 'Lesson added. A quiz is ready to add questions.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save lesson.');
    } finally {
      setSavingLesson(false);
    }
  };

  const deleteLesson = async (selectedModule: Module) => {
    if (!window.confirm(`Delete "${selectedModule.title}" and its quiz?`)) return;
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/modules?id=${encodeURIComponent(selectedModule.id)}`, { method: 'DELETE' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to delete lesson.');
      if (editingModuleId === selectedModule.id) clearLessonForm();
      if (moduleId === selectedModule.id) {
        setModuleId('');
        clearQuestionForm();
      }
      const nextModules = await loadModules(courseId);
      if (nextModules[0] && nextModules[0].id !== selectedModule.id) {
        setModuleId(nextModules[0].id);
        await loadQuestions(nextModules[0].id);
      } else {
        setQuestions([]);
        setQuizId('');
      }
      setNotice('Lesson deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete lesson.');
    }
  };

  const editQuestion = (question: Question) => {
    setQuestionId(question.id);
    setQuestionText(question.question);
    setOptions(question.options);
    setCorrectOption(question.correct_option);
    setExplanation(question.explanation || '');
  };

  const saveQuestion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!moduleId) return;
    setSavingQuestion(true);
    setError('');
    setNotice('');
    try {
      const wasEditing = Boolean(questionId);
      const response = await fetch('/api/admin/mcqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId,
          quizId,
          mcqId: questionId,
          question: questionText.trim(),
          options: options.map((option) => option.trim()),
          correctOption,
          explanation: explanation.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to save quiz question.');
      setQuizId(typeof result.quizId === 'string' ? result.quizId : quizId);
      clearQuestionForm();
      await loadQuestions(moduleId);
      setNotice(wasEditing ? 'Quiz question updated.' : 'Quiz question added.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save quiz question.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const deleteQuestion = async (selectedQuestion: Question) => {
    if (!window.confirm('Delete this quiz question?')) return;
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/mcqs?id=${encodeURIComponent(selectedQuestion.id)}`, { method: 'DELETE' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to delete quiz question.');
      if (questionId === selectedQuestion.id) clearQuestionForm();
      await loadQuestions(moduleId);
      setNotice('Quiz question deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete quiz question.');
    }
  };

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar role="teacher" active="Lessons & Quizzes" />
        <div className="min-w-0 space-y-6">
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] p-6 text-white shadow-xl shadow-violet-950/10 sm:p-9">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-100">
                  <BookOpen className="h-4 w-4" /> Teaching workspace
                </p>
                <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Lessons &amp; Quizzes</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-violet-50/90">
                  Create and update lessons and quiz questions in existing courses.
                </p>
              </div>
              <Link href="/teacher" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#4b287f] transition hover:bg-violet-50">
                <ArrowLeft className="h-4 w-4" /> Teacher dashboard
              </Link>
            </div>
          </section>

          {(error || notice) && (
            <div role={error ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
              {error || notice}
              {error && <button type="button" onClick={() => setError('')} className="ml-3 underline">Dismiss</button>}
            </div>
          )}

          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm sm:p-6">
            <label htmlFor="content-course" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#7042b8]">Choose a course</label>
            <select
              id="content-course"
              value={courseId}
              onChange={(event) => {
                const nextCourseId = event.target.value;
                setCourseId(nextCourseId);
                setModules([]);
                setModuleId('');
                setQuestions([]);
                setQuizId('');
                clearLessonForm();
                clearQuestionForm();
                setError('');
                if (nextCourseId) void loadModules(nextCourseId)
                  .then(async (nextModules) => {
                    if (nextModules[0]) {
                      setModuleId(nextModules[0].id);
                      await loadQuestions(nextModules[0].id);
                    }
                  })
                  .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load course content.'));
              }}
              disabled={loading || courses.length === 0}
              className="w-full max-w-xl rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none transition focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff] disabled:opacity-60"
            >
              <option value="">{loading ? 'Loading courses…' : courses.length ? 'Select a course' : 'No courses available'}</option>
              {courses.map((course) => <option key={course.id} value={course.id}>{course.code ? `${course.code} · ` : ''}{course.title}</option>)}
            </select>
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.15fr)]">
            <section className="overflow-hidden rounded-3xl border border-[#e8e0f7] bg-white shadow-sm">
              <div className="border-b border-[#f0ebfa] px-5 py-5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7042b8]"><FileText className="h-4 w-4" /> Course content</p>
                <h2 className="mt-1.5 text-xl font-extrabold text-[#28213b]">Lessons</h2>
              </div>
              <div className="space-y-2 p-4">
                {loading ? <p className="p-3 text-sm text-[#79718d]">Loading courses…</p> : modules.length ? modules.map((module) => (
                  <div key={module.id} className={`flex items-center gap-2 rounded-xl border p-3 transition ${moduleId === module.id ? 'border-[#c3a9ff] bg-[#f4f0ff]' : 'border-[#efe8fb] hover:border-[#dcd0fa]'}`}>
                    <button type="button" onClick={() => {
                      setModuleId(module.id);
                      setQuestions([]);
                      setQuizId('');
                      clearQuestionForm();
                      void loadQuestions(module.id).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to load quiz questions.'));
                    }} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-bold text-[#28213b]">{module.title}</span>
                      <span className="mt-0.5 block text-xs text-[#79718d]">Lesson {module.position}</span>
                    </button>
                    <button type="button" onClick={() => { setEditingModuleId(module.id); setLessonTitle(module.title); setLessonContent(module.content || ''); }} aria-label={`Edit ${module.title}`} className="rounded-lg p-2 text-[#605873] hover:bg-white hover:text-[#7042b8]"><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => void deleteLesson(module)} aria-label={`Delete ${module.title}`} className="rounded-lg p-2 text-[#605873] hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                )) : <p className="rounded-xl bg-[#faf8ff] p-4 text-sm text-[#79718d]">{courseId ? 'No lessons yet. Add your first lesson below.' : 'Choose a course to see its lessons.'}</p>}
              </div>
              <form onSubmit={(event) => void saveLesson(event)} className="space-y-3 border-t border-[#f0ebfa] p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-[#28213b]">{editingModuleId ? 'Edit lesson' : 'Add a lesson'}</h3>
                  {editingModuleId && <button type="button" onClick={clearLessonForm} className="inline-flex items-center gap-1 text-xs font-semibold text-[#79718d] hover:text-[#28213b]"><X className="h-3.5 w-3.5" /> Cancel</button>}
                </div>
                <input value={lessonTitle} onChange={(event) => setLessonTitle(event.target.value)} required maxLength={160} placeholder="Lesson title" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                <textarea value={lessonContent} onChange={(event) => setLessonContent(event.target.value)} required rows={7} placeholder="Write the lesson content. Markdown is supported." className="w-full resize-y rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm leading-6 outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                <button type="submit" disabled={!courseId || savingLesson} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50">
                  {savingLesson ? <RefreshCw className="h-4 w-4 animate-spin" /> : editingModuleId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {savingLesson ? 'Saving lesson…' : editingModuleId ? 'Update lesson' : 'Add lesson'}
                </button>
              </form>
            </section>

            <section className="overflow-hidden rounded-3xl border border-[#e8e0f7] bg-white shadow-sm">
              <div className="border-b border-[#f0ebfa] px-5 py-5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7042b8]"><CircleHelp className="h-4 w-4" /> Knowledge check</p>
                <h2 className="mt-1.5 text-xl font-extrabold text-[#28213b]">Quiz questions</h2>
                <p className="mt-1 text-xs text-[#79718d]">{modules.find((module) => module.id === moduleId)?.title || 'Select a lesson'} · Four answer choices per question</p>
              </div>
              <div className="divide-y divide-[#f0ebfa]">
                {questions.length ? questions.map((question, index) => (
                  <article key={question.id} className="flex items-start gap-3 p-4 sm:p-5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f3eeff] text-xs font-black text-[#5e349e]">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-6 text-[#28213b]">{question.question}</p>
                      <p className="mt-1.5 text-xs leading-5 text-[#79718d]">Answer: {question.options[question.correct_option]}</p>
                    </div>
                    <button type="button" onClick={() => editQuestion(question)} aria-label={`Edit question ${index + 1}`} className="rounded-lg p-2 text-[#605873] hover:bg-[#f3eeff] hover:text-[#7042b8]"><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => void deleteQuestion(question)} aria-label={`Delete question ${index + 1}`} className="rounded-lg p-2 text-[#605873] hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                  </article>
                )) : <p className="p-5 text-sm text-[#79718d]">{moduleId ? 'No quiz questions yet. Add questions below.' : 'Choose a lesson to manage its quiz.'}</p>}
              </div>
              <form onSubmit={(event) => void saveQuestion(event)} className="space-y-4 border-t border-[#f0ebfa] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-[#28213b]">{questionId ? 'Edit question' : 'Add a quiz question'}</h3>
                  {questionId && <button type="button" onClick={clearQuestionForm} className="inline-flex items-center gap-1 text-xs font-semibold text-[#79718d] hover:text-[#28213b]"><X className="h-3.5 w-3.5" /> Cancel</button>}
                </div>
                <textarea value={questionText} onChange={(event) => setQuestionText(event.target.value)} required rows={2} placeholder="Write a question" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                <div className="grid gap-3 sm:grid-cols-2">
                  {options.map((option, index) => (
                    <label key={index} className="block">
                      <span className="mb-1.5 block text-xs font-bold text-[#605873]">Option {String.fromCharCode(65 + index)}</span>
                      <input value={option} onChange={(event) => setOptions((current) => current.map((value, optionIndex) => optionIndex === index ? event.target.value : value))} required className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                    </label>
                  ))}
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[#605873]">Correct answer</span>
                  <select value={correctOption} onChange={(event) => setCorrectOption(Number(event.target.value))} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-sm outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]">
                    {options.map((_, index) => <option key={index} value={index}>Option {String.fromCharCode(65 + index)}</option>)}
                  </select>
                </label>
                <textarea value={explanation} onChange={(event) => setExplanation(event.target.value)} rows={2} placeholder="Explanation shown after students answer (optional)" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                <button type="submit" disabled={!moduleId || savingQuestion} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-3 text-sm font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50">
                  {savingQuestion ? <RefreshCw className="h-4 w-4 animate-spin" /> : questionId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {savingQuestion ? 'Saving question…' : questionId ? 'Update question' : 'Add question'}
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
