export const PASSING_SCORE = 75;

export interface QuizQuestionItem {
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

export interface QuizEvaluationAnswer {
  question: string;
  selectedOption: number | null;
  correctOption: number;
  correct: boolean;
  explanation: string;
}

export interface QuizEvaluationResult {
  passed: boolean;
  score: number;
  correct: number;
  total: number;
  passingScore: number;
  answers: QuizEvaluationAnswer[];
}

export function calculateQuizScore(
  questions: QuizQuestionItem[],
  selectedAnswers: number[],
  passingScore = PASSING_SCORE,
): QuizEvaluationResult {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('Cannot score an empty quiz.');
  }

  let correct = 0;
  const answers: QuizEvaluationAnswer[] = questions.map((question, index) => {
    const selected = Number(selectedAnswers[index]);
    const validSelection = Number.isInteger(selected) && selected >= 0 && selected <= 3;
    const isCorrect = validSelection && selected === question.correct_option;
    if (isCorrect) correct += 1;
    return {
      question: question.question,
      selectedOption: validSelection ? selected : null,
      correctOption: question.correct_option,
      correct: isCorrect,
      explanation: question.explanation,
    };
  });

  const score = Math.round((correct / questions.length) * 100);
  return {
    passed: score >= passingScore,
    score,
    correct,
    total: questions.length,
    passingScore,
    answers,
  };
}
