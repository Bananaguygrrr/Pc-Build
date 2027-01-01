"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { layout } from "@/i18n/de/layout";
import { viewer } from "@/i18n/de/viewer";

const LINKS = [
  { href: "/teile", label: layout.parts },
  { href: "/3d", label: viewer.navLabel },
  // Selten geöffnet, darum nicht schon vorab geladen.
  { href: "/methodik", label: layout.methodology, prefetch: false },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label={layout.mainNavLabel}>
      <ul className="flex">
        {LINKS.map(({ href, label, prefetch }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={prefetch}
              aria-current={pathname === href ? "page" : undefined}
              className="flex min-h-11 min-w-11 items-center justify-center px-1 text-sm text-ink-2 underline-offset-8 decoration-accent hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline sm:px-3"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
