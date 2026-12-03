
'use client';

import { useState, useEffect, use, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import { track } from '@/lib/track';
import { addQuizRecord, markStudyDay } from '@/lib/progress';
import SiteFooter from '@/components/SiteFooter';
import { PASSING_SCORE } from '@/lib/quizScoring';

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
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [userAnswers, setUserAnswers] = useState<AnswerRecord[]>([]);
  const [answerIndices, setAnswerIndices] = useState<number[]>([]);
  const [moduleInfo, setModuleInfo] = useState<{ title: string; courseId: string } | null>(null);
  const [attemptStats, setAttemptStats] = useState({ attempts: 0, best: 0 });
  const [selectionFeedback, setSelectionFeedback] = useState<SelectionFeedback | null>(null);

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
    } catch (error) {
      setMcqs([]);
      setQuizError(error instanceof Error ? error.message : 'Unable to load this quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    document.title = 'CampusNotes';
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

  const currentMcq = mcqs[currentIndex];

  const handleSelectOption = async (index: number) => {
    if (selectedOption !== null) return;

    setSelectedOption(index);
    setAnswerIndices((prev) => [...prev, index]);
    setAnsweredCount((prev) => prev + 1);
    setSelectionFeedback(null);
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
    } catch (error) {
      setQuizError(error instanceof Error ? error.message : 'Unable to check this answer.');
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
    setQuizCompleted(false);
    void fetchQuizMCQs();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f1ece5]">
        {}
        <img src="/logos/campusnotes-mark.svg" alt="" className="h-14 w-14 animate-pulse" />
        <p className="text-sm font-semibold text-slate-600">Loading quiz...</p>
      </div>
    );
  }

  if (mcqs.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-white font-sans">
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
          <div className="border-l-[5px] border-[#b85c38] bg-[#f1ece5] p-8">
            <h1 className="text-3xl font-bold text-slate-900">{quizError ? 'Unable to load quiz' : 'Quiz not available yet'}</h1>
            <p className="mt-3 text-base leading-7 text-slate-700">{quizError || 'This module quiz has not been added by an administrator. Go back to the tutorial and continue studying.'}</p>
            {quizError && <button type="button" onClick={() => void fetchQuizMCQs()} className="w3-btn mt-6 text-sm">Try again</button>}
            <Link href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'} className="w3-btn mt-6 text-sm">❮ Back to tutorial</Link>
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
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-800">
      <SiteHeader>
        <button onClick={() => router.back()} title="Go Back" className="rounded bg-white/10 p-2 text-white transition hover:bg-white/20"><ArrowLeft className="h-4 w-4" /></button>
        <Link href="/" className="hidden rounded px-3 py-2 text-xs font-bold text-white hover:bg-white/10 sm:block">All tutorials</Link>
      </SiteHeader>

      {}
      <div className="bg-[#f1ece5]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#b85c38]">{quizCompleted ? 'Quiz results' : 'Test yourself'}</p>
            <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">{moduleInfo?.title ?? 'Module'} Quiz</h1>
            <p className="mt-1 text-xs font-medium text-slate-600">Complete the quiz and review your answers.</p>
          </div>
          {!quizCompleted && (
            <Link href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'} className="w3-btn w3-btn-dark text-sm">✕ Quit quiz</Link>
          )}
        </div>
      </div>

      {quizCompleted ? (
        <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
          <div className="mb-8 flex flex-col items-center gap-8 md:flex-row">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 120 120" className="h-40 w-40 -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="#f1ece5" strokeWidth="12" />
                <circle cx="60" cy="60" r="54" fill="none" stroke={passed ? '#b85c38' : '#6d6055'} strokeWidth="12" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - percentageScore / 100)} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-900">{percentageScore}%</span>
                <span className="text-[11px] font-semibold text-slate-500">{passed ? 'Well done!' : 'Keep practising'}</span>
              </div>
            </div>
            <div className="w-full flex-1">
              <div className="mb-3 grid grid-cols-3 gap-3 text-center">
                <div className="bg-[#f1ece5] p-4"><span className="block text-3xl font-bold text-slate-900">{totalQuestions}</span><span className="text-xs font-semibold text-slate-600">Questions</span></div>
                <div className="border-b-4 border-[#b85c38] bg-[#f1ece5] p-4"><span className="block text-3xl font-bold text-[#b85c38]">{score}</span><span className="text-xs font-semibold text-slate-600">Correct</span></div>
                <div className="border-b-4 border-[#6d6055] bg-[#f1ece5] p-4"><span className="block text-3xl font-bold text-[#6d6055]">{incorrectCount}</span><span className="text-xs font-semibold text-slate-600">Incorrect</span></div>
              </div>
              <p className="text-xs font-medium text-slate-500">Attempts on this quiz: {attemptStats.attempts} | Best score: {attemptStats.best}%</p>
            </div>
          </div>

          <h2 className="mb-3 text-2xl font-bold text-slate-900">Review your answers</h2>
          <div className="mb-8 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#b85c38] text-white">
                  <th className="border border-white/30 p-3">Question</th>
                  <th className="border border-white/30 p-3">Your answer</th>
                  <th className="border border-white/30 p-3">Correct answer</th>
                  <th className="border border-white/30 p-3">Explanation</th>
                  <th className="border border-white/30 p-3 text-center">Result</th>
                </tr>
              </thead>
              <tbody>
                {userAnswers.map((row, idx) => (
                  <tr key={idx} className="even:bg-[#f4efe8]">
                    <td className="border border-slate-200 p-3 font-medium">{row.question}</td>
                    <td className="border border-slate-200 p-3">{row.userAnswer}</td>
                    <td className="border border-slate-200 p-3">{row.correctAnswer}</td>
                    <td className="border border-slate-200 p-3">{row.explanation}</td>
                    <td className="border border-slate-200 p-3 text-center font-bold">
                      {row.isCorrect ? <span className="text-[#b85c38]">✔ Pass</span> : <span className="text-[#6d6055]">✘ Fail</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={handleRetake} className="w3-btn text-sm">↻ Retake quiz</button>
            <Link href={moduleInfo ? `/course/${moduleInfo.courseId}` : '/'} className="w3-btn w3-btn-dark text-sm">❮ Back to tutorial</Link>
          </div>
        </main>
      ) : (
        <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
          <div className="mb-6 flex items-center justify-between gap-4 text-sm font-semibold text-slate-700">
            <span className="shrink-0">Question {currentIndex + 1} of {totalQuestions}</span>
            <div className="h-2.5 max-w-md flex-1 overflow-hidden rounded-full bg-[#f1ece5]"><div className="h-full bg-[#b85c38] transition-all duration-300" style={{ width: `${progressPercentage}%` }} /></div>
            <span className="shrink-0">Answered: {answeredCount} / {totalQuestions}</span>
          </div>

          {quizError && (
            <p role="alert" className="mb-5 rounded-xl border border-[#d6c6b8] bg-[#f1ece5] p-3 text-sm font-semibold text-[#6d6055]">
              {quizError}
              {quizError.toLowerCase().includes('sign in') && <Link href="/login" className="ml-2 underline">Sign in</Link>}
            </p>
          )}

          <h2 className="mb-6 text-2xl font-bold leading-9 text-slate-900">{currentMcq.question}</h2>

          <div className="mb-6 space-y-2.5">
            {currentMcq.options.map((optionText, idx) => {
              const optionLabel = String.fromCharCode(65 + idx);
              const isSelected = selectedOption === idx;
              const isCorrectOption = selectionFeedback?.correctOption === idx;
              let style = 'bg-[#f1ece5] hover:bg-[#e7ded4] text-slate-800';
              let badge = null;
              if (selectedOption !== null) {
                if (isCorrectOption) {
                  style = 'border border-green-500 bg-green-50 text-green-800';
                  badge = <span className="text-xs font-bold text-green-700">Correct</span>;
                } else if (isSelected) {
                  style = 'border border-red-500 bg-red-50 text-red-800';
                  badge = <span className="text-xs font-bold text-red-700">Incorrect</span>;
                } else {
                  style = 'bg-[#f1ece5] text-slate-400';
                }
              }
              return (
                <button key={idx} onClick={() => handleSelectOption(idx)} disabled={selectedOption !== null}
                  className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left text-[15px] font-semibold transition ${style}`}>
                  <span className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-xs font-bold text-slate-800">{optionLabel}</span>
                    {optionText}
                  </span>
                  {badge}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            selectionFeedback ? (
              <p className={`mb-6 border-l-[5px] p-4 text-sm leading-6 ${selectionFeedback.isCorrect ? 'border-green-500 bg-green-50 text-green-800' : 'border-red-500 bg-red-50 text-red-800'}`}>
                <strong>{selectionFeedback.isCorrect ? 'Correct.' : 'Incorrect.'}</strong>{' '}
                {selectionFeedback.explanation || 'Review the correct option and continue when ready.'}
              </p>
            ) : (
              <p className="mb-6 border-l-[5px] border-[#b85c38] bg-[#f1ece5] p-4 text-sm leading-6 text-slate-700">
                Checking your answer…
              </p>
            )
          )}

          {selectedOption !== null && (
            <div className="flex justify-end"><button onClick={handleNextQuestion} disabled={submitting || selectionFeedback === null} className="w3-btn px-7 text-sm disabled:cursor-wait disabled:opacity-60">{submitting ? 'Saving quiz…' : currentIndex < totalQuestions - 1 ? 'Next question ❯' : 'Finish quiz ❯'}</button></div>
          )}
        </main>
      )}

      <SiteFooter />
    </div>
  );
}
