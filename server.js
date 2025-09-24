import "dotenv/config.js";
import express from "express";
import cors from "cors";

import { router as irrigationRoutes } from "./routes/irrigation.routes.js";
import { router as cropsRoutes } from "./routes/crops.routes.js";

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_, res) => res.json({ ok: true }));

app.use("/api/irrigation", irrigationRoutes);
app.use("/api/crops", cropsRoutes);

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => {
  console.log(`SmartAgro server listening on :${PORT}`);
});
