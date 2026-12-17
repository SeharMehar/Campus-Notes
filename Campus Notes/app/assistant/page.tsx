'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Send, Sparkles } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { AiRobotMascot } from '@/components/Illustrations';
import { bump } from '@/lib/progress';
import { track } from '@/lib/track';

interface Course { id: string; title: string; code?: string }
interface CourseModule { id: string; course_id: string; title: string; position: number }
interface Msg { role: 'user' | 'assistant'; content: string; error?: boolean }

export default function AiAssistantPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState('__direct__');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'AI Notes Assistant | CampusNotes';
    (async () => {
      try {
        const res = await fetch('/api/course-catalog', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return;
        const cList = (data.courses || []).map((c: Course) => ({ ...c, id: String(c.id) }));
        const mList = (data.modules || []).map((m: CourseModule) => ({
          ...m,
          id: String(m.id),
          course_id: String(m.course_id),
        }));
        setCourses(cList);
        setModules(mList);
      } finally {
        setLoadingCatalog(false);
      }
    })();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const selectedModule = useMemo(
    () => modules.find((m) => m.id === selectedModuleId) || null,
    [modules, selectedModuleId],
  );

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;

    const history: Msg[] = [...messages.filter((m) => !m.error), { role: 'user', content: question }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    bump('tutor');

    try {
      const isDirect = selectedModuleId === '__direct__' || !selectedModuleId;
      if (!isDirect) {
        track('tutor_message', { moduleId: selectedModuleId, courseId: selectedModule?.course_id });
      }

      const response = await fetch(isDirect ? '/api/ai/assistant' : '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isDirect
            ? { messages: history }
            : { moduleId: selectedModuleId, messages: history },
        ),
      });

      if (!response.ok) {
        const detail = (await response.text()).trim();
        throw new Error(detail || `Unable to get an answer (${response.status}).`);
      }
      if (!response.body) throw new Error('No response returned.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...history, { role: 'assistant', content: answer }]);
      }
      answer += decoder.decode();
      if (!answer.trim()) throw new Error('Empty response from AI Assistant.');
      setMessages([...history, { role: 'assistant', content: answer }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach AI Assistant.';
      setMessages([...history, { role: 'assistant', content: message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader>
        <Link href="/student" className="inline-flex items-center gap-1.5 rounded-full border border-[#e3d7fb] bg-white px-3.5 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#f4f0ff]">
          <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
        </Link>
      </SiteHeader>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#28213b] sm:text-4xl">
            Ask Anything from Your Notes
          </h1>
          <p className="mt-2 text-sm text-[#605873]">Select a note or ask CampusNotes AI directly...</p>

          <div className="mx-auto mt-5 flex max-w-lg flex-col items-center gap-2 sm:flex-row sm:justify-center">
            <label htmlFor="ai-select-note" className="text-xs font-extrabold text-[#4b287f]">Select Note:</label>
            <select
              id="ai-select-note"
              value={selectedModuleId}
              onChange={(e) => {
                setSelectedModuleId(e.target.value);
                setMessages([]);
              }}
              disabled={loadingCatalog}
              className="w-full flex-1 rounded-xl border border-[#e2d8f8] bg-white px-4 py-2.5 text-xs font-bold text-[#28213b] shadow-sm outline-none focus:border-[#7042b8]"
            >
              <option value="__direct__">Direct AI Chat (Ask Anything)</option>
              {modules.map((m) => {
                const course = courseById.get(m.course_id);
                return (
                  <option key={m.id} value={m.id}>
                    {course ? `${course.title} — ` : ''}{m.title}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Chat Workspace matching Panel 10 */}
        <section className="overflow-hidden rounded-[2rem] border border-[#dfd2fa] bg-white/95 p-5 shadow-[0_20px_55px_-24px_rgba(112,66,184,0.25)] backdrop-blur sm:p-8">
          <div className="grid items-end gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
            <div className="flex flex-col items-center justify-center">
              <AiRobotMascot className="floaty h-40 w-40 sm:h-44 sm:w-44" />
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#f3eeff] px-3 py-1 text-[11px] font-bold text-[#7042b8]">
                <Sparkles className="h-3 w-3" /> CampusNotes AI
              </span>
            </div>

            <div className="flex h-[390px] flex-col justify-between rounded-3xl border border-[#ede7fb] bg-[#faf8ff] p-4 sm:p-5">
              <div className="flex-1 space-y-3 overflow-y-auto pr-1" aria-live="polite">
                {messages.length === 0 ? (
                  <div className="space-y-3">
                    <div className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm border border-[#e6dff5] bg-white px-4 py-3 text-sm text-[#332d45] shadow-sm">
                      Hi! Ask me anything about your courses, or select a specific module above to ask directly from those notes.
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {[
                        'Explain normalization in simple words',
                        'Give me a real-life example of DBMS',
                        'Key points to revise for exams',
                      ].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void send(q)}
                          disabled={busy}
                          className="rounded-full border border-[#dfd4f7] bg-white px-3.5 py-1.5 text-xs font-bold text-[#5e349e] transition hover:bg-[#f3eeff] disabled:opacity-50"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div key={idx} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                          m.error
                            ? 'border border-amber-200 bg-amber-50 text-amber-900'
                            : m.role === 'user'
                              ? 'rounded-br-sm bg-gradient-to-r from-[#7c4dff] to-[#6838b8] text-white shadow-sm'
                              : 'rounded-bl-sm border border-[#e6dff5] bg-white text-[#28213b] shadow-sm'
                        }`}
                      >
                        {m.role === 'assistant' ? (
                          m.content ? (
                            <div className={`prose-ai text-sm ${busy && idx === messages.length - 1 ? 'cursor-blink' : ''}`}>
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                            </div>
                          ) : (
                            <span className="cursor-blink text-[#8a7da8]">Thinking</span>
                          )
                        ) : (
                          m.content
                        )}
                      </div>
                    </div>
                  ))
                )}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
                className="mt-4 flex items-center gap-2 rounded-full border border-[#e2d8f8] bg-white p-1.5 shadow-sm"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your question here..."
                  maxLength={500}
                  className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm text-[#28213b] outline-none placeholder:text-[#a39ab8]"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label="Send question"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] text-white shadow-sm transition hover:opacity-95 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
