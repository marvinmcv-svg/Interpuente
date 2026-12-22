import "server-only";
import { fileStore } from "@/lib/storage-files";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Bucket = "recordings" | "notes";

/**
 * Saves a file in the signed-in user's own folder and returns its path.
 * On Cloudflare files go to the FILES KV namespace and are only served by /api/files, which reads
 * from the signed-in user's folder. Elsewhere (local dev, tests) they go to
 * Supabase Storage with the user's session, so its row-level security applies.
 * Returns null when files can't be kept (nothing bound, or the daily write limit
 * is used up): the drill still works.
 */
export async function uploadOwnFile(
  bucket: Bucket,
  userId: string,
  name: string,
  data: Uint8Array,
  contentType: string,
): Promise<string | null> {
  const path = `${userId}/${name}`;
  const files = fileStore();
  if (files === null) {
    console.warn("file not kept: no FILES namespace is bound");
    return null;
  }
  if (files !== "not-cloudflare") {
    try {
      await files.put(`${bucket}/${path}`, data, contentType);
      return path;
    } catch (err) {
      console.error("file not kept:", String(err));
      return null;
    }
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage.from(bucket).upload(path, data, { contentType, upsert: false });
  if (error) throw error;
  return path;
}

/** Link for playing back or viewing one of the signed-in user's own files. */
export async function ownFileUrl(bucket: Bucket, path: string, seconds = 3600): Promise<string | null> {
  if (fileStore() !== "not-cloudflare") return `/api/files/${bucket}/${path.split("/").at(-1)}`;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, seconds);
  if (error) return null;
  return data.signedUrl;
}

const AUDIO_TYPES: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/aac": "aac",
};

/** Strips codec parameters ("audio/webm;codecs=opus" → "audio/webm") and checks the type. */
export function audioType(raw: string): { mime: string; ext: string } | null {
  const mime = raw.split(";")[0]!.trim().toLowerCase();
  const ext = AUDIO_TYPES[mime];
  return ext ? { mime, ext } : null;
}

const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export type ImageMime = keyof typeof IMAGE_TYPES;

export function imageType(raw: string): { mime: ImageMime; ext: string } | null {
  const mime = raw.split(";")[0]!.trim().toLowerCase() as ImageMime;
  const ext = IMAGE_TYPES[mime];
  return ext ? { mime, ext } : null;
}
