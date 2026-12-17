import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getSessionFromRequest } from '@/lib/session';
import { getAuthRoleOverrides } from '@/lib/userRole';

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { data: teacher } = await supabaseAdmin.from('users').select('id,role').eq('email', session.email.toLowerCase()).maybeSingle();
  if (!teacher || !['TEACHER', 'ADMIN'].includes(teacher.role)) {
    return NextResponse.json({ error: 'Teacher or admin permission required.' }, { status: 403 });
  }
  const [{ data: rawStudents, error: studentsError }, { data: courses, error: coursesError }, { data: enrollments, error: enrollmentsError }, overrides] = await Promise.all([
    supabaseAdmin.from('users').select('id,name,email').eq('role', 'STUDENT').order('name'),
    supabaseAdmin.from('courses').select('id,title,code,enrollment_type').order('title'),
    supabaseAdmin.from('course_enrollments').select('*, users:student_id(id,name,email), courses:course_id(id,title,code)').order('updated_at', { ascending: false }),
    getAuthRoleOverrides(),
  ]);
  const students = (rawStudents || []).filter((s) => {
    const override = overrides.byId.get(String(s.id)) || overrides.byEmail.get(String(s.email || '').trim().toLowerCase());
    return !override || override === 'STUDENT';
  });
  if (studentsError || coursesError || enrollmentsError) {
    console.error('Teacher dashboard data load failed:', studentsError || coursesError || enrollmentsError);
    return NextResponse.json({ error: 'Unable to load teacher dashboard data.' }, { status: 500 });
  }

  const studentIds = [...new Set((enrollments || []).map((enrollment) => String(enrollment.student_id)))];
  const courseIds = [...new Set((enrollments || []).map((enrollment) => String(enrollment.course_id)))];
  const [moduleResult, progressResult, attemptsResult] = await Promise.all([
    courseIds.length
      ? supabaseAdmin.from('modules').select('id,course_id').in('course_id', courseIds)
      : Promise.resolve({ data: [], error: null }),
    studentIds.length
      ? supabaseAdmin.from('student_progress').select('student_id,course_id,module_id,completed').in('student_id', studentIds)
      : Promise.resolve({ data: [], error: null }),
    studentIds.length
      ? supabaseAdmin.from('quiz_attempts').select('student_id,course_id,score').in('student_id', studentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (moduleResult.error || progressResult.error || attemptsResult.error) {
    console.error('Teacher student progress load failed:', moduleResult.error || progressResult.error || attemptsResult.error);
    return NextResponse.json({ error: 'Unable to load assigned student progress.' }, { status: 500 });
  }

  const moduleCounts = new Map<string, number>();
  (moduleResult.data || []).forEach((courseModule) => {
    const courseId = String(courseModule.course_id);
    moduleCounts.set(courseId, (moduleCounts.get(courseId) || 0) + 1);
  });
  const enrichedEnrollments = (enrollments || []).map((enrollment) => {
    const studentId = String(enrollment.student_id);
    const courseId = String(enrollment.course_id);
    const completedModuleIds = new Set((progressResult.data || [])
      .filter((record) => String(record.student_id) === studentId && String(record.course_id) === courseId && record.completed)
      .map((record) => String(record.module_id)));
    const scores = (attemptsResult.data || [])
      .filter((attempt) => String(attempt.student_id) === studentId && String(attempt.course_id) === courseId)
      .map((attempt) => Number(attempt.score))
      .filter(Number.isFinite);
    return {
      ...enrollment,
      progress: {
        completedModules: completedModuleIds.size,
        totalModules: moduleCounts.get(courseId) || 0,
        quizAttempts: scores.length,
        averageQuizScore: scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null,
      },
    };
  });

  return NextResponse.json({ students: students || [], courses: courses || [], enrollments: enrichedEnrollments });
}

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const { data: teacher } = await supabaseAdmin
    .from('users')
    .select('id,role')
    .eq('email', session.email.toLowerCase())
    .maybeSingle();
  if (!teacher || !['TEACHER', 'ADMIN'].includes(teacher.role)) {
    return NextResponse.json({ error: 'Teacher or admin permission required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const enrollmentId = typeof body.enrollmentId === 'string' ? body.enrollmentId : '';
  const action = typeof body.action === 'string' ? body.action : '';
  const studentId = typeof body.studentId === 'string' ? body.studentId : '';
  const courseId = typeof body.courseId === 'string' ? body.courseId : '';

  if (action === 'assign') {
    if (!studentId || !courseId) return NextResponse.json({ error: 'studentId and courseId are required.' }, { status: 400 });
    const { error } = await supabaseAdmin.from('course_enrollments').upsert([{
      student_id: studentId,
      course_id: courseId,
      type: 'assigned',
      status: 'active',
      assigned_by: teacher.id,
    }], { onConflict: 'student_id,course_id' });
    if (error) return NextResponse.json({ error: 'Unable to assign course.' }, { status: 500 });
    return NextResponse.json({ success: true, status: 'active' });
  }

  if (!enrollmentId || !['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'Invalid enrollment action.' }, { status: 400 });
  }
  const status = action === 'approve' ? 'approved' : 'rejected';
  const { error } = await supabaseAdmin
    .from('course_enrollments')
    .update({ status, assigned_by: teacher.id, updated_at: new Date().toISOString() })
    .eq('id', enrollmentId);
  if (error) return NextResponse.json({ error: 'Unable to update enrollment.' }, { status: 500 });
  return NextResponse.json({ success: true, status });
}
