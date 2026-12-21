import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getAuthRoleOverrides, updateUserRoleWithFallback } from '@/lib/userRole';

function isAdmin(request: Request) {
  return getSessionFromRequest(request)?.role === 'ADMIN';
}

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  const [{ data: users, error }, overrides] = await Promise.all([
    supabaseAdmin.from('users').select('id,name,email,role').order('name'),
    getAuthRoleOverrides(),
  ]);
  if (error) {
    console.error('Admin user list failed:', error);
    return NextResponse.json({ error: 'Unable to load users.' }, { status: 500 });
  }
  const enriched = (users || []).map((user) => {
    const dbRole = String(user.role || 'STUDENT').toUpperCase();
    if (dbRole === 'ADMIN' || dbRole === 'TEACHER' || dbRole === 'CREATOR') return user;
    const override =
      overrides.byId.get(String(user.id)) ||
      overrides.byEmail.get(String(user.email || '').trim().toLowerCase());
    return override ? { ...user, role: override } : user;
  });
  return NextResponse.json({ users: enriched }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const role = body.role;
  if (!userId || !['STUDENT', 'TEACHER', 'CREATOR'].includes(role)) {
    return NextResponse.json({ error: 'A valid user and student/teacher/creator role are required.' }, { status: 400 });
  }

  const { data: targetUser } = await supabaseAdmin
    .from('users')
    .select('id,email,name,role')
    .eq('id', userId)
    .maybeSingle();

  const { error } = await updateUserRoleWithFallback({
    userId,
    email: targetUser?.email,
    name: targetUser?.name || undefined,
    role,
  });
  if (error) {
    console.error('Admin user role update failed:', error);
    return NextResponse.json({ error: 'Unable to update user role.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, role });
}
