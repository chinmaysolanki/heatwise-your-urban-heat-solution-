import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProjectWizard } from "@/components/wizard/ProjectWizard";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New project" };

export default async function NewProject() {
  const user = await requireUser("/projects/new");
  if (user.role === "installer") redirect("/installer");
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-4xl">New project</h1>
      <ProjectWizard />
    </div>
  );
}
