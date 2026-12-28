import type { Hours } from "@/lib/types";

const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500];

/** Hours drawn as a tape measure. The bright part is the range now, and the striped part is what the answers cut off. */
export function Tape({ now, first, label, small: narrow }: { now: Hours; first: Hours; label: string; small?: boolean }) {
  const top = Math.max(first.high, now.high, 1) * 1.12;
  const step = STEPS.find((s) => top / s <= 12) ?? 1000;
  const small = step <= 2 ? step / 2 : step / 5;
  const ticks = Array.from({ length: Math.floor(top / small) + 1 }, (_, i) => Math.round(i * small * 10) / 10);
  /** On a small tape, a number beside an edge line would run into it, and one at the end would be cut off. */
  const clear = (t: number) => !narrow || (t < top * 0.96 && [now.low, now.high].every((edge) => Math.abs(edge - t) > top * 0.04));
  const at = (n: number) => `${(n / top) * 100}%`;
  return (
    <div className="tape" role="img" aria-label={label}>
      <span className="tape-was" style={{ left: at(first.low), width: at(first.high - first.low) }} />
      <span className="tape-now" style={{ left: at(now.low), width: `max(5px, ${at(now.high - now.low)})` }} />
      {ticks.map((t) => {
        const major = Math.abs(t / step - Math.round(t / step)) < 1e-6;
        return <span key={t} className={major ? (Math.round(t / step) % 2 ? "tick major odd" : "tick major") : "tick"} style={{ left: at(t) }}>{major && t > 0 && clear(t) && <b>{t}</b>}</span>;
      })}
    </div>
  );
}
