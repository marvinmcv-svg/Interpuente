import { getTranslations } from "next-intl/server";
import { BottomNav, SideNav } from "@/components/app-nav";
import { StatsBar } from "@/components/stats-bar";
import { TimeZoneSync } from "@/components/time-zone-sync";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { countDue } from "@/lib/flashcards";
import { streakDays, totalXp } from "@/lib/progress";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { due, streak, xp } = await withUser(user.id, async (tx) => ({
    due: await countDue(tx, user.id),
    streak: await streakDays(tx, user.id, user.profile.timeZone),
    xp: await totalXp(tx, user.id),
  }));
  const t = await getTranslations("app");
  const isAdmin = user.profile.role === "admin";
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-card focus:p-3 focus:font-bold"
      >
        {t("skipToContent")}
      </a>
      <TimeZoneSync current={user.profile.timeZone} />
      <SideNav isAdmin={isAdmin} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b-2 border-border bg-background/95 px-4 py-3 backdrop-blur md:border-b-0 md:px-8 md:pt-6">
          <div className="mx-auto max-w-3xl">
            <StatsBar
              level={user.profile.currentLevel}
              due={due}
              streak={streak.days}
              practisedToday={streak.today}
              xp={xp}
            />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 md:px-8 md:pb-12">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
