import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

export function CopyButton({ text, label, main }: { text: string; label: string; main?: boolean }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(""), 2500);
    return () => clearTimeout(t);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      // Older or locked-down browsers: copy through a hidden text box.
      const box = Object.assign(document.createElement("textarea"), { value: text });
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.append(box);
      box.select();
      const ok = document.execCommand("copy");
      box.remove();
      setState(ok ? "done" : "failed");
    }
  }
  return (
    <button className={main ? "main" : "second"} onClick={copy}>
      {state === "done" ? <CheckIcon aria-hidden size={18} weight="bold" /> : <CopyIcon aria-hidden size={18} />}
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Could not copy" : label}</span>
    </button>
  );
}
