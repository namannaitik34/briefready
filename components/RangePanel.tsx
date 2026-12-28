import { Collapsible } from "@base-ui/react/collapsible";
import { useState } from "react";
import type { Outcome } from "@/lib/decisions";
import type { Hours, Job, Review } from "@/lib/types";
import { HoursInput } from "./HoursInput";
import { Price } from "./Price";
import { Tape } from "./Tape";

const NO_HOURS: Record<Job, string> = {
  website: "",
  repair: "This reads like a small fix or change. The starter hours are for building a whole website, so look at the problem first and then quote.",
  platform: "This reads like a large platform with several kinds of users. The starter hours are for ordinary websites and would be far too low.",
  app: "This reads like a phone app. The starter hours are made for websites, so a number here would be a guess.",
  other: "This does not read like a website project. The starter hours are made for websites, so a number here would be a guess.",
};

export function RangePanel({ outcome, first, change }: { outcome: Outcome; first: Hours; change: (f: (r: Review) => Review) => void }) {
  const [editing, setEditing] = useState(false);
  const { low, high } = outcome.range;
  const gap = Math.round((high - low) * 10) / 10;

  if (!outcome.site) return (
    <section className="range" aria-labelledby="range-title">
      <h2 id="range-title">Quote Range</h2>
      <p className="no-hours">No hours for this one</p>
      <p className="range-note">{NO_HOURS[outcome.job]}</p>
      <button className="ghost" onClick={() => change((r) => ({ ...r, job: "website" }))}>Show website hours anyway</button>
    </section>
  );

  return (
    <section className="range" aria-labelledby="range-title">
      <div className="card-head">
        <h2 id="range-title">Quote Range</h2>
        <span className="private">Only you see this</span>
      </div>
      <p className="range-now" aria-live="polite" data-testid="range">{low === high ? low : `${low} to ${high}`} <span>hours</span></p>
      <Tape small now={outcome.range} first={first} label={`The job could take ${low} to ${high} hours. At first it was ${first.low} to ${first.high}.`} />
      <p className="range-note">
        {gap > 0 ? <>The open points leave <strong>{gap} hours</strong> of doubt.</> : "No doubt left in the hours."}
        {(first.low !== low || first.high !== high) && <> It started at {first.low} to {first.high}.</>}
      </p>
      <Price outcome={outcome} />
      <Collapsible.Root open={editing} onOpenChange={setEditing}>
        <Collapsible.Trigger className="ghost">{editing ? "Hide the hours" : "Change the hours"}</Collapsible.Trigger>
        <Collapsible.Panel>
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
        </Collapsible.Panel>
      </Collapsible.Root>
      <Collapsible.Root className="explain">
        <Collapsible.Trigger className="plain">How are these hours worked out?</Collapsible.Trigger>
        <Collapsible.Panel>
          <ul>
            <li>The job is split into parts, such as pages, style and orders. Each part has a smallest and a largest number of hours.</li>
            <li>A clear answer from the client brings the two numbers closer. An open point keeps them apart.</li>
            <li>All the smallest numbers added together start the range. All the largest end it.</li>
            <li>The AI only finds words in the message and never sets hours. These are starter numbers, so change them to match how you work.</li>
          </ul>
        </Collapsible.Panel>
      </Collapsible.Root>
    </section>
  );
}
