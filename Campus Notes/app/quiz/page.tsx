'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock3, RefreshCw, Sparkles } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { QuizChecklistIllustration } from '@/components/Illustrations';

interface QuizQuestion {
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `00:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function DirectAiQuizPage() {
  const [topic, setTopic] = useState('');
  const [notesText, setNotesText] = useState('');
  const [count, setCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const [quizTitle, setQuizTitle] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [completed, setCompleted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  useEffect(() => {
    document.title = 'AI Quiz Generator | CampusNotes';
  }, []);

  useEffect(() => {
    if (questions.length === 0 || completed) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [completed, questions.length]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && !notesText.trim()) {
      setError('Enter a topic (e.g., Database Management System) or paste notes first.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), text: notesText.trim(), count }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error(data.error || 'Unable to generate quiz questions.');
      }
      setQuizTitle(data.title || topic.trim() || 'AI Practice Quiz');
      setQuestions(data.questions);
      setCurrentIndex(0);
      setSelectedAnswers({});
      setCompleted(false);
      setSecondsLeft(15 * 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const currentQ = questions[currentIndex];
  const selected = selectedAnswers[currentIndex] ?? null;
  const totalCorrect = questions.reduce((acc, q, i) => (selectedAnswers[i] === q.correct_option ? acc + 1 : acc), 0);
  const pct = questions.length ? Math.round((totalCorrect / questions.length) * 100) : 0;

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader>
        <Link href="/student" className="inline-flex items-center gap-1.5 rounded-full border border-[#e3d7fb] bg-white px-3.5 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#f4f0ff]">
          <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
        </Link>
      </SiteHeader>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {questions.length === 0 ? (
          <section className="mx-auto max-w-3xl rounded-[2rem] border border-[#dfd2fa] bg-white/95 p-6 shadow-[0_20px_55px_-24px_rgba(112,66,184,0.22)] sm:p-9">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eeff] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#7042b8]">
                <Sparkles className="h-3.5 w-3.5" /> Direct AI Quiz Generator
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#28213b]">Generate a Quiz with AI</h1>
              <p className="mt-2 text-sm text-[#5b5370]">Ask AI for a quiz on any subject or paste your lecture notes.</p>
            </div>

            <form onSubmit={(e) => void handleGenerate(e)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="ai-quiz-topic" className="mb-1.5 block text-xs font-bold text-[#48415c]">Topic or Course Name</label>
                <input
                  id="ai-quiz-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Database Management System, SQL Joins, OSI Model..."
                  className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-4 py-3 text-sm outline-none focus:border-[#7042b8] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="ai-quiz-notes" className="mb-1.5 block text-xs font-bold text-[#48415c]">Paste Notes (optional)</label>
                <textarea
                  id="ai-quiz-notes"
                  rows={4}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="Paste any study text to base the MCQs on..."
                  className="w-full resize-y rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-4 py-3 text-sm outline-none focus:border-[#7042b8] focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-xs font-bold text-[#48415c]">
                  Questions:
                  <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2 text-xs font-bold text-[#4b287f]">
                    <option value={5}>5 Questions</option>
                    <option value={8}>8 Questions</option>
                    <option value={10}>10 Questions</option>
                  </select>
                </label>

                <div className="flex flex-wrap gap-2">
                  {['Database Management System', 'Computer Networks', 'Software Engineering'].map((preset) => (
                    <button key={preset} type="button" onClick={() => setTopic(preset)} className="rounded-full bg-[#f4f0ff] px-3 py-1.5 text-[11px] font-bold text-[#5e349e] hover:bg-[#e7ddff]">
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}

              <button
                type="submit"
                disabled={generating}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
              >
                {generating ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {generating ? 'Generating AI Quiz...' : 'Generate AI Quiz'}
              </button>
            </form>
          </section>
        ) : completed ? (
          <section className="rounded-[2rem] border border-[#dfd2fa] bg-white/95 p-7 shadow-sm sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f0ebfa] pb-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#7042b8]">Quiz Results</p>
                <h1 className="text-3xl font-extrabold text-[#28213b]">{quizTitle} Quiz</h1>
              </div>
              <div className="rounded-2xl bg-[#f3eeff] px-5 py-3 text-center">
                <span className="block text-3xl font-extrabold text-[#7042b8]">{pct}%</span>
                <span className="text-xs font-bold text-[#5b5370]">{totalCorrect} / {questions.length} Correct</span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {questions.map((q, idx) => {
                const chosen = selectedAnswers[idx];
                const ok = chosen === q.correct_option;
                return (
                  <article key={idx} className="rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-bold text-[#28213b]">Q{idx + 1}. {q.question}</p>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {ok ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#605873]"><strong>Correct Answer:</strong> {q.options[q.correct_option]}</p>
                    <p className="mt-1 text-xs text-[#79718d]">{q.explanation}</p>
                  </article>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => { setQuestions([]); setCompleted(false); }} className="w3-btn text-sm">
                <Sparkles className="h-4 w-4" /> New AI Quiz
              </button>
              <button type="button" onClick={() => { setCurrentIndex(0); setSelectedAnswers({}); setCompleted(false); setSecondsLeft(15 * 60); }} className="w3-btn w3-btn-dark text-sm">
                Retake Same Quiz
              </button>
            </div>
          </section>
        ) : (
          /* Panel 9 Exact Quiz Screen */
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#dfd2fa] bg-white/90 px-6 py-5 shadow-sm">
              <div>
                <h1 className="text-2xl font-extrabold text-[#28213b] sm:text-3xl">{quizTitle} Quiz</h1>
                <p className="text-xs font-semibold text-[#7042b8]">Test your knowledge!</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#dfd4f7] bg-[#faf8ff] px-4 py-2 text-xs font-extrabold text-[#4b287f]">
                <Clock3 className="h-4 w-4 text-[#7042b8]" /> {formatClock(secondsLeft)}
              </span>
            </div>

            <div className="grid items-center gap-8 rounded-[2rem] border border-[#dfd2fa] bg-white/95 p-6 shadow-[0_14px_38px_-20px_rgba(112,66,184,0.2)] sm:p-9 lg:grid-cols-[1fr_200px]">
              <div>
                <div className="mb-4 flex items-center justify-between text-xs font-bold text-[#79718d]">
                  <span>Question {currentIndex + 1} of {questions.length}</span>
                  <span>{Object.keys(selectedAnswers).length} / {questions.length} answered</span>
                </div>
                <h2 className="mb-5 text-xl font-extrabold text-[#28213b] sm:text-2xl">
                  Q{currentIndex + 1}. {currentQ.question}
                </h2>
                <div className="space-y-3">
                  {currentQ.options.map((opt, idx) => {
                    const isPicked = selected === idx;
                    const isCorrect = idx === currentQ.correct_option;
                    let cls = 'border-[#e8e0f7] bg-[#faf8ff] hover:border-[#c3a9ff] hover:bg-[#f3eeff] text-[#28213b]';
                    if (selected !== null) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-800';
                      else if (isPicked) cls = 'border-rose-500 bg-rose-50 text-rose-800';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: idx }))}
                        disabled={selected !== null}
                        className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${cls}`}
                      >
                        <span className={`h-4 w-4 shrink-0 rounded-full border-2 ${isPicked ? 'border-[#7042b8] bg-[#7042b8]' : 'border-[#c3a9ff] bg-white'}`} />
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selected !== null && (
                  <p className={`mt-4 rounded-2xl border-l-4 p-3.5 text-xs leading-5 ${selected === currentQ.correct_option ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-rose-500 bg-rose-50 text-rose-800'}`}>
                    <strong>{selected === currentQ.correct_option ? 'Correct!' : 'Incorrect.'}</strong> {currentQ.explanation}
                  </p>
                )}

                <div className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    disabled={currentIndex === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2d8f8] bg-white px-5 py-2.5 text-xs font-bold text-[#5e349e] hover:bg-[#f4f0ff] disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" /> Previous
                  </button>

                  {currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((i) => i + 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-2.5 text-xs font-bold text-white shadow-sm"
                    >
                      Next <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCompleted(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-2.5 text-xs font-bold text-white shadow-sm"
                    >
                      Finish Quiz <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="hidden lg:block">
                <QuizChecklistIllustration />
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
