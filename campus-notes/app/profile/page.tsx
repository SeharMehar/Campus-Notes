'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bell, Camera, CheckCircle2, Settings, ShieldCheck, UserRound } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import WorkspaceSidebar from '@/components/WorkspaceSidebar';

type PortalRole = 'student' | 'teacher' | 'creator' | 'admin';

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="lavender-shell min-h-screen" />}>
      <ProfileContent />
    </Suspense>
  );
}

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab');

  const [tab, setTab] = useState<'profile' | 'settings' | 'notifications'>(
    initialTab === 'settings' || initialTab === 'notifications' ? initialTab : 'profile',
  );
  const [role, setRole] = useState<PortalRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Software Engineering');
  const [semester, setSemester] = useState('4th Semester');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [quizReminders, setQuizReminders] = useState(true);
  const [savedNotice, setSavedNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Profile & Settings | CampusNotes';
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (!res.ok || !data.user) return;
        if (!active) return;

        const roleMap: Record<string, PortalRole> = {
          STUDENT: 'student',
          TEACHER: 'teacher',
          CREATOR: 'creator',
          ADMIN: 'admin',
        };
        setRole(roleMap[String(data.user.role || 'STUDENT')] || 'student');
        setName(data.user.name || 'Campus User');
        setEmail(data.user.email || '');

        try {
          const prefs = JSON.parse(localStorage.getItem('campusnotes_profile_prefs') || '{}') as {
            department?: string;
            semester?: string;
            avatarUrl?: string;
            emailAlerts?: boolean;
            quizReminders?: boolean;
          };
          if (prefs.department) setDepartment(prefs.department);
          if (prefs.semester) setSemester(prefs.semester);
          if (prefs.avatarUrl) setAvatarUrl(prefs.avatarUrl);
          if (typeof prefs.emailAlerts === 'boolean') setEmailAlerts(prefs.emailAlerts);
          if (typeof prefs.quizReminders === 'boolean') setQuizReminders(prefs.quizReminders);
        } catch {}
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router]);

  const persistPrefs = (nextAvatar?: string) => {
    try {
      localStorage.setItem(
        'campusnotes_profile_prefs',
        JSON.stringify({
          department,
          semester,
          avatarUrl: nextAvatar ?? avatarUrl,
          emailAlerts,
          quizReminders,
        }),
      );
      const raw = localStorage.getItem('user');
      if (raw) {
        const parsed = JSON.parse(raw);
        localStorage.setItem('user', JSON.stringify({ ...parsed, name }));
      }
    } catch {}
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        setAvatarUrl(dataUrl);
        persistPrefs(dataUrl);
        setSavedNotice('Profile photo updated.');
        window.setTimeout(() => setSavedNotice(''), 3000);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    persistPrefs();
    setSavedNotice('Profile updated successfully.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  const initials = (name || 'CN')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="lavender-shell flex min-h-screen flex-col font-sans text-[#28213b]">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <WorkspaceSidebar role={role} active="Profile" userName={name} />

        <div className="min-w-0">
          <section className="rounded-[2rem] border border-[#dfd2fa] bg-white/95 p-6 shadow-[0_14px_38px_-20px_rgba(112,66,184,0.18)] sm:p-9">
            <div className="mb-7 flex flex-wrap gap-2 border-b border-[#f0ebfa] pb-4">
              {[
                { key: 'profile', label: 'Profile', icon: UserRound },
                { key: 'settings', label: 'Settings', icon: Settings },
                { key: 'notifications', label: 'Notifications', icon: Bell },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key as 'profile' | 'settings' | 'notifications')}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                    tab === key
                      ? 'bg-[#7042b8] text-white shadow-sm'
                      : 'bg-[#f4f0ff] text-[#5e349e] hover:bg-[#eae1ff]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>

            {savedNotice && (
              <p role="status" className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> {savedNotice}
              </p>
            )}

            {loading ? (
              <div className="h-64 animate-pulse rounded-2xl bg-[#f7f4ff]" />
            ) : tab === 'profile' ? (
              <form onSubmit={handleSave} className="grid items-start gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
                <div className="flex flex-col items-center rounded-3xl border border-[#e8e0f7] bg-gradient-to-b from-[#f5f0ff] to-[#faf8ff] p-6 text-center">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={name} className="h-28 w-28 rounded-full object-cover shadow-lg ring-4 ring-white" />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#5e349e] text-3xl font-extrabold text-white shadow-lg shadow-violet-200">
                      {initials}
                    </div>
                  )}
                  <p className="mt-4 text-sm font-extrabold text-[#28213b]">{name}</p>
                  <p className="text-xs font-semibold capitalize text-[#7042b8]">{role}</p>
                  <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95">
                    <Camera className="h-3.5 w-3.5" /> Change Photo
                    <input type="file" accept="image/*" className="sr-only" onChange={handlePhotoChange} />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="prof-name" className="mb-1.5 block text-xs font-bold text-[#48415c]">Name</label>
                    <input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-4 py-3 text-sm font-medium text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                  </div>
                  <div>
                    <label htmlFor="prof-email" className="mb-1.5 block text-xs font-bold text-[#48415c]">Email</label>
                    <input id="prof-email" value={email} readOnly className="w-full cursor-not-allowed rounded-xl border border-[#e8e0f7] bg-[#f4f0ff] px-4 py-3 text-sm font-medium text-[#605873]" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-dept" className="mb-1.5 block text-xs font-bold text-[#48415c]">Department</label>
                      <input id="prof-dept" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-4 py-3 text-sm font-medium text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                    </div>
                    <div>
                      <label htmlFor="prof-sem" className="mb-1.5 block text-xs font-bold text-[#48415c]">Semester</label>
                      <input id="prof-sem" value={semester} onChange={(e) => setSemester(e.target.value)} className="w-full rounded-xl border border-[#e2d8f8] bg-[#faf8ff] px-4 py-3 text-sm font-medium text-[#28213b] outline-none focus:border-[#7042b8] focus:bg-white focus:ring-4 focus:ring-[#eee7ff]" />
                    </div>
                  </div>
                  <div className="pt-2">
                    <button type="submit" className="rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95">
                      Update Profile
                    </button>
                  </div>
                </div>
              </form>
            ) : tab === 'settings' ? (
              <div className="max-w-xl space-y-5">
                <div className="rounded-2xl border border-[#e8e0f7] bg-[#faf8ff] p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-[#28213b]">
                    <ShieldCheck className="h-4 w-4 text-[#7042b8]" /> Account Security
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#605873]">
                    Your CampusNotes session is protected with secure HTTP-only authentication cookies.
                  </p>
                </div>
                <form onSubmit={handleSave} className="space-y-4">
                  <label className="flex items-center justify-between rounded-2xl border border-[#e8e0f7] p-4">
                    <span>
                      <span className="block text-sm font-bold text-[#28213b]">Study quiz reminders</span>
                      <span className="text-xs text-[#79718d]">Show daily streak &amp; next lesson prompts</span>
                    </span>
                    <input type="checkbox" checked={quizReminders} onChange={(e) => setQuizReminders(e.target.checked)} className="h-4 w-4 accent-[#7042b8]" />
                  </label>
                  <button type="submit" className="rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3 text-sm font-bold text-white shadow-md">
                    Save Settings
                  </button>
                </form>
              </div>
            ) : (
              <div className="max-w-xl space-y-4">
                <label className="flex items-center justify-between rounded-2xl border border-[#e8e0f7] p-4">
                  <span>
                    <span className="block text-sm font-bold text-[#28213b]">Course &amp; Notes Updates</span>
                    <span className="text-xs text-[#79718d]">Receive updates when new study notes are approved</span>
                  </span>
                  <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} className="h-4 w-4 accent-[#7042b8]" />
                </label>
                <button type="button" onClick={handleSave} className="rounded-xl bg-gradient-to-r from-[#7c4dff] to-[#6838b8] px-6 py-3 text-sm font-bold text-white shadow-md">
                  Save Notification Preferences
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
