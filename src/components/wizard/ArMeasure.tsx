"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, ScanLine, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { aimPoint, floorDistance, levelHit, multiply, project, projectSegment, type Vec3 } from "@/lib/measure/ar";
import { measureOutline } from "@/lib/measure/geometry";
import type { Measurement } from "@/lib/measure/types";
import { getXR, getXRLayer, type XRFrameLike, type XRHitSource, type XRSessionLike } from "@/lib/measure/webxr";

const MAX_CORNERS = 40;
const MIN_EDGE_M = 0.1;
const RETICLE = Array.from({ length: 24 }, (_, i) => ({ x: 0.07 * Math.cos((i * Math.PI) / 12), z: 0.07 * Math.sin((i * Math.PI) / 12) }));

export function ArMeasure({ onMeasured, onUsePhoto }: { onMeasured: (m: Measurement) => void; onUsePhoto: () => void }) {
  const [support, setSupport] = useState<"checking" | "yes" | "no">("checking");
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [corners, setCorners] = useState<Vec3[]>([]);
  const [canMark, setCanMark] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Measurement | null>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const linesRef = useRef<SVGPathElement>(null);
  const liveRef = useRef<SVGPathElement>(null);
  const dotsRef = useRef<SVGPathElement>(null);
  const reticleRef = useRef<SVGPathElement>(null);
  const readoutRef = useRef<HTMLParagraphElement>(null);
  const sessionRef = useRef<XRSessionLike | null>(null);
  // Read by the frame loop, which runs outside React.
  const cornersRef = useRef<Vec3[]>([]);
  const aimRef = useRef<Vec3 | null>(null);

  useEffect(() => {
    let live = true;
    const xr = getXR();
    (xr ? xr.isSessionSupported("immersive-ar") : Promise.resolve(false))
      .catch(() => false)
      .then((ok) => live && setSupport(ok ? "yes" : "no"));
    return () => {
      live = false;
      void sessionRef.current?.end().catch(() => {});
    };
  }, []);

  const updateCorners = useCallback((next: Vec3[]) => {
    cornersRef.current = next;
    setCorners(next);
  }, []);

  function draw(viewProjection: number[]) {
    const svg = svgRef.current;
    if (!svg) return;
    const w = svg.clientWidth;
    const h = svg.clientHeight;
    const pts = cornersRef.current;
    const aim = aimRef.current;
    const seg = (a: Vec3, b: Vec3) => {
      const s = projectSegment(viewProjection, a, b, w, h);
      return s ? `M${s[0].x} ${s[0].y}L${s[1].x} ${s[1].y}` : "";
    };
    linesRef.current?.setAttribute("d", pts.slice(1).map((p, i) => seg(pts[i]!, p)).join(""));
    const last = pts.at(-1);
    liveRef.current?.setAttribute("d", last && aim ? seg(last, aim) + (pts.length > 1 ? seg(aim, pts[0]!) : "") : "");
    // Zero-length round-capped strokes draw as dots.
    const dots = pts.map((p) => project(viewProjection, p, w, h)).filter((p) => p !== null);
    dotsRef.current?.setAttribute("d", dots.map((p) => `M${p.x} ${p.y}h0`).join(""));
    const ring = aim ? RETICLE.map((o) => project(viewProjection, { x: aim.x + o.x, y: aim.y, z: aim.z + o.z }, w, h)) : [];
    reticleRef.current?.setAttribute(
      "d",
      ring.length && ring.every((p) => p !== null) ? `M${ring.map((p) => `${p!.x} ${p!.y}`).join("L")}Z` : "",
    );
    if (readoutRef.current)
      readoutRef.current.textContent = !aim
        ? "Point at the floor and move the phone slowly"
        : last
          ? `${floorDistance(last, aim).toFixed(2)} m from the last corner`
          : "Floor found. Aim at the first corner";
  }

  async function start() {
    const xr = getXR();
    if (!xr || !overlayRef.current) return;
    setError(null);
    setResult(null);
    setStarting(true);
    let session: XRSessionLike | null = null;
    try {
      session = await xr.requestSession("immersive-ar", {
        requiredFeatures: ["hit-test", "dom-overlay"],
        domOverlay: { root: overlayRef.current },
      });
      const current = session;
      sessionRef.current = current;
      updateCorners([]);
      aimRef.current = null;
      setCanMark(false);

      let ended = false;
      let hitSource: XRHitSource | null = null;
      current.addEventListener("end", () => {
        ended = true;
        sessionRef.current = null;
        setActive(false);
      });

      const gl = document.createElement("canvas").getContext("webgl", { xrCompatible: true, alpha: true } as WebGLContextAttributes) as WebGLRenderingContext | null;
      if (!gl) throw new Error("no webgl");
      const layer = new (getXRLayer())(current, gl);
      current.updateRenderState({ baseLayer: layer });
      const [world, viewer] = await Promise.all([current.requestReferenceSpace("local"), current.requestReferenceSpace("viewer")]);
      hitSource = await current.requestHitTestSource({ space: viewer });
      if (ended) return;

      // Tracking restarted from a new origin, so earlier corners no longer line up.
      world.addEventListener("reset", () => {
        if (!cornersRef.current.length) return;
        updateCorners([]);
        setError("The phone lost its position. Mark the corners again.");
      });

      const onFrame = (_: number, frame: XRFrameLike) => {
        if (ended) return;
        current.requestAnimationFrame(onFrame);
        // Nothing is rendered in GL: a clear layer lets the camera show through, and the overlay draws the outline.
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const pose = frame.getViewerPose(world);
        const view = pose?.views[0];
        let aim: Vec3 | null = null;
        if (pose && view) {
          const camera = pose.transform.matrix;
          let hit: Vec3 | null = null;
          for (const r of frame.getHitTestResults(hitSource!)) {
            const p = r.getPose(world);
            hit = p && levelHit(p.transform.matrix, camera);
            if (hit) break;
          }
          aim = aimPoint(hit, camera, cornersRef.current[0]?.y ?? null);
        }
        aimRef.current = aim;
        setCanMark(aim !== null);
        if (view) draw(multiply(view.projectionMatrix, view.transform.inverse.matrix));
      };
      setActive(true);
      current.requestAnimationFrame(onFrame);
    } catch (err) {
      void session?.end().catch(() => {});
      setError(
        (err as DOMException).name === "NotAllowedError"
          ? "Camera access was refused. Allow the camera for this site and try again."
          : "The camera scan could not start. Try again, or measure from a photo.",
      );
    } finally {
      setStarting(false);
    }
  }

  function mark() {
    const p = aimRef.current;
    const pts = cornersRef.current;
    if (!p || pts.length >= MAX_CORNERS) return;
    const last = pts.at(-1);
    if (last && floorDistance(last, p) < MIN_EDGE_M) {
      setError("That is on top of the last corner. Move to the next one.");
      return;
    }
    setError(null);
    updateCorners([...pts, p]);
  }

  function finish() {
    try {
      const outlineM = cornersRef.current.map((p) => ({ x: p.x, y: p.z }));
      const r = measureOutline(outlineM);
      setResult({ method: "ar", outlineM, areaM2: r.areaM2, lengthM: Math.max(1, r.lengthM), widthM: Math.max(1, r.widthM) });
      setError(null);
      void sessionRef.current?.end().catch(() => {});
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {support === "no" ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-line px-5 py-5">
          <p className="font-medium">Camera scan does not work in this browser</p>
          <p className="max-w-[52ch] text-sm text-muted">
            It needs Chrome on an Android phone with Google Play Services for AR. On an iPhone or a computer, take a photo with
            an A4 sheet on the floor instead.
          </p>
          <Button type="button" variant="secondary" onClick={onUsePhoto}>
            Measure from a photo
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-line px-5 py-5">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>Point the phone at the floor and move it slowly until a ring appears.</li>
            <li>Walk to each corner in order, aim the ring at it and tap Mark corner.</li>
            <li>Tap Done after the last corner.</li>
          </ol>
          <p className="max-w-[52ch] text-sm text-muted">
            Works best in daylight. Look up from the screen while you walk, and stay back from any open edge.
          </p>
          <Button type="button" onClick={() => void start()} disabled={support !== "yes" || starting || active}>
            <ScanLine className="h-4 w-4" aria-hidden />
            {starting ? "Opening camera…" : result ? "Scan again" : "Open camera and scan"}
          </Button>
        </div>
      )}

      {error && !active ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      {result && !active ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-cool/40 bg-cool/5 px-4 py-3">
          <p className="text-sm">
            About <span className="font-medium tabular">{result.areaM2.toFixed(1)} m²</span>, planned as{" "}
            <span className="tabular">
              {result.lengthM} m × {result.widthM} m
            </span>
            . Check one side with a tape.
          </p>
          <Button type="button" onClick={() => onMeasured(result)}>
            Use these measurements
          </Button>
        </div>
      ) : null}

      {/* The browser shows this element over the camera, so it must exist before the session starts. */}
      <div ref={overlayRef} className={active ? "fixed inset-0 z-50 flex flex-col justify-between" : "hidden"} data-testid="ar-overlay">
        <svg ref={svgRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <path ref={linesRef} fill="none" stroke="#7fd1e8" strokeWidth={4} strokeLinecap="round" />
          <path ref={liveRef} fill="none" stroke="#7fd1e8" strokeWidth={3} strokeDasharray="8 8" strokeOpacity={0.8} />
          <path ref={dotsRef} fill="none" stroke="#ffc457" strokeWidth={16} strokeLinecap="round" />
          <path ref={reticleRef} fill="#ffc457" fillOpacity={0.25} stroke="#ffc457" strokeWidth={3} />
        </svg>
        <div className="relative flex items-start justify-between gap-3 p-4">
          <div className="rounded-md bg-night/85 px-3 py-2 text-sm">
            <p ref={readoutRef} className="tabular" />
            {error ? (
              <p role="alert" className="mt-1 text-danger">
                {error}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => void sessionRef.current?.end().catch(() => {})}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night/85"
            aria-label="Close camera"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="relative flex items-center justify-center gap-3 bg-night/85 p-4 pb-8">
          <Button type="button" variant="ghost" className="h-12" disabled={!corners.length} onClick={() => updateCorners(corners.slice(0, -1))}>
            <Undo2 className="h-4 w-4" aria-hidden />
            Undo
          </Button>
          <Button type="button" className="h-12 px-5" disabled={!canMark || corners.length >= MAX_CORNERS} onClick={mark}>
            <Plus className="h-4 w-4" aria-hidden />
            Mark corner {corners.length + 1}
          </Button>
          <Button type="button" variant="secondary" className="h-12" disabled={corners.length < 3} onClick={finish}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
