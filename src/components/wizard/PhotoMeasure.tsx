"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { measureFromPhoto } from "@/lib/measure/geometry";
import type { Measurement, Point } from "@/lib/measure/types";

const MAX_SIDE = 1600;

/** Downscales and re-encodes to JPEG so uploads stay small and EXIF (incl. GPS) is stripped. */
async function prepare(file: File): Promise<{ url: string; blob: Blob; w: number; h: number }> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85));
  return { url: URL.createObjectURL(blob), blob, w, h };
}

type Stage = "reference" | "outline" | "done";

export function PhotoMeasure({
  onMeasured,
}: {
  onMeasured: (m: Measurement, photo: Blob) => void;
}) {
  const [img, setImg] = useState<{ url: string; blob: Blob; w: number; h: number } | null>(null);
  const [ref, setRef] = useState<Point[]>([]);
  const [outline, setOutline] = useState<Point[]>([]);
  const [refLen, setRefLen] = useState("0.297");
  const [stage, setStage] = useState<Stage>("reference");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Measurement | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(
    () => () => {
      if (img) URL.revokeObjectURL(img.url);
    },
    [img],
  );

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setError(null);
    try {
      setImg(await prepare(f));
      reset();
    } catch {
      setError("Could not read that file. Use a JPEG or PNG photo.");
    }
  }

  function reset() {
    setRef([]);
    setOutline([]);
    setStage("reference");
    setResult(null);
    setError(null);
  }

  function toImagePoint(e: React.PointerEvent<SVGSVGElement>): Point {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * img!.w, y: ((e.clientY - r.top) / r.height) * img!.h };
  }

  function onTap(e: React.PointerEvent<SVGSVGElement>) {
    if (!img || stage === "done") return;
    const p = toImagePoint(e);
    if (stage === "reference") {
      const next = [...ref, p].slice(-2);
      setRef(next);
      if (next.length === 2) setStage("outline");
    } else {
      setOutline((o) => [...o, p]);
    }
  }

  function finish() {
    setError(null);
    try {
      const len = Number(refLen);
      const r = measureFromPhoto([ref[0]!, ref[1]!], len, outline);
      const m: Measurement = {
        method: "photo",
        referencePx: [ref[0]!, ref[1]!],
        referenceLengthM: len,
        outlinePx: outline,
        areaM2: r.areaM2,
        lengthM: Math.max(1, r.lengthM),
        widthM: Math.max(1, r.widthM),
      };
      setResult(m);
      setStage("done");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const stroke = img ? Math.max(2, img.w / 400) : 2;

  return (
    <div className="flex flex-col gap-4">
      {!img ? (
        <label className="flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center hover:border-muted">
          <Upload className="h-6 w-6 text-muted" aria-hidden />
          <span className="font-medium">Choose a photo of the space</span>
          <span className="max-w-[44ch] text-sm text-muted">
            Stand as high as you can and point down. Put an A4 sheet flat on the floor so we have a scale.
          </span>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} />
        </label>
      ) : (
        <>
          <ol className="grid gap-2 text-sm sm:grid-cols-3">
            {[
              { k: "reference", t: "Tap both ends of the A4 sheet's long side" },
              { k: "outline", t: "Tap each corner of the space, in order" },
              { k: "done", t: "Check the result" },
            ].map((s, i) => (
              <li
                key={s.k}
                className={`rounded-md border px-3 py-2 ${stage === s.k ? "border-cool text-ink" : "border-line text-faint"}`}
              >
                {i + 1}. {s.t}
              </li>
            ))}
          </ol>
          <div className="relative overflow-hidden rounded-lg border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
            <img src={img.url} alt="Your space" className="block w-full select-none" draggable={false} />
            <svg
              ref={svgRef}
              viewBox={`0 0 ${img.w} ${img.h}`}
              className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
              onPointerDown={onTap}
              role="application"
              aria-label="Tap to mark points on the photo"
            >
              {outline.length > 0 ? (
                <polygon
                  points={outline.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="#7fd1e8"
                  fillOpacity={stage === "done" ? 0.25 : 0.12}
                  stroke="#7fd1e8"
                  strokeWidth={stroke}
                />
              ) : null}
              {outline.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={stroke * 3} fill="#7fd1e8" />
              ))}
              {ref.length === 2 ? (
                <line x1={ref[0]!.x} y1={ref[0]!.y} x2={ref[1]!.x} y2={ref[1]!.y} stroke="#ffc457" strokeWidth={stroke * 1.5} />
              ) : null}
              {ref.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={stroke * 3} fill="#ffc457" />
              ))}
            </svg>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <Field label="Reference length (m)" htmlFor="refLen" hint="A4 long side is 0.297 m">
                <Input id="refLen" inputMode="decimal" value={refLen} onChange={(e) => setRefLen(e.target.value)} />
              </Field>
            </div>
            <Button type="button" variant="ghost" onClick={reset}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              Start over
            </Button>
            {stage === "outline" ? (
              <Button type="button" variant="secondary" disabled={outline.length < 3} onClick={finish}>
                Measure {outline.length} corners
              </Button>
            ) : null}
            <label className="cursor-pointer text-sm text-muted hover:text-ink">
              Use another photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} />
            </label>
          </div>
        </>
      )}

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      {result && img ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-cool/40 bg-cool/5 px-4 py-3">
          <p className="text-sm">
            About <span className="font-medium tabular">{result.areaM2.toFixed(1)} m²</span>, planned as{" "}
            <span className="tabular">
              {result.lengthM} m × {result.widthM} m
            </span>
            . Expect ±15 % from photo angle.
          </p>
          <Button type="button" onClick={() => onMeasured(result, img.blob)}>
            Use these measurements
          </Button>
        </div>
      ) : null}
    </div>
  );
}
