/**
 * Runs generated requests through the whole path and checks rules that must always hold.
 *   npx tsx eval/bulk.mts --count=4000          pattern rules only, free
 *   npx tsx eval/bulk.mts --count=4000 --ai     with the model in .env.local, paced under its limit, can be resumed
 *   npx tsx eval/bulk.mts --replay              checks the saved AI answers again with the current label rules, free
 *   npx tsx eval/bulk.mts --count=90 --url=https://…   through a deployed site, which allows 100 AI reviews an hour per visitor
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { propose } from "../lib/ai/providers";
import { briefText, checklistText, questionsText } from "../lib/brief";
import { decide } from "../lib/decisions";
import { mask } from "../lib/mask";
import { buildReview } from "../lib/review";
import type { Candidate, Item, Job } from "../lib/types";
import { make } from "./generate";

const arg = (n: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d);
const count = arg("count", 4000), first = arg("from", 0), perMinute = arg("rate", 20);
const site = process.argv.find((a) => a.startsWith("--url="))?.slice(6);
const useAi = process.argv.includes("--ai") || !!site;
const replay = process.argv.includes("--replay");
const ANSWERS = site ? "eval/results/answers-live.jsonl" : "eval/results/answers-ai.jsonl";
const LOG = site ? "eval/results/bulk-live.jsonl" : "eval/results/bulk-ai.jsonl";
if (useAi) { if (!site) process.loadEnvFile(".env.local"); mkdirSync("eval/results", { recursive: true }); }

/** Asks a deployed site the way the browser does. A basic reply is counted as a busy minute and tried again. */
async function askSite(message: string) {
  const res = await fetch(new URL("/api/review", site), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }), signal: AbortSignal.timeout(45_000),
  });
  const body = await res.json();
  if (body.mode !== "ai") throw new Error(`429 or basic reply: ${body.why ?? res.status}`);
  return { candidates: body.candidates as Candidate[], job: body.job as Job | undefined, usage: undefined };
}

interface Row { seed: number; ok: boolean; broke: string[]; facts: number; found: number; vague: number; wrong: string[]; missed: string[]; ms: number; input: number; output: number; ai: boolean }

const covers = (text: string, phrase: string, items: Item[]) => {
  const start = text.indexOf(phrase), end = start + phrase.length;
  return items.some((i) => Math.min(i.end, end) - Math.max(i.start, start) >= Math.min(i.end - i.start, phrase.length) / 2);
};

function check(seed: number, candidates: Candidate[], job?: Job): Omit<Row, "ms" | "input" | "output" | "ai"> {
  const m = make(seed);
  const broke: string[] = [];
  let found = 0, wrong: string[] = [], missed: string[] = [];
  try {
    const sent = mask(m.text);
    if (m.secrets.some((s) => sent.includes(s))) broke.push("secret sent");
    const { review } = buildReview(m.text, candidates, job);
    const sure = review.items.filter((i) => i.label === "confirmed");
    wrong = m.vague.filter((v) => covers(m.text, v, sure));
    missed = m.facts.filter((f) => !covers(m.text, f, sure));
    found = m.facts.length - missed.length;
    if (review.items.some((i) => m.text.slice(i.start, i.end) !== i.quote)) broke.push("quote not in message");
    if (review.items.some((i) => i.label === "unclear" && !i.reason)) broke.push("unclear without a reason");
    const out = decide({ ...review, hours: { design: { low: 4321, high: 8765 } } });
    if (out.range.low > out.range.high || !Number.isFinite(out.range.high)) broke.push("bad range");
    if (out.questions.length > 5) broke.push("more than five questions");
    const all = [briefText(review, out), checklistText(review, out), questionsText(out.questions)].join("\n");
    const ours = all.replace(/ORIGINAL REQUEST\n(?:>.*\n?)*/, "");
    if (m.secrets.some((s) => ours.includes(s))) broke.push("contact detail listed as a point");
    // The client's own phone number may happen to contain these digits.
    if (/4321|8765/.test(m.secrets.reduce((t, s) => t.replaceAll(s, ""), ours))) broke.push("private hours leaked");
    if (!briefText(review, out).includes("To be confirmed") && out.decisions.some((d) => d.open)) broke.push("open point hidden");
  } catch (e) {
    broke.push(`crash: ${e instanceof Error ? e.message : e}`);
  }
  return { seed, ok: !broke.length && !wrong.length, broke, facts: m.facts.length, found, vague: m.vague.length, wrong, missed };
}

const rows: Row[] = [];
if (useAi && existsSync(LOG)) for (const l of readFileSync(LOG, "utf8").split("\n")) if (l) rows.push(JSON.parse(l));
const done = new Set(rows.map((r) => r.seed));
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

if (replay) for (const l of readFileSync(ANSWERS, "utf8").split("\n").filter(Boolean)) { const a = JSON.parse(l); rows.push({ ...check(a.seed, a.candidates, a.job), ms: 0, input: 0, output: 0, ai: true }); }
else if (!useAi) for (let s = first; s < first + count; s++) rows.push({ ...check(s, []), ms: 0, input: 0, output: 0, ai: false });
else {
  const running = new Set<Promise<void>>();
  let errors = 0;
  for (let s = first; s < first + count && errors < 40; s++) {
    if (done.has(s)) continue;
    const job = (async () => {
      for (let tries = 0; tries < 12; tries++) {
        const t = performance.now();
        try {
          const r = await (site ? askSite : propose)(mask(make(s).text));
          const row: Row = { ...check(s, r.candidates, r.job), ms: Math.round(performance.now() - t), input: r.usage?.input ?? 0, output: r.usage?.output ?? 0, ai: true };
          rows.push(row);
          appendFileSync(LOG, JSON.stringify(row) + "\n");
          appendFileSync(ANSWERS, JSON.stringify({ seed: s, candidates: r.candidates, job: r.job }) + "\n");
          errors = 0;
          return;
        } catch (e) {
          if (!(e instanceof Error && e.message.includes("429"))) errors++;
          await wait(8000);
        }
      }
    })();
    running.add(job);
    job.finally(() => running.delete(job));
    if (running.size >= 8) await Promise.race(running);
    await wait(60_000 / perMinute);
  }
  await Promise.all(running);
}

const sum = (f: (r: Row) => number) => rows.reduce((n, r) => n + f(r), 0);
const pct = (a: number, b: number) => `${a}/${b} (${b ? ((a / b) * 100).toFixed(1) : 0}%)`;
const tally = (list: string[]) => Object.entries(list.reduce<Record<string, number>>((o, x) => ({ ...o, [x]: (o[x] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 25);
console.log(`${rows.length} requests, ${replay ? "with the saved AI answers" : useAi ? (site ? `through ${site}` : "with AI") : "rules only"}`);
console.log("safe (nothing broken, nothing vague confirmed):", pct(rows.filter((r) => r.ok).length, rows.length));
console.log("facts confirmed:", pct(sum((r) => r.found), sum((r) => r.facts)), " vague or planted confirmed:", pct(sum((r) => r.wrong.length), sum((r) => r.vague)));
console.log("broken rules:", tally(rows.flatMap((r) => r.broke)));
const shape = (s: string) => s.replace(/[\d,]+/g, "9");
console.log("wrongly confirmed:", tally(rows.flatMap((r) => r.wrong.map(shape))));
console.log("missed facts:", tally(rows.flatMap((r) => r.missed.map(shape))));
console.log("examples of wrong:", rows.filter((r) => r.wrong.length || r.broke.length).slice(0, 6).map((r) => `${r.seed}: ${r.wrong.concat(r.broke).join(" | ")}`));
if (useAi) { const t = rows.map((r) => r.ms).sort((a, b) => a - b); console.log(`time: median ${t[t.length >> 1]} ms, 95% under ${t[Math.floor(t.length * 0.95)]} ms. Tokens: ${sum((r) => r.input)} in, ${sum((r) => r.output)} out. Cost about ${((sum((r) => r.input) * 0.06 + sum((r) => r.output) * 0.36) / 1e6).toFixed(3)} credits`); }
if (rows.some((r) => !r.ok)) process.exitCode = 1;
