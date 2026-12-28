import { useState } from "react";
import type { Outcome } from "@/lib/decisions";
import { topic } from "@/lib/topics";
import type { Item, Review } from "@/lib/types";

interface Props {
  review: Review;
  outcome: Outcome;
  active: string | null;
  onPick: (id: string) => void;
  change: (f: (r: Review) => Review) => void;
}

export function Points({ review, outcome, active, onPick, change }: Props) {
  const [adding, setAdding] = useState("");
  const confirmed = review.items.filter((i) => i.label === "confirmed");
  const unclear = review.items.filter((i) => i.label === "unclear");
  const missing = outcome.decisions.filter((d) => d.open && (d.cause === "missing" || d.cause === "detail"));

  const relabel = (item: Item) =>
    change((r) => ({
      ...r,
      items: r.items.map((i) => (i.id !== item.id ? i
        : i.label === "confirmed" ? { ...i, label: "unclear", excluded: false, changedByYou: true, reason: "You marked this as unclear." }
        : { ...i, label: "confirmed", changedByYou: true, reason: undefined })),
    }));
  const remove = (item: Item) => change((r) => ({ ...r, items: r.items.filter((i) => i.id !== item.id) }));

  const row = (i: Item) => (
    <li key={i.id} data-point={i.id} className={`point${i.id === active ? " on" : ""}`}>
      <button className="quote" onClick={() => onPick(i.id)} title="Show in the message">
        <span className="point-title">{i.ignored ? "Not used" : topic(i.topic).title}{i.excluded && " (not wanted)"}{i.changedByYou && <em> Changed by you</em>}</span>
        <q>{i.quote}</q>
        {i.reason && <span className="reason">{i.reason}</span>}
      </button>
      <span className="point-actions">
        {!i.ignored && <button className="plain" onClick={() => relabel(i)}>{i.label === "confirmed" ? "Mark unclear" : "Mark confirmed"}</button>}
        <button className="plain" aria-label={`Remove “${i.quote}”`} onClick={() => remove(i)}>Remove</button>
      </span>
    </li>
  );

  return (
    <section aria-labelledby="points-title">
      <h2 id="points-title">What the message settles</h2>
      <div className="columns">
        <div className="column confirmed" data-testid="confirmed">
          <h3>Confirmed <span>{confirmed.length}</span></h3>
          <p className="column-note">Specific enough to build. In the client’s words.</p>
          {confirmed.length ? <ul>{confirmed.map(row)}</ul> : <p className="empty">Nothing here is specific enough yet.</p>}
        </div>
        <div className="column unclear" data-testid="unclear">
          <h3>Unclear <span>{unclear.length}</span></h3>
          <p className="column-note">Said, but two people could read it differently.</p>
          {unclear.length ? <ul>{unclear.map(row)}</ul> : <p className="empty">No vague wording found.</p>}
        </div>
        <div className="column missing" data-testid="missing">
          <h3>Missing <span>{missing.length}</span></h3>
          <p className="column-note">Not in the message. Nothing was filled in.</p>
          {missing.length ? (
            <ul>{missing.map((d) => (
              <li key={d.id} className="point"><span className="quote"><span className="point-title">{d.openTitle}</span>{d.items[0] && <span className="reason">For “{d.items[0].quote}”</span>}</span></li>
            ))}</ul>
          ) : <p className="empty">Every point on the list is covered.</p>}
        </div>
      </div>

      <form className="add" onSubmit={(e) => {
        e.preventDefault();
        const value = adding.trim();
        if (!value) return;
        change((r) => ({ ...r, additions: [...r.additions, { id: `${Date.now()}`, text: value }] }));
        setAdding("");
      }}>
        <label htmlFor="add-point">Add something the message leaves out</label>
        <div className="add-row">
          <input id="add-point" value={adding} maxLength={300} onChange={(e) => setAdding(e.target.value)} placeholder="Example: show opening times on every page" />
          <button className="second" type="submit" disabled={!adding.trim()}>Add</button>
        </div>
        {review.additions.length > 0 && (
          <ul className="additions">{review.additions.map((a) => (
            <li key={a.id}><span>{a.text} <em>Added by you</em></span>
              <button type="button" className="plain" aria-label={`Remove “${a.text}”`} onClick={() => change((r) => ({ ...r, additions: r.additions.filter((x) => x.id !== a.id) }))}>Remove</button></li>
          ))}</ul>
        )}
      </form>
    </section>
  );
}
