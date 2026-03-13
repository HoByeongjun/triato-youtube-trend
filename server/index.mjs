import "dotenv/config";
import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchDemo } from "./demo-data.mjs";
import { getApiHealth, searchYouTube } from "./youtube.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const app = express();
const port = Number(process.env.PORT || 4174);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    ...getApiHealth(),
  });
});

app.get("/api/search", async (req, res) => {
  const options = {
    mode: req.query.mode === "video" ? "video" : "channel",
    q: String(req.query.q || "당근"),
    sort: ["impact", "audience", "latest", "growth"].includes(String(req.query.sort))
      ? String(req.query.sort)
      : "impact",
    region: ["KR", "US", "JP", "GLOBAL"].includes(String(req.query.region))
      ? String(req.query.region)
      : "KR",
  };

  try {
    const health = getApiHealth();
    const payload = health.configured
      ? await searchYouTube(options)
      : searchDemo(options);

    res.json({
      ...payload,
      health,
    });
  } catch (error) {
    const fallback = searchDemo(options);
    res.json({
      ...fallback,
      health: {
        ...getApiHealth(),
        provider: "demo-fallback",
        message: `실시간 API 호출에 실패해 데모 데이터로 전환했습니다: ${error.message}`,
      },
    });
  }
});

if (existsSync(distDir)) {
  app.use(express.static(distDir));

  app.get("/{*any}", (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.type("text/plain").send("TriAto API server is running. Start Vite with `npm run dev`.");
  });
}

app.listen(port, () => {
  console.log(`TriAto API server listening on http://127.0.0.1:${port}`);
});
