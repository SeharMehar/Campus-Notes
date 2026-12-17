'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  BookOpen,
  Bot,
  ChevronDown,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Store,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { RegisterBooksIllustration } from '@/components/Illustrations';

type RegisterRole = 'STUDENT' | 'TEACHER' | 'CREATOR';

const DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Information Technology',
  'Artificial Intelligence',
  'Cyber Security',
  'Data Science',
  'Human Resources',
];

const FEATURES = [
  { label: 'Free Study Resources', icon: BookOpen },
  { label: 'AI Q&A Assistant', icon: Bot },
  { label: 'Practice Quizzes', icon: ClipboardCheck },
  { label: 'Share & Explore Notes', icon: Store },
];

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="lavender-shell min-h-screen" />}>
      <RegisterContent />
    </Suspense>
  );
}

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role')?.toUpperCase();
  const initialRole: RegisterRole =
    roleParam === 'TEACHER' ? 'TEACHER' : roleParam === 'CREATOR' ? 'CREATOR' : 'STUDENT';

  useEffect(() => {
    document.title = 'Register | CampusNotes';
  }, []);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState<RegisterRole>(initialRole);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { flowType: 'pkce' } },
  );

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg('');

    const cleanName = fullName.trim();
    if (!cleanName) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email,
          password,
          role,
          department: department || undefined,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        setErrorMsg(typeof result.error === 'string' ? result.error : 'Unable to create your account. Please try again.');
        return;
      }

      if (department) {
        try {
          const existing = JSON.parse(localStorage.getItem('campusnotes_profile_prefs') || '{}');
          localStorage.setItem('campusnotes_profile_prefs', JSON.stringify({ ...existing, department }));
        } catch {}
      }

      localStorage.setItem('user', JSON.stringify(result.user));
      router.replace(role === 'TEACHER' ? '/teacher' : role === 'CREATOR' ? '/creator' : '/student');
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
      callbackUrl.searchParams.set('intent', 'register');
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

  const roleDisplay = role.charAt(0) + role.slice(1).toLowerCase();

  return (
    <AuthShell activePage="register">
      <div className="grid w-full items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
        {/* Left Hero Column matching reference */}
        <section className="hidden flex-col items-start justify-center px-2 lg:flex">
          <div className="relative inline-flex items-center">
            <span className="rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6c47ff] px-4 py-1.5 text-xs font-bold text-white shadow-sm shadow-[#6c47ff]/25">
              Join Our Community
            </span>
            <svg viewBox="0 0 28 24" className="-mt-5 ml-1.5 h-6 w-7 text-[#28213b]" fill="none" aria-hidden="true">
              <path d="M4 18L10 6M11 20L21 11M14 23L25 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>

          <h1 className="mt-5 text-[2.85rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1e1b2e]">
            Create Your
            <span className="block text-[#6c47ff]">Account</span>
          </h1>

          <p className="mt-4 max-w-md text-base leading-7 text-[#554e6b]">
            Get access to study materials, AI tools and more!
          </p>

          <ul className="mt-6 space-y-3.5">
            {FEATURES.map(({ label, icon: Icon }) => (
              <li key={label} className="flex items-center gap-3.5 text-[15px] font-bold text-[#28213b]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ede8ff] text-[#6c47ff] shadow-sm">
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </li>
            ))}
          </ul>

          <div className="mt-7 w-full max-w-[270px]">
            <RegisterBooksIllustration />
          </div>
        </section>

        {/* Right Register Card matching reference */}
        <section className="mx-auto w-full max-w-[470px] rounded-[2rem] border border-white/90 bg-white/95 p-6 shadow-[0_24px_65px_-20px_rgba(108,71,255,0.24)] backdrop-blur-xl sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#efeafd] text-[#6c47ff]">
              <UserPlus className="h-7 w-7" />
              <svg viewBox="0 0 28 24" className="absolute -right-6 -top-1 h-6 w-7 text-[#28213b]" fill="none" aria-hidden="true">
                <path d="M4 18L10 6M11 20L21 11M14 23L25 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
            <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-[#1e1b2e]">Register</h2>
            <p className="mt-1 text-xs font-medium text-[#79718d]">Fill in your details to get started</p>
          </div>

          {errorMsg && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleRegister} className="mt-5 space-y-3">
            {/* Role Picker */}
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#f4f0ff] p-1">
              {[
                { value: 'STUDENT' as const, label: 'Student', icon: GraduationCap },
                { value: 'TEACHER' as const, label: 'Teacher', icon: BookOpen },
                { value: 'CREATOR' as const, label: 'Creator', icon: Upload },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRole(item.value)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                    role === item.value
                      ? 'bg-[#6c47ff] text-white shadow-sm'
                      : 'text-[#5e349e] hover:bg-white/75'
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="register-full-name" className="sr-only">Full Name</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <input
                  id="register-full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  required
                  maxLength={101}
                  className="w-full rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-2.5 pl-10 pr-3 text-sm text-[#1e1b2e] placeholder:text-[#8b83a3] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="register-email" className="sr-only">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  className="w-full rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-2.5 pl-10 pr-3 text-sm text-[#1e1b2e] placeholder:text-[#8b83a3] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="register-password" className="sr-only">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 8 characters)"
                  required
                  minLength={8}
                  maxLength={72}
                  className="w-full rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-2.5 pl-10 pr-10 text-sm text-[#1e1b2e] placeholder:text-[#8b83a3] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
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

            <div>
              <label htmlFor="register-confirm-password" className="sr-only">Confirm Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  required
                  minLength={8}
                  maxLength={72}
                  className="w-full rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-2.5 pl-10 pr-10 text-sm text-[#1e1b2e] placeholder:text-[#8b83a3] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b83a3] transition hover:text-[#6c47ff]"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="register-department" className="sr-only">Select Department</label>
              <div className="relative">
                <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
                <select
                  id="register-department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#e3dbf7] bg-[#fcfbff] py-2.5 pl-10 pr-9 text-sm text-[#1e1b2e] outline-none transition focus:border-[#6c47ff] focus:bg-white focus:ring-4 focus:ring-[#efeafd]"
                >
                  <option value="">Select Department</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b6480]" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7b52ff] to-[#6338e8] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#6c47ff]/25 transition hover:opacity-95 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Creating Account...' : role === 'STUDENT' ? 'Create Account' : `Create ${roleDisplay} Account`}
            </button>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#eee7ff]" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-3 font-bold uppercase tracking-wider text-[#9e96b8]">OR</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#e3dbf7] bg-white py-2.5 text-sm font-bold text-[#28213b] transition hover:bg-[#faf8ff] disabled:opacity-50"
          >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            Continue with Google ({roleDisplay})
          </button>

          <p className="mt-4 text-center text-xs font-medium text-[#6b6480]">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-[#6c47ff] hover:underline">
              Login
            </Link>
          </p>
        </section>
      </div>
    </AuthShell>
  );
}
