import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectWizard, type WizardValues } from "@/components/wizard/ProjectWizard";
import { HttpError } from "@/lib/http";
import { requireUser } from "@/lib/session";
import { getOwnedProject } from "@/lib/services/projects";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/projects/${id}/edit`);
  const p = await getOwnedProject(user.id, id).catch((e) => {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  });
  const [name, region, ...rest] = p.placeName.split(", ");
  const initial: WizardValues = {
    name: p.name,
    place: { name: name ?? p.placeName, region: region ?? null, country: rest.join(", "), latitude: p.latitude, longitude: p.longitude },
    spaceType: p.spaceType,
    lengthM: String(p.lengthM),
    widthM: String(p.widthM),
    sunHours: p.sunHours,
    floorAbove: p.floorsAbove > 0,
    hasWaterTap: p.hasWaterTap,
    budgetInr: String(p.budgetInr),
    ...p.preferences,
    measurement: p.measurement,
  };
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href={`/projects/${id}`} className="text-sm text-muted hover:text-ink">
          Back to plan
        </Link>
        <h1 className="mt-2 text-3xl">Edit {p.name}</h1>
      </div>
      <ProjectWizard initial={initial} projectId={id} />
    </div>
  );
}
