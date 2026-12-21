export function HeroCampusIllustration() {
  return (
    <svg viewBox="0 0 520 400" className="h-auto w-full drop-shadow-[0_24px_45px_rgba(112,66,184,0.18)]" role="img" aria-label="CampusNotes academic laptop and graduation cap illustration">
      <defs>
        <linearGradient id="heroCardBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#efe8ff" />
          <stop offset="60%" stopColor="#f9f2ff" />
          <stop offset="100%" stopColor="#e5ecff" />
        </linearGradient>
        <linearGradient id="laptopBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#352557" />
          <stop offset="100%" stopColor="#23183d" />
        </linearGradient>
        <linearGradient id="purpleGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5e349e" />
        </linearGradient>
      </defs>

      <rect x="20" y="20" width="480" height="360" rx="34" fill="url(#heroCardBg)" stroke="#ffffff" strokeWidth="4" />
      <circle cx="430" cy="86" r="54" fill="#d9cbff" opacity="0.45" />
      <circle cx="96" cy="306" r="46" fill="#fbcfe8" opacity="0.42" />

      {/* Campus building silhouette */}
      <g opacity="0.82">
        <rect x="292" y="96" width="166" height="148" rx="12" fill="#ffffff" stroke="#e2d8f8" strokeWidth="2" />
        <rect x="308" y="114" width="24" height="32" rx="4" fill="#e9e1ff" />
        <rect x="342" y="114" width="24" height="32" rx="4" fill="#e9e1ff" />
        <rect x="376" y="114" width="24" height="32" rx="4" fill="#e9e1ff" />
        <rect x="410" y="114" width="24" height="32" rx="4" fill="#e9e1ff" />
        <rect x="308" y="160" width="24" height="32" rx="4" fill="#d9cbff" />
        <rect x="342" y="160" width="24" height="32" rx="4" fill="#d9cbff" />
        <rect x="376" y="160" width="24" height="32" rx="4" fill="#d9cbff" />
        <rect x="410" y="160" width="24" height="32" rx="4" fill="#d9cbff" />
        <path d="M284 98L375 58L466 98Z" fill="#c4b5fd" />
        <circle cx="452" cy="240" r="24" fill="#bbf7d0" />
        <circle cx="430" cy="246" r="18" fill="#86efac" />
      </g>

      {/* Stacked Books */}
      <g transform="translate(52, 204)">
        <rect x="0" y="80" width="132" height="24" rx="7" fill="#7042b8" />
        <rect x="10" y="85" width="108" height="14" rx="4" fill="#ffffff" opacity="0.88" />
        <rect x="6" y="54" width="124" height="24" rx="7" fill="#3b82f6" />
        <rect x="16" y="59" width="102" height="14" rx="4" fill="#ffffff" opacity="0.9" />
        <rect x="12" y="28" width="114" height="24" rx="7" fill="#ec4899" />
        <rect x="22" y="33" width="92" height="14" rx="4" fill="#ffffff" opacity="0.9" />
      </g>

      {/* Laptop */}
      <g transform="translate(154, 146)">
        <rect x="18" y="0" width="256" height="162" rx="16" fill="url(#laptopBody)" />
        <rect x="28" y="10" width="236" height="142" rx="10" fill="#ffffff" />
        {/* Screen UI */}
        <rect x="28" y="10" width="236" height="26" rx="10" fill="#f3eeff" />
        <circle cx="44" cy="23" r="4.5" fill="#8b5cf6" />
        <text x="56" y="27" fontSize="11" fontWeight="800" fill="#4b287f">CampusNotes</text>
        <rect x="44" y="48" width="94" height="58" rx="10" fill="#f6f2ff" stroke="#dfd3fc" strokeWidth="1.5" />
        <rect x="54" y="59" width="44" height="7" rx="3.5" fill="#8b5cf6" />
        <rect x="54" y="73" width="70" height="6" rx="3" fill="#c4b5fd" />
        <rect x="54" y="85" width="56" height="6" rx="3" fill="#ddd6fe" />
        <rect x="148" y="48" width="98" height="26" rx="8" fill="#eef2ff" />
        <rect x="148" y="80" width="98" height="26" rx="8" fill="#fdf2f8" />
        <rect x="44" y="116" width="202" height="22" rx="11" fill="url(#purpleGrad)" />
        <text x="145" y="131" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">Explore Notes &amp; AI Assistant</text>
        {/* Keyboard Base */}
        <path d="M0 162H292L308 180C310 183 308 188 302 188H-10C-16 188 -18 183 -16 180L0 162Z" fill="#d8cef2" />
        <rect x="116" y="168" width="60" height="6" rx="3" fill="#a998d6" />
      </g>

      {/* Graduation Cap */}
      <g transform="translate(226, 62)">
        <path d="M74 0L148 30L74 60L0 30L74 0Z" fill="#352557" />
        <path d="M26 40V68C26 78 48 88 74 88C100 88 122 78 122 68V40L74 60L26 40Z" fill="#5e349e" />
        <path d="M134 36V76" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
        <circle cx="134" cy="80" r="6" fill="#fbbf24" />
      </g>

      {/* Floating Sparkles */}
      <path d="M72 90L77 102L89 107L77 112L72 124L67 112L55 107L67 102Z" fill="#a78bfa" />
      <circle cx="448" cy="316" r="8" fill="#c4b5fd" />
      <circle cx="468" cy="296" r="5" fill="#f472b6" opacity="0.65" />
    </svg>
  );
}

export function AuthStudyIllustration() {
  return (
    <svg viewBox="0 0 320 240" className="mx-auto h-auto w-full max-w-[270px]" role="img" aria-label="Student studying on laptop">
      <ellipse cx="160" cy="212" rx="120" ry="16" fill="#ddd2fa" opacity="0.7" />
      <circle cx="160" cy="112" r="86" fill="#ffffff" opacity="0.6" />
      {/* Books */}
      <rect x="44" y="170" width="76" height="16" rx="5" fill="#7042b8" />
      <rect x="52" y="154" width="66" height="16" rx="5" fill="#a78bfa" />
      {/* Student */}
      <circle cx="164" cy="74" r="24" fill="#fde2d8" />
      <path d="M138 74C138 54 152 44 166 44C182 44 192 56 192 76C184 66 174 62 162 62C152 62 144 67 138 74Z" fill="#2d1f4e" />
      <path d="M126 154C126 122 142 104 164 104C186 104 202 122 202 154H126Z" fill="#8b5cf6" />
      {/* Laptop */}
      <rect x="122" y="138" width="92" height="54" rx="8" fill="#352557" />
      <rect x="128" y="144" width="80" height="42" rx="4" fill="#f3eeff" />
      <circle cx="168" cy="165" r="8" fill="#7042b8" opacity="0.3" />
      <rect x="108" y="192" width="120" height="10" rx="5" fill="#c4b5fd" />
    </svg>
  );
}

export function WelcomeBannerIllustration() {
  return (
    <svg viewBox="0 0 220 140" className="h-28 w-auto shrink-0 sm:h-32" role="img" aria-label="Study workspace illustration">
      <circle cx="118" cy="70" r="58" fill="#ffffff" opacity="0.55" />
      <rect x="26" y="96" width="60" height="14" rx="4" fill="#7042b8" />
      <rect x="32" y="82" width="52" height="14" rx="4" fill="#ec4899" opacity="0.85" />
      <rect x="86" y="40" width="96" height="62" rx="10" fill="#2d1f4e" />
      <rect x="92" y="46" width="84" height="50" rx="6" fill="#ffffff" />
      <rect x="100" y="54" width="46" height="8" rx="4" fill="#8b5cf6" />
      <rect x="100" y="68" width="68" height="6" rx="3" fill="#ddd6fe" />
      <rect x="100" y="80" width="52" height="6" rx="3" fill="#e9d5ff" />
      <rect x="74" y="102" width="120" height="9" rx="4.5" fill="#c4b5fd" />
      <path d="M174 20L196 29L174 38L152 29L174 20Z" fill="#5e349e" />
    </svg>
  );
}

export function AiRobotMascot({ className = 'h-44 w-44' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 220" className={className} role="img" aria-label="CampusNotes AI Assistant Mascot">
      <defs>
        <linearGradient id="robotBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ede6ff" />
        </linearGradient>
        <linearGradient id="robotScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b2369" />
          <stop offset="100%" stopColor="#21143d" />
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="196" rx="56" ry="10" fill="#d9cbff" opacity="0.6" />
      {/* Antenna */}
      <line x1="110" y1="38" x2="110" y2="20" stroke="#7042b8" strokeWidth="6" strokeLinecap="round" />
      <circle cx="110" cy="16" r="8" fill="#8b5cf6" />
      {/* Ears */}
      <rect x="34" y="72" width="16" height="36" rx="8" fill="#8b5cf6" />
      <rect x="170" y="72" width="16" height="36" rx="8" fill="#8b5cf6" />
      {/* Head */}
      <rect x="46" y="38" width="128" height="90" rx="34" fill="url(#robotBody)" stroke="#d5c6fb" strokeWidth="3" />
      <rect x="62" y="54" width="96" height="58" rx="20" fill="url(#robotScreen)" />
      {/* Eyes */}
      <circle cx="88" cy="82" r="9" fill="#a78bfa" />
      <circle cx="85" cy="79" r="3" fill="#ffffff" />
      <circle cx="132" cy="82" r="9" fill="#a78bfa" />
      <circle cx="129" cy="79" r="3" fill="#ffffff" />
      <path d="M98 98C104 104 116 104 122 98" stroke="#c4b5fd" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* Body */}
      <rect x="64" y="132" width="92" height="52" rx="24" fill="url(#robotBody)" stroke="#d5c6fb" strokeWidth="3" />
      <circle cx="110" cy="158" r="12" fill="#ede9fe" />
      <path d="M110 149L112.5 155.5L119 158L112.5 160.5L110 167L107.5 160.5L101 158L107.5 155.5Z" fill="#7042b8" />
      {/* Arms */}
      <rect x="36" y="138" width="22" height="36" rx="11" fill="#dcd0fc" />
      <rect x="162" y="138" width="22" height="36" rx="11" fill="#dcd0fc" />
    </svg>
  );
}

export function QuizChecklistIllustration() {
  return (
    <svg viewBox="0 0 180 200" className="mx-auto h-40 w-36" role="img" aria-label="Quiz checklist illustration">
      <rect x="26" y="22" width="128" height="160" rx="20" fill="#ffffff" stroke="#dcd0fc" strokeWidth="3" />
      <rect x="62" y="10" width="56" height="22" rx="8" fill="#7042b8" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(44, ${54 + i * 38})`}>
          <rect x="0" y="0" width="22" height="22" rx="6" fill="#ede9fe" />
          <path d="M5 11L9 15L17 6" stroke="#7042b8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="32" y="6" width="60" height="8" rx="4" fill="#d9cbff" />
        </g>
      ))}
    </svg>
  );
}

export function AiChipIllustration() {
  return (
    <svg viewBox="0 0 140 140" className="mx-auto h-28 w-28" role="img" aria-label="AI Summary processor icon">
      <rect x="28" y="28" width="84" height="84" rx="20" fill="#efe8ff" stroke="#8b5cf6" strokeWidth="3" />
      <rect x="44" y="44" width="52" height="52" rx="12" fill="#7042b8" />
      <text x="70" y="77" textAnchor="middle" fontSize="22" fontWeight="900" fill="#ffffff">AI</text>
      {[44, 70, 96].map((p) => (
        <g key={p}>
          <line x1={p} y1="12" x2={p} y2="28" stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
          <line x1={p} y1="112" x2={p} y2="128" stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
          <line x1="12" y1={p} x2="28" y2={p} stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
          <line x1="112" y1={p} x2="128" y2={p} stroke="#8b5cf6" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

export function NotePreviewThumb({ subject }: { subject?: string }) {
  return (
    <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#f3eeff] via-[#faf8ff] to-[#e9e1ff] p-4">
      <div className="grid w-full max-w-[190px] grid-cols-2 gap-2">
        <div className="rounded-lg border border-[#dfd4f7] bg-white p-2.5 shadow-sm">
          <div className="h-1.5 w-10 rounded-full bg-[#7042b8]" />
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#e6dff5]" />
          <div className="mt-1 h-1.5 w-4/5 rounded-full bg-[#e6dff5]" />
          <div className="mt-1 h-1.5 w-3/5 rounded-full bg-[#ede8f8]" />
        </div>
        <div className="rounded-lg border border-[#dfd4f7] bg-white p-2.5 shadow-sm">
          <div className="h-1.5 w-8 rounded-full bg-[#a78bfa]" />
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#e6dff5]" />
          <div className="mt-1 h-1.5 w-3/4 rounded-full bg-[#e6dff5]" />
          <div className="mt-1 h-1.5 w-5/6 rounded-full bg-[#ede8f8]" />
        </div>
      </div>
      {subject && (
        <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#5e349e] shadow-sm">
          {subject}
        </span>
      )}
    </div>
  );
}

export function RegisterBooksIllustration() {
  return (
    <svg viewBox="0 0 280 200" className="h-auto w-full max-w-[260px]" role="img" aria-label="Stacked study books with graduation cap illustration">
      <defs>
        <linearGradient id="regBookTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c53ff" />
          <stop offset="100%" stopColor="#5b34c9" />
        </linearGradient>
        <linearGradient id="regBookMid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9d84ff" />
          <stop offset="100%" stopColor="#7b5cf0" />
        </linearGradient>
        <linearGradient id="regCapTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3c2b63" />
          <stop offset="100%" stopColor="#241840" />
        </linearGradient>
      </defs>
      <ellipse cx="148" cy="176" rx="108" ry="14" fill="#d5c6fb" opacity="0.55" />

      {/* Leafy accent */}
      <path d="M58 164C40 144 36 116 48 92C68 106 78 134 68 164Z" fill="#52b788" />
      <path d="M58 164C54 140 53 118 48 92" stroke="#2d6a4f" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M40 164C28 148 26 128 34 114C48 124 54 144 48 164Z" fill="#74c69d" opacity="0.9" />

      {/* Bottom Book */}
      <rect x="64" y="138" width="164" height="32" rx="8" fill="#5b34c9" />
      <rect x="74" y="144" width="144" height="20" rx="5" fill="#f7f4ff" />
      <rect x="64" y="138" width="16" height="32" rx="6" fill="#4625a3" />

      {/* Middle Book */}
      <rect x="72" y="106" width="152" height="32" rx="8" fill="url(#regBookMid)" />
      <rect x="82" y="112" width="132" height="20" rx="5" fill="#ffffff" />
      <rect x="72" y="106" width="16" height="32" rx="6" fill="#6d47e3" />

      {/* Top Book */}
      <rect x="66" y="76" width="146" height="30" rx="8" fill="url(#regBookTop)" />
      <rect x="76" y="82" width="126" height="18" rx="5" fill="#f4f0ff" />
      <rect x="66" y="76" width="16" height="30" rx="6" fill="#4b28a8" />

      {/* Graduation Cap */}
      <g transform="translate(86, 18)">
        <path d="M62 0L124 24L62 48L0 24L62 0Z" fill="url(#regCapTop)" />
        <path d="M24 34V54C24 62 41 69 62 69C83 69 100 62 100 54V34L62 48L24 34Z" fill="#4b2f80" />
        <path d="M22 26L14 54" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="14" cy="57" r="4.5" fill="#fbbf24" />
        <ellipse cx="62" cy="24" rx="5" ry="3" fill="#8b5cf6" />
      </g>

      {/* Sparkle rays */}
      <g stroke="#2d1f4e" strokeWidth="2.5" strokeLinecap="round" opacity="0.75">
        <line x1="226" y1="62" x2="236" y2="52" />
        <line x1="232" y1="74" x2="246" y2="72" />
        <line x1="226" y1="86" x2="238" y2="92" />
      </g>
    </svg>
  );
}

export function LoginLaptopIllustration() {
  return (
    <svg viewBox="0 0 300 190" className="h-auto w-full max-w-[270px]" role="img" aria-label="Laptop with graduation cap and study books illustration">
      <defs>
        <linearGradient id="logLaptopFrame" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3c2b63" />
          <stop offset="100%" stopColor="#241840" />
        </linearGradient>
        <linearGradient id="logScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5f1ff" />
          <stop offset="100%" stopColor="#e8dfff" />
        </linearGradient>
      </defs>
      <ellipse cx="152" cy="170" rx="126" ry="13" fill="#d5c6fb" opacity="0.55" />

      {/* Small stacked books on left */}
      <g transform="translate(18, 122)">
        <rect x="0" y="22" width="66" height="16" rx="4" fill="#6c47ff" />
        <rect x="6" y="25" width="52" height="10" rx="2.5" fill="#f7f4ff" />
        <rect x="4" y="6" width="60" height="16" rx="4" fill="#9d84ff" />
        <rect x="10" y="9" width="46" height="10" rx="2.5" fill="#ffffff" />
      </g>

      {/* Laptop */}
      <g transform="translate(76, 48)">
        <rect x="16" y="0" width="144" height="96" rx="10" fill="url(#logLaptopFrame)" />
        <rect x="23" y="7" width="130" height="82" rx="6" fill="url(#logScreen)" />
        {/* Graduation cap inside screen */}
        <g transform="translate(56, 26)">
          <path d="M32 0L64 13L32 26L0 13L32 0Z" fill="#6c47ff" />
          <path d="M12 18V30C12 35 21 39 32 39C43 39 52 35 52 30V18L32 26L12 18Z" fill="#5030cc" />
          <path d="M56 15V33" stroke="#6c47ff" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="56" cy="35" r="3" fill="#8b5cf6" />
        </g>
        {/* Keyboard base */}
        <path d="M4 96H172L184 114C185 117 183 120 178 120H-2C-7 120 -9 117 -8 114L4 96Z" fill="#9d84ff" />
        <rect x="54" y="102" width="68" height="7" rx="3.5" fill="#dfd5ff" />
      </g>

      {/* Potted Plant on right */}
      <g transform="translate(232, 74)">
        <path d="M22 52C12 38 10 18 18 4C28 14 32 32 24 52Z" fill="#52b788" />
        <path d="M28 52C36 36 44 22 46 10C34 14 26 30 26 52Z" fill="#74c69d" />
        <path d="M18 52C8 46 2 34 4 22C14 26 20 38 20 52Z" fill="#40916c" />
        <path d="M10 52H40L36 86H14L10 52Z" fill="#a88bfa" />
        <rect x="8" y="48" width="34" height="7" rx="3.5" fill="#8c6ef2" />
      </g>

      {/* Sparkle rays */}
      <g stroke="#2d1f4e" strokeWidth="2.5" strokeLinecap="round" opacity="0.75">
        <line x1="36" y1="74" x2="26" y2="62" />
        <line x1="28" y1="84" x2="14" y2="80" />
        <line x1="28" y1="96" x2="18" y2="104" />
      </g>
    </svg>
  );
}
