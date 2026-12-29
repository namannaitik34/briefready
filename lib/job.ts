import type { Item, Job } from "./types";

/**
 * What kind of job the message asks for. The starter hours are made for building ordinary websites,
 * so for anything else no hours are shown. Plain rules decide, and the freelancer can overrule them.
 */
const SITE = "(?:web ?-?sites?|sites?|landing page|web ?pages?|home ?page|one[- ]pager|online (?:store|shop)|e-?commerce(?: store| shop)?|web ?-?shop|portal|web[ -]?app|wordpress|shopify|blog|store|shop)";
const NEW_SITE = new RegExp(
  `\\b(?:need|want|wanted|build(?:ing)?|make|making|create|creating|develop|design(?:ing)?|set ?up|launch|looking (?:for|to get)|get|require|quot(?:e|ation) for|after|chahiye|help with)\\W+(?:(?!fix|repair|change|update|add|our\\b|my\\b|existing|current|app\\b)[\\w’'&-]+\\W+){0,6}?${SITE}\\b(?! (?:owner|manager|visit))` +
  `|\\b(?:web ?site|site|online store|landing page|portal)\\b[^.!?\\n]{0,60}\\b(?:chahiye|banwan\\w+|banan\\w+|bana (?:do|sakte)|needed|required|from scratch)\\b` +
  `|\\bnew (?:web ?)?site\\b|\\b(?:re-?design|re-?build|re-?do|revamp|overhaul|rework|refresh|moderni[sz]e|replace|migrate|move)\\w*\\b[^.!?\\n]{0,50}\\b(?:web ?site|site|store|shop|page|blog)\\b|\\b(?:web ?site|site|store|page)\\b[^.!?\\n]{0,50}\\b(?:re-?design|re-?build|re-?do|re-?done|revamp|overhaul|refresh|makeover|outdated|from scratch)\\w*\\b|^\\W*(?:hi|hello|hey|namaste)?\\W*(?:[\\w’'&-]+\\W+){0,3}?(?:web ?site|site|landing page|online store)\\W+for\\b`, "i");
const FIX = /\b(?:fix(?:ed|ing)?|repair(?:ed)?|broken?|stopped (?:working|sending|loading)|(?:not|isn['’]?t|doesn['’]?t|won['’]?t|nahi)\s+(?:\w+\s+)?(?:work(?:ing)?|load(?:ing)?|send(?:ing)?|show(?:ing)?|open(?:ing)?|chal\w*)|hacked|malware|debug|bugs?|glitch\w*|crash(?:es|ed|ing)?|down since|error|(?:change|badal\w*|theek|thik|sahi)\s+kar\w*|(?:one|small|quick|minor|tiny|little|few)\s+(?:\w+\s+)?(?:changes?|tweaks?|updates?|fix(?:es)?|edits?|jobs?|tasks?)|(?:add|change|update|swap|replace|remove|install|speed up|move)\b[^.!?\n]{0,60}\b(?:to|on|in|of|from)\s+(?:my|our|the|an?)\s+(?:\w+\s+){0,2}?(?:existing|current|wordpress|shopify|wix|squarespace|web ?site|site|store|page|header|footer|menu))\b/i;
export const BIG_NAME = /\b(?:market ?-?place|multi-?vendor|two-?sided|saas platform|social network|aggregator)\b|(?<!\b(?:old|current|existing|another|same|different)\s)\bplatform\b(?=[^.!?\n]{0,80}\b(?:where|for|like|that|connect\w*|to connect|between)\b)|(?<!\b(?:look|looks|feel|feels|design|designed|style|styled|theme|clean|simple)\s)\blike\s+(?:an?\s+)?(?:airbnb|uber|ola|amazon|flipkart|etsy|ebay|zomato|swiggy|olx|upwork|fiverr|booking\.com|makemytrip|urban ?(?:company|clap)|doordash|instacart|linkedin|facebook|tripadvisor|justdial|zillow|99acres|meesho|udemy|coursera)\b/i;
const PLATFORM = new RegExp(`${BIG_NAME.source}|\\b(?:hosts|sellers|vendors|landlords|tutors|drivers|farmers|providers|freelancers|artists|restaurants|teachers|experts|shops|stylists|trainers)\\s+(?:(?:can|could|will|should|to|must)\\s+)?(?:(?:be able to\\s+)?)(?:list|sign ?up|register|upload|create (?:their|a) (?:profile|shop|store|account)|sell|post|set their|join)\\b|\\b(?:we|platform|admin)\\s+(?:\\w+\\s+)?(?:takes?|keeps?|gets?|charges?|earns?)\\s+(?:an?\\s+)?(?:\\d+\\s?%|commission|cut)`, "i");
const APP = /\b(?:need|want|build(?:ing)?|make|making|create|develop(?:er)?|design|looking for|get|chahiye)\W+(?:(?!web\b)[\w’'-]+\W+){0,6}?(?:mobile |android |ios |iphone |phone )?(?:app|application)s?\b(?!\s+(?:store|like))|\b(?:mobile|android|ios|iphone|flutter|react native)\s+(?:(?:and|or|&|\/)\s*(?:android|ios|iphone)\s+)?app(?:lication)?s?\b[^.!?\n]{0,60}\b(?:chahiye|banwan\w+|needed|for)\b/i;
/** Jobs around a site that are not building one. */
const OTHER_JOB = /\b(?:need|want|looking for|require|hire|get|chahiye|make|design|create|edit|write|shoot|manage|run)\W+(?:[\w’'-]+\W+){0,5}?(?:logos?|brochures?|flyers?|posters?|banners?|business cards?|visiting cards?|video (?:edit\w*|shoot)|videos?|reels?|(?:social media|instagram|facebook|youtube)\s+(?:\w+\s+)?(?:posts?|templates?|management|manager|channel|ads?|marketing|strategy)|product descriptions?|blog posts?|articles?|copywrit\w+|content writ\w+|translat\w+|voice ?-?over|illustrations?|packaging|t-?shirts?|menu cards?|photo ?shoots?|photo editing|excel|spreadsheets?|power ?point|pitch deck|presentation|data entry|google ads|chrome extension|browser extension|desktop (?:app|software)|business plan)\b/i;
const OWNED = /\b(?:have|has|got|our|my|existing|current|old|for|on|to|in)\W+(?:(?:a|an|the|our|my|own|good|old|existing|current|wordpress|shopify|wix)\W+)*(?:web ?site|site|web ?page|home ?page|online (?:store|shop)|store|shop)\b/gi;
/** "We don't need a website yet" */
const NOT_WANTED = new RegExp(`\\b(?:don['’]?t|do not|didn['’]?t|not|no|without)\\s+(?:[\\w’']+\\s+){0,4}?(?:web ?site|site|landing page|online store)\\b(?:\\s+yet)?`, "gi");
/** A site is often described only by what it does: "searchable listings with a map". */
const SITE_WORDS = new RegExp(`\\b(?:${SITE}|pages?|domain|online)\\b`, "i");
/** Work on software that already exists: "I have a working web app and need the back end". */
export const OWN_WEB_APP = /\b(?:have|has|our|my|existing|working|current|improv\w+|maintain\w*|fix\w*)\b[^.!?\n]{0,50}\bweb(?:-based)?[ -]?app(?:lication)?s?\b/i;
/** "I am looking for a Shopify developer. Experience: …": a person is wanted, and no site is described. */
const HIRING = /\b(?:looking for|need|want|seeking|hiring|require)\s+(?:an?\s+)?(?:[\w-]+\s+){0,3}(?:developer|designer|freelancer|programmer)\b(?!\s+(?:to|who (?:can|will)|that can)\s+(?:build|make|create|design|develop|set ?up)\b)/i;
const ANY_SITE = /\b(?:web ?sites?|sites?|stores?|shops?|(?:web ?|landing )?pages?|blog|portal|portfolio|web ?app\w*)\b/i;
export const onlyHiring = (text: string) => HIRING.test(text) && !ANY_SITE.test(text);
/** The hours are for one site. */
export const MANY_SITES = /\b(?:need|want|build|create|make|design|develop|require|looking for)\W+(?:me\s+|to (?:build|create|make|design)\s+)?(?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|\d\d)\s+(?!or\b)(?:[\w-]+\s+){0,2}(?:web ?sites|sites|stores)\b(?!\s+(?:i|we|that i|you|as)\b)/i;
/** "Completely redesign the existing site" is no small repair. */
const WHOLE = /\b(?:complete(?:ly)?|full(?:y)?|entire(?:ly)?|total(?:ly)?|whole)\b[^.!?\n]{0,30}\b(?:re-?design|re-?build|overhaul|re-?vamp)\w*|\b(?:re-?design|re-?build|overhaul|re-?vamp)\w*\b[^.!?\n]{0,20}\b(?:complete|entire|whole|full)\b/i;
/** "Website and app", "companion app (iOS & Android)" */
const SITE_AND_APP = /\b(?:web ?site|site)\s+(?:and|&|\+|plus)\s+(?:an?\s+)?(?:mobile |companion |phone |native )?app\b|\b(?:companion|mobile|native)\b[^.!?\n]{0,30}\bapp\b[^.!?\n]{0,20}\b(?:ios|android)\b/i;
export const withApp = (text: string) => text.split(/(?<=[.!?\n])/).some((s) => SITE_AND_APP.test(s) && !ONE_DAY.test(s) && !/\b(?:don['’]?t|do not|not|no|without|or)\b/i.test(s));
export const wholeRedesign = (text: string) =>
  text.split(/(?<=[.!?\n])/).some((s) => WHOLE.test(s) && !/\b(?:don['’]?t|do not|not|no|never|without|rather than|instead of)\b/i.test(s.slice(0, s.search(WHOLE) + 12)));
export const SOFTWARE = /\b(?:saas|web(?:-based)?[ -]?app(?:lication)?s?|software)\b/i;
/** "Later it may become a marketplace": what might come one day does not decide this job. */
const ONE_DAY = /\b(?:in (?:the )?future|a future|future (?:multi|market|expansion)|later(?: on)?|eventually|phase (?:2|two)|one day|down the (?:line|road))\b/i;
export const onlyLaterPlatform = (text: string) => {
  const now = text.split(/(?<=[.!?\n])/).filter((s) => !ONE_DAY.test(s)).join(" ");
  return now.length < text.length && PLATFORM.test(text) && !PLATFORM.test(now) && NEW_SITE.test(now);
};
const SITE_PARTS = new Set(["pages", "contact_form", "ordering", "payments", "booking", "login", "blog", "gallery", "languages", "integration", "seo", "hosting"]);

export function jobOf(text: string, items: Item[]): Job {
  text = text.replace(NOT_WANTED, " ");
  const own = text.replace(OWNED, " ");
  const parts = new Set(items.filter((i) => !i.ignored && !i.excluded && SITE_PARTS.has(i.topic)).map((i) => i.topic)).size;
  const newSite = NEW_SITE.test(text);
  if (onlyHiring(text) || MANY_SITES.test(text)) return "other";
  if (onlyLaterPlatform(text)) return "website";
  if (PLATFORM.test(text) && !(APP.test(text) && !newSite)) return "platform";
  if (newSite) return "website";
  if (APP.test(text)) return "app";
  if (OTHER_JOB.test(own) && parts < 3) return "other";
  if (FIX.test(text)) return "repair";
  return SITE_WORDS.test(text) || parts >= 2 ? "website" : "other";
}
