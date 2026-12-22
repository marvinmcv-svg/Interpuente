"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

export type TrendPoint = { id: string; at: string; score: number; passed: boolean };

const W = 320;
const H = 140;
const PAD = { top: 12, right: 8, bottom: 20, left: 28 };

/**
 * Score per mock over time: one bar per finished mock (one series, so no
 * legend), a dashed pass-mark line, a hover/focus tooltip, and the same data
 * as a table for screen readers.
 */
export function ScoreTrend({ points, pass, label, timeZone }: { points: TrendPoint[]; pass: number; label: string; timeZone: string }) {
  const t = useTranslations("exam.dashboard");
  const format = useFormatter();
  const [active, setActive] = useState<number | null>(null);
  const shown = points.slice(-10);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const y = (v: number) => PAD.top + plotH * (1 - v / 100);
  const slot = plotW / Math.max(shown.length, 1);
  const barW = Math.min(28, slot * 0.6);
  const date = (iso: string) => format.dateTime(new Date(iso), { month: "short", day: "numeric", timeZone });

  if (!shown.length) {
    return <p className="rounded-2xl bg-muted p-4 text-center text-sm font-semibold text-muted-foreground">{t("noMocks")}</p>;
  }

  const cur = active !== null ? shown[active] : null;
  return (
    <figure className="flex flex-col gap-2">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t("trendAria", { label, count: shown.length })} onMouseLeave={() => setActive(null)}>
          {[0, 50, 100].filter((v) => Math.abs(v - pass) > 8).map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(v) + 3} textAnchor="end" className="fill-muted-foreground text-[9px] font-bold">
                {v}
              </text>
            </g>
          ))}
          {shown.map((p, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const top = y(Math.max(p.score, 2));
            const h = y(0) - top;
            return (
              <g key={p.id}>
                {/* Hit target wider than the bar. */}
                <rect
                  x={PAD.left + slot * i}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  tabIndex={0}
                  aria-label={t("pointAria", { date: date(p.at), score: p.score })}
                  className="outline-none focus-visible:stroke-ring"
                />
                <path
                  d={`M${cx - barW / 2},${y(0)} v${-(h - 4)} q0,-4 4,-4 h${barW - 8} q4,0 4,4 v${h - 4} z`}
                  className={active === i ? "fill-secondary-shadow" : "fill-secondary"}
                  pointerEvents="none"
                />
                {i === shown.length - 1 && (
                  <text x={cx} y={top - 4} textAnchor="middle" className="fill-foreground text-[10px] font-black" pointerEvents="none">
                    {p.score}
                  </text>
                )}
              </g>
            );
          })}
          <line x1={PAD.left} x2={W - PAD.right} y1={y(pass)} y2={y(pass)} className="stroke-foreground" strokeWidth={1.5} strokeDasharray="4 3" />
          <text x={PAD.left - 6} y={y(pass) + 3} textAnchor="end" className="fill-foreground text-[9px] font-black">
            {pass}
          </text>
          <text x={PAD.left} y={H - 4} className="fill-muted-foreground text-[9px] font-bold">
            {date(shown[0]!.at)}
          </text>
          {shown.length > 1 && (
            <text x={W - PAD.right} y={H - 4} textAnchor="end" className="fill-muted-foreground text-[9px] font-bold">
              {date(shown[shown.length - 1]!.at)}
            </text>
          )}
        </svg>
        {cur && (
          <div
            role="status"
            className="pointer-events-none absolute -top-2 left-1/2 flex -translate-x-1/2 -translate-y-full items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-border bg-card px-3 py-1.5 text-sm font-bold shadow"
          >
            {cur.passed ? <CheckCircle2 className="size-4 text-primary" aria-hidden /> : <XCircle className="size-4 text-destructive" aria-hidden />}
            {date(cur.at)} · {cur.score}% · {cur.passed ? t("pass") : t("fail")}
          </div>
        )}
      </div>
      <figcaption className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
        <svg width="18" height="4" aria-hidden>
          <line x1="0" x2="18" y1="2" y2="2" className="stroke-foreground" strokeWidth={1.5} strokeDasharray="4 3" />
        </svg>
        {t("passLine", { pass })}
      </figcaption>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{t("date")}</th>
            <th scope="col">{t("score")}</th>
            <th scope="col">{t("result")}</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.id}>
              <td>{date(p.at)}</td>
              <td>{p.score}%</td>
              <td>{p.passed ? t("pass") : t("fail")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
