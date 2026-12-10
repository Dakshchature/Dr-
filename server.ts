import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ImageTask, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createImageBetaClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, studio: 'Dr Interiors' });
  });

  app.post('/api/studio/generate-layers', async (req, res) => {
    try {
      const { prompt, roomType, drawingMode, thinkingDepth } = req.body ?? {};
      if (typeof prompt !== 'string' || prompt.trim().length < 4) {
        res.status(400).json({ error: 'Please provide a descriptive interior concept prompt (at least 4 characters).' });
        return;
      }

      const imageBetaAi = createImageBetaClient();
      if (!imageBetaAi) {
        res.status(403).json({
          error: 'A paid Gemini API key is required in Settings > Secrets to generate new layered SVGs with Nano Banana 3.',
        });
        return;
      }

      const safeRoom = typeof roomType === 'string' && roomType.trim() ? roomType.trim() : 'Modern Luxury Residence';
      const safeMode = typeof drawingMode === 'string' && drawingMode.trim() ? drawingMode.trim() : 'Architectural Floor Plan';
      const level = thinkingDepth === 'HIGH' ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM;

      const composedPrompt = [
        `Create a clean, well-organized layered architectural SVG (${safeMode}) for Dr Interiors.`,
        `Space type: ${safeRoom}.`,
        `Design brief: ${prompt.trim()}.`,
        `Group architectural elements into clear, semantic <g> layers (such as Structural Walls, Built-In Millwork, Furniture & Seating, Lighting & Fixtures, and Room Labels & Dimensions).`,
        `Include crisp <text> annotations for key zones and dimensions. Use a refined dark luxury studio palette (charcoal #121216, warm graphite #27272E, alabaster ivory #F4F2EE, and brushed champagne gold #D4AF6A accents).`,
      ].join(' ');

      const response = await imageBetaAi.models.generateContent({
        model: 'gemini-nano-banana-3',
        contents: {
          parts: [{ text: composedPrompt }],
        },
        config: {
          thinkingConfig: {
            thinkingLevel: level,
          },
          imageConfig: {
            task: ImageTask.SVG_LAYERING,
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      let svgContent = '';
      let previewDataUrl = '';
      let commentary = '';

      for (const part of parts) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? '';
          if (mime === 'image/svg+xml' || mime.includes('svg')) {
            svgContent = Buffer.from(part.inlineData.data, 'base64').toString('utf-8');
          } else if (mime.startsWith('image/')) {
            previewDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          }
        } else if (part.text) {
          commentary += part.text;
        }
      }

      if (!svgContent) {
        res.status(502).json({
          error: 'Nano Banana 3 did not return an image/svg+xml layer payload. Please refine your prompt and try again.',
        });
        return;
      }

      res.json({
        svg: svgContent,
        previewDataUrl: previewDataUrl || null,
        commentary: commentary.trim() || null,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 ? errObj.status : 500;
      const message = errObj?.message || 'Unable to generate layered SVG concept.';
      console.error('Concept Layer generation failed:', message);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dr Interiors studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dr Interiors server:', err);
  process.exit(1);
});
