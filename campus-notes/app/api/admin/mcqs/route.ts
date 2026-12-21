import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionFromRequest } from '@/lib/session';

function canManageCourseContent(request: Request): boolean {
  const role = getSessionFromRequest(request)?.role;
  return role === 'ADMIN' || role === 'TEACHER';
}

export async function GET(request: NextRequest) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  const moduleId = request.nextUrl.searchParams.get('moduleId')?.trim();
  if (!moduleId) return NextResponse.json({ error: 'moduleId is required.' }, { status: 400 });
  const { data: quiz, error: quizError } = await supabaseAdmin.from('quizzes').select('id').eq('module_id', moduleId).maybeSingle();
  if (quizError) return NextResponse.json({ error: quizError.message }, { status: 500 });
  if (!quiz) return NextResponse.json({ quizId: '', mcqs: [] });
  const { data: mcqs, error: mcqError } = await supabaseAdmin.from('mcqs').select('*').eq('quiz_id', quiz.id).order('id', { ascending: true });
  if (mcqError) return NextResponse.json({ error: mcqError.message }, { status: 500 });
  return NextResponse.json({ quizId: quiz.id, mcqs: mcqs || [] });
}

export async function POST(request: NextRequest) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  try {
    const body = await request.json();
    const moduleId = String(body.moduleId || '').trim();
    const mcqId = typeof body.mcqId === 'string' ? body.mcqId.trim() : '';
    const question = String(body.question || '').trim();
    const options = Array.isArray(body.options) ? body.options.map((value: unknown) => String(value || '').trim()) : [];
    const correctOption = Number(body.correctOption);
    const explanation = String(body.explanation || '').trim();
    if (!moduleId || !question || options.length !== 4 || options.some((option: string) => !option) || !Number.isInteger(correctOption) || correctOption < 0 || correctOption > 3) {
      return NextResponse.json({ error: 'Valid module, question, four options, and correct option are required.' }, { status: 400 });
    }

    const { data: module, error: moduleError } = await supabaseAdmin
      .from('modules')
      .select('id,title')
      .eq('id', moduleId)
      .maybeSingle();
    if (moduleError) return NextResponse.json({ error: 'Unable to verify the selected module.' }, { status: 500 });
    if (!module) return NextResponse.json({ error: 'Module not found.' }, { status: 404 });

    const requestedQuizId = typeof body.quizId === 'string' ? body.quizId.trim() : '';
    const { data: existingQuiz, error: existingQuizError } = await supabaseAdmin
      .from('quizzes')
      .select('id')
      .eq('module_id', moduleId)
      .maybeSingle();
    if (existingQuizError) return NextResponse.json({ error: 'Unable to verify the module quiz.' }, { status: 500 });
    if (requestedQuizId && requestedQuizId !== existingQuiz?.id) {
      return NextResponse.json({ error: 'The selected quiz does not belong to this module.' }, { status: 400 });
    }

    let quizId = existingQuiz?.id || '';
    if (!quizId) {
      const { data: createdQuiz, error: quizError } = await supabaseAdmin.from('quizzes').insert([{ id: randomUUID(), module_id: moduleId, subject: module.title || 'Module Quiz' }]).select('id').maybeSingle();
      if (quizError || !createdQuiz) return NextResponse.json({ error: quizError?.message || 'Unable to create quiz.' }, { status: 500 });
      quizId = createdQuiz.id;
    }

    if (mcqId) {
      const { data: existingMcq, error: mcqLookupError } = await supabaseAdmin
        .from('mcqs')
        .select('id')
        .eq('id', mcqId)
        .eq('quiz_id', quizId)
        .maybeSingle();
      if (mcqLookupError) return NextResponse.json({ error: 'Unable to verify the selected question.' }, { status: 500 });
      if (!existingMcq) return NextResponse.json({ error: 'Question not found for the selected module.' }, { status: 404 });

      const { error } = await supabaseAdmin.from('mcqs').update({ question, options, correct_option: correctOption, explanation }).eq('id', mcqId).eq('quiz_id', quizId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else {
      const { error } = await supabaseAdmin.from('mcqs').insert([{ id: randomUUID(), quiz_id: quizId, question, options, correct_option: correctOption, explanation }]);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, quizId });
  } catch {
    return NextResponse.json({ error: 'Unable to save MCQ.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  const mcqId = request.nextUrl.searchParams.get('id')?.trim();
  if (!mcqId) return NextResponse.json({ error: 'MCQ id is required.' }, { status: 400 });
  const { error } = await supabaseAdmin.from('mcqs').delete().eq('id', mcqId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
