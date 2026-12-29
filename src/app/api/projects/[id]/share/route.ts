import { z } from "zod";
import { authed, ok, parseBody, route } from "@/lib/http";
import { setSharing } from "@/lib/services/projects";

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed("homeowner");
  const { enabled } = await parseBody(req, z.object({ enabled: z.boolean() }));
  return ok({ shareId: await setSharing(u.id, (await params).id, enabled) });
});
