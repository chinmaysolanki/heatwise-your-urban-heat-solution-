import "server-only";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { newId } from "@/lib/ids";
import { getOwnedProject } from "./projects";

export async function requestQuote(userId: string, projectId: string, contactPhone: string, note: string) {
  const project = await getOwnedProject(userId, projectId);
  if (project.plan.items.length === 0) throw new HttpError(409, "This plan has no plants yet. Raise the budget first.");
  const db = await getDb();
  const [open] = await db
    .select({ id: schema.quoteRequest.id })
    .from(schema.quoteRequest)
    .where(and(eq(schema.quoteRequest.projectId, projectId), inArray(schema.quoteRequest.status, ["open", "quoted"])))
    .limit(1);
  if (open) throw new HttpError(409, "You already have an open quote request for this project");
  const [row] = await db
    .insert(schema.quoteRequest)
    .values({ id: newId(), projectId, userId, contactPhone, note })
    .returning();
  return row!;
}

/** Everything the homeowner sees about quotes on one project. */
export async function quotesForProject(userId: string, projectId: string) {
  await getOwnedProject(userId, projectId);
  const db = await getDb();
  return db.query.quoteRequest.findMany({
    where: eq(schema.quoteRequest.projectId, projectId),
    orderBy: desc(schema.quoteRequest.createdAt),
    with: { responses: { with: { installer: { columns: { name: true, email: true } } } } },
  });
}

/** Installer inbox: open/quoted requests, with only what an installer needs (no owner email). */
export async function installerInbox(installerId: string) {
  const db = await getDb();
  const rows = await db.query.quoteRequest.findMany({
    where: inArray(schema.quoteRequest.status, ["open", "quoted"]),
    orderBy: desc(schema.quoteRequest.createdAt),
    limit: 50,
    with: {
      project: {
        columns: { id: true, name: true, placeName: true, spaceType: true, areaM2: true, plan: true, budgetInr: true },
      },
      requester: { columns: { name: true } },
      responses: true,
    },
  });
  return rows.map((r) => ({
    ...r,
    // Phone is shared only after the installer has quoted.
    contactPhone: r.responses.some((x) => x.installerId === installerId) ? r.contactPhone : null,
    mine: r.responses.find((x) => x.installerId === installerId) ?? null,
    competing: r.responses.filter((x) => x.installerId !== installerId).length,
  }));
}

export async function respondToQuote(
  installerId: string,
  requestId: string,
  input: { priceInr: number; timelineDays: number; message: string },
) {
  const db = await getDb();
  const [req] = await db.select().from(schema.quoteRequest).where(eq(schema.quoteRequest.id, requestId)).limit(1);
  if (!req || !["open", "quoted"].includes(req.status)) throw new HttpError(404, "This request is closed or missing");
  if (req.userId === installerId) throw new HttpError(403, "You cannot quote on your own project");
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(schema.quoteResponse)
      .values({ id: newId(), requestId, installerId, ...input })
      .onConflictDoNothing()
      .returning();
    if (!row) throw new HttpError(409, "You already sent a quote for this request");
    await tx.update(schema.quoteRequest).set({ status: "quoted" }).where(eq(schema.quoteRequest.id, requestId));
    return row;
  });
}

export async function acceptQuote(userId: string, requestId: string, responseId: string) {
  const db = await getDb();
  const [req] = await db
    .select()
    .from(schema.quoteRequest)
    .where(and(eq(schema.quoteRequest.id, requestId), eq(schema.quoteRequest.userId, userId)))
    .limit(1);
  if (!req) throw new HttpError(404, "Quote request not found");
  if (req.status !== "quoted") throw new HttpError(409, "Nothing to accept yet");
  const [resp] = await db
    .select({ id: schema.quoteResponse.id })
    .from(schema.quoteResponse)
    .where(and(eq(schema.quoteResponse.id, responseId), eq(schema.quoteResponse.requestId, requestId)))
    .limit(1);
  if (!resp) throw new HttpError(404, "Quote not found");
  await db.update(schema.quoteRequest).set({ status: "accepted" }).where(eq(schema.quoteRequest.id, requestId));
  return { accepted: responseId };
}

export async function cancelQuote(userId: string, requestId: string) {
  const db = await getDb();
  const res = await db
    .update(schema.quoteRequest)
    .set({ status: "closed" })
    .where(
      and(eq(schema.quoteRequest.id, requestId), eq(schema.quoteRequest.userId, userId), ne(schema.quoteRequest.status, "accepted")),
    )
    .returning({ id: schema.quoteRequest.id });
  if (!res.length) throw new HttpError(404, "Quote request not found or already accepted");
}
