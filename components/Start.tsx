import { ArrowRightIcon } from "@phosphor-icons/react";
import { decide } from "@/lib/decisions";
import { buildReview } from "@/lib/review";
import { SAMPLES } from "@/lib/samples";
import { Tape } from "./Tape";

/** The bakery example, worked out by the same code that runs a real review, so the numbers on this page can't go stale. */
const example = (() => {
  let review = buildReview(SAMPLES[0].text, []).review;
  const first = decide(review).range;
  const steps: { id: string; title: string; answer: string; from: number; to: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const before = decide(review);
    const d = before.questions.find((q) => q.options.length);
    if (!d) break;
    review = { ...review, answers: { ...review.answers, [d.id]: d.options[0] } };
    steps.push({ id: d.id, title: d.openTitle, answer: d.options[0].text, from: before.range.high, to: decide(review).range.high });
  }
  return { first, last: decide(review).range, steps };
})();

export function Start({ text, setText, reading, ready, error, onStart, onCancel }: {
  text: string; setText: (t: string) => void; reading: boolean; ready: boolean; error: string; onStart: (t: string) => void; onCancel: () => void;
}) {
  const { first, last, steps } = example;
  return (
    <main>
      <div className="wrap start">
        <div className="pitch">
          <h1>Know what you’re quoting before you quote it</h1>
          <p className="lead">Paste a client’s message. See what they decided, what is still unclear, and the few questions that change your quote most.</p>
          <section className="samples" aria-labelledby="samples-title">
            <h2 id="samples-title">No message to hand? Try an invented one</h2>
            <ul>
              {SAMPLES.map((s) => (
                <li key={s.id}>
                  <button disabled={reading || !ready} onClick={() => { setText(s.text); onStart(s.text); }}>
                    <span>{s.name}</span><ArrowRightIcon aria-hidden size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <form className={`composer${reading ? " reading" : ""}`} onSubmit={(e) => { e.preventDefault(); onStart(text); }}>
          <label htmlFor="request">The client’s message</label>
          <textarea
            id="request" rows={8} value={text} disabled={reading} aria-invalid={!!error} aria-describedby="request-note"
            placeholder="Build a modern website for my shop quickly. A few pages, and people should be able to order."
            onChange={(e) => setText(e.target.value)}
          />
          {error && <p className="error" role="alert">{error}</p>}
          <div className="composer-foot">
            <button className="main" type="submit" disabled={reading || !ready}>{reading ? "Reading the message…" : "Review this message"}</button>
            {reading && <button className="plain" type="button" onClick={onCancel}>Cancel</button>}
          </div>
          <p id="request-note" className="small">Your text goes to an AI provider, Adaption, which has its own terms. Phone numbers and email addresses are hidden first, but please remove anything else private. BriefReady does not store the message.</p>
        </form>
      </div>

      <section className="example" aria-labelledby="example-title">
        <div className="wrap">
          <h2 id="example-title">Three answers took the bakery example from {first.high} hours at most to {last.high}</h2>
        </div>
        <div className="bleed"><Tape now={last} first={first} label={`The bakery example starts at ${first.low} to ${first.high} hours. After three answers it is ${last.low} to ${last.high}.`} /></div>
        <ol className="wrap cuts">
          {steps.map((s) => (
            <li key={s.id}>
              <span className="cut-title">{s.title}</span>
              <span className="cut-answer">{s.answer}</span>
              <span className="cut-hours"><s>{s.from}</s> {s.to} hours</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
