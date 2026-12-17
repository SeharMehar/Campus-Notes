import { NextResponse } from 'next/server';
import { ChatTurn, streamChat } from '@/lib/ai';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const topic = typeof body?.topic === 'string' ? body.topic.trim() : '';
    const notesText = typeof body?.notesText === 'string' ? body.notesText.trim().slice(0, 20000) : '';
    const raw: unknown[] = Array.isArray(body?.messages) ? body.messages : [];

    const messages: ChatTurn[] = raw
      .filter(
        (m): m is ChatTurn =>
          !!m &&
          typeof (m as ChatTurn).content === 'string' &&
          !!(m as ChatTurn).content.trim() &&
          ['user', 'assistant'].includes((m as ChatTurn).role),
      )
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))
      .slice(-8);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      return NextResponse.json({ error: 'Please type a question first.' }, { status: 400 });
    }

    const system = `You are the CampusNotes AI Notes Assistant—a helpful, crystal-clear academic AI tutor.
${topic ? `Current study topic: "${topic}".` : ''}
${notesText ? `Reference study notes:\n<notes>\n${notesText}\n</notes>` : ''}
Rules:
- Explain concepts simply and accurately with clear Markdown formatting (short paragraphs, bullet points, **bold** key terms, and real-world examples).
- Reply in the same language the student asks in.
- Keep answers concise, structured, and exam-friendly.`;

    const generator = streamChat({ system, messages, maxTokens: 1200 });
    let answer = '';
    for await (const chunk of generator) {
      answer += chunk;
    }

    if (!answer.trim()) {
      return new Response('I could not generate an answer right now. Please try rephrasing your question.', {
        status: 200,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    return new Response(answer, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Direct AI assistant error:', error);
    return new Response(
      'AI Assistant is temporarily unavailable or missing an API key on the server. Please check GEMINI_API_KEY / ANTHROPIC_API_KEY in .env.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    );
  }
}
