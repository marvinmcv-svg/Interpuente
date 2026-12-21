import { cn } from "@/lib/utils";

/** Placeholder wordmark. TODO(marvin): logo. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-black tracking-tight text-primary", className)}>
      <svg viewBox="0 0 32 32" aria-hidden className="size-8">
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path d="M6 22 H26" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M8 22 Q16 8 24 22" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M12 22 V17 M16 22 V14.5 M20 22 V17" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="text-2xl">InterPuente</span>
    </span>
  );
}
