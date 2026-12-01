import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionFromRequest } from '@/lib/session';

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { data: user } = await supabaseAdmin.from('users').select('id,role').eq('email', session.email.toLowerCase()).maybeSingle();
  if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 403 });

  if (user.role === 'TEACHER' || user.role === 'ADMIN') {
    const { data: enrollments } = await supabaseAdmin
      .from('course_enrollments')
      .select('*, users:student_id(id,name,email), courses:course_id(id,title,code)')
      .order('updated_at', { ascending: false });
    return NextResponse.json({ enrollments: enrollments || [] });
  }
  const { data: enrollments } = await supabaseAdmin
    .from('course_enrollments')
    .select('*, courses:course_id(id,title,code,enrollment_type)')
    .eq('student_id', user.id)
    .order('updated_at', { ascending: false });
  return NextResponse.json({ enrollments: enrollments || [] });
}

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const courseId = typeof body.courseId === 'string' ? body.courseId : '';
  if (!courseId) return NextResponse.json({ error: 'courseId is required.' }, { status: 400 });

  const { data: user } = await supabaseAdmin.from('users').select('id,role').eq('email', session.email.toLowerCase()).maybeSingle();
  if (!user) return NextResponse.json({ error: 'User not found.' }, { status: 403 });
  if (user.role !== 'STUDENT' && user.role !== 'ADMIN') return NextResponse.json({ error: 'Only students can request enrollment.' }, { status: 403 });

  const { data: course } = await supabaseAdmin.from('courses').select('id,enrollment_type').eq('id', courseId).maybeSingle();
  if (!course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  if (course.enrollment_type === 'assigned') return NextResponse.json({ error: 'This course must be assigned by a teacher.' }, { status: 403 });

  const status = course.enrollment_type === 'approval' ? 'pending' : 'active';
  const type = course.enrollment_type;
  const { error } = await supabaseAdmin.from('course_enrollments').upsert([{
    student_id: user.id,
    course_id: courseId,
    type,
    status,
  }], { onConflict: 'student_id,course_id' });
  if (error) return NextResponse.json({ error: 'Unable to update enrollment.' }, { status: 500 });
  return NextResponse.json({ success: true, status });
}
