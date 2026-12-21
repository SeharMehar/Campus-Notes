import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const ENROLLMENT_TYPES = new Set(['self', 'assigned', 'approval']);

function isCourseManager(request: Request) {
  const role = getSessionFromRequest(request)?.role;
  return role === 'ADMIN' || role === 'TEACHER';
}

function isAdmin(request: Request) {
  return getSessionFromRequest(request)?.role === 'ADMIN';
}

export async function POST(request: Request) {
  if (!isCourseManager(request)) return NextResponse.json({ error: 'Teacher or Admin login required.' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const enrollmentType = typeof body.enrollmentType === 'string' ? body.enrollmentType : 'self';
  if (!code || !title || !ENROLLMENT_TYPES.has(enrollmentType)) {
    return NextResponse.json({ error: 'A course code, title, and valid enrollment type are required.' }, { status: 400 });
  }

  const { data: existingCourse, error: lookupError } = await supabaseAdmin
    .from('courses')
    .select('id')
    .eq('code', code)
    .maybeSingle();
  if (lookupError) {
    console.error('Course duplicate check failed:', lookupError);
    return NextResponse.json({ error: 'Unable to verify the course code.' }, { status: 500 });
  }
  if (existingCourse) return NextResponse.json({ error: 'A course with this code already exists.' }, { status: 409 });

  const { data: course, error } = await supabaseAdmin
    .from('courses')
    .insert([{
      id: randomUUID(),
      code,
      title,
      category: category || 'Computer Science',
      enrollment_type: enrollmentType,
    }])
    .select('id,code,title,category,enrollment_type')
    .single();
  if (error || !course) {
    console.error('Course creation failed:', error);
    return NextResponse.json({ error: 'Unable to create the course.' }, { status: 500 });
  }
  return NextResponse.json({ course }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!isCourseManager(request)) return NextResponse.json({ error: 'Teacher or Admin login required.' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
  const enrollmentType = typeof body.enrollmentType === 'string' ? body.enrollmentType : '';
  if (!courseId || !ENROLLMENT_TYPES.has(enrollmentType)) {
    return NextResponse.json({ error: 'A valid course and enrollment type are required.' }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from('courses')
    .update({ enrollment_type: enrollmentType })
    .eq('id', courseId);
  if (error) {
    console.error('Course enrollment mode update failed:', error);
    return NextResponse.json({ error: 'Unable to update course enrollment mode.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, enrollmentType });
}

export async function DELETE(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });

  const courseId = new URL(request.url).searchParams.get('id')?.trim();
  if (!courseId) return NextResponse.json({ error: 'Course id is required.' }, { status: 400 });

  const { data: course, error } = await supabaseAdmin
    .from('courses')
    .delete()
    .eq('id', courseId)
    .select('id')
    .maybeSingle();
  if (error) {
    console.error('Course deletion failed:', error);
    return NextResponse.json({ error: 'Unable to delete the course.' }, { status: 500 });
  }
  if (!course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  return NextResponse.json({ success: true });
}
