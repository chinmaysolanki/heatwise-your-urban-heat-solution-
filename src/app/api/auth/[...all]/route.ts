import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { dbReady } from "@/lib/db";

async function handle(req: Request, method: "GET" | "POST") {
  await dbReady();
  return toNextJsHandler(getAuth())[method](req);
}

export const GET = (req: Request) => handle(req, "GET");
export const POST = (req: Request) => handle(req, "POST");
