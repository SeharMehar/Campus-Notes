'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownToLine, BookOpen, Search, Star } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';
import { NotePreviewThumb } from '@/components/Illustrations';

type PortalRole = 'student' | 'teacher' | 'creator' | 'admin';
interface MarketplaceNote {
  id: string | number;
  title: string;
  description?: string | null;
  subject: string;
  category: string;
  status: string;
  file_url?: string | null;
  courseId?: string;
}

export default function NotesMarketplacePage() {
  const router = useRouter();
  const [role, setRole] = useState<PortalRole>('student');
  const [notes, setNotes] = useState<MarketplaceNote[]>([]);
  const [courseNotes, setCourseNotes] = useState<MarketplaceNote[]>([]);
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('All');
  const [semester, setSemester] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Explore Study Notes | CampusNotes';
    let active = true;
    const loadMarketplace = async () => {
      try {
        const sessionResponse = await fetch('/api/auth/session', { cache: 'no-store' });
        const sessionData = await sessionResponse.json().catch(() => ({}));
        if (sessionResponse.status === 401) {
          router.replace('/login');
          return;
        }
        if (!sessionResponse.ok) throw new Error(sessionData.error || 'Unable to verify your account.');
        const roleMap: Record<string, PortalRole> = { STUDENT: 'student', TEACHER: 'teacher', CREATOR: 'creator', ADMIN: 'admin' };
        const portalRole = roleMap[String(sessionData.user?.role || '')];
        if (!portalRole) throw new Error('You do not have access to the notes marketplace.');

        const [notesResponse, catalogResponse] = await Promise.all([
          fetch('/api/notes', { cache: 'no-store' }),
          fetch('/api/course-catalog', { cache: 'no-store' }),
        ]);

        const notesData = await notesResponse.json().catch(() => ({}));
        const catalogData = await catalogResponse.json().catch(() => ({}));

        if (!active) return;
        setRole(portalRole);

        if (notesResponse.ok && Array.isArray(notesData.notes)) {
          setNotes((notesData.notes as MarketplaceNote[]).filter((note) => note.status === 'approved'));
        }

        if (catalogResponse.ok && Array.isArray(catalogData.courses)) {
          const mappedCourses: MarketplaceNote[] = (catalogData.courses as { id: string | number; title: string; code?: string; category?: string }[]).map((c) => ({
            id: `course-${c.id}`,
            courseId: String(c.id),
            title: c.title,
            description: `Complete course study notes, modules, AI summaries, and practice quizzes (${c.code || 'PTUT'}).`,
            subject: c.category || 'Computer Science',
            category: c.code || 'Course Notes',
            status: 'approved',
          }));
          setCourseNotes(mappedCourses);
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load the notes marketplace.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadMarketplace();
    return () => { active = false; };
  }, [router]);

  const combinedNotes = useMemo(() => (notes.length > 0 ? [...notes, ...courseNotes] : courseNotes), [courseNotes, notes]);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(combinedNotes.map((n) => n.subject).filter(Boolean)))],
    [combinedNotes],
  );
  const semesters = useMemo(
    () => ['All', ...Array.from(new Set(combinedNotes.map((n) => n.category).filter(Boolean)))],
    [combinedNotes],
  );

  const filteredNotes = useMemo(() => {
    const search = query.trim().toLowerCase();
    const list = combinedNotes.filter((note) => {
      const matchesDept = department === 'All' || note.subject === department;
      const matchesSem = semester === 'All' || note.category === semester;
      const matchesQuery =
        !search || `${note.title} ${note.description || ''} ${note.subject} ${note.category}`.toLowerCase().includes(search);
      return matchesDept && matchesSem && matchesQuery;
    });
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [combinedNotes, department, query, semester, sortBy]);

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader
        showNavLinks
        activeNav="Explore Notes"
        center={
          <label className="flex w-full max-w-[380px] items-center gap-2 rounded-full border border-[#e3d7fb] bg-[#faf8ff] px-4 py-2 focus-within:border-[#7042b8] focus-within:bg-white">
            <Search className="h-4 w-4 text-[#8356cf]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Courses, Notes..."
              className="w-full bg-transparent text-xs font-medium text-[#28213b] outline-none placeholder:text-[#a39ab8]"
            />
          </label>
        }
      />

      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar role={role} active="Explore Notes" />

        <div className="min-w-0 space-y-6">
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#322052] via-[#6540a7] to-[#9671dc] p-6 text-white shadow-xl shadow-violet-950/10 sm:p-8">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-violet-200/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl text-center">
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Explore Study Notes</h1>
              <p className="mt-2 text-sm text-violet-100/90">Find the best notes for your courses.</p>

              <div className="mt-6 flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-lg">
                <Search className="ml-3 h-4 w-4 shrink-0 text-[#7042b8]" />
                <input
                  aria-label="Search notes"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search notes..."
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-[#28213b] outline-none placeholder:text-[#a39ab8]"
                />
                <span className="rounded-xl bg-[#7042b8] px-5 py-2.5 text-xs font-bold text-white">
                  Search
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <select
                  aria-label="Filter by department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="rounded-xl border border-white/30 bg-white px-3.5 py-2 text-xs font-bold text-[#4b287f] outline-none"
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by semester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="rounded-xl border border-white/30 bg-white px-3.5 py-2 text-xs font-bold text-[#4b287f] outline-none"
                >
                  {semesters.map((s) => (
                    <option key={s} value={s}>{s === 'All' ? 'All Semesters' : s}</option>
                  ))}
                </select>
                <select
                  aria-label="Sort notes"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value === 'title' ? 'title' : 'newest')}
                  className="rounded-xl border border-white/30 bg-white px-3.5 py-2 text-xs font-bold text-[#4b287f] outline-none"
                >
                  <option value="newest">Sort By: Latest</option>
                  <option value="title">Sort By: Title A–Z</option>
                </select>
              </div>
            </div>
          </section>

          {error && (
            <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
              {error}
            </p>
          )}

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="h-72 animate-pulse rounded-3xl bg-white ring-1 ring-[#e8e0f7]" />
              ))}
            </div>
          ) : filteredNotes.length ? (
            <section aria-label="Study notes" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredNotes.map((note) => (
                <article
                  key={note.id}
                  className="group flex flex-col justify-between rounded-3xl border border-[#e5dbf8] bg-white/95 p-5 shadow-[0_10px_28px_-18px_rgba(112,66,184,0.18)] transition hover:-translate-y-1 hover:border-[#c3a9ff] hover:shadow-lg"
                >
                  <div>
                    <NotePreviewThumb subject={note.subject} />
                    <h2 className="mt-4 text-base font-extrabold text-[#28213b]">{note.title}</h2>
                    <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-[#7042b8]">
                      <span>{note.subject}</span>
                      <span>·</span>
                      <span>{note.category}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#5b5370]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>4.9</span>
                      <span className="text-[#a39ab8]">· {note.courseId ? 'Interactive Notes + PDF' : 'Free PDF'}</span>
                    </div>
                    {note.description && (
                      <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-[#605873]">{note.description}</p>
                    )}
                  </div>
                  {note.courseId ? (
                    <Link
                      href={`/course/${note.courseId}`}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                    >
                      <BookOpen className="h-4 w-4" /> Open &amp; Download PDF
                    </Link>
                  ) : (
                    <a
                      href={`/api/notes/${encodeURIComponent(String(note.id))}/download`}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                    >
                      <ArrowDownToLine className="h-4 w-4" /> Download
                    </a>
                  )}
                </article>
              ))}
            </section>
          ) : !error ? (
            <div className="rounded-3xl border border-dashed border-[#d9cbff] bg-white px-6 py-14 text-center">
              <BookOpen className="mx-auto h-9 w-9 text-[#a17be9]" />
              <h2 className="mt-3 font-extrabold text-[#28213b]">No matching notes</h2>
              <p className="mt-1 text-xs text-[#79718d]">Try another title, department, or semester.</p>
            </div>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
