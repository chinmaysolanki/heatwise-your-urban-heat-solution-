import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getClimate } from "@/lib/climate/open-meteo";
import { getDb, schema } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { newId } from "@/lib/ids";
import { buildPlan } from "@/lib/engine/plan";
import type { PlanInput } from "@/lib/engine/types";
import type { ProjectInput } from "@/lib/validation";

export type ProjectRow = typeof schema.project.$inferSelect;

const toPlanInput = (p: Pick<ProjectRow, keyof PlanInput>): PlanInput => ({
  spaceType: p.spaceType,
  lengthM: p.lengthM,
  widthM: p.widthM,
  sunHours: p.sunHours,
  floorsAbove: p.floorsAbove,
  hasWaterTap: p.hasWaterTap,
  budgetInr: p.budgetInr,
  preferences: p.preferences,
});

export async function createProject(userId: string, input: ProjectInput): Promise<ProjectRow> {
  const climate = await getClimate(input.latitude, input.longitude);
  const base = { ...input, areaM2: input.measurement?.areaM2 ?? input.lengthM * input.widthM };
  const plan = buildPlan(toPlanInput(base), climate);
  const db = await getDb();
  const [row] = await db
    .insert(schema.project)
    .values({ id: newId(), userId, ...base, climate, plan })
    .returning();
  return row!;
}

export async function listProjects(userId: string) {
  const db = await getDb();
  return db
    .select({
      id: schema.project.id,
      name: schema.project.name,
      placeName: schema.project.placeName,
      spaceType: schema.project.spaceType,
      areaM2: schema.project.areaM2,
      lengthM: schema.project.lengthM,
      widthM: schema.project.widthM,
      plan: schema.project.plan,
      updatedAt: schema.project.updatedAt,
    })
    .from(schema.project)
    .where(eq(schema.project.userId, userId))
    .orderBy(desc(schema.project.updatedAt));
}

/** Owner-scoped read. Missing and not-yours both return 404 so ids cannot be probed. */
export async function getOwnedProject(userId: string, id: string): Promise<ProjectRow> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(schema.project)
    .where(and(eq(schema.project.id, id), eq(schema.project.userId, userId)))
    .limit(1);
  if (!row) throw new HttpError(404, "Project not found");
  return row;
}

export async function getSharedProject(shareId: string): Promise<ProjectRow | null> {
  const db = await getDb();
  const [row] = await db.select().from(schema.project).where(eq(schema.project.shareId, shareId)).limit(1);
  return row ?? null;
}

export async function updateProject(userId: string, id: string, patch: Partial<ProjectInput>): Promise<ProjectRow> {
  const current = await getOwnedProject(userId, id);
  const next = { ...current, ...patch };
  const moved = patch.latitude !== undefined || patch.longitude !== undefined;
  const climate = moved ? await getClimate(next.latitude, next.longitude) : current.climate;
  const areaM2 = next.measurement?.areaM2 ?? next.lengthM * next.widthM;
  const plan = buildPlan(toPlanInput(next), climate);
  const db = await getDb();
  const [row] = await db
    .update(schema.project)
    .set({ ...patch, areaM2, climate, plan })
    .where(and(eq(schema.project.id, id), eq(schema.project.userId, userId)))
    .returning();
  return row!;
}

export async function deleteProject(userId: string, id: string): Promise<void> {
  await getOwnedProject(userId, id);
  const db = await getDb();
  await db.delete(schema.project).where(and(eq(schema.project.id, id), eq(schema.project.userId, userId)));
}

export async function setSharing(userId: string, id: string, enabled: boolean): Promise<string | null> {
  const p = await getOwnedProject(userId, id);
  const shareId = enabled ? (p.shareId ?? newId(12)) : null;
  const db = await getDb();
  await db.update(schema.project).set({ shareId }).where(eq(schema.project.id, id));
  return shareId;
}
