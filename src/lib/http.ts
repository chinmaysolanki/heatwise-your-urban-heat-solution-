import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser, type SessionUser } from "@/lib/session";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const ok = <T>(data: T, status = 200) => NextResponse.json(data, { status });

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Request body must be JSON");
  }
  const r = schema.safeParse(raw);
  if (!r.success) throw new HttpError(422, "Some fields need fixing", z.flattenError(r.error).fieldErrors);
  return r.data;
}

export async function authed(role?: SessionUser["role"]): Promise<SessionUser> {
  const u = await getUser();
  if (!u) throw new HttpError(401, "Sign in to continue");
  if (role && u.role !== role) throw new HttpError(403, "Your account type cannot do this");
  return u;
}

/** Wraps a route handler: maps HttpError to JSON, hides everything else behind a 500 with a request id. */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError)
        return NextResponse.json({ error: err.message, details: err.details }, { status: err.status });
      const id = crypto.randomUUID().slice(0, 8);
      console.error(`[${id}]`, err);
      return NextResponse.json({ error: `Something broke on our side (ref ${id}). Try again.` }, { status: 500 });
    }
  };
}
