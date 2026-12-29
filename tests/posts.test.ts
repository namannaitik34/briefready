import { describe, expect, it } from "vitest";
import { decide } from "../lib/decisions";
import { mask } from "../lib/mask";
import { buildReview } from "../lib/review";
import type { Candidate, Job } from "../lib/types";

/** Mistakes first seen on real posts from job boards and forums. The messages here are our own, written to show the same thing. */
const ai = (quote: string, topic: string, kind: Candidate["kind"] = "fact"): Candidate => ({ quote, topic, kind, source: "ai" });
const read = (text: string, found: Candidate[] = [], job?: Job) => {
  const { review } = buildReview(text, found, job);
  return { review, out: decide(review), points: review.items.filter((i) => !i.ignored) };
};

describe("job board posts", () => {
  it("does not read a hidden link as a login", () => {
    const text = "I need a website for my bakery like [login to view URL] with a blog.";
    expect(mask(text)).toHaveLength(text.length);
    expect(read(text).points.some((i) => i.topic === "login")).toBe(false);
    expect(read("Members need a login to view their orders.").points.some((i) => i.topic === "login")).toBe(true);
  });

  it("hides a phone number that is spelled out, and leaves ordinary number words", () => {
    const text = "My WhatsApp contact is nine eight seven six five four three two one zero.";
    expect(mask(text)).toHaveLength(text.length);
    expect(mask(text)).not.toMatch(/nine|zero/);
    expect(read(text, [ai("My WhatsApp contact is nine eight seven six five four three two one zero", "integration")]).points).toHaveLength(0);
    expect(mask("Two or three pages, one form")).toBe("Two or three pages, one form");
  });

  it("does not list a request for a call as a point", () => {
    const quote = "Can someone give me a call? My shop number is 555-010-0199";
    expect(read(`I need a website for my shop. ${quote}`, [ai(quote, "other")]).points.some((i) => i.quote.includes("0199"))).toBe(false);
  });

  it("asks nothing about the freelancer's own skills and past work", () => {
    const text = "I need a website for my gym.\nExperience with website migration\nPlease share examples of your past work.\nPlease include a portfolio page.";
    const { points } = read(text, [ai("Experience with website migration", "hosting"), ai("examples of your past work", "other"), ai("portfolio page", "other_feature")], "website");
    expect(points.map((i) => i.quote)).not.toContain("Experience with website migration");
    expect(points.map((i) => i.quote)).not.toContain("examples of your past work");
    expect(points.map((i) => i.quote)).toContain("portfolio page");
  });
});

describe("words that are easy to misread", () => {
  it("a drop-down list is not something to drop", () => {
    const text = "An online shop with categories in drop down boxes and up to 30 items in each category.";
    expect(read(text, [ai("up to 30 items in each category", "ordering")]).points.some((i) => i.excluded)).toBe(false);
    expect(read("Drop the blog, we have no time for it.", [ai("blog", "blog")]).points.find((i) => i.topic === "blog")?.excluded).toBe(true);
  });

  it("does not take the person wanted for the client's business", () => {
    expect(read("Looking for an individual to build a website.").points.some((i) => i.topic === "business")).toBe(false);
    expect(read("Build a website for a licensed U.S. toy dealer.").points.find((i) => i.topic === "business")?.quote).toBe("for a licensed U.S. toy dealer");
  });

  it("reads the whole list of languages", () => {
    expect(read("The site must be in German, English, Italian and Polish.").points.find((i) => i.topic === "languages")?.quote).toBe("German, English, Italian and Polish");
  });

  it("not there yet is not the same as not wanted", () => {
    expect(read("I have a website. No accounts or database yet.", [ai("No accounts or database yet", "login", "exclusion")]).points.some((i) => i.excluded)).toBe(false);
  });

  it("gives the true reason when a design is unclear", () => {
    const { points } = read("I need a website. I will send a reference design image.", [ai("I will send a reference design image", "design")]);
    expect(points.find((i) => i.topic === "design")?.reason).toMatch(/Ask for it/);
  });

  it("lists the same words once", () => {
    expect(read("Website with SEO. Good SEO matters. We love SEO.").points.filter((i) => i.topic === "seo")).toHaveLength(1);
  });
});

describe("questions and hours", () => {
  it("does not ask about a cart the client already described", () => {
    const { out } = read("I need an online store where people add items to a shopping cart and pay online.");
    expect(out.questions.some((d) => /simple order form/.test(d.question))).toBe(false);
  });

  it("shows no hours for work on a web app that exists, or when only a person is wanted", () => {
    expect(read("I have a working web app and need someone to add the back end.", [], "website").out.site).toBe(false);
    expect(read("Looking for a Shopify developer. You know Liquid templates and APIs.", [], "website").out.site).toBe(false);
    expect(read("Need a developer to build a portfolio for my client.", [], "website").out.site).toBe(true);
  });

  it("keeps a question short when the quote is long", () => {
    const quote = "an admin area where I can change the stock, the prices, the opening times, the photos, the staff names, the offers of the week and the text on every page";
    const { out } = read(`I need a website with ${quote}.`, [ai(quote, "login")], "website");
    expect(out.decisions.find((d) => d.id === "login")!.question.length).toBeLessThan(200);
  });
});
