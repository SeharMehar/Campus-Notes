'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import {
  AlertCircle,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  FileText,
  FolderKanban,
  GraduationCap,
  Heart,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Pencil,
  PlusSquare,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
  UserCheck,
  UserRound,
  UsersRound,
  XCircle,
} from 'lucide-react';

type WorkspaceRole = 'student' | 'teacher' | 'creator' | 'admin';

const navigation = {
  student: [
    { label: 'Dashboard', href: '/student', icon: LayoutDashboard },
    { label: 'My Courses', href: '/student#courses', icon: BookOpen },
    { label: 'Explore Notes', href: '/notes', icon: Store },
    { label: 'My Library', href: '/progress', icon: FileText },
    { label: 'AI Assistant', href: '/assistant', icon: Bot },
    { label: 'AI Summary', href: '/summary', icon: Sparkles },
    { label: 'AI Quiz', href: '/quiz', icon: ClipboardList },
    { label: 'Favorites', href: '/progress#saved', icon: Heart },
    { label: 'Download History', href: '/progress#history', icon: History },
    { label: 'Profile', href: '/profile', icon: UserRound },
  ],
  teacher: [
    { label: 'Dashboard', href: '/teacher?tab=Dashboard', icon: LayoutDashboard },
    { label: 'Add Course', href: '/teacher?tab=Add+Course', icon: PlusSquare },
    { label: 'Manage Courses', href: '/teacher?tab=Manage+Courses', icon: FolderKanban },
    { label: 'Add Notes', href: '/teacher?tab=Add+Notes', icon: Upload },
    { label: 'Update Notes', href: '/teacher/content', icon: Pencil },
    { label: 'Manage Notes', href: '/teacher/content', icon: FileText },
    { label: 'My Students', href: '/teacher?tab=My+Students', icon: UsersRound },
    { label: 'Feedback', href: '/teacher?tab=Feedback', icon: MessageSquare },
    { label: 'Profile', href: '/profile', icon: UserRound },
  ],
  creator: [
    { label: 'Dashboard', href: '/creator?tab=Dashboard', icon: LayoutDashboard },
    { label: 'Upload Notes', href: '/creator?tab=Upload+Notes', icon: Upload },
    { label: 'My Uploaded Notes', href: '/creator?tab=My+Uploaded+Notes', icon: FileText },
    { label: 'Update Notes', href: '/creator?tab=Update+Notes', icon: Pencil },
    { label: 'Published Notes', href: '/creator?filter=approved#my-submissions', icon: CheckCircle2 },
    { label: 'Pending Approval', href: '/creator?filter=pending#my-submissions', icon: Clock3 },
    { label: 'Rejected Notes', href: '/creator?filter=rejected#my-submissions', icon: XCircle },
    { label: 'Download Stats', href: '/creator?tab=Download+Stats', icon: Download },
    { label: 'Feedback', href: '/creator?tab=Feedback', icon: MessageSquare },
    { label: 'Profile', href: '/profile', icon: UserRound },
  ],
  admin: [
    { label: 'Dashboard', href: '/admin?tab=Dashboard', icon: LayoutDashboard },
    { label: 'Manage Students', href: '/admin?tab=Manage+Students', icon: GraduationCap },
    { label: 'Manage Teachers', href: '/admin?tab=Manage+Teachers', icon: BookOpen },
    { label: 'Manage Creators', href: '/admin?tab=Manage+Creators', icon: Upload },
    { label: 'Verify Accounts', href: '/admin?tab=Verify+Accounts', icon: UserCheck },
    { label: 'Manage Departments', href: '/admin?tab=Manage+Departments', icon: Building2 },
    { label: 'Manage Subjects', href: '/admin?tab=Manage+Subjects', icon: FolderKanban },
    { label: 'Manage Courses', href: '/admin?tab=Courses', icon: ClipboardList },
    { label: 'Manage Notes', href: '/admin?tab=Modules', icon: FileText },
    { label: 'Notes Approval', href: '/admin/notes', icon: ShieldCheck },
    { label: 'Reports & Analytics', href: '/admin?tab=Analytics', icon: BarChart3 },
    { label: 'Complaints', href: '/admin?tab=Complaints', icon: AlertCircle },
    { label: 'Notifications', href: '/admin?tab=Notifications', icon: Bell },
    { label: 'Settings', href: '/profile?tab=settings', icon: Settings },
  ],
} satisfies Record<WorkspaceRole, { label: string; href: string; icon: typeof LayoutDashboard }[]>;

const roleTitles: Record<WorkspaceRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  creator: 'Creator',
  admin: 'Admin',
};

const activeAliases: Record<string, string> = {
  Overview: 'Dashboard',
  'My courses': 'My Courses',
  'My progress': 'My Library',
  'Notes marketplace': 'Explore Notes',
  'Assign courses': 'Manage Courses',
  'Student activity': 'My Students',
  'Lessons & quizzes': 'Manage Notes',
  'Upload notes': 'Upload Notes',
  'My submissions': 'My Uploaded Notes',
  'Review notes': 'Notes Approval',
  Analytics: 'Reports & Analytics',
};

export default function WorkspaceSidebar({
  role,
  active,
  userName,
  onSelectItem,
}: {
  role: WorkspaceRole;
  active: string;
  userName?: string;
  onSelectItem?: (label: string) => void;
}) {
  const router = useRouter();
  const [storedName, setStoredName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const prefs = JSON.parse(localStorage.getItem('campusnotes_profile_prefs') || '{}') as { avatarUrl?: string };
        if (prefs.avatarUrl) setAvatarUrl(prefs.avatarUrl);
      } catch {}
      if (userName) return;
      try {
        const raw = localStorage.getItem('user');
        if (raw) {
          const parsed = JSON.parse(raw) as { name?: string; email?: string };
          if (parsed.name) {
            setStoredName(parsed.name);
            return;
          }
          if (parsed.email) {
            setStoredName(parsed.email.split('@')[0]);
          }
        }
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, [userName]);

  const displayName = userName || storedName || (role === 'admin' ? 'Admin' : roleTitles[role]);
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'CN';

  const normalizedActive = activeAliases[active] || active;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { flowType: 'pkce' } },
      );
      await supabase.auth.signOut().catch(() => undefined);
      await fetch('/api/auth/login', { method: 'DELETE' }).catch(() => undefined);
      localStorage.removeItem('user');
      router.replace('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <aside className="h-fit rounded-3xl border border-[#e9e3f5] bg-white p-3.5 shadow-sm lg:sticky lg:top-24">
      <div className="mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#f3eeff] to-[#fbfaff] p-3 lg:flex-col lg:py-4 lg:text-center">
        {avatarUrl ? (
          <img src={avatarUrl} alt={displayName} className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[#c3a9ff] lg:h-16 lg:w-16" />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#5e349e] text-sm font-black text-white shadow-md shadow-violet-200 lg:h-16 lg:w-16 lg:text-lg">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-[#28213b]">{displayName}</p>
          <span className="mt-1 inline-block rounded-full bg-[#f3eeff] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7042b8] ring-1 ring-[#e2d8f8]">
            {roleTitles[role]}
          </span>
        </div>
      </div>

      <nav aria-label={`${role} navigation`} className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:pb-0">
        {navigation[role].map(({ label, href, icon: Icon }) => {
          const isActive = normalizedActive === label;
          const classes = `inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
            isActive
              ? 'bg-[#7042b8] text-white shadow-md shadow-violet-200'
              : 'text-[#5f5871] hover:bg-[#f4f0ff] hover:text-[#5e349e]'
          }`;

          if (onSelectItem && href.includes('?tab=')) {
            return (
              <button
                key={label}
                type="button"
                onClick={() => onSelectItem(label)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left ${classes}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            );
          }

          return (
            <Link key={label} href={href} aria-current={isActive ? 'page' : undefined} className={classes}>
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#6e6485] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 lg:mt-1 lg:border-t lg:border-[#e3d7fb] lg:pt-3"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {loggingOut ? 'Logging out…' : 'Logout'}
        </button>
      </nav>
    </aside>
  );
}
