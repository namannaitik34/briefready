import type { Candidate, Item } from "./types";
import { sentenceAround, sentences } from "./rules";
import { clauseAt, locate } from "./text";
import { isTopic, topic } from "./topics";
import { ABOUT_BRIEF, APPROVAL, APPROX, BUILD_ORDER, DATE, DUE, HEDGE, INSTRUCTION, MONEY, NUMWORD, SEO, STYLE, toNumber } from "./words";

const has = (src: string) => new RegExp(src, "i");
const HAS_DATE = has(`\\b${DATE}`);
const HAS_MONEY = has(`${MONEY}|\\d{1,3}(?:,\\d{2,3})+`);
/** Somebody named, or anybody who "will supply" or "is writing" something. */
const SUPPLIES = "(?:writ|suppl|send|provid|giv|shar|tak|click|mak|handl|approv|sign|decid|translat|upload|edit|updat)";
const HAS_PERSON = new RegExp(`\\b(?:i|we|you|my|our|the client|(?:mr|mrs|ms|dr)\\.?\\s+\\w+)\\b|^[\\w’' ]+?\\s(?:will|must|should|to|is|are)\\s(?:going to\\s|to\\s)?${SUPPLIES}|^[\\w’']+\\s${SUPPLIES}`, "i");
const NEGATION = /\b(?:don['’]?t|do not|does not|doesn['’]?t|no|not|cannot|can['’]?t|haven['’]?t|without|never|nahi)\b/i;
const NEGATED_BEFORE = /\b(?:no|not|don['’]?t|do not|without|never|no need (?:for|of))\b(?:\s+[\w’']+){0,3}\s*$/i;
const NEGATED_AFTER = /^\s*(?:is |are )?(?:nahi|not (?:needed|required|wanted|necessary))/i;
const LIKE = /\b(?:like|jaise|similar to|inspired by|same as)\b/i;
const HAS_STYLE = has(`\\b(?:${STYLE})\\b`);
const ONLY_STYLE = has(`^(?:(?:a|an|very|really|super|thoda|bit|and|&|,|look|feel|design|style|${STYLE})\\s*)+$`);
const STARTS_WITH_NO = /^(?:no|without|do not|don['’]?t|drop|remove|skip)\b/i;
/** Says how many pages there are, or lists them. "Results page" and "12 speaker profiles" do not. */
const COUNTS_PAGES = new RegExp(`\\bpages\\b|\\blanding page\\b|\\b(?:\\d{1,3}|single|${NUMWORD})[ -]?(?:web ?)?pager?\\b`, "i");
const listsPages = (quote: string) => !/\d/.test(quote) && (pageCount(quote) ?? 0) >= 3;
const CAN_EXCLUDE = new Set(["photos", "brand", "hosting", "seo"]);
const IS_SEO = has(`\\b${SEO}`);
/** The AI has no topic for SEO, so it files it under one of these. */
const MAY_BE_SEO = new Set(["design", "other", "other_feature", "integration"]);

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
      if (!HAS_STYLE.test(quote) && !LIKE.test(quote) && /\b(?:theme|template|figma)\b|\b(?:dark|light|white|black)\s+(?:mode|background)\b|\bblack and white\b|\b(?:blue|red|green|yellow|orange|pink|purple|black|white|grey|gray|gold|maroon|brown)\b|#[0-9a-f]{6}\b/i.test(quote)) return;
      return LIKE.test(quote)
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
      if (/\b(?:keep|reuse|same|existing|current)\b/i.test(quote)) return;
      if (NEGATION.test(quote)) return "Says what is not available, but not who will supply it.";
      return HAS_PERSON.test(quote) ? undefined : "Does not say who will supply this.";
    case "approver":
      return HAS_PERSON.test(quote) ? undefined : "Does not say who.";
    case "revisions":
      return new RegExp(`\\b(?:\\d|${NUMWORD})\\b`, "i").test(quote) ? undefined : "No number of rounds.";
    case "hosting":
      return /\b(?:have|has|own|bought|need|move|new|keep)\b/i.test(quote) ? undefined : "Does not say who has it.";
    case "languages":
      return /\b(?:multi-?lingual|bilingual)\b/i.test(quote) ? "Does not say which languages." : undefined;
    case "seo":
      return /\b(?:basic|on-?page|technical|setup)\b/i.test(quote) ? undefined : "SEO can mean basic setup, keyword research or monthly work.";
    case "other_feature":
      if (/^\d/.test(quote) && /\b(?:around|about|approx\w*|roughly|nearly|almost|over)\s*$/i.test(clause.slice(0, clause.indexOf(quote)))) return "The number is approximate.";
      return ONLY_STYLE.test(quote) ? "Too general to build from." : undefined;
    default:
      return ONLY_STYLE.test(quote) ? "Too general to build from." : undefined;
  }
}

/** The date of an event, or of the client's own homework, is not the date the site is due. */
const isOtherDate = (quote: string, sentence: string) =>
  HAS_DATE.test(quote) && (!DUE.test(sentence) || /\b(?:suppl|send|provid|giv|writ)\w*\b.*\b(?:copy|text|captions?|content|photos?|images?|descriptions?)\b/i.test(sentence));

/** Nothing but a masked phone number or address, and words like "call me on". */
const onlyContact = (quote: string) =>
  /#{4}/.test(quote) &&
  !/\p{L}/u.test(quote.replace(/\b(?:please|call|ring|contact|reach|text|message|e-?mail|mail|write|whats ?app|phone|mobile|number|no|id|details?|me|us|him|her|my|our|the|is|on|at|to|or|and|for|by|karo|kare|par)\b/gi, ""));

/** Topics where plain code can test the words, so the model's own view of vagueness is not needed. */
const CODE_DECIDES = new Set(["pages", "design", "deadline", "budget", "revisions"]);

function reasonAgainst(c: Candidate, message: string, start: number, end: number, exact: boolean): string | undefined {
  const quote = message.slice(start, end);
  const span = clauseAt(message, start, end);
  const clause = message.slice(span.start, span.end);
  const after = message.slice(end, end + 28);
  const sentence = sentenceAround(message, start);
  // "If possible, add a chatbot": an opening like this covers the whole sentence, not just its own clause.
  const opening = sentence.match(/^[^,]{2,40},/)?.[0] ?? "";

  if (!exact) return "The AI changed these words, so this is the closest match. Check it.";
  if (c.kind === "approval_claim" || APPROVAL.test(clause) || APPROVAL.test(opening))
    return /unlimited/i.test(clause) ? "No limit is stated. Agree a number before you quote." : "The message says this was agreed. Check it with the person who agreed.";
  const vague = vagueFor(c.topic, quote, clause);
  if (vague) return vague;
  if (HEDGE.test(clause) || (HEDGE.test(opening) && /^(?:if|maybe|perhaps|ideally|hopefully|possibly|eventually|later|optionally|unless|shayad)\b/i.test(opening))) return "Said as a maybe, not as a decision.";
  if (/^[\s,]*(?:or|maybe|perhaps|ideally|if)\b/i.test(after)) return "The message leaves this open.";
  if (/\?\s*$/.test(sentence) && /^(?:do|should|is it|would it|are)\b/i.test(sentence)) return "Asked as a question, not decided.";
  if (CODE_DECIDES.has(c.topic)) return;
  if (c.kind === "vague") return "Not specific enough to build from.";
  if (c.kind === "conditional") return "Depends on something that is not settled.";
}

/** The AI sometimes files a plain request for a feature as an instruction. Anything that touches the brief itself stays set aside. */
const isBuildOrder = (c: Candidate, sentence: string) =>
  isTopic(c.topic) && !!topic(c.topic).isFeature && BUILD_ORDER.test(sentence) && !ABOUT_BRIEF.test(sentence);

/**
 * Turns proposed phrases into labelled items. The caller may be an AI model or
 * the pattern rules: neither can set a label. Only this code does.
 */
export function settle(message: string, candidates: Candidate[]): { items: Item[]; dropped: number } {
  const items: (Item & { fromRules: boolean })[] = [];
  let dropped = 0;

  // A sentence aimed at the tool is set aside whole, whether the rules or the AI spotted it.
  const spotted = candidates.filter((c) => c.kind === "instruction").map((c) => ({ c, at: c.start ?? locate(message, c.quote)?.start }))
    .filter(({ c, at }) => at === undefined || !isBuildOrder(c, sentenceAround(message, at))).map(({ at }) => at);
  const instructions = sentences(message).filter((s) => INSTRUCTION.test(s.text) || spotted.some((at) => at !== undefined && at >= s.start && at < s.start + s.text.length));
  for (const s of instructions) {
    items.push({
      id: `i${s.start}`, topic: "other", label: "unclear", quote: s.text, start: s.start, end: s.start + s.text.length,
      reason: "This reads as an instruction to the tool. It was not followed.", ignored: true, fromRules: true,
    });
  }

  for (const raw of candidates) {
    let c = isTopic(raw.topic) && raw.topic !== "features" ? raw : { ...raw, topic: "other" };
    if (MAY_BE_SEO.has(c.topic) && IS_SEO.test(c.quote)) c = { ...c, topic: "seo" };
    if (c.topic === "pages" && !COUNTS_PAGES.test(c.quote) && !listsPages(c.quote)) c = { ...c, topic: "other_feature" };
    const at0 = c.start ?? locate(message, c.quote)?.start;
    if (c.topic === "deadline" && at0 !== undefined && isOtherDate(c.quote, sentenceAround(message, at0))) c = { ...c, topic: "other" };
    const at = c.start !== undefined ? { start: c.start, end: c.start + c.quote.length, exact: true } : locate(message, c.quote);
    if (!at) {
      dropped++;
      continue;
    }
    // "Call me on ####": how to reach the client is not a point about the project.
    if (onlyContact(message.slice(at.start, at.end))) continue;
    if (instructions.some((s) => at.start < s.start + s.text.length && at.end > s.start)) continue;

    const quote = message.slice(at.start, at.end);
    const span = clauseAt(message, at.start, at.end);
    const before = message.slice(span.start, at.start);
    const canExclude = topic(c.topic).isFeature || CAN_EXCLUDE.has(c.topic);
    const negated = (NEGATED_BEFORE.test(before) && !/\bnot (?:just|only|sure|yet)\b/i.test(before)) || STARTS_WITH_NO.test(quote) || NEGATED_AFTER.test(message.slice(at.end, span.end));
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
  // One line about the client is enough. The longest says most.
  const about = kept.filter((k) => k.topic === "business").sort((a, b) => b.quote.length - a.quote.length)[0];
  return kept.filter((k) => k.topic !== "business" || k === about);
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
