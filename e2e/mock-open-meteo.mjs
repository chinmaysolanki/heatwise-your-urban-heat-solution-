// Stand-in for Open-Meteo during end-to-end tests. Serves geocoding and a synthetic Delhi-like year.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 4010);
const places = [
  { name: "New Delhi", latitude: 28.6139, longitude: 77.209, country: "India", admin1: "Delhi" },
  { name: "Mumbai", latitude: 19.076, longitude: 72.8777, country: "India", admin1: "Maharashtra" },
  { name: "Bengaluru", latitude: 12.9716, longitude: 77.5946, country: "India", admin1: "Karnataka" },
];

function year(start) {
  const y = Number(start.slice(0, 4));
  const maxM = [21, 25, 31, 37, 41, 39, 35, 34, 34, 33, 28, 23];
  const minM = [7, 10, 15, 21, 26, 28, 27, 26, 25, 19, 13, 8];
  const rainM = [20, 20, 15, 10, 30, 80, 220, 250, 120, 15, 5, 10];
  const d = { time: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_sum: [], sunshine_duration: [], relative_humidity_2m_mean: [] };
  for (let t = new Date(Date.UTC(y, 0, 1)); t.getUTCFullYear() === y; t.setUTCDate(t.getUTCDate() + 1)) {
    const m = t.getUTCMonth();
    const w = Math.sin(t.getUTCDate()) * 2.5;
    d.time.push(t.toISOString().slice(0, 10));
    d.temperature_2m_max.push(+(maxM[m] + w).toFixed(1));
    d.temperature_2m_min.push(+(minM[m] + w / 2).toFixed(1));
    d.precipitation_sum.push(+(rainM[m] / 30).toFixed(1));
    d.sunshine_duration.push((m >= 6 && m <= 8 ? 5 : 8.5) * 3600);
    d.relative_humidity_2m_mean.push(m >= 6 && m <= 8 ? 75 : 45);
  }
  return d;
}

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  res.setHeader("content-type", "application/json");
  if (url.pathname === "/v1/search") {
    const q = (url.searchParams.get("name") ?? "").toLowerCase();
    return res.end(JSON.stringify({ results: places.filter((p) => p.name.toLowerCase().includes(q)) }));
  }
  if (url.pathname === "/v1/archive") {
    return res.end(JSON.stringify({ daily: year(url.searchParams.get("start_date") ?? "2025-01-01") }));
  }
  res.statusCode = 404;
  res.end("{}");
}).listen(PORT, () => console.log(`mock open-meteo on ${PORT}`));
