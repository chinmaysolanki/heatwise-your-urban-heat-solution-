import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { dbReady } from "@/lib/db";

export type Role = "homeowner" | "installer";
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const h = await headers(); // first, so pages using this are always rendered per request
  await dbReady();
  const s = await getAuth().api.getSession({ headers: h });
  if (!s) return null;
  const u = s.user as typeof s.user & { role?: string };
  return { id: u.id, name: u.name, email: u.email, role: u.role === "installer" ? "installer" : "homeowner" };
});

export async function requireUser(next = "/dashboard"): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return u;
}
