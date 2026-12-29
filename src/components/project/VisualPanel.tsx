"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BeforeAfter } from "./BeforeAfter";

async function toJpeg(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
}

export function VisualPanel({
  projectId,
  beforeImageId,
  afterImageId,
  aiEnabled,
}: {
  projectId: string;
  beforeImageId: string | null;
  afterImageId: string | null;
  aiEnabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setError(null);
    setBusy("Uploading…");
    try {
      const res = await fetch(`/api/projects/${projectId}/photo`, {
        method: "POST",
        headers: { "content-type": "image/jpeg" },
        body: await toJpeg(f),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? "Upload failed");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function generate() {
    setError(null);
    setBusy("Drawing your garden. This takes about a minute…");
    try {
      const res = await fetch(`/api/projects/${projectId}/visual`, { method: "POST" });
      if (!res.ok) throw new Error(((await res.json()) as { error?: string }).error ?? "Could not create the picture");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const before = beforeImageId ? `/api/images/${beforeImageId}` : null;
  const after = afterImageId ? `/api/images/${afterImageId}` : null;

  return (
    <section aria-labelledby="visual" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="visual" className="text-xl">
          Before and after
        </h2>
        <div className="no-print flex flex-wrap items-center gap-2">
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line-strong px-4 text-sm hover:bg-raised">
            <Upload className="h-4 w-4" aria-hidden />
            {before ? "Replace photo" : "Upload a photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} disabled={Boolean(busy)} />
          </label>
          {before && aiEnabled ? (
            <Button onClick={generate} disabled={Boolean(busy)}>
              <Sparkles className="h-4 w-4" aria-hidden />
              {after ? "Draw again" : "Draw my garden"}
            </Button>
          ) : null}
        </div>
      </div>
      {busy ? (
        <p className="text-sm text-muted" aria-live="polite">
          {busy}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {before && after ? (
        <BeforeAfter before={before} after={after} />
      ) : before ? (
        <div className="flex flex-col gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated API image */}
          <img src={before} alt="Your space today" className="w-full max-w-2xl rounded-lg border border-line" />
          <p className="text-sm text-muted">
            {aiEnabled
              ? "Press Draw my garden to see this space with the planned plants. It is an illustration, not exact positions."
              : "AI pictures are switched off on this server."}
          </p>
        </div>
      ) : (
        <p className="text-muted">Upload a daytime photo of the space to see it with the planned plants.</p>
      )}
    </section>
  );
}
