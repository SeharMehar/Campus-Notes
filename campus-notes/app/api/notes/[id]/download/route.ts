import { NextResponse } from 'next/server';
import { getNotesUser } from '@/lib/notesUser';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const STORAGE_BUCKET = 'campusnotes-notes';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await getNotesUser(request);
  } catch (error) {
    console.error('Unable to verify note download access:', error);
    return NextResponse.json({ error: 'Unable to verify notes access.' }, { status: 500 });
  }
  if (!user) return NextResponse.json({ error: 'Sign in to access course notes.' }, { status: 401 });

  const { id } = await context.params;
  let note: { title?: string; file_url?: string | null; status?: string; creator_id?: string | null } | null = null;
  const firstLookup = await supabaseAdmin
    .from('notes')
    .select('title,file_url,status,creator_id')
    .eq('id', id)
    .maybeSingle();

  if (firstLookup.error && (firstLookup.error.code === '42703' || /file_url/i.test(firstLookup.error.message || ''))) {
    const fallback = await supabaseAdmin
      .from('notes')
      .select('id,title,status,creator_id')
      .eq('id', id)
      .maybeSingle();
    if (fallback.error) {
      console.error('Note download lookup failed:', fallback.error);
      return NextResponse.json({ error: 'Unable to load this note.' }, { status: 500 });
    }
    note = fallback.data;
  } else if (firstLookup.error) {
    console.error('Note download lookup failed:', firstLookup.error);
    return NextResponse.json({ error: 'Unable to load this note.' }, { status: 500 });
  } else {
    note = firstLookup.data;
  }

  if (!note) return NextResponse.json({ error: 'Note not found.' }, { status: 404 });

  const isOwner = user.role === 'CREATOR' && user.id && String(note.creator_id) === user.id;
  const isAdmin = user.role === 'ADMIN';
  const isCampusMember = ['STUDENT', 'TEACHER'].includes(user.role) && note.status === 'approved';
  if (!isOwner && !isAdmin && !isCampusMember) {
    return NextResponse.json({ error: 'This note is not available to your account.' }, { status: 403 });
  }

  const storagePath =
    typeof note.file_url === 'string' && note.file_url
      ? note.file_url
      : note.creator_id
        ? `${note.creator_id}/note-${id}.pdf`
        : '';

  if (!storagePath) {
    return NextResponse.json({ error: 'A PDF is not available for this note.' }, { status: 404 });
  }

  if (/^https:\/\//i.test(storagePath)) {
    return NextResponse.redirect(storagePath);
  }

  const { data: file, error: downloadError } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .download(storagePath);
  if (downloadError || !file) {
    console.error('Note PDF download failed:', downloadError);
    return NextResponse.json({ error: 'Unable to download this note.' }, { status: 500 });
  }

  const fileName = `${String(note.title || 'course-notes').replace(/[^a-zA-Z0-9._-]+/g, '_')}.pdf`;
  return new NextResponse(await file.arrayBuffer(), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
