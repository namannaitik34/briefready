import { useId, useState } from "react";
import type { Outcome } from "@/lib/decisions";
import type { Hours, Review } from "@/lib/types";
import { HoursInput } from "./HoursInput";

export function RangePanel({ outcome, first, change }: { outcome: Outcome; first: Hours; change: (f: (r: Review) => Review) => void }) {
  const [editing, setEditing] = useState(false);
  const table = useId();
  const { low, high } = outcome.range;
  const top = Math.max(first.high, high, 1);
  const pct = (n: number) => `${(n / top) * 100}%`;
  const gap = Math.round((high - low) * 10) / 10;

  return (
    <section className="range" aria-labelledby="range-title">
      <div className="card-head">
        <h2 id="range-title">Quote Range</h2>
        <span className="private">Only you see this</span>
      </div>
      <p className="range-now" aria-live="polite" data-testid="range">{low === high ? low : `${low} to ${high}`} <span>hours</span></p>
      <div className="track" role="img" aria-label={`The job could take ${low} to ${high} hours. At first it was ${first.low} to ${first.high}.`}>
        <span className="was" style={{ left: pct(first.low), width: pct(first.high - first.low) }} />
        <span className="now" style={{ left: pct(low), width: `max(6px, ${pct(gap)})` }} />
      </div>
      <p className="range-note">
        {gap > 0 ? <>The open points leave <strong>{gap} hours</strong> of doubt.</> : "No doubt left in the hours."}
        {(first.low !== low || first.high !== high) && <> It started at {first.low} to {first.high}.</>}
      </p>
      <button className="ghost" aria-expanded={editing} aria-controls={table} onClick={() => setEditing(!editing)}>{editing ? "Hide the hours" : "Change the hours"}</button>
      <div id={table} hidden={!editing}>
        <p className="range-note">These are starter values, not advice, and the AI did not make them. Set your own: smallest and largest hours for each part.</p>
        <ul className="hours">
          {outcome.rows.map((r) => (
            <li key={r.id}>
              <span className="hours-name">{r.title}{r.open && <em> open</em>}</span>
              <HoursInput name={r.title} value={r} onChange={(h) => change((x) => ({ ...x, hours: { ...x.hours, [r.id]: h } }))} />
            </li>
          ))}
        </ul>
        {outcome.rows.some((r) => r.changed) && (
          <button className="ghost" onClick={() => change((x) => ({ ...x, hours: {} }))}>Go back to the starter hours</button>
        )}
      </div>
    </section>
  );
}
