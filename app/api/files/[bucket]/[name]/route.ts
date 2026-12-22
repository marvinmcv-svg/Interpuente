import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { fileStore } from "@/lib/storage-files";

const BUCKETS = ["recordings", "notes"];
const FILE_NAME = /^[a-z0-9-]+\.[a-z0-9]{2,4}$/;

/**
 * GET /api/files/{bucket}/{name}: one of the signed-in user's own files.
 * The folder always comes from the session, never from the URL, so nobody can
 * ask for someone else's file. Supports ranges, which Safari needs for audio.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ bucket: string; name: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { bucket, name } = await params;
  const files = fileStore();
  const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!files || files === "not-cloudflare" || !BUCKETS.includes(bucket) || !FILE_NAME.test(name)) return notFound();

  const file = await files.get(`${bucket}/${user.id}/${name}`);
  if (!file) return notFound();

  const size = file.data.byteLength;
  const headers = new Headers({
    "Content-Type": file.contentType,
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  });
  const range = parseRange(req.headers.get("range"), size);
  if (range === "unsatisfiable") {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  if (!range) {
    headers.set("Content-Length", String(size));
    return new Response(file.data, { headers });
  }
  const [start, end] = range;
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(file.data.slice(start, end + 1), { status: 206, headers });
}

/** Reads one "bytes=start-end" range (inclusive). Anything else means the whole file. */
function parseRange(value: string | null, size: number): [number, number] | "unsatisfiable" | null {
  const m = value?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start < size && start <= end ? [start, end] : "unsatisfiable";
}
