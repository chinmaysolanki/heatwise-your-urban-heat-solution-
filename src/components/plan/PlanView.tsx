import type { GardenPlan, Role, Side } from "@/lib/engine/types";
import { roleLabel } from "@/lib/format";

export const ROLE_COLOR: Record<Role, string> = {
  shade: "#56b886",
  cover: "#7fd1e8",
  edible: "#d2d36a",
  accent: "#c9a4e8",
};

const SIDE_ARROW: Record<Exclude<Side, "unknown">, { x: number; y: number; label: string }> = {
  west: { x: -1, y: 0, label: "W" },
  east: { x: 1, y: 0, label: "E" },
  north: { x: 0, y: -1, label: "N" },
  south: { x: 0, y: 1, label: "S" },
};

/** Top-down plan in metres. Pure SVG so it prints and renders on the server. */
export function PlanView({
  plan,
  lengthM,
  widthM,
  sunSide,
  title,
}: {
  plan: GardenPlan;
  lengthM: number;
  widthM: number;
  sunSide: Side;
  title?: string;
}) {
  const pad = 0.9;
  const vbW = lengthM + pad * 2;
  const vbH = widthM + pad * 2;
  const role = new Map(plan.items.map((i) => [i.speciesId, i.role]));
  const name = new Map(plan.items.map((i) => [i.speciesId, i.name]));
  const fs = Math.min(0.32, Math.max(0.16, Math.max(lengthM, widthM) / 42));
  const side = sunSide === "unknown" ? "west" : sunSide;
  const sun = SIDE_ARROW[side];
  const scaleM = lengthM >= 8 ? 2 : 1;
  const usedRoles = (["shade", "cover", "edible", "accent"] as Role[]).filter((r) => plan.items.some((i) => i.role === r));

  return (
    <figure className="flex flex-col gap-3">
      <svg
        viewBox={`${-pad} ${-pad} ${vbW} ${vbH}`}
        className="w-full rounded-lg border border-line bg-surface"
        role="img"
        aria-label={title ?? `Plan of a ${lengthM} by ${widthM} metre space with ${plan.placements.length} pots`}
      >
        <defs>
          <pattern id="walk" width={0.25} height={0.25} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={0.25} stroke="#3a4a54" strokeWidth={0.04} />
          </pattern>
        </defs>
        <rect x={0} y={0} width={lengthM} height={widthM} fill="#1b252b" stroke="#64757f" strokeWidth={0.05} />
        {plan.zones.map((z, i) =>
          z.kind === "walkway" ? (
            <rect key={i} x={z.x} y={z.y} width={z.w} height={z.h} fill="url(#walk)" />
          ) : z.kind === "shade-strip" ? (
            <rect key={i} x={z.x} y={z.y} width={z.w} height={z.h} fill="#f0822f" fillOpacity={0.08} stroke="#f0822f" strokeOpacity={0.35} strokeWidth={0.03} strokeDasharray="0.15 0.1" />
          ) : null,
        )}
        {plan.placements.map((p, i) => {
          const r = role.get(p.speciesId) ?? "cover";
          return (
            <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx * 0.9} ry={p.ry * 0.9} fill={ROLE_COLOR[r]} fillOpacity={0.22} stroke={ROLE_COLOR[r]} strokeWidth={0.04}>
              <title>{name.get(p.speciesId)}</title>
            </ellipse>
          );
        })}
        {/* afternoon sun marker */}
        <g transform={`translate(${lengthM / 2 + sun.x * (lengthM / 2 + pad * 0.55)} ${widthM / 2 + sun.y * (widthM / 2 + pad * 0.55)})`}>
          <circle r={0.22} fill="#ffc457" />
          <text y={0.08} textAnchor="middle" fontSize={0.2} fill="#0d1317" fontWeight={600}>
            {sun.label}
          </text>
        </g>
        {/* scale bar */}
        <g transform={`translate(0 ${widthM + pad * 0.55})`}>
          <line x1={0} y1={0} x2={scaleM} y2={0} stroke="#93a3ac" strokeWidth={0.05} />
          <line x1={0} y1={-0.1} x2={0} y2={0.1} stroke="#93a3ac" strokeWidth={0.05} />
          <line x1={scaleM} y1={-0.1} x2={scaleM} y2={0.1} stroke="#93a3ac" strokeWidth={0.05} />
          <text x={scaleM + 0.15} y={fs * 0.35} fontSize={fs} fill="#93a3ac">
            {scaleM} m
          </text>
        </g>
        <text x={lengthM} y={-pad * 0.3} textAnchor="end" fontSize={fs} fill="#93a3ac">
          {lengthM} m × {widthM} m
        </text>
      </svg>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {usedRoles.map((r) => (
          <span key={r} className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border" style={{ borderColor: ROLE_COLOR[r], background: `${ROLE_COLOR[r]}38` }} />
            {roleLabel[r]}
          </span>
        ))}
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm" style={{ background: "repeating-linear-gradient(45deg,#3a4a54 0 1px,transparent 1px 4px)" }} />
          Walkway
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#ffc457]" />
          Afternoon sun
        </span>
      </figcaption>
    </figure>
  );
}
