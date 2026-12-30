import type { ReactNode } from "react";

export function TextPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <article className="max-w-2xl">
      <h1 className="text-[28px] leading-tight font-medium">{title}</h1>
      {intro && <p className="mt-3 text-ink-2">{intro}</p>}
      {children}
    </article>
  );
}

export function TextSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 flex flex-col gap-3 border-t border-line pt-6 text-[15px] leading-6 text-ink-2">
      <h2 className="text-lg font-medium text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function TextList({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5 marker:text-ink-3">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
