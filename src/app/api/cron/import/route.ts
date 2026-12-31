import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { runImport } from "@/db/import";
import { invalidateStore } from "@/db/queries";

const digest = (value: string) => createHash("sha256").update(value).digest();

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response(null, { status: 404 });
  const authorization = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  }
  // Der Import nimmt keine Parameter an.
  if (new URL(request.url).search || (await request.text())) return new Response(null, { status: 400 });

  const reports = await runImport(await getDb());
  invalidateStore();
  revalidatePath("/", "layout");
  return Response.json(reports);
}
