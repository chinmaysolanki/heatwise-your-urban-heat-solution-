import { authed, ok, route } from "@/lib/http";
import { cancelQuote } from "@/lib/services/quotes";

export const POST = route(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed("homeowner");
  await cancelQuote(u.id, (await params).id);
  return ok({ cancelled: true });
});
