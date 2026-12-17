'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Flame,
  GraduationCap,
  Layers3,
  ListChecks,
  Search,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { PartnerLogos } from '@/components/Brand';
import { HeroCampusIllustration } from '@/components/Illustrations';
import { track } from '@/lib/track';
import { getLastVisit, getStreak, getStudyDays, LastVisit } from '@/lib/progress';

interface Course {
  id: string;
  code: string;
  title: string;
  university: string;
  category: string;
  module_count: number;
}

const CATEGORY_IMAGES: Record<string, string> = {
  'Computer Science': 'photo-1518770660439-4636190af475',
  'Software Engineering': 'photo-1555066931-4365d14bab8c',
  'Information Technology': 'photo-1516321318423-f06f85e504b3',
  'Artificial Intelligence': 'photo-1677442136019-21780ecad995',
  'Cyber Security': 'photo-1550751827-4bd374c3f58b',
  'Data Science': 'photo-1551288049-bebda4e38f71',
  'Human Resources': 'photo-1521737711867-e3b97375f902',
};

const CATEGORIES = [
  'All',
  'Computer Science',
  'Software Engineering',
  'Information Technology',
  'Artificial Intelligence',
  'Cyber Security',
  'Data Science',
  'Human Resources',
];

export default function CampusNotesHome() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState<{ role?: string } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastVisit, setLastVisit] = useState<LastVisit | null>(null);
  const [streak, setStreak] = useState(0);
  const [userProgressData, setUserProgressData] = useState<Record<string, string[]>>({});
  const [moduleCounts, setModuleCounts] = useState<Record<string, number>>({});
  const itemsPerPage = 6;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      track('page_view');

      setLastVisit(getLastVisit());
      setStreak(getStreak(getStudyDays()).current);

      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          localStorage.removeItem('user');
        }
      }

      const progressMap: Record<string, string[]> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith('progress_')) continue;
        try {
          const saved = JSON.parse(localStorage.getItem(key) || '[]');
          if (Array.isArray(saved)) progressMap[key.slice('progress_'.length)] = saved;
        } catch (error) {
          console.warn(`Unable to read saved progress for ${key}.`, error);
        }
      }
      setUserProgressData(progressMap);

      async function fetchCourses() {
        setLoading(true);
        setLoadError('');

        try {
          const response = await fetch('/api/course-catalog', { cache: 'no-store' });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || 'Unable to load the course catalog.');

          const counts: Record<string, number> = {};
          (result.modules || []).forEach((module: { course_id: string | number }) => {
            const courseId = String(module.course_id);
            counts[courseId] = (counts[courseId] || 0) + 1;
          });
          setCourses((result.courses || []).map((course: Course) => ({
            ...course,
            id: String(course.id),
            module_count: counts[String(course.id)] || 0,
          })));
          setModuleCounts(counts);
        } catch (error) {
          console.error('Unable to load the course catalogue:', error);
          setLoadError('We couldn’t load the course catalogue. Please try again in a moment.');
        } finally {
          setLoading(false);
        }
      }

      void fetchCourses();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredCourses = useMemo(() => courses.filter((course) => {
    const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query
      || course.title?.toLowerCase().includes(query)
      || course.code?.toLowerCase().includes(query)
      || course.category?.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  }), [courses, searchQuery, selectedCategory]);

  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage) || 1;
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const totalModules = courses.reduce(
    (total, course) => total + (moduleCounts[course.id] || course.module_count || 0),
    0,
  );

  const dashboardHref =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'TEACHER'
        ? '/teacher'
        : user?.role === 'CREATOR'
          ? '/creator'
          : user?.role === 'STUDENT'
            ? '/student'
            : '/login';

  const updateSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const heroCards = [
    {
      title: 'Study Materials',
      subtitle: 'Notes & Past Papers',
      href: '/notes',
      icon: BookOpen,
      iconBg: 'bg-[#ede9fe] text-[#7042b8]',
    },
    {
      title: 'Online Quizzes',
      subtitle: 'Test Your Knowledge',
      href: '#catalogue',
      icon: ListChecks,
      iconBg: 'bg-[#e0f2fe] text-[#0284c7]',
    },
    {
      title: 'AI Assistant',
      subtitle: 'Ask Anything',
      href: '/assistant',
      icon: Bot,
      iconBg: 'bg-[#fce7f3] text-[#db2777]',
    },
    {
      title: 'For Students & Teachers',
      subtitle: 'Grow Together',
      href: user ? dashboardHref : '/register',
      icon: UsersRound,
      iconBg: 'bg-[#fef3c7] text-[#d97706]',
    },
  ];

  return (
    <div className="landing-page min-h-screen text-[#28213b]">
      <SiteHeader showDashboardLink={false} showNavLinks activeNav="Home">
        <Link
          href={dashboardHref}
          className="rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2 text-xs font-bold text-white shadow-md shadow-violet-300/40 transition hover:opacity-95 sm:px-5"
        >
          {user?.role === 'ADMIN'
            ? 'Admin dashboard'
            : user?.role === 'TEACHER'
              ? 'Teacher dashboard'
              : user?.role === 'CREATOR'
                ? 'Creator dashboard'
                : user?.role === 'STUDENT'
                  ? 'Student dashboard'
                  : 'Login'}
        </Link>
        {!user && (
          <Link
            href="/register"
            className="hidden rounded-full border border-[#d6c8f5] bg-white px-4 py-2 text-xs font-bold text-[#5e349e] transition hover:bg-[#f4f0ff] sm:inline-flex"
          >
            Register
          </Link>
        )}
      </SiteHeader>

      <main>
        {/* Hero Section matching Panel 1 */}
        <section className="landing-hero overflow-hidden pb-12 pt-10 sm:pb-16 sm:pt-14">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_.98fr] lg:gap-12">
              <div className="fade-up relative z-10">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#e3d7fb] bg-white/85 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7042b8] shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  PTUT · ASTC Academic Platform
                </span>

                <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-[#28213b] sm:text-5xl lg:text-[3.85rem]">
                  Your Campus.
                  <span className="block">Your Knowledge.</span>
                  <span className="block text-[#7042b8]">Your Success.</span>
                </h1>

                <p className="mt-5 max-w-[500px] text-[15px] leading-7 text-[#5b5370] sm:text-[17px] sm:leading-8">
                  Access academic notes, explore courses and learn smarter with AI assistance.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/notes"
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-400/30 transition hover:-translate-y-0.5 hover:opacity-95"
                  >
                    Explore Notes <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={user ? dashboardHref : '/register'}
                    className="rounded-2xl border border-[#dcd0fa] bg-white/85 px-6 py-3.5 text-sm font-bold text-[#4b287f] shadow-sm transition hover:border-[#b79df4] hover:bg-white"
                  >
                    Join CampusNotes
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#e5dcf8] pt-5 sm:gap-x-10">
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-[#28213b]">{courses.length}</p>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#79718d]">Courses</p>
                  </div>
                  <span aria-hidden="true" className="h-8 w-px bg-[#dfd4f7]" />
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-[#28213b]">{totalModules}</p>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#79718d]">Learning Modules</p>
                  </div>
                  <span aria-hidden="true" className="h-8 w-px bg-[#dfd4f7]" />
                  <div>
                    <p className="text-2xl font-extrabold tracking-tight text-[#7042b8]">100% Free</p>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#79718d]">For PTUT Students</p>
                  </div>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-[540px] lg:ml-auto">
                <HeroCampusIllustration />
              </div>
            </div>

            {/* 4 Highlight Feature Cards from Panel 1 */}
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {heroCards.map((card) => (
                <Link
                  key={card.title}
                  href={card.href}
                  className="feature-card group flex items-center gap-3.5 rounded-2xl border border-[#e8e0f7] bg-white/90 p-4 shadow-[0_10px_28px_-14px_rgba(112,66,184,0.18)] backdrop-blur transition hover:-translate-y-1 hover:border-[#cdbdf6] hover:shadow-lg"
                >
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.iconBg}`}>
                    <card.icon className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-extrabold text-[#28213b] group-hover:text-[#7042b8]">{card.title}</h2>
                    <p className="mt-0.5 truncate text-xs font-medium text-[#79718d]">{card.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-10 border-t border-[#e8e0f7] bg-white/55">
            <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 px-5 py-4 sm:px-8 md:flex-row lg:px-12">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#79718d]">Built for the learning community at</span>
              <div className="flex items-center gap-3">
                <PartnerLogos size="sm" showDivider={false} />
                <span className="hidden text-xs font-semibold text-[#5b5370] sm:block">Punjab Tianjin University of Technology · ASTC</span>
              </div>
            </div>
          </div>
        </section>

        {lastVisit && (
          <section className="border-b border-[#e8e0f7] bg-white">
            <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
              <div className="flex items-center gap-3">
                {streak > 0 && (
                  <span className="flex items-center gap-1.5 rounded-full bg-[#f3eeff] px-3 py-1.5 text-xs font-bold text-[#7042b8]">
                    <Flame className="h-4 w-4" /> {streak}-day streak
                  </span>
                )}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7042b8]">Continue learning</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#28213b]">
                    {lastVisit.title}
                    {lastVisit.courseTitle && <span className="font-normal text-[#79718d]"> · {lastVisit.courseTitle}</span>}
                  </p>
                </div>
              </div>
              <Link href={`/course/${lastVisit.courseId}`} className="inline-flex items-center gap-1.5 rounded-full bg-[#f3eeff] px-4 py-2 text-xs font-bold text-[#5e349e] transition hover:bg-[#e7ddff]">
                Resume course <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        )}

        {/* Course Catalogue */}
        <section id="catalogue" className="catalogue-section scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#7042b8]">Explore Courses</span>
                <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-[#28213b] sm:text-4xl">Find your course</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#605873]">Browse university courses, read structured notes, generate AI summaries, and test yourself with quizzes.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex w-full items-center gap-2 rounded-full border border-[#e3d7fb] bg-white px-4 py-2.5 shadow-sm focus-within:border-[#7042b8] sm:w-72">
                  <Search aria-hidden="true" className="h-4 w-4 text-[#8356cf]" />
                  <input
                    type="search"
                    aria-label="Search courses"
                    placeholder="Find a course or subject"
                    value={searchQuery}
                    onChange={(event) => updateSearch(event.target.value)}
                    className="w-full bg-transparent text-sm text-[#28213b] outline-none placeholder:text-[#a39ab8]"
                  />
                </label>
                <span className="shrink-0 text-xs font-bold text-[#79718d]">{filteredCourses.length} {filteredCourses.length === 1 ? 'course' : 'courses'}</span>
              </div>
            </div>

            <div className="mt-6 flex gap-2 overflow-x-auto pb-2" aria-label="Filter courses by subject">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(category);
                    setCurrentPage(1);
                  }}
                  aria-pressed={selectedCategory === category}
                  className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                    selectedCategory === category
                      ? 'border-[#7042b8] bg-[#7042b8] text-white shadow-sm shadow-violet-200'
                      : 'border-[#e6dff5] bg-white text-[#5b5370] hover:border-[#c3a9ff] hover:text-[#7042b8]'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="h-[340px] animate-pulse rounded-3xl bg-white shadow-sm" />
                ))}
              </div>
            ) : loadError ? (
              <div role="alert" className="mt-6 rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center text-sm font-medium text-red-800">
                {loadError}
              </div>
            ) : courses.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-dashed border-[#d4c6f7] bg-white/80 px-6 py-14 text-center">
                <Layers3 className="mx-auto h-7 w-7 text-[#7042b8]" />
                <h3 className="mt-3 text-base font-bold text-[#28213b]">Courses are getting ready</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#605873]">
                  There are no published courses yet. Check back soon, or sign in if you manage course content.
                </p>
                <Link
                  href={user?.role === 'ADMIN' ? '/admin' : '/login'}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#7042b8] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#5e349e]"
                >
                  {user?.role === 'ADMIN' ? 'Open admin portal' : 'Admin sign in'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : paginatedCourses.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-dashed border-[#d4c6f7] bg-white/80 px-6 py-14 text-center">
                <Search className="mx-auto h-6 w-6 text-[#a39ab8]" />
                <p className="mt-3 text-sm font-bold text-[#28213b]">No courses match that search yet.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    updateSearch('');
                  }}
                  className="mt-2 text-xs font-bold text-[#7042b8] hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedCourses.map((course) => {
                  const moduleCount = moduleCounts[course.id] || course.module_count || 0;
                  const done = userProgressData[course.id]?.length || 0;
                  const percentage = moduleCount > 0 ? Math.min(100, Math.round((done / moduleCount) * 100)) : 0;
                  const imageId = CATEGORY_IMAGES[course.category] || CATEGORY_IMAGES['Computer Science'];
                  const imageUrl = `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=900&q=80`;

                  return (
                    <article key={course.id} className="course-card group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#e8e0f7] bg-white shadow-[0_10px_28px_-18px_rgba(112,66,184,0.18)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-22px_rgba(112,66,184,0.28)]">
                      <div className="course-image relative h-44 overflow-hidden bg-[#efe8ff]">
                        <img
                          src={imageUrl}
                          alt={`${course.category} course`}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#28213b]/55 via-[#4b287f]/15 to-transparent" />
                        <span className="absolute bottom-3.5 left-4 rounded-full border border-white/40 bg-white/95 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#5e349e] backdrop-blur">
                          {course.category || 'University course'}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-5 sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7042b8]">{course.code}</span>
                          <GraduationCap className="h-4 w-4 text-[#a17be9]" />
                        </div>
                        <h3 className="mt-2 min-h-[3.25rem] text-lg font-bold leading-6 tracking-[-0.02em] text-[#28213b]">{course.title}</h3>
                        <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#605873]">
                          <Layers3 className="h-4 w-4 text-[#7042b8]" />
                          {moduleCount} learning {moduleCount === 1 ? 'module' : 'modules'}
                        </div>
                        <div className="mt-4">
                          <div className="mb-1.5 flex justify-between text-[10px] font-bold text-[#79718d]">
                            <span>{done} of {moduleCount} completed</span><span>{percentage}%</span>
                          </div>
                          <div
                            className="h-1.5 overflow-hidden rounded-full bg-[#efe8ff]"
                            role="progressbar"
                            aria-label={`${course.title} progress`}
                            aria-valuenow={percentage}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <div className="h-full rounded-full bg-gradient-to-r from-[#7c4dff] to-[#a17be9] transition-all" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                        <Link
                          href={`/course/${course.id}`}
                          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e3d7fb] bg-[#f4f0ff] px-4 py-3 text-xs font-bold text-[#5e349e] transition group-hover:border-[#7042b8] group-hover:bg-[#7042b8] group-hover:text-white"
                        >
                          Explore course <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <nav className="mt-9 flex items-center justify-center gap-2" aria-label="Course pages">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                  className="rounded-full border border-[#e6dff5] bg-white px-4 py-2 text-xs font-bold text-[#5b5370] disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-2 text-xs font-semibold text-[#79718d]">Page {currentPage} of {totalPages}</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-full border border-[#e6dff5] bg-white px-4 py-2 text-xs font-bold text-[#5b5370] disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </section>

        {/* How it works in deep purple */}
        <section className="how-it-works py-16 text-white sm:py-20">
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <div className="mx-auto mb-10 max-w-xl text-center">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#ddd0ff]">Learn · Share · Grow</span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">Learn your way, step by step</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['01', 'Choose a course', 'Find a subject or study note that matches your semester.'],
                ['02', 'Preview or download', 'Read the opening lesson as a guest or explore free PDF notes.'],
                ['03', 'Ask AI & summarize', 'Use the AI Notes Assistant and AI Summary Generator for fast revision.'],
                ['04', 'Track your success', 'Pass interactive quizzes, earn badges, and monitor your progress.'],
              ].map(([number, title, description]) => (
                <article key={number} className="rounded-2xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur">
                  <span className="font-mono text-xs font-bold tracking-widest text-[#ddd0ff]">{number}</span>
                  <h3 className="mt-4 text-base font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-violet-100/80">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-5 sm:px-8">
            <div className="mb-8 text-center">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#7042b8]">Good to know</span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-[#28213b]">Common Questions</h2>
            </div>
            <div className="divide-y divide-[#eee7ff] rounded-3xl border border-[#e8e0f7] bg-[#faf8ff] px-5 sm:px-7">
              {[
                ['Do I need an account?', 'You can read the first module of each course as a guest. Sign in to unlock later modules, take quizzes, download notes, and save your learning progress.'],
                ['What does the AI Notes Assistant use?', 'It reads the exact module notes you select so every explanation stays grounded in your course syllabus.'],
                ['How does the AI Summary Generator work?', 'Open any module summary or the AI Summary tool to generate structured bullet-point revision guides you can copy or download.'],
                ['Who maintains the notes & courses?', 'Course material is managed by PTUT teachers and admins, and creators contribute study PDFs reviewed by administrators.'],
              ].map(([question, answer]) => (
                <details key={question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#28213b]">
                    {question}
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#efe8ff] text-lg font-normal text-[#7042b8] transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-[#605873]">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
