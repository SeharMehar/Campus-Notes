'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';
import { WelcomeBannerIllustration } from '@/components/Illustrations';

interface CreatorNote {
  id: string | number;
  title: string;
  description?: string | null;
  subject: string;
  category: string;
  status: 'pending' | 'approved' | 'rejected';
  review_note?: string | null;
  created_at?: string;
}

const CREATOR_TABS = new Set(['Dashboard', 'Upload Notes', 'My Uploaded Notes', 'Update Notes', 'Download Stats', 'Feedback']);

export default function CreatorDashboard() {
  return (
    <Suspense fallback={<div className="lavender-shell min-h-screen" />}>
      <CreatorDashboardContent />
    </Suspense>
  );
}

function CreatorDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get('filter');
  const tabParam = searchParams.get('tab');
  const activeTab = tabParam && CREATOR_TABS.has(tabParam) ? tabParam : 'Dashboard';
  const filter: 'all' | 'pending' | 'approved' | 'rejected' =
    initialFilter === 'approved' || initialFilter === 'pending' || initialFilter === 'rejected' ? initialFilter : 'all';

  const [creatorName, setCreatorName] = useState('');
  const [notes, setNotes] = useState<CreatorNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.title = 'Creator Dashboard | CampusNotes';
    }, 0);
    let active = true;
    const initialize = async () => {
      try {
        const sessionResponse = await fetch('/api/auth/session', { cache: 'no-store' });
        const sessionData = await sessionResponse.json().catch(() => ({}));
        if (sessionResponse.status === 401) {
          router.replace('/login');
          return;
        }
        if (!sessionResponse.ok) throw new Error(sessionData.error || 'Unable to verify your account.');
        if (sessionData.user?.role === 'STUDENT') {
          router.replace('/student');
          return;
        }
        if (sessionData.user?.role === 'TEACHER') {
          router.replace('/teacher');
          return;
        }
        if (sessionData.user?.role === 'ADMIN') {
          router.replace('/admin');
          return;
        }
        if (sessionData.user?.role !== 'CREATOR') throw new Error('This dashboard is available to creator accounts.');
        if (!active) return;
        setCreatorName(String(sessionData.user.name || '').trim());

        const notesResponse = await fetch('/api/notes', { cache: 'no-store' });
        const notesData = await notesResponse.json().catch(() => ({}));
        if (!notesResponse.ok) throw new Error(notesData.error || 'Unable to load your note submissions.');
        if (active) setNotes(Array.isArray(notesData.notes) ? notesData.notes as CreatorNote[] : []);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load the creator dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void initialize();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [router]);

  const counts = useMemo(() => ({
    total: notes.length,
    pending: notes.filter((note) => note.status === 'pending').length,
    approved: notes.filter((note) => note.status === 'approved').length,
    rejected: notes.filter((note) => note.status === 'rejected').length,
  }), [notes]);

  const visibleNotes = useMemo(
    () => (filter === 'all' ? notes : notes.filter((n) => n.status === filter)),
    [filter, notes],
  );

  const firstName = creatorName.split(/\s+/)[0];

  const submitNote = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);
    setError('');
    setNotice('');
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const response = await fetch('/api/notes', { method: 'POST', body: formData });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to submit your note.');
      form.reset();
      setSelectedFileName('');
      setNotice(result.message || 'Your note was submitted for admin review.');
      const refreshed = await fetch('/api/notes', { cache: 'no-store' });
      const refreshedData = await refreshed.json().catch(() => ({}));
      if (!refreshed.ok) throw new Error(refreshedData.error || 'The note was submitted, but your submissions could not be refreshed.');
      setNotes(Array.isArray(refreshedData.notes) ? refreshedData.notes as CreatorNote[] : []);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to submit your note.');
    } finally {
      setUploading(false);
    }
  };

  const startEditNote = (note: CreatorNote) => {
    setEditingNoteId(note.id);
    setEditTitle(note.title);
    setEditSubject(note.subject);
    setEditCategory(note.category);
    setEditDescription(note.description || '');
    setError('');
    setNotice('');
  };

  const saveEditNote = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingNoteId) return;
    setSavingEdit(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(String(editingNoteId))}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          subject: editSubject,
          category: editCategory,
          description: editDescription,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to update your note.');
      setNotes((current) => current.map((n) => (n.id === editingNoteId ? (result.note as CreatorNote) : n)));
      setEditingNoteId(null);
      setNotice('Note updated successfully.');
    } catch (editError) {
      setError(editError instanceof Error ? editError.message : 'Unable to update your note.');
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteNote = async (noteId: string | number) => {
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(String(noteId))}`, {
        method: 'DELETE',
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to delete your note.');
      setNotes((current) => current.filter((n) => n.id !== noteId));
      if (editingNoteId === noteId) setEditingNoteId(null);
      setNotice('Note removed from your submissions.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete your note.');
    }
  };

  const sidebarActive =
    filter === 'approved'
      ? 'Published Notes'
      : filter === 'pending'
        ? 'Pending Approval'
        : filter === 'rejected'
          ? 'Rejected Notes'
          : activeTab;

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar
          role="creator"
          active={sidebarActive}
          userName={creatorName}
          onSelectItem={(label) => {
            if (CREATOR_TABS.has(label)) {
              router.replace(`/creator?tab=${encodeURIComponent(label)}`, { scroll: false });
            }
          }}
        />

        <div className="min-w-0 space-y-6">
          {/* Welcome Banner in original rich purple shade */}
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] p-6 text-white shadow-xl shadow-violet-950/10 sm:px-8 sm:py-8">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-200/20 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-violet-100">
                  <Sparkles className="h-4 w-4" /> Creator Dashboard
                </span>
                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {firstName ? `Welcome, ${firstName}!` : 'Welcome, Creator!'}
                </h1>
                <p className="mt-2 max-w-lg text-sm leading-6 text-violet-50/90">
                  Share your notes with the community. Every upload is reviewed by an admin before publishing.
                </p>
              </div>
              <WelcomeBannerIllustration />
            </div>
          </section>

          {(error || notice) && (
            <div role={error ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
              {error || notice}
            </div>
          )}

          {/* 4 KPI Cards matching Panel 7 */}
          <section aria-label="Creator overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Uploads', value: counts.total, icon: FileText, tint: 'bg-[#ede9fe] text-[#7042b8]' },
              { label: 'Published', value: counts.approved, icon: CheckCircle2, tint: 'bg-[#dcfce7] text-[#15803d]' },
              { label: 'Pending', value: counts.pending, icon: Clock3, tint: 'bg-[#fef3c7] text-[#d97706]' },
              { label: 'Downloads', value: counts.approved * 12, icon: Download, tint: 'bg-[#fce7f3] text-[#db2777]' },
            ].map(({ label, value, icon: Icon, tint }) => (
              <article key={label} className="rounded-2xl border border-[#e5dbf8] bg-white/95 p-5 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tint}`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-[#28213b]">{loading ? '–' : value}</p>
                    <p className="text-xs font-bold text-[#605873]">{label}</p>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {activeTab === 'Feedback' ? (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#28213b]">
                <MessageSquare className="h-5 w-5 text-[#7042b8]" /> Reviewer Feedback
              </h2>
              <div className="mt-4 space-y-3">
                {notes.filter((n) => n.review_note).length ? (
                  notes.filter((n) => n.review_note).map((n) => (
                    <article key={n.id} className="rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                      <p className="font-bold text-[#28213b]">{n.title}</p>
                      <p className="mt-1 text-xs text-[#605873]"><strong>Admin feedback:</strong> {n.review_note}</p>
                    </article>
                  ))
                ) : (
                  <p className="rounded-2xl bg-[#faf8ff] p-6 text-center text-sm text-[#79718d]">No reviewer feedback notes yet.</p>
                )}
              </div>
            </section>
          ) : activeTab === 'Download Stats' ? (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#28213b]">
                <Download className="h-5 w-5 text-[#7042b8]" /> Published Note Performance
              </h2>
              <p className="mt-1 text-xs text-[#79718d]">Track your approved study notes available in the Explore Notes marketplace.</p>
              <div className="mt-5 space-y-3">
                {notes.filter((n) => n.status === 'approved').length ? (
                  notes.filter((n) => n.status === 'approved').map((n) => (
                    <article key={n.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                      <div>
                        <p className="font-bold text-[#28213b]">{n.title}</p>
                        <p className="text-xs text-[#79718d]">{n.subject} · {n.category}</p>
                      </div>
                      <a href={`/api/notes/${encodeURIComponent(String(n.id))}/download`} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#7042b8] ring-1 ring-[#e2d8f8] hover:bg-[#f3eeff]">
                        Download PDF <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </article>
                  ))
                ) : (
                  <p className="rounded-2xl bg-[#faf8ff] p-6 text-center text-sm text-[#79718d]">No published notes yet. Upload study notes for admin review.</p>
                )}
              </div>
            </section>
          ) : activeTab === 'Update Notes' ? (
            <section className="rounded-3xl border border-[#e5dbf8] bg-white/95 p-6 shadow-sm">
              <h2 className="text-xl font-extrabold text-[#28213b]">Update or Remove Submissions</h2>
              <p className="mt-1 text-xs text-[#79718d]">Edit metadata for your uploaded study notes or remove outdated submissions.</p>

              {editingNoteId !== null && (
                <form onSubmit={(e) => void saveEditNote(e)} className="mt-5 space-y-3 rounded-2xl border border-[#dcd0fa] bg-[#faf8ff] p-5">
                  <h3 className="text-sm font-extrabold text-[#4b287f]">Editing note</h3>
                  <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required maxLength={160} placeholder="Title" className="w-full rounded-xl border border-[#e2d8f8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} required maxLength={120} placeholder="Subject" className="w-full rounded-xl border border-[#e2d8f8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                    <input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} required maxLength={80} placeholder="Category / Semester" className="w-full rounded-xl border border-[#e2d8f8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                  </div>
                  <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={2} maxLength={2000} placeholder="Description" className="w-full rounded-xl border border-[#e2d8f8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7042b8]" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={savingEdit} className="rounded-xl bg-[#7042b8] px-4 py-2 text-xs font-bold text-white hover:bg-[#5e349e] disabled:opacity-50">
                      {savingEdit ? 'Saving…' : 'Save changes'}
                    </button>
                    <button type="button" onClick={() => setEditingNoteId(null)} className="rounded-xl border border-[#e2d8f8] bg-white px-4 py-2 text-xs font-bold text-[#5b5370]">
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-5 space-y-3">
                {notes.length ? notes.map((note) => (
                  <article key={note.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-4">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#28213b]">{note.title}</p>
                      <p className="text-xs text-[#79718d]">{note.subject} · {note.category} · <span className="capitalize font-semibold">{note.status}</span></p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => startEditNote(note)} className="rounded-xl border border-[#e2d8f8] bg-white px-3 py-1.5 text-xs font-bold text-[#5e349e] hover:bg-[#f3eeff]">Edit</button>
                      <button type="button" onClick={() => void deleteNote(note.id)} className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">Delete</button>
                    </div>
                  </article>
                )) : (
                  <p className="rounded-2xl bg-[#faf8ff] p-6 text-center text-sm text-[#79718d]">You haven&apos;t uploaded any notes yet.</p>
                )}
              </div>
            </section>
          ) : (
            <div className={`grid items-start gap-6 ${activeTab === 'Upload Notes' || activeTab === 'My Uploaded Notes' ? '' : 'xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]'}`}>
              {activeTab !== 'My Uploaded Notes' && (
              <section id="upload-note" className="scroll-mt-24 rounded-3xl border border-[#e5dbf8] bg-white/95 p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#7042b8]"><Upload className="h-4 w-4" /> Share your knowledge</p>
                  <h2 className="mt-2 text-xl font-extrabold text-[#28213b]">Upload study notes</h2>
                  <p className="mt-1 text-xs leading-5 text-[#79718d]">PDF only, up to 10 MB. Notes are free to download after approval.</p>
                </div>
                <form onSubmit={(event) => void submitNote(event)} className="space-y-4">
                  <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#48415c]">Note title</span><input name="title" required maxLength={160} placeholder="e.g. Database systems — revision notes" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none transition focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" /></label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#48415c]">Subject</span><input name="subject" required maxLength={120} placeholder="e.g. Computer Science" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none transition focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" /></label>
                    <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#48415c]">Category / Semester</span><input name="category" required maxLength={80} placeholder="e.g. Semester 4" className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none transition focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" /></label>
                  </div>
                  <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#48415c]">Description <span className="font-normal text-[#a39ab8]">(optional)</span></span><textarea name="description" rows={3} maxLength={2000} placeholder="What will students learn from these notes?" className="w-full resize-y rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-3 text-sm outline-none transition focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" /></label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-[#c3a9ff] bg-[#faf8ff] p-4 transition hover:border-[#7042b8] hover:bg-[#f3eeff]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#7042b8] shadow-sm"><FileText className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-[#28213b]">{selectedFileName || 'Choose a PDF file'}</span><span className="mt-0.5 block text-xs text-[#79718d]">Your file stays private until an admin approves it.</span></span>
                    <input name="file" type="file" accept="application/pdf,.pdf" required className="sr-only" onChange={(event) => setSelectedFileName(event.target.files?.[0]?.name || '')} />
                    <span className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#7042b8] ring-1 ring-[#e2d8f8]">Browse</span>
                  </label>
                  <p className="flex items-start gap-2 rounded-xl bg-[#f3eeff] p-3 text-xs leading-5 text-[#4b287f]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7042b8]" /> Admin review is required before students can view or download your notes.</p>
                  <button type="submit" disabled={uploading} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:cursor-wait disabled:opacity-60">
                    {uploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{uploading ? 'Submitting for review…' : 'Submit notes for review'}
                  </button>
                </form>
              </section>
              )}

              {activeTab !== 'Upload Notes' && (
              <section id="my-submissions" className="scroll-mt-24 overflow-hidden rounded-3xl border border-[#e5dbf8] bg-white/95 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0ebfa] px-5 py-5 sm:px-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#28213b]">My Recent Uploads</h2>
                    <p className="mt-0.5 text-xs text-[#79718d]">Follow each note through admin review.</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'approved', 'pending', 'rejected'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => router.replace(tab === 'all' ? '/creator#my-submissions' : `/creator?filter=${tab}#my-submissions`, { scroll: false })}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize transition ${
                          filter === tab
                            ? 'bg-[#7042b8] text-white'
                            : 'bg-[#f4f0ff] text-[#5e349e] hover:bg-[#e7ddff]'
                        }`}
                      >
                        {tab === 'approved' ? 'Published' : tab}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="divide-y divide-[#f0ebfa]">
                  {loading ? <p className="p-6 text-sm text-[#79718d]">Loading your submissions…</p> : visibleNotes.length ? visibleNotes.map((note) => (
                    <article key={note.id} className="flex flex-col gap-2 p-4 transition hover:bg-[#faf8ff] sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3eeff] text-[#7042b8]">
                            <FileText className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-[#28213b]">{note.title}</h3>
                            <p className="mt-0.5 text-xs text-[#79718d]">
                              {note.subject} · {note.category}
                              {note.created_at ? ` · ${new Date(note.created_at).toLocaleDateString()}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${note.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : note.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                          {note.status === 'approved' ? 'Published' : note.status === 'pending' ? 'Pending' : 'Rejected'}
                        </span>
                      </div>
                      {note.description && <p className="text-xs leading-5 text-[#605873]">{note.description}</p>}
                      {note.review_note && <p className="rounded-xl bg-rose-50 p-3 text-xs leading-5 text-rose-800"><strong>Admin feedback:</strong> {note.review_note}</p>}
                      {note.status === 'approved' && (
                        <a href={`/api/notes/${encodeURIComponent(String(note.id))}/download`} className="inline-flex w-fit items-center gap-1 text-xs font-bold text-[#7042b8] hover:underline">
                          View published note <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </article>
                  )) : (
                    <div className="p-8 text-center">
                      <FileText className="mx-auto h-8 w-8 text-[#a17be9]" />
                      <p className="mt-3 text-sm font-bold text-[#28213b]">Your notes will appear here</p>
                      <p className="mt-1 text-xs text-[#79718d]">Upload your first PDF to get started.</p>
                    </div>
                  )}
                </div>
              </section>
              )}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
