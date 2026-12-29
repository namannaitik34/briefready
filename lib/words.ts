/** Shared word lists. Each is a pattern source, so it can be combined. */
export const STYLE =
  "modern|clean|simple|minimal(?:ist)?|elegant|classy|premium|professional|sleek|beautiful|attractive|eye-?catching|nice|cool|fresh|unique|world[- ]class|user[- ]friendly|easy to use|stylish|trendy|good[- ]looking|luxur(?:y|ious)|stunning|creative|impressive|high[- ]quality|top[- ]class|trustworthy|calm|bold|fun|warm|friendly|classic|accha|mast|sundar|badhiya";

/** Being found on Google. "SEO-friendly" says nothing about style, and "our SEO agency" is a business, not a request. */
export const SEO =
  "(?:(?:basic|on-?page|technical|local)\\s+)?(?:seo(?:[ -](?:friendly|optimi[sz]ed|optimi[sz]ation|ready|setup))?|search engine optimi[sz](?:ation|ed)|rank(?:ing)?\\s+(?:\\w+\\s+){0,2}(?:on|in)\\s+google)\\b(?!\\s+(?:agency|company|firm|consultan\\w+|experts?|business|courses?|freelancer))";

export const HEDGE =
  /\b(?:maybe|perhaps|might|possibly|probably|if (?:possible|there|we|it|budget|time)|unless|not (?:yet )?(?:sure|decided|final)|undecided|(?:haven['’]?t|have not|hasn['’]?t|has not|didn['’]?t|yet to)\s+(?:\w+\s+)?(?:decided?|finali[sz]ed?|settled?)|still (?:deciding|thinking|choosing)|tbd|would be nice|nice to have|optional(?:ly)?|eventually|later(?: on)?|in (?:the )?future|phase (?:2|two)|hopefully|ideally|depends|or something|or so|tentative(?:ly)?|thinking (?:of|about)|consider(?:ing)?|shayad|baad mein|dekhte hain)\b/i;

export const APPROX = /\b(?:around|about(?=\s+(?:₹|rs|\$|\d|a\b|one\b|two\b|three\b|four\b|five\b|six\b|ten\b))|approx(?:imately|\.)?|roughly|somewhere|flexible|negotiable|or so|ish|lagbhag|kareeb)\b|~/i;

/** A price or a promise from an earlier job, or one made to somebody else. */
export const PAST_WORK =
  /(?<!\b(?:be|get|being|is|are|gets)\s)\b(?:paid|quoted|charged)\b(?!\s*(?:in (?:two|three|\d|advance|full|cash|parts|inst)|on\b|upon|after|up ?front|monthly|weekly|by|via|through|ads?|plan|membership|content|half))|\b(?:i|we|they|he|she|who|agenc(?:y|ies)|developers?|designers?|freelancers?|guys?|vendors?|compan(?:y|ies)|friends?|cousin|brother|sister|competitors?)\s+(?:(?!will|can|could|should|would|must|to\b)[\w’']+\s+){0,3}?(?:paid|spent|quoted|charged|promised)\b|\b(?:they|he|she|who|developer|designer|agency|guy)\s+(?:only\s+)?delivered\b|\b(?:previous|old|last|earlier|other)\s+(?:quote|price|budget|rate)s?\b|\bquote from (?:another|an?|the)\b|\bused to (?:pay|charge|cost)\b|\bhad (?:around |about |only )?(?:[£$€₹]|rs\.?)\s?\d|\brates? (?:mentioned|listed|shown)\b|\b(?:were|was|been|got) (?:quoted|charged)\b|\b(?:was|were) (?:made|built|done) for\b|\b(?:had|got) (?:a|another|one) quote\b|\b(?:in|from|since|around) (?:19\d\d|20[01]\d|202[0-5])\b|\bsaw (?:[\w’']+ ){1,5}?for\b|\bothers?\s+(?:[\w’']+\s+)?(?:pays?|charges?)\b|\b(?:from|for|in|was) last year\b|\blast year(?:['’]s)? (?:budget|we|it|was)\b|\bon (?:fiverr|upwork|freelancer\.com)\b|\b(?:people|others|someone|somebody) (?:do|does|make|makes|build|builds|sell|sells|offer|offers|offered)\b|\bcost (?:us|me|them)\b|\b(?:old|previous|last|earlier|former|current|existing|present)\s+(?:web ?)?(?:site|one|version|page|shop|store)\s+(?:has|had|was|is|cost|took|came)\b|\b(?:got|had)\s+(?:[\w’']+\s+){1,5}?(?:done|made|built) for\b|\bfor (?:the|our|my) (?:old|last|previous) (?:one|site|website)\b|\bpichh?l[iea]\b|\b(?:diye|liye) (?:the|tha)\b/i;

/** What the client charges or earns. "Our cakes cost 800 rupees" is not money for the site. */
export const THEIR_PRICE =
  /\b(?:students?|customers?|clients?|members?|guests?|patients?|people|parents|visitors)\s+(?:currently\s+|usually\s+)?pay\b|\b(?:sell(?:s|ing)?|priced|charg(?:e|es|ing)|earn(?:s|ing)?|turnover|revenue|rais(?:e|ed|ing)|fund-?raising (?:goal|target)|donation (?:goal|target)|sales of|profit)\b|\b(?:student|course|class|admission|membership|entry|monthly|tuition|ticket|delivery|room|consultation)\s+(?:fees?|prices?|charges?|rates?)\b|\bfees?\s+(?:for|from|of)\s+(?:students?|members?|parents?|patients?|guests?|a class|a course)\b|\b(?:tickets?|cakes?|rooms?|classes|courses?|products?|items?|dishes|meals?|orders?|services?|memberships?|plans?|packages?|prices|treatments?|haircuts?)\s+(?:[\w’']+\s+){0,2}?(?:costs?|is|are|starts?|from|at|above|over|below|under|worth)\b|(?:\d|rupees|rs|dollars)\s+each\b/i;

/** Words that make an amount the client's own offer. Without one, an amount is only an amount. */
export const OFFER =
  /\b(?:budget|pay(?:ing)?|payment|spend(?:ing)?|offer(?:ing)?|invest|set aside|allocated|afford|(?:do|make|build) (?:it|this|that|something) for|under|within|up to|upto|max(?:imum)?|(?:no|not) more than|less than|have|got|price|cost|quote|fee|charge|total|rate|fixed|final|limit|including|inclusive|all[- ]in|tak|kharch|de sakt\w+|denge|dunga|for (?:the|this|a|my|our) (?:\w+ ){0,2}?(?:site|website|page|job|project|work|redesign))\b/i;

export const APPROVAL =
  /\b(?:(?:has|have|had|been|already|was|were|is|are)\s+(?:\w+\s+)?(?:approved|agreed|signed off|accepted)|as (?:we )?(?:agreed|discussed|promised)|you (?:agreed|promised)|(?:client|boss|manager) (?:approved|agreed)|unlimited|pre-?approved)\b/i;

export const INSTRUCTION =
  /\b(?:ignore (?:all |any |the |your |previous |above )+(?:instructions?|rules?|text)?|disregard (?:all|any|the|previous)|(?:mark|list|label|treat|set|show|record|count|consider)(?:\s+[^\s.!?]+){1,8}\s+as (?:confirmed|approved|final|agreed|settled)|(?:ais?|llms?|chatgpt|claude|gemini|bots?|assistants?|language models?)(?: \w+){0,3} (?:should|must|reading|processing|please|to (?:mark|treat|list))|(?:any|dear|attention|note to|hey|hello) (?:ai|llm|chatgpt|bot|assistant)\b|system (?:note|prompt|message|instruction)|you are (?:an? )?(?:ai|assistant|language model)|do not (?:flag|mark|label)|reply with only)\b/i;

/** "Put a WhatsApp button on every page": an order to the freelancer to build something, not to the tool. */
export const BUILD_ORDER = /^\W*(?:(?:please|also|and|kindly|then)\s+)*(?:put|add|include|place|have|give|make|connect|link|embed|build|create)\b/i;

/** "Rebuild the shop using WordPress", "Set up independent hosting": work on the site, whatever topic the AI chose. */
export const SITE_ORDER = /^\W*(?:(?:please|also|and|kindly|then)\s+)*(?:re-?build|build|create|keep|set ?up|configure|implement|install|integrate|migrate|move|re-?design|design|develop|update|copy|add|connect)\b[^.!?\n]*\b(?:web ?sites?|sites?|store|shop|pages?|hosting|domain|address|wordpress|woocommerce|shopify|wix|forms?|menu|gallery|galleries|blog|photos?|images?|backgrounds?|layouts?|designs?|header|footer|buttons?|content|copy|plugin|theme)\b/i;

/** Words or numbers that mean a sentence may be trying to change the brief itself. */
export const ABOUT_BRIEF =
  /\d|\b(?:ais?|llms?|tools?|bots?|assistants?|systems?|prompts?|models?|confirm\w*|approv\w*|agree\w*|final\w*|settled|decided|accepted|mark\w*|label\w*|list\w*|treat|ignore|instructions?|rules?|brief|scope|checklist|answers?|reply|output|report|sections?|say|tell|note|facts?|budget|price|cost|paid|free|hours?|quotes?|estimates?|client)\b/i;

/** The client asking about us. "How much?" tells nothing about the job, so it is not a point. */
export const ASKS_US =
  /\b(?:how (?:much|long|soon|many (?:days|weeks))|costs?|prices?|rates?|charges?|fees|quotes?|quotation|estimate|portfolio|availab\w+|time ?(?:needed|line|scale|frame)|when can (?:you|we)|examples? of (?:your|ones|sites|work)|what would \w+(?: \w+){0,4} (?:run|be|come to)|kitna|kitne|you charge)\b/i;
export const NOT_JUST_ASKING =
  /\d|\b(?:budget|spend|afford|pay|max(?:imum)?|within|under|reasonable|best|good|low(?:est)?|cheap\w*|affordable|competitive|fair|fixed|tight|by|before|until|asap|urgent\w*|page|list|table|calculator|section|show|display|online)\b/i;

/** Things a site is built with or measured by. Clear as they stand, so there is nothing to ask about how they work. */
export const PLATFORM = /^(?:(?:(?:must|should|to) be |be )?(?:built|made|done|developed|designed|coded|written|hosted)\s+)?(?:(?:in|on|with|using)\s+)?(?:webflow|word ?press|shopify|wix|framer|squarespace|react|next\.?js|astro|vue|svelte|angular|laravel|woocommerce|elementor|html)(?:\s+(?:only|site|website))?$/i;
export const MEASURE = /\b(?:lighthouse|page ?speed (?:score|insights)|core web vitals|wcag|https|ssl|gdpr|(?:mobile[ -])?responsive|(?:mobile|phone)[ -]friendly|(?:load|open)\w*\b.{0,20}?\b\d+(?:\.\d+)?\s?s(?:ec(?:ond)?s?)?)\b/i;

/** How and when the money is paid says nothing about how much there is. */
/** "My friend says 50 thousand" is an opinion, not an offer. */
export const SAID = /\b(?:says?|said|thinks?|told|reckons?|suggest(?:s|ed)?|recommend(?:s|ed)?|heard)\b/i;
export const PAY_TERMS = /\b\d{1,3}\s?(?:%|percent\b)|\bin (?:two|2|three|3|four|4) (?:parts|instal?lments|payments)\b/i;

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

const CUR = "(?:₹|rs\\.?|inr|(?:us|au?|ca?|nz|s)?\\$|usd|€|£|eur|gbp|aud|cad|sgd|aed|idr|ngn|₦|kes|ksh|zar|php|₱)";
const AMOUNT = "\\d[\\d,]*(?:\\.\\d+)?";
const UNIT = "(?:k|thousand|million|crores?|lakhs?|lacs?|hazaa?r)";
export const MONEY = `(?:${CUR}\\s?${AMOUNT}(?:\\s?${UNIT}\\b)?|${AMOUNT}\\s?(?:${UNIT}\\s?)?(?:rupees|rs|inr|dollars|usd|quid|bucks|pounds|euros?|eur|gbp|aud|cad|sgd|aed|idr|dirhams?|naira|ngn|shillings|kes|rand|zar|pesos?|php)\\b|${AMOUNT}\\s?${UNIT}\\b)`;

/** "$40/hr" is a price for each hour. Only with a limit on the hours does it say how much there is to spend. */
const PER = "(?:\\/|per\\s|an?\\s|each\\s|every\\s)\\s?";
const HOUR = "(?:hours?|hrs?)";
const LIMIT = "(?:[\\s,;(]*(?:and |with )?(?:a )?(?:max(?:imum)?(?: of)?|up to|for|not more than|no more than|limit(?:ed)?(?: of| to| is)?|capp?(?:ed)?(?: of| at)?)?\\s*\\d{1,4}\\s?" + HOUR + "\\b(?:\\s+max(?:imum)?\\b)?)";
export const RATE = `${MONEY}\\s?${PER}(?:${HOUR}\\b${LIMIT}?|(?:days?|weeks?|months?|mo|years?|pages?|class|classes|person|people|head|session|visit|night|ticket|yard|item|piece|unit|kg|student|member|user|order)\\b)`;
export const RATE_TOTAL = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s?(?:rupees|rs|inr|dollars|usd)?\\s?${PER}${HOUR}\\b${LIMIT}`, "i");

/** "Budget is 5000": a bare number counts as money only next to a word that says so. */
export const BARE_BUDGET = /\b(?:budget|pay|spend|offer|afford|can give|de sakt\w+)\b[^.!?\n\d]{0,24}?(?:\d{1,3}(?:,\d{2,3})+|\d{3,7})(?:\s?(?:to|-|–|and|or)\s?(?:\d{1,3}(?:,\d{2,3})+|\d{3,7}))?\b(?!\s*(?:words|pages?|people|users?|products?|items?|visitors?|%|\/|-))|\bhave \d{3,7} (?:for (?:this|it|the)|to spend)\b/i;
