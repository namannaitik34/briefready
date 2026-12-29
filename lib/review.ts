import type { Candidate, Item, Job, Review } from "./types";
import { settle } from "./checks";
import { BIG_NAME, jobOf, MANY_SITES, onlyHiring, onlyLaterPlatform, OWN_WEB_APP, SOFTWARE, wholeRedesign, withApp } from "./job";
import { mask } from "./mask";
import { findByRules } from "./rules";

export const MAX_LENGTH = 6000;
export const MIN_LENGTH = 15;

/** The AI reads the kind of job better than rules do, except where the words leave no doubt. */
function kindOf(text: string, items: Item[], ai?: Job): Job {
  if (!ai) return jobOf(text, items);
  if (ai === "repair") return !wholeRedesign(text) ? ai : SOFTWARE.test(text) ? "app" : "website";
  if (ai === "platform") return onlyLaterPlatform(text) ? "website" : ai;
  if (ai === "other") return ai;
  if (OWN_WEB_APP.test(text) || (ai === "website" && withApp(text))) return "app";
  // A new web app is still a site, whatever it is called.
  if (ai === "app") return /\bweb[ -]?app/i.test(text) ? "website" : ai;
  // "A web page like Airbnb but for boats": too big for website hours, even if the AI calls it a website.
  if (BIG_NAME.test(text) && jobOf(text, items) === "platform") return "platform";
  return onlyHiring(text) || MANY_SITES.test(text) ? "other" : ai;
}

/** Builds a review from a message, using the AI's proposals when there are any. */
export function buildReview(message: string, fromAi: Candidate[] = [], job?: Job): { review: Review; dropped: number } {
  const safe = mask(message);
  const { items, dropped } = settle(safe, [...fromAi, ...findByRules(safe)]);
  // Same length as the original, so positions carry over and quotes show the real words.
  for (const i of items) i.quote = message.slice(i.start, i.end);
  return { review: { message, items, answers: {}, hours: {}, additions: [], job: kindOf(safe, items, job) }, dropped };
}
