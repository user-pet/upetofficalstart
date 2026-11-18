import { useId } from "react";

/*
 * user.pet badges: small jewels. Each badge has its own silhouette and
 * colour, a gradient body, a glassy highlight, a bright rim and a white symbol
 * with a soft shadow. Outline and plain styles use the same symbols as lines.
 * Part of the public profile renderer: no site tokens here.
 */

const SHAPES = {
  hexagon: "M12 1.6 21.1 6.8v10.4L12 22.4 2.9 17.2V6.8z",
  shield: "M12 1.8 20.6 5v6.4c0 5.3-3.6 9.2-8.6 10.8-5-1.6-8.6-5.5-8.6-10.8V5z",
  seal: "M12 1.6l2.5 1.8 3-.3 1.2 2.8 2.8 1.2-.3 3L23 12l-1.8 2.5.3 3-2.8 1.2-1.2 2.8-3-.3L12 23l-2.5-1.8-3 .3-1.2-2.8-2.8-1.2.3-3L1 12l1.8-2.5-.3-3 2.8-1.2 1.2-2.8 3 .3z",
  gem: "M6.8 3h10.4l5.2 6.4L12 22 1.6 9.4z",
  coin: "M12 1.6a10.4 10.4 0 1 1 0 20.8 10.4 10.4 0 0 1 0-20.8z",
  diamond: "M12 1.4 22.6 12 12 22.6 1.4 12z",
  heart: "M12 21.6C5.4 17.2 1.8 13.5 1.8 9.1 1.8 5.9 4.3 3.4 7.4 3.4c1.9 0 3.6.9 4.6 2.4 1-1.5 2.7-2.4 4.6-2.4 3.1 0 5.6 2.5 5.6 5.7 0 4.4-3.6 8.1-10.2 12.5z",
  tag: "M3 3.4h8.6l9.3 9.3a2.1 2.1 0 0 1 0 3l-5.2 5.2a2.1 2.1 0 0 1-3 0L3.4 11.6z",
  octagon: "M22.07 16.17 16.17 22.07 7.83 22.07 1.93 16.17 1.93 7.83 7.83 1.93 16.17 1.93 22.07 7.83z",
  burst8: "M12.00 0.70 15.48 3.59 19.99 4.01 20.41 8.52 23.30 12.00 20.41 15.48 19.99 19.99 15.48 20.41 12.00 23.30 8.52 20.41 4.01 19.99 3.59 15.48 0.70 12.00 3.59 8.52 4.01 4.01 8.52 3.59z",
  burst12: "M12.00 0.80 14.46 2.82 17.60 2.30 18.72 5.28 21.70 6.40 21.18 9.54 23.20 12.00 21.18 14.46 21.70 17.60 18.72 18.72 17.60 21.70 14.46 21.18 12.00 23.20 9.54 21.18 6.40 21.70 5.28 18.72 2.30 17.60 2.82 14.46 0.80 12.00 2.82 9.54 2.30 6.40 5.28 5.28 6.40 2.30 9.54 2.82z",
  burst16: "M12.00 1.80 13.74 3.27 15.90 2.58 16.94 4.60 19.21 4.79 19.40 7.06 21.42 8.10 20.73 10.26 22.20 12.00 20.73 13.74 21.42 15.90 19.40 16.94 19.21 19.21 16.94 19.40 15.90 21.42 13.74 20.73 12.00 22.20 10.26 20.73 8.10 21.42 7.06 19.40 4.79 19.21 4.60 16.94 2.58 15.90 3.27 13.74 1.80 12.00 3.27 10.26 2.58 8.10 4.60 7.06 4.79 4.79 7.06 4.60 8.10 2.58 10.26 3.27z",
};

// [silhouette, light, mid, dark, accent] for each badge.
const LOOKS = {
  founder: ["hexagon", "#fff1b8", "#f6b73c", "#a35a07", "#ff3d8b"],
  staff: ["shield", "#ffc2dc", "#ff3d8b", "#8c0f48", "#fff4f8"],
  verified: ["seal", "#c4ebff", "#3d9bff", "#1546a8", "#ffffff"],
  premium: ["gem", "#fff3bf", "#fbbf24", "#9a5b04", "#ffffff"],
  og: ["coin", "#e9ddff", "#9b6bff", "#43188f", "#fff6d6"],
  booster: ["diamond", "#ffd0f6", "#f25fd6", "#7d0f68", "#ffffff"],
  bughunter: ["hexagon", "#cbffe0", "#2fcf7a", "#0c5a33", "#ffffff"],
  donor: ["heart", "#ffd0d8", "#fb5677", "#8a0f2c", "#ffffff"],
  seller: ["tag", "#ffe0bd", "#fb923c", "#8a3a08", "#ffffff"],
  // Referral track: the shape gains points and the colour climbs with each tier.
  invite1: ["coin", "#ffe0c2", "#d98a4e", "#6e3511", "#fff2e4"],
  invite2: ["hexagon", "#ffffff", "#b4c0d2", "#465064", "#9fe7ff"],
  invite3: ["octagon", "#fff3c4", "#f4b93e", "#8a4f05", "#ffffff"],
  invite4: ["burst8", "#ffc6de", "#ff3d8b", "#7f0c41", "#ffe3ef"],
  invite5: ["burst12", "#eadfff", "#9a6bff", "#35107e", "#ffd6f0"],
  invite6: ["burst16", "#ffffff", "#9a6bff", "#26104d", "#7cf0ff", ["#ff6fb5", "#9a6bff", "#45d3ff"]],
};

// White symbols on a 24px grid, drawn inside the jewel.
const GLYPHS = {
  founder: (accent) => (
    <>
      <path d="M7.2 15.4 6.4 9.6l2.9 2.3L12 7.6l2.7 4.3 2.9-2.3-.8 5.8z" fill="currentColor" />
      <path d="M7.6 17.3h8.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="13" r="1.15" fill={accent} />
    </>
  ),
  staff: (accent) => (
    <>
      <path d="M9 8.2v4.2a3 3 0 0 0 6 0V8.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16.6" cy="15.8" r="1.2" fill={accent} />
    </>
  ),
  verified: () => <path d="m8.2 12.3 2.6 2.6 5.1-5.3" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />,
  premium: () => (
    <path d="M6.6 9.4h10.8M9.6 3.4 8.4 9.4 12 19.6l3.6-10.2-1.2-6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" strokeOpacity="0.85" />
  ),
  og: (accent) => (
    <>
      <path d="M11 6.6c.5 2.9 1.6 4 4.5 4.5-2.9.5-4 1.6-4.5 4.5-.5-2.9-1.6-4-4.5-4.5 2.9-.5 4-1.6 4.5-4.5z" fill="currentColor" />
      <path d="M16.2 13.6c.2 1.2.7 1.7 1.9 1.9-1.2.2-1.7.7-1.9 1.9-.2-1.2-.7-1.7-1.9-1.9 1.2-.2 1.7-.7 1.9-1.9z" fill={accent} />
    </>
  ),
  booster: () => <path d="m8.4 12.4 3.6-3.6 3.6 3.6M8.4 16l3.6-3.6 3.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />,
  bughunter: () => (
    <>
      <ellipse cx="12" cy="13.6" rx="3" ry="3.7" fill="currentColor" />
      <circle cx="12" cy="8.9" r="1.7" fill="currentColor" />
      <path d="M8.9 12H6.8M15.1 12h2.1M9 15.2l-1.9 1.3M15 15.2l1.9 1.3M10.8 7.7 9.9 6.4M13.2 7.7l.9-1.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  donor: () => <path d="M12 7.4c.4 2.3 1.3 3.2 3.6 3.6-2.3.4-3.2 1.3-3.6 3.6-.4-2.3-1.3-3.2-3.6-3.6 2.3-.4 3.2-1.3 3.6-3.6z" fill="currentColor" />,
  seller: () => (
    <>
      <circle cx="7.6" cy="7.9" r="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="m11.2 11.6 4.6 4.6M10 14.2l2.3 2.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  // Referral track: a spark that grows into a supernova.
  invite1: () => <path d="M12 7.6c0.48 2.64 1.76 3.92 4.40 4.40-2.64 0.48-3.92 1.76-4.40 4.40-0.48-2.64-1.76-3.92-4.40-4.40 2.64-0.48 3.92-1.76 4.40-4.40z" fill="currentColor" />,
  invite2: (accent) => (
    <>
      <path d="M12 7.4c0.55 3.00 2.00 4.45 5.00 5.00-3.00 0.55-4.45 2.00-5.00 5.00-0.55-3.00-2.00-4.45-5.00-5.00 3.00-0.55 4.45-2.00 5.00-5.00z" fill="currentColor" />
      <circle cx="16.9" cy="7.4" r="1.05" fill={accent} />
    </>
  ),
  invite3: () => (
    <>
      <path d="M12 6.9c0.56 3.06 2.04 4.54 5.10 5.10-3.06 0.56-4.54 2.04-5.10 5.10-0.56-3.06-2.04-4.54-5.10-5.10 3.06-0.56 4.54-2.04 5.10-5.10z" fill="currentColor" />
      <path d="M7.4 7.4 6.3 6.3M16.6 7.4l1.1-1.1M7.4 16.6l-1.1 1.1M16.6 16.6l1.1 1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  invite4: (accent) => (
    <>
      <path d="M6.2 17.8 10.6 13.4M8.6 18.9l2.2-2.2M5.1 15.4l2.2-2.2" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 5.4c0.51 2.76 1.84 4.09 4.60 4.60-2.76 0.51-4.09 1.84-4.60 4.60-0.51-2.76-1.84-4.09-4.60-4.60 2.76-0.51 4.09-1.84 4.60-4.60z" fill="currentColor" />
    </>
  ),
  invite5: (accent) => (
    <>
      <path d="M12 8.1c0.43 2.34 1.56 3.47 3.90 3.90-2.34 0.43-3.47 1.56-3.90 3.90-0.43-2.34-1.56-3.47-3.90-3.90 2.34-0.43 3.47-1.56 3.90-3.90z" fill={accent} transform="rotate(45 12 12)" />
      <path d="M12 5.8c0.68 3.72 2.48 5.52 6.20 6.20-3.72 0.68-5.52 2.48-6.20 6.20-0.68-3.72-2.48-5.52-6.20-6.20 3.72-0.68 5.52-2.48 6.20-6.20z" fill="currentColor" />
    </>
  ),
  invite6: (accent) => (
    <>
      <path d="M4.6 15.4c-1.3-1.6 1.4-4.4 6.1-6.3 4.7-1.9 8.5-2.1 8.9-.4" fill="none" stroke={accent} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M12 8.4c0.40 2.16 1.44 3.20 3.60 3.60-2.16 0.40-3.20 1.44-3.60 3.60-0.40-2.16-1.44-3.20-3.60-3.60 2.16-0.40 3.20-1.44 3.60-3.60z" fill={accent} transform="rotate(45 12 12)" />
      <path d="M12 6.4c0.62 3.36 2.24 4.98 5.60 5.60-3.36 0.62-4.98 2.24-5.60 5.60-0.62-3.36-2.24-4.98-5.60-5.60 3.36-0.62 4.98-2.24 5.60-5.60z" fill="currentColor" />
    </>
  ),
};

const hex = (value) => {
  const n = parseInt(String(value || "#6cc4ff").replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (value, target, amount) => {
  const [r, g, b] = hex(value);
  const [tr, tg, tb] = hex(target);
  const m = (a, t) => Math.round(a + (t - a) * amount).toString(16).padStart(2, "0");
  return `#${m(r, tr)}${m(g, tg)}${m(b, tb)}`;
};

// The full-colour jewel. `tint` re-colours it (the profile's one-colour option).
export function BadgeEmblem({ id, size = 18, tint }) {
  const reactId = useId();
  const look = LOOKS[id];
  const glyph = GLYPHS[id];
  if (!look || !glyph) return null;
  const [shape, light0, mid0, dark0, accent0, prism] = look;
  const [light, mid, dark, accent] = tint ? [mix(tint, "#ffffff", 0.6), tint, mix(tint, "#000000", 0.55), "#ffffff"] : [light0, mid0, dark0, accent0];
  const d = SHAPES[shape];
  // Badge name and tint are part of the ids, so two badges can never share a gradient.
  const uid = `ub-${id}-${String(tint || "").replace(/[^a-z0-9]/gi, "")}-${reactId.replace(/[^a-z0-9_-]/gi, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ overflow: "visible", display: "block" }}>
      <defs>
        <linearGradient id={`b${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={light} />
          {prism && !tint ? (
            prism.map((color, index) => <stop key={color} offset={0.2 + (index * 0.62) / (prism.length - 1)} stopColor={color} />)
          ) : (
            <stop offset="0.45" stopColor={mid} />
          )}
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`s${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.48" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`r${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="1" stopColor={dark} stopOpacity="0.9" />
        </linearGradient>
        <clipPath id={`c${uid}`}><path d={d} /></clipPath>
      </defs>
      {shape === "burst16" && <circle cx="12" cy="12" r="11.5" fill="none" stroke={`url(#r${uid})`} strokeWidth="0.8" opacity="0.85" />}
      <path d={d} fill={`url(#b${uid})`} />
      <g clipPath={`url(#c${uid})`}>
        <ellipse cx="12" cy="3.5" rx="13" ry="9" fill={`url(#s${uid})`} />
        <ellipse cx="12" cy="24" rx="10" ry="5" fill={dark} opacity="0.35" />
      </g>
      <path d={d} fill="none" stroke={`url(#r${uid})`} strokeWidth="0.9" strokeLinejoin="round" />
      <g transform="translate(0 0.7)" color={dark} opacity="0.45">{glyph(dark)}</g>
      <g color="#fffaf2">{glyph(accent)}</g>
    </svg>
  );
}

// Line versions for the outline and plain styles: the same symbols, one colour.
export default function BadgeArt({ id, size = 18 }) {
  const look = LOOKS[id];
  const glyph = GLYPHS[id];
  if (!look || !glyph) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block" }}>
      {look[0] === "burst16" && <circle cx="12" cy="12" r="11.5" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.6" />}
      <path d={SHAPES[look[0]]} fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <g color="currentColor">{glyph("currentColor")}</g>
    </svg>
  );
}
