import Link from "next/link";
import { layout } from "@/i18n/de/layout";

const links = [
  { href: "/impressum", label: layout.imprint },
  { href: "/datenschutz", label: layout.privacy },
  { href: "/methodik", label: layout.methodology },
];

/** Unten bis `lg` zusätzlicher Abstand, damit die fixe Leiste der Startseite nichts verdeckt. */
export function Footer() {
  return (
    <footer className="border-t border-line pt-6 pb-32 text-[13px] text-ink-3 lg:pb-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 sm:px-6 md:flex-row md:justify-between md:gap-12">
        <div className="flex max-w-xl flex-col gap-2">
          <p>{layout.affiliateNotice}</p>
          <p>{layout.priceNotice}</p>
          <p>{layout.dataNotice}</p>
        </div>
        <nav aria-label={layout.footerNavLabel}>
          <ul className="flex flex-wrap gap-x-6">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-11 items-center text-ink-2 hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
