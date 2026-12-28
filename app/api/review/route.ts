import { makeLimiter } from "@/lib/limit";
import { mask } from "@/lib/mask";
import { propose, provider } from "@/lib/ai/providers";
import { MAX_LENGTH, MIN_LENGTH } from "@/lib/review";
import type { Candidate, Job } from "@/lib/types";

export const maxDuration = 60;

/** ai: the model read it. basic: only the pattern rules will. */
export interface ReviewReply {
  mode: "ai" | "basic";
  why?: "not_set_up" | "busy" | "failed";
  candidates: Candidate[];
  /** The AI's reading of what kind of job this is. */
  job?: Job;
}

const allowed = makeLimiter(Number(process.env.REVIEWS_PER_VISITOR_HOUR) || 100, Number(process.env.REVIEWS_PER_DAY) || 3000);
const reply = (body: ReviewReply | { error: string }, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  let message: unknown;
  try {
    message = (await req.json())?.message;
  } catch {
    return reply({ error: "Send the request text as JSON." }, 400);
  }
  if (typeof message !== "string" || message.trim().length < MIN_LENGTH) return reply({ error: "The request is too short to review." }, 400);
  if (message.length > MAX_LENGTH) return reply({ error: `The request is over ${MAX_LENGTH} characters.` }, 413);

  if (!provider()) return reply({ mode: "basic", why: "not_set_up", candidates: [] });
  const visitor = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowed(visitor)) return reply({ mode: "basic", why: "busy", candidates: [] });

  try {
    // Masked again here in case the caller did not do it. The message is never logged or stored.
    const { candidates, job } = await propose(mask(message));
    return reply({ mode: "ai", candidates, job });
  } catch (e) {
    console.error("AI review failed:", e instanceof Error ? e.name : "unknown error");
    const busy = e instanceof Error && /\b429\b/.test(e.message);
    return reply({ mode: "basic", why: busy ? "busy" : "failed", candidates: [] });
  }
}
