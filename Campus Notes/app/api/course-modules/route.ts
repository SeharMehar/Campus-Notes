import { NextResponse } from 'next/server';
import { loadCourseAccess } from '@/lib/courseAccess';

export async function GET(request: Request) {
  const courseId = new URL(request.url).searchParams.get('courseId')?.trim();
  if (!courseId) return NextResponse.json({ error: 'courseId is required.' }, { status: 400 });

  try {
    const access = await loadCourseAccess(request, courseId);
    if (!access) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    return NextResponse.json(access, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Course modules request failed:', error);
    return NextResponse.json({ error: 'Unable to load this course right now.' }, { status: 500 });
  }
}
