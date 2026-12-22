"use client";

import { BookOpen, ChevronDown, Search, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AddToDeck, type DeckOption } from "@/components/add-to-deck";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TermVariants } from "@/db/schema";
import { normalize } from "@/lib/search";
import { cn } from "@/lib/utils";

type Term = {
  id: string;
  english: string;
  spanish: string;
  variants: TermVariants;
  definition: string | null;
  exampleEn: string | null;
  exampleEs: string | null;
  bodySystem: string | null;
  specialty: string | null;
  level: number;
  isFalseCognate: boolean;
  isAbbreviation: boolean;
};

type Filter = "all" | "false_cognates" | "abbreviations";

function haystack(term: Term): string {
  const v = term.variants ?? {};
  return normalize(
    [
      term.english,
      term.spanish,
      ...(v.en ?? []),
      ...(v.es ?? []),
      ...Object.values(v.regional ?? {}),
      v.expansion_en ?? "",
      v.expansion_es ?? "",
    ].join(" | "),
  );
}

export function GlossaryBrowser({ decks }: { decks: DeckOption[] }) {
  const t = useTranslations("glossary");
  const tr = useTranslations("regions");
  const [terms, setTerms] = useState<Term[] | null>(null);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [system, setSystem] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      const res = await fetch("/api/glossary", { credentials: "same-origin" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { items: Term[] };
      setTerms(data.items);
    } catch {
      setError(true);
    }
    setOffline(!navigator.onLine);
  }, []);

  useEffect(() => {
    void load();
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [load]);

  const indexed = useMemo(() => (terms ?? []).map((term) => ({ term, hay: haystack(term) })), [terms]);
  const systems = useMemo(
    () => [...new Set((terms ?? []).map((x) => x.bodySystem).filter(Boolean) as string[])].sort(),
    [terms],
  );

  const q = normalize(query);
  const results = indexed
    .filter(({ term, hay }) => {
      if (filter === "false_cognates" && !term.isFalseCognate) return false;
      if (filter === "abbreviations" && !term.isAbbreviation) return false;
      if (system && term.bodySystem !== system) return false;
      return !q || hay.includes(q);
    })
    .map((x) => x.term);

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: t("filterAll") },
    { id: "false_cognates", label: t("filterFalseCognates") },
    { id: "abbreviations", label: t("filterAbbreviations") },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="glossary-search" className="sr-only">
          {t("searchLabel")}
        </label>
        <Input
          id="glossary-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="pl-12"
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "press h-10 rounded-xl border-2 border-border bg-card px-4 text-xs font-extrabold uppercase tracking-wide [--press-shadow:var(--border)]",
              filter === f.id && "border-secondary bg-secondary-soft text-secondary-shadow [--press-shadow:var(--secondary)] dark:text-secondary",
            )}
          >
            {f.label}
          </button>
        ))}
        <label htmlFor="system" className="sr-only">
          {t("bodySystem")}
        </label>
        <select
          id="system"
          value={system}
          onChange={(e) => setSystem(e.target.value)}
          className="h-10 rounded-xl border-2 border-border bg-card px-3 text-sm font-bold capitalize"
        >
          <option value="">{t("allSystems")}</option>
          {systems.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {offline && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-secondary-soft p-3 text-sm font-bold text-secondary-shadow dark:text-secondary">
          <WifiOff className="size-5" aria-hidden /> {t("offline")}
        </p>
      )}

      {terms === null && !error && <p className="py-8 text-center font-bold text-muted-foreground">{t("loading")}</p>}
      {error && terms === null && (
        <div role="alert" className="tile flex flex-col items-center gap-3 p-6 text-center">
          <p className="font-bold">{t("loadError")}</p>
          <Button variant="secondary" onClick={() => void load()}>
            {t("retry")}
          </Button>
        </div>
      )}

      {terms !== null && (
        <>
          {terms.length === 0 && <EmptyState icon={BookOpen} title={t("emptyTitle")} body={t("emptyBody")} />}
          <p className="text-sm font-bold text-muted-foreground" aria-live="polite">
            {results.length === 0 && q ? t("noResults", { query }) : t("results", { count: results.length })}
          </p>
          {terms.length > 0 && results.length === 0 && (
            <Button
              variant="outline"
              className="self-start"
              onClick={() => {
                setQuery("");
                setFilter("all");
                setSystem("");
              }}
            >
              {t("clearFilters")}
            </Button>
          )}
          <ul className="flex flex-col gap-3" data-testid="glossary-results">
            {results.map((term) => {
              const expanded = open === term.id;
              const regional = Object.entries(term.variants?.regional ?? {}).filter(([, v]) => v);
              return (
                <li key={term.id} className="tile p-4" data-testid="glossary-term">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-lg font-black leading-tight" lang="en">
                        {term.english}
                      </p>
                      <p className="text-lg font-bold leading-tight text-secondary" lang="es">
                        {term.spanish}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {term.isFalseCognate && <Badge variant="warning">{t("falseCognate")}</Badge>}
                        {term.isAbbreviation && <Badge variant="secondary">{t("abbreviation")}</Badge>}
                        {term.bodySystem && <Badge variant="outline">{term.bodySystem}</Badge>}
                      </div>
                    </div>
                    <AddToDeck termId={term.id} termLabel={term.english} decks={decks} />
                  </div>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`term-${term.id}`}
                    onClick={() => setOpen(expanded ? null : term.id)}
                    className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-extrabold uppercase tracking-wide text-secondary"
                  >
                    {expanded ? t("showLess") : t("showMore")}
                    <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} aria-hidden />
                  </button>
                  {expanded && (
                    <dl id={`term-${term.id}`} className="mt-1 grid gap-3 border-t-2 border-border pt-3 text-sm">
                      {term.isAbbreviation && term.variants?.expansion_en && (
                        <div>
                          <dt className="font-black uppercase text-muted-foreground">{t("expansion")}</dt>
                          <dd>
                            <span lang="en">{term.variants.expansion_en}</span>
                            {term.variants.expansion_es && (
                              <>
                                {" · "}
                                <span lang="es">{term.variants.expansion_es}</span>
                              </>
                            )}
                          </dd>
                        </div>
                      )}
                      {term.definition && (
                        <div>
                          <dt className="font-black uppercase text-muted-foreground">{t("definition")}</dt>
                          <dd lang="en">{term.definition}</dd>
                        </div>
                      )}
                      {(term.exampleEn || term.exampleEs) && (
                        <div>
                          <dt className="font-black uppercase text-muted-foreground">{t("examples")}</dt>
                          <dd className="flex flex-col gap-1">
                            {term.exampleEn && <span lang="en">“{term.exampleEn}”</span>}
                            {term.exampleEs && <span lang="es" className="text-secondary">“{term.exampleEs}”</span>}
                          </dd>
                        </div>
                      )}
                      {regional.length > 0 && (
                        <div>
                          <dt className="font-black uppercase text-muted-foreground">{t("regional")}</dt>
                          <dd>
                            <ul className="flex flex-wrap gap-2">
                              {regional.map(([region, word]) => (
                                <li key={region} className="rounded-lg bg-muted px-2 py-1">
                                  <span className="font-bold">{tr(region as "mexican")}:</span> <span lang="es">{word}</span>
                                </li>
                              ))}
                            </ul>
                          </dd>
                        </div>
                      )}
                    </dl>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
