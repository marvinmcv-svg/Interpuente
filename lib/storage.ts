import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Bucket = "recordings" | "notes";

/**
 * Uploads a file to the signed-in user's own folder. Runs with the user's
 * session, so storage row-level security applies (see the storage migration).
 */
export async function uploadOwnFile(
  bucket: Bucket,
  userId: string,
  name: string,
  data: Uint8Array,
  contentType: string,
): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const path = `${userId}/${name}`;
  const { error } = await supabase.storage.from(bucket).upload(path, data, { contentType, upsert: false });
  if (error) throw error;
  return path;
}

/** Short-lived link for playing back or viewing one of the user's own files. */
export async function signedUrl(bucket: Bucket, path: string, seconds = 3600): Promise<string | null> {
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
