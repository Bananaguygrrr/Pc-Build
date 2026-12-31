import { useState, type InputHTMLAttributes } from "react";
import { parseBudget } from "./view";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "onBlur" | "type"> {
  rappen: number | null;
  /** `null`, wenn das Feld leer ist. Ungültige Eingaben werden nicht gemeldet. */
  onValue: (rappen: number | null) => void;
}

/** Frankenbetrag. Während der Eingabe bleibt der Text stehen, wie er getippt wurde. */
export function AmountInput({ rappen, onValue, className = "", ...props }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      {...props}
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      className={`field ${className}`}
      value={draft ?? (rappen === null ? "" : String(rappen / 100))}
      onChange={(event) => {
        setDraft(event.target.value);
        const next = parseBudget(event.target.value);
        if (next !== undefined) onValue(next);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
