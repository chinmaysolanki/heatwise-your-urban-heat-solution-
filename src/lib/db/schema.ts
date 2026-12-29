import { relations, sql } from "drizzle-orm";
import {
  boolean,
  customType,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { ClimateSummary } from "@/lib/climate/types";
import type { GardenPlan, ProjectPreferences } from "@/lib/engine/types";
import type { Measurement } from "@/lib/measure/types";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updated = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ---------- Auth (shape required by better-auth) ---------- */

export const userRole = pgEnum("user_role", ["homeowner", "installer"]);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: userRole("role").notNull().default("homeowner"),
  city: text("city"),
  createdAt: created(),
  updatedAt: updated(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: created(),
  updatedAt: updated(),
});

/* ---------- Domain ---------- */

export const spaceType = pgEnum("space_type", ["rooftop", "terrace", "balcony"]);
export const quoteStatus = pgEnum("quote_status", ["open", "quoted", "accepted", "closed"]);
export const imageKind = pgEnum("image_kind", ["before", "after"]);

export const project = pgTable(
  "project",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    placeName: text("place_name").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    spaceType: spaceType("space_type").notNull(),
    lengthM: doublePrecision("length_m").notNull(),
    widthM: doublePrecision("width_m").notNull(),
    areaM2: doublePrecision("area_m2").notNull(),
    sunHours: integer("sun_hours").notNull(),
    floorsAbove: integer("floors_above").notNull().default(0),
    hasWaterTap: boolean("has_water_tap").notNull(),
    budgetInr: integer("budget_inr").notNull(),
    preferences: jsonb("preferences").$type<ProjectPreferences>().notNull(),
    measurement: jsonb("measurement").$type<Measurement | null>(),
    climate: jsonb("climate").$type<ClimateSummary>().notNull(),
    plan: jsonb("plan").$type<GardenPlan>().notNull(),
    shareId: text("share_id").unique(),
    beforeImageId: text("before_image_id"),
    afterImageId: text("after_image_id"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index("project_user_idx").on(t.userId, t.createdAt)],
);

export const image = pgTable(
  "image",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    projectId: text("project_id").references(() => project.id, { onDelete: "cascade" }),
    kind: imageKind("kind").notNull(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    data: bytea("data").notNull(),
    createdAt: created(),
  },
  (t) => [index("image_user_kind_idx").on(t.userId, t.kind, t.createdAt)],
);

export const quoteRequest = pgTable(
  "quote_request",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    contactPhone: text("contact_phone").notNull(),
    note: text("note").notNull().default(""),
    status: quoteStatus("status").notNull().default("open"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    uniqueIndex("quote_request_one_open_per_project")
      .on(t.projectId)
      .where(sql`status in ('open','quoted')`),
    index("quote_request_status_idx").on(t.status, t.createdAt),
  ],
);

export const quoteResponse = pgTable(
  "quote_response",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id")
      .notNull()
      .references(() => quoteRequest.id, { onDelete: "cascade" }),
    installerId: text("installer_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    priceInr: integer("price_inr").notNull(),
    timelineDays: integer("timeline_days").notNull(),
    message: text("message").notNull(),
    createdAt: created(),
  },
  (t) => [uniqueIndex("quote_response_one_per_installer").on(t.requestId, t.installerId)],
);

export const climateCache = pgTable("climate_cache", {
  key: text("key").primaryKey(),
  summary: jsonb("summary").$type<ClimateSummary>().notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- Relations ---------- */

export const projectRelations = relations(project, ({ one, many }) => ({
  owner: one(user, { fields: [project.userId], references: [user.id] }),
  quoteRequests: many(quoteRequest),
}));

export const quoteRequestRelations = relations(quoteRequest, ({ one, many }) => ({
  project: one(project, { fields: [quoteRequest.projectId], references: [project.id] }),
  requester: one(user, { fields: [quoteRequest.userId], references: [user.id] }),
  responses: many(quoteResponse),
}));

export const quoteResponseRelations = relations(quoteResponse, ({ one }) => ({
  request: one(quoteRequest, { fields: [quoteResponse.requestId], references: [quoteRequest.id] }),
  installer: one(user, { fields: [quoteResponse.installerId], references: [user.id] }),
}));
