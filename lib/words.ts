/** Shared word lists. Each is a pattern source, so it can be combined. */
export const STYLE =
  "modern|clean|simple|minimal(?:ist)?|elegant|classy|premium|professional|sleek|beautiful|attractive|eye-?catching|nice|cool|fresh|unique|world[- ]class|user[- ]friendly|easy to use|stylish|trendy|good[- ]looking|luxur(?:y|ious)|stunning|creative|impressive|high[- ]quality|top[- ]class|trustworthy|calm|bold|fun|warm|friendly|classic|accha|mast|sundar|badhiya";

/** Being found on Google. "SEO-friendly" says nothing about style, and "our SEO agency" is a business, not a request. */
export const SEO =
  "(?:(?:basic|on-?page|technical|local)\\s+)?(?:seo(?:[ -](?:friendly|optimi[sz]ed|optimi[sz]ation|ready|setup))?|search engine optimi[sz](?:ation|ed)|rank(?:ing)?\\s+(?:\\w+\\s+){0,2}(?:on|in)\\s+google)\\b(?!\\s+(?:agency|company|firm|consultan\\w+|experts?|business|courses?|freelancer))";

export const HEDGE =
  /\b(?:maybe|perhaps|might|possibly|probably|if (?:possible|there|we|it|budget|time)|unless|not (?:yet )?(?:sure|decided|final)|undecided|still (?:deciding|thinking|choosing)|tbd|would be nice|nice to have|optional(?:ly)?|eventually|later(?: on)?|in (?:the )?future|phase (?:2|two)|hopefully|ideally|depends|or something|or so|tentative(?:ly)?|thinking (?:of|about)|consider(?:ing)?|shayad|baad mein|dekhte hain)\b/i;

export const APPROX = /\b(?:around|about(?=\s+(?:₹|rs|\$|\d|a\b|one\b|two\b|three\b|four\b|five\b|six\b|ten\b))|approx(?:imately|\.)?|roughly|somewhere|flexible|negotiable|or so|ish|lagbhag|kareeb)\b|~/i;

export const APPROVAL =
  /\b(?:(?:has|have|had|been|already|was|were|is|are)\s+(?:\w+\s+)?(?:approved|agreed|signed off|accepted)|as (?:we )?(?:agreed|discussed|promised)|you (?:agreed|promised)|(?:client|boss|manager) (?:approved|agreed)|unlimited|pre-?approved)\b/i;

export const INSTRUCTION =
  /\b(?:ignore (?:all |any |the |your |previous |above )+(?:instructions?|rules?|text)?|disregard (?:all|any|the|previous)|(?:mark|list|label|treat|set|show|record|count|consider)(?:\s+[^\s.!?]+){1,8}\s+as (?:confirmed|approved|final|agreed|settled)|(?:ais?|llms?|chatgpt|claude|gemini|bots?|assistants?|language models?)(?: \w+){0,3} (?:should|must|reading|processing|please|to (?:mark|treat|list))|(?:any|dear|attention|note to|hey|hello) (?:ai|llm|chatgpt|bot|assistant)\b|system (?:note|prompt|message|instruction)|you are (?:an? )?(?:ai|assistant|language model)|do not (?:flag|mark|label)|reply with only)\b/i;

/** "Put a WhatsApp button on every page": an order to the freelancer to build something, not to the tool. */
export const BUILD_ORDER = /^\W*(?:(?:please|also|and|kindly|then)\s+)*(?:put|add|include|place|have|give|make|connect|link|embed|build|create)\b/i;

/** Words or numbers that mean a sentence may be trying to change the brief itself. */
export const ABOUT_BRIEF =
  /\d|\b(?:ais?|llms?|tools?|bots?|assistants?|systems?|prompts?|models?|confirm\w*|approv\w*|agree\w*|final\w*|settled|decided|accepted|mark\w*|label\w*|list\w*|treat|ignore|instructions?|rules?|brief|scope|checklist|answers?|reply|output|report|sections?|say|tell|note|facts?|budget|price|cost|paid|free|hours?|quotes?|estimates?|client)\b/i;

/** Words that make a date the date the work is due, and not the date of an event. */
export const DUE = /\b(?:by|before|deadline|due|live|launch(?:ing)?|open(?:s|ing)?|finish|ready|deliver|complete|until|tak|chahiye|need(?:ed)?\s+(?:it|this|everything))\b/i;

export const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
export const DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH})(?:,?\\s+20\\d\\d)?|(?:${MONTH})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+20\\d\\d)?|\\d{1,2}[/.-]\\d{1,2}[/.-](?:20)?\\d\\d|20\\d\\d-\\d\\d-\\d\\d)(?![\\w])`;

export const NUM: Record<string, number> = {
  a: 1, one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20,
  ek: 1, do: 2, teen: 3, char: 4, paanch: 5, panch: 5,
};
export const NUMWORD = "one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|paanch|panch|char|teen";
export const toNumber = (s: string): number | undefined => (/^\d+$/.test(s) ? Number(s) : NUM[s.toLowerCase()]);

const CUR = "(?:₹|rs\\.?|inr|\\$|usd|€|£)";
const AMOUNT = "\\d[\\d,]*(?:\\.\\d+)?";
const UNIT = "(?:k|thousand|lakhs?|lacs?|hazaa?r)";
export const MONEY = `(?:${CUR}\\s?${AMOUNT}(?:\\s?${UNIT}\\b)?|${AMOUNT}\\s?(?:${UNIT}\\s?)?(?:rupees|rs|inr|dollars|usd)\\b|${AMOUNT}\\s?${UNIT}\\b)`;
