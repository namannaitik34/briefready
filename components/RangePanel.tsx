import { Popover } from "@base-ui/react/popover";
import { SlidersHorizontalIcon, XIcon } from "@phosphor-icons/react";
import type { Outcome } from "@/lib/decisions";
import type { Hours, Review } from "@/lib/types";
import { HoursInput } from "./HoursInput";
import { Tape } from "./Tape";

export function RangePanel({ outcome, first, change }: { outcome: Outcome; first: Hours; change: (f: (r: Review) => Review) => void }) {
  const { low, high } = outcome.range;
  const gap = Math.round((high - low) * 10) / 10;

  return (
    <section className="measure" aria-labelledby="range-title">
      <div className="wrap measure-row">
        <div>
          <h2 id="range-title">Quote Range <span className="private">Only you see this</span></h2>
          <p className="range-now" aria-live="polite" data-testid="range">{low === high ? low : `${low} to ${high}`} <span>hours</span></p>
        </div>
        <p className="range-note">
          {gap > 0 ? <>The open points leave <strong>{gap} hours</strong> of doubt.</> : "No doubt left in the hours."}
          {(first.low !== low || first.high !== high) && <> It started at {first.low} to {first.high}.</>}
        </p>
        {/* The panel opens below the tape, so the tape can be seen moving. */}
        <Popover.Root>
          <Popover.Trigger className="second" aria-label="Change the hours"><SlidersHorizontalIcon aria-hidden size={18} /><span className="wide">Change the hours</span><span className="narrow">Hours</span></Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner className="popover-at" sideOffset={74} align="end" collisionPadding={12}>
              <Popover.Popup className="popover">
                <div className="popover-head">
                  <Popover.Title render={<h3 />}>Your hours</Popover.Title>
                  <Popover.Close className="icon" aria-label="Close"><XIcon aria-hidden size={18} /></Popover.Close>
                </div>
                <Popover.Description className="small">These are starter values, not advice, and the AI did not make them. Set your own smallest and largest hours for each part. Clients never see them.</Popover.Description>
                <ul className="hours">
                  {outcome.rows.map((r) => (
                    <li key={r.id}>
                      <span className="hours-name">{r.title}{r.open && <em> open</em>}</span>
                      <HoursInput name={r.title} value={r} onChange={(h) => change((x) => ({ ...x, hours: { ...x.hours, [r.id]: h } }))} />
                    </li>
                  ))}
                </ul>
                {outcome.rows.some((r) => r.changed) && (
                  <button className="second" onClick={() => change((x) => ({ ...x, hours: {} }))}>Go back to the starter hours</button>
                )}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
      <div className="bleed"><Tape now={outcome.range} first={first} label={`The job could take ${low} to ${high} hours. At first it was ${first.low} to ${first.high}.`} /></div>
    </section>
  );
}
