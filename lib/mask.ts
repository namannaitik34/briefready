/**
 * Hides phone numbers and email addresses before a message leaves the browser.
 * The replacement has the same length, so positions found in the masked text
 * are also correct in the original.
 */
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /(?<![\w₹$€£.,])\+?\d(?:[ ()-]{0,2}\d){9,13}(?![\w])/g;

export function mask(text: string): string {
  return text
    .replace(EMAIL, (m) => "#".repeat(m.length))
    .replace(PHONE, (m) => m.replace(/[\d+]/g, "#"));
}
