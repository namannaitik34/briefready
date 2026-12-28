import type { Candidate, Review } from "./types";
import { settle } from "./checks";
import { jobOf } from "./job";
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
  return { review: { message, items, answers: {}, hours: {}, additions: [], job: jobOf(safe, items) }, dropped };
}
