// Job: Five tally buttons that pick a rating from 1 to 5, drawn with the mockup's own strokes; the chosen one is pressed.
const STROKES = ["M6 4 Q5 18 7 32", "M15 4 Q14 18 16 32", "M24 4 Q23 18 25 32", "M33 4 Q32 18 34 32", "M2 26 Q22 16 44 8"];
type Props = { label: string; value: number | null; onPick: (n: number) => void };
export default function TallyPick({ label, value, onPick }: Props) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-pressed={value === n} onClick={() => onPick(n)}>
          <span className="tl" role="img" aria-label={`${n} of 5`}>
            <svg viewBox="0 0 46 36" aria-hidden="true">
              <g fill="none" stroke="#ac2d19" strokeWidth="3.2" strokeLinecap="round">
                {STROKES.slice(0, n).map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
            </svg>
          </span>
        </button>
      ))}
    </div>
  );
}
