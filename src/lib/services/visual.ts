import "server-only";
import OpenAI, { toFile } from "openai";
import { HttpError } from "@/lib/http";
import type { GardenPlan, SpaceType } from "@/lib/engine/types";

export const aiVisualsEnabled = () => Boolean(process.env.OPENAI_API_KEY);
export const aiDailyLimit = () => Number(process.env.AI_VISUALS_PER_DAY ?? 5);

/** Builds the edit prompt from the plan, so the picture shows what we actually recommend. */
export function visualPrompt(plan: GardenPlan, spaceType: SpaceType): string {
  const plants = plan.items
    .slice()
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((i) => `${i.count} × ${i.name} (${i.scientificName})`)
    .join("; ");
  return [
    `Photorealistic edit of this exact ${spaceType}. Keep the camera angle, walls, railings, floor, sky and lighting unchanged.`,
    `Add a container garden in plain terracotta and grey pots: ${plants}.`,
    `Tall plants go along one edge to cast shade; low plants fill beds; leave a clear 1 m walkway.`,
    `Daytime in an Indian city in summer. No people, no text, no furniture beyond pots and a simple trellis.`,
  ].join(" ");
}

export async function generateAfterImage(before: Buffer, mimeType: string, prompt: string): Promise<Buffer> {
  if (!aiVisualsEnabled()) throw new HttpError(503, "AI visuals are not set up on this server");
  const client = new OpenAI({ timeout: 120_000, maxRetries: 1 });
  try {
    const res = await client.images.edit({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
      image: await toFile(before, `before.${mimeType.split("/")[1]}`, { type: mimeType }),
      prompt,
      size: "1536x1024",
      quality: "medium",
      output_format: "jpeg",
      n: 1,
    });
    const b64 = res.data?.[0]?.b64_json;
    if (!b64) throw new Error("Image service returned no image");
    return Buffer.from(b64, "base64");
  } catch (err) {
    if (err instanceof OpenAI.APIError && err.status === 400)
      throw new HttpError(422, "The image service could not use this photo. Try a clearer daytime photo.");
    throw new HttpError(502, `Image service failed: ${(err as Error).message}`);
  }
}
