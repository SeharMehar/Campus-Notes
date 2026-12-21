import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getNotesUser } from '@/lib/notesUser';
import { sanitizePlainText, sanitizeText } from '@/lib/security';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const STORAGE_BUCKET = 'campusnotes-notes';

function isMissingColumnError(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42703' || /does not exist|schema cache/i.test(error.message || '');
}

export async function GET(request: Request) {
  try {
    const user = await getNotesUser(request);
    if (!user) return NextResponse.json({ success: false, error: 'Please sign in to access course notes.' }, { status: 401 });

    let query = user.role === 'ADMIN' || user.role === 'CREATOR'
      ? supabaseAdmin.from('notes').select('*').order('created_at', { ascending: false })
      : supabaseAdmin
        .from('notes')
        .select('id,title,description,subject,category,status,created_at,creator_id')
        .order('created_at', { ascending: false });

    if (user.role === 'CREATOR' && user.id) {
      query = query.eq('creator_id', user.id);
    } else if (user.role === 'STUDENT' || user.role === 'TEACHER') {
      query = query.eq('status', 'approved');
    } else if (user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'You do not have access to course notes.' }, { status: 403 });
    }

    let { data, error } = await query;

    if (error) {
      let fallbackQuery = supabaseAdmin
        .from('notes')
        .select('id,title,description,subject,category,status,creator_id,review_note,created_at');
      if (user.role === 'CREATOR' && user.id) {
        fallbackQuery = fallbackQuery.eq('creator_id', user.id);
      } else if (user.role === 'STUDENT' || user.role === 'TEACHER') {
        fallbackQuery = fallbackQuery.eq('status', 'approved');
      }
      const retry = await fallbackQuery;

      if (retry.error) {
        console.warn('Notes table unavailable or empty fallback:', retry.error.message);
        return NextResponse.json({ success: true, notes: [] }, {
          headers: { 'Cache-Control': 'private, no-store' },
        });
      }
      data = retry.data;
      error = null;
    }

    return NextResponse.json({ success: true, notes: data || [] }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Unable to verify notes access:', error);
    return NextResponse.json({ success: true, notes: [] }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }
}

export async function POST(request: Request) {
  let uploadedPath = '';
  try {
    const user = await getNotesUser(request);
    if (!user || !['CREATOR', 'TEACHER', 'ADMIN'].includes(user.role) || !user.id) {
      return NextResponse.json({ success: false, error: 'Creator or Teacher access is required to submit notes.' }, { status: 403 });
    }

    const form = await request.formData();
    const title = sanitizePlainText(form.get('title'), 160);
    const description = sanitizeText(form.get('description'), 2000, true);
    const subject = sanitizePlainText(form.get('subject'), 120);
    const category = sanitizePlainText(form.get('category'), 80);
    const file = form.get('file');

    if (!title || !subject || !category || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'Title, subject, category, and a PDF file are required.' }, { status: 400 });
    }
    if (title.length > 160 || subject.length > 120 || category.length > 80 || description.length > 2000) {
      return NextResponse.json({ success: false, error: 'Please shorten the note details and try again.' }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: 'Choose a PDF file no larger than 10 MB.' }, { status: 400 });
    }

    const fileBytes = Buffer.from(await file.arrayBuffer());
    if (fileBytes.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ success: false, error: 'This file does not appear to be a valid PDF.' }, { status: 400 });
    }

    uploadedPath = `${user.id}/${randomUUID()}.pdf`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .upload(uploadedPath, fileBytes, { contentType: 'application/pdf', upsert: false });
    if (uploadError) {
      console.error('Note upload failed:', uploadError);
      return NextResponse.json({ success: false, error: 'Unable to upload the PDF. Please try again.' }, { status: 500 });
    }

    const initialStatus = user.role === 'TEACHER' || user.role === 'ADMIN' ? 'approved' : 'pending';
    const baseRow = {
      title,
      description: description || null,
      subject,
      category,
      price: 0,
      creator_id: user.id,
      status: initialStatus,
    };

    let { data, error } = await supabaseAdmin
      .from('notes')
      .insert({ ...baseRow, file_url: uploadedPath })
      .select()
      .single();

    if (error && isMissingColumnError(error)) {
      const retry = await supabaseAdmin
        .from('notes')
        .insert(baseRow)
        .select()
        .single();
      data = retry.data;
      error = retry.error;

      if (!error && data?.id !== undefined) {
        const deterministicPath = `${user.id}/note-${data.id}.pdf`;
        const { error: moveError } = await supabaseAdmin.storage
          .from(STORAGE_BUCKET)
          .move(uploadedPath, deterministicPath);
        if (!moveError) {
          uploadedPath = deterministicPath;
        }
      }
    }

    if (error) {
      console.error('Note submission failed:', error);
      const { error: cleanupError } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([uploadedPath]);
      if (cleanupError) console.error('Unable to remove the unsubmitted PDF:', cleanupError);
      return NextResponse.json({ success: false, error: 'Unable to submit your note right now.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      note: data,
      message: initialStatus === 'approved'
        ? 'Your study notes have been published to Explore Notes!'
        : 'Your note was submitted for admin review.',
    }, { status: 201 });
  } catch (error) {
    console.error('Note upload failed:', error);
    if (uploadedPath) {
      const { error: cleanupError } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([uploadedPath]);
      if (cleanupError) console.error('Unable to remove the failed PDF upload:', cleanupError);
    }
    return NextResponse.json({ success: false, error: 'Unable to submit your note.' }, { status: 500 });
  }
}
