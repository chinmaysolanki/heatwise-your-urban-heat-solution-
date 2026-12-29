import { authed, ok, parseBody, route } from "@/lib/http";
import { quotesForProject, requestQuote } from "@/lib/services/quotes";
import { quoteRequestSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => {
  const u = await authed("homeowner");
  return ok({ requests: await quotesForProject(u.id, (await params).id) });
});

export const POST = route(async (req: Request, { params }: Ctx) => {
  const u = await authed("homeowner");
  const body = await parseBody(req, quoteRequestSchema);
  const r = await requestQuote(u.id, (await params).id, body.contactPhone, body.note);
  return ok({ request: r }, 201);
});
