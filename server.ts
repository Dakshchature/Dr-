import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ImageTask, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const distIndex = path.join(distDir, 'index.html');
const isDev =
  process.argv.includes('--dev') &&
  process.env.NODE_ENV !== 'production' &&
  !process.env.K_SERVICE;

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
    res.json({ ok: true, studio: 'DR Interior Works' });
  });

  app.post('/api/studio/generate-layers', async (req, res) => {
    try {
      const { prompt, roomType, drawingMode, thinkingDepth } = req.body ?? {};
      if (typeof prompt !== 'string' || prompt.trim().length < 4) {
        res.status(400).json({
          error: 'Please provide a descriptive interior concept prompt (at least 4 characters).',
        });
        return;
      }

      const imageBetaAi = createImageBetaClient();
      if (!imageBetaAi) {
        res.status(403).json({
          error:
            'A paid Gemini API key is required in Settings > Secrets to generate new layered SVGs with Nano Banana 3.',
        });
        return;
      }

      const safeRoom =
        typeof roomType === 'string' && roomType.trim()
          ? roomType.trim()
          : 'Modern Luxury Residence';
      const safeMode =
        typeof drawingMode === 'string' && drawingMode.trim()
          ? drawingMode.trim()
          : 'Architectural Floor Plan';
      const level = thinkingDepth === 'HIGH' ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM;

      const composedPrompt = [
        `Create a clean, well-organized layered architectural SVG (${safeMode}) for DR Interior Works in Bengaluru.`,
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
          error:
            'Nano Banana 3 did not return an image/svg+xml layer payload. Please refine your prompt and try again.',
        });
        return;
      }

      res.json({
        svg: svgContent,
        previewDataUrl: previewDataUrl || null,
        commentary: commentary.trim() || null,
      });
    } catch (error) {
      const errObj =
        error && typeof error === 'object' ? error : { message: String(error) };
      const rawStatus = 'status' in errObj ? errObj.status : undefined;
      const status = typeof rawStatus === 'number' && rawStatus >= 400 ? rawStatus : 500;
      const rawMessage = 'message' in errObj ? errObj.message : undefined;
      const message =
        typeof rawMessage === 'string' && rawMessage
          ? rawMessage
          : 'Unable to generate layered SVG concept.';
      console.error('Concept Layer generation failed:', message);
      res.status(status).json({ error: message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(503).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `DR Interior Works server listening on http://0.0.0.0:${PORT} (${isDev ? 'dev' : 'production'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start DR Interior Works server:', err);
  process.exit(1);
});
