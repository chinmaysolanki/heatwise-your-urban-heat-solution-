"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Copy, Link2, Pencil, Printer, Trash2 } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";

export function ProjectActions({ id, initialShareId }: { id: string; initialShareId: string | null }) {
  const router = useRouter();
  const [shareId, setShareId] = useState(initialShareId);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Server renders without an origin; the client fills it in after hydration without a mismatch.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const url = shareId && origin ? `${origin}/r/${shareId}` : null;

  async function toggleShare() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/projects/${id}/share`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled: !shareId }),
    });
    setBusy(false);
    if (!res.ok) return setError("Could not change sharing. Try again.");
    setShareId(((await res.json()) as { shareId: string | null }).shareId);
  }

  async function remove() {
    setBusy(true);
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setBusy(false);
      return setError("Could not delete the project.");
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="no-print flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <ButtonLink href={`/projects/${id}/edit`} variant="secondary">
          <Pencil className="h-4 w-4" aria-hidden />
          Edit inputs
        </ButtonLink>
        <Button variant="secondary" onClick={toggleShare} disabled={busy}>
          <Link2 className="h-4 w-4" aria-hidden />
          {shareId ? "Stop sharing" : "Create share link"}
        </Button>
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden />
          Print or save PDF
        </Button>
        {confirmDelete ? (
          <span className="inline-flex items-center gap-2">
            <Button variant="danger" onClick={remove} disabled={busy}>
              Delete for good
            </Button>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Keep it
            </Button>
          </span>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4" aria-hidden />
            Delete
          </Button>
        )}
      </div>
      {url ? (
        <div className="flex max-w-xl items-center gap-2 rounded-md border border-line bg-surface py-1 pl-3 pr-1 text-sm">
          <span className="truncate text-muted" title={url}>
            {url}
          </span>
          <Button
            variant="ghost"
            className="ml-auto h-8"
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
          >
            <Copy className="h-4 w-4" aria-hidden />
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
