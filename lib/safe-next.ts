/** Only same-site relative paths; never protocol-relative or absolute URLs. */
export function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : "/";
}
