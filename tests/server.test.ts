import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/review/route";
import { readCandidates } from "@/lib/ai/prompt";
import { makeLimiter } from "@/lib/limit";
import { mask } from "@/lib/mask";
import { buildReview } from "@/lib/review";

const send = (body: unknown) => POST(new Request("http://localhost/api/review", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("masking", () => {
  const text = "Call me on +91 98765 43210 or priya.s@example.co.in about the 5 page site, budget ₹1,20,000";
  it("hides phone numbers and emails, and keeps the length", () => {
    const m = mask(text);
    expect(m).not.toMatch(/98765|43210|priya|example/);
    expect(m).toHaveLength(text.length);
    expect(m).toContain("₹1,20,000");
  });
  it("leaves dates and amounts alone", () => {
    for (const t of ["live by 2027-01-20", "20/01/2027", "Rs 150000", "budget 1,50,000 to 2,00,000 rupees"]) expect(mask(t)).toBe(t);
  });
  it("shows the real words again in the review", () => {
    expect(buildReview(text).review.items.map((i) => i.quote).join()).not.toContain("#");
  });
});

describe("review route", () => {
  it("rejects bad input", async () => {
    vi.stubEnv("ADAPTION_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await send("not json")).status).toBe(400);
    expect((await send({ message: "hi" })).status).toBe(400);
    expect((await send({ message: 5 })).status).toBe(400);
    expect((await send({ message: "a".repeat(6001) })).status).toBe(413);
  });

  it("falls back to the rules when no AI is set up", async () => {
    vi.stubEnv("ADAPTION_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("OLLAMA_URL", "");
    expect(await (await send({ message: "Need a website for my shop" })).json()).toMatchObject({ mode: "basic", why: "not_set_up" });
  });

  const withModel = (answer: () => Promise<Response>) => {
    vi.stubEnv("ADAPTION_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("OLLAMA_URL", "http://127.0.0.1:1");
    vi.stubEnv("OLLAMA_MODEL", "test");
    const f = vi.fn(answer);
    vi.stubGlobal("fetch", f);
    return f;
  };

  it("sends only masked text to the model", async () => {
    const f = withModel(async () => Response.json({ message: { content: '{"items":[{"quote":"5 pages","topic":"pages","kind":"fact"}]}' } }));
    const body = await (await send({ message: "Need 5 pages. Call 98765 43210" })).json();
    expect(body).toMatchObject({ mode: "ai", candidates: [{ quote: "5 pages" }] });
    expect(JSON.stringify(f.mock.calls)).not.toContain("98765");
  });

  it("reads an Adaption reply, and refuses one that was cut off", async () => {
    const content = '{"items":[{"quote":"5 pages","topic":"pages","kind":"fact"}]}';
    const answer = (finish_reason: string) => async () => Response.json({ choices: [{ finish_reason, message: { content } }] });
    const f = withModel(answer("stop"));
    vi.stubEnv("ADAPTION_API_KEY", "test-key");
    vi.stubEnv("ADAPTION_MODEL", "test-model");
    expect(await (await send({ message: "Need 5 pages. Call 98765 43210" })).json()).toMatchObject({ mode: "ai", candidates: [{ quote: "5 pages" }] });
    expect(JSON.stringify(f.mock.calls)).not.toContain("98765");
    vi.spyOn(console, "error").mockImplementation(() => {});
    f.mockImplementation(answer("length"));
    expect(await (await send({ message: "Need a website for my shop" })).json()).toMatchObject({ mode: "basic", why: "failed" });
  });

  it("says the AI is busy when the provider limits requests", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    withModel(async () => new Response("slow down", { status: 429 }));
    expect(await (await send({ message: "Need a website for my shop" })).json()).toMatchObject({ mode: "basic", why: "busy" });
  });

  it.each([
    ["the model is down", () => Promise.reject(new Error("down"))],
    ["the model returns an error", async () => new Response("no", { status: 500 })],
    ["the model returns broken JSON", async () => Response.json({ message: { content: '{"items":[' } })],
  ])("falls back when %s", async (_, answer) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    withModel(answer);
    const res = await send({ message: "Need a website for my shop" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ mode: "basic", why: "failed" });
  });
});

it("ignores malformed proposals from the model", () => {
  expect(readCandidates({ items: [{ quote: "5 pages", topic: "pages", kind: "fact", label: "confirmed" }, { quote: 3 }, null, { quote: "x y", topic: "nope", kind: "fact" }] }))
    .toEqual([{ quote: "5 pages", topic: "pages", kind: "fact", source: "ai" }]);
  expect(() => readCandidates({})).toThrow();
});

it("limits one visitor and the whole day", () => {
  const ok = makeLimiter(2, 3);
  expect([ok("a", 0), ok("a", 1), ok("a", 2), ok("b", 3), ok("c", 4)]).toEqual([true, true, false, true, false]);
  expect(ok("a", 25 * 3_600_000)).toBe(true);
});
