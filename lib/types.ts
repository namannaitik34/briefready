export type Label = "confirmed" | "unclear";

/** What a found phrase is, before the label rules run. */
export type Kind = "fact" | "exclusion" | "vague" | "conditional" | "approval_claim" | "instruction";

/** A phrase proposed by the AI model or by the pattern rules. It never carries a label or free text. */
export interface Candidate {
  quote: string;
  topic: string;
  kind: Kind;
  source: "ai" | "rules";
  /** Known position, when a rule found it. The AI only returns the words. */
  start?: number;
}

export interface Item {
  id: string;
  topic: string;
  label: Label;
  quote: string;
  start: number;
  end: number;
  /** Why this is not Confirmed, in words the user can read. */
  reason?: string;
  excluded?: boolean;
  changedByYou?: boolean;
  /** The other quote this one disagrees with. */
  against?: string;
  /** Ruled out by the client, but asked for elsewhere, so it is Unclear. */
  ruledOut?: boolean;
  /** Text aimed at the tool, or about some earlier job. Shown, but left out of questions, hours and brief. */
  ignored?: boolean;
}

export interface Hours {
  low: number;
  high: number;
}

export interface Option extends Hours {
  text: string;
}

export interface Answer extends Hours {
  text: string;
}

export interface Decision extends Hours {
  id: string;
  title: string;
  /** Name of the open point, for the Missing list and the brief. */
  openTitle: string;
  question: string;
  options: Option[];
  open: boolean;
  /** missing: never mentioned. unclear: mentioned vaguely. detail: wanted, but how is not stated. */
  cause?: "missing" | "unclear" | "detail";
  alwaysAsk: boolean;
  items: Item[];
  answer?: Answer;
}

/** repair: a small fix or change. platform: a large product with several kinds of users. */
export type Job = "website" | "repair" | "platform" | "app" | "other";

export interface Review {
  message: string;
  items: Item[];
  answers: Record<string, Answer>;
  hours: Record<string, Hours>;
  additions: { id: string; text: string }[];
  /** What is asked for. Hours are shown only for a website. */
  job?: Job;
}
