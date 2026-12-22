"use client";

import { useEffect } from "react";
import "./globals.css";

/** Last resort: the root layout itself failed, so there are no translations. Both languages are shown. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <title>InterPuente</title>
        <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
          <h1 className="text-2xl font-black">Something went wrong.</h1>
          <p lang="es" className="text-xl font-bold">
            Algo salió mal.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="press h-14 w-full rounded-2xl bg-primary px-7 font-extrabold text-primary-foreground [--press-shadow:var(--primary-shadow)]"
          >
            Try again / <span lang="es">Reintentar</span>
          </button>
          {error.digest && <p className="text-xs text-muted-foreground">{error.digest}</p>}
        </main>
      </body>
    </html>
  );
}
