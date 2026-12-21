'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDownToLine, Check, Clock3, FileText, RefreshCw, X } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';

interface ReviewNote {
  id: string | number;
  title: string;
  description?: string | null;
  subject: string;
  category: string;
  status: 'pending' | 'approved' | 'rejected';
  creator_id?: string | null;
  review_note?: string | null;
  created_at?: string;
  file_url?: string | null;
}

export default function AdminNotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadNotes = async () => {
    setError('');
    const response = await fetch('/api/notes', { cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Unable to load creator submissions.');
    setNotes(Array.isArray(result.notes) ? result.notes as ReviewNote[] : []);
  };

  useEffect(() => {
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
        if (sessionData.user?.role !== 'ADMIN') {
          router.replace(sessionData.user?.role === 'CREATOR' ? '/creator' : '/student');
          return;
        }
        const response = await fetch('/api/notes', { cache: 'no-store' });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Unable to load creator submissions.');
        if (active) setNotes(Array.isArray(result.notes) ? result.notes as ReviewNote[] : []);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load creator submissions.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void initialize();
    return () => { active = false; };
  }, [router]);

  const visibleNotes = useMemo(() => notes.filter((note) => note.status === filter), [filter, notes]);
  const pendingCount = useMemo(() => notes.filter((note) => note.status === 'pending').length, [notes]);

  const reviewNote = async (note: ReviewNote, status: 'approved' | 'rejected') => {
    setBusyId(note.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/notes/${encodeURIComponent(String(note.id))}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reviewNote: feedback[String(note.id)] || '' }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to update this note.');
      setNotes((current) => current.map((item) => item.id === note.id
        ? { ...item, status, review_note: result.note?.review_note || null }
        : item));
      setNotice(status === 'approved'
        ? 'Note approved and published in the student marketplace.'
        : 'Note rejected. Feedback is available to its creator.');
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Unable to update this note.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar role="admin" active="Notes Approval" />
        <div className="min-w-0">
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] px-6 py-8 text-white shadow-xl shadow-violet-950/10 sm:px-9 sm:py-10">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-200/20 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-100"><FileText className="h-4 w-4" /> Content moderation</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Review creator notes</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-violet-50/90">Approve quality study notes to publish them free in the student marketplace, or reject them with helpful feedback.</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white"><Clock3 className="h-4 w-4" /> {pendingCount} awaiting review</span>
            </div>
          </section>

          {(error || notice) && <div role={error ? 'alert' : 'status'} className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{error || notice}</div>}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2" aria-label="Filter creator notes">
              {(['pending', 'approved', 'rejected'] as const).map((status) => {
                const count = notes.filter((note) => note.status === status).length;
                return <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)} className={`rounded-full px-4 py-2 text-xs font-bold capitalize transition ${filter === status ? 'bg-[#7042b8] text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-violet-50'}`}>{status} <span className="ml-1 opacity-70">{count}</span></button>;
              })}
            </div>
            <button type="button" onClick={() => void loadNotes().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'Unable to refresh notes.'))} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-violet-200 hover:text-violet-700"><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>
          </div>

          <section aria-label={`${filter} notes`} className="mt-4 space-y-3">
            {loading ? <div className="h-44 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" /> : visibleNotes.length ? visibleNotes.map((note) => (
              <article key={note.id} className="rounded-2xl border border-[#e9e3f5] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-slate-900">{note.title}</h2>
                    <p className="mt-1 text-xs font-semibold text-violet-700">{note.subject} · {note.category}</p>
                    {note.created_at && <p className="mt-1 text-xs text-slate-400">Submitted {new Date(note.created_at).toLocaleDateString()}</p>}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${note.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : note.status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>{note.status}</span>
                </div>
                {note.description && <p className="mt-4 text-sm leading-6 text-slate-600">{note.description}</p>}
                <a href={`/api/notes/${encodeURIComponent(String(note.id))}/download`} className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-violet-700 hover:underline"><ArrowDownToLine className="h-4 w-4" /> Review PDF</a>
                {filter === 'pending' && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-600">Feedback for creator <span className="font-normal text-slate-400">(optional; useful if rejecting)</span></span><textarea rows={2} maxLength={1000} value={feedback[String(note.id)] || ''} onChange={(event) => setFeedback((current) => ({ ...current, [String(note.id)]: event.target.value }))} placeholder="Share what should be improved…" className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100" /></label>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => void reviewNote(note, 'approved')} disabled={busyId === note.id} className="inline-flex items-center gap-2 rounded-xl bg-[#7042b8] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#5e349e] disabled:opacity-50"><Check className="h-4 w-4" />{busyId === note.id ? 'Saving…' : 'Approve & publish'}</button>
                      <button type="button" onClick={() => void reviewNote(note, 'rejected')} disabled={busyId === note.id} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"><X className="h-4 w-4" />Reject note</button>
                    </div>
                  </div>
                )}
              </article>
            )) : !error ? <div className="rounded-2xl border border-dashed border-violet-200 bg-white px-6 py-14 text-center"><FileText className="mx-auto h-9 w-9 text-violet-400" /><h2 className="mt-3 font-bold text-slate-900">No {filter} notes</h2><p className="mt-1 text-sm text-slate-500">{filter === 'pending' ? 'New creator submissions will appear here.' : `No notes have been ${filter} yet.`}</p></div> : null}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
