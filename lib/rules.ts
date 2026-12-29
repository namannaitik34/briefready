import type { Candidate, Kind } from "./types";
import { clauseAt } from "./text";
import { APPROVAL, BARE_BUDGET, DATE, DUE, HEDGE, INSTRUCTION, MONEY, NUMWORD, SEO, STYLE } from "./words";

/**
 * Pattern rules that read a request without any AI. They always run: they catch
 * what the model misses, and they keep the product working when it is unavailable.
 */
interface Rule {
  topic: string;
  kind: Kind;
  re: RegExp;
  /** Keep the match only if its clause also matches this. */
  needs?: RegExp;
}

const LANG = "hindi|english|marathi|tamil|telugu|kannada|bengali|bangla|gujarati|punjabi|malayalam|urdu|odia|nepali|french|spanish|german|arabic|italian|polish(?! (?:it|the|up|off|this|my|our)\\b)|portuguese|dutch|romanian|russian|ukrainian|turkish|greek|czech|hungarian|swedish|danish|norwegian|finnish|chinese|mandarin|cantonese|japanese|korean|vietnamese|thai|indonesian|malay|tagalog|hebrew|persian|swahili|welsh";
const PAGE = "work|projects|shop|home(?:page)?|about(?: us)?|services|contact(?: us)?|gallery|products|menu|blog|faqs?|testimonials|team|pricing|portfolio|courses|events";
const WHO = "(?:i|we|you|my \\w+|our \\w+|the client)";
const GIVE = "(?:write|writes|send|sends|provide|provides|give|share|supply|have|has|upload|take|bring|do|handle)";
const supply = (noun: string) =>
  new RegExp(`\\b${WHO}(?:'ll|’ll|'ve|’ve)?\\s(?:[\\w’']+\\s){0,3}?${GIVE}\\s(?:[\\w’']+\\s(?:and\\s)?){0,4}?(?:${noun})\\b`, "gi");
const DAY = "mon|tues|wednes|thurs|fri|satur|sun";

const RULES: Rule[] = [
  // Pages
  { topic: "pages", kind: "vague", re: /\b(?:a few|few|some|several|multiple|a couple of|a handful of|many)\s+pages\b/gi },
  { topic: "pages", kind: "vague", re: new RegExp(`\\b(?:\\d{1,2}|${NUMWORD})\\s?(?:to|-|–|or)\\s?(?:\\d{1,2}|${NUMWORD})[ -]?pages?\\b`, "gi") },
  { topic: "pages", kind: "fact", re: new RegExp(`\\b(?:\\d{1,3}|${NUMWORD}|single)[ -]?(?:web ?)?page(?:s|r)?\\b`, "gi") },
  { topic: "pages", kind: "fact", re: /\blanding page\b/gi },
  { topic: "pages", kind: "fact", re: new RegExp(`\\b(?:${PAGE})(?:(?:\\s*(?:,|&|/|\\band\\b)|[ \\t]*\\n[ \\t]*[-•*])+\\s*(?:${PAGE})\\b){2,}(?:\\s+pages?)?`, "gi") },

  // Features
  { topic: "contact_form", kind: "fact", re: /\b(?:contact|enquiry|inquiry|feedback|lead|sign-?up|registration|admission|application|quote|join(?:ing)?)\s+form\b/gi },
  { topic: "ordering", kind: "fact", re: /\b(?:online\s+(?:[a-z]+\s+)?(?:orders?|ordering|store|shop)|(?:take|accept|place|receive)\s+(?:[a-z]+\s+)?orders?(?:\s+online)?|e-?commerce(?:\s+(?:site|website|store))?|shopping cart|sell(?:ing)?\s+(?:[a-z]+\s+){0,3}online|order(?:ing)?\s+online)\b/gi },
  { topic: "payments", kind: "fact", re: /\b(?:(?:upi|cards?|online)(?:\s*(?:,|and|&|or)\s*(?:upi|cards?|net ?banking))*\s+payments?|payment gateway|razorpay|stripe|paytm|phonepe|pay(?:ing)?\s+online|(?<!blood )donations?(?:\s+(?:page|site|button))?(?! (?:camp|drive))|(?:selling|sell)\s+tickets)\b/gi },
  { topic: "booking", kind: "fact", re: /\b(?:(?:online|table|appointment|room|class)\s+bookings?|book(?:ing)?\s+(?:an?\s+)?(?:appointments?|tables?|rooms?|slots?|classes|online)|appointments?|reservations?|bookings?(?:\s+(?:system|calendar|page))?)\b/gi },
  { topic: "login", kind: "fact", re: /\b(?:(?:user |customer |member |admin |student )?(?:log ?-?in|sign ?-?in)|(?:user|customer|student) accounts?|members?(?:hip)? area|admin (?:panel|dashboard|area)|dashboard)\b/gi },
  { topic: "login", kind: "fact", re: /\b(?:(?:private|secure)\s+(?:(?:password|client|photo|online|student|member|image|customer)(?:[- ]protected)?\s+){0,2}(?:galler(?:y|ies)|albums?|section|portal|folders?|pages?)|password(?:[- ]protected)?\s+(?:(?:client|photo|online)\s+)?(?:galler(?:y|ies)|albums?|area|section|pages?|folders?)|members?[- ]only\s+(?:\w+\s+)?(?:area|section|pages?|content|galler(?:y|ies))|(?:client|customer|member|student|parent|staff|vendor|patient)s?\s+portal)\b/gi },
  { topic: "blog", kind: "fact", re: /\b(?:blog|news section|articles? section)\b/gi },
  { topic: "gallery", kind: "fact", re: /\b(?:(?:photo|image)\s+)?gallery\b/gi },
  { topic: "languages", kind: "fact", re: new RegExp(`\\b(?:${LANG})\\s*(?:(?:,|and|&|aur|/|\\+)\\s*(?:and\\s+)?(?:${LANG})\\s*)+(?:both|dono)?|\\b(?:multi-?lingual|bilingual)\\b`, "gi") },
  { topic: "integration", kind: "fact", re: /\b(?:google (?:sheets?|maps?|calendar|analytics)|whatsapp\s+(?:button|chat|link|integration|orders?)|crm|zoho|mailchimp|newsletter|instagram feed|tally|salesforce)\b/gi },
  { topic: "other_feature", kind: "fact", re: /\b(?:qr codes?|search bar|live chat|chatbot|notice board|(?:class |event )?time-?table|membership plans?|price list|testimonials|countdown|(?:event )?schedule|\d+ (?:products?|speaker profiles?|items|listings))\b/gi },

  { topic: "other", kind: "fact", re: /\b(?:(?:mobile|phone)[ -](?:friendly|responsive)|responsive)\b/gi },
  { topic: "contact_form", kind: "fact", re: /\brsvp(?:\s+form)?\b/gi },
  { topic: "seo", kind: "fact", re: new RegExp(`\\b${SEO}`, "gi") },

  // Style: never specific enough to confirm
  { topic: "design", kind: "vague", re: new RegExp(`(?<!\\b(?:seo|search engine|mobile|phone)[ -])(?!(?:professionals?|creative|friendly)\\s+(?:to|who|web|developers?|designers?|team|help|freelancers?|agency|studio|company|firm)\\b)\\b(?:(?:very|really|super|thoda|a bit)\\s+)?(?:${STYLE})(?:\\s*(?:,|and|&|aur|but)\\s*(?:${STYLE}))*(?:\\s+(?:look(?: and feel)?|design|feel|style|ui))?\\b`, "gi") },
  { topic: "design", kind: "vague", re: /\b(?:something\s+)?(?:just\s+)?(?:like|jaise|similar to|inspired by|same as)\s+(?:the\s+)?(?!(?:I|We|A|An|The|My|Our|You)\b)(?:[A-Z][\w&-]*(?:\.[a-z]+)?)(?:\s+[A-Z][\w&-]*)*/g },
  { topic: "design", kind: "fact", re: /\b(?:(?:ready-?made|wordpress|shopify|existing|free|paid)\s+(?:theme|template)|figma(?:\s+(?:file|design))?)\b/gi },
  { topic: "brand", kind: "fact", re: /\b(?:(?:our|my|the)\s+)?(?:logo|brand (?:guide(?:lines)?|colou?rs))\b/gi },

  // Who supplies what
  { topic: "content", kind: "fact", re: supply("text|content|copy|descriptions?|write-?ups?|words") },
  { topic: "photos", kind: "fact", re: supply("photos?|pictures?|images?|pics") },
  { topic: "revisions", kind: "approval_claim", re: /\bunlimited\s+(?:revisions?|changes|edits)\b/gi },
  { topic: "revisions", kind: "fact", re: new RegExp(`\\b(?:\\d|${NUMWORD})\\s+(?:rounds?\\s+of\\s+|free\\s+)?(?:revisions?|changes|edits|rounds?)\\b`, "gi") },
  { topic: "hosting", kind: "fact", re: /\b(?:(?:i|we)\s+(?:already\s+)?(?:have|own|bought|need)\s+(?:[a-z]+\s+){0,3}?(?:domain|hosting)(?:\s+(?:name\s+)?and\s+(?:domain|hosting))?|(?:new|move|change)\s+(?:[a-z]+\s+){0,4}?host(?:ing)?)\b/gi },
  { topic: "approver", kind: "fact", re: new RegExp(`\\b(?:i|we|my \\w+|our \\w+)\\s+(?:will|needs? to|must|has to|have to)\\s+(?:[a-z]+\\s+)?(?:approve|sign off|give the final)\\b`, "gi") },

  // Time and money
  { topic: "deadline", kind: "fact", re: new RegExp(`\\b(?:(?:by|before|on|from)\\s+)?(?:the\\s+)?${DATE}`, "gi"), needs: DUE },
  { topic: "deadline", kind: "vague", re: new RegExp(`\\b(?:asap|as soon as possible|urgent(?:ly)?|very soon|soon|quick(?:ly)?|immediately|right away|jaldi(?: se)?|fast turnaround|before\\s+(?:[a-z]+\\s+){0,2}?(?:diwali|holi|eid|christmas|new year|wedding season|summer|monsoon|season|launch|festival)|(?:by |before )?(?:next|this)\\s+(?:week(?:end)?|month|year|(?:${DAY})day)|by\\s+(?:${DAY})day|(?:in|within)\\s+(?:\\d+|a|a few|a couple of|${NUMWORD})\\s+(?:days?|weeks?|months?)(?:\\s+from (?:today|now))?|(?:by )?(?:the )?end of (?:the |this )?(?:month|year|week))\\b`, "gi") },
  { topic: "budget", kind: "fact", re: new RegExp(`(?:\\bbudget\\s+(?:is\\s+)?(?:of\\s+)?)?(?<![\\w])(?:(?:around|about|approx\\.?|roughly|under|up to|max(?:imum)?|between|from)\\s+)?(?:\\d[\\d,.]*\\s?(?:to|-|–|and)\\s?)?${MONEY}(?:\\s?(?:to|-|–|and)\\s?${MONEY})?(?:\\s+(?:max(?:imum)?|approx|or so))?`, "gi"), needs: /\b(?:budget|pay|spend|cost|charge|price|quote|under|within|max|fee|afford|set aside|allocated)\b|(?:\/|\bper |\ban )\s?(?:hour|hr)\b/i },
  { topic: "budget", kind: "fact", re: /\b(?:under|within|up to|max(?:imum)?|budget(?: is)?(?: of)?)\s+\d{1,3}(?:,\d{2,3})+\b(?!\s*(?:products?|items|people|users|pages))/gi },
  { topic: "budget", kind: "fact", re: /\b(?:pay|paid|paying|spend|spent|quoted|charged|cost)\s+(?:(?:us|me|you|them|up to|around|about)\s+)?\d{1,3}(?:,\d{2,3})+\b(?!\s*(?:products?|items|people|users|pages))/gi },
  { topic: "budget", kind: "fact", re: new RegExp(`(?:${BARE_BUDGET.source})(?:\\s?(?:rupees|rs|inr|dollars|usd|quid|bucks|pounds|euros?|gbp|aud|cad)\\b)?(?:\\s+max(?:imum)?\\b)?`, "gi") },
  { topic: "budget", kind: "vague", re: /\b(?:(?:i|we)\s+)?(?:haven['’]?t|have not)\s+(?:yet\s+)?(?:decided|fixed|set|finali[sz]ed)\s+(?:on\s+)?(?:(?:a|the|our|my)\s+)?budget\b/gi },
  { topic: "budget", kind: "vague", re: /\b(?:(?:my |our |the )?budget\s+(?:is\s+)?(?:a bit |very |quite )?(?:flexible|kam|not an issue|low|tight|small|open|not fixed|limited|no issue)|(?:flexible|low|small|tight|limited)\s+budget|reasonable (?:price|rate|cost)|(?<!\b(?:too|you were|you are|you're) )cheap(?:est)?|affordable|best price|good price|kam budget)\b/gi },

  // Purpose
  { topic: "business", kind: "fact", re: /(?<!\b(?:looking|searching|search|hunting|asking|waiting|hoping)\s)\bfor\s+(?:my|our|an?|the)\s+(?!(?:new\s+)?(?:web ?)?(?:site|website|page|app|price|time)\b)(?:(?!(?:with|that|which|where|so|and|to|who|by|please)\b)[\w’'&-]+)(?:\s+(?!(?:with|that|which|where|so|and|to|who|by|please|asap|urgent(?:ly)?|how|budget|must|should|can|could|will|needs?|has|have|is|are|using)\b)(?:(?:[A-Z]\.){2,}|[\w’'&-]+)){0,5}/gi, needs: /\b(?:site|website|page|store|shop|app|portal)\b/i },
];

export function findByRules(text: string): Candidate[] {
  const out: Candidate[] = [];
  for (const { topic, kind, re, needs } of RULES) {
    for (const m of text.matchAll(re)) {
      const lead = m[0].length - m[0].trimStart().length;
      let quote = m[0].trim();
      const start = m.index + lead;
      // "for the Hemp and Wool Association": a name does not stop at "and".
      if (topic === "business" && /\b[A-Z][\w’'-]*$/.test(quote)) quote += text.slice(start + quote.length).match(/^ (?:and|&) [A-Z][\w’'-]*(?: [A-Z][\w’'-]*){1,5}/)?.[0] ?? "";
      if (needs && !needs.test(sentenceAround(text, start))) continue;
      out.push({ topic, kind, quote, start, source: "rules" });
    }
  }
  // Sentences that try to instruct the tool, and hedged clauses no other rule read.
  for (const s of sentences(text)) {
    if (INSTRUCTION.test(s.text)) out.push({ topic: "other", kind: "instruction", quote: s.text, start: s.start, source: "rules" });
    else if (HEDGE.test(s.text) || APPROVAL.test(s.text)) {
      const claim = APPROVAL.test(s.text);
      const at = s.start + s.text.search(claim ? APPROVAL : HEDGE);
      const c = clauseAt(text, at, at + 1);
      if (!out.some((x) => x.start! < c.end && x.start! + x.quote.length > c.start) && c.end - c.start > 8)
        out.push({ topic: "other", kind: claim ? "approval_claim" : "conditional", quote: text.slice(c.start, c.end), start: c.start, source: "rules" });
    }
  }
  return out;
}

export function sentences(text: string): { text: string; start: number }[] {
  const out: { text: string; start: number }[] = [];
  for (const m of text.matchAll(/[^.!?\n]+(?:[.!?](?=\S)[^.!?\n]+)*[.!?]*/g)) {
    const lead = m[0].length - m[0].trimStart().length;
    if (m[0].trim()) out.push({ text: m[0].trim(), start: m.index + lead });
  }
  return out;
}

export function sentenceAround(text: string, at: number): string {
  return sentences(text).find((s) => at >= s.start && at < s.start + s.text.length)?.text ?? "";
}
