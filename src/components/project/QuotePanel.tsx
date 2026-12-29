"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, inputClass } from "@/components/ui/Field";
import { inr } from "@/lib/format";

export interface QuoteView {
  id: string;
  status: "open" | "quoted" | "accepted" | "closed";
  createdAt: string;
  contactPhone: string;
  responses: { id: string; priceInr: number; timelineDays: number; message: string; installerName: string }[];
}

const STATUS = {
  open: "Waiting for installers",
  quoted: "Quotes received",
  accepted: "Quote accepted",
  closed: "Cancelled",
} as const;

export function QuotePanel({ projectId, requests, hasPlants }: { projectId: string; requests: QuoteView[]; hasPlants: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = requests.find((r) => r.status !== "closed");

  async function call(url: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    setBusy(false);
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { error?: string; details?: Record<string, string[]> };
      setError(Object.values(d.details ?? {})[0]?.[0] ?? d.error ?? "Something went wrong");
      return false;
    }
    router.refresh();
    return true;
  }

  return (
    <section aria-labelledby="quotes" className="no-print flex flex-col gap-4">
      <h2 id="quotes" className="text-xl">
        Get it installed
      </h2>

      {!active ? (
        <form
          className="flex max-w-xl flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void call(`/api/projects/${projectId}/quotes`, { contactPhone: f.get("phone"), note: f.get("note") });
          }}
        >
          <p className="text-muted">
            Installers on HeatWise see this plan, its size and city. Your phone number is shared only with installers who
            send you a quote.
          </p>
          <Field label="Phone number" htmlFor="phone">
            <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+91 98xxx xxxxx" required />
          </Field>
          <Field label="Anything installers should know" htmlFor="note" hint="Optional. Access, lift, timing.">
            <textarea id="note" name="note" rows={3} maxLength={1000} className={`${inputClass} h-auto py-2`} />
          </Field>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy || !hasPlants} className="w-fit">
            {busy ? "Sending…" : "Ask for quotes"}
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-line-strong px-3 py-1 text-sm">{STATUS[active.status]}</span>
            <span className="text-sm text-faint">
              Asked {new Date(active.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            </span>
            {active.status !== "accepted" ? (
              <Button variant="ghost" className="h-8" disabled={busy} onClick={() => call(`/api/quotes/${active.id}/cancel`)}>
                Cancel request
              </Button>
            ) : null}
          </div>
          {active.responses.length === 0 ? (
            <p className="text-muted">No quotes yet. Installers usually reply within two working days.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {active.responses.map((r) => (
                <li key={r.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div className="flex flex-col gap-1">
                    <p className="font-medium">{r.installerName}</p>
                    <p className="whitespace-pre-line text-sm text-muted">{r.message}</p>
                  </div>
                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <p className="font-display text-xl font-semibold tabular">{inr(r.priceInr)}</p>
                    <p className="text-sm text-muted">{r.timelineDays} days</p>
                    {active.status === "quoted" ? (
                      <Button className="h-8" disabled={busy} onClick={() => call(`/api/quotes/${active.id}/accept`, { responseId: r.id })}>
                        Accept quote
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {active.status === "accepted" ? (
            <p className="text-sm text-cool">The installer has your phone number and will call to fix a date.</p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
