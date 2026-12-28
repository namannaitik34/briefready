import { APPROX, HEDGE, RATE_TOTAL } from "./words";
import type { Decision, Hours } from "./types";

/** Money is worked out here and shown to the freelancer only. Nothing in this file is used by the brief or the questions. */
export const CURRENCIES = ["₹", "$", "€", "£"] as const;
export type Currency = (typeof CURRENCIES)[number];
export interface Rate { amount: number; currency: Currency }

const SIGN: [RegExp, Currency][] = [[/₹|\b(?:rs|inr|rupees?)(?![a-z])/i, "₹"], [/\$|\b(?:usd|dollars?)\b/i, "$"], [/€|\b(?:eur|euros?)\b/i, "€"], [/£|\b(?:gbp|pounds?)\b/i, "£"]];
const TIMES: Record<string, number> = { k: 1e3, thousand: 1e3, hazar: 1e3, hazaar: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, million: 1e6 };
const NUMBER = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s?(${Object.keys(TIMES).sort((a, b) => b.length - a.length).join("|")})?(?![a-z\\d%])`, "gi");
/** "At least 20,000" and "₹500 an hour" are amounts, but not the most the client will pay. */
const NOT_A_LIMIT = /\b(?:at least|min(?:imum)?|more than|above|over|starting|starts?|onwards|not|no|per|each|every)\b|\/\s?(?:hr|hour|page|month)|\b(?:an?|the) (?:hour|page|month)\b/i;

export const money = (n: number, c: Currency) => `${c}${n.toLocaleString(c === "₹" ? "en-IN" : "en-US", { maximumFractionDigits: 0 })}`;
export const priceOf = (h: Hours, r: Rate): Hours => ({ low: h.low * r.amount, high: h.high * r.amount });

/** The most a client says they will pay, or undefined when the words do not give one clear limit. */
export function readBudget(text: string): { most: number; currency?: Currency } | undefined {
  const rate = text.match(RATE_TOTAL);
  if (rate && !APPROX.test(text) && !HEDGE.test(text)) {
    const hours = Number(rate[0].match(/(\d+)\s?(?:hours?|hrs?)(?:\s+max(?:imum)?)?$/i)![1]);
    return { most: Number(rate[1].replace(/,/g, "")) * hours, currency: SIGN.find(([re]) => re.test(text))?.[1] };
  }
  if (NOT_A_LIMIT.test(text) || APPROX.test(text) || HEDGE.test(text)) return;
  const signs = SIGN.filter(([re]) => re.test(text)).map(([, c]) => c);
  if (signs.length > 1) return;
  const found = [...text.matchAll(NUMBER)].map((m) => ({ n: Number(m[1].replace(/,/g, "")), unit: m[2]?.toLowerCase() }));
  const lastUnit = found.at(-1)?.unit;
  const amounts = found.map(({ n, unit }) => {
    // In "1 to 2 lakhs" the unit belongs to both numbers.
    const times = unit ?? (found.length === 2 && n < 1000 ? lastUnit : undefined);
    return times ? n * TIMES[times] : n;
  }).filter((n) => (signs.length ? n > 0 : n >= (/\bbudget|pay|spend\b/i.test(text) ? 100 : 1000) && !(n >= 1900 && n <= 2100 && !/\bbudget|pay|spend\b/i.test(text))));
  if (!amounts.length || amounts.length > 2) return;
  return { most: Math.max(...amounts), currency: signs[0] };
}

/** How the job compares with the client's budget, in words. Undefined when there is nothing true to say. */
export function compareBudget(hours: Hours, rate: Rate, budget: Decision | undefined): { text: string; warn: boolean } | undefined {
  if (!budget) return;
  if (budget.open) return { text: "The client has not given a clear budget yet.", warn: false };
  const limit = readBudget(budget.answer?.text ?? budget.items.map((i) => i.quote).join(" "));
  if (!limit) return;
  if (limit.currency && limit.currency !== rate.currency) return { text: `Their budget is in ${limit.currency}, so it can’t be compared with your rate.`, warn: false };
  const said = money(limit.most, rate.currency);
  const price = priceOf(hours, rate);
  if (price.high <= limit.most) return { text: `Their budget of ${said} covers the whole range.`, warn: false };
  const paid = Math.floor(limit.most / rate.amount);
  return price.low > limit.most
    ? { text: `Their budget of ${said} pays for ${paid} hours. The job needs at least ${hours.low}.`, warn: true }
    : { text: `Their budget of ${said} pays for ${paid} hours. The job could need up to ${hours.high}.`, warn: true };
}
