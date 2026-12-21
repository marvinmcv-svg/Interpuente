import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { decksFor } from "@/lib/drills/guard";
import { LiveCaptions } from "./live-captions";

export async function generateMetadata() {
  const t = await getTranslations("captions");
  return { title: t("title") };
}

export default async function CaptionsPage() {
  const user = await requireUser();
  const decks = await decksFor(user.id, user.profile.role === "admin");
  return <LiveCaptions decks={decks} />;
}
