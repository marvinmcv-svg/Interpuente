"use client";

import { RotateCcw, TriangleAlert, WifiOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { startTransition, useEffect, useState } from "react";
import { FeedbackButton } from "@/components/feedback-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** What a learner sees when a screen fails: what happened, try again, go home, tell us. */
export function ErrorScreen({ error, reset, className }: { error: Error & { digest?: string }; reset: () => void; className?: string }) {
  const t = useTranslations("errors");
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    console.error(error);
    setOffline(!navigator.onLine);
  }, [error]);
  const Icon = offline ? WifiOff : TriangleAlert;
  return (
    <div role="alert" data-testid="error-screen" className={cn("mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-5 px-5 py-16 text-center", className)}>
      <Icon className="size-16 text-muted-foreground" aria-hidden />
      <h1 className="text-2xl font-black">{offline ? t("offlineTitle") : t("title")}</h1>
      <p className="font-semibold text-muted-foreground">{offline ? t("offlineBody") : t("body")}</p>
      <div className="flex w-full flex-col gap-3">
        <Button
          size="lg"
          onClick={() =>
            // Server errors need fresh data as well as a re-render.
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        >
          <RotateCcw aria-hidden /> {t("retry")}
        </Button>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
          {t("home")}
        </Link>
        {!offline && <FeedbackButton variant="full" />}
      </div>
      {error.digest && <p className="text-xs font-semibold text-muted-foreground">{t("code", { code: error.digest })}</p>}
    </div>
  );
}
