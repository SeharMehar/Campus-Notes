import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="CampusNotes home">
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm sm:h-11 sm:w-11 ${
          light
            ? 'bg-white/15 text-white ring-1 ring-white/25'
            : 'bg-gradient-to-br from-[#8b5cf6] to-[#5e349e] text-white shadow-violet-300/60'
        }`}
      >
        <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6" />
      </span>
      <div className="leading-tight">
        <div
          className={`text-[19px] font-extrabold tracking-[-0.04em] sm:text-xl ${
            light ? 'text-white' : 'text-[#2d1f4e]'
          }`}
        >
          Campus<span className={light ? 'text-[#ddd0ff]' : 'text-[#7042b8]'}>Notes</span>
        </div>
        <div
          className={`mt-0.5 text-[8px] font-bold uppercase tracking-[0.17em] ${
            light ? 'text-violet-200/80' : 'text-[#79718d]'
          }`}
        >
          Learn · Share · Grow
        </div>
      </div>
    </Link>
  );
}

export function PartnerLogos({ size = 'md', showDivider = true }: { size?: 'sm' | 'md' | 'lg'; showDivider?: boolean }) {
  const h = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  return (
    <div className="flex items-center gap-2">
      {showDivider && <span className="hidden h-8 w-px bg-[#e6dff5] sm:block" />}
      <span
        className="flex items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e2d8f8]"
        title="Punjab Tianjin University of Technology"
      >
        <img src="/logos/ptut.png" alt="PTUT – Punjab Tianjin University of Technology" className={`${h} rounded-full object-contain`} />
      </span>
      <span
        className="flex items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e2d8f8]"
        title="ASTC"
      >
        <img src="/logos/astc.png" alt="ASTC logo" className={`${h} rounded-full object-contain`} />
      </span>
    </div>
  );
}
