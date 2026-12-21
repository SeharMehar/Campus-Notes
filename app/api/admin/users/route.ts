import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

function isAdmin(request: Request) {
  return getSessionFromRequest(request)?.role === 'ADMIN';
}

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  const { data: users, error } = await supabaseAdmin
    .from('users')
    .select('id,name,email,role')
    .order('name');
  if (error) {
    console.error('Admin user list failed:', error);
    return NextResponse.json({ error: 'Unable to load users.' }, { status: 500 });
  }
  return NextResponse.json({ users: users || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const role = body.role;
  if (!userId || !['STUDENT', 'TEACHER'].includes(role)) {
    return NextResponse.json({ error: 'A valid user and student/teacher role are required.' }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from('users')
    .update({ role })
    .eq('id', userId)
    .neq('role', 'ADMIN');
  if (error) {
    console.error('Admin user role update failed:', error);
    return NextResponse.json({ error: 'Unable to update user role. Confirm the teacher role database migration has been applied.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, role });
}
