import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

function canManageCourseContent(request: Request) {
  const role = getSessionFromRequest(request)?.role;
  return role === 'ADMIN' || role === 'TEACHER';
}

export async function GET(request: NextRequest) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  const courseId = request.nextUrl.searchParams.get('courseId')?.trim();
  if (!courseId) return NextResponse.json({ error: 'courseId is required.' }, { status: 400 });

  const { data: modules, error } = await supabaseAdmin
    .from('modules')
    .select('id,course_id,title,content,position')
    .eq('course_id', courseId)
    .order('position', { ascending: true });
  if (error) {
    console.error('Admin module list failed:', error);
    return NextResponse.json({ error: 'Unable to load modules.' }, { status: 500 });
  }
  return NextResponse.json({ modules: modules || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  if (!courseId || !title || !content) {
    return NextResponse.json({ error: 'Course, module title, and lesson content are required.' }, { status: 400 });
  }

  const { data: course, error: courseError } = await supabaseAdmin
    .from('courses')
    .select('id')
    .eq('id', courseId)
    .maybeSingle();
  if (courseError) {
    console.error('Admin module course lookup failed:', courseError);
    return NextResponse.json({ error: 'Unable to verify the selected course.' }, { status: 500 });
  }
  if (!course) return NextResponse.json({ error: 'Course not found.' }, { status: 404 });

  const { data: existingModules, error: listError } = await supabaseAdmin
    .from('modules')
    .select('position')
    .eq('course_id', courseId);
  if (listError) {
    console.error('Admin module position lookup failed:', listError);
    return NextResponse.json({ error: 'Unable to determine the next module position.' }, { status: 500 });
  }

  const id = randomUUID();
  const position = Math.max(0, ...(existingModules || []).map((row) => Number(row.position) || 0)) + 1;
  const { data: createdModule, error: insertError } = await supabaseAdmin
    .from('modules')
    .insert([{ id, course_id: courseId, title, content, position }])
    .select('id,course_id,title,content,position')
    .single();
  if (insertError || !createdModule) {
    console.error('Admin module insert failed:', insertError);
    return NextResponse.json({ error: 'Unable to create the module.' }, { status: 500 });
  }

  const { error: quizError } = await supabaseAdmin
    .from('quizzes')
    .insert([{ id: randomUUID(), module_id: id, subject: title }]);
  if (quizError) {
    console.error('Admin module quiz setup failed:', quizError);
    const { error: rollbackError } = await supabaseAdmin.from('modules').delete().eq('id', id);
    if (rollbackError) console.error('Admin module rollback failed:', rollbackError);
    return NextResponse.json({ error: 'The module quiz could not be initialized.' }, { status: 500 });
  }

  return NextResponse.json({ module: createdModule }, { status: 201 });
}

export async function PUT(request: Request) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
  const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  if (!moduleId || !courseId || !title || !content) {
    return NextResponse.json({ error: 'Module, course, title, and lesson content are required.' }, { status: 400 });
  }

  const { data: updatedModule, error } = await supabaseAdmin
    .from('modules')
    .update({ title, content })
    .eq('id', moduleId)
    .eq('course_id', courseId)
    .select('id,course_id,title,content,position')
    .maybeSingle();
  if (error) {
    console.error('Admin module update failed:', error);
    return NextResponse.json({ error: 'Unable to update the module.' }, { status: 500 });
  }
  if (!updatedModule) return NextResponse.json({ error: 'Module not found for the selected course.' }, { status: 404 });

  return NextResponse.json({ module: updatedModule });
}

export async function DELETE(request: NextRequest) {
  if (!canManageCourseContent(request)) return NextResponse.json({ error: 'Teacher or admin access required.' }, { status: 401 });
  const id = request.nextUrl.searchParams.get('id')?.trim();
  if (!id) return NextResponse.json({ error: 'Module id is required.' }, { status: 400 });

  const { error } = await supabaseAdmin.from('modules').delete().eq('id', id);
  if (error) {
    console.error('Admin module delete failed:', error);
    return NextResponse.json({ error: 'Unable to delete the module.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
