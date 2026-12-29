import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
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
          <h1 className="text-3xl">Your projects</h1>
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
        <ul className="divide-y divide-line border-y border-line">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="grid gap-1 px-2 py-4 transition-colors hover:bg-surface sm:grid-cols-[2fr_1fr_1fr_1fr] sm:items-center sm:gap-4"
              >
                <span>
                  <span className="block font-medium">{p.name}</span>
                  <span className="block text-sm text-muted">
                    {spaceLabel[p.spaceType]} in {p.placeName.split(",")[0]}, {p.areaM2.toFixed(0)} m²
                  </span>
                </span>
                <span className="text-sm">
                  <span className="text-cool tabular">{range(p.plan.cooling.surfaceDropC, " °C")}</span>
                  <span className="text-faint"> cooler floor</span>
                </span>
                <span className="text-sm tabular">{inr(p.plan.totalCostInr)}</span>
                <span className="text-sm text-faint">
                  Updated {p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
