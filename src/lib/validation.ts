import { z } from "zod";

const point = z.object({ x: z.number().finite().min(0).max(20000), y: z.number().finite().min(0).max(20000) });
/** Camera scan corners in metres, relative to where the scan started, so they can be negative. */
const floorPoint = z.object({ x: z.number().finite().min(-200).max(200), y: z.number().finite().min(-200).max(200) });

export const preferencesSchema = z.object({
  food: z.boolean(),
  flowers: z.boolean(),
  lowMaintenance: z.boolean(),
  petSafe: z.boolean(),
  sunSide: z.enum(["north", "east", "south", "west", "unknown"]),
});

export const measurementSchema = z.object({
  method: z.enum(["manual", "photo", "ar"]),
  referencePx: z.tuple([point, point]).optional(),
  referenceLengthM: z.number().positive().max(20).optional(),
  outlinePx: z.array(point).min(3).max(40).optional(),
  outlineM: z.array(floorPoint).min(3).max(40).optional(),
  closureM: z.number().min(0).max(20).optional(),
  tapeScale: z.number().min(0.9).max(1.1).optional(),
  areaM2: z.number().positive().max(2000),
  lengthM: z.number().min(1).max(60),
  widthM: z.number().min(1).max(60),
});

export const projectInputSchema = z.object({
  name: z.string().trim().min(1, "Give the project a name").max(80),
  placeName: z.string().trim().min(2).max(160),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  spaceType: z.enum(["rooftop", "terrace", "balcony"]),
  lengthM: z.number().min(1, "At least 1 m").max(60, "At most 60 m"),
  widthM: z.number().min(1, "At least 1 m").max(60, "At most 60 m"),
  sunHours: z.number().int().min(0).max(12),
  floorsAbove: z.number().int().min(0).max(50),
  hasWaterTap: z.boolean(),
  budgetInr: z.number().int().min(1000, "Minimum ₹1,000").max(5_000_000),
  preferences: preferencesSchema,
  measurement: measurementSchema.nullable(),
});
export type ProjectInput = z.infer<typeof projectInputSchema>;

export const projectPatchSchema = projectInputSchema.partial();

export const quoteRequestSchema = z.object({
  contactPhone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{8,20}$/, "Enter a phone number with 8–15 digits"),
  note: z.string().trim().max(1000).default(""),
});

export const quoteResponseSchema = z.object({
  priceInr: z.number().int().min(500).max(10_000_000),
  timelineDays: z.number().int().min(1).max(365),
  message: z.string().trim().min(10, "Tell the homeowner what is included").max(1500),
});
