'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';

export default function LogoutButton() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((response) => {
        if (response.ok && !cancelled) setVisible(true);
      })
      .catch((requestError: unknown) => {
        console.error('Unable to verify logout button session:', requestError);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const logout = async () => {
    setLoading(true);
    setError('');
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { flowType: 'pkce' } },
      );
      const { error: authError } = await supabase.auth.signOut();
      if (authError) throw authError;

      const response = await fetch('/api/auth/login', { method: 'DELETE' });
      if (!response.ok) throw new Error('Unable to end your CampusNotes session.');

      localStorage.removeItem('user');
      router.replace('/login');
      router.refresh();
    } catch (logoutError) {
      console.error('Logout failed:', logoutError);
      setError(logoutError instanceof Error ? logoutError.message : 'Unable to log out. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void logout()}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e0f7] bg-white px-3 py-2 text-xs font-bold text-[#5e349e] transition hover:bg-[#f4f0ff] disabled:opacity-50"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{loading ? 'Logging out…' : 'Logout'}</span>
      </button>
      {error && <span role="alert" className="absolute right-0 top-full z-50 mt-1 w-56 rounded-lg bg-red-50 p-2 text-xs text-red-700 shadow">{error}</span>}
    </div>
  );
}
