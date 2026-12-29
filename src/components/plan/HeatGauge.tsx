import { COOLING_CONSTANTS as K } from "@/lib/engine/cooling";
import { THERMAL_GRADIENT } from "@/lib/thermal";

const LO = 20;
const HI = 65;
const at = (t: number) => `${Math.min(100, Math.max(0, ((t - LO) / (HI - LO)) * 100))}%`;

/** Average floor temperature before and after the plan, on the thermal scale. */
export function HeatGauge({ airC, sunHours, dropC }: { airC: number; sunHours: number; dropC: [number, number] }) {
  const bare = airC + (K.bareSurfaceExcessC * Math.min(sunHours, K.fullSunHours)) / K.fullSunHours;
  const after = bare - (dropC[0] + dropC[1]) / 2;
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
        <div>
          <p className="readout text-4xl text-muted sm:text-5xl">{Math.round(bare)} °C</p>
          <p className="mt-1 text-sm text-muted">Average floor now, peak afternoon</p>
        </div>
        <div>
          <p className="readout text-5xl text-cool sm:text-7xl">{Math.round(after)} °C</p>
          <p className="mt-1 text-sm text-muted">With this plan, plants full size</p>
        </div>
      </div>
      <div className="relative h-5" style={{ background: THERMAL_GRADIENT }} aria-hidden>
        <span className="absolute inset-y-0 bg-night/45" style={{ left: 0, width: at(after) }} />
        <span className="absolute inset-y-0 right-0 bg-night/45" style={{ left: at(bare) }} />
        <span className="absolute -inset-y-1.5 w-[3px] bg-cool" style={{ left: at(after) }} />
        <span className="absolute -inset-y-1.5 w-[3px] bg-ink" style={{ left: at(bare) }} />
      </div>
    </figure>
  );
}
