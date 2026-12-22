"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import {
  generateDrafts,
  importBatch,
  inviteUser,
  type GenerateState,
  type ImportState,
  type InviteState,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";

const selectClass = "h-12 rounded-2xl border-2 border-input bg-muted px-3 font-bold";

export function ImportForm() {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<ImportState, FormData>(importBatch, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-muted-foreground">{t("importHelp")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="kind">{t("importKind")}</Label>
          <select id="kind" name="kind" className={selectClass} defaultValue="terms">
            <option value="terms">{t("kind.terms")}</option>
            <option value="scenarios">{t("kind.scenarios")}</option>
            <option value="exam_items">{t("kind.exam_items")}</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="format">{t("importFormat")}</Label>
          <select id="format" name="format" className={selectClass} defaultValue="csv">
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="file">{t("importFile")}</Label>
        <input id="file" name="file" type="file" accept=".csv,.json,text/csv,application/json" className="text-sm font-semibold" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="text">{t("importText")}</Label>
        <Textarea id="text" name="text" rows={8} spellCheck={false} />
      </div>
      <Button type="submit" disabled={pending}>
        {t("importSubmit")}
      </Button>
      {state.status === "done" && (
        <div role="status" className="flex flex-col gap-2">
          <p className="font-black text-primary">{t("importResult", { count: state.imported })}</p>
          {state.errors.length > 0 && (
            <div className="rounded-2xl bg-destructive-soft p-3 text-sm">
              <p className="font-black text-destructive">{t("importErrors")}</p>
              <ul className="mt-1 list-disc pl-5">
                {state.errors.slice(0, 20).map((e) => (
                  <li key={e.row}>
                    #{e.row}: {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </form>
  );
}

export function GenerateForm() {
  const t = useTranslations();
  const [state, action, pending] = useActionState<GenerateState, FormData>(generateDrafts, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-muted-foreground">{t("admin.generateHelp")}</p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="topic">{t("admin.topic")}</Label>
        <Input id="topic" name="topic" required minLength={2} maxLength={200} placeholder={t("admin.topicPlaceholder")} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="count">{t("admin.count")}</Label>
          <Input id="count" name="count" type="number" min={1} max={20} defaultValue={5} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="level">{t("admin.level")}</Label>
          <select id="level" name="level" className={selectClass} defaultValue="2">
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Button type="submit" disabled={pending}>
        {t("admin.generateSubmit")}
      </Button>
      <p role="status" className="font-black">
        {state.status === "done" && <span className="text-primary">{t("admin.generated", { count: state.created })}</span>}
        {state.status === "error" && (
          <span className="text-destructive">
            {state.code === "cap" ? t("ai.capReached") : state.code === "not_configured" ? t("ai.notConfigured") : t("ai.failed")}
          </span>
        )}
      </p>
    </form>
  );
}

export function InviteForm() {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteUser, { status: "idle" });
  return (
    <form action={action} className="flex flex-col gap-2">
      <Label htmlFor="invite-email">{t("inviteEmail")}</Label>
      <div className="flex gap-2">
        <Input id="invite-email" name="email" type="email" required autoComplete="off" />
        <Button type="submit" variant="secondary" disabled={pending}>
          {t("inviteSubmit")}
        </Button>
      </div>
      <p role="status" className="text-sm font-bold">
        {state.status === "sent" && <span className="text-primary">{t("invited", { email: state.email })}</span>}
        {state.status === "error" && <span className="text-destructive">{t(`inviteErrors.${state.code}`)}</span>}
      </p>
    </form>
  );
}

/** Re-sends an invitation that hasn't been accepted (the previous link stops working). */
export function ResendInvite({ email }: { email: string }) {
  const t = useTranslations("admin");
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteUser, { status: "idle" });
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="email" value={email} />
      <span role="status" className={cn("text-xs font-bold", state.status === "error" ? "text-destructive" : "text-primary")}>
        {state.status === "sent" && t("resent")}
        {state.status === "error" && t(`inviteErrors.${state.code}`)}
      </span>
      <Button type="submit" size="sm" variant="secondary" disabled={pending} aria-label={t("resendLabel", { email })}>
        {t("resend")}
      </Button>
    </form>
  );
}
