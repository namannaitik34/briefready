"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReviewReply } from "@/app/api/review/route";
import { decide } from "@/lib/decisions";
import { mask } from "@/lib/mask";
import { buildReview, looksLikeWebsite, MAX_LENGTH, MIN_LENGTH } from "@/lib/review";
import { SAMPLES } from "@/lib/samples";
import type { Hours, Review } from "@/lib/types";
import { Documents, type Drafts } from "./Documents";
import { Points } from "./Points";
import { Questions } from "./Questions";
import { RangePanel } from "./RangePanel";
import { RequestText } from "./RequestText";

interface Work {
  review: Review;
  past: Review[];
  first: Hours;
  reply: Pick<ReviewReply, "mode" | "why">;
  drafts: Drafts;
}

const SAVED = "briefready-draft-1";
const WAIT_MS = 45_000;

async function readWithAi(message: string, signal: AbortSignal): Promise<ReviewReply> {
  try {
    const res = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: mask(message) }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(WAIT_MS)]),
    });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch {
    return { mode: "basic", why: "failed", candidates: [] };
  }
}

export function Workspace() {
  const [text, setText] = useState("");
  const [work, setWork] = useState<Work | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const running = useRef<AbortController | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  // The draft lives in this browser tab only, so a refresh does not lose work.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SAVED) ?? "null");
      if (saved?.work?.review?.items) setWork(saved.work);
      if (typeof saved?.text === "string") setText(saved.text);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(SAVED, JSON.stringify({ text, work: work && { ...work, past: [] } }));
    } catch {}
  }, [ready, text, work]);

  const outcome = useMemo(() => (work ? decide(work.review) : null), [work]);

  async function start(message: string) {
    const trimmed = message.trim();
    if (trimmed.length < MIN_LENGTH) return setError("Paste the client's message first. A sentence or two is enough.");
    if (trimmed.length > MAX_LENGTH) return setError(`That is ${trimmed.length.toLocaleString("en-IN")} characters. The limit is ${MAX_LENGTH.toLocaleString("en-IN")}, so paste the part about the project.`);
    setError("");
    setReading(true);
    running.current?.abort();
    const mine = (running.current = new AbortController());
    const reply = await readWithAi(trimmed, mine.signal);
    if (mine.signal.aborted) return;
    const { review } = buildReview(trimmed, reply.candidates);
    setWork({ review, past: [], first: decide(review).range, reply, drafts: {} });
    setActive(null);
    setReading(false);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => resultHeading.current?.focus());
  }

  function cancel() {
    running.current?.abort();
    setReading(false);
  }

  const change = (next: (r: Review) => Review) =>
    setWork((w) => w && { ...w, review: next(w.review), past: [...w.past.slice(-19), w.review] });
  const undo = () => setWork((w) => (w?.past.length ? { ...w, review: w.past.at(-1)!, past: w.past.slice(0, -1) } : w));

  function restart(keepText: boolean) {
    setWork(null);
    if (!keepText) setText("");
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <header className="top">
        <div className="wrap top-row">
          <span className="logo">BriefReady</span>
          {work ? (
            <div className="top-actions">
              <button className="ghost" onClick={undo} disabled={!work.past.length}>Undo</button>
              <button className="ghost" onClick={() => restart(false)}>New request</button>
            </div>
          ) : <span className="top-note">For website projects</span>}
        </div>
      </header>

      {!work && (
        <main className="wrap start">
          <h1>Know what you’re quoting before you quote it</h1>
          <p className="lead">Paste a client’s message. See what they decided, what is still unclear, and the few questions that change your quote most.</p>
          <form onSubmit={(e) => { e.preventDefault(); start(text); }}>
            <label htmlFor="request">The client’s message</label>
            <textarea
              id="request" rows={8} value={text} disabled={reading} aria-invalid={!!error} aria-describedby="request-note"
              placeholder="Example: Build a modern website for my shop quickly. A few pages, and people should be able to order."
              onChange={(e) => { setText(e.target.value); setError(""); }}
            />
            {error && <p className="error" role="alert">{error}</p>}
            <div className="start-actions">
              <button className="main" type="submit" disabled={reading || !ready}>{reading ? "Reading the message…" : "Review this message"}</button>
              {reading && <button className="plain" type="button" onClick={cancel}>Cancel</button>}
            </div>
            <p id="request-note" className="small">Your text goes to an AI provider, Adaption, which has its own terms. Phone numbers and email addresses are hidden first, but please remove anything else private. BriefReady does not store the message.</p>
          </form>
          <section className="samples" aria-labelledby="samples-title">
            <h2 id="samples-title">Or try an invented example</h2>
            <div className="sample-row">
              {SAMPLES.map((s) => (
                <button key={s.id} className="sample" disabled={reading || !ready} onClick={() => { setText(s.text); start(s.text); }}>
                  <strong>{s.name}</strong>
                  <span>{s.text}</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {work && outcome && (
        <main className="wrap review">
          <h1 className="sr-only" ref={resultHeading} tabIndex={-1}>Review of the client’s message</h1>
          <aside className="left">
            <RequestText review={work.review} active={active} onPick={setActive} onEdit={() => { setText(work.review.message); restart(true); }} />
            <RangePanel outcome={outcome} first={work.first} change={change} />
          </aside>
          <div className="right">
            {work.reply.mode === "basic" && (
              <p className="notice" role="status">
                <strong>Basic check.</strong>{" "}
                {work.reply.why === "busy" ? "The AI has reached its limit for now" : work.reply.why === "not_set_up" ? "The AI is not connected" : "The AI could not be reached"}
                , so only the built-in rules read this message. They can miss points, so read the message yourself too.
              </p>
            )}
            {!looksLikeWebsite(work.review.message) && (
              <p className="notice">This version is made for website projects. The message does not mention a site, so the missing points may not fit.</p>
            )}
            <Points review={work.review} outcome={outcome} active={active} onPick={setActive} change={change} />
            <Questions review={work.review} outcome={outcome} change={change} />
            <Documents review={work.review} outcome={outcome} drafts={work.drafts}
              setDrafts={(drafts) => setWork((w) => w && { ...w, drafts })} />
          </div>
          {/* Phones only: the range stays in view while answering. Screen readers use the panel above. */}
          <p className="mini" aria-hidden="true">Quote Range <strong>{outcome.range.low === outcome.range.high ? outcome.range.low : `${outcome.range.low} to ${outcome.range.high}`} hours</strong></p>
        </main>
      )}
      <footer className="wrap foot">Made by team beluga for the HackTheFuture Hackathon, 2026. A matching quote shows what the client wrote, not what they meant. Labels can be wrong, so check them before you send anything.</footer>
    </>
  );
}
