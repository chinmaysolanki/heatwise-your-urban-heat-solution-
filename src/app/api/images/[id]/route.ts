import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { HttpError, route } from "@/lib/http";
import { getUser } from "@/lib/session";
import { getImage } from "@/lib/services/images";

/** Served to the owner, or to anyone when the project is shared. */
export const GET = route(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const img = await getImage((await params).id);
  if (!img) throw new HttpError(404, "Image not found");
  const user = await getUser();
  let allowed = user?.id === img.userId;
  if (!allowed && img.projectId) {
    const db = await getDb();
    const [p] = await db
      .select({ shareId: schema.project.shareId })
      .from(schema.project)
      .where(eq(schema.project.id, img.projectId))
      .limit(1);
    allowed = Boolean(p?.shareId);
  }
  if (!allowed) throw new HttpError(404, "Image not found");
  return new Response(new Uint8Array(img.data), {
    headers: {
      "content-type": img.mimeType,
      "content-length": String(img.bytes),
      "cache-control": "private, max-age=86400, immutable",
      "x-content-type-options": "nosniff",
    },
  });
});
