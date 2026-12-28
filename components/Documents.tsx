import { useId, useState } from "react";
import { briefText, checklistText, questionsText } from "@/lib/brief";
import type { Outcome } from "@/lib/decisions";
import type { Review } from "@/lib/types";
import { CopyButton } from "./CopyButton";

type Doc = "brief" | "checklist" | "questions";
/** What the user typed, and the generated text it was based on. */
export type Drafts = Partial<Record<Doc, { text: string; from: string }>>;

const NAMES: Record<Doc, string> = { brief: "Brief", checklist: "Checklist", questions: "Questions" };
const DOCS = Object.keys(NAMES) as Doc[];

export function Documents({ review, outcome, drafts, setDrafts }: {
  review: Review; outcome: Outcome; drafts: Drafts; setDrafts: (d: Drafts) => void;
}) {
  const [tab, setTab] = useState<Doc>("brief");
  const id = useId();
  const made: Record<Doc, string> = {
    brief: briefText(review, outcome),
    checklist: checklistText(review, outcome),
    questions: questionsText(outcome.questions),
  };
  const shown = (d: Doc) => drafts[d]?.text ?? made[d];
  const draft = drafts[tab];
  const stale = !!draft && draft.from !== made[tab];

  const edit = (text: string) => setDrafts({ ...drafts, [tab]: { text, from: draft?.from ?? made[tab] } });
  const reset = () => setDrafts({ ...drafts, [tab]: undefined });
  const keep = () => setDrafts({ ...drafts, [tab]: { text: draft!.text, from: made[tab] } });

  function move(e: React.KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = DOCS[(DOCS.indexOf(tab) + step + DOCS.length) % DOCS.length];
    setTab(next);
    document.getElementById(`${id}-${next}`)?.focus();
  }

  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Edit and copy</h2>
      <p className="section-note">Open points stay marked “To be confirmed”. Your hours are never included.</p>
      <div className="docs">
        <div className="tabs" role="tablist" aria-label="Documents" onKeyDown={move}>
          {DOCS.map((d) => (
            <button key={d} id={`${id}-${d}`} role="tab" aria-selected={d === tab} aria-controls={`${id}-panel`} tabIndex={d === tab ? 0 : -1} onClick={() => setTab(d)}>{NAMES[d]}</button>
          ))}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`}>
          {stale && (
            <div className="notice" role="status">
              You edited this text, and the review has changed since.
              <span className="notice-actions">
                <button className="second" onClick={reset}>Use the new version</button>
                <button className="plain" onClick={keep}>Keep mine</button>
              </span>
            </div>
          )}
          <textarea className="doc" aria-label={`${NAMES[tab]} text`} spellCheck value={shown(tab)} onChange={(e) => edit(e.target.value)}
            rows={Math.min(28, Math.max(8, shown(tab).split("\n").length + 1))} />
          <div className="doc-actions">
            <CopyButton main text={shown(tab)} label={`Copy ${NAMES[tab].toLowerCase()}`} />
            <CopyButton text={`${shown("brief")}\n\n${shown("checklist")}`} label="Copy brief and checklist" />
            {draft && !stale && <button className="plain" onClick={reset}>Discard my edits</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
