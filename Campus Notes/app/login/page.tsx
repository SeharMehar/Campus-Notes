'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { LoginLaptopIllustration } from '@/components/Illustrations';

type RoleChoice = 'STUDENT' | 'TEACHER' | 'CREATOR' | 'ADMIN';

const HIGHLIGHTS = [
  'Continue Learning',
  'Track Your Progress',
  'Explore Marketplace',
];

export default function LoginPage() {
  useEffect(() => {
    document.title = 'Login | CampusNotes';
  }, []);

  const [selectedRole, setSelectedRole] = useState<RoleChoice>('STUDENT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { flowType: 'pkce' } },
  );
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const callbackError = params.get('error');
    const errorTimer = callbackError ? window.setTimeout(() => setErrorMsg(callbackError), 0) : undefined;
    if (params.get('oauth') !== 'success') {
      return () => {
        if (errorTimer !== undefined) window.clearTimeout(errorTimer);
      };
    }

    let cancelled = false;
    void fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Google sign-in session could not be loaded.');
        return result.user as { id?: string; email: string; name?: string; role: string };
      })
      .then((user) => {
        if (cancelled) return;
        localStorage.setItem('user', JSON.stringify(user));
        setSuccessMsg('Google sign-in successful. Redirecting...');
        const destination =
          user.role === 'ADMIN'
            ? '/admin'
            : user.role === 'TEACHER'
              ? '/teacher'
              : user.role === 'CREATOR'
                ? '/creator'
                : '/student';
        router.replace(destination);
      })
      .catch((error: unknown) => {
        if (!cancelled) setErrorMsg(error instanceof Error ? error.message : 'Google sign-in failed.');
      });

    return () => {
      cancelled = true;
      if (errorTimer !== undefined) window.clearTimeout(errorTimer);
    };
  }, [router]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, selectedRole }),
      });

      const result = await res.json().catch(() => ({}));

      if (res.ok && result.success) {
        localStorage.setItem('user', JSON.stringify(result.user));
        setErrorMsg('');
        setSuccessMsg('Login successful! Redirecting...');

        setTimeout(() => {
          if (result.user.role === 'ADMIN' || cleanEmail === 'admin@ptut.com') {
            router.push('/admin');
          } else if (result.user.role === 'TEACHER') {
            router.push('/teacher');
          } else if (result.user.role === 'CREATOR') {
            router.push('/creator');
          } else {
            router.push('/student');
          }
        }, 400);
        return;
      }
      setSuccessMsg('');
      setErrorMsg(typeof result.error === 'string' ? result.error : 'Unable to sign in. Please try again.');
    } catch (apiErr) {
      console.error('Login API could not be reached:', apiErr);
      setSuccessMsg('');
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const callbackUrl = new URL('/auth/callback', window.location.origin);
      if (selectedRole !== 'ADMIN') {
        callbackUrl.searchParams.set('role', selectedRole);
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });
      if (error) throw error;
    } catch (error) {
      setSuccessMsg('');
      setErrorMsg(error instanceof Error ? error.message : 'Could not start Google sign-in.');
      setLoading(false);
    }
  };

  const roleTabs: { role: RoleChoice; label: string; icon: typeof GraduationCap }[] = [
    { role: 'STUDENT', label: 'Student', icon: GraduationCap },
    { role: 'TEACHER', label: 'Teacher', icon: BookOpen },
    { role: 'CREATOR', label: 'Creator', icon: Upload },
    { role: 'ADMIN', label: 'Admin', icon: ShieldCheck },
  ];

  const roleDisplay = selectedRole.charAt(0) + selectedRole.slice(1).toLowerCase();

  return (
    <AuthShell activePage="login">
      <div className="grid w-full items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
        {/* Left Hero Column matching reference */}
        <section className="hidden flex-col items-start justify-center px-2 lg:flex">
          <div className="relative inline-flex items-center">
            <span className="rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6c47ff] px-4 py-1.5 text-xs font-bold text-white shadow-sm shadow-[#6c47ff]/25">
              Welcome Back
            </span>
            <svg viewBox="0 0 28 24" className="-mt-5 ml-1.5 h-6 w-7 text-[#28213b]" fill="none" aria-hidden="true">
              <path d="M4 18L10 6M11 20L21 11M14 23L25 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>

          <h1 className="mt-5 text-[2.85rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e1b2e]">
            Login to
            <span className="block text-[#6c47ff]">CampusNotes</span>
          </h1>

          <p className="mt-4 max-w-md text-base leading-7 text-[#554e6b]">
            Access your notes, quizzes and more!
          </p>

          <ul className="mt-7 space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-3.5 text-[15px] font-bold text-[#28213b]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6c47ff] text-white shadow-sm shadow-[#6c47ff]/30">
                  <Check className="h-4 w-4 stroke-[2.75]" />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-8 w-full max-w-[300px]">
            <LoginLaptopIllustration />
          </div>
        </section>

        {/* Right Login Card matching reference */}
        <section className="mx-auto w-full max-w-[460px] rounded-[2rem] border border-white/90 bg-white/95 p-6 shadow-[0_24px_65px_-20px_rgba(108,71,255,0.24)] backdrop-blur-xl sm:p-9">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#efeafd] text-[#6c47ff]">
              <Lock className="h-7 w-7" />
              <svg viewBox="0 0 28 24" className="absolute -right-6 -top-1 h-6 w-7 text-[#28213b]" fill="none" aria-hidden="true">
                <path d="M4 18L10 6M11 20L21 11M14 23L25 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1e1b2e]">Login</h2>
            <p className="mt-1 text-xs font-medium text-[#79718d]">Sign in to your account</p>
          </div>

          {/* Role Selector */}
          <div className="mt-5">
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#f4f0ff] p-1">
              {roleTabs.map(({ role, label, icon: Icon }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(role);
                    setErrorMsg('');
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                    selectedRole === role
                      ? 'bg-[#6c47ff] text-white shadow-sm'
                      : 'text-[#5e349e] hover:bg-white/75'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
            {selectedRole !== 'ADMIN' ? (
              <p className="mt-2 flex items-center justify-between text-[11px] text-[#6b6480]">
                <span>New {roleDisplay.toLowerCase()}?</span>
                <Link href={`/register?role=${selectedRole}`} className="font-bold text-[#6c47ff] hover:underline">
                  Register as {roleDisplay} →
                </Link>
              </p>
            ) : (
              <p className="mt-2 text-center text-[11px] text-[#6b6480]">
                Sign in with your PTUT administrator credentials.
              </p>
            )}
          </div>

          {errorMsg && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs font-semibold text-emerald-700">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleEmailSignIn} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="login-email" className="sr-only">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  className="w-full rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-3 pl-10 pr-3 text-sm text-[#1e1b2e] placeholder:text-[#8b83a3] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="sr-only">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  required
                  className="w-full rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-3 pl-10 pr-10 text-sm text-[#1e1b2e] placeholder:text-[#8b83a3] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b83a3] transition hover:text-[#6c47ff]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5 text-xs">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#554e6b]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#d4c6f7] accent-[#6c47ff]"
                />
                Remember Me
              </label>
              <button
                type="button"
                onClick={() => setErrorMsg('Please contact your PTUT administrator to reset your password.')}
                className="font-semibold text-[#6c47ff] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7b52ff] to-[#6338e8] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#6c47ff]/25 transition hover:opacity-95 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Signing in...' : selectedRole === 'STUDENT' ? 'Login' : `Login as ${roleDisplay}`}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#eee7ff]" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-3 font-bold uppercase tracking-wider text-[#9e96b8]">OR</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#e3dbf7] bg-white py-3 text-sm font-bold text-[#28213b] transition hover:bg-[#faf8ff] disabled:opacity-50"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            {selectedRole === 'ADMIN' ? 'Continue with Google' : `Continue with Google (${roleDisplay})`}
          </button>

          <p className="mt-5 text-center text-xs font-medium text-[#6b6480]">
            Don&apos;t have an account?{' '}
            <Link
              href={selectedRole === 'TEACHER' || selectedRole === 'CREATOR' ? `/register?role=${selectedRole}` : '/register'}
              className="font-bold text-[#6c47ff] hover:underline"
            >
              Register
            </Link>
          </p>
        </section>
      </div>
    </AuthShell>
  );
}
