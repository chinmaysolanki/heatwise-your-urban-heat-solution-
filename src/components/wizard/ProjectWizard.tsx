"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Check, MapPin, Ruler, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Choice, Field, Input } from "@/components/ui/Field";
import { SpaceTwin } from "@/components/plan/SpaceTwin";
import { ArMeasure } from "./ArMeasure";
import { PhotoMeasure } from "./PhotoMeasure";
import type { Place } from "@/lib/climate/types";
import type { Side, SpaceType } from "@/lib/engine/types";
import type { Measurement } from "@/lib/measure/types";
import { inr } from "@/lib/format";
import type { ProjectInput } from "@/lib/validation";

export interface WizardValues {
  name: string;
  place: Place | null;
  spaceType: SpaceType;
  lengthM: string;
  widthM: string;
  sunHours: number;
  floorAbove: boolean;
  hasWaterTap: boolean;
  budgetInr: string;
  food: boolean;
  flowers: boolean;
  lowMaintenance: boolean;
  petSafe: boolean;
  sunSide: Side;
  measurement: Measurement | null;
}

export const EMPTY: WizardValues = {
  name: "",
  place: null,
  spaceType: "rooftop",
  lengthM: "",
  widthM: "",
  sunHours: 7,
  floorAbove: false,
  hasWaterTap: true,
  budgetInr: "50000",
  food: false,
  flowers: false,
  lowMaintenance: true,
  petSafe: false,
  sunSide: "west",
  measurement: null,
};

const STEPS = ["Place", "Space", "Sun and water", "Goals and budget"] as const;
const DRAFT_KEY = "heatwise:new-project-draft";

const NO_PLANTS: never[] = [];

type Errors = Partial<Record<string, string>>;

function validateStep(step: number, v: WizardValues): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!v.name.trim()) e.name = "Give the project a name";
    if (!v.place) e.place = "Search for your area and pick it from the list";
  }
  if (step === 1) {
    const L = Number(v.lengthM);
    const W = Number(v.widthM);
    if (!(L >= 1 && L <= 60)) e.lengthM = "Enter a length from 1 to 60 m";
    if (!(W >= 1 && W <= 60)) e.widthM = "Enter a width from 1 to 60 m";
  }
  if (step === 3) {
    const b = Number(v.budgetInr);
    if (!(Number.isInteger(b) && b >= 1000)) e.budgetInr = "Enter a budget of at least ₹1,000";
  }
  return e;
}

function toInput(v: WizardValues): ProjectInput {
  return {
    name: v.name.trim(),
    placeName: [v.place!.name, v.place!.region, v.place!.country].filter(Boolean).join(", "),
    latitude: v.place!.latitude,
    longitude: v.place!.longitude,
    spaceType: v.spaceType,
    lengthM: Number(v.lengthM),
    widthM: Number(v.widthM),
    sunHours: v.sunHours,
    floorsAbove: v.spaceType === "rooftop" ? 0 : v.floorAbove ? 1 : 0,
    hasWaterTap: v.hasWaterTap,
    budgetInr: Number(v.budgetInr),
    preferences: { food: v.food, flowers: v.flowers, lowMaintenance: v.lowMaintenance, petSafe: v.petSafe, sunSide: v.sunSide },
    measurement:
      v.measurement && Number(v.lengthM) === v.measurement.lengthM && Number(v.widthM) === v.measurement.widthM
        ? v.measurement
        : { method: "manual", areaM2: Number(v.lengthM) * Number(v.widthM), lengthM: Number(v.lengthM), widthM: Number(v.widthM) },
  };
}

function PlaceSearch({ value, onPick, error }: { value: Place | null; onPick: (p: Place) => void; error?: string }) {
  const [q, setQ] = useState(value ? value.name : "");
  const [results, setResults] = useState<Place[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "empty">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function search(text: string) {
    setQ(text);
    clearTimeout(timer.current);
    if (text.trim().length < 2) {
      setResults([]);
      setStatus("idle");
      return;
    }
    timer.current = setTimeout(async () => {
      setStatus("loading");
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(text.trim())}`);
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { places: Place[] };
        setResults(data.places);
        setStatus(data.places.length ? "idle" : "empty");
      } catch {
        setStatus("error");
      }
    }, 300);
  }

  return (
    <Field
      label="Area or city"
      htmlFor="place"
      error={error}
      hint={
        value ? (
          <span className="inline-flex items-center gap-1.5 text-cool">
            <Check className="h-3.5 w-3.5" aria-hidden /> {[value.name, value.region, value.country].filter(Boolean).join(", ")}
          </span>
        ) : (
          "We use this for climate data only."
        )
      }
    >
      <div className="relative">
        <Input
          id="place"
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder="e.g. Indiranagar, Bengaluru"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="place-results"
        />
        {status === "loading" ? <span className="absolute right-3 top-2.5 text-sm text-faint">Searching…</span> : null}
        {results.length > 0 ? (
          <ul id="place-results" role="listbox" className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-line-strong bg-raised shadow-lg shadow-black/40">
            {results.map((p) => (
              <li key={`${p.latitude},${p.longitude}`} role="option" aria-selected={false}>
                <button
                  type="button"
                  className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-line"
                  onClick={() => {
                    onPick(p);
                    setQ(p.name);
                    setResults([]);
                  }}
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden />
                  <span>
                    {p.name}
                    <span className="text-muted">{[p.region, p.country].filter(Boolean).map((s) => `, ${s}`).join("")}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {status === "empty" ? <p className="text-sm text-warn">No places match. Try the nearest city.</p> : null}
      {status === "error" ? <p className="text-sm text-danger">Place search is not responding. Try again.</p> : null}
    </Field>
  );
}

export function ProjectWizard({
  initial = EMPTY,
  projectId,
}: {
  initial?: WizardValues;
  projectId?: string;
}) {
  const router = useRouter();
  const editing = Boolean(projectId);
  const [v, setV] = useState<WizardValues>(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [sizeMode, setSizeMode] = useState<"manual" | "ar" | "photo">(initial.measurement?.method === "photo" ? "photo" : "manual");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Restore an unfinished new-project draft.
  useEffect(() => {
    if (editing) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from storage
      if (raw) setV({ ...EMPTY, ...(JSON.parse(raw) as Partial<WizardValues>) });
    } catch {
      /* storage blocked: start fresh */
    }
  }, [editing]);

  useEffect(() => {
    if (editing) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(v));
    } catch {
      /* ignore */
    }
  }, [v, editing]);

  const set = <K extends keyof WizardValues>(k: K, val: WizardValues[K]) => setV((s) => ({ ...s, [k]: val }));

  function go(to: number) {
    if (to > step) {
      for (let s = step; s < to; s++) {
        const e = validateStep(s, v);
        if (Object.keys(e).length) {
          setErrors(e);
          setStep(s);
          return;
        }
      }
    }
    setErrors({});
    setStep(to);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  async function submit() {
    for (let s = 0; s < STEPS.length; s++) {
      const e = validateStep(s, v);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    setServerError(null);
    setBusy(editing ? "Updating your plan…" : "Fetching a year of climate data and building your plan…");
    try {
      const res = await fetch(editing ? `/api/projects/${projectId}` : "/api/projects", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toInput(v)),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string; details?: Record<string, string[]> };
      if (!res.ok) {
        if (data.details) setErrors(Object.fromEntries(Object.entries(data.details).map(([k, m]) => [k, m[0] ?? "Check this"])));
        throw new Error(data.error ?? "Could not save the plan");
      }
      const id = projectId ?? data.id!;
      if (photo) {
        setBusy("Uploading your photo…");
        const up = await fetch(`/api/projects/${id}/photo`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: photo });
        if (!up.ok) console.warn("photo upload failed", up.status);
      }
      if (!editing) {
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          /* ignore */
        }
      }
      router.push(`/projects/${id}`);
      router.refresh();
    } catch (err) {
      setServerError((err as Error).message);
      setBusy(null);
    }
  }

  const area = Number(v.lengthM) * Number(v.widthM);
  const okSize = (s: string) => Number(s) >= 1 && Number(s) <= 60;
  const sized = okSize(v.lengthM) && okSize(v.widthM);

  return (
    <div className="grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <nav aria-label="Steps" className="min-w-0 lg:col-span-2">
        <ol className="grid grid-cols-4 gap-1.5">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
                className={`flex h-full w-full flex-col gap-2 border-t-[3px] pt-2.5 text-left text-xs sm:text-sm ${
                  i === step ? "border-hot font-medium text-ink" : i < step ? "border-cool text-muted hover:text-ink" : "border-line text-faint hover:text-muted"
                }`}
              >
                <span>
                  {i + 1}. {s}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <form
        className="flex min-w-0 max-w-2xl flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) go(step + 1);
          else void submit();
        }}
      >
        <h2 ref={headingRef} tabIndex={-1} className="text-3xl outline-none">
          {["Where is the space?", "How big is it?", "How much sun and water does it get?", "What do you want from it?"][step]}
        </h2>

        {step === 0 ? (
          <div className="flex flex-col gap-5">
            <Field label="Project name" htmlFor="name" error={errors.name}>
              <Input
                id="name"
                value={v.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Home rooftop"
                maxLength={80}
                aria-invalid={Boolean(errors.name)}
              />
            </Field>
            <PlaceSearch value={v.place} onPick={(p) => set("place", p)} error={errors.place ?? errors.latitude} />
          </div>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-col gap-6">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Type of space</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["rooftop", "Rooftop", "Top of the building"],
                    ["terrace", "Terrace", "Open, but may have floors above"],
                    ["balcony", "Balcony", "Narrow, with a railing"],
                  ] as const
                ).map(([k, t, d]) => (
                  <Choice key={k} name="spaceType" checked={v.spaceType === k} onChange={() => set("spaceType", k)} title={t} detail={d} />
                ))}
              </div>
            </fieldset>

            {v.spaceType !== "rooftop" ? (
              <Choice
                type="checkbox"
                name="floorAbove"
                checked={v.floorAbove}
                onChange={() => set("floorAbove", !v.floorAbove)}
                title="There is another floor above this space"
                detail="Then we do not estimate cooling for the room below."
              />
            ) : null}

            <div className="flex flex-col gap-3">
              <div role="tablist" aria-label="How to measure" className="flex w-fit max-w-full flex-wrap gap-1">
                {(
                  [
                    ["manual", "Type it", Ruler],
                    ["ar", "Scan with camera", ScanLine],
                    ["photo", "Measure from a photo", Camera],
                  ] as const
                ).map(([k, label, Icon]) => (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={sizeMode === k}
                    onClick={() => setSizeMode(k)}
                    className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium ${sizeMode === k ? "border-hot text-ink" : "border-transparent text-muted hover:text-ink"}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>

              {sizeMode === "ar" ? (
                <ArMeasure
                  onUsePhoto={() => setSizeMode("photo")}
                  onMeasured={(m) => {
                    setV((s) => ({ ...s, measurement: m, lengthM: String(m.lengthM), widthM: String(m.widthM) }));
                    setSizeMode("manual");
                  }}
                />
              ) : sizeMode === "photo" ? (
                <PhotoMeasure
                  onMeasured={(m, blob) => {
                    setV((s) => ({ ...s, measurement: m, lengthM: String(m.lengthM), widthM: String(m.widthM) }));
                    setPhoto(blob);
                    setSizeMode("manual");
                  }}
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Length (m)" htmlFor="lengthM" error={errors.lengthM}>
                      <Input
                        id="lengthM"
                        inputMode="decimal"
                        value={v.lengthM}
                        onChange={(e) => set("lengthM", e.target.value)}
                        aria-invalid={Boolean(errors.lengthM)}
                      />
                    </Field>
                    <Field label="Width (m)" htmlFor="widthM" error={errors.widthM}>
                      <Input
                        id="widthM"
                        inputMode="decimal"
                        value={v.widthM}
                        onChange={(e) => set("widthM", e.target.value)}
                        aria-invalid={Boolean(errors.widthM)}
                      />
                    </Field>
                  </div>
                  <p className="text-sm text-muted">
                    {area > 0 ? (
                      <>
                        <span className="tabular text-ink">{area.toFixed(1)} m²</span>
                        {v.measurement?.method === "photo" || v.measurement?.method === "ar"
                          ? ` from your ${v.measurement.method === "ar" ? "scan" : "photo"}. Edit the numbers if you have tape measurements.`
                          : "."}
                      </>
                    ) : (
                      "Measure the open floor you can plant on, not the whole building."
                    )}
                  </p>
                  {photo ? <p className="text-sm text-cool">Your photo will be saved for the before-and-after picture.</p> : null}
                </>
              )}
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col gap-7">
            <Field
              label={`Direct sun: ${v.sunHours} hours a day`}
              htmlFor="sun"
              hint="Count hours with sun falling on the floor in summer. Open rooftops usually get 7–9."
            >
              <input
                id="sun"
                type="range"
                min={0}
                max={12}
                value={v.sunHours}
                onChange={(e) => set("sunHours", Number(e.target.value))}
                className="w-full accent-cool"
              />
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Where does the afternoon sun come from?</legend>
              <p className="-mt-1 mb-1 text-sm text-muted">Shade plants go on this side to block the hottest sun.</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {(["west", "south", "east", "north", "unknown"] as const).map((s) => (
                  <Choice
                    key={s}
                    name="sunSide"
                    checked={v.sunSide === s}
                    onChange={() => set("sunSide", s)}
                    title={s === "unknown" ? "Not sure" : s[0]!.toUpperCase() + s.slice(1)}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Is there a water tap on or near the space?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <Choice name="tap" checked={v.hasWaterTap} onChange={() => set("hasWaterTap", true)} title="Yes" detail="We add a drip kit with a timer" />
                <Choice name="tap" checked={!v.hasWaterTap} onChange={() => set("hasWaterTap", false)} title="No" detail="We favour plants that go days without water" />
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-7">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Pick any that matter</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <Choice type="checkbox" name="food" checked={v.food} onChange={() => set("food", !v.food)} title="Grow food" detail="Herbs and vegetables" />
                <Choice type="checkbox" name="flowers" checked={v.flowers} onChange={() => set("flowers", !v.flowers)} title="Flowers" />
                <Choice
                  type="checkbox"
                  name="low"
                  checked={v.lowMaintenance}
                  onChange={() => set("lowMaintenance", !v.lowMaintenance)}
                  title="Low upkeep"
                  detail="Leaves out plants needing weekly care"
                />
                <Choice
                  type="checkbox"
                  name="pets"
                  checked={v.petSafe}
                  onChange={() => set("petSafe", !v.petSafe)}
                  title="Safe for cats and dogs"
                  detail="Only plants on the ASPCA non-toxic list"
                />
              </div>
            </fieldset>
            <Field label="Budget (₹)" htmlFor="budget" error={errors.budgetInr} hint="Plants, pots, drip kit and setup. We trim the plan to fit.">
              <Input
                id="budget"
                inputMode="numeric"
                value={v.budgetInr}
                onChange={(e) => set("budgetInr", e.target.value.replace(/[^0-9]/g, ""))}
                aria-invalid={Boolean(errors.budgetInr)}
              />
              <div className="flex flex-wrap gap-2">
                {[15000, 30000, 60000, 120000].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => set("budgetInr", String(b))}
                    className={`rounded-full border px-3 py-1 text-sm tabular ${Number(v.budgetInr) === b ? "border-cool text-ink" : "border-line text-muted hover:text-ink"}`}
                  >
                    {inr(b)}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        ) : null}

        {serverError ? (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/5 px-4 py-3 text-sm text-danger">
            {serverError}
          </p>
        ) : null}

        {busy ? <div className="thermal-busy" aria-hidden /> : null}
        <div className="flex items-center justify-between gap-3 border-t border-line pt-6">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => go(step - 1)} disabled={Boolean(busy)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-4">
            {busy ? (
              <span className="text-sm text-muted" aria-live="polite">
                {busy}
              </span>
            ) : null}
            <Button type="submit" disabled={Boolean(busy)} className="h-11 px-5">
              {step < STEPS.length - 1 ? "Continue" : editing ? "Update plan" : "Build my plan"}
            </Button>
          </div>
        </div>
      </form>

      <aside aria-label="Your space so far" className={`min-w-0 ${step === 1 || step === 2 ? "" : "hidden lg:block"}`}>
        <div className="flex flex-col gap-3 lg:sticky lg:top-24">
          <div className="bg-surface">
            <SpaceTwin
              label={sized ? `3D model of your ${v.lengthM} by ${v.widthM} metre space` : "3D model of an empty space"}
              lengthM={sized ? Number(v.lengthM) : 6}
              widthM={sized ? Number(v.widthM) : 4}
              spaceType={v.spaceType}
              sunSide={v.sunSide}
              plants={NO_PLANTS}
              zones={NO_PLANTS}
              showDims={sized}
            />
          </div>
          <p className="text-sm text-muted">
            {sized ? "Your space to scale, with the afternoon sun. Drag to turn it." : "Add the size and your space takes shape here."}
          </p>
        </div>
      </aside>
    </div>
  );
}
