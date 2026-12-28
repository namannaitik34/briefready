import { useEffect, useState } from "react";
import type { Hours } from "@/lib/types";

/** Two boxes, smallest and largest. Saves when the user leaves a box, and never saves a reversed range. */
export function HoursInput({ name, value, onChange }: { name: string; value: Hours; onChange: (h: Hours) => void }) {
  const [draft, setDraft] = useState({ low: String(value.low), high: String(value.high) });
  useEffect(() => setDraft({ low: String(value.low), high: String(value.high) }), [value.low, value.high]);

  const read = (s: string, old: number) => {
    const n = Number(s);
    return s.trim() && Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 2) / 2, 999) : old;
  };
  const save = (edited: keyof Hours) => {
    let low = read(draft.low, value.low);
    let high = read(draft.high, value.high);
    if (low > high) edited === "low" ? (high = low) : (low = high);
    setDraft({ low: String(low), high: String(high) });
    if (low !== value.low || high !== value.high) onChange({ low, high });
  };
  const box = (k: keyof Hours, label: string) => (
    <input type="number" min={0} max={999} step={0.5} inputMode="decimal" aria-label={`${name}: ${label} hours`} value={draft[k]}
      onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} onBlur={() => save(k)} onKeyDown={(e) => e.key === "Enter" && save(k)} />
  );
  return <span className="hours-input">{box("low", "smallest")} to {box("high", "largest")}</span>;
}
