"use client";

import { useMemo, useState } from "react";
import { CATALOG } from "@/lib/engine/catalog";
import type { GardenPlan, Side, SpaceType } from "@/lib/engine/types";
import { THERMAL_GRADIENT } from "@/lib/thermal";
import { PlanLegend, PlanView } from "./PlanView";
import { HEAT_HI, HEAT_LO, SpaceTwin, type TwinPlant } from "./SpaceTwin";

const VIEWS = [
  ["garden", "3D garden"],
  ["heat", "Floor heat"],
  ["top", "Top view"],
] as const;

/** The planned space, as a 3D model, a floor temperature map or a measured top view. */
export function PlanStage({
  plan,
  lengthM,
  widthM,
  spaceType,
  sunSide,
  airC,
  sunHours,
}: {
  plan: GardenPlan;
  lengthM: number;
  widthM: number;
  spaceType: SpaceType;
  sunSide: Side;
  airC: number;
  sunHours: number;
}) {
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("garden");
  const plants = useMemo<TwinPlant[]>(() => {
    const role = new Map(plan.items.map((i) => [i.speciesId, i.role]));
    const tall = new Map(CATALOG.map((s) => [s.id, s.heightM]));
    return plan.placements.map((p) => ({
      x: p.x,
      y: p.y,
      rx: p.rx,
      ry: p.ry,
      heightM: tall.get(p.speciesId) ?? 0.4,
      role: role.get(p.speciesId) ?? "cover",
    }));
  }, [plan]);
  const top = <PlanView plan={plan} lengthM={lengthM} widthM={widthM} sunSide={sunSide} />;

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Plan view" className="no-print flex w-fit gap-1">
        {VIEWS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={view === k}
            onClick={() => setView(k)}
            className={`border-b-2 px-3 py-2 text-sm font-medium ${view === k ? "border-hot text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "top" ? (
        top
      ) : (
        <>
          <div className="no-print flex flex-col gap-3">
            <div className="bg-surface">
              <SpaceTwin
                label={`${view === "heat" ? "Floor temperature model" : "3D model"} of a ${lengthM} by ${widthM} metre space`}
                className="aspect-[4/3] sm:aspect-[16/10]"
                lengthM={lengthM}
                widthM={widthM}
                spaceType={spaceType}
                sunSide={sunSide}
                plants={plants}
                zones={plan.zones}
                heat={view === "heat" ? { airC, sunHours } : undefined}
              />
            </div>
            {view === "heat" ? (
              <>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="tabular">{HEAT_LO} °C</span>
                  <span className="h-1.5 flex-1" style={{ background: THERMAL_GRADIENT }} />
                  <span className="tabular">{HEAT_HI} °C</span>
                </div>
                <p className="text-sm text-muted">
                  Estimated floor temperature on a peak afternoon at {airC} °C in the air, once the plants are full size.
                </p>
              </>
            ) : (
              <PlanLegend plan={plan} />
            )}
          </div>
          <div className="hidden print:block">{top}</div>
        </>
      )}
    </div>
  );
}
