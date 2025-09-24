import { KC_TABLE } from "./kc-table.js";
import { CROPS, normalizeCrop } from "./crops-list.js";

const round1 = (n) => Math.round((n + Number.EPSILON) * 10) / 10;

function getKc(crop, stage = "vegetative") {
  const key = normalizeCrop(crop);
  const t = KC_TABLE[key] || KC_TABLE.default;
  const s = (stage || "vegetative").toLowerCase();
  return t[s] ?? t.vegetative;
}

// New moisture rule
function decideIrrigation(base_mm, vwcPct, rain_mm) {
  if (vwcPct == null) return { mm: base_mm, tag: null };

  // Skip if clearly wet
  if (vwcPct >= 35) return { mm: 0, tag: "skip_by_soil_moisture" };

  // Moderate wetness: skip only if rain is also high
  if (vwcPct >= 30 && rain_mm >= 2.0) {
    return { mm: 0, tag: "skip_by_soil_moisture" };
  }

  // Reduce if somewhat wet
  if (vwcPct >= 28) {
    const reduced = Math.round((base_mm * 0.5 + Number.EPSILON) * 10) / 10;
    return { mm: reduced, tag: "reduce_by_soil_moisture" };
  }

  // Otherwise irrigate normally
  return { mm: base_mm, tag: null };
}

export function planForCrop(openMeteo, crop, {
  globalStage = "vegetative",
  perCropStageMap = null,
  area_m2 = null,
  dailySoilPct = []
} = {}) {
  const daily = openMeteo?.daily || {};
  const dates = daily?.time || [];
  const et0   = daily?.et0_fao_evapotranspiration_sum || [];
  const rain  = daily?.precipitation_sum || [];

  const stage = perCropStageMap?.[normalizeCrop(crop)] || globalStage;
  const kc = getKc(crop, stage);

  const plan = [];
  for (let i = 0; i < dates.length; i++) {
    const etc_mm  = round1((et0[i] ?? 0) * kc);
    const rain_mm = round1(rain[i] ?? 0);
    const base_mm = round1(Math.max(etc_mm - rain_mm, 0));
    const vwcPct  = dailySoilPct?.[i] ?? null;

    let { mm: adj_mm, tag } = decideIrrigation(base_mm, vwcPct, rain_mm);

    // Optional: minimum trickle to avoid 0.0 on reduce days
    if (tag !== "skip_by_soil_moisture" && adj_mm > 0 && adj_mm < 0.8) {
      adj_mm = 0.8;
    }

    const liters = area_m2 ? Math.round(adj_mm * area_m2) : null;

    const day = {
      date: dates[i],
      etc_mm, rain_mm,
      recommend_mm: adj_mm,
      liters
    };
    if (dailySoilPct.length) {
      day.soil_vwc_pct = vwcPct;
      day.rule = tag;
    }
    plan.push(day);
  }

  return { crop: normalizeCrop(crop), kc, stage, plan };
}

export function planForAllCrops(openMeteo, {
  globalStage = "vegetative",
  perCropStageMap = null,
  area_m2 = null,
  dailySoilPct = []
} = {}) {
  const out = {};
  for (const crop of CROPS) {
    out[crop] = planForCrop(openMeteo, crop, {
      globalStage, perCropStageMap, area_m2, dailySoilPct
    });
  }
  return out;
}
