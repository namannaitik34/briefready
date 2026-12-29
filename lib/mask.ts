/**
 * Hides phone numbers and email addresses before a message leaves the browser.
 * The replacement has the same length, so positions found in the masked text
 * are also correct in the original.
 */
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** "nine seven nine three …": a number spelled out to get past a job board's filter. */
const DIGIT = "(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|double|triple)";
const SPELLED = new RegExp(`\\b${DIGIT}(?:[ ,-]+${DIGIT}){6,}\\b`, "gi");
/** Freelancer.com puts this where a link was. It is not a request for a login. */
const HIDDEN_LINK = /(?<=\[)login to view url(?=\])/gi;
const PHONE = /(?<![\w₹$€£.,])\+?\d(?:[ ()-]{0,2}\d){9,13}(?![\w])/g;

export function mask(text: string): string {
  return text
    .replace(EMAIL, (m) => "#".repeat(m.length))
    .replace(PHONE, (m) => m.replace(/[\d+]/g, "#"))
    .replace(SPELLED, (m) => m.replace(/[a-z]/gi, "#"))
    .replace(HIDDEN_LINK, (m) => "#".repeat(m.length));
}
