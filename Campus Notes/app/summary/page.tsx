'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Copy, Download, FileUp, RefreshCw, Sparkles } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { AiChipIllustration } from '@/components/Illustrations';

interface CourseModuleOption {
  id: string;
  title: string;
  courseTitle: string;
}

export default function AiSummaryGeneratorPage() {
  const [topic, setTopic] = useState('');
  const [notesText, setNotesText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [modules, setModules] = useState<CourseModuleOption[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [summary, setSummary] = useState('');
  const [resultTitle, setResultTitle] = useState('Database Management Systems');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copyMsg, setCopyMsg] = useState('');

  useEffect(() => {
    document.title = 'AI Summary Generator | CampusNotes';
    (async () => {
      try {
        const res = await fetch('/api/course-catalog', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return;
        const courseMap = new Map<string, string>(
          (data.courses || []).map((c: { id: string | number; title: string }) => [String(c.id), c.title]),
        );
        const list: CourseModuleOption[] = (data.modules || []).map((m: { id: string | number; course_id: string | number; title: string }) => ({
          id: String(m.id),
          title: m.title,
          courseTitle: courseMap.get(String(m.course_id)) || 'Course',
        }));
        setModules(list);
      } catch {}
    })();
  }, []);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setCopyMsg('');
    setLoading(true);

    try {
      if (selectedModuleId && !selectedFile && !topic.trim() && !notesText.trim()) {
        const res = await fetch('/api/summarize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId: selectedModuleId }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Unable to generate module summary.');
        }
        const text = await res.text();
        const mod = modules.find((m) => m.id === selectedModuleId);
        setResultTitle(mod?.title || 'Module Summary');
        setSummary(text);
        return;
      }

      if (!selectedFile && !topic.trim() && !notesText.trim()) {
        throw new Error('Upload a PDF file, enter a topic, or paste notes to generate a summary.');
      }

      let response: Response;
      if (selectedFile) {
        const form = new FormData();
        form.append('file', selectedFile);
        if (topic.trim()) form.append('topic', topic.trim());
        if (notesText.trim()) form.append('text', notesText.trim());
        response = await fetch('/api/ai/summary', { method: 'POST', body: form });
      } else {
        response = await fetch('/api/ai/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: topic.trim(), text: notesText.trim() }),
        });
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to generate summary.');
      setResultTitle(data.title || topic.trim() || 'AI Summary');
      setSummary(data.summary || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate summary.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!summary.trim()) return;
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const margin = 16;
    const width = doc.internal.pageSize.getWidth() - margin * 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(75, 40, 127);
    doc.text(resultTitle, margin, 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(40, 33, 59);
    const plain = summary.replace(/[#*`>]/g, '');
    const lines = doc.splitTextToSize(plain, width);
    doc.text(lines, margin, 32);
    doc.save(`${resultTitle.replace(/[^a-zA-Z0-9_-]+/g, '_')}_Summary.pdf`);
  };

  const handleCopy = async () => {
    if (!summary.trim()) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopyMsg('Copied!');
      window.setTimeout(() => setCopyMsg(''), 2000);
    } catch {}
  };

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader>
        <Link href="/student" className="inline-flex items-center gap-1.5 rounded-full border border-[#e3d7fb] bg-white px-3.5 py-2 text-xs font-bold text-[#5e349e] hover:bg-[#f4f0ff]">
          <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
        </Link>
      </SiteHeader>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-7 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#28213b] sm:text-4xl">Generate Summary with AI</h1>
          <p className="mt-2 text-sm text-[#5b5370]">Get a quick summary of your study material.</p>
        </div>

        <section className="grid items-start gap-7 rounded-[2rem] border border-[#dfd2fa] bg-white/95 p-6 shadow-[0_20px_55px_-24px_rgba(112,66,184,0.22)] sm:p-9 lg:grid-cols-[0.95fr_1.05fr]">
          {/* Left Panel matching Panel 11 */}
          <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
            <label
              className="flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed border-[#c3a9ff] bg-gradient-to-b from-[#f7f4ff] to-[#faf8ff] p-6 text-center transition hover:border-[#7042b8] hover:bg-[#f3eeff]"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) setSelectedFile(file);
              }}
            >
              <AiChipIllustration />
              <span className="mt-3 inline-flex items-center gap-2 text-base font-extrabold text-[#28213b]">
                <FileUp className="h-4 w-4 text-[#7042b8]" />
                {selectedFile ? selectedFile.name : 'Upload PDF File'}
              </span>
              <span className="mt-1 text-xs text-[#79718d]">Drag &amp; drop or click to upload (PDF or TXT)</span>
              <input
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                className="sr-only"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </label>

            <div>
              <label htmlFor="ai-sum-topic" className="mb-1 block text-xs font-bold text-[#48415c]">
                Or Ask AI Any Topic Directly
              </label>
              <input
                id="ai-sum-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Database Normalization (1NF, 2NF, 3NF)"
                className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3.5 py-2.5 text-sm text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="ai-sum-notes" className="mb-1 block text-xs font-bold text-[#48415c]">
                Or Paste Study Notes
              </label>
              <textarea
                id="ai-sum-notes"
                rows={3}
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Paste paragraphs or lecture notes here..."
                className="w-full resize-y rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3.5 py-2.5 text-sm text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white"
              />
            </div>

            {modules.length > 0 && (
              <div>
                <label htmlFor="ai-sum-mod" className="mb-1 block text-xs font-bold text-[#48415c]">
                  Or Pick a Course Module
                </label>
                <select
                  id="ai-sum-mod"
                  value={selectedModuleId}
                  onChange={(e) => setSelectedModuleId(e.target.value)}
                  className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-3 py-2.5 text-xs font-bold text-[#28213b] outline-none focus:border-[#7042b8]"
                >
                  <option value="">-- Optional: choose a course module --</option>
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>{m.courseTitle} — {m.title}</option>
                  ))}
                </select>
              </div>
            )}

            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Generating AI Summary...' : 'Generate Summary'}
            </button>
          </form>

          {/* Right Panel: Summary Result matching Panel 11 */}
          <div className="flex h-full flex-col justify-between rounded-3xl border border-[#e5dbf8] bg-[#faf8ff] p-6 sm:p-7">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8e0f7] pb-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#28213b]">Summary Result</h2>
                  <p className="text-xs font-semibold text-[#7042b8]">{resultTitle}</p>
                </div>
                {summary && (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => void handleCopy()} className="inline-flex items-center gap-1 rounded-xl border border-[#e2d8f8] bg-white px-3 py-1.5 text-xs font-bold text-[#5e349e] hover:bg-[#f3eeff]">
                      <Copy className="h-3.5 w-3.5" /> {copyMsg || 'Copy'}
                    </button>
                    <button type="button" onClick={() => void handleDownloadPdf()} className="inline-flex items-center gap-1 rounded-xl border border-[#e2d8f8] bg-white px-3 py-1.5 text-xs font-bold text-[#5e349e] hover:bg-[#f3eeff]">
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </button>
                  </div>
                )}
              </div>

              {loading ? (
                <div className="space-y-3 py-6">
                  <p className="flex items-center gap-2 text-sm font-bold text-[#7042b8]"><Sparkles className="h-4 w-4 animate-pulse" /> Generating your AI summary...</p>
                  <div className="h-3 animate-pulse rounded bg-[#e8e0f7]" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-[#e8e0f7]" />
                  <div className="h-3 w-4/6 animate-pulse rounded bg-[#e8e0f7]" />
                </div>
              ) : summary ? (
                <div className="prose-ai max-h-[460px] overflow-y-auto pr-1 text-sm leading-7 text-[#332d45]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
                </div>
              ) : (
                <div className="space-y-3 py-4 text-sm text-[#5b5370]">
                  <p className="font-bold text-[#28213b]">Example Output Structure:</p>
                  <ul className="list-disc space-y-1.5 pl-5 marker:text-[#7042b8]">
                    <li>Overview of the topic or uploaded PDF</li>
                    <li>Key Concepts &amp; Components</li>
                    <li>Types, Comparisons &amp; Advantages</li>
                    <li>Key Takeaways &amp; Quick Revision Q&amp;A</li>
                  </ul>
                  <p className="pt-2 text-xs text-[#79718d]">Upload a PDF or type any topic on the left and click <b>Generate Summary</b>.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
