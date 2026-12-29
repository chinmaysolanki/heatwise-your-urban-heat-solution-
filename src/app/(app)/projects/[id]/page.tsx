import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlanReport } from "@/components/plan/PlanReport";
import { ProjectActions } from "@/components/project/ProjectActions";
import { QuotePanel, type QuoteView } from "@/components/project/QuotePanel";
import { VisualPanel } from "@/components/project/VisualPanel";
import { spaceLabel } from "@/lib/format";
import { HttpError } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { getOwnedProject } from "@/lib/services/projects";
import { quotesForProject } from "@/lib/services/quotes";
import { aiVisualsEnabled } from "@/lib/services/visual";

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  const user = await requireUser(`/projects/${id}`);
  try {
    return { user, project: await getOwnedProject(user.id, id) };
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { project } = await load((await params).id);
  return { title: project.name };
}

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const { user, project } = await load(id);
  const requests = await quotesForProject(user.id, id);
  const quoteViews: QuoteView[] = requests.map((r) => ({
    id: r.id,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    contactPhone: r.contactPhone,
    responses: r.responses.map((x) => ({
      id: x.id,
      priceInr: x.priceInr,
      timelineDays: x.timelineDays,
      message: x.message,
      installerName: x.installer.name,
    })),
  }));

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-5">
        <Link href="/dashboard" className="no-print text-sm text-muted hover:text-ink">
          All projects
        </Link>
        <div>
          <h1 className="text-4xl">{project.name}</h1>
          <p className="mt-2 text-muted">
            {spaceLabel[project.spaceType]} in {project.placeName}. {project.lengthM} m × {project.widthM} m,{" "}
            {project.sunHours} h of sun.
          </p>
        </div>
        <ProjectActions id={project.id} initialShareId={project.shareId} />
      </header>
      <PlanReport project={project} />
      <VisualPanel
        projectId={project.id}
        beforeImageId={project.beforeImageId}
        afterImageId={project.afterImageId}
        aiEnabled={aiVisualsEnabled()}
      />
      <QuotePanel projectId={project.id} requests={quoteViews} hasPlants={project.plan.items.length > 0} />
    </div>
  );
}
