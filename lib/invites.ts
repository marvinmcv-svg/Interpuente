import "server-only";
import type { User } from "@supabase/supabase-js";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type InviteErrorCode = "invalid_email" | "already_member" | "too_soon" | "failed";

/** Invited, but hasn't accepted yet. */
export function isPendingInvite(user: Pick<User, "invited_at" | "email_confirmed_at">): boolean {
  return !!user.invited_at && !user.email_confirmed_at;
}

/** Sends (or re-sends) an invitation email. Callers must have checked that this is allowed. */
export async function sendInvite(email: string, origin: string): Promise<InviteErrorCode | null> {
  const { error } = await createSupabaseAdminClient().auth.admin.inviteUserByEmail(email, {
    redirectTo: `${origin}/invite`,
  });
  if (!error) return null;
  if (error.code === "email_exists") return "already_member";
  if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") return "too_soon";
  console.error("invitation not sent:", error.status, error.code);
  return "failed";
}

/**
 * Has this address been invited without accepting yet? Runs as the server
 * (not as a user), because the person asking is signed out.
 */
export async function hasPendingInvite(email: string): Promise<boolean> {
  const rows = await getDb().execute(sql`
    select 1 from auth.users
    where lower(email) = ${email} and invited_at is not null and email_confirmed_at is null
    limit 1`);
  return rows.length > 0;
}
