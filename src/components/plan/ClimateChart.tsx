import type { ClimateSummary } from "@/lib/climate/types";
import { MONTHS } from "@/lib/format";
import { thermalColor } from "@/lib/thermal";

export function ClimateChart({ climate }: { climate: ClimateSummary }) {
  const maxRain = Math.max(...climate.monthlyRainMm, 1);
  const H = 120;
  const lo = 10;
  const hi = 48;
  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${12 * 28} ${H + 52}`} className="w-full" role="img" aria-label="Monthly average high temperature and rainfall">
        {climate.monthlyMaxC.map((t, i) => {
          const h = ((t - lo) / (hi - lo)) * H;
          const rain = (climate.monthlyRainMm[i]! / maxRain) * 26;
          return (
            <g key={i} transform={`translate(${i * 28 + 4} 0)`}>
              <rect x={0} y={H - h} width={20} height={h} rx={2} fill={thermalColor(t, 15, 45)}>
                <title>{`${MONTHS[i]}: ${t} °C high, ${climate.monthlyRainMm[i]} mm rain`}</title>
              </rect>
              <text x={10} y={H - h - 4} textAnchor="middle" fontSize={8.5} fill="#93a3ac" className="tabular">
                {Math.round(t)}°
              </text>
              <rect x={6} y={H + 6} width={8} height={rain} rx={1} fill="#7fd1e8" fillOpacity={0.6} />
              <text x={10} y={H + 46} textAnchor="middle" fontSize={9} fill="#64757f">
                {MONTHS[i]![0]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-sm text-muted">
        Bars: average daily high. Blue ticks below: rainfall. Data for {climate.periodStart.slice(0, 4)} from Open-Meteo.
      </figcaption>
    </figure>
  );
}
