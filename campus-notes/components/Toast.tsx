'use client';

import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  variant?: 'success' | 'error' | 'info';
}

export default function Toast({
  toast,
  onClose,
  durationMs = 3800,
}: {
  toast: ToastMessage | null;
  onClose: () => void;
  durationMs?: number;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [toast, onClose, durationMs]);

  if (!toast) return null;

  const variant = toast.variant ?? 'success';
  const styles =
    variant === 'error'
      ? 'border-rose-200 bg-rose-50/95 text-rose-900 shadow-rose-900/10'
      : variant === 'info'
        ? 'border-[#d9cbff] bg-[#f6f2ff]/95 text-[#3b2068] shadow-violet-900/10'
        : 'border-emerald-200 bg-emerald-50/95 text-emerald-900 shadow-emerald-900/10';

  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-md transition-all sm:text-sm ${styles}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
