import { NextResponse } from 'next/server';
import { askClaude, createFallbackSummary, fallbackToMarkdown } from '@/lib/ai';

export const maxDuration = 60;

function extractTextFromPdfBuffer(buf: Buffer): string {
  const latin = buf.toString('latin1');
  const chunks: string[] = [];
  const tjMatches = latin.matchAll(/\(([^()\\]{2,200})\)\s*Tj/g);
  for (const m of tjMatches) {
    chunks.push(m[1]);
    if (chunks.length > 1500) break;
  }
  const readable = chunks.join(' ').replace(/\s+/g, ' ').trim();
  if (readable.length >= 60) return readable;

  const fallbackWords = latin
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return fallbackWords.slice(0, 12000);
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let topic = '';
    let notesText = '';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      topic = String(form.get('topic') || '').trim();
      notesText = String(form.get('text') || '').trim();
      const file = form.get('file');
      if (file instanceof File) {
        if (!topic) topic = file.name.replace(/\.[^.]+$/, '');
        const bytes = Buffer.from(await file.arrayBuffer());
        if (file.name.toLowerCase().endsWith('.pdf')) {
          const pdfText = extractTextFromPdfBuffer(bytes);
          notesText = `${notesText}\n\n${pdfText}`.trim();
        } else {
          notesText = `${notesText}\n\n${bytes.toString('utf8')}`.trim();
        }
      }
    } else {
      const body = await request.json().catch(() => ({}));
      topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
      notesText = typeof body?.text === 'string' ? body.text.trim() : '';
    }

    if (!topic && !notesText) {
      return NextResponse.json({ error: 'Please enter a topic, paste notes, or upload a PDF file.' }, { status: 400 });
    }

    const label = topic || 'Study Material';
    const material = notesText.slice(0, 28000);

    const system = `You are an expert CampusNotes AI Tutor and Study Assistant.
Generate a clean, structured, exam-ready Markdown summary just like ChatGPT or Gemini.
Use these exact sections:
## Overview
2-3 clear sentences summarizing the topic.

## Key Concepts & Components
5-7 crisp bullet points explaining important terms, types, or mechanisms.

## Advantages & Practical Applications
3-4 bullet points showing real-world relevance.

## Key Takeaways
4 numbered revision points (1. 2. 3. 4.).

## Quick Revision Q&A
**Q1.** ...
Answer: ...
**Q2.** ...
Answer: ...
**Q3.** ...
Answer: ...`;

    const prompt = material
      ? `Topic: ${label}\n\n<study_material>\n${material}\n</study_material>\n\nSummarize this study material clearly.`
      : `Topic requested by student: "${label}"\n\nGenerate a comprehensive university-level study summary on this topic.`;

    try {
      const aiSummary = await askClaude({
        system,
        prompt,
        maxTokens: 2000,
        timeoutMs: 30000,
        json: false,
      });
      return NextResponse.json({ summary: aiSummary, source: 'ai', title: label });
    } catch (err) {
      console.warn('Direct AI summary fell back to structured summary:', err instanceof Error ? err.message : err);
      const fallbackContent = material.length >= 50
        ? material
        : `${label} covers the foundational principles, core components, architecture, types, advantages, and practical real-world applications studied in university courses. Understanding ${label} helps students design efficient solutions, compare trade-offs, and solve exam and lab problems effectively.`;
      const fb = fallbackToMarkdown(createFallbackSummary({ moduleTitle: label, content: fallbackContent }));
      return NextResponse.json({ summary: fb, source: 'fallback', title: label });
    }
  } catch (error) {
    console.error('Direct summary error:', error);
    return NextResponse.json({ error: 'Unable to generate summary right now.' }, { status: 500 });
  }
}
