"use client";

import { ArrowCounterClockwiseIcon, PlusIcon, WarningIcon } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReviewReply } from "@/app/api/review/route";
import { decide } from "@/lib/decisions";
import { mask } from "@/lib/mask";
import { buildReview, MAX_LENGTH, MIN_LENGTH } from "@/lib/review";
import type { Hours, Review } from "@/lib/types";
import { Documents, type Drafts } from "./Documents";
import { Points } from "./Points";
import { Questions } from "./Questions";
import { RangePanel } from "./RangePanel";
import { RequestText } from "./RequestText";
import { Start } from "./Start";

interface Work {
  review: Review;
  past: Review[];
  first: Hours;
  reply: Pick<ReviewReply, "mode" | "why">;
  drafts: Drafts;
}

const SAVED = "briefready-draft-1";
const WAIT_MS = 14_000;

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
  const newResult = useRef(false);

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

  // Screen readers and keyboards start at the result, in the same moment it appears. Any later could steal focus.
  useEffect(() => {
    if (!work || !newResult.current) return;
    newResult.current = false;
    resultHeading.current?.focus({ preventScroll: true });
  }, [work]);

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
    const { review } = buildReview(trimmed, reply.candidates, reply.job);
    setWork({ review, past: [], first: decide(review).range, reply, drafts: {} });
    setActive(null);
    setReading(false);
    window.scrollTo({ top: 0 });
    newResult.current = true;
  }

  function cancel() {
    running.current?.abort();
    setReading(false);
  }

  /** A phrase leads to its point in the list, and a point leads back to its phrase. */
  function pick(id: string, to: "mark" | "point") {
    setActive(id);
    document.querySelector(`[data-${to}~="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" });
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
      <header className="wrap top">
        <span className="logo">BriefReady</span>
        {work ? (
          <div className="top-actions">
            <button className="plain" onClick={undo} disabled={!work.past.length}><ArrowCounterClockwiseIcon aria-hidden size={18} />Undo</button>
            <button className="plain" onClick={() => restart(false)}><PlusIcon aria-hidden size={18} />New request</button>
          </div>
        ) : <span className="top-note">For website projects</span>}
      </header>

      {!work && <Start text={text} setText={(t) => { setText(t); setError(""); }} reading={reading} ready={ready} error={error} onStart={start} onCancel={cancel} />}

      {work && outcome && (
        <main>
          <h1 className="sr-only" ref={resultHeading} tabIndex={-1}>Review of the client’s message</h1>
          <div className="wrap review">
            <aside className="left">
              <RequestText review={work.review} active={active} onPick={(id) => pick(id, "point")} onEdit={() => { setText(work.review.message); restart(true); }} />
              <RangePanel outcome={outcome} first={work.first} change={change} />
            </aside>
            <div className="right">
              {work.reply.mode === "basic" && (
                <p className="notice" role="status">
                  <WarningIcon aria-hidden size={20} />
                  <span><strong>Basic check.</strong>{" "}
                  {work.reply.why === "busy" ? "The AI has reached its limit for now" : work.reply.why === "not_set_up" ? "The AI is not connected" : "The AI could not be reached"}
                  , so only the built-in rules read this message. They can miss points, so read the message yourself too.</span>
                </p>
              )}
              {!outcome.site && (
                <p className="notice"><WarningIcon aria-hidden size={20} /><span>This version is made for building websites, and this message seems to ask for something else. The labels still hold, but no hours are shown, and the questions are about the job itself.</span></p>
              )}
              <Points review={work.review} outcome={outcome} active={active} onPick={(id) => pick(id, "mark")} change={change} />
              <Questions review={work.review} outcome={outcome} change={change} />
              <Documents review={work.review} outcome={outcome} drafts={work.drafts}
                setDrafts={(drafts) => setWork((w) => w && { ...w, drafts })} />
            </div>
            {/* Phones only: the range stays in view while answering. Screen readers use the panel above. */}
            {outcome.site && <p className="mini" aria-hidden="true">Quote Range <strong>{outcome.range.low === outcome.range.high ? outcome.range.low : `${outcome.range.low} to ${outcome.range.high}`} hours</strong></p>}
          </div>
        </main>
      )}
      <footer className="wrap foot"><span>Made by team beluga for the HackTheFuture Hackathon, 2026. A matching quote shows what the client wrote, not what they meant. Labels can be wrong, so check them before you send anything.</span></footer>
    </>
  );
}
