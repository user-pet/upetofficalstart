/*
 * A line-drawn face that wakes up: the eyes rise, the nose drops into place,
 * the smile draws in, then it glances around and blinks. The motion is
 * adapted from a face by preet_7613 on Uiverse.io (MIT); the drawing is ours.
 * Styles live in index.css (.waking-face).
 */
export default function WakingFace({ className = "" }) {
  return (
    <svg className={`waking-face ${className}`} viewBox="0 0 320 300" fill="none" stroke="currentColor" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g className="face__eyes">
        {[105, 215].map((x) => (
          <g key={x}>
            <path className="face__eye-lid" d={`M ${x - 28} 16 Q ${x} 0 ${x + 28} 16`} />
            <path className="face__pupil" d={`M ${x} 45 V 80`} strokeDasharray="35 35" />
          </g>
        ))}
      </g>
      <path className="face__nose" d="M 166 108 L 150 158 L 172 158" />
      <path className="face__mouth-left" d="M 160 232 Q 112 232 88 204" pathLength="102" strokeDasharray="102 102" />
      <path className="face__mouth-right" d="M 160 232 Q 208 232 232 204" pathLength="102" strokeDasharray="102 102" />
    </svg>
  );
}
