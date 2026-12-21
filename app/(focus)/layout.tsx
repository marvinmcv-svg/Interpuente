import { requireUser } from "@/lib/auth";

/** Distraction-free layout for lessons and review sessions (no navigation). */
export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <div className="flex min-h-dvh flex-col">{children}</div>;
}
