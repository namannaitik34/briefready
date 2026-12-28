/** Lower case, plain quotes and dashes, single spaces, with a map back to the original positions. */
function normalise(text: string): { s: string; at: number[] } {
  let s = "";
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (/\s/.test(c)) {
      if (s === "" || s.endsWith(" ")) continue;
      c = " ";
    } else if (/[’‘`]/.test(c)) c = "'";
    else if (/[“”]/.test(c)) c = '"';
    else if (/[–—]/.test(c)) c = "-";
    const low = c.toLowerCase();
    s += low.length === 1 ? low : c;
    at.push(i);
  }
  return { s, at };
}

export interface Found {
  start: number;
  end: number;
  exact: boolean;
}

/** Finds a quote in the message. If the words were altered, finds the closest real wording instead. */
export function locate(message: string, quote: string): Found | null {
  const m = normalise(message);
  const q = normalise(quote).s.replace(/^[\s"'.,;:]+|[\s"'.,;:]+$/g, "");
  if (!q) return null;
  for (let i = m.s.indexOf(q); i >= 0; i = m.s.indexOf(q, i + 1)) {
    const before = m.s[i - 1] ?? " ";
    const after = m.s[i + q.length] ?? " ";
    // Whole words only, so "art" never matches inside "start".
    if ((/\w/.test(q[0]) && /\w/.test(before)) || (/\w/.test(q[q.length - 1]) && /\w/.test(after))) continue;
    return { start: m.at[i], end: m.at[i + q.length - 1] + 1, exact: true };
  }
  return closest(message, q);
}

function closest(message: string, q: string): Found | null {
  const words = [...message.matchAll(/[\p{L}\p{N}#₹$€£]+/gu)].map((w) => ({ w: w[0].toLowerCase(), start: w.index, end: w.index + w[0].length }));
  const want = q.match(/[\p{L}\p{N}#₹$€£]+/gu) ?? [];
  if (want.length < 2) return null;
  let best: Found | null = null;
  let score = 0;
  for (let size = Math.max(1, want.length - 2); size <= want.length + 2; size++) {
    for (let i = 0; i + size <= words.length; i++) {
      const pool = words.slice(i, i + size).map((x) => x.w);
      let hit = 0;
      for (const w of want) {
        const k = pool.indexOf(w);
        if (k >= 0) {
          pool.splice(k, 1);
          hit++;
        }
      }
      const s = (2 * hit) / (want.length + size);
      if (s > score) {
        score = s;
        best = { start: words[i].start, end: words[i + size - 1].end, exact: false };
      }
    }
  }
  return score >= 0.6 ? best : null;
}

/** The part of the sentence around a phrase, cut at punctuation and "but". */
export function clauseAt(text: string, start: number, end: number): { start: number; end: number } {
  const cut = /[.!?;:\n](?=\s|$)|,(?!\d)|\n|\s(?:but|lekin|par)\s/gi;
  let from = 0;
  let to = text.length;
  for (const m of text.matchAll(cut)) {
    const after = m.index + m[0].length;
    if (after <= start) from = after;
    else if (m.index >= end) {
      to = m.index;
      break;
    }
  }
  while (from < to && /\s/.test(text[from])) from++;
  while (to > from && /\s/.test(text[to - 1])) to--;
  return { start: from, end: to };
}
