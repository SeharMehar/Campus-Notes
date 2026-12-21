'use client';

import { useState, useEffect, use, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import { track } from '@/lib/track';
import { addQuizRecord, markStudyDay } from '@/lib/progress';
import SiteFooter from '@/components/SiteFooter';
import { PASSING_SCORE } from '@/lib/quizScoring';
import { QuizChecklistIllustration } from '@/components/Illustrations';

interface MCQ {
  id: string;
  question: string;
  options: string[];
}

interface AnswerRecord {
  question: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

interface SelectionFeedback {
  selectedOption: number;
  correctOption: number;
  isCorrect: boolean;
  explanation: string;
}

function isMCQ(value: unknown): value is MCQ {
  if (!value || typeof value !== 'object') return false;
  const question = value as Partial<MCQ>;
  return typeof question.question === 'string' &&
    Array.isArray(question.options) &&
    question.options.length === 4 &&
    question.options.every((option) => typeof option === 'string');
}

function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `00:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function QuizWithBackNavigation({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const moduleId = resolvedParams.id;

  const [mcqs, setMcqs] = useState<MCQ[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quizError, setQuizError] = useState('');
  const [quizToken, setQuizToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkingAnswer, setCheckingAnswer] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [userAnswers, setUserAnswers] = useState<AnswerRecord[]>([]);
  const [answerIndices, setAnswerIndices] = useState<number[]>([]);
  const [moduleInfo, setModuleInfo] = useState<{ title: string; courseId: string } | null>(null);
  const [attemptStats, setAttemptStats] = useState({ attempts: 0, best: 0 });
  const [selectionFeedback, setSelectionFeedback] = useState<SelectionFeedback | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const fetchQuizMCQs = useCallback(async () => {
    setLoading(true);
    setQuizError('');
    setModuleInfo(null);

    try {
      const { data: moduleData } = await supabase
        .from('modules')
        .select('title, course_id')
        .eq('id', moduleId)
        .maybeSingle();
      if (moduleData) setModuleInfo({ title: moduleData.title, courseId: moduleData.course_id });

      const response = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId }),
      });
      const generated = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof generated.error === 'string' ? generated.error : 'Unable to load this quiz.');
      }

      const questions = Array.isArray(generated.questions) ? generated.questions.filter(isMCQ) : [];
      if (questions.length === 0 || typeof generated.quizToken !== 'string') {
        setMcqs([]);
        setQuizError('This module quiz could not be prepared. Please try again.');
        return;
      }

      setQuizToken(generated.quizToken);
      setMcqs(questions.map((question: MCQ, index: number) => ({
        ...question,
        id: `${moduleId}-${index}`,
      })));
      setSecondsLeft(15 * 60);
    } catch (error) {
      setMcqs([]);
      setQuizError(error instanceof Error ? error.message : 'Unable to load this quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    document.title = 'Quiz | CampusNotes';
    const statsTimer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(`quiz_stats_${moduleId}`) || '{"attempts":0,"best":0}');
        setAttemptStats({ attempts: Number(saved.attempts) || 0, best: Number(saved.best) || 0 });
      } catch {
        setAttemptStats({ attempts: 0, best: 0 });
      }
    }, 0);
    const fetchTimer = window.setTimeout(() => { void fetchQuizMCQs(); }, 0);
    return () => {
      window.clearTimeout(statsTimer);
      window.clearTimeout(fetchTimer);
    };
  }, [fetchQuizMCQs, moduleId]);

  useEffect(() => {
    if (loading || quizCompleted || mcqs.length === 0) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loading, mcqs.length, quizCompleted]);

  const currentMcq = mcqs[currentIndex];

  const handleSelectOption = async (index: number) => {
    if (selectedOption !== null || checkingAnswer) return;

    setSelectedOption(index);
    setSelectionFeedback(null);
    setQuizError('');
    setCheckingAnswer(true);
    try {
      const response = await fetch('/api/quiz/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, selectedOption: index, questionIndex: currentIndex, quizToken }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Unable to check this answer.');
      setSelectionFeedback({
        selectedOption: index,
        correctOption: Number(result.correctOption),
        isCorrect: result.correct === true,
        explanation: typeof result.explanation === 'string' ? result.explanation : '',
      });
      setAnswerIndices((prev) => [...prev, index]);
      setAnsweredCount((prev) => prev + 1);
    } catch (error) {
      setSelectedOption(null);
      setQuizError(error instanceof Error ? error.message : 'Unable to check this answer.');
    } finally {
      setCheckingAnswer(false);
    }
  };

  const handleNextQuestion = async () => {
    if (submitting) return;
    if (currentIndex < mcqs.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setSelectionFeedback(null);
      return;
    }

    setSubmitting(true);
    setQuizError('');
    try {
      const response = await fetch('/api/quiz/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, answers: answerIndices, quizToken }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof result.error === 'string' ? result.error : 'Unable to save quiz result.');
      }

      const finalPercent = Number(result.score) || 0;
      const correctCount = Number(result.correct) || 0;
      const answerResults = Array.isArray(result.answers) ? result.answers : [];
      setScore(correctCount);
      setUserAnswers(answerResults.map((answer: { question: string; selectedOption: number; correctOption: number; correct: boolean; explanation: string }, index: number) => ({
        question: answer.question,
        userAnswer: mcqs[index]?.options[answer.selectedOption] ?? 'No answer',
        correctAnswer: mcqs[index]?.options[answer.correctOption] ?? '',
        isCorrect: answer.correct,
        explanation: answer.explanation,
      })));
      if (result.passed && moduleInfo?.courseId) {
        track('module_completed', { courseId: moduleInfo.courseId, moduleId, value: finalPercent });
      }
      try {
        const key = `quiz_stats_${moduleId}`;
        const previous = JSON.parse(localStorage.getItem(key) || '{"attempts":0,"best":0}');
        const next = {
          attempts: (previous.attempts || 0) + 1,
          best: Math.max(previous.best || 0, finalPercent),
        };
        localStorage.setItem(key, JSON.stringify(next));
        setAttemptStats(next);
      } catch {
        setAttemptStats({ attempts: 1, best: finalPercent });
      }
      addQuizRecord({ moduleId: String(moduleId), title: moduleInfo?.title ?? 'Module', score: finalPercent, at: new Date().toISOString() });
      markStudyDay();
      track('quiz_completed', { courseId: moduleInfo?.courseId, moduleId, value: finalPercent });
      setQuizCompleted(true);
    } catch (error) {
      setQuizError(error instanceof Error ? error.message : 'Unable to save quiz result. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setAnsweredCount(0);
    setUserAnswers([]);
    setAnswerIndices([]);
    setQuizError('');
    setSelectionFeedback(null);
    setCheckingAnswer(false);
    setQuizCompleted(false);
    void fetchQuizMCQs();
  };

  if (loading) {
    return (
      <div className="lavender-shell flex min-h-screen flex-col items-center justify-center gap-4">
        <img src="/logos/campusnotes-mark.svg" alt="" className="h-14 w-14 animate-pulse" />
        <p className="text-sm font-semibold text-[#605873]">Loading quiz...</p>
      </div>
    );
  }

  if (mcqs.length === 0) {
    return (
      <div className="lavender-shell flex min-h-screen flex-col font-sans">
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
          <div className="rounded-3xl border border-[#e3d7fb] bg-white p-8 shadow-sm">
            <h1 className="text-3xl font-extrabold text-[#28213b]">{quizError ? 'Unable to load quiz' : 'Quiz not available yet'}</h1>
            <p className="mt-3 text-base leading-7 text-[#5b5370]">{quizError || 'This module quiz has not been added by an administrator. Go back to the tutorial and continue studying.'}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {quizError && <button type="button" onClick={() => void fetchQuizMCQs()} className="w3-btn text-sm">Try again</button>}
              <Link href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'} className="w3-btn w3-btn-dark text-sm">❮ Back to course</Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const totalQuestions = mcqs.length;
  const incorrectCount = totalQuestions - score;
  const percentageScore = Math.round((score / totalQuestions) * 100);
  const progressPercentage = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const circ = 2 * Math.PI * 54;
  const passed = percentageScore >= PASSING_SCORE;

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader>
        <button onClick={() => router.back()} title="Go Back" className="rounded-full border border-[#e3d7fb] bg-white p-2 text-[#5e349e] transition hover:bg-[#f4f0ff]">
          <ArrowLeft className="h-4 w-4" />
        </button>
      </SiteHeader>

      <div className="border-b border-[#e8e0f7] bg-white/75 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#7042b8]">{quizCompleted ? 'Quiz results' : 'Test your knowledge!'}</p>
            <h1 className="text-2xl font-extrabold text-[#28213b] md:text-3xl">{moduleInfo?.title ?? 'Module'} Quiz</h1>
          </div>
          {!quizCompleted && (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#dfd4f7] bg-white px-4 py-2 text-xs font-extrabold text-[#4b287f] shadow-sm">
                <Clock3 className="h-4 w-4 text-[#7042b8]" /> {formatClock(secondsLeft)}
              </span>
              <Link href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'} className="rounded-full border border-[#e3d7fb] bg-[#f4f0ff] px-4 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#eae1ff]">
                ✕ Quit
              </Link>
            </div>
          )}
        </div>
      </div>

      {quizCompleted ? (
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
          <div className="mb-8 flex flex-col items-center gap-8 rounded-3xl border border-[#e8e0f7] bg-white p-7 shadow-sm md:flex-row">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 120 120" className="h-40 w-40 -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="#eee8fa" strokeWidth="12" />
                <circle cx="60" cy="60" r="54" fill="none" stroke={passed ? '#7042b8' : '#8a829c'} strokeWidth="12" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - percentageScore / 100)} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold text-[#28213b]">{percentageScore}%</span>
                <span className="text-[11px] font-semibold text-[#79718d]">{passed ? 'Well done!' : 'Keep practising'}</span>
              </div>
            </div>
            <div className="w-full flex-1">
              <div className="mb-3 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-[#f4f0ff] p-4"><span className="block text-3xl font-extrabold text-[#28213b]">{totalQuestions}</span><span className="text-xs font-semibold text-[#605873]">Questions</span></div>
                <div className="rounded-2xl border-b-4 border-[#7042b8] bg-[#f4f0ff] p-4"><span className="block text-3xl font-extrabold text-[#7042b8]">{score}</span><span className="text-xs font-semibold text-[#605873]">Correct</span></div>
                <div className="rounded-2xl border-b-4 border-[#a39ab8] bg-[#faf8ff] p-4"><span className="block text-3xl font-extrabold text-[#605873]">{incorrectCount}</span><span className="text-xs font-semibold text-[#605873]">Incorrect</span></div>
              </div>
              <p className="text-xs font-medium text-[#79718d]">Attempts on this quiz: {attemptStats.attempts} | Best score: {attemptStats.best}%</p>
            </div>
          </div>

          <h2 className="mb-3 text-2xl font-extrabold text-[#28213b]">Review your answers</h2>
          <div className="mb-8 overflow-x-auto rounded-3xl border border-[#e8e0f7] bg-white shadow-sm">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#7042b8] text-white">
                  <th className="border-r border-white/20 p-3.5">Question</th>
                  <th className="border-r border-white/20 p-3.5">Your answer</th>
                  <th className="border-r border-white/20 p-3.5">Correct answer</th>
                  <th className="border-r border-white/20 p-3.5">Explanation</th>
                  <th className="p-3.5 text-center">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ebfa]">
                {userAnswers.map((row, idx) => (
                  <tr key={idx} className="even:bg-[#faf8ff]">
                    <td className="p-3.5 font-semibold text-[#28213b]">{row.question}</td>
                    <td className="p-3.5 text-[#5b5370]">{row.userAnswer}</td>
                    <td className="p-3.5 text-[#5b5370]">{row.correctAnswer}</td>
                    <td className="p-3.5 text-[#605873]">{row.explanation}</td>
                    <td className="p-3.5 text-center font-bold">
                      {row.isCorrect ? <span className="text-emerald-700">✔ Pass</span> : <span className="text-rose-600">✘ Fail</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={handleRetake} className="w3-btn text-sm">↻ Retake quiz</button>
            <Link href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'} className="w3-btn w3-btn-dark text-sm">❮ Back to course</Link>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
          <div className="mb-6 flex items-center justify-between gap-4 text-xs font-bold text-[#605873]">
            <span className="shrink-0">Question {currentIndex + 1} of {totalQuestions}</span>
            <div className="h-2.5 max-w-md flex-1 overflow-hidden rounded-full bg-[#e8e0f7]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] transition-all duration-300" style={{ width: `${progressPercentage}%` }} />
            </div>
            <span className="shrink-0">Answered: {answeredCount} / {totalQuestions}</span>
          </div>

          <div className="grid items-center gap-8 rounded-[2rem] border border-[#e8e0f7] bg-white p-6 shadow-[0_14px_38px_-20px_rgba(112,66,184,0.2)] sm:p-9 lg:grid-cols-[1fr_200px]">
            <div>
              {quizError && (
                <p role="alert" className="mb-5 rounded-xl border border-[#d9cfff] bg-[#f3efff] p-3 text-sm font-semibold text-[#5e4d7b]">
                  {quizError}
                  {quizError.toLowerCase().includes('sign in') && <Link href="/login" className="ml-2 underline">Sign in</Link>}
                </p>
              )}

              <h2 className="mb-6 text-xl font-extrabold leading-8 text-[#28213b] sm:text-2xl">
                Q{currentIndex + 1}. {currentMcq.question}
              </h2>

              <div className="mb-6 space-y-3">
                {currentMcq.options.map((optionText, idx) => {
                  const optionLabel = String.fromCharCode(65 + idx);
                  const isSelected = selectedOption === idx;
                  const isCorrectOption = selectionFeedback?.correctOption === idx;
                  let style = 'border-[#e8e0f7] bg-[#faf8ff] hover:border-[#c3a9ff] hover:bg-[#f3eeff] text-[#28213b]';
                  let badge = null;
                  if (selectionFeedback) {
                    if (isCorrectOption) {
                      style = 'border-emerald-500 bg-emerald-50 text-emerald-800';
                      badge = <span className="text-xs font-bold text-emerald-700">Correct</span>;
                    } else if (isSelected) {
                      style = 'border-rose-500 bg-rose-50 text-rose-800';
                      badge = <span className="text-xs font-bold text-rose-700">Incorrect</span>;
                    } else {
                      style = 'border-[#f0ebfa] bg-[#faf8ff] text-[#a39ab8]';
                    }
                  } else if (checkingAnswer && isSelected) {
                    style = 'border-amber-400 bg-amber-50 text-amber-900';
                    badge = <span className="text-xs font-bold text-amber-800">Checking…</span>;
                  } else if (selectedOption !== null) {
                    style = 'border-[#f0ebfa] bg-[#faf8ff] text-[#a39ab8]';
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(idx)}
                      disabled={selectedOption !== null}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${style}`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#5e349e] shadow-sm ring-1 ring-[#e6dff5]">
                          {optionLabel}
                        </span>
                        {optionText}
                      </span>
                      {badge}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                selectionFeedback ? (
                  <p className={`mb-6 rounded-2xl border-l-[5px] p-4 text-sm leading-6 ${selectionFeedback.isCorrect ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-rose-500 bg-rose-50 text-rose-800'}`}>
                    <strong>{selectionFeedback.isCorrect ? 'Correct.' : 'Incorrect.'}</strong>{' '}
                    {selectionFeedback.explanation || 'Review the correct option and continue when ready.'}
                  </p>
                ) : (
                  <p className="mb-6 rounded-2xl border-l-[5px] border-[#7042b8] bg-[#f3efff] p-4 text-sm leading-6 text-[#4b287f]">
                    Checking your answer…
                  </p>
                )
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <Link
                  href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e2d8f8] bg-white px-4 py-2.5 text-xs font-bold text-[#5e349e] hover:bg-[#f4f0ff]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Notes
                </Link>

                {selectedOption !== null && (
                  <button
                    onClick={handleNextQuestion}
                    disabled={submitting || selectionFeedback === null}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:cursor-wait disabled:opacity-60"
                  >
                    {submitting ? 'Saving quiz…' : currentIndex < totalQuestions - 1 ? 'Next' : 'Finish Quiz'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="hidden lg:block">
              <QuizChecklistIllustration />
            </div>
          </div>
        </main>
      )}

      <SiteFooter />
    </div>
  );
}
