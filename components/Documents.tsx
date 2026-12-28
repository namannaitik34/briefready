import { Tabs } from "@base-ui/react/tabs";
import { useState } from "react";
import { briefText, checklistText, questionsText } from "@/lib/brief";
import type { Outcome } from "@/lib/decisions";
import type { Review } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { WhatsAppLink } from "./WhatsAppLink";

type Doc = "brief" | "checklist" | "questions";
/** What the user typed, and the generated text it was based on. */
export type Drafts = Partial<Record<Doc, { text: string; from: string }>>;

const NAMES: Record<Doc, string> = { brief: "Brief", checklist: "Checklist", questions: "Questions" };
const DOCS = Object.keys(NAMES) as Doc[];

export function Documents({ review, outcome, drafts, setDrafts }: {
  review: Review; outcome: Outcome; drafts: Drafts; setDrafts: (d: Drafts) => void;
}) {
  const [tab, setTab] = useState<Doc>("brief");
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

  return (
    <section aria-labelledby="docs-title">
      <h2 id="docs-title">Edit and copy</h2>
      <p className="section-note">Open points stay marked “To be confirmed”. Your hours are never included.</p>
      <Tabs.Root className="docs" value={tab} onValueChange={(v) => setTab(v as Doc)}>
        <Tabs.List className="tabs" aria-label="Documents" activateOnFocus>
          {DOCS.map((d) => <Tabs.Tab key={d} value={d} className="tab">{NAMES[d]}</Tabs.Tab>)}
        </Tabs.List>
        {DOCS.map((d) => (
          <Tabs.Panel key={d} value={d} tabIndex={-1}>
            {stale && (
              <div className="notice" role="status">
                You edited this text, and the review has changed since.
                <span className="notice-actions">
                  <button className="second" onClick={reset}>Use the new version</button>
                  <button className="plain" onClick={keep}>Keep mine</button>
                </span>
              </div>
            )}
            <textarea className="doc" aria-label={`${NAMES[d]} text`} spellCheck value={shown(d)} onChange={(e) => edit(e.target.value)}
              rows={Math.min(28, Math.max(8, shown(d).split("\n").length + 1))} />
            <div className="doc-actions">
              <CopyButton main text={shown(d)} label={`Copy ${NAMES[d].toLowerCase()}`} />
              {d === "questions" && shown(d).trim() && <WhatsAppLink text={shown(d)} />}
              <CopyButton text={`${shown("brief")}\n\n${shown("checklist")}`} label="Copy brief and checklist" />
              {draft && !stale && <button className="plain" onClick={reset}>Discard my edits</button>}
            </div>
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </section>
  );
}
