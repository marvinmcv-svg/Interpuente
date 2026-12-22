import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** "Nothing here yet" panel: what belongs here and, where there is one, the next step. */
export function EmptyState({
  icon: Icon,
  title,
  body,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  /** Usually one link or button. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("tile flex flex-col items-center gap-3 p-6 text-center", className)} data-testid="empty-state">
      <Icon className="size-12 text-muted-foreground" aria-hidden />
      <p className="text-lg font-black">{title}</p>
      {body && <p className="max-w-md font-semibold text-muted-foreground">{body}</p>}
      {children}
    </div>
  );
}
