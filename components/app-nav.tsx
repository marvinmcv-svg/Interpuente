"use client";

import { BookOpen, Dumbbell, GraduationCap, Home, Layers, PenLine, Settings, Shield, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { BrandMark } from "@/components/brand";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", key: "learn", icon: Home },
  { href: "/practice", key: "practice", icon: Dumbbell },
  { href: "/notes", key: "notes", icon: PenLine },
  { href: "/review", key: "review", icon: Zap },
  { href: "/glossary", key: "glossary", icon: BookOpen },
] as const;

/** Desktop rail: everything. */
function useItems(isAdmin: boolean) {
  return [
    ...ITEMS,
    { href: "/exam", key: "exam", icon: GraduationCap } as const,
    { href: "/decks", key: "decks", icon: Layers } as const,
    ...(isAdmin ? [{ href: "/admin", key: "admin", icon: Shield } as const] : []),
    { href: "/settings", key: "settings", icon: Settings } as const,
  ];
}

/** Phone tab bar: six slots at most; NBCMI prep, decks and admin are linked from Home and Settings. */
function usePhoneItems() {
  return [...ITEMS, { href: "/settings", key: "settings", icon: Settings } as const];
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

/** Left rail on tablets/desktop. */
export function SideNav({ isAdmin }: { isAdmin: boolean }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const items = useItems(isAdmin);
  return (
    <nav
      aria-label={t("main")}
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-2 border-r-2 border-border px-4 py-6 md:flex"
    >
      <Link href="/" className="mb-6 px-3">
        <BrandMark />
      </Link>
      {items.map(({ href, key, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-12 items-center gap-4 rounded-2xl border-2 border-transparent px-3 text-sm font-extrabold uppercase tracking-wide text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40",
              active && "border-secondary/60 bg-secondary-soft text-secondary-shadow dark:text-secondary",
            )}
          >
            <Icon className="size-6" aria-hidden />
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar on phones: big targets, thumb-reachable. */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const items = usePhoneItems();
  return (
    <nav
      aria-label={t("main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-lg justify-around">
        {items.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex h-16 flex-col items-center justify-center gap-0.5 outline-none focus-visible:bg-muted"
              >
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl border-2 border-transparent text-muted-foreground",
                    active && "border-secondary/60 bg-secondary-soft text-secondary",
                  )}
                >
                  <Icon className="size-6" aria-hidden />
                </span>
                <span className={cn("text-[0.6rem] font-extrabold uppercase", active ? "text-secondary" : "text-muted-foreground")}>
                  {t(key)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
