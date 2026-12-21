import { NextResponse } from 'next/server';
import { getNotesUser } from '@/lib/notesUser';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await getNotesUser(request);
  } catch (error) {
    console.error('Unable to verify note reviewer:', error);
    return NextResponse.json({ error: 'Unable to verify administrator access.' }, { status: 500 });
  }
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access is required to review notes.' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const status = body && typeof body === 'object' ? body.status : null;
  const reviewNote = body && typeof body === 'object' && typeof body.reviewNote === 'string'
    ? body.reviewNote.trim()
    : '';
  if (!['approved', 'rejected'].includes(status) || reviewNote.length > 1000) {
    return NextResponse.json({ error: 'Choose approve or reject and keep feedback under 1,000 characters.' }, { status: 400 });
  }

  const update: Record<string, unknown> = {
    status,
    reviewed_at: new Date().toISOString(),
    review_note: reviewNote || null,
  };
  if (user.id) update.reviewed_by = user.id;
  const { data, error } = await supabaseAdmin
    .from('notes')
    .update(update)
    .eq('id', id)
    .eq('status', 'pending')
    .select('id,status,review_note,reviewed_at')
    .maybeSingle();
  if (error) {
    console.error('Note moderation failed:', error);
    return NextResponse.json({ error: 'Unable to update the note review.' }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: 'Pending note not found.' }, { status: 404 });
  return NextResponse.json({ success: true, note: data });
}
