const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Strips null bytes and ASCII control characters (except newlines/tabs when allowed)
 * and clamps length to mitigate injection and oversized payload attacks.
 */
export function sanitizeText(value: unknown, maxLength = 500, allowNewlines = false): string {
  if (typeof value !== 'string') return '';
  const pattern = allowNewlines ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return value.replace(pattern, '').trim().slice(0, maxLength);
}

/**
 * Sanitizes plain-text user fields (names, titles, subjects) by removing HTML tags
 * and dangerous URI schemes (`javascript:`, `vbscript:`, `data:text/html`).
 */
export function sanitizePlainText(value: unknown, maxLength = 160): string {
  const cleaned = sanitizeText(value, maxLength * 2, false)
    .replace(/<[^>]*>/g, '')
    .replace(/\b(?:javascript|vbscript|data)\s*:/gi, '');
  return cleaned.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function isValidEmail(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const normalized = value.trim().toLowerCase();
  return normalized.length > 3 && normalized.length <= 254 && EMAIL_RE.test(normalized);
}

export function isValidUuid(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return UUID_RE.test(value.trim());
}

/**
 * Produces a safe attachment filename without path traversal or CRLF header injection.
 */
export function safeFilename(title: unknown, extension = 'pdf'): string {
  const base = sanitizePlainText(title, 120)
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const cleanExt = extension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'pdf';
  return `${base || 'course-notes'}.${cleanExt}`;
}

/**
 * Guards against Open Redirect vulnerabilities by permitting only relative paths.
 */
export function isSafeInternalRedirect(target: unknown): boolean {
  if (typeof target !== 'string') return false;
  const trimmed = target.trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\');
}

/**
 * Validates external URLs for safe HTTPS or raster base64 data URLs.
 */
export function isSafeMediaUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (/^https:\/\/[^\s<>"']+$/i.test(trimmed)) return true;
  if (/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  return false;
}
