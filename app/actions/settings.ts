"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { withUser } from "@/db";
import { profiles } from "@/db/schema";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { requireUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isThemePref, THEME_COOKIE } from "@/lib/theme";

const YEAR = 60 * 60 * 24 * 365;

export async function setLanguage(formData: FormData) {
  const user = await requireUser();
  const value = formData.get("language");
  if (!isLocale(value)) return;
  await withUser(user.id, (tx) => tx.update(profiles).set({ uiLanguage: value }).where(eq(profiles.id, user.id)));
  (await cookies()).set(LOCALE_COOKIE, value, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setTheme(formData: FormData) {
  await requireUser();
  const value = formData.get("theme");
  if (!isThemePref(value)) return;
  (await cookies()).set(THEME_COOKIE, value, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function updateName(formData: FormData) {
  const user = await requireUser();
  const name = z.string().trim().min(1).max(80).safeParse(formData.get("name"));
  if (!name.success) return;
  await withUser(user.id, (tx) => tx.update(profiles).set({ name: name.data }).where(eq(profiles.id, user.id)));
  revalidatePath("/settings");
}

export type SetPasswordState = { status: "idle" | "saved" } | { status: "error"; code: "short" | "failed" };

/** Sets or changes the signed-in user's password. 72 bytes is the most Supabase Auth hashes. */
export async function setPassword(_prev: SetPasswordState, formData: FormData): Promise<SetPasswordState> {
  await requireUser();
  const password = z.string().min(10).max(72).safeParse(formData.get("password"));
  if (!password.success) return { status: "error", code: "short" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error && error.code !== "same_password") {
    console.warn("password not saved:", error.status, error.code);
    return { status: "error", code: "failed" };
  }
  return { status: "saved" };
}
