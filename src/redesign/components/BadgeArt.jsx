/*
 * user.pet badge set: one drawing style for every badge, on a 24px grid with
 * a 1.8px stroke and a soft filled accent. Colour comes from currentColor, so
 * the profile's badge settings (soft, solid, outline, one colour) still apply.
 * Part of the public profile renderer: no site tokens here.
 */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const F = { fill: "currentColor", fillOpacity: 0.28, stroke: "none" };

const ART = {
  // A crown of three peaks with a jewel: the people who started it.
  founder: (
    <>
      <path {...F} d="M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10z" />
      <path {...S} d="M4 17.5 3 7.5l5 4 4-6.5 4 6.5 5-4-1 10z" />
      <path {...S} d="M4.5 20.5h15" />
      <circle cx="12" cy="13.5" r="1.4" fill="currentColor" />
    </>
  ),
  // A shield with the user.pet "u" cut into it.
  staff: (
    <>
      <path {...F} d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z" />
      <path {...S} d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z" />
      <path {...S} d="M9 9.5v3a3 3 0 0 0 6 0v-3" />
    </>
  ),
  // A scalloped seal with a tick.
  verified: (
    <>
      <path {...F} d="M12 2.8l2.3 1.7 2.8-.3 1.1 2.6 2.6 1.1-.3 2.8 1.7 2.3-1.7 2.3.3 2.8-2.6 1.1-1.1 2.6-2.8-.3L12 21.2l-2.3-1.7-2.8.3-1.1-2.6-2.6-1.1.3-2.8L1.8 12l1.7-2.3-.3-2.8 2.6-1.1 1.1-2.6 2.8.3z" />
      <path {...S} d="M12 2.8l2.3 1.7 2.8-.3 1.1 2.6 2.6 1.1-.3 2.8 1.7 2.3-1.7 2.3.3 2.8-2.6 1.1-1.1 2.6-2.8-.3L12 21.2l-2.3-1.7-2.8.3-1.1-2.6-2.6-1.1.3-2.8L1.8 12l1.7-2.3-.3-2.8 2.6-1.1 1.1-2.6 2.8.3z" />
      <path {...S} d="m8.3 12.2 2.5 2.5 4.9-5" />
    </>
  ),
  // A cut gem.
  premium: (
    <>
      <path {...F} d="M7 4h10l4 5-9 11L3 9z" />
      <path {...S} d="M7 4h10l4 5-9 11L3 9z" />
      <path {...S} d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5" />
    </>
  ),
  // A sprout: here from the first wave.
  og: (
    <>
      <path {...F} d="M12 12C12 7.5 9 5 4.5 5 4.5 9.5 7.5 12 12 12zM12 10c0-3.6 2.4-6 6.5-6 0 3.6-2.4 6-6.5 6z" />
      <path {...S} d="M12 21v-9C12 7.5 9 5 4.5 5 4.5 9.5 7.5 12 12 12M12 10c0-3.6 2.4-6 6.5-6 0 3.6-2.4 6-6.5 6" />
      <path {...S} d="M8 21h8" />
    </>
  ),
  // A bolt inside a hexagon.
  booster: (
    <>
      <path {...F} d="M12 2.5 20.2 7v10L12 21.5 3.8 17V7z" />
      <path {...S} d="M12 2.5 20.2 7v10L12 21.5 3.8 17V7z" />
      <path {...S} d="M13 6.5 9 12.5h3.5L11 17.5l4-6h-3.5z" />
    </>
  ),
  // A small beetle.
  bughunter: (
    <>
      <path {...F} d="M7.5 11a4.5 4.5 0 0 1 9 0v3.5a4.5 4.5 0 0 1-9 0z" />
      <path {...S} d="M7.5 11a4.5 4.5 0 0 1 9 0v3.5a4.5 4.5 0 0 1-9 0zM12 9.5v9.5M9.5 7 8 4.5M14.5 7 16 4.5M7.5 12.5h-3M16.5 12.5h3M7.8 16.5 5 18M16.2 16.5 19 18" />
    </>
  ),
  // A heart with a spark.
  donor: (
    <>
      <path {...F} d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.6 12 20 12 20z" />
      <path {...S} d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.6 12 20 12 20z" />
      <path {...S} d="M19 2.5v3M17.5 4h3" />
    </>
  ),
  // A price tag.
  seller: (
    <>
      <path {...F} d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z" />
      <path {...S} d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.6 6.6a1.5 1.5 0 0 1-2.1 0z" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
    </>
  ),
  // A key: the account that owns the site.
  owner: (
    <>
      <circle {...F} cx="8" cy="12" r="4.5" />
      <circle {...S} cx="8" cy="12" r="4.5" />
      <path {...S} d="M12.5 12H21M18 12v3M21 12v2.5" />
    </>
  ),
};

export const BADGE_ART_IDS = Object.keys(ART);

export default function BadgeArt({ id, size = 18, style }) {
  const art = ART[id] || ART.verified;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={style}>
      {art}
    </svg>
  );
}
