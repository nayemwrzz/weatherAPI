import express from "express";
import { getOpenMeteo30d } from "../lib/weather/openmeteo.js";
import { scoreCrops, buildRecommendations } from "../lib/crops/scoring.js";

export const router = express.Router();

/** POST /api/crops/recommend  (weather-only) */
router.post("/recommend", async (req, res) => {
  try {
    const { lat, lon } = req.body || {};
    if (typeof lat !== "number" || typeof lon !== "number") {
      return res.status(400).json({ error: "lat and lon must be numbers" });
    }

    const meteo30 = await getOpenMeteo30d({ lat, lon, days: 30 });
    const scored  = scoreCrops(meteo30);
    const recs    = buildRecommendations(scored);

    res.json({
      local_prods:{
      ok: true,
      location: { lat, lon },
      source: { openMeteo: true },
      recommendations: recs.top,
      alternates: recs.alternates,
      summary: recs.summary
  }
});
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "server error" });
  }
});
