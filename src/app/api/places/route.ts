import { searchPlaces, UpstreamError } from "@/lib/climate/open-meteo";
import { authed, HttpError, ok, route } from "@/lib/http";

export const GET = route(async (req: Request) => {
  await authed();
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return ok({ places: [] });
  if (q.length > 80) throw new HttpError(400, "Search is too long");
  try {
    return ok({ places: await searchPlaces(q) });
  } catch (e) {
    if (e instanceof UpstreamError) throw new HttpError(502, "Place search is unavailable. Try again in a minute.");
    throw e;
  }
});
