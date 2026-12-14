// A simple drawn ballpark (not an official seating chart) with our seats marked
// behind home plate. The seating decks are bands that follow the two foul lines
// and wrap around behind the plate, the way a real ballpark's bowl does.

type P = { x: number; y: number };
const HOME: P = { x: 200, y: 330 };
const S = Math.SQRT1_2;
// Directions from home plate (screen coordinates, y grows downward).
const DIR_R: P = { x: S, y: -S }; // up the first-base line
const DIR_L: P = { x: -S, y: -S }; // up the third-base line
const OUT_R: P = { x: S, y: S }; // foul side of the first-base line
const OUT_L: P = { x: -S, y: S }; // foul side of the third-base line

const at = (...terms: [P, number][]): P =>
  terms.reduce((p, [v, k]) => ({ x: p.x + v.x * k, y: p.y + v.y * k }), { ...HOME });
const f = (p: P) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
const polar = (r: number, deg: number): P => ({
  x: HOME.x + r * Math.cos((deg * Math.PI) / 180),
  y: HOME.y + r * Math.sin((deg * Math.PI) / 180),
});

/** A deck: a band r0..r1 away from the foul lines, running `len` up each line. */
function deck(r0: number, r1: number, len: number): string {
  return [
    `M${f(at([DIR_R, len], [OUT_R, r1]))}`,
    `L${f(at([OUT_R, r1]))}`,
    `A${r1},${r1} 0 0 1 ${f(at([OUT_L, r1]))}`,
    `L${f(at([DIR_L, len], [OUT_L, r1]))}`,
    `L${f(at([DIR_L, len], [OUT_L, r0]))}`,
    `L${f(at([OUT_L, r0]))}`,
    `A${r0},${r0} 0 0 0 ${f(at([OUT_R, r0]))}`,
    `L${f(at([DIR_R, len], [OUT_R, r0]))}`,
    "Z",
  ].join(" ");
}

/** Short lines across a deck that divide it into sections. */
function sectionLines(r0: number, r1: number, len: number): [P, P][] {
  const lines: [P, P][] = [];
  for (let t = 22; t < len; t += 22) {
    lines.push([at([DIR_R, t], [OUT_R, r0]), at([DIR_R, t], [OUT_R, r1])]);
    lines.push([at([DIR_L, t], [OUT_L, r0]), at([DIR_L, t], [OUT_L, r1])]);
  }
  for (let a = 45 + 15; a < 135; a += 15) lines.push([polar(r0, a), polar(r1, a)]);
  return lines;
}

/** Ring segment (used for our section, the bleachers and the infield dirt). */
function arcBand(r0: number, r1: number, a0: number, a1: number): string {
  return [
    `M${f(polar(r1, a0))}`,
    `A${r1},${r1} 0 0 1 ${f(polar(r1, a1))}`,
    `L${f(polar(r0, a1))}`,
    `A${r0},${r0} 0 0 0 ${f(polar(r0, a0))}`,
    "Z",
  ].join(" ");
}

const DECKS = [
  { r0: 12, r1: 32, len: 175, label: "FIELD" },
  { r0: 38, r1: 56, len: 160, label: "MAIN" },
  { r0: 62, r1: 84, len: 145, label: "UPPER" },
];

export function BallparkMap({ section = "420B", row, className }: { section?: string; row?: string; className?: string }) {
  const upper = DECKS[2];
  const seat = polar((upper.r0 + upper.r1) / 2, 90);
  const labelTop = HOME.y + upper.r1 + 16;
  const bases = [at([DIR_R, 46]), at([DIR_R, 46], [DIR_L, 46]), at([DIR_L, 46])];

  return (
    <svg
      viewBox="10 92 380 400"
      className={className}
      role="img"
      aria-label={`Drawing of a ballpark with our seats marked in Section ${section}, in the upper deck directly behind home plate`}
    >
      {/* Outfield bleachers */}
      <path d={arcBand(210, 228, -135, -45)} fill="var(--color-mist)" stroke="var(--color-navy)" strokeWidth="1" />

      {/* Fair territory: grass with mowing stripes */}
      <path d={`M${f(HOME)} L${f(at([DIR_L, 202]))} A202,202 0 0 1 ${f(at([DIR_R, 202]))} Z`} fill="#dbe6cf" />
      {[-123, -111, -99, -87, -75, -63].map((a) => (
        <path key={a} d={`M${f(HOME)} L${f(polar(202, a))} L${f(polar(202, a + 6))} Z`} fill="#d0ddc1" />
      ))}
      <path d={`M${f(HOME)} L${f(at([DIR_L, 202]))} A202,202 0 0 1 ${f(at([DIR_R, 202]))} Z`} fill="none" stroke="var(--color-navy)" strokeWidth="1.5" />

      {/* Infield */}
      <path d={`M${f(HOME)} L${f(at([DIR_R, 70]))} A70,70 0 0 0 ${f(at([DIR_L, 70]))} Z`} fill="#ecdcc2" />
      <polygon points={[HOME, ...bases].map(f).join(" ")} fill="#dbe6cf" stroke="var(--color-navy)" strokeWidth="1" />
      <circle cx={HOME.x} cy={HOME.y - 33} r="4.5" fill="#ecdcc2" />
      {bases.map((b) => (
        <rect key={f(b)} x={b.x - 2.5} y={b.y - 2.5} width="5" height="5" fill="#fff" stroke="var(--color-navy)" strokeWidth="0.8" transform={`rotate(45 ${b.x} ${b.y})`} />
      ))}
      <circle cx={HOME.x} cy={HOME.y} r="2.5" fill="#fff" stroke="var(--color-navy)" strokeWidth="0.8" />

      {/* Seating decks */}
      {DECKS.map((d) => (
        <g key={d.label}>
          <path d={deck(d.r0, d.r1, d.len)} fill="#fff" stroke="var(--color-navy)" strokeWidth="1.1" strokeLinejoin="round" />
          {sectionLines(d.r0, d.r1, d.len).map(([a, b]) => (
            <line key={f(a)} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--color-border)" strokeWidth="1" />
          ))}
        </g>
      ))}

      {/* Deck names along the third-base side */}
      {DECKS.map((d) => {
        const p = at([DIR_L, d.len - 34], [OUT_L, (d.r0 + d.r1) / 2]);
        return (
          <text
            key={d.label}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            transform={`rotate(45 ${p.x} ${p.y})`}
            fill="var(--muted-foreground)"
            fontFamily="var(--font-display)"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.14em"
          >
            {d.label}
          </text>
        );
      })}
      <text x={HOME.x} y={HOME.y - 214} textAnchor="middle" dominantBaseline="central" fill="var(--muted-foreground)" fontFamily="var(--font-display)" fontSize="8.5" fontWeight="600" letterSpacing="0.14em">
        BLEACHERS
      </text>

      {/* Our section, behind home plate in the upper deck */}
      <path d={arcBand(upper.r0, upper.r1, 82, 98)} fill="var(--color-stitch)" />
      <circle cx={seat.x} cy={seat.y} r="2.5" fill="#fff" />
      <line x1={HOME.x} y1={HOME.y + upper.r1} x2={HOME.x} y2={labelTop} stroke="var(--color-stitch)" strokeWidth="1.5" />
      <g transform={`translate(${HOME.x} ${labelTop})`}>
        <rect x="-62" y="0" width="124" height="38" rx="4" fill="var(--color-navy)" />
        <text x="0" y="16" textAnchor="middle" fill="#fff" fontFamily="var(--font-display)" fontSize="14" fontWeight="600" letterSpacing="0.1em">
          OUR SEATS
        </text>
        <text x="0" y="30" textAnchor="middle" fill="#fff" fillOpacity="0.8" fontFamily="var(--font-display)" fontSize="11" letterSpacing="0.06em">
          {`SEC ${section}${row ? ` · ROW ${row}` : ""}`}
        </text>
      </g>
    </svg>
  );
}
