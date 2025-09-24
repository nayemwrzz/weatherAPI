// Crop profiles (MVP — tune as you collect data)
const CROPS = [
  { key:"rice",     name:"Rice",     tbase:10, gdd:[350, 600], rain:[120, 300], drought:"low" },
  { key:"pumpkin",  name:"Pumpkin",  tbase:10, gdd:[350, 650], rain:[60,  180], drought:"med" },
  { key:"wheat",    name:"Wheat",    tbase:5,  gdd:[250, 500], rain:[40,  150], drought:"med" },
  { key:"maize",    name:"Maize",    tbase:10, gdd:[400, 700], rain:[80,  200], drought:"med-high" },
  { key:"potato",   name:"Potato",   tbase:7,  gdd:[250, 450], rain:[70,  160], drought:"low-med" },
  { key:"corn",     name:"Corn",     tbase:10, gdd:[400, 700], rain:[80,  200], drought:"med-high" },
  { key:"cabbage",  name:"Cabbage",  tbase:5,  gdd:[200, 400], rain:[60,  140], drought:"low" },
  { key:"cucumber", name:"Cucumber", tbase:10, gdd:[300, 550], rain:[70,  160], drought:"med" },
  { key:"eggplant", name:"Eggplant", tbase:10, gdd:[350, 650], rain:[70,  160], drought:"med" },
  { key:"carrot",   name:"Carrot",   tbase:5,  gdd:[220, 380], rain:[50,  120], drought:"med" }
];

function rangeScore(value, [optMin, optMax], padLow=0.3, padHigh=0.3) {
  const min = optMin * (1 - padLow);
  const max = optMax * (1 + padHigh);
  if (value <= min || value >= max) return 0;
  if (value >= optMin && value <= optMax) return 1;
  if (value < optMin) return (value - min) / (optMin - min);
  return (max - value) / (max - optMax);
}

// GDD for 30 days with simple (Tmax+Tmin)/2 - Tbase
export function computeGDD30(dailyMax=[], dailyMin=[], tbase=10) {
  let gdd = 0;
  for (let i=0; i<dailyMax.length; i++){
    const tmean = ((dailyMax[i] ?? 0) + (dailyMin[i] ?? 0)) / 2;
    const di = Math.max(0, tmean - tbase);
    gdd += di;
  }
  return Math.round(gdd);
}

export function scoreCrops(meteo30 /* weather only */) {
  const daily = meteo30?.daily || {};
  const tmax = daily?.temperature_2m_max || [];
  const tmin = daily?.temperature_2m_min || [];
  const rain = daily?.precipitation_sum || [];

  const rain30 = Math.round(rain.reduce((a, b) => a + (b ?? 0), 0));
  const results = [];

  for (const c of CROPS) {
    const gdd = computeGDD30(tmax, tmin, c.tbase);
    const gddScore  = rangeScore(gdd,  c.gdd,  0.25, 0.25);
    const rainScore = rangeScore(rain30, c.rain, 0.35, 0.35);

    // weights without soil: temp 0.6, rain 0.4
    const score = +(0.6 * gddScore + 0.4 * rainScore).toFixed(3);

    const reasons = [
      `GDD: ${gdd} (target ${c.gdd[0]}–${c.gdd[1]})`,
      `Rain: ${rain30} mm (target ${c.rain[0]}–${c.rain[1]} mm)`
    ];

    const tags = [];
    if (rain30 < (c.rain[0] * 0.8)) tags.push("Low rainfall");
    if (rain30 > (c.rain[1] * 1.2)) tags.push("High rainfall");
    if (gdd < c.gdd[0]) tags.push("Cool period");
    if (gdd > c.gdd[1]) tags.push("Hot period");
    if (c.drought?.includes("high") && rain30 < c.rain[0]) tags.push("Drought-tolerant");

    results.push({
      key: c.key, name: c.name, score, reasons,
      metrics: { gdd, rain_30d: rain30 },
      tags
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

export function buildRecommendations(scored /* weather only */) {
  const top = scored.slice(0, 3);
  const alt = scored.slice(3, 5);

  return {
    top: top.map(x => ({ crop: x.name, score: x.score, why: x.reasons, tags: x.tags })),
    alternates: alt.map(x => ({
      crop: x.name,
      reason: x.tags.includes("Low rainfall")
        ? "Lower expected rain — consider this option."
        : "Reasonable fit as an alternative."
    })),
    summary: [
      `30-day total rain: ${scored?.[0]?.metrics?.rain_30d ?? "n/a"} mm`,
      `Top picks consider temperature (GDD) and rainfall.`
    ]
  };
}
