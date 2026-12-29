export type SpaceType = "rooftop" | "terrace" | "balcony";
export type Side = "north" | "east" | "south" | "west" | "unknown";
export type Role = "shade" | "cover" | "edible" | "accent";
export type Category =
  | "herb"
  | "vegetable"
  | "succulent"
  | "flowering"
  | "foliage"
  | "grass"
  | "climber"
  | "shrub";

export interface Species {
  id: string;
  name: string;
  scientificName: string;
  category: Category;
  role: Role;
  edible: boolean;
  flowering: boolean;
  /** From the ASPCA toxic/non-toxic lists. Not listed → false. */
  petSafe: boolean;
  /** Direct sun hours it does well in, in a pot on a hot roof. */
  sunMin: number;
  sunMax: number;
  /** Hottest-month mean daily max (°C) it handles without heavy losses. */
  heatMaxC: number;
  /** Coldest-month mean daily min (°C) it handles. */
  coldMinC: number;
  /** 0 = needs daily water, 1 = skips a day, 2 = goes several days dry. */
  drought: 0 | 1 | 2;
  /** Peak-summer water per pot, litres per day. */
  waterLPerDay: number;
  /** 1 = set and forget, 3 = weekly care. */
  maintenance: 1 | 2 | 3;
  potLitres: number;
  /** Canopy footprint of one mature pot, m². */
  spreadM2: number;
  heightM: number;
  /** Plant + pot + potting mix, INR, typical Indian nursery price. */
  costInr: number;
  /** Shade and transpiration value, 1–5. */
  cooling: 1 | 2 | 3 | 4 | 5;
  /** Copes with heavy monsoon rain in a draining pot. */
  monsoonOk: boolean;
  care: string;
}

export interface ProjectPreferences {
  food: boolean;
  flowers: boolean;
  lowMaintenance: boolean;
  petSafe: boolean;
  /** Side the afternoon sun comes from; shade plants go there. */
  sunSide: Side;
}

export interface PlanInput {
  spaceType: SpaceType;
  lengthM: number;
  widthM: number;
  sunHours: number;
  floorsAbove: number;
  hasWaterTap: boolean;
  budgetInr: number;
  preferences: ProjectPreferences;
}

export interface FitReason {
  ok: boolean;
  text: string;
}

export interface PlanItem {
  speciesId: string;
  name: string;
  scientificName: string;
  role: Role;
  count: number;
  unitCostInr: number;
  score: number;
  reasons: FitReason[];
  care: string;
}

export interface Placement {
  speciesId: string;
  /** Centre, metres from the top-left corner. */
  x: number;
  y: number;
  /** Half-width and half-height of the footprint. Shade plants in the strip are stretched along it. */
  rx: number;
  ry: number;
}

export interface Zone {
  kind: "shade-strip" | "bed" | "walkway";
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CostLine {
  label: string;
  amountInr: number;
}

export interface CoolingEstimate {
  greenCoverPct: number;
  /** Peak surface temperature drop on the covered floor, °C range. */
  surfaceDropC: [number, number];
  /** Top-floor indoor air drop, °C range. Null for balconies and lower floors. */
  indoorDropC: [number, number] | null;
  /** Electricity saved on AC per year, kWh range. Null when indoorDropC is null. */
  acKwhSavedPerYear: [number, number] | null;
  hotDaysCounted: number;
}

export interface GardenPlan {
  engineVersion: string;
  items: PlanItem[];
  placements: Placement[];
  zones: Zone[];
  costs: CostLine[];
  totalCostInr: number;
  withinBudget: boolean;
  waterLPerDay: number;
  loadKgPerM2: number;
  cooling: CoolingEstimate;
  warnings: string[];
  rejected: { speciesId: string; name: string; reason: string }[];
}
