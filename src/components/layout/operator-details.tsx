import { legal } from "@/i18n/de/legal";
import { OperatorValue } from "./operator-value";

const fields = ["name", "address", "email"] as const;

export function OperatorDetails() {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      {fields.map((field) => (
        <div key={field} className="col-span-2 grid grid-cols-subgrid">
          <dt className="text-ink-3">{legal.operator[field]}</dt>
          <dd>
            <OperatorValue field={field} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
