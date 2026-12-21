import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionFromRequest } from '@/lib/session';

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { data: user } = await supabaseAdmin.from('users').select('id').eq('email', session.email.toLowerCase()).maybeSingle();
  if (!user) return NextResponse.json({ error: 'User account not found.' }, { status: 403 });

  const url = new URL(request.url);
  const courseId = url.searchParams.get('courseId');
  let progressQuery = supabaseAdmin.from('student_progress').select('*').eq('student_id', user.id);
  let attemptsQuery = supabaseAdmin.from('quiz_attempts').select('*').eq('student_id', user.id);
  if (courseId) {
    progressQuery = progressQuery.eq('course_id', courseId);
    attemptsQuery = attemptsQuery.eq('course_id', courseId);
  }
  const [{ data: progress }, { data: attempts }] = await Promise.all([
    progressQuery.order('updated_at', { ascending: false }),
    attemptsQuery.order('attempted_at', { ascending: false }),
  ]);
  return NextResponse.json({ progress: progress || [], attempts: attempts || [] });
}
