import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The parts of Cloudflare's KV binding this app uses. */
interface KvNamespace {
  put(key: string, value: Uint8Array, options: { metadata: FileMetadata }): Promise<void>;
  getWithMetadata(key: string, type: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: FileMetadata | null }>;
}
interface FileMetadata {
  contentType: string;
}

export interface StoredFile {
  data: ArrayBuffer;
  contentType: string;
}
export interface FileStore {
  put(key: string, data: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredFile | null>;
}

/**
 * Where files live on Cloudflare: the FILES KV namespace (up to 25 MB per file).
 * - "not-cloudflare": running under Node (local dev and tests), which uses local Supabase Storage.
 * - null: on Cloudflare, but the namespace isn't bound, so files can't be kept.
 */
export function fileStore(): FileStore | null | "not-cloudflare" {
  let env: { FILES?: KvNamespace };
  try {
    env = getCloudflareContext().env as { FILES?: KvNamespace };
  } catch {
    return "not-cloudflare";
  }
  const kv = env.FILES;
  if (!kv) return null;
  return {
    put: (key, data, contentType) => kv.put(key, data, { metadata: { contentType } }),
    async get(key) {
      const { value, metadata } = await kv.getWithMetadata(key, "arrayBuffer");
      return value && { data: value, contentType: metadata?.contentType ?? "application/octet-stream" };
    },
  };
}
