import { Collapsible } from "@base-ui/react/collapsible";
import { CaretDownIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { questionsText } from "@/lib/brief";
import type { Outcome } from "@/lib/decisions";
import type { Answer, Decision, Review } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { HoursInput } from "./HoursInput";
import { WhatsAppLink } from "./WhatsAppLink";

export function Questions({ review, outcome, change }: { review: Review; outcome: Outcome; change: (f: (r: Review) => Review) => void }) {
  const answered = outcome.decisions.filter((d) => d.answer);
  const { questions, later } = outcome;

  const answer = (d: Decision, a: Answer) =>
    change((r) => {
      const { [d.id]: _, ...hours } = r.hours;
      return { ...r, answers: { ...r.answers, [d.id]: a }, hours };
    });
  const clear = (d: Decision) =>
    change((r) => {
      const { [d.id]: _a, ...answers } = r.answers;
      const { [d.id]: _h, ...hours } = r.hours;
      return { ...r, answers, hours };
    });

  return (
    <section aria-labelledby="questions-title">
      <div className="card-head">
        <h2 id="questions-title">Ask these first</h2>
        {questions.length > 0 && (
          <div className="head-actions">
            <CopyButton text={questionsText(questions)} label="Copy questions" />
            <WhatsAppLink text={questionsText(questions)} />
          </div>
        )}
      </div>
      {questions.length > 0 ? (
        <>
          <p className="section-note">{outcome.site ? "The questions that move your hours most come first, then the deadline and budget. Add each reply here and watch the range." : "Add each reply here and it goes into the brief."}</p>
          <ol className="questions">{questions.map((d) => <Question key={d.id} d={d} site={outcome.site} answer={answer} />)}</ol>
        </>
      ) : <p className="section-note">No open questions. The brief below is ready to check.</p>}

      {later.length > 0 && (
        <Collapsible.Root className="later">
          <Collapsible.Trigger className="plain"><CaretDownIcon aria-hidden size={16} />{later.length} more you can ask later</Collapsible.Trigger>
          <Collapsible.Panel><ul className="questions">{later.map((d) => <Question key={d.id} d={d} site={outcome.site} answer={answer} />)}</ul></Collapsible.Panel>
        </Collapsible.Root>
      )}

      {answered.length > 0 && (
        <div className="answered">
          <h3>Answered</h3>
          <ul>{answered.map((d) => (
            <li key={d.id}>
              <span><strong>{d.openTitle}:</strong> {d.answer!.text} <em>Added by you</em></span>
              <span className="answered-side">
                {outcome.site && (d.high > 0 || d.answer!.high > 0) ? <><HoursInput name={d.openTitle} value={d} onChange={(h) => change((r) => ({ ...r, hours: { ...r.hours, [d.id]: h } }))} /> hours</> : null}
                <button className="plain" aria-label={`Reopen “${d.openTitle}”`} onClick={() => clear(d)}>Reopen</button>
              </span>
            </li>
          ))}</ul>
        </div>
      )}
    </section>
  );
}

function Question({ d, site, answer }: { d: Decision; site: boolean; answer: (d: Decision, a: Answer) => void }) {
  const [text, setText] = useState("");
  const gap = Math.round((d.high - d.low) * 10) / 10;
  return (
    <li>
      <p className="question">{d.question}</p>
      {site && gap > 0 && <span className="gap" title="How far this one answer could move your hours">{gap} hours of doubt</span>}
      <form className="answer" onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) answer(d, { text: text.trim(), low: d.low, high: d.high });
      }}>
        {d.options.map((o) => <button key={o.text} type="button" className="chip" onClick={() => answer(d, o)}>{o.text}</button>)}
        <span className="answer-own">
          <input aria-label={`Client's answer: ${d.openTitle}`} value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder={d.options.length ? "Or type their answer" : "Type their answer"} />
          <button className="second" type="submit" disabled={!text.trim()}>Save</button>
        </span>
      </form>
    </li>
  );
}
