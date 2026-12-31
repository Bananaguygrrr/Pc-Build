"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useId, useRef, type FormEvent, type RefObject } from "react";
import { common } from "@/i18n/de";
import { layout } from "@/i18n/de/layout";

interface FormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  input?: RefObject<HTMLInputElement | null>;
}

/** Auch ohne Skript ein normales Formular auf den Katalog. */
function SearchForm({ onSubmit, input }: FormProps) {
  return (
    <form role="search" action="/teile" onSubmit={onSubmit} className="flex min-w-0 flex-1 gap-2">
      <input
        ref={input}
        type="search"
        name="q"
        className="field min-w-0"
        aria-label={layout.searchParts}
        placeholder={layout.searchParts}
      />
      <button type="submit" className="btn w-11 shrink-0 px-0!" aria-label={layout.search}>
        <Search aria-hidden size={16} strokeWidth={1.5} />
      </button>
    </form>
  );
}

/** Suche im Seitenkopf: ab Tabletbreite als Feld, darunter hinter einem Knopf. */
export function HeaderSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const sheet = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  // Der Katalog hat sein eigenes Suchfeld.
  if (pathname === "/teile") return null;

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const query = String(new FormData(form).get("q")).trim();
    sheet.current?.hidePopover();
    form.reset();
    router.push(query ? `/teile?q=${encodeURIComponent(query)}` : "/teile");
  }

  return (
    <>
      <div className="hidden w-full max-w-xs md:flex">
        <SearchForm onSubmit={search} />
      </div>
      <button type="button" popoverTarget={id} className="btn w-11 shrink-0 px-0! md:hidden" aria-label={layout.searchParts}>
        <Search aria-hidden size={16} strokeWidth={1.5} />
      </button>
      <div
        ref={sheet}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={layout.searchParts}
        onToggle={(event) => event.newState === "open" && input.current?.focus()}
        className="fixed inset-x-0 top-0 bottom-auto m-0 w-full max-w-none gap-2 border-0 border-b border-line-strong bg-surface p-4 text-ink backdrop:bg-black/60 open:flex md:hidden"
      >
        <SearchForm onSubmit={search} input={input} />
        <button type="button" popoverTarget={id} popoverTargetAction="hide" className="btn w-11 shrink-0 px-0!" aria-label={common.close}>
          <X aria-hidden size={18} strokeWidth={1.5} />
        </button>
      </div>
    </>
  );
}
