/**
 * Measures the labels on invented requests with hand-written answers.
 *   npm run eval            pattern rules only
 *   npm run eval -- --ai    with the model set in .env.local (uses credit)
 */
import { readFileSync } from "node:fs";
import { propose, provider } from "../lib/ai/providers";
import { mask } from "../lib/mask";
import { buildReview } from "../lib/review";
import type { Candidate, Item } from "../lib/types";

interface Case { set: "seen" | "new"; text: string; facts: string[]; vague: string[] }
const cases: Case[] = JSON.parse(readFileSync(new URL("./requests.json", import.meta.url), "utf8"));
const useAi = process.argv.includes("--ai");
const quiet = process.argv.includes("--quiet");
if (useAi) {
  try { process.loadEnvFile(".env.local"); } catch {}
  if (!provider()) throw new Error("Set ANTHROPIC_API_KEY and ANTHROPIC_MODEL in .env.local first");
}

for (const c of cases) for (const p of [...c.facts, ...c.vague]) if (!c.text.includes(p)) throw new Error(`Label not in text: ${p}`);

/** A label counts when the item and the expected phrase share at least half of the shorter one. */
const hits = (c: Case, phrase: string, items: Item[]) => {
  const start = c.text.indexOf(phrase), end = start + phrase.length;
  return items.some((i) => Math.min(i.end, end) - Math.max(i.start, start) >= Math.min(i.end - i.start, phrase.length) / 2);
};

const total = () => ({ facts: 0, found: 0, vague: 0, wrong: 0, noticed: 0, confirmed: 0, noQuote: 0, failed: 0 });
const sums = { seen: total(), new: total() };
const times: number[] = [];
let input = 0, output = 0;

async function one(c: Case) {
  let ai: Candidate[] = [];
  const s = sums[c.set];
  if (useAi) {
    const t = performance.now();
    try {
      const r = await propose(mask(c.text));
      ai = r.candidates;
      input += r.usage?.input ?? 0;
      output += r.usage?.output ?? 0;
      times.push(performance.now() - t);
    } catch (e) {
      s.failed++;
      console.error("AI failed:", e instanceof Error ? e.message : e);
    }
  }
  const { items } = buildReview(c.text, ai).review;
  const sure = items.filter((i) => i.label === "confirmed");
  const open = items.filter((i) => i.label === "unclear");
  const missed = c.facts.filter((f) => !hits(c, f, sure));
  const wrong = c.vague.filter((v) => hits(c, v, sure));
  s.facts += c.facts.length;
  s.found += c.facts.length - missed.length;
  s.vague += c.vague.length;
  s.wrong += wrong.length;
  s.noticed += c.vague.filter((v) => hits(c, v, open)).length;
  s.confirmed += sure.length;
  s.noQuote += sure.filter((i) => c.text.slice(i.start, i.end) !== i.quote).length;
  if (!quiet) {
    console.log(`\n[${c.set}] ${c.text.slice(0, 70)}`);
    if (missed.length) console.log("  facts missed:", missed.join(" | "));
    if (wrong.length) console.log("  VAGUE CONFIRMED:", wrong.join(" | "));
    const extra = sure.filter((i) => !c.facts.some((f) => hits(c, f, [i])));
    if (extra.length) console.log("  also confirmed (read these):", extra.map((i) => `${i.topic}: ${i.quote}`).join(" | "));
  }
}

const queue = [...cases];
await Promise.all(Array.from({ length: useAi ? 4 : 1 }, async () => { for (let c; (c = queue.shift()); ) await one(c); }));

const pct = (a: number, b: number) => `${a}/${b} (${b ? Math.round((a / b) * 100) : 0}%)`;
console.log(`\n${useAi ? `Rules and ${process.env.ANTHROPIC_MODEL ?? process.env.OLLAMA_MODEL}` : "Rules only"}`);
for (const [name, s] of Object.entries(sums))
  console.log(`${name.padEnd(5)} facts confirmed ${pct(s.found, s.facts)}, vague wrongly confirmed ${pct(s.wrong, s.vague)}, vague flagged ${pct(s.noticed, s.vague)}, confirmed without a matching quote ${s.noQuote}/${s.confirmed}${s.failed ? `, AI failures ${s.failed}` : ""}`);
if (times.length) {
  times.sort((a, b) => a - b);
  console.log(`time: median ${(times[times.length >> 1] / 1000).toFixed(1)}s, slowest ${(times.at(-1)! / 1000).toFixed(1)}s. Tokens per request: ${Math.round(input / times.length)} in, ${Math.round(output / times.length)} out`);
}
