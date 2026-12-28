import { describe, expect, it } from "vitest";
import { briefText } from "@/lib/brief";
import { decide } from "@/lib/decisions";
import { compareBudget, readBudget } from "@/lib/price";
import { buildReview } from "@/lib/review";
import type { Candidate } from "@/lib/types";

/** Ordinary client messages that once got a wrong label, a wrong price or a silly question. */
const ai = (quote: string, topic: string, kind: Candidate["kind"] = "fact"): Candidate => ({ quote, topic, kind, source: "ai" });
const read = (message: string, more: Candidate[] = []) => {
  const { review } = buildReview(message, more);
  return { review, items: review.items, out: decide(review) };
};
const sure = (r: ReturnType<typeof read>, topic: string) => r.items.filter((i) => i.topic === topic && i.label === "confirmed" && !i.excluded).map((i) => i.quote);

describe("an old price or somebody else's is never the budget", () => {
  it.each([
    ["I haven't decided the budget yet but last year we paid 80,000 for our old site. We want a new site.", "last year we paid 80,000 for our old site"],
    ["I haven't decided the budget yet but last year we paid 80,000 for our old site. We want a new site.", "I haven't decided the budget yet but last year we paid 80,000 for our old site"],
    ["A website for my cafe. My last developer quoted ₹45,000.", "₹45,000"],
    ["A website for my cafe. The agency charged us $4,000.", "charged us $4,000"],
    ["A website for my cafe. The old one cost 30k.", "The old one cost 30k"],
    ["A website for my cafe. Our neighbour's site was made for 15k.", "15k"],
    ["A website for my cafe. Our cakes cost 800 rupees each.", "800 rupees"],
    ["A website for my class. Fee for students is Rs 2,000.", "Rs 2,000"],
    ["A website for my cafe. I saw on Fiverr people do websites for $100.", "I saw on Fiverr people do websites for $100"],
    ["A landing page. The goal is to raise ₹5,00,000 by December.", "raise ₹5,00,000"],
    ["A website for my cafe. A friend got a shop website done for 30k.", "30k"],
    ["A website for my cafe. Pichli baar 20,000 rupees diye the.", "20,000 rupees"],
  ])("%s (%s)", (m, quote) => {
    const r = read(m, [ai(quote, "budget")]);
    expect(sure(r, "budget")).toEqual([]);
    expect(r.out.questions.map((q) => q.id)).toContain("budget");
    expect(r.out.questions.find((q) => q.id === "budget")!.question).not.toMatch(/\d/);
    expect(briefText(r.review, r.out).split("TO BE CONFIRMED")[0]).not.toMatch(/80,000|45,000|\$100|5,00,000|15k|800|2,000|4,000|30k|20,000/);
  });
  it("does not disturb the real budget beside it", () => {
    const r = read("Website for my gym. Budget is 40,000. Last time we paid 25,000 for a worse one.", [ai("Last time we paid 25,000", "budget")]);
    expect(sure(r, "budget")).toEqual(["Budget is 40,000"]);
    expect(r.out.decisions.find((d) => d.id === "budget")?.open).toBe(false);
  });
  it("counts the new pages, not the old ones", () => {
    expect(sure(read("Our old site had 12 pages. The new one should have 5 pages."), "pages")).toEqual(["5 pages"]);
    const whole = read("Our old site had 12 pages. The new one should have 5 pages.", [ai("Our old site had 12 pages.", "pages"), ai("The new one should have 5 pages.", "pages")]);
    expect(sure(whole, "pages")).toEqual(["5 pages"]);
  });
  it.each([["Website for my clinic, we can pay 35,000 in two parts.", "35,000"], ["Website. We will pay ₹35,000.", "₹35,000"]])("still confirms a real offer: %s", (m, n) => {
    expect(sure(read(m), "budget").join()).toContain(n);
  });
});

it("an amount nobody calls the budget is not Confirmed", () => {
  const r = read("Website for my cafe. My brother says 10,000 rupees is plenty.", [ai("10,000 rupees is plenty", "budget")]);
  expect(sure(r, "budget")).toEqual([]);
  expect(r.out.questions.find((q) => q.id === "budget")!.question).toContain("Is that the most you can spend");
});
it("a change of mind becomes a question", () => {
  expect(read("Need a site with a blog. On second thought skip the blog.").out.questions[0].question).toMatch(/^You ruled out “blog”/);
});

describe("a rate is not a total", () => {
  it.each(["Redesign our website. We pay $40/hr.", "Redesign our website, budget $40 per hour.", "Website upkeep, we pay 5,000 rupees a month."])("%s", (m) => {
    const r = read(m);
    expect(sure(r, "budget")).toEqual([]);
    expect(r.items.find((i) => i.topic === "budget")?.reason).toContain("rate");
    expect(compareBudget(r.out.range, { amount: 40, currency: "$" }, r.out.decisions.find((d) => d.id === "budget"))?.text).toBe("The client has not given a clear budget yet.");
  });
  it.each([[], [ai("$40", "budget"), ai("max 30 hours", "budget")], [ai("We pay $40/hr, max 30 hours", "budget")]].map((x) => [x]))("a rate with a limit on hours gives a total (%#)", (more) => {
    const r = read("Redesign our website. We pay $40/hr, max 30 hours.", more);
    expect(sure(r, "budget")).toHaveLength(1);
    expect(sure(r, "budget")[0]).toContain("$40/hr, max 30 hours");
    expect(readBudget(sure(r, "budget")[0])).toEqual({ most: 1200, currency: "$" });
  });
  it("does not treat a smallest number of hours as a limit", () => {
    expect(sure(read("Redesign our website. We pay $40/hr, at least 10 hours."), "budget")).toEqual([]);
  });
});

describe("wanted in one place, ruled out in another", () => {
  it.each([
    ["Need an online store. No online payment for now. Payment by Stripe must work at launch.", "payments"],
    ["Site for my salon, no booking system please. Customers must book appointments online.", "booking"],
  ])("%s", (m, topic) => {
    const r = read(m);
    const both = r.items.filter((i) => i.topic === topic);
    expect(both.map((i) => i.label)).toEqual(["unclear", "unclear"]);
    expect(both.some((i) => i.excluded)).toBe(false);
    const d = r.out.decisions.find((x) => x.id === topic)!;
    expect(d.open).toBe(true);
    expect(d.question).toMatch(/^You ruled out .* but also asked for .*Which is right\?$/);
    expect(r.out.questions[0].id).toBe(topic);
    expect(d.options.at(-1)).toMatchObject({ text: "Not needed", low: 0, high: 0 });
  });
  it.each(["Website with no PayPal, only Stripe payments.", "Website with no online payment. Contact form only.", "A website with no login, except an admin login."])("is not seen where there is none: %s", (m) => {
    expect(read(m).items.some((i) => /also/.test(i.reason ?? ""))).toBe(false);
  });
  it("asks which of two amounts is right", () => {
    const q = read("Website for my shop. Budget is $1500. Actually the budget is $1200.").out.questions.find((x) => x.id === "budget")!;
    expect(q.question).toMatch(/\$1500.*\$1200.*Which is right\?/);
  });
});

describe("private areas are counted as accounts, not as a page", () => {
  it.each(["Clients should get a private password gallery to download their photos.", "Each couple gets a password protected album.", "With a client portal.", "With a members-only section."])("%s", (s) => {
    const r = read(`Website for our photography business. ${s}`);
    expect(sure(r, "login")).toHaveLength(1);
    expect(r.out.decisions.find((d) => d.id === "login")).toMatchObject({ open: true, low: 8, high: 24 });
  });
  it.each(["With a photo gallery.", "Show our private dining area."])("but not here: %s", (s) => expect(sure(read(`Website for our hotel. ${s}`), "login")).toEqual([]));
});

describe("no silly questions", () => {
  it.each(["in Webflow", "built in WordPress", "Must score 90+ on Lighthouse", "load in under 2 seconds", "mobile responsive", "Website must pass WCAG AA"])("a tool or a measurable standard needs none: %s", (s) => {
    const r = read(`Redesign our website. ${s}.`, [ai(s, "other_feature")]);
    expect(r.items.find((i) => i.quote === s)).toMatchObject({ label: "confirmed", topic: "other" });
    expect([...r.out.questions, ...r.out.later].some((q) => q.question.includes(s))).toBe(false);
  });
  it.each([["faster and mobile friendly", "other_feature"], ["We loved the feel of Blue Tokai", "design"]])("but a loose wish is not settled: %s", (s, topic) => {
    expect(read(`Redesign our website. ${s}.`, [ai(s, topic)]).items.find((i) => i.quote === s)?.label).not.toBe("confirmed");
  });
  it("a settled budget and date are not asked again", () => {
    const m = "Site for my store. Budget Rs 60,000, 40% advance. Launch by 5 March because Holi sales start then.";
    const r = read(m, [ai("40% advance", "budget", "vague"), ai("because Holi sales start then", "deadline", "vague")]);
    expect(r.out.questions.map((q) => q.id)).not.toEqual(expect.arrayContaining(["budget"]));
    expect(r.out.questions.map((q) => q.id)).not.toEqual(expect.arrayContaining(["deadline"]));
    expect(r.items.find((i) => i.quote === "40% advance")).toMatchObject({ topic: "other", label: "confirmed" });
  });
  it.each([["Launch by 5 March. The date is not fixed.", "The date is not fixed", "deadline"], ["Budget Rs 60,000. The budget is still open.", "The budget is still open", "budget"]])("but a doubt about them is kept: %s", (s, quote, topic) => {
    expect(read(`Site for my store. ${s}`, [ai(quote, topic, "vague")]).out.questions.map((q) => q.id)).toContain(topic);
  });
  it("asks whether an unclear amount is the most they can spend", () => {
    const r = read("Website for my clinic. Can go up to 60k, maybe a bit more.", [ai("Can go up to 60k", "budget")]);
    expect(r.out.questions.find((q) => q.id === "budget")!.question).toContain("Is that the most you can spend");
  });
});

describe("work that is not a website gets no hours", () => {
  it.each([
    "We want a mobile app like Uber but for tractors. Driver app and customer app. Budget 4 lakh.",
    "Looking for someone to build an Android app for our delivery boys.",
    "We already have a website. Now we need an iPhone app for our customers.",
    "Need a logo and Instagram templates for my bakery.",
  ])("%s", (m) => {
    const { review, out } = read(m);
    expect(review.job).not.toBe("website");
    expect(out.site).toBe(false);
    expect(out.decisions.map((d) => d.id)).not.toEqual(expect.arrayContaining(["pages"]));
    expect(out.decisions.map((d) => d.question).join()).not.toMatch(/\bsites?\b|theme/);
    expect(decide({ ...review, job: "website" }).decisions.map((d) => d.id)).toContain("pages");
  });
  it.each(["Need a website for our fitness app, with download links.", "Build a web app for our clinic where staff log in.", "Website for my gym, and we want an app later.", "mujhe apni dukaan ke liye website chahiye"])("still a website: %s", (m) => {
    expect(read(m).out.site).toBe(true);
  });
});

describe("found in messages written by other AI models", () => {
  it.each([
    ["Website for my cafe. I can pay 500. Actually, make it 400 because I'm just starting out.", "pay 500"],
    ["Website for my cafe. My friend says start with 50 thousand but I don't have that much.", "50 thousand"],
    ["Website for our fair. Our budget from last year was $1,200 but this year it is not set.", "$1,200"],
    ["Website for my studio. My students pay 150k IDR per class.", "150k IDR"],
    ["Website for my class. I saw a similar site and they were charging 10k last year.", "10k"],
    ["Website for our firm. Our previous quote from another developer was KES 85,000.", "KES 85,000"],
    ["Site for our fest. We used to pay the last guy $1000 but he disappeared.", "pay the last guy $1000"],
    ["Site for our council. Budget: we had £350 set aside but it is too much.", "we had £350"],
    ["Website for our shop. Our rates are Rs 450 per shirt.", "Rs 450"],
    ["Website for our school. We had a quote back in 2019 for £400.", "£400"],
  ])("not the budget: %s", (m, quote) => expect(sure(read(m, [ai(quote, "budget")]), "budget")).toEqual([]));

  it.each([["Website for my clinic. I can pay 15000 to 20000.", "15000 to 20000"], ["Website for my shop. Budget is 5000.", "5000"], ["Website for my firm. Budget is 10,000 to 12,000.", "10,000 to 12,000"], ["Website. We have a budget of 3000-5000 EUR.", "3000-5000 EUR"], ["Website for my cafe. i have 1200 for this.", "1200"]])("a budget without a comma or a sign: %s", (m, n) => {
    expect(sure(read(m), "budget").join()).toContain(n);
  });

  it("a date for sending content, or in the life of the client, is not the deadline", () => {
    for (const [m, q] of [["Our site needs work. Content will come from our team by 20 January.", "by 20 January"], ["Website for our centre, needed soon. Our fiscal year ends September 30.", "September 30"]])
      expect(sure(read(m, [ai(q, "deadline")]), "deadline"), m).toEqual([]);
  });

  it("the client's own questions are not points", () => {
    const r = read("Website for my shop with 4 pages. How much? When can you start? Please send your portfolio.", [ai("How much?", "budget", "vague"), ai("When can you start?", "deadline", "vague"), ai("Please send your portfolio", "other")]);
    expect(r.items.map((i) => i.topic)).not.toEqual(expect.arrayContaining(["budget"]));
    expect(r.items.some((i) => /start|portfolio/.test(i.quote))).toBe(false);
  });

  it("'not this, just that' rules out only the first part", () => {
    const r = read("Website for my clinic. I don't want a booking system, just a simple form.", [ai("I don't want a booking system, just a simple form", "contact_form", "exclusion")]);
    expect(r.items.find((i) => i.excluded)).toMatchObject({ topic: "booking" });
    expect(r.items.some((i) => i.excluded && i.topic === "contact_form")).toBe(false);
  });

  it("a no several words away still counts", () => {
    expect(read("Website for our school. We don't want anything where you have to log in.").items.find((i) => i.topic === "login")).toMatchObject({ excluded: true });
  });
});

describe("the kind of job", () => {
  it.each([
    ["Contact form on our WordPress site stopped sending emails. Will pay $50.", "repair"], ["can u fix the contact form on my site? its not sending emails", "repair"],
    ["We want a marketplace where sellers list items and we take 8% commission.", "platform"], ["I want to build a platform like Airbnb for camping sites. Hosts list their land.", "platform"],
    ["I need an Android app for my laundry service.", "app"], ["We need a logo for our team. We don't need a website yet.", "other"],
    ["We're a real estate agency with 60 listings. We need them searchable, with a Google map and agent login.", "website"], ["Our site is old, please redesign the website.", "website"],
  ])("by the rules alone: %s", (m, job) => expect(read(m).review.job).toBe(job));
  it("a website like Airbnb is a platform, even if the AI says website", () => {
    expect(buildReview("can u make a web page? like airbnb but for boats", [], "website").review.job).toBe("platform");
    expect(buildReview("Website for my hotel. It should look like Airbnb.", [], "website").review.job).toBe("website");
  });
  it("the AI's reading comes first, but a web app stays a website", () => {
    expect(buildReview("Just the homepage for now, keep the rest as is.", [], "repair").review.job).toBe("repair");
    expect(buildReview("Build a web app for our clinic.", [], "app").review.job).toBe("website");
  });
  it("a repair asks about the problem and access, never about pages or style", () => {
    const { out } = read("Contact form on our WordPress site stopped sending emails.");
    expect(out.site).toBe(false);
    expect(out.questions.map((q) => q.id).slice(0, 2)).toEqual(["problem", "access"]);
    expect(out.decisions.map((d) => d.id)).not.toEqual(expect.arrayContaining(["pages"]));
  });
});

describe("a no that rules nothing out", () => {
  it.each([["Website for our choir. I don't know the login for the old one, but members need a login.", "login"], ["Fix my site. The menu doesnt show on mobile and the contact form goes to my old email.", "contact_form"], ["A logo for my gym. I dont want any dumbbells in the logo.", "brand"]])("%s", (m, topic) => {
    expect(read(m).items.some((i) => i.topic === topic && i.excluded)).toBe(false);
  });
  it.each([["Website for our club. We do NOT want one of those online booking things.", "booking"], ["Website for our club, but no online payment.", "payments"], ["Website for us. We don't need a blog.", "blog"]])("but this does: %s", (m, topic) => {
    expect(read(m).items.find((i) => i.topic === topic)?.excluded).toBe(true);
  });
  it("a real deadline is kept when the word is delivered", () => {
    expect(sure(read("A corporate website for our client. We need it delivered by 15 March."), "deadline")).toEqual(["by 15 March"]);
  });
  it("'actually, forget the login' reopens the login", () => {
    const r = read("Website for our firm with a contact form and a client login area, actually, forget the login.");
    expect(r.items.filter((i) => i.topic === "login").some((i) => i.label === "confirmed")).toBe(false);
  });
  it("a payment in parts, or a date moved later, is not settled", () => {
    expect(sure(read("Website for my class. I can pay 3000 now and 2000 after it is done."), "budget")).toEqual([]);
    expect(sure(read("Website for us. We'd like to launch by 15 March because we have a pitch then. Wait, actually the pitch moved to April."), "deadline")).toEqual([]);
  });
});
