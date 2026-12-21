'use client';

import { useCallback, useEffect, useState } from 'react';
import { Users, Eye, Sparkles, ListChecks, CheckCircle2, Target, MessageCircle, Download, RefreshCw } from 'lucide-react';
import { AreaChart, BarList, Donut } from './Charts';
import { PASSING_SCORE } from '@/lib/quizScoring';

interface Analytics {
  setupNeeded?: boolean;
  error?: string | null;
  days: number;
  library: { courses: number; modules: number; mcqs: number };
  totals: {
    visitors: number; returningVisitors: number; pageViews: number; moduleViews: number; summaries: number;
    quizzes: number; completions: number; tutorMessages: number; avgScore: number | null; passRate: number | null;
  };
  daily: { date: string; visitors: number; views: number; quizzes: number; summaries: number }[];
  topModules: { id: string; title: string; course: string; views: number; avgScore: number | null }[];
  topCourses: { id: string; title: string; views: number }[];
  weakestModules: { id: string; title: string; course: string; avgScore: number | null; quizzes: number }[];
  scoreBuckets: { label: string; count: number }[];
  recent: { at: string; event: string; module: string | null; value: number | null }[];
}

const EVENT_LABEL: Record<string, string> = {
  page_view: 'Opened the library',
  module_view: 'Read a module',
  summary_generated: 'Generated an AI summary',
  quiz_completed: 'Completed a quiz',
  module_completed: 'Marked a module complete',
  tutor_message: 'Asked the AI tutor',
};

function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function Kpi({ icon: Icon, label, value, hint, tint }: { icon: typeof Users; label: string; value: string | number; hint?: string; tint: string }) {
  return (
    <div className="rounded-2xl border border-[#e8e0f7] bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#79718d]">{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <span className="block text-3xl font-extrabold text-[#28213b]">{value}</span>
      {hint && <span className="text-[11px] font-medium text-[#8a7da8]">{hint}</span>}
    </div>
  );
}

export default function AnalyticsPanel() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await fetch(`/api/admin/analytics?days=${days}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.status === 401) throw new Error('Your admin session expired. Please log out and sign in again.');
      if (!res.ok && !json.setupNeeded) throw new Error(json.error || 'Could not load analytics.');
      setData(json);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Date', 'Visitors', 'Views', 'Quizzes', 'AI summaries'],
      ...data.daily.map((d) => [d.date, d.visitors, d.views, d.quizzes, d.summaries]),
      [],
      ['Module', 'Course', 'Views', 'Avg quiz score %'],
      ...data.topModules.map((m) => [m.title, m.course, m.views, m.avgScore ?? '']),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusnotes-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-w-0 flex-1">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#28213b]">Reports &amp; Analytics</h2>
          <p className="text-xs text-[#79718d]">Platform engagement, module views, and quiz trends</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-xl border border-[#e2d8f8] bg-white">
            {[7, 14, 30].map((d) => (
              <button key={d} onClick={() => setDays(d)} className={`px-3 py-1.5 text-xs font-bold transition ${days === d ? 'bg-[#7042b8] text-white' : 'text-[#5b5370] hover:bg-[#f4f0ff]'}`}>{d} days</button>
            ))}
          </div>
          <button onClick={load} className="w3-btn w3-btn-dark text-xs" title="Refresh"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          <button onClick={exportCsv} disabled={!data || data.setupNeeded} className="w3-btn text-xs"><Download className="h-3.5 w-3.5" /> Export CSV</button>
        </div>
      </div>

      {err && <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{err}</div>}
      {loading && !data && <div className="h-64 animate-pulse rounded-3xl bg-[#efe8ff]" />}

      {data?.setupNeeded && (
        <div className="rounded-2xl border-l-[5px] border-amber-500 bg-amber-50 p-5 text-sm leading-7 text-slate-800">
          <h2 className="mb-1 text-lg font-bold">One-time setup needed</h2>
          <p>The <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">analytics_events</code> table does not exist yet. Open <b>Supabase → SQL Editor</b>, paste the contents of <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">supabase/analytics.sql</code>, press <b>Run</b>, then refresh this page.</p>
        </div>
      )}

      {data && !data.setupNeeded && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi icon={Users} label="Unique learners" value={data.totals.visitors} hint={`${data.totals.returningVisitors} came back`} tint="bg-[#e0f2fe] text-[#0284c7]" />
            <Kpi icon={Eye} label="Module views" value={data.totals.moduleViews} hint={`${data.totals.pageViews} library visits`} tint="bg-[#ede9fe] text-[#7042b8]" />
            <Kpi icon={Sparkles} label="AI summaries" value={data.totals.summaries} hint={`${data.totals.tutorMessages} tutor questions`} tint="bg-[#fce7f3] text-[#db2777]" />
            <Kpi icon={ListChecks} label="Quizzes taken" value={data.totals.quizzes} hint={`${data.totals.completions} modules completed`} tint="bg-[#fef3c7] text-[#d97706]" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm lg:col-span-2">
              <h3 className="mb-1 text-lg font-extrabold text-[#28213b]">Daily active learners</h3>
              <p className="mb-3 text-xs text-[#79718d]">Unique visitors per day, last {data.days} days</p>
              <AreaChart color="#7042b8" data={data.daily.map((d) => ({ label: d.date, value: d.visitors }))} />
            </section>
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
              <h3 className="mb-1 text-lg font-extrabold text-[#28213b]">Quiz performance</h3>
              <p className="mb-4 text-xs text-[#79718d]">Score distribution of all attempts</p>
              <Donut
                centerLabel="average score"
                centerValue={data.totals.avgScore === null ? '–' : `${data.totals.avgScore}%`}
                slices={[
                  { label: '0–39%', value: data.scoreBuckets[0].count, color: '#94a3b8' },
                  { label: '40–59%', value: data.scoreBuckets[1].count, color: '#f59e0b' },
                  { label: `60–${PASSING_SCORE - 1}%`, value: data.scoreBuckets[2].count, color: '#a17be9' },
                  { label: `${PASSING_SCORE}–100%`, value: data.scoreBuckets[3].count, color: '#7042b8' },
                ]}
              />
              <p className="mt-4 text-xs font-semibold text-[#79718d]">Pass rate (≥ {PASSING_SCORE}%): <span className="font-bold text-[#4b287f]">{data.totals.passRate === null ? '–' : `${data.totals.passRate}%`}</span></p>
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-lg font-extrabold text-[#28213b]">Most read modules</h3>
              <BarList color="#7042b8" rows={data.topModules.map((m) => ({ label: m.title.replace(/^Module\s*\d+:\s*/i, ''), sub: m.course, value: m.views }))} empty="No module views yet. Open a module as a student to see data here." />
            </section>
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-lg font-extrabold text-[#28213b]">Most popular courses</h3>
              <BarList color="#8b5cf6" rows={data.topCourses.map((c) => ({ label: c.title, value: c.views }))} empty="No course activity yet." />
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
              <h3 className="mb-1 flex items-center gap-2 text-lg font-extrabold text-[#28213b]"><Target className="h-5 w-5 text-[#7042b8]" /> Modules students find hardest</h3>
              <p className="mb-4 text-xs text-[#79718d]">Lowest average quiz score. Good candidates for better notes.</p>
              {data.weakestModules.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#a39ab8]">No quiz attempts yet.</p>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-[#e8e0f7]">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead><tr className="bg-[#7042b8] text-white"><th className="p-2.5">Module</th><th className="p-2.5 text-center">Attempts</th><th className="p-2.5 text-center">Avg score</th></tr></thead>
                    <tbody>
                      {data.weakestModules.map((m) => (
                        <tr key={m.id} className="even:bg-[#f7f4ff]">
                          <td className="p-2.5 font-medium text-[#28213b]">{m.title}</td>
                          <td className="p-2.5 text-center text-[#605873]">{m.quizzes}</td>
                          <td className={`p-2.5 text-center font-bold ${(m.avgScore ?? 0) < PASSING_SCORE ? 'text-rose-600' : 'text-[#7042b8]'}`}>{m.avgScore}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="rounded-3xl border border-[#e8e0f7] bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#28213b]"><MessageCircle className="h-5 w-5 text-[#7042b8]" /> Live activity</h3>
              {data.recent.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#a39ab8]">Nothing yet. Activity appears here as students use the site.</p>
              ) : (
                <ul className="divide-y divide-[#f0ebfa]">
                  {data.recent.map((r, i) => (
                    <li key={i} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                      <span className="flex items-start gap-2 text-[#48415c]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7042b8]" />
                        <span>{EVENT_LABEL[r.event] ?? r.event}{r.module ? <span className="text-[#79718d]"> – {r.module.replace(/^Module\s*\d+:\s*/i, '')}</span> : null}{r.event === 'quiz_completed' && r.value !== null ? <b className="text-[#28213b]"> ({Math.round(r.value)}%)</b> : null}</span>
                      </span>
                      <span className="shrink-0 text-xs text-[#a39ab8]">{timeAgo(r.at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <p className="text-xs text-[#79718d]">Library size: {data.library.courses} courses · {data.library.modules} modules · {data.library.mcqs} quiz questions.</p>
        </div>
      )}
    </div>
  );
}
