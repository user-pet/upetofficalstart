// The mark: a lowercase "u" with the accent dot, as in the favicon.
export const LogoMark = ({ size = 24, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <path d="M17 18v14a12 12 0 0 0 24 0V18" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
    <circle cx="48.5" cy="44.5" r="5" className="fill-primary" />
  </svg>
);

// Wordmark: "user.pet" set in the headline face, the dot in the accent colour.
export const Logo = ({ className = "", mark = false }) => (
  <span className={`inline-flex items-baseline gap-2 font-display text-xl font-bold leading-none text-foreground ${className}`} aria-label="user.pet">
    {mark && <LogoMark size={22} className="self-center" />}
    <span aria-hidden="true">
      user<span className="text-primary">.</span>pet
    </span>
  </span>
);
