'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, GraduationCap, Lock, Mail, Sparkles, UserRound } from 'lucide-react';
import { Brand, PartnerLogos } from '@/components/Brand';
import { createBrowserClient } from '@supabase/ssr';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { flowType: 'pkce' } }
  );

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        setErrorMsg(typeof result.error === 'string' ? result.error : 'Unable to create your account. Please try again.');
        return;
      }

      localStorage.setItem('user', JSON.stringify(result.user));
      router.replace(role === 'TEACHER' ? '/teacher' : '/student');
    } catch (error) {
      console.error('Registration API could not be reached:', error);
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      callbackUrl.searchParams.set('role', role);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: callbackUrl.toString() },
      });
      if (error) throw error;
    } catch (error) {
      console.error('Google sign-up could not be started:', error);
      setErrorMsg(error instanceof Error ? error.message : 'Could not start Google sign-up.');
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen font-sans lg:grid-cols-2">
      <div className="hero-bg relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="dot-grid absolute inset-0 opacity-50" />
        <div className="relative"><Brand light /></div>
        <div className="relative max-w-md">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-orange-100">
            <Sparkles className="h-3.5 w-3.5 text-yellow-300" /> Join CampusNotes
          </span>
          <h2 className="text-4xl font-black leading-tight">Your learning community starts here.</h2>
          <p className="mt-4 text-sm leading-7 text-orange-50/90">Create an account to access course notes, quizzes, and tools for your role.</p>
        </div>
        <div className="relative">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-orange-100">An initiative by</p>
          <PartnerLogos size="lg" showDivider={false} />
        </div>
      </div>

      <div className="flex flex-col bg-slate-50">
        <div className="flex items-center justify-between px-6 py-5 lg:justify-end">
          <div className="lg:hidden"><Brand /></div>
          <Link href="/" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-orange-50">
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
            <div className="mb-6 text-center">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><BookOpen className="h-6 w-6" /></span>
              <h1 className="text-2xl font-black text-slate-900">Create Account</h1>
              <p className="mt-1 text-xs text-slate-500">Choose how you’ll use CampusNotes</p>
            </div>

            {errorMsg && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-xs text-red-600">{errorMsg}</div>}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="register-name" className="mb-1 block text-xs font-bold text-slate-700">Full name</label>
                <div className="relative">
                  <UserRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-600" />
                  <input id="register-name" type="text" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your name" required maxLength={100} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100" />
                </div>
              </div>

              <div>
                <label htmlFor="register-email" className="mb-1 block text-xs font-bold text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-600" />
                  <input id="register-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email" required className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100" />
                </div>
              </div>

              <div>
                <label htmlFor="register-role" className="mb-1 block text-xs font-bold text-slate-700">I am a</label>
                <div className="relative">
                  {role === 'TEACHER'
                    ? <BookOpen className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-600" />
                    : <GraduationCap className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-600" />}
                  <select id="register-role" value={role} onChange={(event) => setRole(event.target.value === 'TEACHER' ? 'TEACHER' : 'STUDENT')} className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100">
                    <option value="STUDENT">Student</option>
                    <option value="TEACHER">Teacher</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="register-password" className="mb-1 block text-xs font-bold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-600" />
                  <input id="register-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required minLength={8} maxLength={72} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100" />
                </div>
              </div>

              <div>
                <label htmlFor="register-confirm-password" className="mb-1 block text-xs font-bold text-slate-700">Confirm password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-600" />
                  <input id="register-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" required minLength={8} maxLength={72} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100" />
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-orange-600 to-orange-600 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:opacity-90 disabled:opacity-50">
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
              <div className="relative flex justify-center text-xs"><span className="bg-white px-3 text-slate-400">or</span></div>
            </div>

            <button type="button" onClick={handleGoogleSignUp} disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
              <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              Continue with Google
            </button>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account? <Link href="/login" className="font-bold text-orange-700 hover:text-orange-800">Sign in</Link>
            </p>
          </div>
        </div>

        <div className="py-5 text-center lg:hidden"><PartnerLogos size="sm" showDivider={false} /></div>
        <p className="pb-5 text-center text-xs text-slate-400">CampusNotes · Punjab Tianjin University of Technology</p>
      </div>
    </div>
  );
}
