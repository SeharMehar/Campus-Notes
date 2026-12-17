interface ModuleIllustrationProps {
  title: string;
  courseTitle?: string;
}

export default function ModuleIllustration({
  title,
  courseTitle,
}: ModuleIllustrationProps) {
  return (
    <figure
      aria-label={`Illustration for ${title}`}
      className="overflow-hidden rounded-2xl border border-[#e3d7fb] bg-gradient-to-br from-[#f3eeff] via-white to-[#f6f4ff]"
    >
      <div className="grid min-h-40 items-center gap-6 px-6 py-7 md:grid-cols-[1fr_180px]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7042b8]">
            Visual guide
          </p>
          <p className="mt-2 text-xl font-extrabold text-[#28213b]">{title}</p>
          {courseTitle && (
            <p className="mt-1 text-sm text-[#605873]">{courseTitle}</p>
          )}
        </div>
        <svg
          viewBox="0 0 180 140"
          role="img"
          aria-label="Learning diagram"
          className="mx-auto h-32 w-40"
        >
          <rect x="18" y="24" width="144" height="92" rx="18" fill="#f7f4ff" stroke="#7042b8" strokeWidth="3" />
          <circle cx="90" cy="70" r="28" fill="#7042b8" />
          <circle cx="90" cy="70" r="10" fill="#fff" />
          <path d="M90 42V20M90 98v22M62 70H40M118 70h22" stroke="#a17be9" strokeWidth="4" strokeLinecap="round" />
          <circle cx="90" cy="20" r="6" fill="#c3a9ff" />
          <circle cx="90" cy="120" r="6" fill="#c3a9ff" />
          <circle cx="40" cy="70" r="6" fill="#c3a9ff" />
          <circle cx="140" cy="70" r="6" fill="#c3a9ff" />
        </svg>
      </div>
    </figure>
  );
}
