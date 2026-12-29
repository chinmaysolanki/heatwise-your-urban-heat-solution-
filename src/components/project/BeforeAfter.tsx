"use client";

import { useId, useState } from "react";

/** Drag-to-compare. Keyboard accessible through the range input. */
export function BeforeAfter({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-lg border border-line">
        {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated API image */}
        <img src={after} alt="Your space with the planned garden, AI illustration" className="block w-full" />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated API image */}
          <img src={before} alt="Your space today" className="block h-full w-full object-cover" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${pos}%` }} />
        <span className="absolute left-3 top-3 rounded bg-night/80 px-2 py-1 text-xs">Today</span>
        <span className="absolute right-3 top-3 rounded bg-night/80 px-2 py-1 text-xs">With the plan</span>
      </div>
      <label htmlFor={id} className="sr-only">
        Compare before and after
      </label>
      <input id={id} type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} className="accent-cool" />
    </div>
  );
}
