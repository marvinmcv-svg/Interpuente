import { AiLimitBanner } from "@/components/ai-limit-banner";
import { aiQuota } from "@/lib/ai/usage";
import { requireUser } from "@/lib/auth";

/** Distraction-free layout for lessons and review sessions (no navigation). */
export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const quota = await aiQuota(user.id);
  return (
    <div className="flex min-h-dvh flex-col">
      <AiLimitBanner quota={quota} />
      {children}
    </div>
  );
}
