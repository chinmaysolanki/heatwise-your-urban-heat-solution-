import { UpstreamError } from "@/lib/climate/open-meteo";
import { authed, HttpError, ok, parseBody, route } from "@/lib/http";
import { createProject, listProjects } from "@/lib/services/projects";
import { projectInputSchema } from "@/lib/validation";

export const GET = route(async () => {
  const u = await authed("homeowner");
  return ok({ projects: await listProjects(u.id) });
});

export const POST = route(async (req: Request) => {
  const u = await authed("homeowner");
  const input = await parseBody(req, projectInputSchema);
  try {
    const p = await createProject(u.id, input);
    return ok({ id: p.id }, 201);
  } catch (e) {
    if (e instanceof UpstreamError)
      throw new HttpError(502, "We could not load climate data for this place. Try again in a minute.");
    throw e;
  }
});
