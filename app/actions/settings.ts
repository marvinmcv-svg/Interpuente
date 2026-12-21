"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { withUser } from "@/db";
import { profiles } from "@/db/schema";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { requireUser } from "@/lib/auth";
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
