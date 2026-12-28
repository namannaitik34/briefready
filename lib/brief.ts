import type { Outcome } from "./decisions";
import type { Decision, Item, Review } from "./types";
import { topic } from "./topics";

const TBC = "To be confirmed";
const quoted = (items: Item[]) => items.map((i) => `“${i.quote}”`).join(", ");

/** One message the freelancer can send. It never mentions hours. */
export function questionsText(asked: Decision[]): string {
  if (!asked.length) return "";
  return [
    "Hi, thanks for the details. Before I give you a time and a price, could you help me with these?",
    "",
    ...asked.map((d, i) => `${i + 1}. ${d.question}`),
    "",
    "A short reply to each number is enough.",
  ].join("\n");
}

/**
 * The brief. Confirmed lines quote the client. Anything the freelancer typed is
 * marked, and every open point says so. Hours are private and never appear.
 */
export function briefText(r: Review, out: Outcome): string {
  const lines: string[] = ["PROJECT BRIEF (DRAFT)", ""];
  const section = (title: string, body: string[]) => {
    if (body.length) lines.push(title, ...body.map((b) => `- ${b}`), "");
  };
  const live = r.items.filter((i) => !i.ignored);

  const confirmed = live.filter((i) => i.label === "confirmed" && !i.excluded);
  section("CONFIRMED BY THE CLIENT", group(confirmed).map(([title, items]) =>
    `${title}: ${quoted(items)}${items.some((i) => i.changedByYou) ? " (Marked confirmed by you)" : ""}`));
  section("ANSWERED SINCE", out.decisions.filter((d) => d.answer).map((d) => `${d.openTitle}: ${d.answer!.text} (Added by you)`));
  section("ADDED TO THE BRIEF", r.additions.filter((a) => a.text.trim()).map((a) => `${a.text.trim()} (Added by you)`));
  section("NOT INCLUDED", live.filter((i) => i.excluded).map((i) => `${topic(i.topic).title}: the client ruled out “${i.quote}”`));
  section("TO BE CONFIRMED", out.decisions.filter((d) => d.open).map((d) =>
    d.cause === "unclear" ? `${d.openTitle}: ${TBC}. The client wrote ${quoted(d.items.filter((i) => i.label === "unclear"))}`
      : d.cause === "detail" ? `${d.openTitle} (${quoted(d.items)}): ${TBC}`
      : `${d.openTitle}: ${TBC}`));

  lines.push("ORIGINAL REQUEST", ...r.message.trim().split("\n").map((l) => `> ${l}`));
  return lines.join("\n");
}

const DELIVERS = new Set(["pages", "contact_form", "ordering", "payments", "booking", "login", "blog", "gallery", "languages", "integration", "other_feature", "seo"]);
const CLIENT_GIVES = new Set(["content", "photos", "brand"]);

export function checklistText(r: Review, out: Outcome): string {
  const live = r.items.filter((i) => !i.ignored && !i.excluded && i.label === "confirmed");
  const waiting = (items: Item[]) => {
    const d = out.decisions.find((x) => x.open && x.items.some((i) => items.includes(i)));
    return d ? ` (${lower(d.openTitle)}: to be confirmed)` : "";
  };
  const lines: string[] = [];
  const section = (title: string, body: string[]) => {
    if (body.length) lines.push(title, ...body.map((b) => `[ ] ${b}`), "");
  };
  section("DELIVERABLES", [
    ...group(live.filter((i) => DELIVERS.has(i.topic))).map(([title, items]) => `${title}: ${quoted(items)}${waiting(items)}`),
    ...out.decisions.filter((d) => d.answer && !d.alwaysAsk && d.id !== "approver").map((d) => `${d.openTitle}: ${d.answer!.text} (Added by you)`),
    ...r.additions.filter((a) => a.text.trim()).map((a) => `${a.text.trim()} (Added by you)`),
  ]);
  section("NEEDED FROM THE CLIENT", group(live.filter((i) => CLIENT_GIVES.has(i.topic))).map(([title, items]) => `${title}: ${quoted(items)}`));
  section("SETTLE BEFORE STARTING", out.decisions.filter((d) => d.open).map((d) => d.openTitle + (d.id.startsWith("other") && d.items[0] ? `: ${quoted(d.items)}` : "")));
  return lines.join("\n").trim();
}

function group(items: Item[]): [string, Item[]][] {
  const by = new Map<string, Item[]>();
  for (const i of items) {
    const title = topic(i.topic).title;
    by.set(title, [...(by.get(title) ?? []), i]);
  }
  return [...by];
}

const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
