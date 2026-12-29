"use client";

import { Button } from "@/components/ui/Button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5">
      <h1 className="text-3xl">This page failed to load</h1>
      <p className="text-muted">
        Try again. If it keeps happening, mention reference {error.digest ?? "unknown"} when you report it.
      </p>
      <Button onClick={reset} className="w-fit">
        Try again
      </Button>
    </main>
  );
}
