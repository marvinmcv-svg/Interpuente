"use client";

import { ErrorScreen } from "@/components/error-screen";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <ErrorScreen error={error} reset={reset} />
    </div>
  );
}
