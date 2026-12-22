import type { EmailOtpType } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { withUser } from "@/db";
import { profiles } from "@/db/schema";
import { LOCALE_COOKIE } from "@/i18n/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["email", "magiclink", "invite", "signup", "recovery", "email_change"];

function safeNext(value: string | null): string {
  // Only same-site relative paths; never protocol-relative or absolute URLs.
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

/** Magic-link landing: verifies the token hash, sets the session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"));

  const fail = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?error=link";
    return NextResponse.redirect(url);
  };

  if (!tokenHash || !type || !OTP_TYPES.includes(type)) return fail();

  // Invitations are accepted with a button press on their own page.
  if (type === "invite") {
    const url = request.nextUrl.clone();
    url.pathname = "/invite";
    url.search = `?token_hash=${encodeURIComponent(tokenHash)}`;
    return NextResponse.redirect(url);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error || !data.user) return fail();

  const url = request.nextUrl.clone();
  url.pathname = next;
  url.search = "";
  const response = NextResponse.redirect(url);

  // Carry the user's saved UI language into the locale cookie.
  const userId = data.user.id;
  const [profile] = await withUser(userId, (tx) =>
    tx.select({ ui: profiles.uiLanguage }).from(profiles).where(eq(profiles.id, userId)),
  );
  if (profile) {
    response.cookies.set(LOCALE_COOKIE, profile.ui, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return response;
}
