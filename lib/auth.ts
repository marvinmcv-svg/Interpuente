import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { withUser } from "@/db";
import { profiles, type Profile } from "@/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string | null; profile: Profile };

/** The signed-in user and their profile, or null. Cached per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const [profile] = await withUser(user.id, (tx) =>
    tx.select().from(profiles).where(eq(profiles.id, user.id)).limit(1),
  );
  if (!profile) return null;
  return { id: user.id, email: user.email ?? null, profile };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.profile.role !== "admin") redirect("/");
  return user;
}
