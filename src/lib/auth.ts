import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getRawDb, schema } from "@/lib/db";

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
    : {};

const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const baseURL = process.env.BETTER_AUTH_URL || vercelUrl;

export const googleEnabled = Object.keys(google).length > 0;

function createAuth() {
  return betterAuth({
  appName: "HeatWise",
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
  // Preview deployments get their own URL; trust it alongside the main one.
  trustedOrigins: [baseURL, vercelUrl].filter((o): o is string => Boolean(o)),
  database: drizzleAdapter(getRawDb(), {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128, autoSignIn: true },
  socialProviders: google,
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24, cookieCache: { enabled: true, maxAge: 300 } },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "homeowner", input: true },
      city: { type: "string", required: false, input: true },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (u) => {
          // Only two roles exist; anything else silently becomes a homeowner.
          const role = (u as { role?: unknown }).role === "installer" ? "installer" : "homeowner";
          return { data: { ...u, role } };
        },
      },
      update: {
        // Role is chosen once at sign-up and cannot be changed through the auth API.
        before: async (u) => {
          const { role: _ignored, ...rest } = u as Record<string, unknown>;
          void _ignored;
          return { data: rest };
        },
      },
    },
  },
  rateLimit: { enabled: process.env.NODE_ENV === "production", window: 60, max: 30 },
  plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

/** Built lazily so importing this module (e.g. during `next build`) never opens a database. */
export function getAuth(): Auth {
  return (instance ??= createAuth());
}
