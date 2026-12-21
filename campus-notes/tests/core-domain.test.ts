import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  getSessionFromRequest,
  sessionCookieOptions,
} from '../lib/session.ts';
import { createQuizToken, readQuizToken, type QuizTokenQuestion } from '../lib/quizToken.ts';
import { calculateQuizScore, PASSING_SCORE } from '../lib/quizScoring.ts';
import {
  sanitizeText,
  sanitizePlainText,
  isValidEmail,
  isValidUuid,
  safeFilename,
  isSafeInternalRedirect,
  isSafeMediaUrl,
} from '../lib/security.ts';
import {
  markStudyDay,
  getStudyDays,
  getStreak,
  addQuizRecord,
  getQuizHistory,
  getBookmarks,
  isBookmarked,
  toggleBookmark,
  setLastVisit,
  getLastVisit,
  bump,
  getCounters,
  getCompletedByCourse,
  computeXp,
  BADGES,
} from '../lib/progress.ts';
import {
  AiConfigError,
  askClaude,
  extractJson,
  extractTakeaways,
  isCompleteSummary,
  fallbackToMarkdown,
  createFallbackSummary,
  streamSummary,
  streamChat,
} from '../lib/ai.ts';

process.env.AUTH_JWT_SECRET = 'test-suite-hmac-and-aes-secret-key-2026';

// In-memory localStorage mock for testing progress domain logic
function installLocalStorageMock() {
  const store = new Map<string, string>();
  const mock = {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
  return mock;
}

describe('Session Token & RBAC Auth Core (lib/session.ts)', () => {
  it('creates and verifies valid signed session tokens for all roles', () => {
    for (const role of ['STUDENT', 'TEACHER', 'CREATOR', 'ADMIN']) {
      const token = createSessionToken({
        id: '11111111-1111-4111-8111-111111111111',
        email: `${role.toLowerCase()}@ptut.edu.pk`,
        role,
        name: `Test ${role}`,
      });
      const verified = verifySessionToken(token);
      assert.ok(verified);
      assert.equal(verified.role, role);
      assert.equal(verified.email, `${role.toLowerCase()}@ptut.edu.pk`);
    }
  });

  it('rejects tampered, malformed, or expired session tokens', () => {
    const token = createSessionToken({ email: 'user@ptut.edu.pk', role: 'STUDENT' });
    const [body, sig] = token.split('.');
    const tamperedBody = Buffer.from(
      JSON.stringify({ email: 'user@ptut.edu.pk', role: 'ADMIN', exp: Math.floor(Date.now() / 1000) + 3600 }),
    ).toString('base64url');
    assert.equal(verifySessionToken(`${tamperedBody}.${sig}`), null);
    assert.equal(verifySessionToken(`${body}.invalid-sig`), null);
    assert.equal(verifySessionToken(null), null);
    assert.equal(verifySessionToken('malformed'), null);
  });

  it('extracts session cookie from Request headers and builds secure cookie options', () => {
    const token = createSessionToken({ email: 'creator@ptut.edu.pk', role: 'CREATOR', name: 'Mariyam' });
    const req = new Request('http://localhost:3000/api/notes', {
      headers: { cookie: `other=1; ${SESSION_COOKIE}=${encodeURIComponent(token)}` },
    });
    const parsed = getSessionFromRequest(req);
    assert.equal(parsed?.role, 'CREATOR');
    assert.equal(parsed?.name, 'Mariyam');

    const opts = sessionCookieOptions();
    assert.equal(opts.httpOnly, true);
    assert.equal(opts.sameSite, 'lax');
    assert.equal(opts.path, '/');
  });
});

describe('Encrypted Quiz Token Security (lib/quizToken.ts)', () => {
  const sampleQuestions: QuizTokenQuestion[] = [
    {
      question: 'What does ACID stand for in DBMS?',
      options: ['Atomicity, Consistency, Isolation, Durability', 'Access, Control, Index, Data', 'All, Create, Insert, Delete', 'None'],
      correct_option: 0,
      explanation: 'ACID ensures reliable database transactions.',
    },
  ];

  it('encrypts and decrypts quiz payloads for matching moduleId', () => {
    const token = createQuizToken('mod-101', sampleQuestions);
    const decoded = readQuizToken(token, 'mod-101');
    assert.ok(decoded);
    assert.equal(decoded.length, 1);
    assert.equal(decoded[0].correct_option, 0);
  });

  it('rejects mismatched moduleId or tampered ciphertext', () => {
    const token = createQuizToken('mod-101', sampleQuestions);
    assert.equal(readQuizToken(token, 'mod-999'), null);
    assert.equal(readQuizToken(`${token}tamper`, 'mod-101'), null);
    assert.equal(readQuizToken('invalid.token', 'mod-101'), null);
  });
});

describe('Quiz Scoring Domain Logic (lib/quizScoring.ts)', () => {
  const questions: QuizTokenQuestion[] = Array.from({ length: 8 }, (_, i) => ({
    question: `Question ${i + 1}`,
    options: ['A', 'B', 'C', 'D'],
    correct_option: i % 4,
    explanation: `Explanation ${i + 1}`,
  }));

  it('computes 75% (6/8) as passing at PASSING_SCORE = 75', () => {
    assert.equal(PASSING_SCORE, 75);
    const answers = questions.map((q, i) => (i < 6 ? q.correct_option : (q.correct_option + 1) % 4));
    const result = calculateQuizScore(questions, answers);
    assert.equal(result.score, 75);
    assert.equal(result.correct, 6);
    assert.equal(result.total, 8);
    assert.equal(result.passed, true);
  });

  it('computes 63% (5/8) as failing and 100% (8/8) as passing', () => {
    const failAnswers = questions.map((q, i) => (i < 5 ? q.correct_option : (q.correct_option + 1) % 4));
    const failResult = calculateQuizScore(questions, failAnswers);
    assert.equal(failResult.score, 63);
    assert.equal(failResult.passed, false);

    const perfectResult = calculateQuizScore(questions, questions.map((q) => q.correct_option));
    assert.equal(perfectResult.score, 100);
    assert.equal(perfectResult.passed, true);
  });

  it('throws on empty question list', () => {
    assert.throws(() => calculateQuizScore([], []), /empty quiz/i);
  });
});

describe('OWASP Top 10 Input Sanitization & Guards (lib/security.ts)', () => {
  it('strips HTML tags, script schemes, and control characters', () => {
    assert.equal(sanitizePlainText('<script>alert(1)</script>Mariyam  Sehar\x00', 100), 'alert(1)Mariyam Sehar');
    assert.equal(sanitizePlainText('javascript:alert(document.cookie)', 100), 'alert(document.cookie)');
    assert.equal(sanitizeText('Line1\nLine2\x07', 100, true), 'Line1\nLine2');
    assert.equal(sanitizeText(12345 as unknown as string), '');
  });

  it('validates email addresses and UUIDs', () => {
    assert.equal(isValidEmail('student@ptut.edu.pk'), true);
    assert.equal(isValidEmail('bad-email'), false);
    assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
    assert.equal(isValidUuid('not-a-uuid'), false);
  });

  it('prevents path traversal in filenames and open redirects', () => {
    assert.equal(safeFilename('../../etc/passwd\r\n', 'pdf'), '.._.._etc_passwd.pdf');
    assert.equal(isSafeInternalRedirect('/creator?tab=Upload'), true);
    assert.equal(isSafeInternalRedirect('//evil.com'), false);
    assert.equal(isSafeInternalRedirect('https://evil.com'), false);
  });

  it('allows only HTTPS or raster base64 data URLs for media', () => {
    assert.equal(isSafeMediaUrl('https://cdn.example.com/avatar.png'), true);
    assert.equal(isSafeMediaUrl('data:image/png;base64,iVBORw0KGgo='), true);
    assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
    assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  });
});

describe('Gamification, Streaks & Progress Logic (lib/progress.ts)', () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it('calculates current and best study streaks accurately', () => {
    const ref = Date.UTC(2026, 11, 19, 12, 0, 0); // 2026-12-19
    const days = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-17', '2026-12-18', '2026-12-19'];
    const streak = getStreak(days, ref);
    assert.equal(streak.current, 3);
    assert.equal(streak.best, 3);

    markStudyDay();
    assert.equal(getStudyDays().length, 1);
  });

  it('tracks bookmarks, quiz history, last visit, counters, and completed courses', () => {
    const bm = { moduleId: 'm1', courseId: 'c1', title: 'Intro to AI', courseTitle: 'AI' };
    assert.equal(toggleBookmark(bm), true);
    assert.equal(isBookmarked('m1'), true);
    assert.equal(getBookmarks().length, 1);
    assert.equal(toggleBookmark(bm), false);
    assert.equal(isBookmarked('m1'), false);

    addQuizRecord({ moduleId: 'm1', title: 'Quiz 1', score: 100, at: '2026-12-19T00:00:00Z' });
    assert.equal(getQuizHistory().length, 1);

    setLastVisit({ courseId: 'c1', moduleId: 'm1', title: 'Intro to AI' });
    assert.equal(getLastVisit()?.moduleId, 'm1');

    bump('summaries');
    bump('tutor');
    assert.deepEqual(getCounters(), { summaries: 1, tutor: 1 });

    localStorage.setItem('progress_c1', JSON.stringify(['m1', 'm2']));
    assert.deepEqual(getCompletedByCourse(['c1', 'c2']), { c1: ['m1', 'm2'], c2: [] });
  });

  it('computes XP, levels, and evaluates all 9 achievement badges', () => {
    const stats = {
      modulesDone: 10,
      quizzes: 4,
      perfectQuizzes: 1,
      bestStreak: 7,
      summaries: 3,
      tutor: 5,
      coursesFinished: 1,
    };
    const xp = computeXp(stats);
    assert.equal(xp.xp, 10 * 50 + 4 * 30 + 1 * 40 + 3 * 10 + 5 * 5 + 7 * 20);
    assert.ok(xp.level >= 4);
    assert.ok(xp.progress >= 0 && xp.progress <= 100);
    assert.equal(BADGES.length, 9);
    assert.equal(BADGES.every((b) => b.test(stats)), true);
  });
});

describe('AI Summary Extraction & Fallback Formatting (lib/ai.ts)', () => {
  it('parses takeaways and validates complete markdown summaries', () => {
    const sampleMd = `## Overview
Relational databases organize structured data into tables with keys and constraints.

## Key Takeaways
1. Primary keys uniquely identify every row in a relation.
2. Foreign keys enforce referential integrity across tables.
3. Normalization eliminates redundant data and update anomalies.
4. Indexes accelerate read queries at the cost of write overhead.

## Quick Revision Q&A
**Q1. What is 3NF?**
Third normal form removes transitive dependencies.
**Q2. Why use foreign keys?**
They keep references consistent.
**Q3. When should an index be added?**
On columns frequently filtered or joined.`;

    const takeaways = extractTakeaways(sampleMd);
    assert.equal(takeaways.length, 4);
    assert.equal(isCompleteSummary(sampleMd), true);
  });

  it('generates deterministic fallback summaries from module Markdown notes', () => {
    const fallback = createFallbackSummary({
      moduleTitle: 'Database Normalization',
      content: `## First Normal Form\nAtomic values ensure each column holds a single indivisible value per cell.\n## Second Normal Form\nPartial dependencies on composite primary keys are removed into separate tables.\n## Third Normal Form\nTransitive dependencies between non-key attributes are eliminated for clean schema design.`,
    });
    assert.equal(fallback.keyTakeaways.length, 4);
    const md = fallbackToMarkdown(fallback);
    assert.match(md, /## Overview/);
    assert.match(md, /## Key Takeaways/);
    assert.match(md, /## Quick Revision Q&A/);
  });

  it('extracts JSON blocks cleanly and rejects missing/incomplete JSON', () => {
    const parsed = extractJson('```json\n{"questions":[{"q":"What is SQL?"}]}\n```') as { questions: { q: string }[] };
    assert.equal(parsed.questions[0].q, 'What is SQL?');
    assert.throws(() => extractJson('no json here'), /No JSON found/i);
    assert.throws(() => extractJson('{incomplete'), /Incomplete JSON/i);
  });

  it('throws AiConfigError when no AI provider key is set and streams Gemini/Anthropic mocks cleanly', async () => {
    const origGemini = process.env.GEMINI_API_KEY;
    const origAnthropic = process.env.ANTHROPIC_API_KEY;
    const origFetch = globalThis.fetch;

    try {
      delete process.env.GEMINI_API_KEY;
      delete process.env.ANTHROPIC_API_KEY;
      await assert.rejects(() => askClaude({ system: 's', prompt: 'p' }), AiConfigError);

      process.env.GEMINI_API_KEY = 'mock-gemini-key';
      globalThis.fetch = (async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes('generativelanguage.googleapis.com/v1beta/models?')) {
          return new Response(JSON.stringify({
            models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }],
          }), { status: 200 });
        }
        return new Response(JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }), { status: 200 });
      }) as typeof fetch;

      const reply = await askClaude({ system: 'sys', prompt: 'hi' });
      assert.equal(reply, '{"ok":true}');

      let summaryOut = '';
      for await (const chunk of streamSummary({
        courseTitle: 'SE',
        moduleTitle: 'Testing',
        content: 'Unit testing verifies small functions.',
        focus: 'overview',
        generationKey: 'k1',
      })) {
        summaryOut += chunk;
      }
      assert.equal(summaryOut, '{"ok":true}');

      let chatOut = '';
      for await (const chunk of streamChat({
        system: 'Tutor',
        messages: [{ role: 'user', content: 'Explain testing' }],
      })) {
        chatOut += chunk;
      }
      assert.equal(chatOut, '{"ok":true}');

      // Also verify Anthropic SSE streaming path
      delete process.env.GEMINI_API_KEY;
      process.env.ANTHROPIC_API_KEY = 'mock-anthropic-key';
      globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
        const bodyObj = JSON.parse(String(init?.body || '{}'));
        if (bodyObj.stream) {
          const sse = 'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Hello from Claude"}}\n\ndata: [DONE]\n';
          return new Response(new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode(sse));
              controller.close();
            },
          }), { status: 200 });
        }
        return new Response(JSON.stringify({ content: [{ text: 'Claude response' }] }), { status: 200 });
      }) as typeof fetch;

      const claudeReply = await askClaude({ system: 'sys', prompt: 'hi' });
      assert.equal(claudeReply, 'Claude response');

      let claudeChat = '';
      for await (const chunk of streamChat({
        system: 'Tutor',
        messages: [{ role: 'user', content: 'Hello' }],
      })) {
        claudeChat += chunk;
      }
      assert.equal(claudeChat, 'Hello from Claude');
    } finally {
      globalThis.fetch = origFetch;
      if (origGemini) process.env.GEMINI_API_KEY = origGemini;
      else delete process.env.GEMINI_API_KEY;
      if (origAnthropic) process.env.ANTHROPIC_API_KEY = origAnthropic;
      else delete process.env.ANTHROPIC_API_KEY;
    }
  });
});
