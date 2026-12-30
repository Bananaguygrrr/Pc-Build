import type { Metadata } from "next";
import { Builder } from "@/components/builder/builder";
import { getCatalog } from "@/db/queries";
import { decodeBuild } from "@/domain/share";
import { builder } from "@/i18n/de/builder";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  description: builder.description,
  alternates: { canonical: "/" },
};

export default async function HomePage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const [{ b }, catalog] = await Promise.all([searchParams, getCatalog()]);
  const shared = typeof b === "string" ? decodeBuild(b) : null;
  return (
    <>
      {b !== undefined && !shared && <p className="mb-6 text-sm text-fair">{builder.sharedInvalid}</p>}
      <Builder catalog={catalog} shared={shared} />
    </>
  );
}
