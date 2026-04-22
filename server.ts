import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- VENOM UNIQUE API CONFIGURATION ---
  const HACKATHON_API_KEY = process.env.VENOM_API_KEY || "VENOM-HACKATHON-PRIME-2026-SR";
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

  // Middleware to verify the "Unique Venom API Key"
  const verifyVenomKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // Note: Some hackathon platforms might not allow custom headers. 
    // We'll make this optional or check for it as a fallback.
    const providedKey = req.headers["x-venom-key"];
    if (!providedKey || providedKey === HACKATHON_API_KEY) {
      next();
    } else {
      res.status(401).json({ 
        error: "UNAUTHORIZED_ACCESS", 
        message: "Neural Link Rejected. Invalid Protocol Key."
      });
    }
  };

  // --- UNIQUE API ENDPOINTS ---

  // 1. Neural Generation Heartbeat
  app.get("/api/v1/venom/status", (req, res) => {
    res.json({
      status: "STABLE",
      version: "2.5.0-HACKATHON",
      core: "Gemini-3-Neural-Bridge",
      active_link: !!GEMINI_API_KEY
    });
  });

  // 2. Generate Response (Hackathon Standard Protocol)
  app.post("/api/v1/venom/generate", verifyVenomKey, async (req, res) => {
    // ... existing logic ...
    const { query, assets } = req.body;
    if (!query) return res.status(400).json({ error: "INVALID_SCHEMA" });
    if (!ai) return res.status(503).json({ error: "OFFLINE" });
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: query }] }]
      });
      res.json({ output: response.text?.trim() || "0", timestamp: new Date().toISOString() });
    } catch (e: any) { res.status(500).json({ error: "FAILURE", output: e.message }); }
  });

  // 3. New /api/chat endpoint to match Python Request (query -> answer)
  app.post("/api/chat", async (req, res) => {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: "Query required" });
    if (!ai) return res.status(503).json({ error: "Core Offline" });

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: query }] }]
      });
      res.json({ answer: response.text?.trim() || "Neural Core failure." });
    } catch (error: any) {
      res.status(500).json({ answer: "Synapse Failure: " + error.message });
    }
  });

  // Alias for /v1/answer as seen in the image placeholder
  app.post("/v1/answer", (req, res, next) => {
    // Forward to the main generate endpoint
    req.url = '/api/v1/venom/generate';
    next();
  }, (req, res) => {
    // This part is handled by the middleware rewrite above, 
    // but express doesn't do internal rewrites easily without a router.
  });

  // Explicit route for /v1/answer to match the UI placeholder
  app.post("/v1/answer", async (req, res) => {
    // Mirror the logic or redirect
    return res.redirect(307, '/api/v1/venom/generate');
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n\n\x1b[36m[VENOM_PROTOCOL_CORE]\x1b[0m`);
    console.log(`\x1b[32mNeural Gateway Online:\x1b[0m http://localhost:${PORT}`);
    console.log(`\x1b[33mActive API Endpoint:\x1b[0m /api/v1/venom/generate`);
    console.log(`\x1b[35mUnique Protocol Key:\x1b[0m ${HACKATHON_API_KEY}\n\n`);
  });
}

startServer();
