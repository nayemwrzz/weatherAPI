import fetch from "node-fetch";

/**
 * 5-day forecast with daily ET0 & rain (+ hourly soil moisture 0-10cm)
 */
export async function getOpenMeteo({ lat, lon, days = 5 }) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&hourly=precipitation,et0_fao_evapotranspiration,soil_moisture_0_to_10cm` +
    `&daily=precipitation_sum,et0_fao_evapotranspiration_sum` +
    `&forecast_days=${days}&timezone=auto`;
  const r = await fetch(url, { headers: { "User-Agent": "SmartAgro/1.0" } });
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  return r.json();
}

/**
 * 30-day window for crop recommendations using forecast + recent past.
 * Open-Meteo limits forecast_days (~16). We auto-split: past_days + forecast_days = days.
 */
export async function getOpenMeteo30d({ lat, lon, days = 30 }) {
  const want = Math.max(1, Math.min(days, 30));
  const maxForecast = 16;

  const forecastDays = Math.min(maxForecast, want);
  const pastDays = Math.max(0, want - forecastDays);

  let url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&forecast_days=${forecastDays}` +
    `&timezone=auto`;

  if (pastDays > 0) url += `&past_days=${pastDays}`;

  const r = await fetch(url, { headers: { "User-Agent": "SmartAgro/1.0" } });
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  return r.json();
}

/**
 * Build daily %VWC using a chosen statistic over the day's hourly values.
 * stat: "avg" | "min" | "max"
 */
export function dailyTopsoilPctStat(openMeteoJson, stat = "avg") {
  const hourlyTimes = openMeteoJson?.hourly?.time || [];
  const sm = openMeteoJson?.hourly?.soil_moisture_0_to_10cm || [];
  const dailyDates = openMeteoJson?.daily?.time || [];
  if (!hourlyTimes.length || !sm.length || !dailyDates.length) return [];

  const buckets = new Map(); // date -> array of %VWC
  for (let i = 0; i < hourlyTimes.length; i++) {
    const t = hourlyTimes[i];
    if (!t || sm[i] == null) continue;
    const date = t.slice(0, 10);
    const vwcPct = Math.round(sm[i] * 1000) / 10; // m3/m3 -> %
    if (!buckets.has(date)) buckets.set(date, []);
    buckets.get(date).push(vwcPct);
  }

  const out = [];
  for (const d of dailyDates) {
    const arr = buckets.get(d) || null;
    if (!arr || !arr.length) { out.push(null); continue; }
    let val;
    if (stat === "min") val = Math.min(...arr);
    else if (stat === "max") val = Math.max(...arr);
    else {
      const sum = arr.reduce((a, b) => a + b, 0);
      val = Math.round((sum / arr.length) * 10) / 10;
    }
    out.push(val);
  }
  return out;
}
