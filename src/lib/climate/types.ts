export interface ClimateSummary {
  /** Calendar window the numbers describe, ISO dates. */
  periodStart: string;
  periodEnd: string;
  /** Mean of daily max temperature in the hottest calendar month, °C. */
  hottestMonthMaxC: number;
  /** Which month that was, 1–12. */
  hottestMonth: number;
  /** Mean of daily min temperature in the coldest calendar month, °C. */
  coldestMonthMinC: number;
  /** Days in the period with max ≥ 40 °C. */
  daysAbove40C: number;
  /** Days in the period with max ≥ 35 °C. */
  daysAbove35C: number;
  /** Total precipitation over the period, mm. */
  annualRainMm: number;
  /** Mean daily relative humidity, %. Null when the source has no humidity. */
  meanHumidityPct: number | null;
  /** Mean daily bright sunshine, hours. */
  meanSunshineHours: number;
  /** 12 values, Jan–Dec: mean daily max °C. */
  monthlyMaxC: number[];
  /** 12 values, Jan–Dec: total rain mm. */
  monthlyRainMm: number[];
  source: "open-meteo-archive";
}

export interface DailyClimateSeries {
  time: string[];
  temperature_2m_max: (number | null)[];
  temperature_2m_min: (number | null)[];
  precipitation_sum: (number | null)[];
  sunshine_duration: (number | null)[];
  relative_humidity_2m_mean?: (number | null)[];
}

export interface Place {
  name: string;
  region: string | null;
  country: string;
  latitude: number;
  longitude: number;
}
