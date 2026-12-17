'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Flame, Trophy, Bookmark, Target, Award, Lock, ChevronRight } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { AreaChart, Donut } from '@/components/Charts';
import {
  BADGES, Bookmark as BookmarkT, QuizRecord, Stats, computeXp, getBookmarks, getCompletedByCourse, getCounters,
  getLastVisit, getQuizHistory, getStreak, getStudyDays, LastVisit, markStudyDay,
} from '@/lib/progress';

interface CourseRow { id: string; title: string; code?: string; course_code?: string }

export default function ProgressPage() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [moduleCount, setModuleCount] = useState<Record<string, number>>({});
  const [completed, setCompleted] = useState<Record<string, string[]>>({});
  const [history, setHistory] = useState<QuizRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkT[]>([]);
  const [days, setDays] = useState<string[]>([]);
  const [counters, setCounters] = useState<Record<string, number>>({});
  const [last, setLast] = useState<LastVisit | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    document.title = 'My Library & Progress | CampusNotes';
    markStudyDay();
    void (async () => {
      try {
        const catalogResponse = await fetch('/api/course-catalog', { cache: 'no-store' });
        const catalogData = await catalogResponse.json().catch(() => ({}));
        if (!catalogResponse.ok) throw new Error(catalogData.error || 'Unable to load the course catalog.');

        const list = ((catalogData.courses || []) as CourseRow[]).map((course) => ({
          ...course,
          id: String(course.id),
        }));
        const counts: Record<string, number> = {};
        (catalogData.modules || []).forEach((row: { course_id: string | number }) => {
          const courseId = String(row.course_id);
          counts[courseId] = (counts[courseId] || 0) + 1;
        });
        setCourses(list);
        setModuleCount(counts);

        const progressResponse = await fetch('/api/progress', { cache: 'no-store' });
        if (progressResponse.ok) {
          const data = await progressResponse.json();
          const serverCompleted: Record<string, string[]> = {};
          list.forEach((course) => { serverCompleted[course.id] = []; });
          (data.progress || []).forEach((row: { course_id: string; module_id: string; completed: boolean }) => {
            if (row.completed) serverCompleted[String(row.course_id)] = [
              ...(serverCompleted[String(row.course_id)] || []),
              row.module_id,
            ];
          });
          setCompleted(serverCompleted);
          setHistory((data.attempts || []).map((row: { module_id: string; score: number; attempted_at: string }) => ({
            moduleId: row.module_id,
            title: 'Module quiz',
            score: row.score,
            at: row.attempted_at,
          })));
        } else {
          setCompleted(getCompletedByCourse(list.map((course) => course.id)));
          setHistory(getQuizHistory());
        }
        setBookmarks(getBookmarks());
        setDays(getStudyDays());
        setCounters(getCounters());
        setLast(getLastVisit());
        setNow(Date.now());
      } catch (error) {
        console.error('Unable to load course progress:', error);
        setLoadError(error instanceof Error ? error.message : 'Unable to load your progress.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const streak = now === null ? { current: 0, best: 0 } : getStreak(days, now);
  const stats: Stats = useMemo(() => {
    const modulesDone = Object.values(completed).reduce((a, l) => a + l.length, 0);
    const coursesFinished = courses.filter((c) => (moduleCount[c.id] || 0) > 0 && (completed[c.id]?.length || 0) >= moduleCount[c.id]).length;
    return {
      modulesDone,
      quizzes: history.length,
      perfectQuizzes: history.filter((h) => h.score === 100).length,
      bestStreak: streak.best,
      summaries: counters.summaries || 0,
      tutor: counters.tutor || 0,
      coursesFinished,
    };
  }, [completed, courses, moduleCount, history, counters, streak.best]);

  const xp = computeXp(stats);
  const totalModules = Object.values(moduleCount).reduce((a, b) => a + b, 0);
  const overall = totalModules ? Math.round((stats.modulesDone / totalModules) * 100) : 0;
  const avgScore = history.length ? Math.round(history.reduce((a, h) => a + h.score, 0) / history.length) : null;
  const unlocked = BADGES.filter((b) => b.test(stats));

  const week = now === null ? [] : Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now - (13 - i) * 86400000).toISOString().slice(0, 10);
    return { d, on: days.includes(d) };
  });

  const circ = 2 * Math.PI * 54;

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />

      <div className="border-b border-[#e8e0f7] bg-gradient-to-r from-[#ede5ff] via-[#f5efff] to-[#eaf1ff]">
        <div className="mx-auto max-w-6xl px-6 py-7">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#7042b8]">Your learning journey</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#28213b] md:text-4xl">My Library &amp; Progress</h1>
          <p className="mt-1 text-sm text-[#5b5370]">Track completed modules, quiz scores, study streaks, and saved notes.</p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-6 py-8">
        {loadError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{loadError}</p>}
        {last && (
          <Link href={`/course/${last.courseId}`} className="flex items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#4b287f] to-[#7042b8] p-5 text-white shadow-lg shadow-violet-950/15 transition hover:opacity-95">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-200">Continue where you left off</p>
              <p className="mt-1 text-lg font-extrabold">{last.title}</p>
              {last.courseTitle && <p className="text-sm text-violet-100/80">{last.courseTitle}</p>}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#4b287f]">Resume <ChevronRight className="h-4 w-4" /></span>
          </Link>
        )}

        <section className="grid gap-4 md:grid-cols-4">
          <div className="flex items-center gap-4 rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm md:col-span-1">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 120 120" className="h-24 w-24 -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="#efe8ff" strokeWidth="12" />
                <circle cx="60" cy="60" r="54" fill="none" stroke="#7042b8" strokeWidth="12" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - overall / 100)} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xl font-extrabold text-[#28213b]">{overall}%</span>
            </div>
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#79718d]">Overall</p><p className="text-sm font-semibold text-[#48415c]">{stats.modulesDone} of {totalModules} modules</p></div>
          </div>

          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#79718d]"><Flame className="h-4 w-4 text-[#7042b8]" /> Study streak</p>
            <p className="mt-2 text-4xl font-extrabold text-[#28213b]">{streak.current}<span className="ml-1 text-base font-semibold text-[#79718d]"> {streak.current === 1 ? 'day' : 'days'}</span></p>
            <p className="text-xs text-[#79718d]">Best: {streak.best} days</p>
          </div>

          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#79718d]"><Trophy className="h-4 w-4 text-amber-500" /> Level {xp.level}</p>
            <p className="mt-2 text-4xl font-extrabold text-[#28213b]">{xp.xp}<span className="ml-1 text-base font-semibold text-[#79718d]"> XP</span></p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#efe8ff]"><div className="h-full rounded-full bg-[#7042b8]" style={{ width: `${xp.progress}%` }} /></div>
            <p className="mt-1 text-[11px] text-[#79718d]">{xp.next} XP to level {xp.level + 1}</p>
          </div>

          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#79718d]"><Target className="h-4 w-4 text-[#7042b8]" /> Quiz average</p>
            <p className="mt-2 text-4xl font-extrabold text-[#28213b]">{avgScore === null ? '–' : `${avgScore}%`}</p>
            <p className="text-xs text-[#79718d]">{history.length} quizzes taken</p>
          </div>
        </section>

        <section id="history" className="grid scroll-mt-24 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-xl font-extrabold text-[#28213b]">Study activity</h2>
            <p className="mb-4 text-xs text-[#79718d]">Last 14 days. A purple square marks an active study day.</p>
            <div className="grid grid-cols-7 gap-2">
              {week.length ? week.map((w) => (
                <div key={w.d} title={w.d} className={`flex aspect-square items-center justify-center rounded-xl text-[10px] font-bold ${w.on ? 'bg-[#7042b8] text-white' : 'bg-[#f4f0ff] text-[#a39ab8]'}`}>{w.d.slice(8)}</div>
              )) : Array.from({ length: 14 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-xl bg-[#f4f0ff]" />)}
            </div>
          </div>
          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-xl font-extrabold text-[#28213b]">Quiz score trend</h2>
            <p className="mb-3 text-xs text-[#79718d]">Your last {Math.min(history.length, 12)} quiz results (%)</p>
            {history.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#a39ab8]">Take a quiz to see your trend here.</p>
            ) : (
              <AreaChart color="#7042b8" height={170} data={history.slice(-12).map((h, i) => ({ label: `0000-${String(i + 1).padStart(2, '0')}`, value: h.score }))} />
            )}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-xl font-extrabold text-[#28213b]">Module completion</h2>
            <p className="mb-4 text-xs text-[#79718d]">Your completed modules across every course.</p>
            {loading ? (
              <div className="mx-auto h-40 w-40 animate-pulse rounded-full bg-[#f3eeff]" />
            ) : (
              <Donut
                slices={[
                  { label: 'Completed', value: stats.modulesDone, color: '#7042b8' },
                  { label: 'To go', value: Math.max(0, totalModules - stats.modulesDone), color: '#d9cbff' },
                ]}
                centerLabel="complete"
                centerValue={`${overall}%`}
              />
            )}
          </div>

          <div className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-extrabold text-[#28213b]">Course progress</h2>
            {loading ? (
              <div className="space-y-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-[#f4f0ff]" />)}</div>
            ) : (
              <div className="space-y-4">
                {courses.filter((c) => (moduleCount[c.id] || 0) > 0).map((c) => {
                  const done = completed[c.id]?.length || 0;
                  const total = moduleCount[c.id] || 0;
                  const pct = Math.min(100, Math.round((done / total) * 100));
                  return (
                    <Link key={c.id} href={`/course/${c.id}`} className="block rounded-2xl border border-[#efe8fb] p-3.5 transition hover:border-[#c3a9ff] hover:bg-[#f7f4ff]">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="truncate text-sm font-bold text-[#28213b]">{c.title}</h3>
                        <span className="text-sm font-extrabold text-[#7042b8]">{pct}%</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#efe8ff]"><div className="h-full rounded-full bg-[#7042b8] transition-all" style={{ width: `${pct}%` }} /></div>
                      <p className="mt-1 text-[11px] text-[#79718d]">{done} of {total} modules complete</p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-1 flex items-center gap-2 text-2xl font-extrabold text-[#28213b]"><Award className="h-6 w-6 text-amber-500" /> Achievements</h2>
          <p className="mb-4 text-sm text-[#79718d]">{unlocked.length} of {BADGES.length} unlocked</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {BADGES.map((b) => {
              const ok = b.test(stats);
              return (
                <div key={b.id} className={`rounded-2xl p-4 text-center ring-1 ${ok ? 'bg-[#f3efff] ring-[#7042b8]' : 'bg-white opacity-60 ring-[#e8e0f7]'}`}>
                  <div className={`mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full ${ok ? 'bg-[#7042b8] text-white' : 'bg-[#efe8ff] text-[#a39ab8]'}`}>
                    {ok ? <Award className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                  </div>
                  <p className="text-sm font-bold text-[#28213b]">{b.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-[#79718d]">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="saved" className="scroll-mt-24">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-extrabold text-[#28213b]"><Bookmark className="h-6 w-6 text-[#7042b8]" /> Saved modules &amp; Favorites</h2>
          {bookmarks.length === 0 ? (
            <p className="rounded-2xl border border-[#e8e0f7] bg-white p-6 text-sm text-[#605873]">No saved modules yet. Press &quot;Save module&quot; on any lesson to bookmark it here.</p>
          ) : (
            <ul className="divide-y divide-[#f0ebfa] overflow-hidden rounded-3xl border border-[#e8e0f7] bg-white shadow-sm">
              {bookmarks.map((b) => (
                <li key={b.moduleId}>
                  <Link href={`/course/${b.courseId}?module=${b.moduleId}`} className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-[#faf8ff]">
                    <span><span className="font-bold text-[#28213b]">{b.title}</span>{b.courseTitle && <span className="ml-2 text-xs text-[#79718d]">{b.courseTitle}</span>}</span>
                    <ChevronRight className="h-4 w-4 text-[#7042b8]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
