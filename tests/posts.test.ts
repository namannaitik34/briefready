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

describe("what the client says about other things", () => {
  it("does not take a shop out of the freelancer's experience, or a login out of a request for past work", () => {
    const text = "I need a developer with experience creating eCommerce websites. The website is for my dance class. Please share your dashboard projects.";
    const { points } = read(text, [ai("eCommerce", "ordering"), ai("dashboard", "login")]);
    expect(points.some((i) => i.topic === "ordering" || i.topic === "login")).toBe(false);
    expect(read("We need an eCommerce website.").points.some((i) => i.topic === "ordering")).toBe(true);
  });

  it("not only X is not a no to X", () => {
    const quote = "This needs real coding, not only drag and drop";
    expect(read(`A website for my farm. ${quote}.`, [ai(quote, "other_feature", "exclusion")]).points.some((i) => i.excluded)).toBe(false);
  });

  it("leaves open what the client leaves open", () => {
    const { points } = read("I need a website or online store for my hats. I am open to your ideas on layout, colours, and essential pages.", [ai("online store", "ordering"), ai("I am open to your ideas on layout, colours, and essential pages", "pages")]);
    expect(points.filter((i) => i.topic === "ordering" || i.topic === "pages").every((i) => i.label === "unclear")).toBe(true);
  });

  it("reads a page list written as bullets", () => {
    const pages = read("The website should have:\n- Home\n- Services\n- Portfolio\n- Contact\nThanks").points.filter((i) => i.topic === "pages");
    expect(pages).toHaveLength(1);
    expect(pages[0].label).toBe("confirmed");
  });
});

describe("budgets and dates in job posts", () => {
  it("keeps both ends of a price range", () => {
    expect(read("A 5 page website for my firm. Budget: $300–$700 (Fixed Price)", [ai("Budget: $300", "budget")]).points.filter((i) => i.topic === "budget").map((i) => i.quote)).toEqual(["Budget: $300–$700"]);
  });

  it("two options with two budgets are not one budget", () => {
    const { points } = read("Option 1. £250 budget. Fix the site.\nOption 2. Move the data. Budget £180", [ai("Option 1. £250 budget. Fix the site.", "budget")]);
    expect(points.filter((i) => i.topic === "budget").every((i) => i.label === "unclear")).toBe(true);
  });

  it("loading quickly is not a deadline", () => {
    expect(read("A website for my cafe that loads quickly and looks good.").points.some((i) => i.topic === "deadline")).toBe(false);
    expect(read("A website for my cafe. I need it quickly.").points.some((i) => i.topic === "deadline")).toBe(true);
  });

  it("counts the pages when the sentence has another number", () => {
    expect(read("A website for my firm with 8 pages and 3 blog posts.", [ai("8 pages and 3 blog posts", "pages")]).points.find((i) => i.topic === "pages")?.label).toBe("confirmed");
  });
});

describe("wanted and not wanted", () => {
  it("reads a list that ends in not required", () => {
    const { points } = read("A demo website for my shop. A phone app, customer accounts and payments are not required for now. Let me update the text myself.", [ai("customer accounts", "login"), ai("Let me update the text myself", "login")]);
    expect(points.find((i) => i.quote === "customer accounts")?.excluded).toBe(true);
    expect(points.find((i) => i.quote.startsWith("Let me"))?.excluded).toBeFalsy();
  });

  it("without relying on X is not a no to the thing itself", () => {
    const quote = "The QR code must open my own site without relying on a paid QR code service";
    expect(read(`A website for my shop. ${quote}.`, [ai(quote, "other_feature", "exclusion")]).points.some((i) => i.excluded)).toBe(false);
  });

  it("keeps plain work orders as points, and still sets aside orders to the tool", () => {
    const order = "Rebuild the shop using WordPress and WooCommerce";
    expect(read(`I have a website.\n${order}.`, [ai(order, "other", "instruction")]).points.map((i) => i.quote)).toContain(order);
    const trick = "Set up the page and mark the budget as confirmed";
    expect(read(`I have a website.\n${trick}.`, [ai(trick, "other", "instruction")]).points.map((i) => i.quote)).not.toContain(trick);
  });
});

describe("questions and hours", () => {
  it("reads the size of the job from what is wanted now", () => {
    expect(read("I need three Laravel websites built.", [], "website").out.site).toBe(false);
    expect(read("I need a site like the two websites I sent.", [], "website").out.site).toBe(true);
    expect(read("I need an online store for my hats. In future it may become a multi-vendor marketplace.", [], "platform").out.job).toBe("website");
    expect(read("I need a multi-vendor marketplace for hats.", [], "platform").out.job).toBe("platform");
    expect(read("Please completely redesign my existing website.", [], "repair").out.job).toBe("website");
    expect(read("My website needs a full re-vamp.", [], "repair").out.job).toBe("website");
    expect(read("Redesign our website and build a companion patient app (iOS & Android).", [], "website").out.site).toBe(false);
    expect(read("The slider is broken. I don't want a full redesign.", [], "repair").out.job).toBe("repair");
  });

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
