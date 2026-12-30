import { Check, Circle, OctagonX } from "lucide-react";
import { CATEGORIES, type Category } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";

interface Props {
  active: Category;
  filled: Set<Category>;
  broken: Set<Category>;
  onSelect: (category: Category) => void;
  className: string;
}

export function CategoryNav({ active, filled, broken, onSelect, className }: Props) {
  return (
    <nav aria-label={builder.categoriesLabel} className={className}>
      <ul className="relative flex gap-2 overflow-x-auto p-1 lg:flex-wrap">
        {CATEGORIES.map((category) => {
          const [Icon, color, state] = broken.has(category)
            ? [OctagonX, "text-high", builder.status.incompatible]
            : filled.has(category)
              ? [Check, "text-ink", builder.selected]
              : [Circle, "text-ink-3", null];
          return (
            <li key={category}>
              <button
                type="button"
                aria-current={category === active ? "step" : undefined}
                onClick={() => onSelect(category)}
                className="btn whitespace-nowrap aria-[current=step]:border-accent aria-[current=step]:bg-raised"
              >
                <Icon aria-hidden size={16} strokeWidth={1.5} className={color} />
                {categoryNames[category]}
                {state && <span className="sr-only">({state})</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
