import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { ThermalRoof } from "@/components/marketing/ThermalRoof";
import { PlanView } from "@/components/plan/PlanView";
import { ButtonLink } from "@/components/ui/Button";
import { inr, range, roleLabel } from "@/lib/format";
import { SAMPLE_INPUT, samplePlan } from "@/lib/sample";

const STEPS = [
  {
    title: "Pick your place",
    body: "We pull a full year of daily weather for that spot: summer highs, hot days, rain and sunshine.",
  },
  {
    title: "Size the space",
    body: "Type length and width, or mark the outline on a photo with an A4 sheet in frame for scale.",
  },
  {
    title: "Get a plan you can check",
    body: "Each plant comes with the reasons it fits, a layout, costs, water needs and a cooling estimate with its working shown.",
  },
  {
    title: "Get it installed",
    body: "Share the plan or ask local installers for a quote. They see the plan, not your email.",
  },
];

export default function Home() {
  const plan = samplePlan();
  const shown = plan.items.slice(0, 6);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 md:grid-cols-[1fr_1.05fr] md:items-center md:pt-20">
          <div className="flex flex-col gap-6">
            <h1 className="text-[2.6rem] sm:text-6xl">
              Your roof hits 60 °C in May. Under plants, it stays near 44.
            </h1>
            <p className="max-w-[52ch] text-lg text-muted">
              HeatWise plans a container garden for your rooftop, terrace or balcony from your city&apos;s real climate,
              your space and your budget, then tells you how much cooler it should get and why.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/sign-up" className="h-11 px-5">
                Plan my space
              </ButtonLink>
              <ButtonLink href="#example" variant="secondary" className="h-11 px-5">
                See an example plan
              </ButtonLink>
            </div>
            <p className="text-sm text-faint">Free. Takes about three minutes.</p>
          </div>
          <ThermalRoof />
        </section>

        <section className="border-y border-line/60 bg-surface/40">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className="mb-10 text-3xl">How it works</h2>
            <ol className="grid gap-10 md:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex flex-col gap-2">
                  <span className="font-display text-sm text-faint tabular">Step {i + 1}</span>
                  <h3 className="text-lg">{s.title}</h3>
                  <p className="text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="example" className="mx-auto max-w-6xl scroll-mt-10 px-5 py-20">
          <div className="mb-10 flex max-w-[64ch] flex-col gap-3">
            <h2 className="text-3xl">An example: a 9 m × 6 m roof in New Delhi</h2>
            <p className="text-muted">
              Top floor, 8 hours of sun, afternoon sun from the west, a tap nearby, {inr(SAMPLE_INPUT.budgetInr)} budget, wants
              food and low upkeep. This is the engine&apos;s real output.
            </p>
          </div>
          <div className="grid gap-10 md:grid-cols-[1.3fr_1fr]">
            <PlanView plan={plan} lengthM={SAMPLE_INPUT.lengthM} widthM={SAMPLE_INPUT.widthM} sunSide="west" />
            <div className="flex flex-col gap-6">
              <dl className="grid grid-cols-2 gap-5">
                <div className="border-t border-line pt-3">
                  <dt className="text-sm text-muted">Floor surface, cooler</dt>
                  <dd className="font-display text-2xl font-semibold text-cool tabular">{range(plan.cooling.surfaceDropC, " °C")}</dd>
                </div>
                <div className="border-t border-line pt-3">
                  <dt className="text-sm text-muted">Room below, cooler</dt>
                  <dd className="font-display text-2xl font-semibold text-cool tabular">
                    {range(plan.cooling.indoorDropC ?? [0, 0], " °C")}
                  </dd>
                </div>
                <div className="border-t border-line pt-3">
                  <dt className="text-sm text-muted">Setup cost</dt>
                  <dd className="font-display text-2xl font-semibold tabular">{inr(plan.totalCostInr)}</dd>
                </div>
                <div className="border-t border-line pt-3">
                  <dt className="text-sm text-muted">AC saved a year</dt>
                  <dd className="font-display text-2xl font-semibold tabular">
                    {range(plan.cooling.acKwhSavedPerYear ?? [0, 0])} kWh
                  </dd>
                </div>
              </dl>
              <ul className="divide-y divide-line border-y border-line text-sm">
                {shown.map((it) => (
                  <li key={it.speciesId} className="flex justify-between gap-4 py-2.5">
                    <span>
                      {it.name} <span className="text-faint">× {it.count}</span>
                    </span>
                    <span className="text-muted">{roleLabel[it.role]}</span>
                  </li>
                ))}
              </ul>
              <Link href="/method" className="text-sm text-cool underline-offset-4 hover:underline">
                Read how the cooling estimate is worked out
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5">
          <div className="flex flex-col items-start gap-5 rounded-lg border border-line bg-surface px-8 py-10 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl">Start with your own space</h2>
              <p className="mt-2 text-muted">Saved to your account so you can change the budget or plants later.</p>
            </div>
            <ButtonLink href="/sign-up" className="h-11 px-5">
              Plan my space
            </ButtonLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
