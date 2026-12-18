import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3001;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// CLIENT_URL set hai to sirf wahi website allow hogi, warna sab (local testing ke liye)
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: "1mb" }));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Server chal raha hai ya nahi, ye check karne ke liye
app.get("/", (req, res) => {
  res.json({ status: "Resume Roaster server is running" });
});

app.post("/api/gemini", async (req, res) => {
  if (!API_KEY) {
    return res.status(500).json({ error: "Server is missing the API key." });
  }

  const { prompt, schema, temperature } = req.body;
  if (!prompt || !schema) {
    return res.status(400).json({ error: "prompt and schema are required." });
  }

  try {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await fetch(GEMINI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: schema,
            temperature: temperature ?? 0.3,
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          return res
            .status(502)
            .json({ error: "Received an empty response from AI. Please try again." });
        }
        return res.json(JSON.parse(text));
      }

      const retryable = response.status === 503 || response.status === 429;
      if (retryable && attempt < 3) {
        await sleep(2000 * attempt);
        continue;
      }

      if (response.status === 429) {
        return res.status(429).json({
          error: "Rate limit hit (free tier). Please wait 1 minute and try again.",
        });
      }
      const err = await response.json().catch(() => ({}));
      return res
        .status(response.status)
        .json({ error: err?.error?.message || `Request failed (${response.status})` });
    }
  } catch (e) {
    console.error("Gemini call failed:", e.message);
    res.status(500).json({ error: "Something went wrong on the server." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});