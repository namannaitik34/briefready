import type { Hours, Job, Option } from "./types";

export interface Topic {
  id: string;
  title: string;
  openTitle?: string;
  /** Asked about even if the message never mentions it. */
  required?: boolean;
  /** Deadline and budget add no hours but always need an answer. */
  alwaysAsk?: boolean;
  isFeature?: boolean;
  /** Asked only when the message is this kind of job. */
  only?: Job;
  /** Wanted, but the message rarely says how. The question stays open after Confirmed. */
  hasDetail?: boolean;
  question?: string;
  options?: Option[];
  /** Starter hours while the point is open. The freelancer can change them. */
  open?: Hours;
  /** Starter hours once the point is settled. */
  settled?: Hours;
  /** What the AI model is told this topic covers. */
  hint: string;
}

const h = (low: number, high = low): Hours => ({ low, high });
const o = (text: string, low: number, high = low): Option => ({ text, low, high });

export const HOURS_PER_PAGE = 2;
export const SETUP: Hours = h(5);

/** The decision list for website projects. All hours are starter values. */
export const TOPICS: Topic[] = [
  {
    id: "problem", title: "What to change", openTitle: "What exactly to change", only: "repair", hint: "not used",
    question: "What should be different when I finish, and where on the site can I see it now?",
  },
  {
    id: "access", title: "Access", openTitle: "Access to the site", only: "repair", hint: "not used",
    question: "Can you give me access to the site and its hosting, and is there a recent backup?",
  },
  {
    id: "roles", title: "Who uses it", openTitle: "What each kind of user does", only: "platform", hint: "not used",
    question: "Who are the different kinds of users, and what does each one need to do?",
  },
  {
    id: "first_version", title: "First version", openTitle: "What the first version needs", only: "platform", hint: "not used",
    question: "What must the first version have, and what can wait until later?",
  },
  {
    id: "business", title: "Who it is for", hint: "the client's business or purpose", settled: h(0), open: h(0),
    question: "What does the business do, and who is the site for?",
  },
  {
    id: "pages", title: "Pages", openTitle: "Number of pages", required: true, open: h(4, 20),
    question: "How many pages do you need, and what are they?",
    options: [o("One page", 2), o("Up to 5 pages", 6, 10), o("6 to 10 pages", 12, 20)],
    hint: "how many pages, or a list of page names",
  },
  {
    id: "contact_form", title: "Form", isFeature: true, settled: h(2), open: h(1, 4),
    question: "What should people fill in on the form, and where should it be sent?",
    options: [o("Name, contact and message by email", 2)],
    hint: "a contact, enquiry, sign-up or registration form",
  },
  {
    id: "ordering", title: "Online orders", openTitle: "How ordering works", isFeature: true, hasDetail: true, open: h(4, 24),
    question: "Is a simple order form enough, or do you need a cart with online payment?",
    options: [o("Order form only", 4), o("Cart with online payment", 18, 24)],
    hint: "ordering or selling products online",
  },
  {
    id: "payments", title: "Online payment", openTitle: "How payment works", isFeature: true, hasDetail: true, open: h(4, 12),
    question: "Which payment methods do you need, and do you already have a payment account?",
    options: [o("One method, account ready", 4, 5), o("Several methods, account to set up", 8, 12)],
    hint: "paying or donating online",
  },
  {
    id: "booking", title: "Bookings", openTitle: "How booking works", isFeature: true, hasDetail: true, open: h(4, 16),
    question: "Is a booking request form enough, or should people see and take free time slots?",
    options: [o("Request form", 4), o("Live time slots", 12, 16)],
    hint: "appointments, tables, rooms or class bookings",
  },
  {
    id: "login", title: "Accounts and login", openTitle: "What people do after logging in", isFeature: true, hasDetail: true, open: h(8, 24),
    question: "Who needs to log in, and what should they be able to do?",
    options: [o("View their own details", 8, 12), o("Manage content or other people", 16, 24)],
    hint: "user accounts, login, dashboard or admin area",
  },
  {
    id: "blog", title: "Blog or news", openTitle: "Who updates the blog", isFeature: true, hasDetail: true, open: h(3, 8),
    question: "Who will add new posts, and do they need a screen to edit them?",
    options: [o("I add the posts", 3), o("The client edits posts", 6, 8)],
    hint: "blog, news or articles",
  },
  {
    id: "gallery", title: "Gallery", isFeature: true, settled: h(2), open: h(1, 4),
    question: "How many photos should the gallery hold?", hint: "photo gallery or portfolio section",
  },
  {
    id: "languages", title: "Languages", openTitle: "Who translates", isFeature: true, hasDetail: true, open: h(4, 12),
    question: "Who will provide the translated text?",
    options: [o("Client sends translations", 4), o("I arrange translation", 9, 12)],
    hint: "the site in more than one language",
  },
  {
    id: "integration", title: "Connected service", openTitle: "How the service connects", isFeature: true, hasDetail: true, open: h(2, 10),
    question: "Which account should this connect to, and who can give access?",
    options: [o("A link or button is enough", 2), o("Data must sync", 6, 10)],
    hint: "maps, Google Sheets, WhatsApp, CRM, newsletter or another outside tool",
  },
  {
    id: "other_feature", title: "Feature", openTitle: "How this feature works", isFeature: true, hasDetail: true, open: h(1, 6),
    question: "What should this include, and how should it work?",
    hint: "any other thing the site must do or contain, such as a schedule or QR code",
  },
  {
    id: "seo", title: "Search (SEO)", openTitle: "What SEO includes", hasDetail: true, open: h(2, 10),
    question: "Is basic search setup enough, or do you also want keyword research and page text written for it?",
    options: [o("Basic setup only", 2), o("Setup, keywords and text", 6, 10)],
    hint: "not used",
  },
  {
    id: "features", title: "What the site does", openTitle: "What visitors can do", open: h(2, 20),
    question: "What should visitors be able to do on the site, apart from reading it?",
    options: [o("Read and get in touch", 2), o("Order, book or pay", 10, 20)],
    hint: "not used",
  },
  {
    id: "design", title: "Style", openTitle: "What the style means", required: true, open: h(4, 16), settled: h(4),
    question: "Can you share two or three sites you like, and is a ready-made theme fine?",
    options: [o("Ready-made theme", 4), o("Custom design", 12, 16)],
    hint: "look, feel, tone or quality wording, reference sites, themes",
  },
  {
    id: "brand", title: "Logo and brand", hint: "logo, brand colours or brand guide", settled: h(0), open: h(0, 4),
    question: "Can you send your logo and brand colours?",
  },
  {
    id: "content", title: "Page text", openTitle: "Who writes the page text", required: true, open: h(0, 10), settled: h(0),
    question: "Who will write the page text, and when can it be ready?",
    options: [o("Client sends final text", 0), o("I write it", 8, 10)],
    hint: "who writes or supplies text, copy or descriptions",
  },
  {
    id: "photos", title: "Photos", openTitle: "Who supplies photos", required: true, open: h(0, 4), settled: h(0),
    question: "Who will supply the photos?",
    options: [o("Client sends photos", 0), o("I find stock photos", 2, 4)],
    hint: "who takes or supplies photos or images",
  },
  {
    id: "revisions", title: "Revisions", openTitle: "Rounds of changes", required: true, open: h(2, 8),
    question: "Is two rounds of changes enough after the first version?",
    options: [o("Two rounds", 2, 4), o("Three or more rounds", 5, 8)],
    hint: "how many rounds of changes",
  },
  {
    id: "hosting", title: "Domain and hosting", openTitle: "Domain and hosting", required: true, open: h(1, 3), settled: h(1),
    question: "Do you already have a domain and hosting, and who has the login details?",
    options: [o("Client has both", 1), o("I set them up", 2, 3)],
    hint: "domain name, hosting, moving host",
  },
  {
    id: "approver", title: "Sign-off", openTitle: "Who gives the final yes", required: true, open: h(0), settled: h(0),
    question: "Who gives the final approval, and what has to work before you call it finished?",
    hint: "who approves the work, what counts as finished",
  },
  {
    id: "deadline", title: "Deadline", openTitle: "Exact deadline", required: true, alwaysAsk: true, open: h(0), settled: h(0),
    question: "What date does the site need to be live, and is anything fixed to that date?",
    hint: "dates, urgency, timing",
  },
  {
    id: "budget", title: "Budget", openTitle: "Budget", required: true, alwaysAsk: true, open: h(0), settled: h(0),
    question: "What budget range have you set aside for this?",
    hint: "price, budget, payment to the freelancer",
  },
  {
    id: "other", title: "Other point", openTitle: "What this means", open: h(0, 4), settled: h(0),
    question: "What should this mean in practice?", hint: "anything else the client asks for or states",
  },
];

const BY_ID = new Map(TOPICS.map((t) => [t.id, t]));
export const topic = (id: string): Topic => BY_ID.get(id) ?? BY_ID.get("other")!;
export const isTopic = (id: string) => BY_ID.has(id);
/** Plain code finds these, so the prompt the model was tested with stays the same. */
const NOT_FOR_AI = new Set(["features", "seo", "problem", "access", "roles", "first_version"]);
export const AI_TOPICS = TOPICS.filter((t) => !NOT_FOR_AI.has(t.id));
