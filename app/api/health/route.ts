import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { filesBucket } from "@/lib/storage-r2";

/** GET /api/health: can this deployment reach its database, and is file storage set up? No data, no details. */
export async function GET() {
  const database = await getDb()
    .execute(sql`select 1`)
    .then(() => true)
    .catch((err) => {
      console.error("health: database unreachable", String(err?.cause ?? err));
      return false;
    });
  return NextResponse.json({ database, files: filesBucket() !== null }, { status: database ? 200 : 503 });
}
