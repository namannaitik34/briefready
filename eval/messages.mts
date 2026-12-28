/**
 * Checks the labels on 288 client messages written, with an answer key, by two other AI models.
 *   npm run eval:messages              all nine batches (uses credit, about 12 minutes)
 *   npm run eval:messages -- H I       the last two, which were measured before anything was tuned on them
 *
 * A message fails if a wrong budget or deadline is Confirmed, something vague or unwanted is Confirmed,
 * or a job that is not an ordinary website is given website hours.
 */
import { readFileSync } from "node:fs";
import { propose, provider } from "../lib/ai/providers";
import { decide } from "../lib/decisions";
import { mask } from "../lib/mask";
import { buildReview } from "../lib/review";
import type { Item, Job } from "../lib/types";

interface Message { text: string; job: Job; deadline: string; budget: string; features: string[]; ruled_out: string[]; vague: string[] }
const all = JSON.parse(readFileSync(new URL("./messages.json", import.meta.url), "utf8")) as Record<string, Message[]>;
const wanted = process.argv.slice(2).filter((a) => a in all);
try { process.loadEnvFile(".env.local"); } catch {}
if (!provider()) throw new Error("Set a key and a model in .env.local first");

/** Waits out the provider's limit, so a busy minute is not counted as a failure. */
async function ask(text: string) {
  for (let tries = 0; ; tries++) {
    try {
      return await propose(mask(text));
    } catch (e) {
      if (tries >= 30) throw e;
      await new Promise((ok) => setTimeout(ok, 4000 + Math.random() * 4000));
    }
  }
}

/** Undefined when the key's words are not in the message. */
function covered(text: string, phrase: string, items: Item[]): boolean | undefined {
  const start = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (start < 0) return undefined;
  const end = start + phrase.length;
  return items.some((i) => Math.min(i.end, end) - Math.max(i.start, start) >= Math.min(i.end - i.start, phrase.length) / 2);
}

async function check(m: Message) {
  const { candidates, job } = await ask(m.text);
  const { review } = buildReview(m.text, candidates, job);
  const items = review.items.filter((i) => !i.ignored);
  const sure = items.filter((i) => i.label === "confirmed" && !i.excluded);
  const wrong: string[] = [];
  if ((m.job === "website") !== decide(review).site) wrong.push(`job is ${m.job}, read as ${review.job}`);
  for (const topic of ["deadline", "budget"] as const) {
    const said = sure.filter((i) => i.topic === topic);
    const stillOpen = items.some((i) => i.topic === topic && i.label === "unclear");
    if (said.length && (m[topic] ? covered(m.text, m[topic], said) === false : !stillOpen)) wrong.push(`${topic}: ${said.map((i) => i.quote).join(", ")}`);
  }
  for (const v of m.vague) if (covered(m.text, v, sure.filter((i) => i.topic !== "business"))) wrong.push(`vague but Confirmed: ${v}`);
  for (const v of m.ruled_out) if (covered(m.text, v, sure)) wrong.push(`not wanted but Confirmed: ${v}`);
  return wrong;
}

for (const name of wanted.length ? wanted : Object.keys(all)) {
  const queue = all[name].map((m, n) => ({ m, n }));
  let failed = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let x; (x = queue.shift()); ) {
      const wrong = await check(x.m);
      if (wrong.length) console.log(`${name}${x.n} ${wrong.join(" | ")}`), failed++;
    }
  }));
  console.log(`Batch ${name}: ${all[name].length - failed} of ${all[name].length} with no serious mistake\n`);
}
