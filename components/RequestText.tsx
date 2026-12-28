import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useMemo } from "react";
import type { Item, Review } from "@/lib/types";

/** Splits the message at every quote edge, so quotes that overlap still show. */
function pieces(message: string, items: Item[]) {
  const edges = [...new Set([0, message.length, ...items.flatMap((i) => [i.start, i.end])])].sort((a, b) => a - b);
  return edges.slice(0, -1).map((from, k) => {
    const to = edges[k + 1];
    const over = items.filter((i) => i.start <= from && i.end >= to).sort((a, b) => a.end - a.start - (b.end - b.start));
    return { from, text: message.slice(from, to), items: over };
  });
}

export function RequestText({ review, active, onPick, onEdit }: { review: Review; active: string | null; onPick: (id: string) => void; onEdit: () => void }) {
  const parts = useMemo(() => pieces(review.message, review.items), [review]);

  return (
    <section className="request" aria-labelledby="request-title">
      <div className="card-head">
        <h2 id="request-title">The client’s message</h2>
        <button className="plain" onClick={onEdit}><PencilSimpleIcon aria-hidden size={16} />Edit message</button>
      </div>
      <div className="message" data-testid="message">
        {parts.map((p) => {
          const item = p.items.find((i) => i.id === active) ?? p.items[0];
          if (!item) return <span key={p.from}>{p.text}</span>;
          return (
            <mark key={p.from} data-mark={p.items.map((i) => i.id).join(" ")} className={`${item.label}${item.id === active ? " on" : ""}`} onClick={() => onPick(item.id)}
              title={item.excluded ? "Not wanted" : item.label === "confirmed" ? "Confirmed" : "Unclear"}>{p.text}</mark>
          );
        })}
      </div>
      <p className="legend"><span className="key confirmed">Confirmed</span><span className="key unclear">Unclear</span></p>
    </section>
  );
}
