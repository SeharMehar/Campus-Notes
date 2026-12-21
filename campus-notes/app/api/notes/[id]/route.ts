import { NextResponse } from 'next/server';
import { getNotesUser } from '@/lib/notesUser';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const STORAGE_BUCKET = 'campusnotes-notes';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getNotesUser(request);
    if (!user || !['CREATOR', 'TEACHER', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Creator, teacher, or admin access is required.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
    const category = typeof body?.category === 'string' ? body.category.trim() : '';
    const description = typeof body?.description === 'string' ? body.description.trim() : '';

    if (!title || !subject || !category) {
      return NextResponse.json({ error: 'Title, subject, and category are required.' }, { status: 400 });
    }
    if (title.length > 160 || subject.length > 120 || category.length > 80 || description.length > 2000) {
      return NextResponse.json({ error: 'Please shorten the note details and try again.' }, { status: 400 });
    }

    const { data: existing, error: lookupError } = await supabaseAdmin
      .from('notes')
      .select('id,creator_id,status')
      .eq('id', id)
      .maybeSingle();
    if (lookupError) {
      return NextResponse.json({ error: 'Unable to load note.' }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }
    if (user.role !== 'ADMIN' && String(existing.creator_id) !== String(user.id)) {
      return NextResponse.json({ error: 'You can only edit your own notes.' }, { status: 403 });
    }

    const nextStatus = user.role === 'CREATOR' && existing.status === 'rejected' ? 'pending' : existing.status;
    const { data: updated, error: updateError } = await supabaseAdmin
      .from('notes')
      .update({
        title,
        subject,
        category,
        description: description || null,
        status: nextStatus,
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: 'Unable to update this note.' }, { status: 500 });
    }
    return NextResponse.json({ success: true, note: updated });
  } catch (error) {
    console.error('Note update failed:', error);
    return NextResponse.json({ error: 'Unable to update this note.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getNotesUser(request);
    if (!user || !['CREATOR', 'TEACHER', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Creator, teacher, or admin access is required.' }, { status: 403 });
    }

    const { id } = await context.params;
    const lookup = await supabaseAdmin
      .from('notes')
      .select('id,creator_id')
      .eq('id', id)
      .maybeSingle();
    if (lookup.error) {
      return NextResponse.json({ error: 'Unable to load note.' }, { status: 500 });
    }
    if (!lookup.data) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }
    if (user.role !== 'ADMIN' && String(lookup.data.creator_id) !== String(user.id)) {
      return NextResponse.json({ error: 'You can only delete your own notes.' }, { status: 403 });
    }

    const { error: deleteError } = await supabaseAdmin.from('notes').delete().eq('id', id);
    if (deleteError) {
      return NextResponse.json({ error: 'Unable to delete this note.' }, { status: 500 });
    }

    if (lookup.data.creator_id) {
      await supabaseAdmin.storage
        .from(STORAGE_BUCKET)
        .remove([`${lookup.data.creator_id}/note-${id}.pdf`])
        .catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Note deletion failed:', error);
    return NextResponse.json({ error: 'Unable to delete this note.' }, { status: 500 });
  }
}
