import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const ENROLLMENT_TYPES = new Set(['self', 'assigned', 'approval']);

export async function PATCH(request: Request) {
  if (getSessionFromRequest(request)?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }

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
