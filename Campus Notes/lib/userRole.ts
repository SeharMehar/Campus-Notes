import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const SELF_SERVICE_ROLES = new Set(['STUDENT', 'TEACHER', 'CREATOR']);

export function isUserRoleEnumError(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '22P02' || /invalid input value for enum.*user_role/i.test(error.message || '');
}

async function findAuthUser(id?: string | null, email?: string | null) {
  if (id) {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(id);
    if (!error && data?.user) return data.user;
  }
  if (email) {
    const target = email.trim().toLowerCase();
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (!error && data?.users) {
      return data.users.find((u) => (u.email || '').trim().toLowerCase() === target) || null;
    }
  }
  return null;
}

export async function syncAuthRoleMetadata(options: {
  id: string;
  email: string;
  role: string;
  name?: string;
  department?: string;
  createIfMissing?: boolean;
}): Promise<void> {
  const { id, email, role, name, department, createIfMissing = true } = options;
  const cleanEmail = email.trim().toLowerCase();
  const existing = await findAuthUser(id, cleanEmail);

  if (existing) {
    const nextAppMeta = { ...(existing.app_metadata || {}), role };
    const nextUserMeta = {
      ...(existing.user_metadata || {}),
      role,
      ...(name ? { name } : {}),
      ...(department ? { department } : {}),
    };
    const { error } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
      app_metadata: nextAppMeta,
      user_metadata: nextUserMeta,
    });
    if (error) {
      console.error('Unable to update Auth role metadata:', error);
    }
    return;
  }

  if (!createIfMissing) return;

  const { error } = await supabaseAdmin.auth.admin.createUser({
    id,
    email: cleanEmail,
    email_confirm: true,
    app_metadata: { role },
    user_metadata: {
      role,
      ...(name ? { name } : {}),
      ...(department ? { department } : {}),
    },
  });
  if (error) {
    console.error('Unable to create Auth role metadata user:', error);
  }
}

export async function resolveEffectiveRole(user: {
  id?: string | null;
  email?: string | null;
  role?: string | null;
}): Promise<string> {
  const dbRole = String(user.role || 'STUDENT').toUpperCase();
  if (dbRole === 'ADMIN' || dbRole === 'TEACHER' || dbRole === 'CREATOR') {
    return dbRole;
  }

  const authUser = await findAuthUser(user.id, user.email);
  const metaRole = String(authUser?.app_metadata?.role || '').toUpperCase();
  if (metaRole === 'CREATOR' || metaRole === 'TEACHER' || metaRole === 'ADMIN') {
    return metaRole;
  }

  return dbRole || 'STUDENT';
}

export async function getAuthRoleOverrides(): Promise<{
  byId: Map<string, string>;
  byEmail: Map<string, string>;
}> {
  const byId = new Map<string, string>();
  const byEmail = new Map<string, string>();

  const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error || !data?.users) return { byId, byEmail };

  for (const authUser of data.users) {
    const metaRole = String(authUser.app_metadata?.role || '').toUpperCase();
    if (metaRole === 'CREATOR' || metaRole === 'TEACHER' || metaRole === 'ADMIN') {
      byId.set(authUser.id, metaRole);
      if (authUser.email) {
        byEmail.set(authUser.email.trim().toLowerCase(), metaRole);
      }
    }
  }

  return { byId, byEmail };
}

export async function insertUserWithRole(params: {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string | null;
  department?: string;
}): Promise<{ error: { code?: string; message?: string } | null }> {
  const { id, name, email, role, passwordHash, department } = params;
  const cleanEmail = email.trim().toLowerCase();

  const { error: insertError } = await supabaseAdmin
    .from('users')
    .insert([{ id, name, email: cleanEmail, role, password_hash: passwordHash }]);

  if (!insertError) {
    if (role === 'CREATOR' || department) {
      await syncAuthRoleMetadata({
        id,
        email: cleanEmail,
        role,
        name,
        department,
        createIfMissing: false,
      });
    }
    return { error: null };
  }

  if (role === 'CREATOR' && isUserRoleEnumError(insertError)) {
    const { error: fallbackError } = await supabaseAdmin
      .from('users')
      .insert([{ id, name, email: cleanEmail, role: 'STUDENT', password_hash: passwordHash }]);
    if (fallbackError) return { error: fallbackError };

    await syncAuthRoleMetadata({
      id,
      email: cleanEmail,
      role: 'CREATOR',
      name,
      department,
      createIfMissing: true,
    });
    return { error: null };
  }

  return { error: insertError };
}

export async function updateUserRoleWithFallback(params: {
  userId: string;
  email?: string | null;
  role: string;
  name?: string;
}): Promise<{ error: { code?: string; message?: string } | null }> {
  const { userId, email, role, name } = params;

  const { error } = await supabaseAdmin
    .from('users')
    .update({ role })
    .eq('id', userId)
    .neq('role', 'ADMIN');

  if (!error) {
    await syncAuthRoleMetadata({
      id: userId,
      email: email || '',
      role,
      name,
      createIfMissing: false,
    });
    return { error: null };
  }

  if (role === 'CREATOR' && isUserRoleEnumError(error)) {
    const { error: fallbackError } = await supabaseAdmin
      .from('users')
      .update({ role: 'STUDENT' })
      .eq('id', userId)
      .neq('role', 'ADMIN');
    if (fallbackError) return { error: fallbackError };

    await syncAuthRoleMetadata({
      id: userId,
      email: email || '',
      role: 'CREATOR',
      name,
      createIfMissing: true,
    });
    return { error: null };
  }

  return { error };
}
