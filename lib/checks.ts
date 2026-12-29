import type { Candidate, Item } from "./types";
import { sentenceAround, sentences } from "./rules";
import { clauseAt, locate } from "./text";
import { isTopic, topic } from "./topics";
import { SITE_ORDER, ABOUT_BRIEF, APPROVAL, APPROX, ASKS_US, BARE_BUDGET, BUILD_ORDER, DATE, DUE, HEDGE, INSTRUCTION, MEASURE, MONEY, MONTH, NUMWORD, OFFER, NOT_JUST_ASKING, PAST_WORK, PAY_TERMS, PLATFORM, RATE, RATE_TOTAL, SAID, SEO, STYLE, THEIR_PRICE, toNumber } from "./words";

const has = (src: string) => new RegExp(src, "i");
const HAS_DATE = has(`\\b${DATE}`);
const HAS_MONEY = has(`${MONEY}|\\d{1,3}(?:,\\d{2,3})+|${BARE_BUDGET.source}`);
/** The client says a website is not what they want now. */
const NO_SITE = /\b(?:don['’]?t|do not|not|no)\b[^.!?]{0,30}\b(?:web ?site|site)\b/i;
const TO_US = /\b(?:you|your|please|pls|tell|let (?:me|us) know|send|share)\b|\?/i;
const CHATTER = /\b(?:everything|nothing|all) else\b|\b(?:saw|seen|love[d]?|liked?|like|found) your\b|\byou(?:['’]re| are| were)? (?:the best|good|great|recommended|cheap)\b|\bcan we (?:talk|chat|call|meet)\b/i;
const REST_OF_RANGE = has(`^\\s?(?:to|-|–|—)\\s?${MONEY}`);
const START_OF_RANGE = has(`${MONEY}\\s?(?:to|-|–|—)\\s?$`);
/** What a sentence about approval or acceptance talks about. */
const FINISH_LINE = /\b(?:approv\w*|sign(?:s|ed)?[ -]?off|final|decid\w*|decision|accept\w*|check\w*|test\w*|work(?:s|ing)?|complet\w*|finish\w*|done|live|deliver\w*|review\w*|function\w*|happy|satisf\w*|own\w*|say)\b/i;
/** "Loads quickly", "find things quickly": how the site feels, not when it is due. */
const QUICK_USE = /\b(?:load\w*|find\w*|understand\w*|brows\w*|navigat\w*|access\w*|search\w*|updat\w*|upload\w*|edit\w*|see|view\w*|order(?:ing)?|enquir\w*|respon\w*)\b[^.!?\n]{0,40}\bquick(?:ly)?\b|\bquick(?:ly)?\b[ -](?:load\w*|find\w*|understand\w*|brows\w*|access\w*|search\w*|enquir\w*|links?|view|order)\b/i;
/** "Accounts, payments and an app are not required at this stage" */
const LIST_NOT_NEEDED = /^(?:(?!\b(?:but|however|is|are|must|should|needs?|wants?|which|that|because|if)\b)[^.!?;\n]){0,120}\b(?:is|are)\s+not\s+(?:needed|required|wanted|necessary)\b/i;
/** "Without relying on a paid QR code service": the code is wanted, the service is not. */
const NOT_BY = /\bwithout\s+(?:relying|needing|using|paying|depending|having)\b[^.!?\n]*$/i;

/** Somebody named, or anybody who "will supply" or "is writing" something. */
const SUPPLIES = "(?:writ|suppl|send|provid|giv|shar|tak|click|mak|handl|approv|sign|decid|translat|upload|edit|updat)";
const HAS_PERSON = new RegExp(`\\b(?:i|we|you|my|our|the client|(?:mr|mrs|ms|dr)\\.?\\s+\\w+)\\b|^[\\w’' ]+?\\s(?:will|must|should|to|is|are)\\s(?:going to\\s|to\\s)?${SUPPLIES}|^[\\w’']+\\s${SUPPLIES}`, "i");
const NEGATION = /\b(?:don['’]?t|do not|does not|doesn['’]?t|no|not|cannot|can['’]?t|haven['’]?t|without|never|nahi)\b/i;
/** What the older, shorter rule reads as a no, although nothing is being ruled out. */
const NOT_A_NO = /\b(?:don['’]?t|do not|doesn['’]?t|does not|didn['’]?t|can['’]?t|cannot|never)\s+(?:know|have|remember|think|mind|care|show\w*|work\w*|open\w*|load\w*|send\w*|like|see|find|get|understand)\b|\b(?:want|need)\s+(?:[\w’']+\s+){1,4}(?:in|on|from)\s+(?:the\s+|my\s+|our\s+)?$/i;
const NEGATED_BEFORE = /\b(?:(?:don['’]?t|do not|doesn['’]?t|does not)(?:\s+(?:really|actually|even|currently))?\s+(?:want|need|require)|not (?:looking for|ready for|interested in)|no need (?:for|of))\b(?:\s+(?!have\b(?! to\b)|has\b|but\b|and\b|in\b|on\b|with\b|from\b|know\b)[\w’']+){0,7}\s*$|\b(?:no|not|don['’]?t|do not|without|never|skip|drop(?![ -]?(?:downs?|off|ship\w*|box))|remove|leave out|forget|scrap|never ?mind|no need (?:for|of))\b(?:\s+[\w’']+){0,3}\s*$/i;
const NEGATED_AFTER = /^\s*(?:is |are )?(?:nahi|not (?:needed|required|wanted|necessary))/i;
const LIKE = /\b(?:like|jaise|similar to|inspired by|same as|(?:look|feel|style|vibe) of|loved?|fans? of)\b/i;
const BETTER = /\b(?:faster|quicker|smoother|easier|better|nicer)\b/i;
const QUALITY = /\b(?:fast|quick|smooth|light|easy|better|good|great|nice)\w*\b/i;
const HAS_STYLE = has(`\\b(?:${STYLE})\\b`);
const ONLY_STYLE = has(`^(?:(?:a|an|very|really|super|thoda|bit|and|&|,|look|feel|design|style|${STYLE})\\s*)+$`);
const STARTS_WITH_NO = /^(?:(?:i|we)\s+(?:really\s+)?(?=(?:don['’]?t|do not)\s+(?:want|need)))?(?:no|without|do not|don['’]?t|drop(?![ -]?(?:downs?|off|ship\w*|box))|remove|skip)\b/i;
/** Says how many pages there are, or lists them. "Results page" and "12 speaker profiles" do not. */
const COUNTS_PAGES = new RegExp(`\\bpages\\b|\\blanding page\\b|\\b(?:\\d{1,3}|single|${NUMWORD})[ -]?(?:web ?)?pager?\\b`, "i");
const listsPages = (quote: string) => !/\d/.test(quote) && !/\b(?:web ?sites|sites|stores)\b/i.test(quote) && ((pageCount(quote) ?? 0) >= 3 || (quote.match(/\bpage\b/gi) ?? []).length >= 2);
const CAN_EXCLUDE = new Set(["photos", "brand", "hosting", "seo"]);
const IS_SEO = has(`\\b${SEO}`);
/** The AI has no topic for SEO, so it files it under one of these. */
const MAY_BE_SEO = new Set(["design", "other", "other_feature", "integration"]);

const HAS_RATE = has(RATE);
const PAST = "This does not seem to be about this job, so it was left out.";
/** Topics where a number from an old job, or the client's own price, could be taken for this one. */
const HAS_PAST = new Set(["budget", "pages", "deadline", "revisions"]);

const MAY_BE_STANDARD = new Set(["design", "other_feature", "integration", "hosting"]);
const HOSTED = /\b(?:host\w*|domain|server)\b/i;

/** How many pages a quote states, if it states one number. */
export function pageCount(quote: string): number | undefined {
  if (/\blanding page\b/i.test(quote)) return 1;
  const own = [...quote.matchAll(new RegExp(`(?<!(?:\\bto|\\bor|-|–)\\s?)\\b(\\d{1,3}|${NUMWORD})[ -]pages?\\b`, "gi"))];
  if (own.length === 1 && !/\b(?:or|maybe|perhaps)\b/i.test(quote)) return toNumber(own[0][1]);
  const nums = [...quote.replace(/\b(?:the|a|new|old|fresh|better|good|proper|this|that|each|last) one\b/gi, "").matchAll(new RegExp(`\\b(\\d{1,3}|single|${NUMWORD})\\b`, "gi"))].map((m) => toNumber(m[1]));
  if (nums.length === 1) return nums[0];
  if (nums.length === 0) {
    const named = quote.match(/\b(?!(?:the|a|an|one|web|each|every|this|that|same|new|per)\b)[a-z]+ page\b/gi) ?? [];
    if (named.length >= 2) return named.length;
    const names = quote.split(/\s*(?:,|&|\/|\band\b|\n\s*[-•*])\s*/i).filter(Boolean);
    if (names.length >= 3) return names.length;
  }
  return undefined;
}

const OWN_DESIGN = /\b(?:reference|mock-?ups?|wireframes?|prototype|samples?|screenshots?|attached|preview link|existing (?:design|layout|interface)|(?:design|interface|layout) (?:i|we) (?:have |already )*(?:created|made|did)|(?:have|provide) (?:the|a|an|our|my) (?:\w+ )?(?:design|interface))\b/i;
/** "Works across desktop and mobile devices" can be checked. It is not a matter of taste. */
const ALL_SCREENS = /\b(?:desktops?|laptops?|tablets?|computers?)\b.*\b(?:mobiles?|phones?|tablets?)\b|\b(?:mobiles?|phones?)\b.*\b(?:desktops?|laptops?|tablets?|computers?)\b|\bmobile responsive(?:ness)?\b/i;

/** Why a phrase can't be Confirmed for its topic, or undefined if it states something checkable. */
function vagueFor(id: string, quote: string, clause: string): string | undefined {
  switch (id) {
    case "design":
      if (!HAS_STYLE.test(quote) && !LIKE.test(quote) && /\b(?:theme|template|figma)\b|\b(?:dark|light|white|black)\s+(?:mode|background)\b|\bblack and white\b|\b(?:blue|red|green|yellow|orange|pink|purple|black|white|grey|gray|gold|maroon|brown)\b|#[0-9a-f]{6}\b/i.test(quote)) return;
      if (LIKE.test(quote)) return "Names an example, but not which parts to copy.";
      if (HAS_STYLE.test(quote)) return "Style words mean different things to different people.";
      return OWN_DESIGN.test(quote) ? "Points to a design you may not have seen. Ask for it before you quote." : "Does not say how it should look.";
    case "pages":
      if (APPROX.test(clause)) return "The number is approximate.";
      if (!/\d/.test(quote) && /\b(?:recommend\w*|suggest\w*|open to|up to you|your advice)\b/i.test(quote)) return "Leaves the pages to you.";
      if (pageCount(quote) !== undefined) return;
      return /\d|\bor\b|\bto\b/i.test(quote) ? "Gives more than one number." : "No number of pages.";
    case "deadline":
      if (HAS_DATE.test(quote)) return;
      return /\b(?:in|within|next|this|from)\b/i.test(quote) ? "Counts from a day the message does not give." : "No exact date.";
    case "budget":
      if (!HAS_MONEY.test(quote)) return "No amount.";
      if (HAS_RATE.test(quote) && !RATE_TOTAL.test(quote)) return "This is a rate. The message does not say the total.";
      return APPROX.test(clause) ? "The amount is approximate or flexible." : undefined;
    case "content":
    case "photos":
      if (/\b(?:keep|reuse|same|existing|current)\b/i.test(quote)) return;
      if (NEGATION.test(quote)) return "Says what is not available, but not who will supply it.";
      return HAS_PERSON.test(quote) ? undefined : "Does not say who will supply this.";
    case "approver":
      return HAS_PERSON.test(quote) ? undefined : "Does not say who.";
    case "revisions":
      return new RegExp(`\\b(?:\\d|${NUMWORD})\\b`, "i").test(quote) && !/\boptions?\b/i.test(quote) ? undefined : "No number of rounds.";
    case "hosting":
      return /\b(?:have|has|own|bought|need|move|new|keep)\b/i.test(quote) ? undefined : "Does not say who has it.";
    case "languages":
      return /\b(?:multi-?lingual|bilingual)\b/i.test(quote) ? "Does not say which languages." : undefined;
    case "brand":
      return /\b(?:something|like|love|maybe|simple|warm|bright|nice|colou?rful)\b/i.test(quote) && !/\b(?:have|has|attached|guide\w*)\b/i.test(quote) ? "A wish, not a finished logo or a colour guide." : undefined;
    case "seo":
      return /\b(?:basic|on-?page|technical|setup)\b/i.test(quote) ? undefined : "SEO can mean basic setup, keyword research or monthly work.";
    case "other_feature":
      if (/^(?:a few|a couple of|few|some|several|many|a lot of|lots of)\b/i.test(quote)) return "No number given.";
      if (/^\d/.test(quote) && /\b(?:around|about|approx\w*|roughly|nearly|almost|over)\s*$/i.test(clause.slice(0, clause.indexOf(quote)))) return "The number is approximate.";
      return ONLY_STYLE.test(quote) || (BETTER.test(quote) && !/\d/.test(quote)) ? "Too general to build from." : undefined;
    default:
      return ONLY_STYLE.test(quote) || (BETTER.test(quote) && !/\d/.test(quote)) ? "Too general to build from." : undefined;
  }
}

/** "Content will come from our team by 20 January": when the material arrives, not when the site is due. */
const MATERIAL = /\b(?:copy|text|content|captions?|photos?|pictures?|images?|pics|descriptions?|logo|branding|brand guide\w*|menu|files|assets|material|write-?ups?|invit\w+|payment|deposit|invoice)\b/i;
const THE_SITE = /\b(?:web ?site|site|page|store|shop|portal|live|launch\w*|go(?:es|ing)? up|deadline|due|need(?:ed)? (?:it|this|everything)|deliver\w*|finish\w*|complete\w*|project|open(?:s|ing)?)\b/i;
/** "Our fiscal year ends September 30": a date in the client's life, with nothing due on it. */
const OCCASION = /\b(?:(?:fiscal|financial|tax|school) year|year ends?|meets?|meeting|getting married|birthday|anniversary|was (?:founded|started|built)|since)\b/i;
const isOccasion = (quote: string, sentence: string) => {
  const at = Math.max(0, sentence.indexOf(quote));
  const span = clauseAt(sentence, at, at + quote.length);
  const clause = sentence.slice(span.start, span.end);
  return OCCASION.test(clause) && !/\b(?:by|before|until|need\w*|ready|live|launch\w*|deadline|due)\b/i.test(clause);
};
const isMaterialDate = (quote: string, sentence: string) => {
  const at = Math.max(0, sentence.indexOf(quote));
  const span = clauseAt(sentence, at, at + quote.length);
  const clause = sentence.slice(span.start, span.end);
  return MATERIAL.test(clause) && !THE_SITE.test(clause);
};

/** The date of an event, or of the client's own homework, is not the date the site is due. */
const isOtherDate = (quote: string, sentence: string) =>
  HAS_DATE.test(quote) && (!DUE.test(sentence) || isOccasion(quote, sentence) || isMaterialDate(quote, sentence) || /\b(?:suppl|send|provid|giv|writ)\w*\b.*\b(?:copy|text|captions?|content|photos?|images?|descriptions?)\b/i.test(sentence));

/** What the client wants to know about the freelancer: skills, past work, a proposal. None of it describes the site. */
const ABOUT_US = /^\W*(?:expertise in|(?:relevant |previous |prior |solid |proven )*experience (?:in|with|of|building|creating)|proficien\w+ (?:in|with)|familiarity with|(?:strong|solid|good|deep|excellent) (?:understanding|knowledge|grasp|command|[a-z]+ skills)|knowledge of|proven (?:experience|track record)|examples? of (?:your|previous|past|similar|relevant|\w+ (?:sites|websites|migrations|projects|work))|(?:your|relevant|your relevant) portfolio|your (?:relevant|proposed|estimated|approach|experience|timeline|rates?|availability)|(?:two or three |a few |some )?links? to (?:similar|past|previous|your)|how you (?:would|will|handle)|which [\w ]{2,40} you would use)\b|\b(?:please|pls|kindly)\b[^.!?\n]{0,30}(?:\b(?:share|send|include|provide|attach|show)\b[^.!?\n]{0,30}\b(?:your|relevant|previous|prior|past|similar)\b[^.!?\n]{0,30}\b(?:portfolio|cv|resume|examples?|samples?|experience|proposal|work|projects?)|\b(?:share|send)\b[^.!?\n]{0,20}\b(?:portfolio|cv|resume))\b/i;
/** "A developer with experience creating eCommerce websites": the shop belongs to somebody else. */
const THEIR_SKILL = /\b(?:experience[d]?|expertise|skilled|proficient|background)\s+(?:in|with|of|at|building|creating|making|designing|developing)\b[^.!?;\n]*$/i;
const NOT_ONLY = /\bnot (?:just|only|merely|simply)\b/i;
/** A person, not a feature: "skilled Shopify Partner developer". */
const A_PERSON = /^(?:an? |the )?(?:[\w-]+ ){0,5}(?:developers?|designers?|experts?|freelancers?|specialists?|coders?|programmers?)$/i;

/** Nothing but a masked phone number or address, and words like "call me on". */
const onlyContact = (quote: string) =>
  /#{4}/.test(quote) &&
  (/\bgive (?:me|us) a (?:call|ring|shout)\b|\b(?:my|our)\s+(?:\w+\s+){0,2}(?:number|e-?mail|phone|mobile|whats ?app)(?:\s+(?:number|address|contact|no|id))?\s*(?:is|:)/i.test(quote) || /^\W*(?:please\s+|pls\s+|you can\s+|just\s+)*(?:call|write|e-?mail|mail|contact|reach|text|message|whats ?app|ping|ring|dm)\b(?!.*\b(?:form|orders?|button|link|page|leads?|enquir\w+|submissions?)\b)/i.test(quote) ||
  !/\p{L}/u.test(quote.replace(/\b(?:please|call|ring|contact|reach|text|message|e-?mail|mail|write|whats ?app|phone|mobile|number|no|id|details?|me|us|him|her|my|our|the|is|on|at|to|or|and|for|by|karo|kare|par)\b/gi, "")));

/** Topics where plain code can test the words, so the model's own view of vagueness is not needed. */
const CODE_DECIDES = new Set(["business", "brand", "pages", "design", "deadline", "budget", "revisions"]);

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
  if (c.topic === "budget" && SAID.test(clause)) return "Somebody’s opinion, not an offer from the client.";
  if (c.topic === "budget" && !OFFER.test(sentence)) return "Gives an amount, but does not say it is the budget.";
  if (HEDGE.test(clause) || (HEDGE.test(opening) && /^(?:if|maybe|perhaps|ideally|hopefully|possibly|eventually|later|optionally|unless|shayad)\b/i.test(opening))) return "Said as a maybe, not as a decision.";
  if (/\b(?:web ?site|site|page)\s+or\s+(?:an?\s+)?$/i.test(message.slice(Math.max(0, start - 24), start)) || /\b(?:web ?site|site)\s+or\s+(?:an?\s+)?(?:online\s+)?(?:store|shop)\b/i.test(quote)) return "The message leaves this open.";
  if (/^[\s,]*(?:or|maybe|perhaps|ideally|if)\b/i.test(after)) return "The message leaves this open.";
  if (/\?\s*$/.test(sentence) && /^(?:do|should|is it|would it|are)\b/i.test(sentence)) return "Asked as a question, not decided.";
  if (CODE_DECIDES.has(c.topic)) return;
  if (c.kind === "vague") return "Not specific enough to build from.";
  if (c.kind === "conditional") return "Depends on something that is not settled.";
}

/** "I don't want a booking system, just a simple form": the form is wanted, so only the first part is a no. */
const NO_TOPICS: [RegExp, string][] = [[/\b(?:book|appointment|reserv)/i, "booking"], [/\bpay/i, "payments"], [/\blog ?-?in|\baccounts?\b/i, "login"], [/\bblog/i, "blog"], [/\b(?:order|shop|cart|store)/i, "ordering"]];
function onlyTheNo(c: Candidate): Candidate {
  if (c.source !== "ai" || c.kind !== "exclusion") return c;
  const cut = c.quote.search(/[,;.–—-]?\s*\b(?:just|only|but|instead)\b/i);
  if (cut < 8 || !NEGATION.test(c.quote.slice(0, cut))) return c;
  const quote = c.quote.slice(0, cut);
  return { ...c, quote, topic: NO_TOPICS.find(([re]) => re.test(quote))?.[1] ?? c.topic };
}

/** "I can pay 500. Actually, make it 400." */
const SECOND_THOUGHT = /^[^.!?\n]{0,60}[.!?,;\n–—-]\s*(?:but |oh |and |no[, ]+)*(?:actually|wait|sorry|correction|scratch that|i mean|on second thoughts?|make (?:it|that)|let['’]?s (?:say|make))\b([^.!?\n]{0,70})/i;
function takenBack(id: string, after: string): boolean {
  const next = after.match(SECOND_THOUGHT)?.[1];
  if (!next) return false;
  if (id === "budget") return /\d{2,}/.test(next) && !HAS_DATE.test(next) && !/\bpages?\b/i.test(next);
  if (id === "deadline") return HAS_DATE.test(next) || has(`\\b(?:${MONTH})\\b`).test(next) || /\b(?:next|this|after|later|earlier|sooner)\b/i.test(next);
  return id === "pages" && COUNTS_PAGES.test(next);
}

/** The AI sometimes files a plain request for a feature as an instruction. Anything that touches the brief itself stays set aside. */
const isBuildOrder = (c: Candidate, sentence: string) =>
  !ABOUT_BRIEF.test(sentence) && ((isTopic(c.topic) && !!topic(c.topic).isFeature && BUILD_ORDER.test(sentence)) || SITE_ORDER.test(sentence));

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
    if (ABOUT_US.test(s.text) && !INSTRUCTION.test(s.text)) continue;
    items.push({
      id: `i${s.start}`, topic: "other", label: "unclear", quote: s.text, start: s.start, end: s.start + s.text.length,
      reason: "This reads as an instruction to the tool. It was not followed.", ignored: true, fromRules: true,
    });
  }

  const rates = [...message.matchAll(new RegExp(RATE, "gi"))].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  for (const given of candidates) {
    const raw = onlyTheNo(given);
    let c = isTopic(raw.topic) && raw.topic !== "features" ? raw : { ...raw, topic: "other" };
    if (c.kind === "exclusion" && (NOT_ONLY.test(given.quote) || /^.{12,}\bwithout\s+(?:relying|needing|using|paying|depending|having)\b/i.test(given.quote))) c = { ...c, quote: given.quote, kind: "fact" };
    if (MAY_BE_SEO.has(c.topic) && IS_SEO.test(c.quote)) c = { ...c, topic: "seo" };
    if (c.topic === "pages" && !COUNTS_PAGES.test(c.quote) && !listsPages(c.quote)) c = { ...c, topic: "other_feature" };
    const at0 = c.start ?? locate(message, c.quote)?.start;
    if (c.topic === "deadline" && at0 !== undefined && isOtherDate(c.quote, sentenceAround(message, at0))) c = { ...c, topic: "other" };
    if (MAY_BE_STANDARD.has(c.topic) && (PLATFORM.test(c.quote.trim()) || (MEASURE.test(c.quote) && ![HAS_STYLE, QUALITY, HOSTED].some((re) => re.test(c.quote.replace(MEASURE, "")))))) c = { ...c, topic: "other", kind: c.kind === "vague" ? "fact" : c.kind };
    // Chatter around the job: the client's questions to us, and "we don't need a website, only a logo".
    if (c.source === "ai" && (c.topic === "budget" || c.topic === "deadline" || TO_US.test(c.quote)) && ASKS_US.test(c.quote) && !NOT_JUST_ASKING.test(c.quote)) continue;
    if (c.source === "ai" && (c.topic === "other_feature" || c.topic === "other") && (NO_SITE.test(c.quote) || CHATTER.test(c.quote))) continue;
    if (c.topic === "deadline" && /^\W*quick(?:ly)?\W*$/i.test(c.quote) && /\bquick\s+(?:one|question|fix|job|call|chat|note|update|help|check|quote)\b/i.test(message)) continue;
    if (at0 !== undefined && !HAS_DATE.test(c.quote) && !HAS_MONEY.test(c.quote)) {
      const line = sentences(message).find((s) => at0 >= s.start && at0 < s.start + s.text.length);
      if (line && (ABOUT_US.test(line.text) || THEIR_SKILL.test(line.text.slice(0, at0 - line.start)))) continue;
    }
    if ((c.topic === "other_feature" || c.topic === "other" || c.topic === "business") && A_PERSON.test(c.quote.trim())) continue;
    if (c.topic === "business" && c.source === "ai" && /\b(?:i|we)\s+(?:(?:really|just|only|simply)\s+)*(?:need|want)\s+(?:someone|somebody|an? (?:[\w-]+ ){0,3}(?:person|developer|designer|coder))\b/i.test(c.quote) && !/\bfor (?:my|our)\b/i.test(c.quote)) continue;
    if (c.topic === "deadline" && /\blong[- ]term\b/i.test(c.quote) && !HAS_DATE.test(c.quote)) continue;
    if (c.topic === "design" && /\bdesigners?\b/i.test(c.quote) && !HAS_STYLE.test(c.quote) && !LIKE.test(c.quote)) continue;
    if (c.topic === "design" && ALL_SCREENS.test(c.quote) && !HAS_STYLE.test(c.quote)) c = { ...c, topic: "other", kind: "fact" };
    if (c.topic === "approver" && c.source === "ai" && !FINISH_LINE.test(c.quote)) c = { ...c, topic: "other" };
    if (c.topic === "deadline" && /^\W*quick(?:ly)?\W*$/i.test(c.quote) && at0 !== undefined && QUICK_USE.test(message.slice(Math.max(0, at0 - 50), at0 + 30))) continue;
    if (c.topic === "booking" && /\brsvp\b/i.test(c.quote)) c = { ...c, topic: "contact_form", kind: "fact" };
    // "We sell mulch for $40 a yard" is what the client does, not a request for online orders.
    if ((c.topic === "ordering" || c.topic === "booking") && HAS_MONEY.test(c.quote)) c = { ...c, topic: "other", kind: "fact" };
    if (c.topic === "business" && /^for an? .*\b(?:site|website|page|designer|developer|dev|logo|redesign)\b/i.test(c.quote)) continue;
    if (c.topic === "deadline" && /\b(?:reply|respond|get back|answer|call|message)\b/i.test(c.quote) && !HAS_DATE.test(c.quote)) continue;
    if (/^\W*(?:i|we)?\s*(?:just )?(?:need|want|looking for|require)\s+(?:an?\s+)?(?:new\s+|simple\s+|good\s+|professional\s+)*(?:(?:web ?)?site|(?:web ?(?:site)?\s+)?(?:designer|developer))\W*$/i.test(c.quote)) continue;
    if (c.topic === "budget" && PAY_TERMS.test(c.quote) && !HAS_MONEY.test(c.quote)) c = { ...c, topic: "other", kind: c.kind === "vague" ? "fact" : c.kind };
    let at = c.start !== undefined ? { start: c.start, end: c.start + c.quote.length, exact: true } : locate(message, c.quote);
    // "$40" in "$40/hr, max 30 hours" means nothing without the rest.
    const rate = at && c.topic === "budget" && rates.find((r) => r.start < at!.end && r.end > at!.start);
    while (at && at.end > at.start + 1 && /[\s,;:.]/.test(message[at.end - 1])) at = { ...at, end: at.end - 1 };
    // "Budget: $200–$500": never keep only one end of a range.
    if (at && c.topic === "budget") {
      const to = message.slice(at.end).match(REST_OF_RANGE)?.[0].length ?? 0;
      const from = message.slice(0, at.start).match(START_OF_RANGE)?.[0].length ?? 0;
      at = { ...at, start: at.start - from, end: at.end + to };
    }
    if (at && rate) at = { ...at, start: Math.min(at.start, rate.start), end: Math.max(at.end, rate.end) };
    if (!at) {
      dropped++;
      continue;
    }
    // "Call me on ####": how to reach the client is not a point about the project.
    if (onlyContact(message.slice(at.start, at.end))) continue;
    if (instructions.some((s) => at.start < s.start + s.text.length && at.end > s.start)) continue;

    const quote = message.slice(at.start, at.end);
    if (c.topic === "business" && /^for (?:my|our|the) (?:old|new|last|previous|current|existing) (?:web ?)?(?:site|one)\b/i.test(quote)) continue;
    const span = clauseAt(message, at.start, at.end);
    const before = message.slice(span.start, at.start);
    const canExclude = topic(c.topic).isFeature || CAN_EXCLUDE.has(c.topic);
    const negated = (NEGATED_BEFORE.test(before) && !NOT_A_NO.test(before) && !/\bnot (?:just|only|sure|yet)\b/i.test(before)) || STARTS_WITH_NO.test(quote) || NEGATED_AFTER.test(message.slice(at.end, span.end)) || LIST_NOT_NEEDED.test(message.slice(at.end));
    // "No server, accounts or database yet" says what is not there, not what is not wanted.
    const notYet = /^\W*no\b[^.!?\n]*\byet\b/i.test(message.slice(span.start, span.end));
    const excluded = canExclude && at.exact && !notYet && !NOT_BY.test(before) && (negated || (c.kind === "exclusion" && NEGATION.test(quote) && !/\b(?:have|has|got)\b/i.test(quote))) && !/\b(?:don['’]?t|do not|doesn['’]?t) have\b/i.test(before) && !HEDGE.test(message.slice(span.start, span.end));

    const clause = message.slice(span.start, span.end);
    // "Rs 450 per shirt" is what the client charges. Work is paid by the hour, day, month or page.
    const past = PAST_WORK.test(clause) || (c.topic === "budget" && HAS_RATE.test(quote) && !/(?:hours?|hrs?|days?|weeks?|months?|mo|years?|pages?)\b/i.test(quote)) || (c.topic === "budget" && THEIR_PRICE.test(clause) && !/\b(?:budget|pay you|spend|for (?:the|this|a) (?:web ?)?(?:site|website|job|project|work))\b/i.test(clause));
    if ((past && HAS_PAST.has(c.topic) && (c.topic === "pages" || /\d/.test(quote))) || (c.topic === "design" && HAS_MONEY.test(quote) && past)) {
      items.push({ id: `${c.topic}-${at.start}`, topic: c.topic, label: "unclear", quote, start: at.start, end: at.end, reason: PAST, ignored: true, fromRules: c.source === "rules" });
      continue;
    }

    let reason = excluded ? undefined : reasonAgainst(c, message, at.start, at.end, at.exact);
    if (!excluded && !reason && c.kind === "exclusion") reason = "It is not clear whether this is wanted.";

    items.push({
      id: `${c.topic}-${at.start}`, topic: c.topic, label: reason ? "unclear" : "confirmed",
      quote, start: at.start, end: at.end, reason, ...(excluded && { excluded }), fromRules: c.source === "rules",
    });
  }

  let kept = merge(items);
  flagConflicts(kept, message);
  for (const i of kept) if (i.topic === "budget" && i.label === "confirmed" && /^\s*(?:\S+\s+)?(?:now|today|first|upfront|up front|in advance|advance|to start)\b[^.!?\n]{0,40}?\d{2,}/i.test(message.slice(i.end))) {
    i.label = "unclear";
    i.reason = "This is one part of the payment. Check the total.";
  }
  for (const i of kept) if (i.label === "confirmed" && !i.excluded && takenBack(i.topic, message.slice(i.end, i.end + 110))) {
    i.label = "unclear";
    i.reason = "The client changes this straight after.";
  }
  kept = kept.filter((i) => !isComment(i, kept)).sort((a, b) => a.start - b.start);
  // A long post says "SEO" six times. Once is enough.
  const twin = (a: Item, b: Item) => a.topic === b.topic && a.label === b.label && !a.excluded === !b.excluded && !a.ignored === !b.ignored && a.quote.toLowerCase() === b.quote.toLowerCase();
  kept = kept.filter((i, n) => i.against || !kept.slice(0, n).some((k) => twin(k, i)));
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
      // The rules saw "login", the AI saw "don't want a login".
      if (i.excluded && !same.excluded && !same.ignored) Object.assign(same, { excluded: true, label: "confirmed", reason: undefined });
      else if (i.label === "unclear" && same.label === "confirmed" && !same.excluded) {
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
function flagConflicts(items: Item[], message: string) {
  const value: Record<string, (q: string) => string | undefined> = {
    // A list of names may leave some out, so only two stated numbers can disagree.
    pages: (q) => (/\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|single|landing)\b/i.test(q) ? pageCount(q)?.toString() : undefined),
    deadline: (q) => q.match(HAS_DATE)?.[0].toLowerCase().replace(/(\d)(?:st|nd|rd|th)/, "$1"),
    budget: (q) => q.match(HAS_MONEY)?.[0].toLowerCase().replace(/[\s,]/g, ""),
    revisions: (q) => q.match(/\w+/)?.[0].toLowerCase(),
  };
  for (const [id, read] of Object.entries(value)) {
    const sure = items.filter((i) => i.topic === id && i.label === "confirmed");
    const said = id === "pages" ? sure.filter((i) => read(i.quote)) : sure;
    if (new Set(said.map((i) => read(i.quote))).size > 1) {
      for (const i of said) {
        const others = sure.filter((x) => x !== i).map((x) => `“${x.quote}”`).join(" and ");
        i.label = "unclear";
        i.reason = `The message also says ${others}.`;
        i.against = sure.find((x) => x !== i)!.quote;
      }
    }
  }
  // "Option 1: £150 budget … Option 2: budget £100": two offers, so neither is the budget yet.
  const offers = items.filter((i) => i.topic === "budget" && !i.ignored && HAS_MONEY.test(i.quote));
  for (const i of offers.filter((x) => x.label === "confirmed")) {
    const other = offers.find((x) => x.label === "unclear" && !x.against && value.budget(x.quote) !== value.budget(i.quote) && /\bbudget\b/i.test(sentenceAround(message, x.start)));
    if (other) Object.assign(i, { label: "unclear", reason: `The message also says “${other.quote}”.`, against: other.quote });
  }
  // "No online payment" and later "Stripe must work": the client has to choose. "No PayPal, only Stripe" is not a conflict.
  for (const [id, any] of Object.entries(WHOLE_FEATURE)) {
    const no = items.find((i) => i.topic === id && i.excluded && any.test(i.quote));
    // "No blog, we tried that": a remark in the same sentence does not bring it back.
    if (no) for (const i of items.filter((x) => x.topic === id && x !== no && !x.excluded && !x.ignored && !(x as { fromRules?: boolean }).fromRules && sameSentence(message, x, no) && !any.test(x.quote))) items.splice(items.indexOf(i), 1);
    // Editing the site yourself needs no customer accounts.
    const yes = no && items.find((i) => i.topic === id && !i.excluded && !(id === "login" && /\b(?:customer|user|member|client)s?\b/i.test(no.quote) && /\b(?:updat|edit|manag|chang|admin)\w*/i.test(i.quote)) && i.label === "confirmed" && (!sameSentence(message, i, no) || RETRACTED.test(message.slice(i.end, no.start))));
    if (!no || !yes) continue;
    for (const i of items.filter((x) => x.topic === id && x.label === "confirmed")) {
      i.reason = i.excluded ? `Ruled out here, but the message also asks for “${yes.quote}”.` : `Asked for here, but the message also rules out “${no.quote}”.`;
      i.against = i.excluded ? yes.quote : no.quote;
      i.label = "unclear";
      i.ruledOut = i.excluded;
      delete i.excluded;
    }
  }
}

/** "A client login area, actually, forget the login" */
const RETRACTED = /\b(?:actually|forget|scrap|never ?mind|on second thoughts?)\b/i;

/** Words that rule out a feature as a whole, not one kind of it. */
const WHOLE_FEATURE: Record<string, RegExp> = {
  payments: /^(?:any )?(?:online )?(?:pay(?:ing|ments?)?(?: online| gateway)?)$/i,
  ordering: /^(?:any )?(?:online )?(?:orders?|ordering|shop|store|e-?commerce|cart|shopping cart|selling online)$/i,
  booking: /^(?:any )?(?:online )?(?:appointments?|reservations?|bookings?)(?: (?:system|calendar|page))?$/i,
  login: /^(?:any )?(?:(?:user|customer|client|member|student)s? )?(?:log ?-?in|accounts?|sign ?-?in)$/i,
  blog: /^(?:any )?blog$/i,
  gallery: /^(?:any )?(?:photo )?gallery$/i,
  brand: /^(?:any |an? |the )?(?:new )?logo$/i,
};
const sameSentence = (message: string, a: Item, b: Item) => sentences(message).some((s) => [a, b].every((i) => i.start >= s.start && i.start < s.start + s.text.length));

/** The AI also files remarks about the date or the money, such as "because Holi sales start then". They don't reopen a settled answer. */
const isComment = (i: Item & { fromRules: boolean }, all: Item[]) =>
  !i.fromRules && !i.ignored && i.label === "unclear" && (i.topic === "deadline" || i.topic === "budget") &&
  !HAS_DATE.test(i.quote) && !HAS_MONEY.test(i.quote) && !HEDGE.test(i.quote) && !APPROX.test(i.quote) && !NEGATION.test(i.quote) &&
  !/\b(?:budget|date|deadline|open|soft|asap|urgent\w*|soon|earl(?:y|ier)|sooner|later|less|more|extra|only|first|by|before|within)\b/i.test(i.quote) &&
  all.some((x) => x.topic === i.topic && x.label === "confirmed");
