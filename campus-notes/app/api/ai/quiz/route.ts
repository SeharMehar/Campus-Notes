import { NextResponse } from 'next/server';
import { askClaude, extractJson } from '@/lib/ai';

export const maxDuration = 60;

interface QuizQuestion {
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

function buildTopicFallbackQuiz(topic: string, count: number): QuizQuestion[] {
  const clean = topic.trim() || 'this subject';
  const bank: QuizQuestion[] = [
    {
      question: `What is the primary purpose of studying ${clean}?`,
      options: [
        `To understand core principles and apply ${clean} effectively`,
        'To replace all practical problem solving',
        'To ignore structured design methods',
        'To memorize unrelated syntax only',
      ],
      correct_option: 0,
      explanation: `${clean} focuses on core principles, structured techniques, and practical application.`,
    },
    {
      question: `Which approach is best when analyzing a problem in ${clean}?`,
      options: [
        'Skip requirement analysis completely',
        'Break the problem into core components and evaluate trade-offs',
        'Choose an arbitrary approach without testing',
        'Rely solely on guesswork',
      ],
      correct_option: 1,
      explanation: `Breaking ${clean} problems into clear components allows accurate evaluation of trade-offs.`,
    },
    {
      question: `What is a key benefit of applying best practices in ${clean}?`,
      options: [
        'Increased redundancy and errors',
        'Higher consistency, reliability, and maintainability',
        'Slower performance across all scenarios',
        'Elimination of documentation',
      ],
      correct_option: 1,
      explanation: `Best practices in ${clean} improve consistency, reliability, and long-term maintainability.`,
    },
    {
      question: `When revising ${clean} for an exam, what should you prioritize first?`,
      options: [
        'Definitions, key mechanisms, and real-world examples',
        'Only page numbers',
        'Unrelated course titles',
        'Skipping core concepts',
      ],
      correct_option: 0,
      explanation: 'Connecting definitions, key mechanisms, and examples builds strong conceptual mastery.',
    },
    {
      question: `How are theoretical concepts in ${clean} typically validated?`,
      options: [
        'By avoiding practical testing',
        'Through structured scenarios, examples, and evaluation metrics',
        'By ignoring constraints',
        'Through random assumptions',
      ],
      correct_option: 1,
      explanation: 'Structured scenarios and measurable criteria validate how concepts perform in practice.',
    },
  ];
  return bank.slice(0, Math.min(count, bank.length));
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
    const notesText = typeof body?.text === 'string' ? body.text.trim() : '';
    const difficulty = typeof body?.difficulty === 'string' ? body.difficulty.trim() : 'University';
    const rawCount = Number(body?.count);
    const count = Number.isFinite(rawCount) ? Math.min(10, Math.max(3, Math.round(rawCount))) : 5;

    if (!topic && !notesText) {
      return NextResponse.json({ error: 'Please enter a topic or paste study notes to generate a quiz.' }, { status: 400 });
    }

    const label = topic || 'Custom Study Notes';
    const material = notesText.slice(0, 14000);

    try {
      const variation = Math.random().toString(36).slice(2, 8);
      const raw = await askClaude({
        system: `You are an expert university examiner. Create a fresh ${difficulty}-level MCQ quiz.
Reply with ONLY valid JSON in this exact format:
{"questions":[{"question":"...","options":["...","...","...","..."],"correct_option":0,"explanation":"..."}]}
Generate exactly ${count} distinct, high-quality multiple-choice questions. Each question must have 4 plausible options and a clear 1-2 sentence explanation. correct_option is 0, 1, 2, or 3.`,
        prompt: material
          ? `Variation: ${variation}\nTopic: ${label}\n\n<notes>\n${material}\n</notes>`
          : `Variation: ${variation}\nGenerate ${count} MCQs directly on the topic: "${label}".`,
        maxTokens: 2400,
        timeoutMs: 28000,
      });

      const parsed = extractJson(raw) as { questions?: QuizQuestion[] };
      const valid = Array.isArray(parsed.questions)
        ? parsed.questions.filter(
            (q) =>
              q &&
              typeof q.question === 'string' &&
              q.question.trim() &&
              Array.isArray(q.options) &&
              q.options.length === 4 &&
              q.options.every((o) => typeof o === 'string') &&
              Number.isInteger(q.correct_option) &&
              q.correct_option >= 0 &&
              q.correct_option < 4 &&
              typeof q.explanation === 'string',
          )
        : [];

      if (valid.length >= 3) {
        return NextResponse.json({ title: label, questions: valid.slice(0, count), source: 'ai' });
      }
    } catch (err) {
      console.warn('Direct AI quiz fell back:', err instanceof Error ? err.message : err);
    }

    return NextResponse.json({
      title: label,
      questions: buildTopicFallbackQuiz(label, count),
      source: 'fallback',
    });
  } catch (error) {
    console.error('Direct quiz error:', error);
    return NextResponse.json({ error: 'Unable to generate quiz right now.' }, { status: 500 });
  }
}
