import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

app.post('/api/gemini/narrate', async (req, res) => {
  try {
    const { structuredExplanation } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: `You are the chief operations engineer at India's remote Antarctic outpost (Bharati Station).
Rewrite this deterministic root-cause diagnostic finding into friendly, clear, spoken mission-control prose (2-3 short paragraphs). Maintain all specific metric numbers, units, and parts:\n\n${JSON.stringify(
        structuredExplanation,
        null,
        2
      )}`,
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error('[Gemini Server Error]', err);
    res.status(500).json({ error: err.message || 'Gemini generation failed' });
  }
});

// Mount Vite dev server
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static('dist'));
}

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Dhruva-Twin Full-Stack server running at http://0.0.0.0:${PORT}`);
});
