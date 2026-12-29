import type { Decision, Hours, Item, Job, Option, Review } from "./types";
import { pageCount } from "./checks";
import { HOURS_PER_PAGE, SETUP, TOPICS, type Topic } from "./topics";
import { BARE_BUDGET, MONEY, STYLE, toNumber } from "./words";

export const MAX_QUESTIONS = 5;
export const SETUP_ID = "setup";
const NOT_NEEDED: Option = { text: "Not needed", low: 0, high: 0 };
/** Asked about only when the job is a website. */
const SITE_ONLY = new Set(["pages", "features", "design", "content", "photos", "hosting"]);
const OTHER_WORDS: Record<string, string> = {
  business: "What does the business do, and who is this for?",
  design: "Can you share two or three examples you like?",
  deadline: "What date do you need this by, and is anything fixed to that date?",
};

export interface HourRow extends Hours {
  id: string;
  title: string;
  open: boolean;
  changed: boolean;
}

export interface Outcome {
  decisions: Decision[];
  rows: HourRow[];
  range: Hours;
  /** At most five. Contradictions come first, then the biggest effect on hours, then deadline and budget. */
  questions: Decision[];
  /** Open points that did not make the first five. */
  later: Decision[];
  job: Job;
  /** False for a repair, a platform, an app and so on. The hours are made for websites, so none should be shown. */
  site: boolean;
}

export function decide(r: Review): Outcome {
  const job = r.job ?? "website";
  const site = job === "website";
  const live = r.items.filter((i) => !i.ignored);
  const wanted = (id: string) => live.filter((i) => i.topic === id && !i.excluded);
  const ruledOut = (id: string) => live.some((i) => i.topic === id && i.excluded);
  const sure = (id: string) => wanted(id).length > 0 && wanted(id).every((i) => i.label === "confirmed");
  const stated = (id: string, words = /./) => wanted(id).some((i) => i.label === "confirmed" && words.test(i.quote)) && !wanted(id).some(disputed);
  const decisions: Decision[] = [];

  const add = (t: Topic, id: string, items: Item[], cause: Decision["cause"], hours: Hours) => {
    const answer = r.answers[id];
    const base = answer ?? hours;
    const own = r.hours[id];
    decisions.push({
      id, title: t.title, openTitle: t.openTitle ?? t.title, items, answer,
      question: ask(!site && OTHER_WORDS[t.id] ? { ...t, question: OTHER_WORDS[t.id] } : t, items, cause),
      options: !site ? [] : items.some(disputed) && t.isFeature ? [...(t.options ?? []), NOT_NEEDED] : (t.options ?? []),
      open: !!cause && !answer, cause, alwaysAsk: !!t.alwaysAsk,
      low: own?.low ?? base.low, high: own?.high ?? base.high,
    });
  };

  for (const t of TOPICS) {
    const open = t.open ?? { low: 0, high: 0 };
    const items = wanted(t.id);
    if (t.only) {
      if (t.only === job) add(t, t.id, [], "missing", open);
      continue;
    }
    if (!site && !items.length && (SITE_ONLY.has(t.id) || (job === "repair" && t.id === "revisions"))) continue;
    // Remarks on style or text in a repair ("we don't want a redesign") are no reason to ask about them.
    if (job === "repair" && (SITE_ONLY.has(t.id) || t.id === "revisions") && !r.answers[t.id]) continue;
    // A repair names the part that is broken. How that part should work is already decided.
    if (job === "repair" && (t.isFeature || t.id === "pages") && sure(t.id)) {
      add(t, t.id, items, undefined, open);
      continue;
    }

    if (t.id === "other" || t.id === "other_feature") {
      for (const i of items) {
        const cause = i.label === "unclear" ? "unclear" : t.hasDetail && !i.changedByYou ? "detail" : undefined;
        add(t, `${t.id}-${i.start}`, [i], cause, cause ? open : (t.settled ?? open));
      }
      continue;
    }
    if (t.id === "features") {
      if (!live.some((i) => !i.excluded && TOPICS.find((x) => x.id === i.topic)?.isFeature)) add(t, t.id, [], "missing", open);
      continue;
    }
    if (!items.length) {
      if (t.required && !ruledOut(t.id)) add(t, t.id, [], "missing", open);
      continue;
    }
    // "Add items to their cart" has already answered whether a simple order form would do.
    if (t.id === "ordering" && !ruledOut("payments") && !items.some(disputed) && stated("ordering", /\b(?:cart|basket|check-?out|complete (?:their |the )?purchases?|(?:buy|purchase)\b[^.!?]{0,30}\bonline)\b/i) && (stated("payments") || sure("ordering"))) {
      add(t, t.id, items, undefined, { low: 18, high: 24 });
      continue;
    }
    if (!sure(t.id)) {
      add(t, t.id, items, "unclear", open);
      continue;
    }

    // Everything the message says about this topic is Confirmed.
    if (t.id === "ordering" && stated("payments")) add(t, t.id, items, undefined, { low: 18, high: 24 });
    else if (t.id === "ordering" && ruledOut("payments")) add(t, t.id, items, undefined, { low: 4, high: 4 });
    // "A booking enquiry form, not a real booking system"
    else if (t.id === "booking" && ruledOut("booking")) add(t, t.id, items, undefined, { low: 4, high: 4 });
    else if (t.id === "login" && job === "platform") add(t, t.id, items, undefined, open);
    else if (t.id === "payments" && sure("ordering")) add(t, t.id, items, undefined, { low: 0, high: 0 });
    else if (t.hasDetail) add(t, t.id, items, "detail", open);
    else add(t, t.id, items, undefined, settledHours(t, items, open));
  }

  const setup = r.hours[SETUP_ID] ?? SETUP;
  const rows: HourRow[] = [
    { id: SETUP_ID, title: "Setup and launch", open: false, changed: SETUP_ID in r.hours, ...setup },
    ...decisions
      .filter((d) => d.high > 0 || d.id in r.hours || (d.cause && !d.alwaysAsk && d.id !== "approver"))
      .map((d) => ({ id: d.id, title: rowTitle(d), open: d.open, changed: d.id in r.hours, low: d.low, high: d.high })),
  ];
  const sum = (k: keyof Hours) => Math.round(rows.reduce((n, x) => n + x[k], 0) * 10) / 10;

  const gap = (d: Decision) => d.high - d.low;
  const first = (d: Decision) => TOPICS.some((t) => t.only && t.id === d.id);
  const openOnes = decisions.filter((d) => d.open);
  const always = openOnes.filter((d) => d.alwaysAsk);
  const ranked = openOnes.filter((d) => !d.alwaysAsk).sort((a, b) => Number(b.items.some(disputed)) - Number(a.items.some(disputed)) || Number(first(b)) - Number(first(a)) || gap(b) - gap(a));
  const room = MAX_QUESTIONS - always.length;

  return { decisions, rows, range: { low: sum("low"), high: sum("high") }, questions: [...ranked.slice(0, room), ...always], later: ranked.slice(room), job, site };
}

function rowTitle(d: Decision): string {
  return d.id.startsWith("other") && d.items[0] ? `${d.title}: ${d.items[0].quote}` : d.title;
}

function settledHours(t: Topic, items: Item[], open: Hours): Hours {
  if (items.some((i) => i.changedByYou)) return open;
  if (t.id === "pages") {
    const n = Math.max(...items.map((i) => pageCount(i.quote) ?? 0));
    if (n) return { low: n * HOURS_PER_PAGE, high: n * HOURS_PER_PAGE };
  }
  if (t.id === "revisions") {
    const n = toNumber(items[0].quote.match(/\w+/)?.[0] ?? "");
    if (n) return { low: n, high: n * 2 };
  }
  if (t.id === "hosting" && items.some((i) => /\b(?:need|new|move)\b/i.test(i.quote))) return { low: 2, high: 3 };
  return t.settled ?? open;
}

/** A question has to be quick to read, so a long quote is cut at a word. */
const short = (quote: string) => {
  const line = quote.replace(/\s+/g, " ").trim();
  return line.length <= 110 ? line : `${line.slice(0, 100).replace(/\W*\s\S*$/, "")}…`;
};
const disputed = (i: Item) => !!i.against && i.label === "unclear";
const IS_STYLE = new RegExp(`\\b(?:${STYLE}|like|jaise|similar|feel|look|vibe|dark|light|bright|fancy|best|quality|young|edgy)\\b`, "i");
const HAS_AMOUNT = new RegExp(`${MONEY}|${BARE_BUDGET.source}`, "i");

function ask(t: Topic, items: Item[], cause: Decision["cause"]): string {
  const q = t.question ?? `What should “${t.title}” mean in practice?`;
  const unclear = items.filter((i) => i.label === "unclear");
  const found = (t.id === "design" ? unclear.find((i) => IS_STYLE.test(i.quote)) : undefined)?.quote ?? unclear[0]?.quote ?? items[0]?.quote;
  const quote = found && short(found);
  if (!quote || cause === "missing") return q;
  if (t.id === "design" && unclear.some((i) => /\b(?:no|not|don['’]?t|without)\b[^.]*\b(?:templates?|themes?)\b/i.test(i.quote))) return `You wrote “${quote}”. Can you share two or three sites you like?`;
  // A remark about the old site is a reason for the job, not a style.
  if (t.id === "design" && !unclear.some((i) => IS_STYLE.test(i.quote))) return q;
  if ((t.id === "other_feature" || t.id === "other") && cause === "unclear") return `You wrote “${quote}”. Is this something you need in this project, and if so, what should it do?`;
  const no = items.find((i) => disputed(i) && i.ruledOut);
  if (no) return `You ruled out “${no.quote}” but also asked for “${no.against}”. Which is right?`;
  const split = items.find(disputed);
  if (split) return `You wrote “${split.quote}” in one place and “${split.against}” in another. Which is right?`;
  if (t.id === "budget" && /\b(?:no|not|don['’]?t|haven['’]?t|yet|discuss|undecided)\b/i.test(quote) && !HAS_AMOUNT.test(quote)) return `You wrote “${quote}”. Could you share even a rough range, so I can suggest something that fits?`;
  if (t.id === "deadline" && /\b(?:no (?:rush|hurry|urgency|deadline)|not urgent|whenever|no particular)\b/i.test(quote)) return `You wrote “${quote}”. Is there still a date it should be ready by?`;
  if (t.id === "budget" && /\brate\b/.test(items.find((i) => i.quote === found)?.reason ?? "")) return `You wrote “${quote}”. What total have you set aside for this?`;
  // "A fixed price for each stage" is what they want from us. It says nothing about their budget.
  if (t.id === "budget" && !HAS_AMOUNT.test(quote) && /\b(?:fixed|firm|separate\w*|breakdown|milestones?|per stage|agreed)\b/i.test(quote)) return q;
  if (t.id === "budget" && HAS_AMOUNT.test(quote)) return `You wrote “${quote}”. Is that the most you can spend on this project?`;
  return cause === "unclear" ? `You wrote “${quote}”. ${q}` : `About “${quote}”: ${q[0].toLowerCase()}${q.slice(1)}`;
}
