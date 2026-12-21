import type { ReactNode } from 'react';
import Link from 'next/link';
import { Bell, LayoutDashboard } from 'lucide-react';
import { Brand, PartnerLogos } from './Brand';
import LogoutButton from './LogoutButton';

export default function SiteHeader({
  children,
  center,
  showDashboardLink = true,
  showLogoutButton = true,
  showNavLinks = false,
  activeNav,
}: {
  children?: ReactNode;
  center?: ReactNode;
  showDashboardLink?: boolean;
  showLogoutButton?: boolean;
  showNavLinks?: boolean;
  activeNav?: 'Home' | 'About' | 'Explore Notes' | 'Courses' | 'Contact';
}) {
  const navItems = [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Explore Notes', href: '/notes' },
    { label: 'Courses', href: '/#catalogue' },
    { label: 'Contact', href: '/about#contact' },
  ] as const;

  return (
    <header className="site-header sticky top-0 z-40 border-b border-[#e8e0f7] bg-white/90 text-[#28213b] shadow-[0_4px_24px_-12px_rgba(112,66,184,0.14)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Brand />

        {center ? (
          <div className="hidden flex-1 justify-center px-5 md:flex">{center}</div>
        ) : showNavLinks ? (
          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = activeNav === item.label;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-[#f1ebff] text-[#7042b8]'
                      : 'text-[#5b5370] hover:bg-[#f6f2ff] hover:text-[#7042b8]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="flex items-center gap-2 sm:gap-2.5">
          {showDashboardLink && (
            <Link
              href="/student"
              className="hidden items-center gap-1.5 rounded-full bg-[#f4f0ff] px-3.5 py-2 text-xs font-bold text-[#5e349e] transition hover:bg-[#eae1ff] md:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Dashboard
            </Link>
          )}
          {children}
          {showDashboardLink && (
            <Link
              href="/profile?tab=notifications"
              aria-label="Notifications"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#e8e0f7] bg-[#faf8ff] text-[#5e349e] transition hover:bg-[#efe8ff] sm:inline-flex"
            >
              <Bell className="h-4 w-4" />
            </Link>
          )}
          {showLogoutButton && <LogoutButton />}
          <div className="shrink-0">
            <PartnerLogos size="sm" showDivider={false} />
          </div>
        </div>
      </div>
    </header>
  );
}
