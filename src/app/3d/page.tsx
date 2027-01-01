import type { Metadata } from "next";
import { BuildViewer } from "@/components/viewer/build-viewer";
import { decodeBuild, isVertical } from "@/domain/share-decode";
import { viewer } from "@/i18n/de/viewer";

export const metadata: Metadata = {
  title: viewer.title,
  description: viewer.description,
  alternates: { canonical: "/3d" },
};

export default async function ViewerPage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const { b } = await searchParams;
  const param = typeof b === "string" ? b : "";
  const shared = param ? decodeBuild(param) : null;
  const link = { shared, sharedVertical: isVertical(param), invalidLink: b !== undefined && !shared };
  // Ein anderer Link beginnt von vorne, auch mit der Lage der Grafikkarte.
  return <BuildViewer key={param} {...link} />;
}
