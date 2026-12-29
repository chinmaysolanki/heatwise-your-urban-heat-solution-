import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { PlanThumb } from "@/components/plan/PlanView";
import { ButtonLink } from "@/components/ui/Button";
import { inr, range, spaceLabel } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { listProjects } from "@/lib/services/projects";

export const metadata: Metadata = { title: "Your projects" };

export default async function Dashboard() {
  const user = await requireUser("/dashboard");
  if (user.role === "installer") redirect("/installer");
  const projects = await listProjects(user.id);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Your projects</h1>
          <p className="mt-1 text-muted">Hi {user.name.split(" ")[0]}. Open a plan to change it, share it or get quotes.</p>
        </div>
        <ButtonLink href="/projects/new">
          <Plus className="h-4 w-4" aria-hidden />
          New project
        </ButtonLink>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-line-strong px-8 py-14">
          <h2 className="text-xl">No projects yet</h2>
          <p className="max-w-[52ch] text-muted">
            Tell us where your space is and how big it is. You get a plant plan, a layout, costs and a cooling estimate.
          </p>
          <ButtonLink href="/projects/new">Plan my first space</ButtonLink>
        </div>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`} className="group flex flex-col gap-4">
                <span className="grid aspect-[16/10] place-items-center bg-surface p-5 transition-colors group-hover:bg-raised">
                  <PlanThumb plan={p.plan} lengthM={p.lengthM} widthM={p.widthM} />
                </span>
                <span className="flex items-start justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-medium">{p.name}</span>
                    <span className="block text-sm text-muted">
                      {spaceLabel[p.spaceType]} in {p.placeName.split(",")[0]}, {p.areaM2.toFixed(0)} m²
                    </span>
                    <span className="block text-sm text-faint">
                      Updated {p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="readout block text-lg text-cool">{range(p.plan.cooling.surfaceDropC, " °C")}</span>
                    <span className="block text-sm text-muted">cooler floor</span>
                    <span className="block text-sm tabular">{inr(p.plan.totalCostInr)}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
