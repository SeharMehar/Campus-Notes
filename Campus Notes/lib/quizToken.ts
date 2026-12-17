import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

export interface QuizTokenQuestion {
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

interface QuizTokenPayload {
  moduleId: string;
  expiresAt: number;
  questions: QuizTokenQuestion[];
}

function encryptionKey() {
  const secret = process.env.AUTH_JWT_SECRET || process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error('Quiz signing secret is not configured.');
  return createHash('sha256').update(secret).digest();
}

export function createQuizToken(moduleId: string, questions: QuizTokenQuestion[]) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), nonce);
  const payload: QuizTokenPayload = {
    moduleId,
    expiresAt: Date.now() + 60 * 60 * 1000,
    questions,
  };
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  return [
    nonce.toString('base64url'),
    cipher.getAuthTag().toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

export function readQuizToken(token: string, moduleId: string): QuizTokenQuestion[] | null {
  try {
    const [noncePart, tagPart, encryptedPart] = token.split('.');
    if (!noncePart || !tagPart || !encryptedPart) return null;
    const decipher = createDecipheriv(
      'aes-256-gcm',
      encryptionKey(),
      Buffer.from(noncePart, 'base64url')
    );
    decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encryptedPart, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
    const payload = JSON.parse(plaintext) as Partial<QuizTokenPayload>;
    if (payload.moduleId !== moduleId || typeof payload.expiresAt !== 'number' || payload.expiresAt < Date.now()) {
      return null;
    }
    if (!Array.isArray(payload.questions) || payload.questions.length === 0) return null;
    const valid = payload.questions.every((question) =>
      question &&
      typeof question.question === 'string' &&
      Array.isArray(question.options) &&
      question.options.length === 4 &&
      question.options.every((option) => typeof option === 'string') &&
      Number.isInteger(question.correct_option) &&
      question.correct_option >= 0 &&
      question.correct_option < 4 &&
      typeof question.explanation === 'string'
    );
    return valid ? payload.questions : null;
  } catch {
    return null;
  }
}
