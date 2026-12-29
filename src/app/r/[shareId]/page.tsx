import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { PlanReport } from "@/components/plan/PlanReport";
import { BeforeAfter } from "@/components/project/BeforeAfter";
import { ButtonLink } from "@/components/ui/Button";
import { range, spaceLabel } from "@/lib/format";
import { getSharedProject } from "@/lib/services/projects";

type Props = { params: Promise<{ shareId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getSharedProject((await params).shareId);
  if (!p) return { title: "Plan not found", robots: { index: false } };
  return {
    title: `${p.name}: garden plan`,
    description: `${spaceLabel[p.spaceType]} in ${p.placeName}. ${p.plan.items.length} plant types, floor ${range(p.plan.cooling.surfaceDropC, " °C")} cooler at peak.`,
    robots: { index: false },
  };
}

export default async function SharedPlan({ params }: Props) {
  const p = await getSharedProject((await params).shareId);
  if (!p) notFound();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-7xl flex-col gap-12 px-5 py-10">
        <header className="flex flex-col gap-2">
          <p className="text-sm text-muted">Shared garden plan</p>
          <h1 className="text-4xl">{p.name}</h1>
          <p className="text-muted">
            {spaceLabel[p.spaceType]} in {p.placeName}. {p.lengthM} m × {p.widthM} m, {p.sunHours} h of sun.
          </p>
        </header>
        <PlanReport project={p} />
        {p.beforeImageId && p.afterImageId ? (
          <section className="flex flex-col gap-4">
            <h2 className="text-xl">Before and after</h2>
            <BeforeAfter before={`/api/images/${p.beforeImageId}`} after={`/api/images/${p.afterImageId}`} />
          </section>
        ) : null}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line px-6 py-6">
          <p className="text-muted">Want a plan like this for your own space?</p>
          <ButtonLink href="/sign-up">Plan my space</ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
