import type { Decision, Hours, Item, Option, Review } from "./types";
import { pageCount } from "./checks";
import { HOURS_PER_PAGE, SETUP, TOPICS, type Topic } from "./topics";
import { toNumber } from "./words";

export const MAX_QUESTIONS = 5;
export const SETUP_ID = "setup";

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
  /** At most five, biggest effect on hours first, then deadline and budget. */
  questions: Decision[];
  /** Open points that did not make the first five. */
  later: Decision[];
}

export function decide(r: Review): Outcome {
  const live = r.items.filter((i) => !i.ignored);
  const wanted = (id: string) => live.filter((i) => i.topic === id && !i.excluded);
  const ruledOut = (id: string) => live.some((i) => i.topic === id && i.excluded);
  const sure = (id: string) => wanted(id).length > 0 && wanted(id).every((i) => i.label === "confirmed");
  const decisions: Decision[] = [];

  const add = (t: Topic, id: string, items: Item[], cause: Decision["cause"], hours: Hours) => {
    const answer = r.answers[id];
    const base = answer ?? hours;
    const own = r.hours[id];
    decisions.push({
      id, title: t.title, openTitle: t.openTitle ?? t.title, items, answer,
      question: ask(t, items, cause), options: (t.options ?? []) as Option[],
      open: !!cause && !answer, cause, alwaysAsk: !!t.alwaysAsk,
      low: own?.low ?? base.low, high: own?.high ?? base.high,
    });
  };

  for (const t of TOPICS) {
    const open = t.open ?? { low: 0, high: 0 };
    const items = wanted(t.id);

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
    if (!sure(t.id)) {
      add(t, t.id, items, "unclear", open);
      continue;
    }

    // Everything the message says about this topic is Confirmed.
    if (t.id === "ordering" && sure("payments")) add(t, t.id, items, undefined, { low: 18, high: 24 });
    else if (t.id === "ordering" && ruledOut("payments")) add(t, t.id, items, undefined, { low: 4, high: 4 });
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
  const openOnes = decisions.filter((d) => d.open);
  const always = openOnes.filter((d) => d.alwaysAsk);
  const ranked = openOnes.filter((d) => !d.alwaysAsk).sort((a, b) => gap(b) - gap(a));
  const room = MAX_QUESTIONS - always.length;

  return { decisions, rows, range: { low: sum("low"), high: sum("high") }, questions: [...ranked.slice(0, room), ...always], later: ranked.slice(room) };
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

function ask(t: Topic, items: Item[], cause: Decision["cause"]): string {
  const q = t.question ?? `What should “${t.title}” mean in practice?`;
  const quote = items.find((i) => i.label === "unclear")?.quote ?? items[0]?.quote;
  if (!quote || cause === "missing") return q;
  return cause === "unclear" ? `You wrote “${quote}”. ${q}` : `About “${quote}”: ${q[0].toLowerCase()}${q.slice(1)}`;
}
