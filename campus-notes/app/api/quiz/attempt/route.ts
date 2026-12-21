import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionFromRequest } from '@/lib/session';
import { loadCourseAccess, moduleAccessFailure } from '@/lib/courseAccess';
import { readQuizToken } from '@/lib/quizToken';
import { PASSING_SCORE } from '@/lib/quizScoring';

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Please sign in to submit a quiz.' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
  const selectedAnswers: unknown[] = Array.isArray(body.answers) ? body.answers : [];
  const quizToken = typeof body.quizToken === 'string' ? body.quizToken : '';
  if (!moduleId || !quizToken) return NextResponse.json({ error: 'Quiz submission is incomplete. Reload the quiz and try again.' }, { status: 400 });
  const questions = readQuizToken(quizToken, moduleId);
  if (!questions) return NextResponse.json({ error: 'This quiz has expired or is invalid. Reload it and try again.' }, { status: 400 });
  if (
    selectedAnswers.length !== questions.length ||
    selectedAnswers.some((answer) =>
      typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer > 3
    )
  ) {
    return NextResponse.json({ error: 'Answer every question before submitting.' }, { status: 400 });
  }

  const { data: user } = await supabaseAdmin
    .from('users')
    .select('id, role')
    .eq('email', session.email.toLowerCase())
    .maybeSingle();
  if (!user) return NextResponse.json({ error: 'User account not found.' }, { status: 403 });

  const { data: module } = await supabaseAdmin
    .from('modules')
    .select('id, course_id')
    .eq('id', moduleId)
    .maybeSingle();
  if (!module) return NextResponse.json({ error: 'Module not found.' }, { status: 404 });

  const courseAccess = await loadCourseAccess(request, String(module.course_id));
  const accessibleModule = courseAccess?.modules.find((item) => String(item.id) === moduleId);
  if (!accessibleModule) return NextResponse.json({ error: 'Module not found.' }, { status: 404 });
  if (!accessibleModule.unlocked) {
    const failure = moduleAccessFailure(accessibleModule);
    return NextResponse.json({ error: failure.error }, { status: failure.status });
  }

  let correct = 0;
  const answers = questions.map((question, index) => {
    const selected = Number(selectedAnswers[index]);
    const isCorrect = Number.isInteger(selected) && selected === question.correct_option;
    if (isCorrect) correct += 1;
    return {
      question: question.question,
      selectedOption: Number.isInteger(selected) ? selected : null,
      correctOption: question.correct_option,
      correct: isCorrect,
      explanation: question.explanation,
    };
  });
  const score = Math.round((correct / questions.length) * 100);
  const passed = score >= PASSING_SCORE;

  const { error: attemptError } = await supabaseAdmin.from('quiz_attempts').insert([{
    student_id: user.id,
    course_id: module.course_id,
    module_id: moduleId,
    score,
    correct_answers: correct,
    total_questions: questions.length,
    passed,
    answers,
  }]);
  if (attemptError) return NextResponse.json({ error: 'Unable to save quiz attempt.' }, { status: 500 });

  if (passed) {
    const { error: progressError } = await supabaseAdmin.from('student_progress').upsert([{
      student_id: user.id,
      course_id: module.course_id,
      module_id: moduleId,
      completed: true,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }], { onConflict: 'student_id,course_id,module_id' });
    if (progressError) return NextResponse.json({ error: 'Quiz passed but progress could not be saved.' }, { status: 500 });
  }

  return NextResponse.json({
    passed,
    score,
    correct,
    total: questions.length,
    passingScore: PASSING_SCORE,
    answers,
  });
}
