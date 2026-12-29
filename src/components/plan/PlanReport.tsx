import Link from "next/link";
import { AlertTriangle, Check, Minus } from "lucide-react";
import type { ClimateSummary } from "@/lib/climate/types";
import type { GardenPlan, Role, Side, SpaceType } from "@/lib/engine/types";
import { inr, MONTHS_LONG, range, roleLabel, spaceLabel } from "@/lib/format";
import { ClimateChart } from "./ClimateChart";
import { HeatGauge } from "./HeatGauge";
import { PlanStage } from "./PlanStage";
import { ROLE_COLOR } from "./PlanView";

export interface ReportProject {
  name: string;
  placeName: string;
  spaceType: SpaceType;
  lengthM: number;
  widthM: number;
  areaM2: number;
  sunHours: number;
  budgetInr: number;
  hasWaterTap: boolean;
  preferences: { sunSide: Side };
  climate: ClimateSummary;
  plan: GardenPlan;
}

function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "cool" | "warn" }) {
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`readout text-2xl ${tone === "cool" ? "text-cool" : tone === "warn" ? "text-warn" : ""}`}>
        {value}
      </dd>
      {note ? <dd className="text-sm text-faint">{note}</dd> : null}
    </div>
  );
}

export function PlanReport({ project: p }: { project: ReportProject }) {
  const { plan, climate } = p;
  const c = plan.cooling;
  const pots = plan.items.reduce((n, i) => n + i.count, 0);
  const byRole = (["shade", "cover", "edible", "accent"] as Role[])
    .map((r) => ({ role: r, items: plan.items.filter((i) => i.role === r) }))
    .filter((g) => g.items.length);

  return (
    <div className="flex flex-col gap-14">
      <section aria-labelledby="estimate" className="flex flex-col gap-6">
        <h2 id="estimate" className="text-2xl">
          What this plan does
        </h2>
        {c.surfaceDropC[1] > 0 ? <HeatGauge airC={climate.hottestMonthMaxC} sunHours={p.sunHours} dropC={c.surfaceDropC} /> : null}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
          <Stat
            label="Floor surface, cooler at peak"
            value={c.surfaceDropC[1] > 0 ? range(c.surfaceDropC, " °C") : "No change"}
            note={`${c.greenCoverPct}% of the floor under leaves`}
            tone="cool"
          />
          <Stat
            label="Room below, cooler at peak"
            value={c.indoorDropC ? range(c.indoorDropC, " °C") : "Not estimated"}
            note={c.indoorDropC ? "Top-floor room under this space" : "Only for the top floor of a building"}
            tone={c.indoorDropC ? "cool" : undefined}
          />
          <Stat
            label="Setup cost"
            value={inr(plan.totalCostInr)}
            note={plan.withinBudget ? `Within your ${inr(p.budgetInr)} budget` : `Over your ${inr(p.budgetInr)} budget`}
            tone={plan.withinBudget ? undefined : "warn"}
          />
          <Stat
            label="Water in peak summer"
            value={`${plan.waterLPerDay} L/day`}
            note={p.hasWaterTap ? "Drip kit included" : "Carried by hand"}
          />
        </dl>
        {c.acKwhSavedPerYear ? (
          <p className="max-w-[68ch] text-muted">
            Over {c.hotDaysCounted} hot days a year, that could save about{" "}
            <span className="text-ink tabular">{range(c.acKwhSavedPerYear, " kWh")}</span> of AC electricity, roughly{" "}
            <span className="text-ink tabular">
              {inr(c.acKwhSavedPerYear[0] * 8)}–{inr(c.acKwhSavedPerYear[1] * 8).slice(1)}
            </span>{" "}
            at ₹8 per unit.{" "}
            <Link href="/method" className="text-cool underline-offset-4 hover:underline">
              How we estimate this
            </Link>
          </p>
        ) : (
          <p className="max-w-[68ch] text-muted">
            <Link href="/method" className="text-cool underline-offset-4 hover:underline">
              How we estimate this
            </Link>
          </p>
        )}
        {plan.warnings.length ? (
          <ul className="flex flex-col gap-2">
            {plan.warnings.map((w) => (
              <li key={w} className="flex gap-3 rounded-md border border-warn/40 bg-warn/5 px-4 py-3 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden />
                {w}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="layout" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="layout" className="text-2xl">
            Layout
          </h2>
          <p className="text-sm text-muted tabular">
            {pots} pots on {p.areaM2.toFixed(1)} m², adding {plan.loadKgPerM2} kg/m² when watered
          </p>
        </div>
        <PlanStage
          plan={plan}
          lengthM={p.lengthM}
          widthM={p.widthM}
          spaceType={p.spaceType}
          sunSide={p.preferences.sunSide}
          airC={climate.hottestMonthMaxC}
          sunHours={p.sunHours}
        />
      </section>

      <section aria-labelledby="plants" className="flex flex-col gap-6">
        <h2 id="plants" className="text-2xl">
          Plants and why
        </h2>
        {plan.items.length === 0 ? (
          <p className="text-muted">No plants fit this budget yet.</p>
        ) : (
          byRole.map((g) => (
            <div key={g.role} className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-base font-medium" style={{ fontFamily: "var(--font-sans)", letterSpacing: 0 }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: ROLE_COLOR[g.role] }} />
                {roleLabel[g.role]}
              </h3>
              <ul className="divide-y divide-line border-y border-line">
                {g.items.map((it) => (
                  <li key={it.speciesId} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)_auto]">
                    <div>
                      <p className="font-medium">
                        {it.name} <span className="text-muted tabular">× {it.count}</span>
                      </p>
                      <p className="text-sm italic text-faint">{it.scientificName}</p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        {it.reasons.map((r) => (
                          <li key={r.text} className={`inline-flex items-center gap-1.5 ${r.ok ? "text-ink" : "text-warn"}`}>
                            {r.ok ? <Check className="h-3.5 w-3.5 text-cool" aria-label="Good fit:" /> : <Minus className="h-3.5 w-3.5" aria-label="Watch out:" />}
                            {r.text}
                          </li>
                        ))}
                      </ul>
                      <p className="text-sm text-muted">{it.care}</p>
                    </div>
                    <p className="text-sm text-muted tabular md:text-right">
                      {inr(it.unitCostInr)} each
                      <br />
                      <span className="text-ink">{inr(it.unitCostInr * it.count)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <section aria-labelledby="costs" className="grid gap-10 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h2 id="costs" className="text-2xl">
            Cost breakdown
          </h2>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {plan.costs.map((l) => (
                <tr key={l.label}>
                  <td className="py-2.5 text-muted">{l.label}</td>
                  <td className="py-2.5 text-right tabular">{inr(l.amountInr)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line-strong">
                <td className="py-3 font-medium">Total</td>
                <td className="py-3 text-right font-medium tabular">{inr(plan.totalCostInr)}</td>
              </tr>
            </tfoot>
          </table>
          <p className="text-sm text-faint">Typical city nursery prices. An installer quote will be exact.</p>
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="text-2xl">Climate in {p.placeName.split(",")[0]}</h2>
          <ClimateChart climate={climate} />
          <p className="text-sm text-muted">
            Hottest month is {MONTHS_LONG[climate.hottestMonth - 1]} at {climate.hottestMonthMaxC} °C on average.{" "}
            {climate.daysAbove40C} days crossed 40 °C. {climate.annualRainMm} mm of rain in the year.
          </p>
        </div>
      </section>

      {plan.rejected.length ? (
        <details className="group rounded-md border border-line px-4 py-3">
          <summary className="cursor-pointer text-sm text-muted group-open:text-ink">
            {plan.rejected.length} plants we left out, and why
          </summary>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm md:grid-cols-2">
            {plan.rejected.map((r) => (
              <li key={r.speciesId}>
                <span className="text-ink">{r.name}</span> <span className="text-muted">: {r.reason}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <p className="text-sm text-faint">
        {spaceLabel[p.spaceType]} in {p.placeName}. {p.sunHours} h of direct sun. Plan engine v{plan.engineVersion}.
      </p>
    </div>
  );
}
