"use server";

import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withUser } from "@/db";
import { profiles } from "@/db/schema";
import { LOCALE_COOKIE } from "@/i18n/config";
import { hasPendingInvite, sendInvite } from "@/lib/invites";
import { safeNext } from "@/lib/safe-next";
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

export type PasswordState = { status: "idle" } | { status: "error"; code: "invalid_email" | "wrong" | "busy" };

/** Signs in with a password the user chose in Settings. Needs no email. */
export async function signInWithPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const email = EmailSchema.safeParse(formData.get("email"));
  if (!email.success) return { status: "error", code: "invalid_email" };
  const password = z.string().min(1).max(72).safeParse(formData.get("password"));
  if (!password.success) return { status: "error", code: "wrong" };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error || !data.user) {
    // The same answer for an unknown address and a wrong password.
    if (error?.code === "invalid_credentials" || error?.code === "email_not_confirmed") return { status: "error", code: "wrong" };
    console.warn("password sign-in failed:", error?.status, error?.code);
    return { status: "error", code: "busy" };
  }
  const userId = data.user.id;
  const [profile] = await withUser(userId, (tx) =>
    tx.select({ ui: profiles.uiLanguage }).from(profiles).where(eq(profiles.id, userId)),
  );
  if (profile) (await cookies()).set(LOCALE_COOKIE, profile.ui, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  redirect(safeNext(formData.get("next")));
}
