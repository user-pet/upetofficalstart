/*
 * Flat illustrations for the donation setup steps and dashboard. Drawn in
 * site tokens only (accent, surfaces, lines), no gradients or glow.
 */
const A = "var(--upet-accent)";
const INK = "var(--upet-text)";
const MUTED = "var(--upet-text-muted)";
const RAISED = "var(--upet-surface-raised)";
const SUNKEN = "var(--upet-surface-sunken)";
const LINE = "var(--upet-line-strong)";
const BG = "var(--upet-bg)";

const Svg = ({ children, label }) => (
  <svg viewBox="0 0 320 240" role="img" aria-label={label} className="h-auto w-full max-w-[22rem]">
    {children}
  </svg>
);

// A jar of coins with a heart on the label.
export const JarArt = () => (
  <Svg label="A jar with coins and a heart">
    <ellipse cx="160" cy="214" rx="96" ry="10" fill={SUNKEN} />
    <rect x="104" y="44" width="112" height="20" rx="6" fill={LINE} />
    <path d="M96 76c0-7 5-12 12-12h104c7 0 12 5 12 12v118c0 11-9 20-20 20H116c-11 0-20-9-20-20z" fill={RAISED} stroke={LINE} strokeWidth="3" />
    <circle cx="132" cy="186" r="14" fill={A} opacity=".9" />
    <circle cx="164" cy="192" r="14" fill={A} opacity=".7" />
    <circle cx="192" cy="184" r="14" fill={A} opacity=".85" />
    <circle cx="148" cy="166" r="14" fill={A} opacity=".6" />
    <circle cx="180" cy="162" r="14" fill={A} opacity=".75" />
    <rect x="118" y="92" width="84" height="52" rx="10" fill={BG} stroke={LINE} strokeWidth="2" />
    <path d="M160 132s-18-10-18-22a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 22-18 22z" fill={A} />
    <circle cx="246" cy="58" r="16" fill={A} />
    <text x="246" y="64" textAnchor="middle" fontSize="16" fontWeight="700" fill={BG}>£</text>
    <path d="M236 88l-26 6" stroke={LINE} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 8" />
  </Svg>
);

// A page of writing and a pen.
export const StoryArt = () => (
  <Svg label="A page of writing and a pen">
    <ellipse cx="160" cy="218" rx="100" ry="9" fill={SUNKEN} />
    <rect x="82" y="26" width="150" height="186" rx="12" fill={RAISED} stroke={LINE} strokeWidth="3" />
    <rect x="102" y="50" width="96" height="14" rx="7" fill={INK} />
    {[84, 102, 120, 138, 156].map((y, i) => <rect key={y} x="102" y={y} width={[110, 96, 104, 70, 88][i]} height="7" rx="3.5" fill={MUTED} opacity=".5" />)}
    <rect x="102" y="180" width="54" height="16" rx="8" fill={A} />
    <g transform="rotate(38 240 120)">
      <rect x="228" y="54" width="24" height="120" rx="6" fill={A} />
      <rect x="228" y="54" width="24" height="18" rx="6" fill={INK} />
      <path d="M228 174h24l-12 22z" fill={RAISED} stroke={LINE} strokeWidth="2" />
    </g>
  </Svg>
);

// A goal ring, part filled, with coins.
export const GoalArt = () => (
  <Svg label="A goal ring, part filled">
    <ellipse cx="160" cy="218" rx="96" ry="9" fill={SUNKEN} />
    <circle cx="160" cy="112" r="82" fill={RAISED} stroke={LINE} strokeWidth="3" />
    <circle cx="160" cy="112" r="62" fill="none" stroke={SUNKEN} strokeWidth="18" />
    <circle cx="160" cy="112" r="62" fill="none" stroke={A} strokeWidth="18" strokeLinecap="round" strokeDasharray="268 390" transform="rotate(-90 160 112)" />
    <text x="160" y="120" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>68%</text>
    <circle cx="258" cy="186" r="16" fill={A} opacity=".9" />
    <circle cx="276" cy="164" r="14" fill={A} opacity=".6" />
    <circle cx="64" cy="70" r="10" fill={A} opacity=".5" />
  </Svg>
);

// A photo frame with hills and a sun.
export const PhotoArt = () => (
  <Svg label="A photo with hills and a sun">
    <ellipse cx="160" cy="218" rx="104" ry="9" fill={SUNKEN} />
    <rect x="58" y="40" width="204" height="160" rx="14" fill={RAISED} stroke={LINE} strokeWidth="3" />
    <rect x="72" y="54" width="176" height="132" rx="8" fill={SUNKEN} />
    <circle cx="206" cy="88" r="16" fill={A} />
    <path d="M72 186l52-62 38 42 26-24 60 44z" fill={LINE} />
    <path d="M72 186l52-62 38 42" fill="none" stroke={MUTED} strokeWidth="2" opacity=".6" />
    <rect x="232" y="22" width="44" height="44" rx="12" fill={A} />
    <path d="M254 34v20M244 44h20" stroke={BG} strokeWidth="4" strokeLinecap="round" />
  </Svg>
);

// Two accounts joined: yours and PayPal.
export const LinkArt = () => (
  <Svg label="Your account linked to PayPal">
    <ellipse cx="160" cy="214" rx="110" ry="9" fill={SUNKEN} />
    <rect x="34" y="70" width="104" height="104" rx="24" fill={RAISED} stroke={LINE} strokeWidth="3" />
    <circle cx="86" cy="108" r="18" fill={A} />
    <rect x="62" y="134" width="48" height="12" rx="6" fill={MUTED} opacity=".5" />
    <rect x="182" y="70" width="104" height="104" rx="24" fill="#ffc439" />
    <text x="234" y="136" textAnchor="middle" fontSize="44" fontStyle="italic" fontWeight="800" fill="#003087">P</text>
    <path d="M140 122h40" stroke={LINE} strokeWidth="4" strokeLinecap="round" strokeDasharray="4 8" />
    <circle cx="160" cy="122" r="18" fill={A} />
    <path d="M151 122l6 6 12-12" fill="none" stroke={BG} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// A browser window with the page in it, ready to go.
export const LaunchArt = () => (
  <Svg label="Your page, ready to share">
    <ellipse cx="160" cy="220" rx="116" ry="9" fill={SUNKEN} />
    <rect x="36" y="30" width="248" height="178" rx="14" fill={RAISED} stroke={LINE} strokeWidth="3" />
    <rect x="36" y="30" width="248" height="26" rx="14" fill={SUNKEN} />
    {[54, 68, 82].map((x) => <circle key={x} cx={x} cy="43" r="4" fill={LINE} />)}
    <rect x="52" y="68" width="138" height="70" rx="8" fill={SUNKEN} />
    <circle cx="121" cy="103" r="16" fill={A} opacity=".8" />
    <rect x="52" y="148" width="110" height="10" rx="5" fill={INK} />
    <rect x="52" y="166" width="138" height="7" rx="3.5" fill={MUTED} opacity=".5" />
    <rect x="52" y="180" width="96" height="7" rx="3.5" fill={MUTED} opacity=".5" />
    <rect x="202" y="68" width="66" height="122" rx="8" fill={BG} stroke={LINE} strokeWidth="2" />
    <rect x="212" y="80" width="40" height="9" rx="4.5" fill={INK} />
    <rect x="212" y="96" width="46" height="6" rx="3" fill={SUNKEN} />
    <rect x="212" y="96" width="28" height="6" rx="3" fill={A} />
    <rect x="212" y="146" width="46" height="16" rx="5" fill={A} />
    <rect x="212" y="168" width="46" height="12" rx="5" fill={SUNKEN} />
  </Svg>
);
