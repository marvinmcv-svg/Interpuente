import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The parts of Cloudflare's R2 binding this app uses. */
export interface FilesBucket {
  put(key: string, data: Uint8Array, options: { httpMetadata: { contentType: string } }): Promise<unknown>;
  get(key: string, options?: { range?: Headers }): Promise<StoredFile | null>;
}
export interface StoredFile {
  body: ReadableStream;
  size: number;
  httpEtag: string;
  range?: { offset?: number; length?: number };
  httpMetadata?: { contentType?: string };
}

/**
 * Where files live on Cloudflare: the FILES R2 bucket.
 * - "not-cloudflare": running under Node (local dev and tests), which uses local Supabase Storage.
 * - null: on Cloudflare, but the bucket isn't bound yet, so files can't be kept.
 */
export function filesBucket(): FilesBucket | null | "not-cloudflare" {
  let env: { FILES?: FilesBucket };
  try {
    env = getCloudflareContext().env as { FILES?: FilesBucket };
  } catch {
    return "not-cloudflare";
  }
  return env.FILES ?? null;
}
