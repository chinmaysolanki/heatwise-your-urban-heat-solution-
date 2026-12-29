import { z } from "zod";
import { authed, ok, parseBody, route } from "@/lib/http";
import { acceptQuote } from "@/lib/services/quotes";

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed("homeowner");
  const { responseId } = await parseBody(req, z.object({ responseId: z.string().min(1).max(64) }));
  return ok(await acceptQuote(u.id, (await params).id, responseId));
});
