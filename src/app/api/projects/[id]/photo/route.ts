import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { authed, HttpError, ok, route } from "@/lib/http";
import { MAX_IMAGE_BYTES, saveImage } from "@/lib/services/images";
import { getOwnedProject } from "@/lib/services/projects";

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed("homeowner");
  const id = (await params).id;
  await getOwnedProject(u.id, id);
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_IMAGE_BYTES + 1024) throw new HttpError(413, "Photo is larger than 4 MB");
  const data = Buffer.from(await req.arrayBuffer());
  const imageId = await saveImage({ userId: u.id, projectId: id, kind: "before", data });
  const db = await getDb();
  await db.update(schema.project).set({ beforeImageId: imageId, afterImageId: null }).where(eq(schema.project.id, id));
  return ok({ imageId }, 201);
});
