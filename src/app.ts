import express from "express";
import { api } from "./routes/api.ts";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.get("/health", (_req, res) => void res.json({ ok: true }));
  app.use("/api", api);
  return app;
}
