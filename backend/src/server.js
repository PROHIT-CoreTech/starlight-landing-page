import "dotenv/config";
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { isSupabaseConfigured } from "./config/supabase.js";
import apiRouter from "./routes/index.js";

const app = express();

app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "starlight-displays-backend",
    env: env.nodeEnv,
    supabaseConfigured: isSupabaseConfigured(),
  });
});

app.use("/api", apiRouter);

app.listen(env.port, () => {
  console.log(`Starlight API listening on http://localhost:${env.port}`);
});
