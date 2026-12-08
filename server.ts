import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const {
        text,
        styleName,
        styleDescription,
        personalSummary,
        preferredPairs,
        language,
      } = req.body ?? {};

      if (typeof text !== 'string' || text.trim().length === 0) {
        res.status(400).json({ error: 'Please enter text to analyze.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI deep style analysis requires a configured GEMINI_API_KEY in Settings > Secrets. Instant local grammar and style rules remain active.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const pairsContext =
        Array.isArray(preferredPairs) && preferredPairs.length > 0
          ? `Preferred word swaps for this style: ${preferredPairs
              .slice(0, 10)
              .map((p: { avoid: string; prefer: string }) => `"${p.avoid}" -> "${p.prefer}"`)
              .join(', ')}.`
          : '';

      const prompt = [
        `Target Writing Style: ${styleName || 'Executive Concise'}`,
        language === 'de' ? 'The text is German. Suggest replacements in German.' : language === 'en'
          ? 'The text is English. Suggest replacements in English.'
          : 'Detect the language of the text and suggest replacements in that same language.',
        styleDescription ? `Style Guidelines: ${styleDescription}` : '',
        personalSummary ? `User's Personal Voice Notes: ${personalSummary}` : '',
        pairsContext,
        '',
        'Analyze the text below. Identify:',
        '1. Grammar, spelling, punctuation, or syntax errors ("grammar").',
        '2. Wordy phrasing, passive voice, or unclear structure ("clarity").',
        '3. Specific words or short phrases that should be replaced to better match the target writing style ("style"), offering 1-3 crisp contextual replacement words.',
        '',
        'Rules:',
        '- Every "original" field MUST be an exact, case-sensitive substring copied verbatim from the input text.',
        '- Keep replacements natural, concise, and faithful to the author’s meaning.',
        '- Return at most 10 high-value, non-overlapping suggestions.',
        '',
        'Text to analyze:',
        text,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a precision copyeditor and stylistics engine for a Windows writing assistant. Return concise, high-signal word replacements and grammar fixes matching the exact substring in the user text.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'One-sentence editorial assessment of how well the draft fits the target style.',
              },
              styleMatchPercent: {
                type: Type.INTEGER,
                description: 'Integer 0-100 indicating alignment with the target style.',
              },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: {
                      type: Type.STRING,
                      description: 'Exact verbatim substring from the input text.',
                    },
                    replacements: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '1 to 3 concise replacement words or phrases.',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'One of: grammar, clarity, style',
                    },
                    reason: {
                      type: Type.STRING,
                      description: 'Brief explanation of why this change improves grammar or matches the chosen style.',
                    },
                  },
                  required: ['original', 'replacements', 'category', 'reason'],
                },
              },
            },
            required: ['summary', 'styleMatchPercent', 'suggestions'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to analyze writing with Gemini.';
      console.error('Analyze API error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/calibrate-style', async (req, res) => {
    try {
      const { samples } = req.body ?? {};
      if (typeof samples !== 'string' || samples.trim().length < 40) {
        res.status(400).json({ error: 'Provide at least 40 characters of sample writing to calibrate your style.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI style calibration requires GEMINI_API_KEY in Settings > Secrets. Local linguistic calibration was applied instead.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this author's writing sample and extract their distinctive style traits and word preferences:\n\n${samples}`,
        config: {
          systemInstruction:
            'You are a computational stylistics analyst. Extract concrete, actionable vocabulary and cadence patterns from the user writing sample.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              voiceTitle: {
                type: Type.STRING,
                description: 'Short 2-4 word label describing their voice, e.g., "Direct Analytical Crisp".',
              },
              summary: {
                type: Type.STRING,
                description: '2-sentence summary of their sentence rhythm, tone, and vocabulary habits.',
              },
              formality: {
                type: Type.STRING,
                description: 'One of: Casual, Balanced, Formal',
              },
              preferredPairs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    avoid: { type: Type.STRING },
                    prefer: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ['avoid', 'prefer', 'reason'],
                },
                description: '5 to 8 word replacements that convert generic phrasing into this author’s personal voice.',
              },
            },
            required: ['voiceTitle', 'summary', 'formality', 'preferredPairs'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to calibrate style.';
      console.error('Calibrate API error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
    console.log(`Cadence Write server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
