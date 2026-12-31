import type { Metadata } from "next";
import { BuildViewer } from "@/components/viewer/build-viewer";
import { decodeBuild } from "@/domain/share-decode";
import { viewer } from "@/i18n/de/viewer";

export const metadata: Metadata = {
  title: viewer.title,
  description: viewer.description,
  alternates: { canonical: "/3d" },
};

export default async function ViewerPage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const { b } = await searchParams;
  return <BuildViewer shared={typeof b === "string" ? decodeBuild(b) : null} />;
}
