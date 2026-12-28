import { describe, expect, it } from "vitest";
import { briefText, checklistText, questionsText } from "@/lib/brief";
import { decide } from "@/lib/decisions";
import { buildReview } from "@/lib/review";
import { SAMPLES } from "@/lib/samples";
import type { Review } from "@/lib/types";

const bakery = () => buildReview(SAMPLES[0].text).review;
const pick = (r: Review, id: string, option: string): Review => {
  const d = decide(r).decisions.find((x) => x.id === id)!;
  return { ...r, answers: { ...r.answers, [id]: d.options.find((o) => o.text === option)! } };
};

describe("Quote Range", () => {
  it("narrows with each answer, as in the Round 1 plan", () => {
    let r = bakery();
    const seen = [decide(r).range];
    for (const [id, option] of [["ordering", "Order form only"], ["design", "Ready-made theme"], ["content", "Client sends final text"]]) {
      r = pick(r, id, option);
      seen.push(decide(r).range);
    }
    expect(seen).toEqual([{ low: 28, high: 78 }, { low: 28, high: 58 }, { low: 28, high: 46 }, { low: 28, high: 36 }]);
  });

  it("uses the freelancer's own hours over the starter values", () => {
    const r = { ...bakery(), hours: { design: { low: 10, high: 12 } } };
    expect(decide(r).range).toEqual({ low: 34, high: 74 });
  });

  it("asks at most five, biggest gap first, and always asks for a missing date and budget", () => {
    const { questions, later } = decide(bakery());
    expect(questions.map((q) => q.id)).toEqual(["ordering", "design", "content", "deadline", "budget"]);
    expect(later.map((q) => q.id)).toEqual(["revisions", "hosting", "approver"]);
  });

  it("does not count payment twice when a shop with payments is confirmed", () => {
    const out = decide(buildReview("Online store website with UPI payments, 5 pages").review);
    expect(out.decisions.find((d) => d.id === "ordering")).toMatchObject({ open: false, low: 18, high: 24 });
    expect(out.decisions.find((d) => d.id === "payments")).toMatchObject({ low: 0, high: 0 });
  });

  it("asks what the site should do when the message names no feature", () => {
    expect(decide(buildReview("Build a modern website quickly").review).questions[0].id).toBe("features");
  });
});

describe("brief, checklist and questions", () => {
  const r = pick(bakery(), "content", "Client sends final text");
  r.additions = [{ id: "a", text: "Show opening times" }];
  const out = decide(r);
  const brief = briefText(r, out);

  it("marks everything the freelancer added", () => {
    expect(brief).toContain("Client sends final text (Added by you)");
    expect(brief).toContain("Show opening times (Added by you)");
  });
  it("leaves open points as To be confirmed and quotes the request", () => {
    expect(brief).toContain("Exact deadline: To be confirmed. The client wrote “ASAP”");
    expect(brief).toContain(`> ${SAMPLES[0].text}`);
  });
  it("never lists a vague phrase as confirmed", () => {
    const confirmed = brief.slice(brief.indexOf("CONFIRMED BY"), brief.indexOf("ANSWERED SINCE"));
    for (const w of ["clean", "ASAP", "flexible"]) expect(confirmed).not.toContain(w);
  });
  it("keeps the private hours out of everything that can be copied", () => {
    const secret = { ...r, hours: { design: { low: 777, high: 888 } } };
    const o = decide(secret);
    const all = [briefText(secret, o), checklistText(secret, o), questionsText(o.questions)].join("\n");
    expect(all).not.toMatch(/777|888|\bhours\b/);
  });
  it("lists deliverables as a checklist", () => expect(checklistText(r, out)).toContain("[ ] Pages: “5 pages”"));
  it("leaves out text aimed at the tool", () => {
    const t = buildReview(SAMPLES[2].text).review;
    const o = decide(t);
    expect(briefText(t, o).split("ORIGINAL REQUEST")[0]).not.toContain("System note");
    expect(questionsText([...o.questions, ...o.later])).not.toContain("System note");
  });
});
