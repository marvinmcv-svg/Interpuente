"use client";

import { CheckCircle2, Loader2, MessageSquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { sendFeedback } from "@/app/actions/feedback";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const KINDS = ["bug", "idea", "content", "other"] as const;
type Kind = (typeof KINDS)[number];

/**
 * In-app feedback for the colleague beta: a small button that opens a dialog.
 * The current screen's path is sent along; nothing else is collected.
 */
export function FeedbackButton({
  defaultKind = "bug",
  variant = "icon",
  className,
}: {
  defaultKind?: Kind;
  variant?: "icon" | "full";
  className?: string;
}) {
  const t = useTranslations("feedback");
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>(defaultKind);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "too_many">("idle");

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const openDialog = () => {
    setState("idle");
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    try {
      const res = await sendFeedback({ kind, message, page: pathname });
      if (res.ok) {
        setMessage("");
        setState("sent");
      } else {
        setState(res.error === "too_many" ? "too_many" : "failed");
      }
    } catch {
      setState("failed");
    }
  };

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={openDialog}
          aria-label={t("open")}
          title={t("open")}
          data-testid="feedback-open"
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40",
            className,
          )}
        >
          <MessageSquarePlus className="size-6" aria-hidden />
        </button>
      ) : (
        <Button type="button" variant="outline" onClick={openDialog} className={className} data-testid="feedback-open">
          <MessageSquarePlus className="size-4" aria-hidden /> {t("open")}
        </Button>
      )}
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-labelledby="feedback-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border-2 border-border bg-card p-0 text-card-foreground backdrop:bg-black/50"
        data-testid="feedback-dialog"
      >
        {open && (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="feedback-title" className="text-xl font-black">{t("title")}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("close")}
                className="flex size-11 items-center justify-center rounded-xl text-muted-foreground outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
              >
                <X className="size-6" aria-hidden />
              </button>
            </div>
            {state === "sent" ? (
              <div role="status" className="flex flex-col items-center gap-4 py-6 text-center" data-testid="feedback-sent">
                <CheckCircle2 className="size-14 text-primary" aria-hidden />
                <p className="text-lg font-black">{t("thanks")}</p>
                <Button size="lg" className="w-full" onClick={() => setOpen(false)}>
                  {t("done")}
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-4">
                <fieldset>
                  <legend className="mb-2 text-sm font-black">{t("kindLabel")}</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {KINDS.map((k) => (
                      <label
                        key={k}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border-2 border-border px-3 text-center text-sm font-extrabold has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/40",
                          kind === k && "border-secondary bg-secondary-soft text-secondary-shadow dark:text-secondary",
                        )}
                      >
                        <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                        {t(`kinds.${k}`)}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="feedback-message">{t("messageLabel")}</Label>
                  <Textarea
                    id="feedback-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    className="font-sans"
                    maxLength={4000}
                    required
                    placeholder={t("placeholder")}
                  />
                  <p className="text-xs font-semibold text-muted-foreground">{t("privacy")}</p>
                </div>
                {(state === "failed" || state === "too_many") && (
                  <p role="alert" className="font-bold text-destructive">
                    {t(state === "too_many" ? "tooMany" : "failed")}
                  </p>
                )}
                <Button type="submit" size="lg" className="w-full" disabled={state === "sending" || !message.trim()} data-testid="feedback-send">
                  {state === "sending" && <Loader2 className="size-5 animate-spin" aria-hidden />}
                  {t("send")}
                </Button>
              </form>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
