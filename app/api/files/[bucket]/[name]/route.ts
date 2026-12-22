import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { filesBucket } from "@/lib/storage-r2";

const BUCKETS = ["recordings", "notes"];
const FILE_NAME = /^[a-z0-9-]+\.[a-z0-9]{2,4}$/;

/**
 * GET /api/files/{bucket}/{name}: one of the signed-in user's own files from R2.
 * The folder always comes from the session, never from the URL, so nobody can
 * ask for someone else's file. Supports ranges, which Safari needs for audio.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ bucket: string; name: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { bucket, name } = await params;
  const files = filesBucket();
  const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!files || files === "not-cloudflare" || !BUCKETS.includes(bucket) || !FILE_NAME.test(name)) return notFound();

  const wantsRange = req.headers.has("range");
  const file = await files.get(`${bucket}/${user.id}/${name}`, wantsRange ? { range: req.headers } : undefined);
  if (!file) return notFound();

  const headers = new Headers({
    "Content-Type": file.httpMetadata?.contentType ?? "application/octet-stream",
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    ETag: file.httpEtag,
  });
  if (!wantsRange || !file.range) {
    headers.set("Content-Length", String(file.size));
    return new Response(file.body, { headers });
  }
  const start = file.range.offset ?? 0;
  const length = file.range.length ?? file.size - start;
  headers.set("Content-Range", `bytes ${start}-${start + length - 1}/${file.size}`);
  headers.set("Content-Length", String(length));
  return new Response(file.body, { status: 206, headers });
}
