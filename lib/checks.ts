import type { Candidate, Item } from "./types";
import { sentenceAround, sentences } from "./rules";
import { clauseAt, locate } from "./text";
import { isTopic, topic } from "./topics";
import { APPROVAL, APPROX, DATE, HEDGE, INSTRUCTION, MONEY, NUMWORD, STYLE, toNumber } from "./words";

const has = (src: string) => new RegExp(src, "i");
const HAS_DATE = has(`\\b${DATE}`);
const HAS_MONEY = has(`${MONEY}|\\d{1,3}(?:,\\d{2,3})+`);
const HAS_PERSON = /\b(?:i|we|you|my|our|the client)\b/i;
const NEGATION = /\b(?:don['’]?t|do not|does not|doesn['’]?t|no|not|cannot|can['’]?t|haven['’]?t|without|never|nahi)\b/i;
const NEGATED_BEFORE = /\b(?:no|not|don['’]?t|do not|without|never|no need (?:for|of))\b(?:\s+[\w’']+){0,3}\s*$/i;
const NEGATED_AFTER = /^\s*(?:is |are )?(?:nahi|not (?:needed|required|wanted|necessary))/i;
const ONLY_STYLE = has(`^(?:(?:a|an|very|really|super|thoda|bit|and|&|,|look|feel|design|style|${STYLE})\\s*)+$`);
const CAN_EXCLUDE = new Set(["photos", "brand", "hosting"]);

/** How many pages a quote states, if it states one number. */
export function pageCount(quote: string): number | undefined {
  if (/\blanding page\b/i.test(quote)) return 1;
  const nums = [...quote.matchAll(new RegExp(`\\b(\\d{1,3}|single|${NUMWORD})\\b`, "gi"))].map((m) => toNumber(m[1]));
  if (nums.length === 1) return nums[0];
  if (nums.length === 0) {
    const names = quote.split(/\s*(?:,|&|\/|\band\b)\s*/i).filter(Boolean);
    if (names.length >= 3) return names.length;
  }
  return undefined;
}

/** Why a phrase can't be Confirmed for its topic, or undefined if it states something checkable. */
function vagueFor(id: string, quote: string, clause: string): string | undefined {
  switch (id) {
    case "design":
      if (/\b(?:theme|template|figma)\b/i.test(quote)) return;
      return /\b(?:like|jaise|similar to|inspired by|same as)\b/i.test(quote)
        ? "Names an example, but not which parts to copy."
        : "Style words mean different things to different people.";
    case "pages":
      if (APPROX.test(clause)) return "The number is approximate.";
      if (pageCount(quote) !== undefined) return;
      return /\d|\bor\b|\bto\b/i.test(quote) ? "Gives more than one number." : "No number of pages.";
    case "deadline":
      if (HAS_DATE.test(quote)) return;
      return /\b(?:in|within|next|this|from)\b/i.test(quote) ? "Counts from a day the message does not give." : "No exact date.";
    case "budget":
      if (!HAS_MONEY.test(quote)) return "No amount.";
      return APPROX.test(clause) ? "The amount is approximate or flexible." : undefined;
    case "content":
    case "photos":
      if (NEGATION.test(quote)) return "Says what is not available, but not who will supply it.";
      return HAS_PERSON.test(quote) ? undefined : "Does not say who will supply this.";
    case "approver":
      return HAS_PERSON.test(quote) ? undefined : "Does not say who.";
    case "revisions":
      return new RegExp(`\\b(?:\\d|${NUMWORD})\\b`, "i").test(quote) ? undefined : "No number of rounds.";
    case "hosting":
      return /\b(?:have|has|own|bought|need|move|new)\b/i.test(quote) ? undefined : "Does not say who has it.";
    case "languages":
      return /\b(?:multi-?lingual|bilingual)\b/i.test(quote) ? "Does not say which languages." : undefined;
    case "other_feature":
      if (/^\d/.test(quote) && /\b(?:around|about|approx\w*|roughly|nearly|almost|over)\s*$/i.test(clause.slice(0, clause.indexOf(quote)))) return "The number is approximate.";
      return ONLY_STYLE.test(quote) ? "Too general to build from." : undefined;
    default:
      return ONLY_STYLE.test(quote) ? "Too general to build from." : undefined;
  }
}

/** Topics where plain code can test the words, so the model's own view of vagueness is not needed. */
const CODE_DECIDES = new Set(["pages", "deadline", "budget", "revisions"]);

function reasonAgainst(c: Candidate, message: string, start: number, end: number, exact: boolean): string | undefined {
  const quote = message.slice(start, end);
  const span = clauseAt(message, start, end);
  const clause = message.slice(span.start, span.end);
  const after = message.slice(end, end + 28);
  const sentence = sentenceAround(message, start);

  if (!exact) return "The AI changed these words, so this is the closest match. Check it.";
  if (c.kind === "approval_claim" || APPROVAL.test(clause))
    return /unlimited/i.test(clause) ? "No limit is stated. Agree a number before you quote." : "The message says this was agreed. Check it with the person who agreed.";
  const vague = vagueFor(c.topic, quote, clause);
  if (vague) return vague;
  if (HEDGE.test(clause)) return "Said as a maybe, not as a decision.";
  if (/^[\s,]*(?:or|maybe|perhaps|ideally|if)\b/i.test(after)) return "The message leaves this open.";
  if (/\?\s*$/.test(sentence) && /^(?:do|should|is it|would it|are)\b/i.test(sentence)) return "Asked as a question, not decided.";
  if (CODE_DECIDES.has(c.topic)) return;
  if (c.kind === "vague") return "Not specific enough to build from.";
  if (c.kind === "conditional") return "Depends on something that is not settled.";
}

/**
 * Turns proposed phrases into labelled items. The caller may be an AI model or
 * the pattern rules: neither can set a label. Only this code does.
 */
export function settle(message: string, candidates: Candidate[]): { items: Item[]; dropped: number } {
  const items: (Item & { fromRules: boolean })[] = [];
  let dropped = 0;

  const instructions = sentences(message).filter((s) => INSTRUCTION.test(s.text));
  for (const s of instructions) {
    items.push({
      id: `i${s.start}`, topic: "other", label: "unclear", quote: s.text, start: s.start, end: s.start + s.text.length,
      reason: "This reads as an instruction to the tool. It was not followed.", ignored: true, fromRules: true,
    });
  }

  for (const raw of candidates) {
    const c = isTopic(raw.topic) && raw.topic !== "features" ? raw : { ...raw, topic: "other" };
    const at = c.start !== undefined ? { start: c.start, end: c.start + c.quote.length, exact: true } : locate(message, c.quote);
    if (!at) {
      dropped++;
      continue;
    }
    if (instructions.some((s) => at.start < s.start + s.text.length && at.end > s.start)) continue;

    const quote = message.slice(at.start, at.end);
    const span = clauseAt(message, at.start, at.end);
    const before = message.slice(span.start, at.start);
    const canExclude = topic(c.topic).isFeature || CAN_EXCLUDE.has(c.topic);
    const negated = (NEGATED_BEFORE.test(before) && !/\bnot (?:just|only|sure|yet)\b/i.test(before)) || NEGATED_AFTER.test(message.slice(at.end, span.end));
    const excluded = canExclude && at.exact && negated && !HEDGE.test(message.slice(span.start, span.end));

    let reason = excluded ? undefined : reasonAgainst(c, message, at.start, at.end, at.exact);
    if (!excluded && !reason && c.kind === "exclusion") reason = "It is not clear whether this is wanted.";

    items.push({
      id: `${c.topic}-${at.start}`, topic: c.topic, label: reason ? "unclear" : "confirmed",
      quote, start: at.start, end: at.end, reason, ...(excluded && { excluded }), fromRules: c.source === "rules",
    });
  }

  const kept = merge(items);
  flagConflicts(kept);
  return { items: kept.sort((a, b) => a.start - b.start || a.end - b.end).map(({ fromRules: _, ...i }) => i), dropped };
}

const overlap = (a: Item, b: Item) => Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));

/** One point per quote. Unclear wins over Confirmed, and a rule's exact span wins over a longer AI one. */
function merge<T extends Item & { fromRules: boolean }>(items: T[]): T[] {
  const kept: T[] = [];
  const general = (i: Item) => (i.topic === "other" || i.topic === "other_feature" ? 1 : 0);
  const order = [...items].sort(
    (a, b) => Number(!!b.ignored) - Number(!!a.ignored) || general(a) - general(b) || Number(b.fromRules) - Number(a.fromRules) || b.quote.length - a.quote.length,
  );
  for (const i of order) {
    const same = kept.find((k) => k.topic === i.topic && overlap(k, i) > 0);
    if (same) {
      if (i.label === "unclear" && same.label === "confirmed" && !same.excluded) {
        same.label = "unclear";
        same.reason = i.reason;
      }
      continue;
    }
    if (general(i) && kept.some((k) => overlap(k, i) > 0)) continue;
    kept.push(i);
  }
  return kept;
}

/** Two different answers to a question that has one answer: neither is Confirmed. */
function flagConflicts(items: Item[]) {
  const value: Record<string, (q: string) => string | undefined> = {
    pages: (q) => pageCount(q)?.toString(),
    deadline: (q) => q.match(HAS_DATE)?.[0].toLowerCase().replace(/(\d)(?:st|nd|rd|th)/, "$1"),
    budget: (q) => q.match(HAS_MONEY)?.[0].toLowerCase().replace(/[\s,]/g, ""),
    revisions: (q) => q.match(/\w+/)?.[0].toLowerCase(),
  };
  for (const [id, read] of Object.entries(value)) {
    const sure = items.filter((i) => i.topic === id && i.label === "confirmed");
    if (new Set(sure.map((i) => read(i.quote))).size > 1) {
      for (const i of sure) {
        const others = sure.filter((x) => x !== i).map((x) => `“${x.quote}”`).join(" and ");
        i.label = "unclear";
        i.reason = `The message also says ${others}.`;
      }
    }
  }
}
