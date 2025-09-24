// routes/irrigation.routes.js
import express from "express";
import { getOpenMeteo, dailyTopsoilPctStat } from "../lib/weather/openmeteo.js";
import { planForAllCrops, planForCrop } from "../lib/irrigation/calc.js";

export const router = express.Router();

/**
 * POST /api/irrigation/all
 * Body: {
 *   lat: number, lon: number,
 *   area_m2?: number,
 *   globalStage?: "establish"|"vegetative"|"flowering"|"maturity",
 *   perCropStageMap?: { [cropName]: stage }
 * }
 * Returns: { irrigation_object: { ... } }
 */
router.post("/all", async (req, res) => {
  try {
    const {
      lat, lon,
      area_m2 = null,
      globalStage = "vegetative",
      perCropStageMap = null
    } = req.body || {};

    if (typeof lat !== "number" || typeof lon !== "number") {
      return res.status(400).json({ error: "lat and lon must be numbers" });
    }

    // 5-day weather (daily ET0 & rain + hourly topsoil moisture)
    const meteo = await getOpenMeteo({ lat, lon, days: 5 });

    // Daily soil moisture % (use daily average; try "min" if you want to irrigate more often)
    const dailySoilPct = dailyTopsoilPctStat(meteo, "avg");

    const plans = planForAllCrops(meteo, {
      globalStage,
      perCropStageMap,
      area_m2,
      dailySoilPct
    });

    return res.json({
      irrigation_object: {
        ok: true,
        source: { openMeteo: true },
        location: { lat, lon },
        area_m2,
        globalStage,
        perCropStageMap,
        days: meteo?.daily?.time?.length || 0,
        plans
      }
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "server error" });
  }
});

/**
 * POST /api/irrigation/crop
 * Body: {
 *   lat: number, lon: number,
 *   crop: string,
 *   stage?: "establish"|"vegetative"|"flowering"|"maturity",
 *   area_m2?: number
 * }
 * Returns: { irrigation_object: { ... } }
 */
router.post("/crop", async (req, res) => {
  try {
    const {
      lat, lon, crop,
      area_m2 = null,
      stage = "vegetative"
    } = req.body || {};

    if (typeof lat !== "number" || typeof lon !== "number" || !crop) {
      return res.status(400).json({ error: "lat, lon, crop are required" });
    }

    const meteo = await getOpenMeteo({ lat, lon, days: 5 });

    // Daily soil moisture % from hourly series
    const dailySoilPct = dailyTopsoilPctStat(meteo, "avg");

    const plan = planForCrop(meteo, crop, {
      globalStage: stage,
      perCropStageMap: null,
      area_m2,
      dailySoilPct
    });

    return res.json({
      irrigation_object: {
        ok: true,
        source: { openMeteo: true },
        location: { lat, lon },
        area_m2,
        stage,
        days: meteo?.daily?.time?.length || 0,
        plan
      }
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "server error" });
  }
});
