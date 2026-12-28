import { WarningIcon } from "@phosphor-icons/react";
import { useState } from "react";
import type { Outcome } from "@/lib/decisions";
import { compareBudget, CURRENCIES, money, priceOf, type Currency, type Rate } from "@/lib/price";

const SAVED = "briefready-rate";
const MOST = 1_000_000;

function saved(): { amount: string; currency: Currency } {
  try {
    const r = JSON.parse(localStorage.getItem(SAVED) ?? "null");
    if (typeof r?.amount === "string" && CURRENCIES.includes(r.currency)) return r;
  } catch {}
  return { amount: "", currency: "₹" };
}

/** The hours in money, at the freelancer's own rate. The rate stays on this device. */
export function Price({ outcome }: { outcome: Outcome }) {
  const [typed, setTyped] = useState(saved);
  const amount = Number(typed.amount);
  const rate: Rate | null = amount > 0 && amount <= MOST ? { amount, currency: typed.currency } : null;

  function save(next: typeof typed) {
    setTyped(next);
    try {
      localStorage.setItem(SAVED, JSON.stringify(next));
    } catch {}
  }

  const price = rate && priceOf(outcome.range, rate);
  const budget = rate && compareBudget(outcome.range, rate, outcome.decisions.find((d) => d.id === "budget"));
  return (
    <div className="price">
      <div className="rate">
        <label htmlFor="rate">Your hourly rate</label>
        <span>
          <select aria-label="Currency" value={typed.currency} onChange={(e) => save({ ...typed, currency: e.target.value as Currency })}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input id="rate" type="number" min={0} max={MOST} inputMode="decimal" value={typed.amount} onChange={(e) => save({ ...typed, amount: e.target.value })} />
        </span>
      </div>
      <div aria-live="polite">
        {rate && price && (
          <p className="price-now" data-testid="price">{money(price.low, rate.currency)}{price.high !== price.low && ` to ${money(price.high, rate.currency)}`}</p>
        )}
        {budget && <p className="budget" data-testid="budget-check">{budget.warn && <WarningIcon aria-hidden size={18} weight="fill" />}<span>{budget.text}</span></p>}
      </div>
    </div>
  );
}
