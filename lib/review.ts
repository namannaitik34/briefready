import type { Candidate, Item, Job, Review } from "./types";
import { settle } from "./checks";
import { BIG_NAME, jobOf, onlyHiring, OWN_WEB_APP } from "./job";
import { mask } from "./mask";
import { findByRules } from "./rules";

export const MAX_LENGTH = 6000;
export const MIN_LENGTH = 15;

/** The AI reads the kind of job better than rules do. A web app is still a site, whatever it is called. */
const kindOf = (text: string, items: Item[], ai?: Job): Job => (!ai ? jobOf(text, items) : ai !== "platform" && ai !== "other" && ai !== "repair" && OWN_WEB_APP.test(text) ? "app" : ai === "app" && /\bweb[ -]?app/i.test(text) ? "website"
  // "A web page like Airbnb but for boats": too big for website hours, even if the AI calls it a website.
  : ai === "website" && BIG_NAME.test(text) && jobOf(text, items) === "platform" ? "platform"
  : ai === "website" && onlyHiring(text) ? "other" : ai);

/** Builds a review from a message, using the AI's proposals when there are any. */
export function buildReview(message: string, fromAi: Candidate[] = [], job?: Job): { review: Review; dropped: number } {
  const safe = mask(message);
  const { items, dropped } = settle(safe, [...fromAi, ...findByRules(safe)]);
  // Same length as the original, so positions carry over and quotes show the real words.
  for (const i of items) i.quote = message.slice(i.start, i.end);
  return { review: { message, items, answers: {}, hours: {}, additions: [], job: kindOf(safe, items, job) }, dropped };
}
