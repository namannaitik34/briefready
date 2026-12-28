import { WhatsappLogoIcon } from "@phosphor-icons/react";

/** Opens WhatsApp with the text ready. The freelancer picks the chat and presses send there. */
export function WhatsAppLink({ text }: { text: string }) {
  return (
    <a className="second" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
      <WhatsappLogoIcon aria-hidden size={20} />Send on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
