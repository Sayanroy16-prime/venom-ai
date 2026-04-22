import { GoogleGenAI } from "@google/genai";

// Initialization with environment safety
const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenAI({ apiKey }) : null;

export default async function handler(req, res) {
  // Only allow POST for solving queries
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { query, assets } = req.body || {};

  // VENOM UNIQUE API CONFIGURATION
  const HACKATHON_API_KEY = process.env.VENOM_API_KEY || "VENOM-HACKATHON-PRIME-2026-SR";
  const providedKey = req.headers["x-venom-key"];

  // Note: Check is optional to allow platform broad testing if no header is sent
  if (providedKey && providedKey !== HACKATHON_API_KEY) {
    return res.status(401).json({ 
      error: "UNAUTHORIZED_ACCESS", 
      message: "Neural Link Rejected. Invalid Protocol Key."
    });
  }

  if (!query) {
    return res.status(400).json({ 
      error: 'INVALID_INPUT', 
      message: 'Neural stream requires a "query" parameter.' 
    });
  }

  if (!genAI) {
    return res.status(503).json({ 
      error: 'CORE_OFFLINE', 
      message: 'Neural Core is currently disconnected. Check API Key configuration.' 
    });
  }

  try {
    // SYSTEM PROMPT FOR HACKATHON PRECISION
    const SYSTEM_INSTRUCTION = `You are a precision-focused assistant optimized for hackathon challenges.
Your goal is to provide the EXACT answer to the query with NO conversational filler, NO personality, and NO extra words.
Maximize for Cosine and Jaccard similarity. Match the semantic style of the expected output precisely.`;

    let finalPrompt = query;
    if (assets && Array.isArray(assets) && assets.length > 0) {
      finalPrompt = `[ASSET_CONTEXT: ${assets.join(', ')}]\n\n${query}`;
    }

    const model = genAI.models.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const result = await model.generateContent(`${SYSTEM_INSTRUCTION}\n\nQUERY: ${finalPrompt}`);
    const response = await result.response;
    const text = response.text();

    // Exact output format for hackathon submission
    return res.status(200).json({
      output: text.trim(),
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("Venom Solve API Error:", error);
    return res.status(500).json({ 
      error: 'NEURAL_FAILURE', 
      output: `Internal Sync Error: ${error.message}` 
    });
  }
}
