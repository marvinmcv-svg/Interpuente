import "server-only";
import { AiCapReachedError, AiNotConfiguredError } from "./usage";

export type AiErrorCode = "ai_cap_reached" | "ai_not_configured" | "ai_failed";

/** Maps adapter errors to a code the UI turns into a friendly message. */
export function aiErrorCode(err: unknown): AiErrorCode {
  if (err instanceof AiCapReachedError) return "ai_cap_reached";
  if (err instanceof AiNotConfiguredError) return "ai_not_configured";
  return "ai_failed";
}

export function aiErrorStatus(code: AiErrorCode): number {
  return code === "ai_cap_reached" ? 402 : code === "ai_not_configured" ? 503 : 502;
}
