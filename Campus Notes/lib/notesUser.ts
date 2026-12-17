import { getSessionFromRequest } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { resolveEffectiveRole } from '@/lib/userRole';

export interface NotesUser {
  id: string | null;
  role: string;
}

export async function getNotesUser(request: Request): Promise<NotesUser | null> {
  const session = getSessionFromRequest(request);
  if (!session) return null;

  const lookup = session.id
    ? supabaseAdmin.from('users').select('id,email,role').eq('id', session.id).maybeSingle()
    : supabaseAdmin.from('users').select('id,email,role').eq('email', session.email.toLowerCase()).maybeSingle();
  const { data: user, error } = await lookup;
  if (error) throw new Error('Unable to verify your notes account.');
  if (user) {
    const role = await resolveEffectiveRole(user);
    return { id: String(user.id), role };
  }
  if (session.role === 'ADMIN') return { id: null, role: 'ADMIN' };
  return null;
}
