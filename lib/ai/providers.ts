import Anthropic from "@anthropic-ai/sdk";
import type { Candidate, Job } from "../types";
import { readCandidates, readJob, SCHEMA, SYSTEM, userMessage } from "./prompt";

/** The slowest of 4,000 test reviews took 10.1 seconds. Past this, the rules take over. */
export const TIMEOUT_MS = 12_000;

export interface Usage {
  input: number;
  output: number;
}
export type Proposal = { candidates: Candidate[]; job?: Job; usage?: Usage };

/** Which AI is set up. Null means the pattern rules work alone. */
export function provider(env: NodeJS.ProcessEnv = process.env): "adaption" | "claude" | "ollama" | null {
  if (env.ADAPTION_API_KEY && env.ADAPTION_MODEL) return "adaption";
  if (env.ANTHROPIC_API_KEY && env.ANTHROPIC_MODEL) return "claude";
  if (env.OLLAMA_URL && env.OLLAMA_MODEL) return "ollama";
  return null;
}

export function propose(message: string, env: NodeJS.ProcessEnv = process.env): Promise<Proposal> {
  const p = provider(env);
  if (p === "adaption") return withAdaption(message, env.ADAPTION_API_KEY!, env.ADAPTION_MODEL!, env.ADAPTION_REASONING);
  if (p === "claude") return withClaude(message, env.ANTHROPIC_MODEL!);
  if (p === "ollama") return withOllama(message, env.OLLAMA_URL!, env.OLLAMA_MODEL!);
  return Promise.reject(new Error("No AI is set up"));
}

/** Open models hosted by Adaption, through its chat completions API. */
export async function withAdaption(message: string, key: string, model: string, reasoning?: string): Promise<Proposal> {
  const res = await fetch("https://api.prod.adaptionlabs.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model, temperature: 0, max_completion_tokens: 4000, store: false,
      ...(reasoning && { reasoning_effort: reasoning }),
      response_format: { type: "json_schema", json_schema: { name: "points", schema: SCHEMA, strict: true } },
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: userMessage(message) }],
    }),
  });
  if (!res.ok) throw new Error(`Adaption answered ${res.status}`);
  const body = await res.json();
  const choice = body.choices?.[0];
  if (choice?.finish_reason !== "stop") throw new Error(`Adaption stopped early: ${choice?.finish_reason}`);
  return {
    ...read(choice.message.content),
    usage: { input: body.usage?.prompt_tokens ?? 0, output: body.usage?.completion_tokens ?? 0 },
  };
}

export async function withClaude(message: string, model: string): Promise<Proposal> {
  const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  const res = await client.messages.create({
    model,
    max_tokens: 4000,
    system: SYSTEM,
    messages: [{ role: "user", content: userMessage(message) }],
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
  });
  // Anything but a normal end can hold partial JSON, so it is never parsed.
  if (res.stop_reason !== "end_turn") throw new Error(`Claude stopped early: ${res.stop_reason}`);
  const text = res.content.filter((b) => b.type === "text").at(-1);
  if (!text) throw new Error("Claude returned no text");
  return { ...read(text.text), usage: { input: res.usage.input_tokens, output: res.usage.output_tokens } };
}

async function withOllama(message: string, url: string, model: string): Promise<Proposal> {
  const res = await fetch(new URL("/api/chat", url), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({
      model, stream: false, think: false, format: SCHEMA, options: { temperature: 0, num_ctx: 4096, num_predict: 1500 },
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: userMessage(message) }],
    }),
  });
  if (!res.ok) throw new Error(`Ollama answered ${res.status}`);
  return read((await res.json()).message.content);
}

function read(text: string): Pick<Proposal, "candidates" | "job"> {
  const data = JSON.parse(text);
  return { candidates: readCandidates(data), job: readJob(data) };
}
