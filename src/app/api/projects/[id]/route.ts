import { authed, ok, parseBody, route } from "@/lib/http";
import { deleteProject, getOwnedProject, updateProject } from "@/lib/services/projects";
import { projectPatchSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => {
  const u = await authed("homeowner");
  return ok({ project: await getOwnedProject(u.id, (await params).id) });
});

export const PATCH = route(async (req: Request, { params }: Ctx) => {
  const u = await authed("homeowner");
  const patch = await parseBody(req, projectPatchSchema);
  const p = await updateProject(u.id, (await params).id, patch);
  return ok({ project: p });
});

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  const u = await authed("homeowner");
  await deleteProject(u.id, (await params).id);
  return new Response(null, { status: 204 });
});
