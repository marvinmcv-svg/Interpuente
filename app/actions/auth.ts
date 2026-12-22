"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { hasPendingInvite, sendInvite } from "@/lib/invites";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type MagicLinkState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; code: "invalid_email" };

const EmailSchema = z.string().trim().toLowerCase().email();

/**
 * Sends a magic link to an existing (invited) user. Never creates accounts:
 * sign-up is disabled. The response is the same whether or not the address has
 * an invitation, so the form can't be used to discover who is registered.
 */
export async function sendMagicLink(
  _prev: MagicLinkState,
  formData: FormData,
): Promise<MagicLinkState> {
  const parsed = EmailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", code: "invalid_email" };
  const email = parsed.data;
  const next = String(formData.get("next") || "/");

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    // Someone whose invitation is still pending (or expired) can't get a magic
    // link yet, so send them a fresh invitation instead of nothing.
    if (error.code === "signup_disabled" && (await hasPendingInvite(email))) await sendInvite(email, origin);
    else console.warn("magic link not sent:", error.status, error.code);
  }
  return { status: "sent", email };
}
