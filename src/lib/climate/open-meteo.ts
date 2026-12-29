import "server-only";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { lastFullYear, summarizeDaily } from "./summarize";
import type { ClimateSummary, Place } from "./types";

const ARCHIVE = () => process.env.OPEN_METEO_ARCHIVE_URL || "https://archive-api.open-meteo.com";
const GEOCODING = () => process.env.OPEN_METEO_GEOCODING_URL || "https://geocoding-api.open-meteo.com";
const CACHE_DAYS = 30;

const nullableNums = z.array(z.number().nullable());
const archiveResponse = z.object({
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_max: nullableNums,
    temperature_2m_min: nullableNums,
    precipitation_sum: nullableNums,
    sunshine_duration: nullableNums,
    relative_humidity_2m_mean: nullableNums.optional(),
  }),
});

const geocodeResponse = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .optional(),
});

export class UpstreamError extends Error {}

async function fetchJson(url: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { accept: "application/json" } });
  } catch (err) {
    throw new UpstreamError(`Climate service unreachable: ${(err as Error).message}`);
  }
  if (!res.ok) throw new UpstreamError(`Climate service returned ${res.status}`);
  return res.json();
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL("/v1/search", GEOCODING());
  url.searchParams.set("name", query);
  url.searchParams.set("count", "6");
  url.searchParams.set("language", "en");
  const parsed = geocodeResponse.parse(await fetchJson(url.toString()));
  return (parsed.results ?? []).map((r) => ({
    name: r.name,
    region: r.admin1 ?? null,
    country: r.country ?? "",
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

/** Cache key rounds to ~11 km so neighbouring addresses share one upstream call. */
export const climateCacheKey = (lat: number, lon: number, year: string) =>
  `${lat.toFixed(1)},${lon.toFixed(1)}:${year}`;

export async function getClimate(lat: number, lon: number, now = new Date()): Promise<ClimateSummary> {
  const { start, end } = lastFullYear(now);
  const key = climateCacheKey(lat, lon, start.slice(0, 4));
  const db = await getDb();

  const [hit] = await db.select().from(schema.climateCache).where(eq(schema.climateCache.key, key)).limit(1);
  if (hit && now.getTime() - hit.fetchedAt.getTime() < CACHE_DAYS * 86_400_000) return hit.summary;

  const url = new URL("/v1/archive", ARCHIVE());
  url.searchParams.set("latitude", lat.toFixed(4));
  url.searchParams.set("longitude", lon.toFixed(4));
  url.searchParams.set("start_date", start);
  url.searchParams.set("end_date", end);
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,precipitation_sum,sunshine_duration,relative_humidity_2m_mean",
  );
  url.searchParams.set("timezone", "auto");

  const parsed = archiveResponse.safeParse(await fetchJson(url.toString()));
  if (!parsed.success) throw new UpstreamError("Climate service sent data in an unexpected shape");
  const summary = summarizeDaily(parsed.data.daily);

  await db
    .insert(schema.climateCache)
    .values({ key, summary, fetchedAt: now })
    .onConflictDoUpdate({ target: schema.climateCache.key, set: { summary, fetchedAt: now } });
  return summary;
}
