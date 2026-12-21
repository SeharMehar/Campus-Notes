import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { readQuizToken } from '@/lib/quizToken';

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Please sign in to check quiz answers.' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
  const quizToken = typeof body.quizToken === 'string' ? body.quizToken : '';
  const questionIndex = Number(body.questionIndex);
  const selectedOption = Number(body.selectedOption);

  if (!moduleId || !quizToken) {
    return NextResponse.json({ error: 'Answer check is incomplete. Reload the quiz and try again.' }, { status: 400 });
  }
  if (!Number.isInteger(questionIndex) || questionIndex < 0 || !Number.isInteger(selectedOption) || selectedOption < 0 || selectedOption > 3) {
    return NextResponse.json({ error: 'Invalid answer selection.' }, { status: 400 });
  }

  const questions = readQuizToken(quizToken, moduleId);
  const question = questions?.[questionIndex];
  if (!question) {
    return NextResponse.json({ error: 'This quiz is expired or invalid. Reload it and try again.' }, { status: 400 });
  }

  return NextResponse.json({
    correct: selectedOption === question.correct_option,
    correctOption: question.correct_option,
    selectedOption,
    explanation: question.explanation,
  });
}
