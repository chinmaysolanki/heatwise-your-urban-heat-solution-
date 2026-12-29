import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { newId } from "@/lib/ids";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Checks magic bytes, not just the declared type. */
export function sniffImageType(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return "image/webp";
  return null;
}

export async function saveImage(opts: {
  userId: string;
  projectId: string;
  kind: "before" | "after";
  data: Buffer;
}): Promise<string> {
  if (opts.data.length > MAX_IMAGE_BYTES) throw new HttpError(413, "Photo is larger than 4 MB");
  const mimeType = sniffImageType(opts.data);
  if (!mimeType || !ALLOWED.has(mimeType)) throw new HttpError(415, "Use a JPEG, PNG or WebP photo");
  const db = await getDb();
  const id = newId();
  await db.insert(schema.image).values({ id, ...opts, mimeType, bytes: opts.data.length });
  return id;
}

export async function getImage(id: string) {
  const db = await getDb();
  const [row] = await db.select().from(schema.image).where(eq(schema.image.id, id)).limit(1);
  return row ?? null;
}

export async function aiVisualsToday(userId: string): Promise<number> {
  const db = await getDb();
  const since = new Date(Date.now() - 86_400_000);
  const [r] = await db
    .select({ n: count() })
    .from(schema.image)
    .where(and(eq(schema.image.userId, userId), eq(schema.image.kind, "after"), gte(schema.image.createdAt, since)));
  return r?.n ?? 0;
}
