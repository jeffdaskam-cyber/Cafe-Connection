/**
 * artwork.jsx — the requester shell's icons and the welcome banner's mountain
 * range. Inline SVG so the catering chunk ships no image files.
 */

/** Line icons on a 24×24 grid, stroked in currentColor. */
const ICON_PATHS = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <path d="M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01M16 16.5h.01" strokeWidth="2.4" />
    </>
  ),
  calendarPlus: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5" />
    </>
  ),
  history: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
      <path d="M3.5 4v4h4M12 7.5V12l3 2" />
    </>
  ),
  signOut: (
    <>
      <path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10" />
      <path d="M15 8l4 4-4 4M19 12H9" />
    </>
  ),
  guests: (
    <>
      <circle cx="12" cy="8" r="2.8" />
      <circle cx="5.5" cy="9.5" r="2.2" />
      <circle cx="18.5" cy="9.5" r="2.2" />
      <path d="M7 19v-1.5a5 5 0 0 1 10 0V19" />
      <path d="M2 18.5v-.8a3.6 3.6 0 0 1 4.6-3.5M22 18.5v-.8a3.6 3.6 0 0 0-4.6-3.5" />
    </>
  ),
  location: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  document: (
    <>
      <path d="M6 3.5h9l3.5 3.5v13.5H6z" />
      <path d="M9 10h6.5M9 13.5h6.5M9 17h4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  chevronDown: <path d="M6 9.5l6 6 6-6" />,
  chevronUp: <path d="M6 14.5l6-6 6 6" />,
  check: <path d="M7.5 12.5l3 3 6-6.5" />,
  x: <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />,
  clock: <path d="M12 7.5V12l3 2" />,
  pencil: <path d="M8 16l.6-2.6 6-6 2 2-6 6zM13.6 8.4l2 2" />,
};

export function Icon({ name, size = 20, strokeWidth = 1.8, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" style={{ flexShrink: 0, ...style }}>
      {ICON_PATHS[name]}
    </svg>
  );
}

// ── Mountain range ──────────────────────────────────────────────────────────
// Each ridge is built from a fixed seed (peaks, then midpoint displacement), so the art
// is identical on every render. Ridges are filled with a top-down gradient:
// white on the high peaks (snow), steel blue on the slopes, deep blue below.

function ridgePath(seed, { width, height, base, amp, peaks }) {
  let s = seed;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  // Alternating peaks and saddles give the range its big shape…
  let ys = [];
  for (let i = 0; i <= peaks * 2; i++) {
    ys.push(i % 2 === 0
      ? base - amp * (0.15 + rand() * 0.3)
      : base - amp * (0.45 + rand() * 0.55));
  }
  // …then a few rounds of midpoint displacement add crags along each slope.
  let spread = amp * 0.22;
  for (let l = 0; l < 4; l++) {
    const next = [];
    for (let i = 0; i < ys.length - 1; i++) {
      next.push(ys[i], (ys[i] + ys[i + 1]) / 2 + (rand() - 0.5) * spread);
    }
    next.push(ys[ys.length - 1]);
    ys = next;
    spread *= 0.6;
  }
  const step = width / (ys.length - 1);
  const pts = ys.map((y, i) => `${(i * step).toFixed(1)},${Math.min(height, y).toFixed(1)}`);
  return `M0,${height} L${pts.join(" L")} L${width},${height} Z`;
}

const RIDGES = [
  { seed: 7,  base: 70,  amp: 58, peaks: 7,  stops: ["#F7FAFD", "#B9CFE4", "#7D9FC4"], opacity: 0.85 },
  { seed: 19, base: 96,  amp: 62, peaks: 5,  stops: ["#FFFFFF", "#9DBAD8", "#3F6E9F"], opacity: 1 },
  { seed: 41, base: 116, amp: 40, peaks: 9,  stops: ["#EEF4FA", "#5F8AB7", "#1E4A80"], opacity: 1 },
];

export function MountainRange({ style }) {
  const width = 900;
  const height = 110;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true" focusable="false" style={{ display: "block", ...style }}>
      <defs>
        <linearGradient id="cc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFD8EE" />
          <stop offset="1" stopColor="#EAF2F9" />
        </linearGradient>
        {RIDGES.map((r, i) => (
          <linearGradient key={i} id={`cc-ridge-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={r.stops[0]} />
            <stop offset="0.22" stopColor={r.stops[0]} />
            <stop offset="0.5" stopColor={r.stops[1]} />
            <stop offset="1" stopColor={r.stops[2]} />
          </linearGradient>
        ))}
      </defs>
      <rect width={width} height={height} fill="url(#cc-sky)" />
      {RIDGES.map((r, i) => (
        <path key={i} d={ridgePath(r.seed, { width, height, base: r.base, amp: r.amp, peaks: r.peaks })}
          fill={`url(#cc-ridge-${i})`} opacity={r.opacity} />
      ))}
    </svg>
  );
}
