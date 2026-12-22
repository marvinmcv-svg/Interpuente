"use client";

import { Check, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { addTermToDeck } from "@/app/actions/decks";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DeckOption = { id: string; name: string; isPersonal: boolean };

/**
 * Reusable "Add to deck" control. One tap adds to the personal deck when it is
 * the only writable deck; otherwise a small menu lets the user choose.
 */
export function AddToDeck({
  termId,
  termLabel,
  decks,
  size = "sm",
  onAdded,
}: {
  termId: string;
  termLabel: string;
  decks: DeckOption[];
  size?: "sm" | "default";
  /** Called after the term is in a deck (added now or already there). */
  onAdded?: () => void;
}) {
  const t = useTranslations("addToDeck");
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [done, setDone] = useState(false);
  const menuId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const label = (d: DeckOption) => (d.isPersonal ? t("personal") : d.name);

  const add = (deck: DeckOption) =>
    start(async () => {
      const res = await addTermToDeck({ termId, deckId: deck.id }).catch(() => ({ ok: false as const }));
      setOpen(false);
      if (!res.ok) {
        setMessage({ kind: "error", text: t("error") });
        return;
      }
      setDone(true);
      onAdded?.();
      setMessage({
        kind: "ok",
        text: res.status === "added" ? t("success", { deck: label(deck) }) : t("already", { deck: label(deck) }),
      });
    });

  return (
    <div ref={ref} className="relative inline-flex flex-col items-end gap-1">
      <Button
        variant={done ? "default" : "outline"}
        size={size}
        disabled={pending || decks.length === 0}
        aria-haspopup={decks.length > 1 ? "menu" : undefined}
        aria-expanded={decks.length > 1 ? open : undefined}
        aria-controls={decks.length > 1 ? menuId : undefined}
        onClick={() => (decks.length === 1 ? add(decks[0]!) : setOpen((o) => !o))}
      >
        {done ? <Check aria-hidden /> : <Plus aria-hidden />}
        {done ? t("added") : t("button")}
      </Button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t("choose", { term: termLabel })}
          className="tile absolute right-0 top-full z-20 mt-2 flex w-64 flex-col gap-1 p-2 shadow-lg"
        >
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">
              {t("choose", { term: termLabel })}
            </p>
            <button
              type="button"
              aria-label={t("close")}
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          {decks.map((d) => (
            <button
              key={d.id}
              type="button"
              role="menuitem"
              onClick={() => add(d)}
              className="flex min-h-11 items-center rounded-xl px-3 text-left font-bold hover:bg-secondary-soft focus-visible:bg-secondary-soft focus-visible:outline-none"
            >
              {label(d)}
            </button>
          ))}
        </div>
      )}
      <p
        role="status"
        aria-live="polite"
        className={cn("text-xs font-bold", message?.kind === "error" ? "text-destructive" : "text-primary")}
      >
        {message?.text}
      </p>
    </div>
  );
}
