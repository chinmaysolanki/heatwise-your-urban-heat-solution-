import { authed, ok, parseBody, route } from "@/lib/http";
import { respondToQuote } from "@/lib/services/quotes";
import { quoteResponseSchema } from "@/lib/validation";

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed("installer");
  const body = await parseBody(req, quoteResponseSchema);
  return ok({ response: await respondToQuote(u.id, (await params).id, body) }, 201);
});
