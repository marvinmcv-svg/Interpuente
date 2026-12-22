import { and, asc, desc, eq, gte, sum } from "drizzle-orm";
import { ClipboardCheck, Gauge, MessageSquarePlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { cancelInvite, setContentStatus, setUserRole } from "@/app/actions/admin";
import { setFeedbackResolved } from "@/app/actions/feedback";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { withUser } from "@/db";
import { aiUsage, examItems, feedback, profiles, scenarios, terms } from "@/db/schema";
import { monthlyCapUsd, startOfMonthUtc } from "@/lib/ai/usage";
import { requireAdmin } from "@/lib/auth";
import { isPendingInvite } from "@/lib/invites";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";
import { GenerateForm, ImportForm, InviteForm, ResendInvite } from "./forms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("title") };
}

const TABS = ["review", "import", "generate", "users", "feedback", "spend"] as const;
type Tab = (typeof TABS)[number];

async function ReviewButtons({ kind, id }: { kind: string; id: string }) {
  const t = await getTranslations("admin");
  return (
      <div className="flex gap-2">
        {(["published", "rejected"] as const).map((status) => (
          <form key={status} action={setContentStatus}>
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={status} />
            <Button type="submit" size="sm" variant={status === "published" ? "default" : "outline"}>
              {status === "published" ? t("publish") : t("reject")}
            </Button>
          </form>
        ))}
      </div>
  );
}

async function ReviewTab({ adminId }: { adminId: string }) {
  const t = await getTranslations("admin");
  const data = await withUser(adminId, async (tx) => ({
    terms: await tx.select().from(terms).where(eq(terms.status, "draft")).orderBy(desc(terms.createdAt)).limit(100),
    scenarios: await tx.select().from(scenarios).where(eq(scenarios.status, "draft")).orderBy(desc(scenarios.createdAt)).limit(50),
    exam: await tx.select().from(examItems).where(eq(examItems.status, "draft")).orderBy(desc(examItems.createdAt)).limit(100),
  }));
  const empty = !data.terms.length && !data.scenarios.length && !data.exam.length;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-black">{t("reviewTitle")}</h2>
      {empty && <EmptyState icon={ClipboardCheck} title={t("reviewEmpty")} />}
      {data.terms.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label={t("kind.terms")}>
          {data.terms.map((x) => {
            return (
              <li key={x.id} className="tile flex flex-col gap-2 p-4" data-testid="draft-term">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{t("kind.terms")}</Badge>
                  <span className="font-black">{x.english}</span>→<span className="font-bold text-secondary">{x.spanish}</span>
                </div>
                {x.definition && <p className="text-sm text-muted-foreground">{x.definition}</p>}
                {x.exampleEn && <p className="text-sm">“{x.exampleEn}” / “{x.exampleEs}”</p>}
                <ReviewButtons kind="terms" id={x.id} />
              </li>
            );
          })}
        </ul>
      )}
      {data.scenarios.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label={t("kind.scenarios")}>
          {data.scenarios.map((x) => {
            return (
              <li key={x.id} className="tile flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{t("kind.scenarios")}</Badge>
                  <span className="font-black">{x.title}</span>
                  <Badge variant="secondary">{x.type}</Badge>
                </div>
                <ol className="list-decimal pl-5 text-sm">
                  {x.lines.slice(0, 6).map((l, i) => (
                    <li key={i}>
                      <b>{l.speaker}:</b> {l.text} <span className="text-secondary">→ {l.reference_translation}</span>
                    </li>
                  ))}
                </ol>
                <ReviewButtons kind="scenarios" id={x.id} />
              </li>
            );
          })}
        </ul>
      )}
      {data.exam.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label={t("kind.exam_items")}>
          {data.exam.map((x) => {
            return (
              <li key={x.id} className="tile flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{t("kind.exam_items")}</Badge>
                  <Badge variant="secondary">{x.domain}</Badge>
                </div>
                <p className="font-bold">{x.question}</p>
                <ol className="list-[upper-alpha] pl-5 text-sm">
                  {x.options.map((o, i) => (
                    <li key={i} className={cn(i === x.answerIndex && "font-black text-primary")}>
                      {o}
                    </li>
                  ))}
                </ol>
                <ReviewButtons kind="exam_items" id={x.id} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

async function UsersTab({ adminId }: { adminId: string }) {
  const t = await getTranslations("admin");
  const format = await getFormatter();
  const rows = await withUser(adminId, (tx) => tx.select().from(profiles).orderBy(profiles.createdAt));
  const { data, error } = await createSupabaseAdminClient().auth.admin.listUsers({ perPage: 1000 });
  const accounts = new Map((data?.users ?? []).map((u) => [u.id, u]));
  const pending = (data?.users ?? []).filter(isPendingInvite);
  const members = rows.filter((p) => !pending.some((u) => u.id === p.id));
  const date = (d: string) => format.dateTime(new Date(d), { dateStyle: "medium" });
  return (
    <section className="flex flex-col gap-5">
      <div className="tile flex flex-col gap-3 p-5">
        <h2 className="text-xl font-black">{t("inviteTitle")}</h2>
        <p className="text-sm font-semibold text-muted-foreground">{t("inviteHelp")}</p>
        <InviteForm />
      </div>
      {error && (
        <p role="alert" className="tile p-4 font-bold text-destructive">
          {t("accountsError")}
        </p>
      )}
      {pending.length > 0 && (
        <>
          <h2 className="text-xl font-black">{t("pendingTitle", { count: pending.length })}</h2>
          <ul className="flex flex-col gap-2">
            {pending.map((u) => (
              <li key={u.id} className="tile flex flex-wrap items-center justify-between gap-3 p-3" data-testid="pending-invite">
                <div className="min-w-0">
                  <p className="truncate font-black">{u.email}</p>
                  <p className="text-sm text-muted-foreground">{u.invited_at && t("invitedOn", { date: date(u.invited_at) })}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ResendInvite email={u.email ?? ""} />
                  <form action={cancelInvite}>
                    <input type="hidden" name="id" value={u.id} />
                    <Button type="submit" size="sm" variant="outline" aria-label={t("cancelInviteLabel", { email: u.email ?? "" })}>
                      {t("cancelInvite")}
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 className="text-xl font-black">{t("usersTitle")}</h2>
      <ul className="flex flex-col gap-2">
        {members.map((p) => {
          const account = accounts.get(p.id);
          return (
            <li key={p.id} className="tile flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="truncate font-black">{p.name}</p>
                <p className="truncate text-sm text-muted-foreground">{account?.email}</p>
                <p className="text-sm text-muted-foreground">
                  {account?.last_sign_in_at ? t("lastSignIn", { date: date(account.last_sign_in_at) }) : t("neverSignedIn")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={p.role === "admin" ? "default" : "outline"}>{p.role}</Badge>
                {p.id !== adminId && (
                  <form action={setUserRole}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="role" value={p.role === "admin" ? "learner" : "admin"} />
                    <Button type="submit" size="sm" variant="outline">
                      {p.role === "admin" ? t("makeLearner") : t("makeAdmin")}
                    </Button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function FeedbackTab({ adminId }: { adminId: string }) {
  const t = await getTranslations("admin");
  const tf = await getTranslations("feedback");
  const format = await getFormatter();
  const rows = await withUser(adminId, (tx) =>
    tx
      .select({ item: feedback, name: profiles.name })
      .from(feedback)
      .innerJoin(profiles, eq(profiles.id, feedback.userId))
      .orderBy(asc(feedback.resolved), desc(feedback.createdAt))
      .limit(200),
  );
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-black">{t("feedbackTitle")}</h2>
      {rows.length === 0 && <EmptyState icon={MessageSquarePlus} title={t("feedbackEmpty")} body={t("feedbackEmptyBody")} />}
      <ul className="flex flex-col gap-3">
        {rows.map(({ item, name }) => (
          <li key={item.id} className={cn("tile flex flex-col gap-2 p-4", item.resolved && "bg-muted")} data-testid="feedback-item">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant={item.resolved ? "outline" : "secondary"}>{tf(`kinds.${item.kind}`)}</Badge>
              <span className="font-black">{name}</span>
              <span className="text-muted-foreground">{format.dateTime(item.createdAt, { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            <p className="whitespace-pre-wrap break-words font-semibold">{item.message}</p>
            <p className="break-all text-xs text-muted-foreground">
              {item.page}
              {item.userAgent && ` · ${item.userAgent}`}
            </p>
            <form action={setFeedbackResolved}>
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="resolved" value={String(!item.resolved)} />
              <Button type="submit" size="sm" variant="outline">
                {item.resolved ? t("feedbackReopen") : t("feedbackResolve")}
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function SpendTab({ adminId }: { adminId: string }) {
  const t = await getTranslations("admin");
  const cap = monthlyCapUsd();
  const rows = await withUser(adminId, (tx) =>
    tx
      .select({ userId: aiUsage.userId, name: profiles.name, total: sum(aiUsage.costUsd) })
      .from(aiUsage)
      .innerJoin(profiles, eq(profiles.id, aiUsage.userId))
      .where(and(gte(aiUsage.createdAt, startOfMonthUtc())))
      .groupBy(aiUsage.userId, profiles.name),
  );
  const usd = (n: number) => `$${n.toFixed(2)}`;
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-black">{t("spendTitle")}</h2>
      <p className="font-bold text-muted-foreground">{cap === null ? t("capUnset") : t("cap", { cap: usd(cap) })}</p>
      {rows.length === 0 ? (
        <EmptyState icon={Gauge} title={t("noSpend")} />
      ) : (
        <table className="tile w-full overflow-hidden text-left">
          <thead className="bg-muted text-xs uppercase">
            <tr>
              <th className="p-3">{t("user")}</th>
              <th className="p-3 text-right">{t("spent")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const total = Number(r.total ?? 0);
              return (
                <tr key={r.userId} className="border-t-2 border-border">
                  <td className="p-3 font-bold">{r.name}</td>
                  <td className={cn("p-3 text-right font-black", cap !== null && total >= cap && "text-destructive")}>{usd(total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const admin = await requireAdmin();
  const t = await getTranslations("admin");
  const { tab: raw } = await searchParams;
  const tab: Tab = TABS.includes(raw as Tab) ? (raw as Tab) : "review";
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-black">{t("title")}</h1>
      <nav aria-label={t("title")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {TABS.map((id) => (
          <Link
            key={id}
            href={`/admin?tab=${id}`}
            aria-current={tab === id ? "page" : undefined}
            className={cn(
              "press flex h-10 shrink-0 items-center rounded-xl border-2 border-border bg-card px-4 text-xs font-extrabold uppercase tracking-wide [--press-shadow:var(--border)]",
              tab === id && "border-secondary bg-secondary-soft text-secondary-shadow [--press-shadow:var(--secondary)] dark:text-secondary",
            )}
          >
            {t(`tabs.${id}`)}
          </Link>
        ))}
      </nav>
      {tab === "review" && <ReviewTab adminId={admin.id} />}
      {tab === "import" && (
        <section className="tile p-5">
          <h2 className="mb-3 text-xl font-black">{t("importTitle")}</h2>
          <ImportForm />
        </section>
      )}
      {tab === "generate" && (
        <section className="tile p-5">
          <h2 className="mb-3 text-xl font-black">{t("generateTitle")}</h2>
          <GenerateForm />
        </section>
      )}
      {tab === "users" && <UsersTab adminId={admin.id} />}
      {tab === "feedback" && <FeedbackTab adminId={admin.id} />}
      {tab === "spend" && <SpendTab adminId={admin.id} />}
    </div>
  );
}
