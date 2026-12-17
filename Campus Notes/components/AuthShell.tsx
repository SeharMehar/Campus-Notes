import type { ReactNode } from 'react';
import Link from 'next/link';
import { BookOpen, GraduationCap, Home, Info, ShoppingCart } from 'lucide-react';

export function AuthShell({
  activePage,
  children,
}: {
  activePage: 'login' | 'register';
  children: ReactNode;
}) {
  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Courses', href: '/#catalogue', icon: BookOpen },
    { label: 'Marketplace', href: '/notes', icon: ShoppingCart },
    { label: 'About', href: '/about', icon: Info },
  ];

  return (
    <div
      className="relative flex min-h-screen flex-col overflow-x-hidden font-sans text-[#1e1b2e]"
      style={{
        background:
          'radial-gradient(48rem 32rem at 8% 12%, rgba(208, 190, 255, 0.55), transparent 65%), radial-gradient(42rem 30rem at 94% 14%, rgba(226, 208, 255, 0.55), transparent 65%), radial-gradient(36rem 24rem at 50% 96%, rgba(196, 178, 255, 0.45), transparent 70%), linear-gradient(135deg, #f3eeff 0%, #f7f4ff 48%, #ede6ff 100%)',
      }}
    >
      {/* Subtle floating organic background shapes */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 top-28 h-72 w-72 rounded-full bg-[#dcd0ff]/40 blur-3xl" />
        <div className="absolute -right-24 bottom-16 h-80 w-80 rounded-full bg-[#cbb8ff]/35 blur-3xl" />
        <div className="dot-grid absolute inset-0 opacity-35" />
      </div>

      {/* Top Glassmorphic Pill Navbar matching reference */}
      <header className="sticky top-0 z-40 border-b border-[#e9e1fc] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="CampusNotes home">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8356ff] to-[#6338e8] text-white shadow-sm shadow-violet-300/60">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#1e1b2e]">
              Campus<span className="text-[#6c47ff]">Notes</span>
            </span>
          </Link>

          <nav aria-label="Auth navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#48415c] transition hover:bg-[#f2ecff] hover:text-[#6c47ff]"
              >
                <item.icon className="h-3.5 w-3.5 text-[#6c47ff]" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                activePage === 'login'
                  ? 'bg-gradient-to-r from-[#7b52ff] to-[#6338e8] text-white shadow-md shadow-[#6c47ff]/25'
                  : 'border border-[#dfd5fa] bg-white text-[#5e349e] hover:bg-[#f4f0ff]'
              }`}
            >
              Login
            </Link>
            <Link
              href="/register"
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                activePage === 'register'
                  ? 'bg-gradient-to-r from-[#7b52ff] to-[#6338e8] text-white shadow-md shadow-[#6c47ff]/25'
                  : 'border border-[#dfd5fa] bg-white text-[#5e349e] hover:bg-[#f4f0ff]'
              }`}
            >
              Register
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[1160px] flex-1 items-center px-4 py-8 sm:px-8 lg:py-12">
        {children}
      </main>
    </div>
  );
}
