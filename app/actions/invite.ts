"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withUser } from "@/db";
import { profiles } from "@/db/schema";
import { LOCALE_COOKIE, locales } from "@/i18n/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AcceptState = { status: "idle" } | { status: "error"; code: "name" | "link" };

/**
 * Accepts an invitation: verifies the token, saves the name and language, signs in.
 * This happens on a button press, not when the link is opened, because email
 * scanners open links in advance and would use up the one-time token.
 */
export async function acceptInvite(_prev: AcceptState, formData: FormData): Promise<AcceptState> {
  const name = z.string().trim().min(1).max(80).safeParse(formData.get("name"));
  if (!name.success) return { status: "error", code: "name" };
  const token = z.string().min(1).max(500).safeParse(formData.get("token"));
  const language = z.enum(locales).catch("en").parse(formData.get("language"));
  if (!token.success) return { status: "error", code: "link" };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({ type: "invite", token_hash: token.data });
  if (error || !data.user) return { status: "error", code: "link" };

  const userId = data.user.id;
  await withUser(userId, (tx) =>
    tx.update(profiles).set({ name: name.data, uiLanguage: language }).where(eq(profiles.id, userId)),
  );
  (await cookies()).set(LOCALE_COOKIE, language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  redirect("/");
}
