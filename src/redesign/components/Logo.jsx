// Wordmark: "user.pet" set in the headline face, the dot in the accent colour.
export const Logo = ({ className = "" }) => (
  <span className={`inline-flex items-baseline font-display text-xl font-bold leading-none text-foreground ${className}`} aria-label="user.pet">
    <span aria-hidden="true">user</span>
    <span aria-hidden="true" className="text-primary">.</span>
    <span aria-hidden="true">pet</span>
  </span>
);
