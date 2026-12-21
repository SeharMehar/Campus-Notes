import Link from 'next/link';
import { Brand, PartnerLogos } from './Brand';

export default function SiteFooter() {
  return (
    <footer className="bg-gradient-to-br from-[#34204f] via-[#412667] to-[#4b287f] text-violet-100">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-6 px-6 py-10 md:flex-row">
        <div className="text-center md:text-left">
          <Brand light />
          <p className="mt-3 max-w-sm text-xs leading-5 text-violet-200/80">
            Free notes, AI summaries, AI study assistant, and practice quizzes for PTUT students &amp; teachers.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs font-semibold text-violet-200 md:justify-start">
            <Link href="/" className="hover:text-white">Home</Link>
            <Link href="/about" className="hover:text-white">About</Link>
            <Link href="/notes" className="hover:text-white">Explore Notes</Link>
            <Link href="/assistant" className="hover:text-white">AI Assistant</Link>
            <Link href="/about#contact" className="hover:text-white">Contact</Link>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 md:items-end">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/75">Proudly built at</span>
          <PartnerLogos size="lg" showDivider={false} />
          <span className="text-[11px] text-violet-200/80">Punjab Tianjin University of Technology · ASTC</span>
        </div>
      </div>
      <div className="border-t border-white/10 bg-black/15 py-3 text-center text-[11px] text-violet-200/75">
        CampusNotes © 2026 · Learn · Share · Grow
      </div>
    </footer>
  );
}
