"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, inputClass } from "@/components/ui/Field";

export function RespondForm({ requestId, suggestedPrice }: { requestId: string; suggestedPrice: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    setErrors({});
    const res = await fetch(`/api/quotes/${requestId}/responses`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        priceInr: Number(f.get("price")),
        timelineDays: Number(f.get("days")),
        message: String(f.get("message") ?? ""),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const d = (await res.json().catch(() => ({}))) as { error?: string; details?: Record<string, string[]> };
      if (d.details) setErrors(Object.fromEntries(Object.entries(d.details).map(([k, v]) => [k, v[0] ?? ""])));
      setError(d.error ?? "Could not send the quote");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-[160px_120px_1fr]">
      <Field label="Price (₹)" htmlFor={`price-${requestId}`} error={errors.priceInr}>
        <Input id={`price-${requestId}`} name="price" inputMode="numeric" defaultValue={suggestedPrice} required />
      </Field>
      <Field label="Days to finish" htmlFor={`days-${requestId}`} error={errors.timelineDays}>
        <Input id={`days-${requestId}`} name="days" inputMode="numeric" defaultValue={7} required />
      </Field>
      <Field label="What is included" htmlFor={`msg-${requestId}`} error={errors.message}>
        <textarea
          id={`msg-${requestId}`}
          name="message"
          rows={2}
          required
          minLength={10}
          maxLength={1500}
          className={`${inputClass} h-auto py-2`}
          placeholder="Plants, pots, drip line, two follow-up visits…"
        />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Send quote"}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
