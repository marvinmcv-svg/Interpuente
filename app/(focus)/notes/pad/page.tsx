import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { FreePad } from "./free-pad";

export async function generateMetadata() {
  const t = await getTranslations("pad");
  return { title: t("title") };
}

export default async function PadPage({ searchParams }: { searchParams: Promise<{ mode?: string; tool?: string }> }) {
  await requireUser();
  const { mode, tool } = await searchParams;
  return <FreePad key={mode} exam={mode === "exam"} selectTool={tool === "select"} />;
}
