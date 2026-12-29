/** Mark: a roof tile seen through a thermal camera, with one cool planted cell. */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" rx="2" fill="#f0822f" />
      <rect x="13" y="1" width="10" height="10" rx="2" fill="#ffc457" />
      <rect x="1" y="13" width="10" height="10" rx="2" fill="#d1434a" />
      <rect x="13" y="13" width="10" height="10" rx="2" fill="#1f3170" />
      <path d="M15.5 20.5c0-3.6 2.4-5.5 6-5.5 0 3.6-2.4 5.5-6 5.5Z" fill="#7fd1e8" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-[1.05rem] font-semibold tracking-tight">
      <LogoMark />
      HeatWise
    </span>
  );
}
