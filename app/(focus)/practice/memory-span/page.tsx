import { getTranslations } from "next-intl/server";
import { MEMORY_SPAN } from "@/content/drills";
import { decksFor, requireDrill } from "@/lib/drills/guard";
import { MemorySpan } from "./memory-span";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("memory-span") };
}

export default async function MemorySpanPage() {
  const user = await requireDrill("memory-span");
  const decks = await decksFor(user.id, user.profile.role === "admin");
  // Segments get longer each round. References stay on the server.
  const segments = MEMORY_SPAN.map(({ id, language, text }) => ({ id, language, text }));
  return <MemorySpan segments={segments} decks={decks} />;
}
