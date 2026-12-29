import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { authed, HttpError, ok, route } from "@/lib/http";
import { aiVisualsToday, getImage, saveImage } from "@/lib/services/images";
import { getOwnedProject } from "@/lib/services/projects";
import { aiDailyLimit, generateAfterImage, visualPrompt } from "@/lib/services/visual";

export const maxDuration = 120;

export const POST = route(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authed("homeowner");
  const id = (await params).id;
  const project = await getOwnedProject(u.id, id);
  if (!project.beforeImageId) throw new HttpError(409, "Upload a photo of the space first");
  if ((await aiVisualsToday(u.id)) >= aiDailyLimit())
    throw new HttpError(429, `You have used today's ${aiDailyLimit()} visuals. Try again tomorrow.`);
  const before = await getImage(project.beforeImageId);
  if (!before) throw new HttpError(409, "The uploaded photo is missing. Upload it again.");
  const after = await generateAfterImage(before.data, before.mimeType, visualPrompt(project.plan, project.spaceType));
  const imageId = await saveImage({ userId: u.id, projectId: id, kind: "after", data: after });
  const db = await getDb();
  await db.update(schema.project).set({ afterImageId: imageId }).where(eq(schema.project.id, id));
  return ok({ imageId }, 201);
});
