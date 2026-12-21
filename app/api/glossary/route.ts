import { NextResponse } from "next/server";
import { withUser } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { publishedTerms } from "@/lib/glossary";

/** All published terms. The service worker caches this for offline search. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = await withUser(user.id, (tx) => publishedTerms(tx));
  return NextResponse.json(
    { items, fetchedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "private, no-cache" } },
  );
}
