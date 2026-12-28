import type { Candidate, Review } from "./types";
import { settle } from "./checks";
import { mask } from "./mask";
import { findByRules } from "./rules";

export const MAX_LENGTH = 6000;
export const MIN_LENGTH = 15;

/** Builds a review from a message, using the AI's proposals when there are any. */
export function buildReview(message: string, fromAi: Candidate[] = []): { review: Review; dropped: number } {
  const safe = mask(message);
  const { items, dropped } = settle(safe, [...fromAi, ...findByRules(safe)]);
  // Same length as the original, so positions carry over and quotes show the real words.
  for (const i of items) i.quote = message.slice(i.start, i.end);
  return { review: { message, items, answers: {}, hours: {}, additions: [], notSite: !looksLikeWebsite(message) || asksForApp(message) }, dropped };
}

export const looksLikeWebsite = (text: string) =>
  /\b(?:web ?sites?|sites?|web ?pages?|landing page|home ?page|pages?|online (?:store|shop)|e-?commerce|portal|blog|domain|wordpress|shopify|web ?app)\b/i.test(text);

/** Asks for a phone app and mentions a site only as something the client already has. */
function asksForApp(text: string): boolean {
  const app = /\b(?:need|want|build(?:ing)?|make|making|create|develop|design|looking for)\W+(?:(?!web\b)[\w’']+\W+){0,4}?(?:app|application)\b(?!\s+(?:store|like))/i;
  const site = /\b(?:web ?sites?|sites?|landing page|web ?pages?|home ?page|online (?:store|shop)|e-?commerce|portal|web[ -]?app)\b/i;
  const owned = /\b(?:have|has|got|our|my|existing|current|old)\W+(?:(?:a|an|the|our|own|good|old|existing|current)\W+)*(?:web ?site|site|web ?page|home ?page|online (?:store|shop))\b/gi;
  return app.test(text) && !site.test(text.replace(owned, ""));
}
