import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  const [coursesResult, modulesResult] = await Promise.all([
    supabaseAdmin
      .from('courses')
      .select('id,title,code,category,enrollment_type')
      .order('title', { ascending: true }),
    supabaseAdmin
      .from('modules')
      .select('id,course_id,title,position')
      .order('position', { ascending: true }),
  ]);

  if (coursesResult.error) {
    console.error('Course catalog request failed:', coursesResult.error);
    return NextResponse.json({ error: 'Unable to load courses.' }, { status: 500 });
  }
  if (modulesResult.error) {
    console.error('Course module catalog request failed:', modulesResult.error);
    return NextResponse.json({ error: 'Unable to load course modules.' }, { status: 500 });
  }

  return NextResponse.json(
    { courses: coursesResult.data || [], modules: modulesResult.data || [] },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
