import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { COOLING_CONSTANTS as K } from "@/lib/engine/cooling";
import { CATALOG } from "@/lib/engine/catalog";

export const metadata: Metadata = {
  title: "How we estimate",
  description: "The climate data, plant scoring and cooling model behind every HeatWise plan.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-8">
      <h2 className="text-2xl">{title}</h2>
      <div className="flex max-w-[68ch] flex-col gap-3 text-muted [&_strong]:font-medium [&_strong]:text-ink">{children}</div>
    </section>
  );
}

export default function Method() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-12 px-5 py-16">
        <header className="flex flex-col gap-4">
          <h1 className="text-4xl sm:text-5xl">How we estimate</h1>
          <p className="max-w-[60ch] text-lg text-muted">
            Every number in a plan comes from the steps below. The model is simple on purpose, so you can check it, and
            every estimate is shown as a range.
          </p>
        </header>

        <Section title="Climate">
          <p>
            For the place you pick, we fetch a full calendar year of daily weather from the Open-Meteo historical archive
            (ERA5 reanalysis): daily high and low, rain, sunshine and humidity. From that we take the{" "}
            <strong>average high of the hottest month</strong>, the <strong>coldest month&apos;s average low</strong>,{" "}
            <strong>days above 35 °C and 40 °C</strong> and <strong>yearly rain</strong>. Results are cached for 30 days
            per ~11 km grid square.
          </p>
        </Section>

        <Section title="Choosing plants">
          <p>
            The catalogue has {CATALOG.length} plants that grow in containers in Indian cities. Each plant is first
            checked against hard limits. It is left out if it:
          </p>
          <ul className="list-disc pl-5">
            <li>needs more sun than you have, by over an hour, or scorches with over two extra hours</li>
            <li>is rated for summer highs more than 2 °C below yours</li>
            <li>grows taller than the space allows (2 m on balconies, 3 m elsewhere)</li>
            <li>is not on the ASPCA non-toxic list, when you ask for pet-safe</li>
            <li>needs weekly care, when you ask for low upkeep</li>
          </ul>
          <p>
            Plants that pass get a score out of 100: sun fit 20, heat headroom 20, shade and cooling value 20, water fit
            15 (weighted heavily to drought-tolerant plants if there is no tap), your goals 10, winter fit 5, monsoon fit
            5 and upkeep 5. Anything under 55 is dropped. The plan takes the best few in each role: shade plants along the
            afternoon-sun side, ground cover in the beds, herbs and food, and one accent.
          </p>
        </Section>

        <Section title="Layout and budget">
          <p>
            We keep a 20 cm edge clear, put a 0.8 m shade strip on the sun side and a walkway (1 m, or 0.8 m on
            balconies) through the middle or along the far side. Pots are packed onto a 10 cm grid. The count you see is
            what fits, not what we wished for.
          </p>
          <p>
            Costs add plants with pots and mix, pot feet and drainage, a trellis for climbers, a drip kit if there is a
            tap, and 12 % for delivery and setup. If that passes your budget, we remove pots one at a time, ground cover
            first and shade plants last.
          </p>
          <p>
            Weight assumes saturated potting mix at 1.1 kg per litre. Above 100 kg/m² on average, we tell you to ask a
            structural engineer.
          </p>
        </Section>

        <Section title="Cooling">
          <p>
            <strong>Floor surface.</strong> In full sun, bare concrete peaks about {K.bareSurfaceExcessC} °C above the air;
            a surface under dense leaves stays about {K.shadedSurfaceExcessC} °C above it. We scale that gap by your sun
            hours ({K.fullSunHours} h counts as full sun) and by the share of the floor under leaves, capped at{" "}
            {K.maxCover * 100} %.
          </p>
          <p>
            <strong>Room below.</strong> Only for the top floor. A fully shaded roof slab gives {K.indoorDropAtFullCoverC[0]}–
            {K.indoorDropAtFullCoverC[1]} °C lower peak room temperature; we scale it by green cover.
          </p>
          <p>
            <strong>AC energy.</strong> Heat through an uninsulated concrete slab, U = {K.slabUValue} W/m²K, using a daily
            mean surface drop of {K.dayMeanFactor * 100} % of peak, an AC efficiency (COP) of {K.acCop}, over your days
            above 35 °C (at least {K.minCoolingDays}).
          </p>
          <p>
            All three are shown as a band of {K.band[0] * 100}–{K.band[1] * 100} % around the middle value. They are
            planning estimates, not guarantees: real results depend on roof build, insulation, plant health and how you
            use the room.
          </p>
        </Section>

        <Section title="Camera scan">
          <p>
            On Android phones with Chrome and Google&apos;s AR support, the phone tracks its own movement and finds the floor
            through the camera. Each corner is the median of about 30 readings, taken from within 2.5 m, and is refused if the
            phone moves. At the end you measure corner 1 again. The gap shows how far tracking drifted, and we spread it over
            the corners with the compass rule that surveyors use. If the gap is over 3 % of the distance walked, we ask for a
            new scan. You can then enter the tape length of one side, which corrects the scale of every side. A phone scan is
            still not a survey: use a tape or laser meter for anything you will cut or build to size.
          </p>
        </Section>

        <Section title="Photo measuring">
          <p>
            Put an object of known size flat on the floor (an A4 sheet is 0.297 m on its long side), take the photo from as
            high and straight above as you can, draw a line along the object, then tap the corners of the space. We use the
            reference to convert pixels to metres and the shoelace formula for the area. Angled photos distort distances,
            so expect around ±15 % and check against a tape where you can.
          </p>
        </Section>

        <Section title="Before-and-after picture">
          <p>
            When you upload a photo, an image model (OpenAI) redraws it with the plants from your plan. It is an
            illustration, not a render of exact positions. Each account gets a few per day.
          </p>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
